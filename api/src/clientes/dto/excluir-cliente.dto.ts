import { ApiProperty } from '@nestjs/swagger';
import { IsString, Matches } from 'class-validator';
import { FORMATO_DATA } from '../../common/data-civil.js';
import { msge } from '../../common/mensagens/mensagens.js';

export class ExcluirClienteDto {
  @ApiProperty({
    example: '2026-12-01',
    format: 'date',
    pattern: FORMATO_DATA.source,
    description:
      'Data em que o titular pediu a exclusão, no formato aaaa-mm-dd; deve ser um dia real e não posterior a hoje (dia de Brasília)',
  })
  @Matches(FORMATO_DATA, { message: msge('MSGE-16') })
  @IsString({ message: msge('MSGE-16') })
  dataSolicitacao!: string;
}
