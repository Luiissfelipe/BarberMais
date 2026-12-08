import { ApiProperty } from '@nestjs/swagger';
import { HorarioFuncionamentoRespostaDto } from './horario-funcionamento-resposta.dto.js';

export class BarbeariaDto {
  @ApiProperty({ example: '76380-000', maxLength: 9 })
  cep!: string;

  @ApiProperty({ example: 'Rua Exemplo', maxLength: 60 })
  logradouro!: string;

  @ApiProperty({ example: '100', maxLength: 10 })
  numero!: string;

  @ApiProperty({
    type: String,
    example: 'Sala 2',
    maxLength: 40,
    nullable: true,
  })
  complemento!: string | null;

  @ApiProperty({ example: 'Centro', maxLength: 40 })
  bairro!: string;

  @ApiProperty({ example: 'Goianésia', maxLength: 40 })
  cidade!: string;

  @ApiProperty({ example: 'GO', maxLength: 2 })
  uf!: string;

  @ApiProperty({ type: [HorarioFuncionamentoRespostaDto] })
  horarios!: HorarioFuncionamentoRespostaDto[];
}
