import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
  ValidateIf,
} from 'class-validator';
import { msge } from '../../common/mensagens/mensagens.js';
import { SENHA_MAXIMA, SENHA_MINIMA } from '../../common/senha.js';
import { MaximoDeCaracteres, aparar } from '../../common/texto-dto.js';
import {
  ComissaoProfissional,
  EspecialidadeProfissional,
  NomeProfissional,
} from './campos-profissional.decorator.js';
import type { HorarioAtendimentoDto } from './horario-atendimento.dto.js';
import { ListaDeHorarios } from './lista-de-horarios.decorator.js';

const EMAIL_MAXIMO = 80;

function semAdministrador(dto: CadastrarProfissionalDto): boolean {
  return dto.cadastrarAdministrador !== true;
}

export class CadastrarProfissionalDto {
  @NomeProfissional()
  nome!: string;

  @EspecialidadeProfissional()
  especialidade!: string;

  @ComissaoProfissional()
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
  @IsEmail({}, { message: msge('MSGE-04') })
  @MaximoDeCaracteres('E-mail de acesso', EMAIL_MAXIMO)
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
