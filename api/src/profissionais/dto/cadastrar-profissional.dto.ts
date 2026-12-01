import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsEmail,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateIf,
} from 'class-validator';
import { DuasCasasDecimais } from '../../common/duas-casas-decimais.js';
import { msge } from '../../common/mensagens/mensagens.js';
import {
  COM_CARACTERE_VISIVEL,
  SEM_CARACTERE_INVISIVEL,
  aparar,
  textoObrigatorio,
} from '../../common/texto-dto.js';
import type { HorarioAtendimentoDto } from './horario-atendimento.dto.js';
import { ListaDeHorarios } from './lista-de-horarios.decorator.js';

const COMISSAO_MINIMA = 0;
const COMISSAO_MAXIMA = 100;
const SENHA_MINIMA = 8;
const SENHA_MAXIMA = 64;
const EMAIL_MAXIMO = 80;

function semAdministrador(dto: CadastrarProfissionalDto): boolean {
  return dto.cadastrarAdministrador !== true;
}

export class CadastrarProfissionalDto {
  @ApiProperty({ example: 'Carlos Souza', maxLength: 60 })
  @Matches(SEM_CARACTERE_INVISIVEL)
  @Matches(COM_CARACTERE_VISIVEL, { message: msge('MSGE-01') })
  @textoObrigatorio(60, 'MSGE-01')
  nome!: string;

  @ApiProperty({ example: 'Corte masculino', maxLength: 40 })
  @Matches(SEM_CARACTERE_INVISIVEL)
  @Matches(COM_CARACTERE_VISIVEL, { message: msge('MSGE-02') })
  @textoObrigatorio(40, 'MSGE-02')
  especialidade!: string;

  @ApiProperty({
    example: 40.5,
    minimum: COMISSAO_MINIMA,
    maximum: COMISSAO_MAXIMA,
    multipleOf: 0.01,
  })
  @Max(COMISSAO_MAXIMA, { message: msge('MSGE-03') })
  @Min(COMISSAO_MINIMA, { message: msge('MSGE-03') })
  @DuasCasasDecimais({ message: msge('MSGE-03') })
  @IsNumber(
    { allowNaN: false, allowInfinity: false },
    { message: msge('MSGE-03') },
  )
  percentualComissao!: number;

  @ApiPropertyOptional({
    example: false,
    description:
      'Cadastra o Administrador autenticado como profissional, sem criar outra conta; nesse caso `email` e `senha` não são aceitos',
  })
  @IsOptional()
  @IsBoolean()
  cadastrarAdministrador?: boolean;

  @ApiPropertyOptional({
    example: 'carlos@barbermais.com',
    maxLength: EMAIL_MAXIMO,
    description: 'Obrigatório, a menos que `cadastrarAdministrador` seja true',
  })
  @ValidateIf(semAdministrador)
  @MaxLength(EMAIL_MAXIMO, { message: msge('MSGE-04') })
  @IsEmail({}, { message: msge('MSGE-04') })
  @IsString({ message: msge('MSGE-04') })
  @Transform(aparar)
  email?: string;

  @ApiPropertyOptional({
    example: 'senha-inicial-123',
    minLength: SENHA_MINIMA,
    maxLength: SENHA_MAXIMA,
    description: 'Obrigatória, a menos que `cadastrarAdministrador` seja true',
  })
  @ValidateIf(semAdministrador)
  @MaxLength(SENHA_MAXIMA, { message: msge('MSGE-06') })
  @MinLength(SENHA_MINIMA, { message: msge('MSGE-06') })
  @IsNotEmpty({ message: msge('MSGE-06') })
  @IsString({ message: msge('MSGE-06') })
  senha?: string;

  @ListaDeHorarios()
  horarios!: HorarioAtendimentoDto[];
}
