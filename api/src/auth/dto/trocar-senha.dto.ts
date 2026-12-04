import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, MaxLength, MinLength } from 'class-validator';
import { msge } from '../../common/mensagens/mensagens.js';
import { SENHA_MAXIMA, SENHA_MINIMA } from '../../common/senha.js';

export class TrocarSenhaDto {
  @ApiProperty({ example: 'senha-em-uso', maxLength: 64 })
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

  @ApiProperty({ example: 'nova-senha-123', maxLength: 64 })
  @IsString({ message: msge('MSGE-43') })
  @IsNotEmpty({ message: msge('MSGE-43') })
  confirmacao!: string;
}
