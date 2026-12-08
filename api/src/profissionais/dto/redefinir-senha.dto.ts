import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';
import { msge } from '../../common/mensagens/mensagens.js';
import { SENHA_MAXIMA, SENHA_MINIMA } from '../../common/senha.js';

export class RedefinirSenhaDto {
  @ApiProperty({
    example: 'senha-temporaria-123',
    minLength: SENHA_MINIMA,
    maxLength: SENHA_MAXIMA,
    description:
      'Senha temporária informada pelo Administrador; o profissional deve trocá-la no primeiro acesso',
  })
  @MaxLength(SENHA_MAXIMA, { message: msge('MSGE-06') })
  @MinLength(SENHA_MINIMA, { message: msge('MSGE-06') })
  @IsNotEmpty({ message: msge('MSGE-06') })
  @IsString({ message: msge('MSGE-06') })
  senhaTemporaria!: string;

  @ApiPropertyOptional({
    example: true,
    description:
      'Confirmação do Administrador para redefinir a senha; sem ela, a redefinição é recusada com `CONFIRMACAO_REDEFINICAO_NECESSARIA`',
  })
  @IsOptional()
  @IsBoolean()
  confirmarRedefinicao?: boolean;
}
