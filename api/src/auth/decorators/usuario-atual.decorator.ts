import { createParamDecorator } from '@nestjs/common';
import type { ExecutionContext } from '@nestjs/common';
import type { Request } from 'express';
import { ErroDeNegocio } from '../../common/erros/erro-de-negocio.js';
import { Mensagens } from '../../common/mensagens/mensagens.js';
import type { UsuarioAutenticado } from '../perfil.js';

export interface RequisicaoAutenticada extends Request {
  usuario?: UsuarioAutenticado;
  token?: string;
}

export const TokenAtual = createParamDecorator(
  (_dados: unknown, contexto: ExecutionContext): string => {
    const token = contexto
      .switchToHttp()
      .getRequest<RequisicaoAutenticada>().token;
    if (!token) {
      throw new ErroDeNegocio(Mensagens.MSGE_48);
    }
    return token;
  },
);

export const UsuarioAtual = createParamDecorator(
  (
    _dados: unknown,
    contexto: ExecutionContext,
  ): UsuarioAutenticado | undefined =>
    contexto.switchToHttp().getRequest<RequisicaoAutenticada>().usuario,
);
