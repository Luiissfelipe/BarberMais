import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean, IsEnum, IsOptional, IsString } from 'class-validator';
import { DiaSemana } from '../../generated/prisma/enums.js';

export class HorarioFuncionamentoDto {
  @ApiProperty({ enum: DiaSemana, enumName: 'DiaSemana', example: 'SEGUNDA' })
  @IsEnum(DiaSemana)
  diaSemana!: DiaSemana;

  @ApiProperty({ example: true })
  @IsBoolean()
  aberto!: boolean;

  @ApiProperty({
    example: '08:00',
    maxLength: 5,
    pattern: '^([01]\\d|2[0-3]):(00|15|30|45)$',
    nullable: true,
    required: false,
  })
  @IsOptional()
  @IsString()
  abertura?: string | null;

  @ApiProperty({
    example: '20:00',
    maxLength: 5,
    pattern: '^([01]\\d|2[0-3]):(00|15|30|45)$',
    nullable: true,
    required: false,
  })
  @IsOptional()
  @IsString()
  fechamento?: string | null;
}
