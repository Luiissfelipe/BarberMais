import { applyDecorators } from '@nestjs/common';
import { ApiProperty } from '@nestjs/swagger';
import { IsNumber, Matches, Max, Min } from 'class-validator';
import { DuasCasasDecimais } from '../../common/duas-casas-decimais.js';
import { msge } from '../../common/mensagens/mensagens.js';
import {
  COM_CARACTERE_VISIVEL,
  SEM_CARACTERE_INVISIVEL,
  textoObrigatorio,
} from '../../common/texto-dto.js';

const COMISSAO_MINIMA = 0;
const COMISSAO_MAXIMA = 100;

export function NomeProfissional(): PropertyDecorator {
  return applyDecorators(
    textoObrigatorio('Nome', 60, 'MSGE-01'),
    Matches(COM_CARACTERE_VISIVEL, { message: msge('MSGE-01') }),
    Matches(SEM_CARACTERE_INVISIVEL),
    ApiProperty({ example: 'Carlos Souza', maxLength: 60 }),
  );
}

export function EspecialidadeProfissional(): PropertyDecorator {
  return applyDecorators(
    textoObrigatorio('Especialidade', 40, 'MSGE-02'),
    Matches(COM_CARACTERE_VISIVEL, { message: msge('MSGE-02') }),
    Matches(SEM_CARACTERE_INVISIVEL),
    ApiProperty({ example: 'Corte masculino', maxLength: 40 }),
  );
}

export function ComissaoProfissional(): PropertyDecorator {
  return applyDecorators(
    IsNumber(
      { allowNaN: false, allowInfinity: false },
      { message: msge('MSGE-03') },
    ),
    DuasCasasDecimais({ message: msge('MSGE-03') }),
    Min(COMISSAO_MINIMA, { message: msge('MSGE-03') }),
    Max(COMISSAO_MAXIMA, { message: msge('MSGE-03') }),
    ApiProperty({
      example: 40.5,
      minimum: COMISSAO_MINIMA,
      maximum: COMISSAO_MAXIMA,
      multipleOf: 0.01,
    }),
  );
}
