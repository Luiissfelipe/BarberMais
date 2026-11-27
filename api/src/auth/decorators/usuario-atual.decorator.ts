import { createParamDecorator } from '@nestjs/common';
import type { ExecutionContext } from '@nestjs/common';
import type { Request } from 'express';
import type { UsuarioAutenticado } from '../perfil.js';

export interface RequisicaoAutenticada extends Request {
  usuario?: UsuarioAutenticado;
}

export const UsuarioAtual = createParamDecorator(
  (
    _dados: unknown,
    contexto: ExecutionContext,
  ): UsuarioAutenticado | undefined =>
    contexto.switchToHttp().getRequest<RequisicaoAutenticada>().usuario,
);
