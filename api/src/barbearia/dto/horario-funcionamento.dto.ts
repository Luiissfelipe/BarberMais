import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean, IsEnum, IsOptional, IsString } from 'class-validator';
import { PADRAO_HORARIO } from '../../common/horario.js';
import { DiaSemana } from '../../generated/prisma/enums.js';

export class HorarioFuncionamentoDto {
  @ApiProperty({ enum: DiaSemana, enumName: 'DiaSemana', example: 'SEGUNDA' })
  @IsEnum(DiaSemana)
  diaSemana!: DiaSemana;

  @ApiProperty({ example: true })
  @IsBoolean()
  aberto!: boolean;

  @ApiProperty({
    type: String,
    example: '08:00',
    maxLength: 5,
    pattern: PADRAO_HORARIO,
    nullable: true,
    required: false,
  })
  @IsOptional()
  @IsString()
  abertura?: string | null;

  @ApiProperty({
    type: String,
    example: '20:00',
    maxLength: 5,
    pattern: PADRAO_HORARIO,
    nullable: true,
    required: false,
  })
  @IsOptional()
  @IsString()
  fechamento?: string | null;
}
