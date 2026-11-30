import { CanActivate, Injectable } from '@nestjs/common';
import type { ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ClsService } from 'nestjs-cls';
import type { ContextoRequisicao } from '../common/contexto-requisicao.js';
import { ErroDeNegocio } from '../common/erros/erro-de-negocio.js';
import { Mensagens } from '../common/mensagens/mensagens.js';
import { MensagensTecnicas } from '../common/mensagens/mensagens-tecnicas.js';
import { AuthService } from './auth.service.js';
import { CHAVE_PERFIS } from './decorators/perfis.decorator.js';
import { CHAVE_PERMITIR_COM_TROCA_PENDENTE } from './decorators/permitir-com-troca-pendente.decorator.js';
import { CHAVE_PUBLICO } from './decorators/publico.decorator.js';
import type { RequisicaoAutenticada } from './decorators/usuario-atual.decorator.js';
import type { Perfil } from './perfil.js';

const CABECALHO_BEARER = /^Bearer\s+(\S+)$/i;

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly service: AuthService,
    private readonly cls: ClsService<ContextoRequisicao>,
  ) {}

  async canActivate(contexto: ExecutionContext): Promise<boolean> {
    const alvos = [contexto.getHandler(), contexto.getClass()];
    if (this.reflector.getAllAndOverride<boolean>(CHAVE_PUBLICO, alvos)) {
      return true;
    }

    const requisicao = contexto
      .switchToHttp()
      .getRequest<RequisicaoAutenticada>();
    const token = CABECALHO_BEARER.exec(
      requisicao.headers.authorization ?? '',
    )?.[1];
    const usuario = await this.service.identificar(token);
    requisicao.usuario = usuario;
    requisicao.token = token;
    this.cls.set('usuarioId', usuario.id);

    if (
      usuario.trocaSenhaPendente &&
      !this.reflector.getAllAndOverride<boolean>(
        CHAVE_PERMITIR_COM_TROCA_PENDENTE,
        alvos,
      )
    ) {
      throw new ErroDeNegocio(MensagensTecnicas.TROCA_DE_SENHA_PENDENTE);
    }

    const perfisExigidos = this.reflector.getAllAndOverride<
      Perfil[] | undefined
    >(CHAVE_PERFIS, alvos);
    if (
      perfisExigidos?.length &&
      !perfisExigidos.some((perfil) => usuario.perfis.includes(perfil))
    ) {
      throw new ErroDeNegocio(Mensagens.MSGE_47);
    }
    return true;
  }
}
