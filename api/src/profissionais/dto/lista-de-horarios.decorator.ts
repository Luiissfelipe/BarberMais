import { applyDecorators } from '@nestjs/common';
import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsObject,
  ValidateNested,
} from 'class-validator';
import { msge } from '../../common/mensagens/mensagens.js';
import { HorarioAtendimentoDto } from './horario-atendimento.dto.js';

export function ListaDeHorarios(): PropertyDecorator {
  return applyDecorators(
    IsArray({ message: msge('MSGE-07') }),
    IsObject({ each: true }),
    ArrayMinSize(1, { message: msge('MSGE-07') }),
    ArrayMaxSize(7),
    ArrayUnique((horario: HorarioAtendimentoDto | null) => horario?.diaSemana),
    ValidateNested({ each: true }),
    Type(() => HorarioAtendimentoDto),
    ApiProperty({
      type: [HorarioAtendimentoDto],
      minItems: 1,
      maxItems: 7,
      description: 'Só os dias em que o profissional atende, sem repetir o dia',
    }),
  );
}
