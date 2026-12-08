import { ApiProperty } from '@nestjs/swagger';
import { StatusCadastro } from '../../generated/prisma/enums.js';
import { HorarioAtendimentoRespostaDto } from './horario-atendimento-resposta.dto.js';

export class ProfissionalDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ example: 1 })
  codigo!: number;

  @ApiProperty({ example: 'Carlos Souza' })
  nome!: string;

  @ApiProperty({ example: 'Corte masculino' })
  especialidade!: string;

  @ApiProperty({ example: 40.5 })
  percentualComissao!: number;

  @ApiProperty({
    enum: StatusCadastro,
    enumName: 'StatusCadastro',
    example: 'ATIVO',
  })
  status!: StatusCadastro;

  @ApiProperty({ example: 'carlos@barbermais.com' })
  email!: string;

  @ApiProperty({ type: [HorarioAtendimentoRespostaDto] })
  horarios!: HorarioAtendimentoRespostaDto[];
}
