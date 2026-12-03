import { ApiProperty } from '@nestjs/swagger';
import { StatusCadastro } from '../../generated/prisma/enums.js';

export class ServicoDoPlanoDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ example: 1 })
  codigo!: number;

  @ApiProperty({ example: 'Corte de cabelo', maxLength: 60 })
  nome!: string;

  @ApiProperty({ enum: StatusCadastro, example: StatusCadastro.ATIVO })
  status!: StatusCadastro;
}

export class PlanoDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ example: 1 })
  codigo!: number;

  @ApiProperty({ example: 'Plano Corte e Barba', maxLength: 60 })
  nome!: string;

  @ApiProperty({ example: 'Mensal' })
  periodicidade!: string;

  @ApiProperty({ example: 119.9 })
  preco!: number;

  @ApiProperty({ enum: StatusCadastro, example: StatusCadastro.ATIVO })
  status!: StatusCadastro;

  @ApiProperty({ type: [ServicoDoPlanoDto] })
  servicos!: ServicoDoPlanoDto[];
}
