import { ApiProperty } from '@nestjs/swagger';
import { StatusCadastro } from '../../generated/prisma/enums.js';

export class ServicoDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ example: 1 })
  codigo!: number;

  @ApiProperty({ example: 'Corte e barba', maxLength: 60 })
  nome!: string;

  @ApiProperty({ example: 45 })
  duracaoMin!: number;

  @ApiProperty({ example: 60 })
  preco!: number;

  @ApiProperty({ enum: StatusCadastro, example: StatusCadastro.ATIVO })
  status!: StatusCadastro;

  @ApiProperty({
    example: 2,
    description: 'Quantos planos ativos incluem o serviço',
  })
  planosAtivos!: number;
}
