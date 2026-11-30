import { ApiProperty } from '@nestjs/swagger';
import { Perfil } from '../perfil.js';

export class UsuarioAtualDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty()
  nome!: string;

  @ApiProperty()
  email!: string;

  @ApiProperty({
    description:
      'Quando verdadeiro, o painel só libera a troca de senha e a saída',
  })
  trocaSenhaPendente!: boolean;

  @ApiProperty({ enum: Perfil, isArray: true })
  perfis!: Perfil[];
}
