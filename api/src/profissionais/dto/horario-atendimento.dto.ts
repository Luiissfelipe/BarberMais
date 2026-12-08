import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEnum, IsOptional, IsString } from 'class-validator';
import { PADRAO_HORARIO } from '../../common/horario.js';
import { aparar } from '../../common/texto-dto.js';
import { DiaSemana } from '../../generated/prisma/enums.js';

export class HorarioAtendimentoDto {
  @ApiProperty({ enum: DiaSemana, enumName: 'DiaSemana', example: 'SEGUNDA' })
  @IsEnum(DiaSemana)
  diaSemana!: DiaSemana;

  @ApiProperty({
    type: String,
    example: '08:00',
    maxLength: 5,
    pattern: PADRAO_HORARIO,
  })
  @Transform(aparar)
  @IsOptional()
  @IsString()
  inicio?: string | null;

  @ApiProperty({
    type: String,
    example: '18:00',
    maxLength: 5,
    pattern: PADRAO_HORARIO,
  })
  @Transform(aparar)
  @IsOptional()
  @IsString()
  fim?: string | null;

  @ApiProperty({
    type: String,
    example: '12:00',
    maxLength: 5,
    pattern: PADRAO_HORARIO,
    nullable: true,
    required: false,
  })
  @Transform(aparar)
  @IsOptional()
  @IsString()
  pausaInicio?: string | null;

  @ApiProperty({
    type: String,
    example: '13:00',
    maxLength: 5,
    pattern: PADRAO_HORARIO,
    nullable: true,
    required: false,
  })
  @Transform(aparar)
  @IsOptional()
  @IsString()
  pausaFim?: string | null;
}
