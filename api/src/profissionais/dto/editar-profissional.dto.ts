import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsEmail,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import { msge } from '../../common/mensagens/mensagens.js';
import { aparar } from '../../common/texto-dto.js';
import {
  ComissaoProfissional,
  EspecialidadeProfissional,
  NomeProfissional,
} from './campos-profissional.decorator.js';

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
  @MaxLength(EMAIL_MAXIMO, { message: msge('MSGE-04') })
  @IsEmail({}, { message: msge('MSGE-04') })
  @IsString({ message: msge('MSGE-04') })
  @Transform(aparar)
  email!: string;

  @ApiPropertyOptional({
    example: true,
    description:
      'Confirmação do Administrador para trocar o e-mail de acesso; sem ela, a troca é recusada com `CONFIRMACAO_NECESSARIA`',
  })
  @IsOptional()
  @IsBoolean()
  confirmarAlteracaoEmail?: boolean;
}
