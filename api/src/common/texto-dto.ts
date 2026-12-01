import { applyDecorators } from '@nestjs/common';
import { Transform } from 'class-transformer';
import { IsNotEmpty, IsString, Matches, MaxLength } from 'class-validator';
import { msge } from './mensagens/mensagens.js';
import type { CodigoMsge } from './mensagens/mensagens.js';

export const SEM_CARACTERE_DE_CONTROLE = /^\P{Cc}*$/u;
export const SEM_CARACTERE_INVISIVEL = /^[^\p{Cf}]*$/u;
export const COM_CARACTERE_VISIVEL = /[^\s\p{Cf}]/u;

export const aparar = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.trim() : value;

export function textoObrigatorio(maximo: number, mensagem: CodigoMsge) {
  return applyDecorators(
    Transform(aparar),
    IsString({ message: msge(mensagem) }),
    IsNotEmpty({ message: msge(mensagem) }),
    MaxLength(maximo),
    Matches(SEM_CARACTERE_DE_CONTROLE),
  );
}
