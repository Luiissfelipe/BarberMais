import { ApiProperty } from '@nestjs/swagger';

export class ProfissionalPublicoDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ example: 'Carlos Souza' })
  nome!: string;

  @ApiProperty({ example: 'Corte masculino' })
  especialidade!: string;
}
