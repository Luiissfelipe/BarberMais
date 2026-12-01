import { ApiProperty } from '@nestjs/swagger';
import { StatusCliente } from '../../generated/prisma/enums.js';

export class ClienteDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ example: 1 })
  codigo!: number;

  @ApiProperty({ example: 'João da Silva', maxLength: 60 })
  nome!: string;

  @ApiProperty({ example: '(11) 91234-5678', maxLength: 15 })
  telefone!: string;

  @ApiProperty({ enum: StatusCliente, example: StatusCliente.ATIVO })
  status!: StatusCliente;
}
