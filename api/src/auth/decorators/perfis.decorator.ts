import { SetMetadata } from '@nestjs/common';
import type { Perfil } from '../perfil.js';

export const CHAVE_PERFIS = 'perfis';

export const Perfis = (primeiro: Perfil, ...demais: Perfil[]) =>
  SetMetadata(CHAVE_PERFIS, [primeiro, ...demais]);
