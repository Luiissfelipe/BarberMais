import { applyDecorators } from '@nestjs/common';
import { ApiProperty } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsIn,
  IsNotEmpty,
  IsObject,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  ValidateNested,
} from 'class-validator';
import { msge } from '../../common/mensagens/mensagens.js';
import type { CodigoMsge } from '../../common/mensagens/mensagens.js';
import { UNIDADES_FEDERATIVAS } from '../unidades-federativas.js';
import { HorarioFuncionamentoDto } from './horario-funcionamento.dto.js';

const SEM_CARACTERE_DE_CONTROLE = /^\P{Cc}*$/u;

const aparar = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.trim() : value;

function textoObrigatorio(maximo: number, mensagem: CodigoMsge) {
  return applyDecorators(
    Transform(aparar),
    IsString({ message: msge(mensagem) }),
    IsNotEmpty({ message: msge(mensagem) }),
    MaxLength(maximo),
    Matches(SEM_CARACTERE_DE_CONTROLE),
  );
}

export class AtualizarBarbeariaDto {
  @ApiProperty({ example: '76380-000', maxLength: 9 })
  @Transform(aparar)
  @Matches(/^\d{5}-?\d{3}$/, { message: msge('MSGE-28') })
  cep!: string;

  @ApiProperty({ example: 'Rua Exemplo', maxLength: 60 })
  @textoObrigatorio(60, 'MSGE-29')
  logradouro!: string;

  @ApiProperty({ example: '100', maxLength: 10 })
  @textoObrigatorio(10, 'MSGE-30')
  numero!: string;

  @ApiProperty({
    example: 'Sala 2',
    maxLength: 40,
    nullable: true,
    required: false,
  })
  @Transform(aparar)
  @IsOptional()
  @IsString()
  @MaxLength(40)
  @Matches(SEM_CARACTERE_DE_CONTROLE)
  complemento?: string | null;

  @ApiProperty({ example: 'Centro', maxLength: 40 })
  @textoObrigatorio(40, 'MSGE-31')
  bairro!: string;

  @ApiProperty({ example: 'Goianésia', maxLength: 40 })
  @textoObrigatorio(40, 'MSGE-32')
  cidade!: string;

  @ApiProperty({ example: 'GO', enum: UNIDADES_FEDERATIVAS })
  @IsIn(UNIDADES_FEDERATIVAS, { message: msge('MSGE-33') })
  uf!: string;

  @ApiProperty({
    type: [HorarioFuncionamentoDto],
    minItems: 7,
    maxItems: 7,
  })
  @Type(() => HorarioFuncionamentoDto)
  @ValidateNested({ each: true })
  @ArrayUnique((horario: HorarioFuncionamentoDto | null) => horario?.diaSemana)
  @ArrayMaxSize(7)
  @ArrayMinSize(7)
  @IsObject({ each: true })
  @IsArray()
  horarios!: HorarioFuncionamentoDto[];
}
