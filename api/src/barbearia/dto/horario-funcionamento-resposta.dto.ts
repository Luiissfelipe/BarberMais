import { ApiProperty } from '@nestjs/swagger';
import { DiaSemana } from '../../generated/prisma/enums.js';

export class HorarioFuncionamentoRespostaDto {
  @ApiProperty({ enum: DiaSemana, enumName: 'DiaSemana', example: 'SEGUNDA' })
  diaSemana!: DiaSemana;

  @ApiProperty({ example: true })
  aberto!: boolean;

  @ApiProperty({ example: '08:00', maxLength: 5, nullable: true })
  abertura!: string | null;

  @ApiProperty({ example: '20:00', maxLength: 5, nullable: true })
  fechamento!: string | null;
}
