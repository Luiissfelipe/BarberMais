import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsOptional, IsString, Matches, MaxLength } from 'class-validator';
import { SEM_CARACTERE_DE_CONTROLE, aparar } from '../../common/texto-dto.js';

export class PesquisarProfissionaisDto {
  @ApiPropertyOptional({
    example: 'carlos',
    maxLength: 60,
    description:
      'Código ou parte do nome, sem diferenciar maiúsculas, minúsculas e acentos; vazio lista todos',
  })
  @Transform(aparar)
  @IsOptional()
  @IsString()
  @MaxLength(60)
  @Matches(SEM_CARACTERE_DE_CONTROLE)
  busca?: string;
}
