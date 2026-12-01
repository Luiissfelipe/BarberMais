import { ApiProperty } from '@nestjs/swagger';
import { DiaSemana } from '../../generated/prisma/enums.js';

export class HorarioAtendimentoRespostaDto {
  @ApiProperty({ enum: DiaSemana, enumName: 'DiaSemana', example: 'SEGUNDA' })
  diaSemana!: DiaSemana;

  @ApiProperty({ example: '08:00' })
  inicio!: string;

  @ApiProperty({ example: '18:00' })
  fim!: string;

  @ApiProperty({ example: '12:00', nullable: true })
  pausaInicio!: string | null;

  @ApiProperty({ example: '13:00', nullable: true })
  pausaFim!: string | null;
}
