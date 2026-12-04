import { ApiProperty } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsIn,
  IsObject,
  IsOptional,
  IsString,
  Matches,
  ValidateNested,
} from 'class-validator';
import { msge } from '../../common/mensagens/mensagens.js';
import {
  MaximoDeCaracteres,
  SEM_CARACTERE_DE_CONTROLE,
  aparar,
  textoObrigatorio,
} from '../../common/texto-dto.js';
import { UNIDADES_FEDERATIVAS } from '../unidades-federativas.js';
import { HorarioFuncionamentoDto } from './horario-funcionamento.dto.js';

export class AtualizarBarbeariaDto {
  @ApiProperty({ example: '76380-000', maxLength: 9 })
  @Transform(aparar)
  @Matches(/^\d{5}-?\d{3}$/, { message: msge('MSGE-28') })
  cep!: string;

  @ApiProperty({ example: 'Rua Exemplo', maxLength: 60 })
  @textoObrigatorio('Logradouro', 60, 'MSGE-29')
  logradouro!: string;

  @ApiProperty({ example: '100', maxLength: 10 })
  @textoObrigatorio('Número', 10, 'MSGE-30')
  numero!: string;

  @ApiProperty({
    type: String,
    example: 'Sala 2',
    maxLength: 40,
    nullable: true,
    required: false,
  })
  @Transform(aparar)
  @IsOptional()
  @IsString()
  @MaximoDeCaracteres('Complemento', 40)
  @Matches(SEM_CARACTERE_DE_CONTROLE)
  complemento?: string | null;

  @ApiProperty({ example: 'Centro', maxLength: 40 })
  @textoObrigatorio('Bairro', 40, 'MSGE-31')
  bairro!: string;

  @ApiProperty({ example: 'Goianésia', maxLength: 40 })
  @textoObrigatorio('Cidade', 40, 'MSGE-32')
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
