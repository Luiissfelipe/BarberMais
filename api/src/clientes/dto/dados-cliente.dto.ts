import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsString, Matches } from 'class-validator';
import { msge } from '../../common/mensagens/mensagens.js';
import {
  COM_CARACTERE_VISIVEL,
  SEM_CARACTERE_INVISIVEL,
  aparar,
  textoObrigatorio,
} from '../../common/texto-dto.js';

const FORMATO_TELEFONE = /^\(\d{2}\) (?:\d{5}|\d{4})-\d{4}$/;

export class DadosClienteDto {
  @ApiProperty({ example: 'João da Silva', maxLength: 60 })
  @Matches(SEM_CARACTERE_INVISIVEL)
  @Matches(COM_CARACTERE_VISIVEL, { message: msge('MSGE-13') })
  @textoObrigatorio('Nome', 60, 'MSGE-13')
  nome!: string;

  @ApiProperty({
    example: '(11) 91234-5678',
    maxLength: 15,
    pattern: FORMATO_TELEFONE.source,
    description: 'Com DDD, no formato (00) 00000-0000 ou (00) 0000-0000',
  })
  @Matches(FORMATO_TELEFONE, { message: msge('MSGE-14') })
  @IsString({ message: msge('MSGE-14') })
  @Transform(aparar)
  telefone!: string;
}
