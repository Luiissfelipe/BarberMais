import { ApiProperty } from '@nestjs/swagger';
import {
  ArrayNotEmpty,
  ArrayUnique,
  IsArray,
  IsNumber,
  IsUUID,
  Matches,
  Max,
  Min,
} from 'class-validator';
import { DuasCasasDecimais } from '../../common/duas-casas-decimais.js';
import { msge } from '../../common/mensagens/mensagens.js';
import {
  COM_CARACTERE_VISIVEL,
  SEM_CARACTERE_INVISIVEL,
  textoObrigatorio,
} from '../../common/texto-dto.js';

const PRECO_MINIMO = 0.01;
const PRECO_MAXIMO = 999999.99;

function semDiferenciarCaixa(id: unknown): unknown {
  return typeof id === 'string' ? id.toLowerCase() : id;
}

export class DadosPlanoDto {
  @ApiProperty({ example: 'Plano Corte e Barba', maxLength: 60 })
  @Matches(SEM_CARACTERE_INVISIVEL)
  @Matches(COM_CARACTERE_VISIVEL, { message: msge('MSGE-24') })
  @textoObrigatorio('Nome do plano', 60, 'MSGE-24')
  nome!: string;

  @ApiProperty({
    example: 119.9,
    minimum: PRECO_MINIMO,
    maximum: PRECO_MAXIMO,
    multipleOf: 0.01,
  })
  @Max(PRECO_MAXIMO, { message: msge('MSGE-21') })
  @Min(PRECO_MINIMO, { message: msge('MSGE-21') })
  @DuasCasasDecimais({ message: msge('MSGE-21') })
  @IsNumber(
    { allowNaN: false, allowInfinity: false },
    { message: msge('MSGE-21') },
  )
  preco!: number;

  @ApiProperty({
    type: [String],
    format: 'uuid',
    minItems: 1,
    uniqueItems: true,
    description:
      'Serviços inclusos. Só entram serviços ativos; na alteração, um inativo já incluído pode ser mantido',
  })
  @IsUUID(undefined, { each: true })
  @ArrayUnique(semDiferenciarCaixa)
  @ArrayNotEmpty({ message: msge('MSGE-25') })
  @IsArray({ message: msge('MSGE-25') })
  servicoIds!: string[];
}
