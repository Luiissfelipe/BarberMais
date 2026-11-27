import { Injectable, Logger } from '@nestjs/common';
import { ErroDeNegocio } from '../common/erros/erro-de-negocio.js';
import { Mensagens } from '../common/mensagens/mensagens.js';
import { MensagensTecnicas } from '../common/mensagens/mensagens-tecnicas.js';
import {
  CredenciaisInvalidas,
  SupabaseAdminService,
  SupabaseIndisponivel,
} from '../supabase/supabase-admin.service.js';
import type { SessaoSupabase } from '../supabase/supabase-admin.service.js';
import { AuthRepository, MINUTOS_DE_BLOQUEIO } from './auth.repository.js';
import type { TentativaReservada } from './auth.repository.js';
import { Perfil } from './perfil.js';
import type { UsuarioAutenticado } from './perfil.js';
import { ValidadorToken } from './validador-token.service.js';

const DURACAO_DA_SESSAO_MS = 8 * 60 * 60 * 1000;
const TOLERANCIA_DE_RELOGIO_MS = 60_000;

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly repository: AuthRepository,
    private readonly supabase: SupabaseAdminService,
    private readonly validadorToken: ValidadorToken,
  ) {}

  async identificar(token: string | undefined): Promise<UsuarioAutenticado> {
    if (!token) {
      throw new ErroDeNegocio(Mensagens.MSGE_48);
    }
    const sessao = await this.validadorToken.validar(token);
    const idadeDaSessao = Date.now() - sessao.inicioDaSessao.getTime();
    if (!(
      idadeDaSessao >= -TOLERANCIA_DE_RELOGIO_MS &&
      idadeDaSessao <= DURACAO_DA_SESSAO_MS
    )) {
      throw new ErroDeNegocio(Mensagens.MSGE_48);
    }
    const usuario = await this.repository.buscarUsuarioPorId(sessao.usuarioId);
    if (!usuario) {
      throw new ErroDeNegocio(Mensagens.MSGE_48);
    }
    return {
      id: usuario.id,
      nome: usuario.nome,
      email: usuario.email,
      trocaSenhaPendente: usuario.trocaSenhaPendente,
      perfis: [
        usuario.administrador ? Perfil.ADMINISTRADOR : Perfil.PROFISSIONAL,
      ],
    };
  }

  async entrar(
    email: string,
    senha: string,
    ip: string | undefined,
  ): Promise<SessaoSupabase> {
    const usuario = await this.repository.buscarUsuarioPorEmail(email);
    if (!usuario) {
      throw new ErroDeNegocio(Mensagens.MSGE_39);
    }

    const tentativa = await this.repository.reservarTentativa(usuario.id);
    if (!tentativa) {
      const minutos = await this.repository.buscarMinutosDeBloqueioRestantes(
        usuario.id,
      );
      this.logger.warn('Login recusado: conta bloqueada', {
        usuarioId: usuario.id,
        minutos,
      });
      throw new ErroDeNegocio(Mensagens.MSGE_40(minutos));
    }

    const sessao = await this.autenticar(
      usuario.id,
      tentativa,
      email,
      senha,
      ip,
    );
    await this.repository.zerarTentativas(usuario.id);
    this.logger.log('Login concluído', { usuarioId: usuario.id });
    return sessao;
  }

  private async autenticar(
    usuarioId: string,
    tentativa: TentativaReservada,
    email: string,
    senha: string,
    ip: string | undefined,
  ): Promise<SessaoSupabase> {
    try {
      return await this.supabase.entrar(email, senha, ip);
    } catch (erro) {
      if (erro instanceof CredenciaisInvalidas) {
        throw this.recusarCredenciais(usuarioId, tentativa);
      }
      await this.repository.devolverTentativa(usuarioId);
      if (erro instanceof SupabaseIndisponivel) {
        this.logger.warn('Serviço de autenticação indisponível no login', {
          usuarioId,
          statusSupabase: erro.status,
        });
        throw new ErroDeNegocio(MensagensTecnicas.SERVICO_INDISPONIVEL);
      }
      throw erro;
    }
  }

  private recusarCredenciais(
    usuarioId: string,
    tentativa: TentativaReservada,
  ): ErroDeNegocio {
    if (tentativa.bloqueou) {
      this.logger.warn('Conta bloqueada por tentativas inválidas', {
        usuarioId,
        minutos: MINUTOS_DE_BLOQUEIO,
      });
      return new ErroDeNegocio(Mensagens.MSGE_40(MINUTOS_DE_BLOQUEIO));
    }
    this.logger.warn('Tentativa de login inválida', {
      usuarioId,
      tentativas: tentativa.tentativasInvalidas,
    });
    return new ErroDeNegocio(Mensagens.MSGE_39);
  }
}
