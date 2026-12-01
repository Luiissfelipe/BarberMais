import { ApiProperty } from '@nestjs/swagger';
import { IsIn, IsNumber, Matches, Max, Min } from 'class-validator';
import { DuasCasasDecimais } from '../../common/duas-casas-decimais.js';
import { msge } from '../../common/mensagens/mensagens.js';
import { textoObrigatorio } from '../../common/texto-dto.js';

const DURACAO_MINIMA = 15;
const DURACAO_MAXIMA = 480;
const PRECO_MINIMO = 0.01;
const PRECO_MAXIMO = 999999.99;

const DURACOES_VALIDAS = Array.from(
  { length: DURACAO_MAXIMA / DURACAO_MINIMA },
  (_, indice) => (indice + 1) * DURACAO_MINIMA,
);

const SEM_CARACTERE_INVISIVEL = /^[^\p{Cf}]*$/u;
const COM_CARACTERE_VISIVEL = /[^\s\p{Cf}]/u;

export class DadosServicoDto {
  @ApiProperty({ example: 'Corte e barba', maxLength: 60 })
  @Matches(SEM_CARACTERE_INVISIVEL)
  @Matches(COM_CARACTERE_VISIVEL, { message: msge('MSGE-19') })
  @textoObrigatorio(60, 'MSGE-19')
  nome!: string;

  @ApiProperty({
    example: 45,
    minimum: DURACAO_MINIMA,
    maximum: DURACAO_MAXIMA,
    multipleOf: DURACAO_MINIMA,
  })
  @IsIn(DURACOES_VALIDAS, { message: msge('MSGE-20') })
  duracaoMin!: number;

  @ApiProperty({
    example: 60,
    minimum: PRECO_MINIMO,
    maximum: PRECO_MAXIMO,
    multipleOf: 0.01,
  })
  @Max(PRECO_MAXIMO, { message: msge('MSGE-21') })
  @Min(PRECO_MINIMO, { message: msge('MSGE-21') })
  @DuasCasasDecimais({ message: msge('MSGE-21') })
  @IsNumber(
    { allowNaN: false, allowInfinity: false },
    { message: msge('MSGE-21') },
  )
  preco!: number;
}
