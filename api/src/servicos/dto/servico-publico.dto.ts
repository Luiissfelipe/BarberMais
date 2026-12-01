import { ApiProperty } from '@nestjs/swagger';

export class ServicoPublicoDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ example: 'Corte e barba', maxLength: 60 })
  nome!: string;

  @ApiProperty({ example: 45 })
  duracaoMin!: number;

  @ApiProperty({ example: 60 })
  preco!: number;
}
