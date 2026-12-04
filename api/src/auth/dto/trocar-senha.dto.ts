import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, MaxLength, MinLength } from 'class-validator';
import {
  Mensagens,
  msge,
  msgePreenchida,
} from '../../common/mensagens/mensagens.js';
import { SENHA_MAXIMA, SENHA_MINIMA } from '../../common/senha.js';

export class TrocarSenhaDto {
  @ApiProperty({ example: 'senha-em-uso', maxLength: SENHA_MAXIMA })
  @MaxLength(
    SENHA_MAXIMA,
    msgePreenchida(Mensagens.MSGE_55('Senha atual', SENHA_MAXIMA)),
  )
  @IsString({ message: msge('MSGE-41') })
  @IsNotEmpty({ message: msge('MSGE-41') })
  senhaAtual!: string;

  @ApiProperty({
    example: 'nova-senha-123',
    minLength: SENHA_MINIMA,
    maxLength: SENHA_MAXIMA,
  })
  @MaxLength(SENHA_MAXIMA, { message: msge('MSGE-06') })
  @MinLength(SENHA_MINIMA, { message: msge('MSGE-06') })
  @IsString({ message: msge('MSGE-42') })
  @IsNotEmpty({ message: msge('MSGE-42') })
  novaSenha!: string;

  @ApiProperty({ example: 'nova-senha-123', maxLength: SENHA_MAXIMA })
  @MaxLength(
    SENHA_MAXIMA,
    msgePreenchida(Mensagens.MSGE_55('Confirmar nova senha', SENHA_MAXIMA)),
  )
  @IsString({ message: msge('MSGE-43') })
  @IsNotEmpty({ message: msge('MSGE-43') })
  confirmacao!: string;
}
