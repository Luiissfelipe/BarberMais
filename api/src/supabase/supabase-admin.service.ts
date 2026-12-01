import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  createClient,
  isAuthRetryableFetchError,
  isAuthSessionMissingError,
} from '@supabase/supabase-js';
import type { AuthError, SupabaseClient } from '@supabase/supabase-js';
import { normalizarEmail } from '../common/normalizar-email.js';
import type { VariaveisAmbiente } from '../config/env.validation.js';

export class ContaJaExiste extends Error {
  constructor() {
    super('Já existe uma conta com este e-mail');
    this.name = 'ContaJaExiste';
  }
}

export class EmailRecusado extends Error {
  constructor() {
    super('O serviço de autenticação recusou o e-mail');
    this.name = 'EmailRecusado';
  }
}

export class SenhaRecusada extends Error {
  constructor() {
    super('O serviço de autenticação recusou a senha');
    this.name = 'SenhaRecusada';
  }
}

export class CredenciaisInvalidas extends Error {
  constructor() {
    super('E-mail ou senha inválidos');
    this.name = 'CredenciaisInvalidas';
  }
}

export class SupabaseIndisponivel extends Error {
  constructor(readonly status: number) {
    super('O serviço de autenticação não respondeu');
    this.name = 'SupabaseIndisponivel';
  }
}

export interface SessaoSupabase {
  access_token: string;
  refresh_token: string;
  expires_in: number;
  expires_at?: number;
  token_type: string;
}

const CODIGOS_DE_SESSAO_ENCERRADA: readonly string[] = [
  'session_not_found',
  'user_not_found',
];
const POR_PAGINA = 1000;
const PRAZO_DAS_CHAMADAS_MS = 10_000;
const OPCOES_DE_SESSAO = {
  autoRefreshToken: false,
  persistSession: false,
} as const;

function sessaoJaEncerrada(erro: AuthError): boolean {
  return (
    isAuthSessionMissingError(erro) ||
    (erro.code !== undefined && CODIGOS_DE_SESSAO_ENCERRADA.includes(erro.code))
  );
}

function fetchComPrazo(...args: Parameters<typeof fetch>) {
  const [entrada, opcoes] = args;
  return fetch(entrada, {
    ...opcoes,
    signal: AbortSignal.timeout(PRAZO_DAS_CHAMADAS_MS),
  });
}

@Injectable()
export class SupabaseAdminService {
  private readonly logger = new Logger(SupabaseAdminService.name);
  private readonly cliente: SupabaseClient;
  private readonly url: string;
  private readonly chaveSecreta: string;

  constructor(config: ConfigService<VariaveisAmbiente, true>) {
    this.url = config.get('SUPABASE_URL', { infer: true });
    this.chaveSecreta = config.get('SUPABASE_SECRET_KEY', { infer: true });
    this.cliente = createClient(this.url, this.chaveSecreta, {
      auth: OPCOES_DE_SESSAO,
      global: { fetch: fetchComPrazo },
    });
  }

  async verificarSenha(
    email: string,
    senha: string,
    ip: string | undefined,
  ): Promise<boolean> {
    let sessao: SessaoSupabase;
    try {
      sessao = await this.entrar(email, senha, ip);
    } catch (erro) {
      if (erro instanceof CredenciaisInvalidas) {
        return false;
      }
      throw erro;
    }
    await this.encerrarSessao(sessao.access_token).catch((erro: unknown) => {
      this.logger.warn(
        'Sessão aberta pela conferência da senha não foi encerrada',
        {
          erro: erro instanceof Error ? erro.name : 'desconhecido',
        },
      );
    });
    return true;
  }

  async definirSenha(id: string, senha: string): Promise<void> {
    const { error } = await this.cliente.auth.admin.updateUserById(id, {
      password: senha,
    });
    if (error) {
      if (error.code === 'weak_password') {
        throw new SenhaRecusada();
      }
      throw this.traduzirFalha(error);
    }
  }

  async encerrarSessao(token: string): Promise<void> {
    const { error } = await this.cliente.auth.admin.signOut(token, 'local');
    if (error && !sessaoJaEncerrada(error)) {
      throw this.traduzirFalha(error);
    }
  }

  async entrar(
    email: string,
    senha: string,
    ip: string | undefined,
  ): Promise<SessaoSupabase> {
    const cliente = createClient(this.url, this.chaveSecreta, {
      auth: OPCOES_DE_SESSAO,
      global: {
        fetch: fetchComPrazo,
        headers: ip ? { 'Sb-Forwarded-For': ip } : undefined,
      },
    });
    const { data, error } = await cliente.auth.signInWithPassword({
      email,
      password: senha,
    });
    if (error) {
      if (error.code === 'invalid_credentials') {
        throw new CredenciaisInvalidas();
      }
      throw this.traduzirFalha(error);
    }
    const { session } = data;
    return {
      access_token: session.access_token,
      refresh_token: session.refresh_token,
      expires_in: session.expires_in,
      expires_at: session.expires_at,
      token_type: session.token_type,
    };
  }

  async criarConta(email: string, senha: string): Promise<string> {
    const { data, error } = await this.cliente.auth.admin.createUser({
      email,
      password: senha,
      email_confirm: true,
    });
    if (error) {
      if (error.code === 'email_exists') {
        throw new ContaJaExiste();
      }
      if (error.code === 'email_address_invalid') {
        throw new EmailRecusado();
      }
      if (error.code === 'weak_password') {
        throw new SenhaRecusada();
      }
      throw this.traduzirFalha(error);
    }
    return data.user.id;
  }

  async alterarEmail(id: string, email: string): Promise<void> {
    const dono = await this.buscarIdPorEmail(email);
    if (dono !== null && dono !== id) {
      throw new ContaJaExiste();
    }
    const { error } = await this.cliente.auth.admin.updateUserById(id, {
      email,
      email_confirm: true,
    });
    if (error) {
      if (error.code === 'email_exists') {
        throw new ContaJaExiste();
      }
      if (
        error.code === 'email_address_invalid' ||
        error.code === 'validation_failed'
      ) {
        throw new EmailRecusado();
      }
      throw this.traduzirFalha(error);
    }
  }

  async apagarConta(id: string): Promise<void> {
    const { error } = await this.cliente.auth.admin.deleteUser(id);
    if (error && error.code !== 'user_not_found') {
      throw this.traduzirFalha(error);
    }
  }

  async definirSenhaEConfirmarEmail(id: string, senha: string): Promise<void> {
    const { error } = await this.cliente.auth.admin.updateUserById(id, {
      password: senha,
      email_confirm: true,
    });
    if (error) {
      throw error;
    }
  }

  async buscarIdPorEmail(email: string): Promise<string | null> {
    const emailNormalizado = normalizarEmail(email);
    let pagina: number | null = 1;
    while (pagina !== null) {
      const { data, error } = await this.cliente.auth.admin.listUsers({
        page: pagina,
        perPage: POR_PAGINA,
      });
      if (error) {
        throw this.traduzirFalha(error);
      }
      const usuario = data.users.find(
        (u) => u.email && normalizarEmail(u.email) === emailNormalizado,
      );
      if (usuario) {
        return usuario.id;
      }
      pagina = data.nextPage;
    }
    return null;
  }

  private traduzirFalha(erro: AuthError): Error {
    if (erro.status === 429 || isAuthRetryableFetchError(erro)) {
      return new SupabaseIndisponivel(erro.status ?? 0);
    }
    return erro;
  }
}
