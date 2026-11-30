import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class SessaoDto {
  @ApiProperty()
  access_token!: string;

  @ApiProperty()
  refresh_token!: string;

  @ApiProperty({ example: 3600, description: 'Validade do token, em segundos' })
  expires_in!: number;

  @ApiPropertyOptional({
    example: 1790000000,
    description: 'Instante de expiração do token, em segundos desde 1970',
  })
  expires_at?: number;

  @ApiProperty({ example: 'bearer' })
  token_type!: string;
}
