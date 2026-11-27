import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createClient, isAuthRetryableFetchError } from '@supabase/supabase-js';
import type { SupabaseClient } from '@supabase/supabase-js';
import { normalizarEmail } from '../common/normalizar-email.js';
import type { VariaveisAmbiente } from '../config/env.validation.js';

export class ContaJaExiste extends Error {
  constructor() {
    super('Já existe uma conta com este e-mail');
    this.name = 'ContaJaExiste';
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

const POR_PAGINA = 1000;
const PRAZO_DO_LOGIN_MS = 10_000;
const OPCOES_DE_SESSAO = {
  autoRefreshToken: false,
  persistSession: false,
} as const;

function fetchComPrazo(...args: Parameters<typeof fetch>) {
  const [entrada, opcoes] = args;
  return fetch(entrada, {
    ...opcoes,
    signal: AbortSignal.timeout(PRAZO_DO_LOGIN_MS),
  });
}

@Injectable()
export class SupabaseAdminService {
  private readonly cliente: SupabaseClient;
  private readonly url: string;
  private readonly chaveSecreta: string;

  constructor(config: ConfigService<VariaveisAmbiente, true>) {
    this.url = config.get('SUPABASE_URL', { infer: true });
    this.chaveSecreta = config.get('SUPABASE_SECRET_KEY', { infer: true });
    this.cliente = createClient(this.url, this.chaveSecreta, {
      auth: OPCOES_DE_SESSAO,
    });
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
      if (error.status === 429 || isAuthRetryableFetchError(error)) {
        throw new SupabaseIndisponivel(error.status ?? 0);
      }
      throw error;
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
      throw error;
    }
    return data.user.id;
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
        throw error;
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
}
