import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsBoolean, IsEmail, IsOptional, IsString } from 'class-validator';
import { msge } from '../../common/mensagens/mensagens.js';
import { MaximoDeCaracteres, aparar } from '../../common/texto-dto.js';
import {
  ComissaoProfissional,
  EspecialidadeProfissional,
  NomeProfissional,
} from './campos-profissional.decorator.js';
import type { HorarioAtendimentoDto } from './horario-atendimento.dto.js';
import { ListaDeHorarios } from './lista-de-horarios.decorator.js';

const EMAIL_MAXIMO = 80;

export class EditarProfissionalDto {
  @NomeProfissional()
  nome!: string;

  @EspecialidadeProfissional()
  especialidade!: string;

  @ComissaoProfissional()
  percentualComissao!: number;

  @ApiProperty({
    example: 'carlos@barbermais.com',
    maxLength: EMAIL_MAXIMO,
    description:
      'E-mail de acesso. Se for diferente do atual, exige `confirmarAlteracaoEmail: true`',
  })
  @IsEmail({}, { message: msge('MSGE-04') })
  @MaximoDeCaracteres('E-mail de acesso', EMAIL_MAXIMO)
  @IsString({ message: msge('MSGE-04') })
  @Transform(aparar)
  email!: string;

  @ListaDeHorarios()
  horarios!: HorarioAtendimentoDto[];

  @ApiPropertyOptional({
    example: true,
    description:
      'Confirmação do Administrador para trocar o e-mail de acesso; sem ela, a troca é recusada com `CONFIRMACAO_NECESSARIA`',
  })
  @IsOptional()
  @IsBoolean()
  confirmarAlteracaoEmail?: boolean;
}
