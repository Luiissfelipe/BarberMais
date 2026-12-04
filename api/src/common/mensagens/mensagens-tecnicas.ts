import type { EntradaMensagem } from './entrada-mensagem.js';

export const MensagensTecnicas = {
  CONFIRMACAO_NECESSARIA: {
    codigo: 'CONFIRMACAO_NECESSARIA',
    status: 409,
    texto: 'Este e-mail é usado no login do profissional. Deseja alterá-lo?',
  },
  CONFIRMACAO_REDEFINICAO_NECESSARIA: {
    codigo: 'CONFIRMACAO_REDEFINICAO_NECESSARIA',
    status: 409,
    texto:
      'Tem certeza que deseja redefinir a senha deste profissional? O profissional deverá trocá-la no primeiro acesso.',
  },
  NAO_ENCONTRADO: {
    codigo: 'NAO_ENCONTRADO',
    status: 404,
    texto: 'Recurso não encontrado.',
  },
  REQUISICAO_INVALIDA: {
    codigo: 'REQUISICAO_INVALIDA',
    status: 400,
    texto: 'Requisição inválida.',
  },
  CAMPO_INVALIDO: {
    codigo: 'CAMPO_INVALIDO',
    status: 400,
    texto: 'Campo inválido.',
  },
  CAMPO_NAO_PERMITIDO: {
    codigo: 'CAMPO_NAO_PERMITIDO',
    status: 400,
    texto: 'Campo não permitido.',
  },
} as const satisfies Record<string, EntradaMensagem>;
