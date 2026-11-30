import { SetMetadata } from '@nestjs/common';

export const CHAVE_PERMITIR_COM_TROCA_PENDENTE = 'permitirComTrocaPendente';

export const PermitirComTrocaPendente = () =>
  SetMetadata(CHAVE_PERMITIR_COM_TROCA_PENDENTE, true);
