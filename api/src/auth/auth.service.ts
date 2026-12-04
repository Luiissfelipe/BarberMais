import { Injectable, Logger } from '@nestjs/common';
import { ErroDeNegocio } from '../common/erros/erro-de-negocio.js';
import type { EntradaMensagem } from '../common/mensagens/entrada-mensagem.js';
import { Mensagens } from '../common/mensagens/mensagens.js';
import { excedeBytesDaSenha } from '../common/senha.js';
import {
  CredenciaisInvalidas,
  SenhaRecusada,
  SupabaseAdminService,
  SupabaseIndisponivel,
} from '../supabase/supabase-admin.service.js';
import type { SessaoSupabase } from '../supabase/supabase-admin.service.js';
import { StatusCadastro } from '../generated/prisma/enums.js';
import { AuthRepository, MINUTOS_DE_BLOQUEIO } from './auth.repository.js';
import type {
  TentativaReservada,
  UsuarioComProfissional,
} from './auth.repository.js';
import type { TrocarSenhaDto } from './dto/trocar-senha.dto.js';
import { Perfil } from './perfil.js';
import type { UsuarioAutenticado } from './perfil.js';
import { ValidadorToken } from './validador-token.service.js';

const DURACAO_DA_SESSAO_MS = 8 * 60 * 60 * 1000;
const TOLERANCIA_DE_RELOGIO_MS = 60_000;

function profissionalAtivo(usuario: UsuarioComProfissional): boolean {
  return usuario.profissional?.status === StatusCadastro.ATIVO;
}

function acessoInativado(usuario: UsuarioComProfissional): boolean {
  return !usuario.administrador && !profissionalAtivo(usuario);
}

function perfisDo(usuario: UsuarioComProfissional): Perfil[] {
  if (!usuario.administrador) {
    return [Perfil.PROFISSIONAL];
  }
  return profissionalAtivo(usuario)
    ? [Perfil.ADMINISTRADOR, Perfil.PROFISSIONAL]
    : [Perfil.ADMINISTRADOR];
}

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
    if (acessoInativado(usuario)) {
      throw new ErroDeNegocio(Mensagens.MSGE_49);
    }
    const perfis = perfisDo(usuario);
    return {
      id: usuario.id,
      nome: usuario.nome,
      email: usuario.email,
      trocaSenhaPendente: usuario.trocaSenhaPendente,
      perfis,
      profissionalId: perfis.includes(Perfil.PROFISSIONAL)
        ? (usuario.profissional?.id ?? null)
        : null,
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

    const tentativa = await this.reservarTentativa(
      usuario.id,
      'Login recusado: conta bloqueada',
    );

    const sessao = await this.autenticar(
      usuario.id,
      tentativa,
      email,
      senha,
      ip,
    );
    if (acessoInativado(usuario)) {
      await this.repository.devolverTentativa(usuario.id);
      await this.encerrarSessaoRecusada(usuario.id, sessao);
      this.logger.warn('Login recusado: acesso inativo', {
        usuarioId: usuario.id,
      });
      throw new ErroDeNegocio(Mensagens.MSGE_49);
    }
    await this.repository.zerarTentativas(usuario.id);
    this.logger.log('Login concluído', { usuarioId: usuario.id });
    return sessao;
  }

  async trocarSenha(
    usuario: UsuarioAutenticado,
    dto: TrocarSenhaDto,
    ip: string | undefined,
  ): Promise<void> {
    if (excedeBytesDaSenha(dto.novaSenha)) {
      throw new ErroDeNegocio(Mensagens.MSGE_06);
    }
    await this.conferirSenhaAtual(usuario, dto.senhaAtual, ip);
    if (dto.novaSenha === dto.senhaAtual) {
      throw new ErroDeNegocio(Mensagens.MSGE_45);
    }
    if (dto.confirmacao !== dto.novaSenha) {
      throw new ErroDeNegocio(Mensagens.MSGE_46);
    }

    await this.executarNoSupabase(usuario.id, 'definir senha', () =>
      this.supabase.definirSenha(usuario.id, dto.novaSenha),
    );
    try {
      await this.repository.concluirTrocaDeSenha(usuario.id);
    } catch (erro) {
      this.logger.error(
        'Senha trocada no Supabase, mas a pendência não foi zerada',
        {
          usuarioId: usuario.id,
        },
      );
      throw erro;
    }
    this.logger.log('Senha trocada', { usuarioId: usuario.id });
  }

  async sair(usuarioId: string, token: string): Promise<void> {
    await this.executarNoSupabase(usuarioId, 'encerrar sessão', () =>
      this.supabase.encerrarSessao(token),
    );
    this.logger.log('Saída concluída', { usuarioId });
  }

  // Conta uma tentativa no bloqueio, ou recusa se a conta estiver bloqueada
  private async reservarTentativa(
    usuarioId: string,
    avisoDeBloqueio: string,
  ): Promise<TentativaReservada> {
    const tentativa = await this.repository.reservarTentativa(usuarioId);
    if (tentativa) {
      return tentativa;
    }
    const minutos =
      await this.repository.buscarMinutosDeBloqueioRestantes(usuarioId);
    this.logger.warn(avisoDeBloqueio, { usuarioId, minutos });
    throw new ErroDeNegocio(Mensagens.MSGE_40(minutos));
  }

  // Confere a senha atual; só a senha errada permanece contada no bloqueio
  private async conferirSenhaAtual(
    usuario: UsuarioAutenticado,
    senhaAtual: string,
    ip: string | undefined,
  ): Promise<void> {
    const tentativa = await this.reservarTentativa(
      usuario.id,
      'Troca de senha recusada: conta bloqueada',
    );
    let confere: boolean;
    try {
      confere = await this.executarNoSupabase(
        usuario.id,
        'conferir senha',
        () => this.supabase.verificarSenha(usuario.email, senhaAtual, ip),
      );
    } catch (erro) {
      await this.repository.devolverTentativa(usuario.id);
      throw erro;
    }
    if (!confere) {
      throw this.recusarSenhaErrada(
        usuario.id,
        tentativa,
        'Troca de senha recusada: senha atual incorreta',
        Mensagens.MSGE_44,
      );
    }
    await this.repository.devolverTentativa(usuario.id);
  }

  private async executarNoSupabase<T>(
    usuarioId: string,
    operacao: string,
    chamada: () => Promise<T>,
  ): Promise<T> {
    try {
      return await chamada();
    } catch (erro) {
      if (erro instanceof SenhaRecusada) {
        throw new ErroDeNegocio(Mensagens.MSGE_06);
      }
      if (erro instanceof SupabaseIndisponivel) {
        this.logger.warn('Serviço de autenticação indisponível', {
          usuarioId,
          operacao,
          statusSupabase: erro.status,
        });
        throw new ErroDeNegocio(Mensagens.MSGE_57(503));
      }
      throw erro;
    }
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
        throw this.recusarSenhaErrada(
          usuarioId,
          tentativa,
          'Tentativa de login inválida',
          Mensagens.MSGE_39,
        );
      }
      await this.repository.devolverTentativa(usuarioId);
      if (erro instanceof SupabaseIndisponivel) {
        this.logger.warn('Serviço de autenticação indisponível no login', {
          usuarioId,
          statusSupabase: erro.status,
        });
        throw new ErroDeNegocio(Mensagens.MSGE_57(503));
      }
      throw erro;
    }
  }

  private async encerrarSessaoRecusada(
    usuarioId: string,
    sessao: SessaoSupabase,
  ): Promise<void> {
    try {
      await this.supabase.encerrarSessao(sessao.access_token);
    } catch (erro) {
      this.logger.warn('Sessão de acesso inativo não foi encerrada', {
        usuarioId,
        erro: erro instanceof Error ? erro.name : 'desconhecido',
      });
    }
  }

  private recusarSenhaErrada(
    usuarioId: string,
    tentativa: TentativaReservada,
    aviso: string,
    mensagem: EntradaMensagem,
  ): ErroDeNegocio {
    if (tentativa.bloqueou) {
      this.logger.warn('Conta bloqueada por tentativas inválidas', {
        usuarioId,
        minutos: MINUTOS_DE_BLOQUEIO,
      });
      return new ErroDeNegocio(Mensagens.MSGE_40(MINUTOS_DE_BLOQUEIO));
    }
    this.logger.warn(aviso, {
      usuarioId,
      tentativas: tentativa.tentativasInvalidas,
    });
    return new ErroDeNegocio(mensagem);
  }
}
