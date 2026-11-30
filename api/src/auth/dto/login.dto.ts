import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEmail, IsNotEmpty, IsString } from 'class-validator';
import { normalizarEmail } from '../../common/normalizar-email.js';
import { msge } from '../../common/mensagens/mensagens.js';

export class LoginDto {
  @ApiProperty({ example: 'maria@barbearia.com', maxLength: 80 })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? normalizarEmail(value) : value,
  )
  @IsEmail({}, { message: msge('MSGE-04') })
  @IsNotEmpty({ message: msge('MSGE-37') })
  email!: string;

  @ApiProperty({ example: 'senha-do-usuario', maxLength: 64 })
  @IsNotEmpty({ message: msge('MSGE-38') })
  @IsString({ message: msge('MSGE-38') })
  senha!: string;
}
