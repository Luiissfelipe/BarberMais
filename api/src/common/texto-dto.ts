import { applyDecorators } from '@nestjs/common';
import { Transform } from 'class-transformer';
import { IsNotEmpty, IsString, Matches, ValidateBy } from 'class-validator';
import { Mensagens, msge, msgePreenchida } from './mensagens/mensagens.js';
import type { CodigoMsge } from './mensagens/mensagens.js';

export const SEM_CARACTERE_DE_CONTROLE = /^\P{Cc}*$/u;
export const SEM_CARACTERE_INVISIVEL = /^[^\p{Cf}]*$/u;
export const COM_CARACTERE_VISIVEL = /[^\s\p{Cf}]/u;

export const aparar = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.trim() : value;

/** Limita o texto a um máximo de pontos de código; `campo` é o nome exibido. */
export function MaximoDeCaracteres(campo: string, maximo: number) {
  return ValidateBy(
    {
      name: 'maximoDeCaracteres',
      validator: {
        validate: (valor: unknown) =>
          typeof valor === 'string' && Array.from(valor).length <= maximo,
      },
    },
    msgePreenchida(Mensagens.MSGE_55(campo, maximo)),
  );
}

export function textoObrigatorio(
  campo: string,
  maximo: number,
  mensagem: CodigoMsge,
) {
  return applyDecorators(
    Transform(aparar),
    IsString({ message: msge(mensagem) }),
    IsNotEmpty({ message: msge(mensagem) }),
    MaximoDeCaracteres(campo, maximo),
    Matches(SEM_CARACTERE_DE_CONTROLE),
  );
}
