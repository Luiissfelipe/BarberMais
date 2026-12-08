import { applyDecorators } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiForbiddenResponse,
  ApiInternalServerErrorResponse,
  ApiNotFoundResponse,
  ApiServiceUnavailableResponse,
  ApiUnauthorizedResponse,
  ApiUnprocessableEntityResponse,
} from '@nestjs/swagger';
import { RespostaErroDto } from './resposta-erro.dto.js';

export function ApiErros() {
  return applyDecorators(
    ApiBadRequestResponse({
      description: 'Campo inválido ou requisição malformada',
      type: RespostaErroDto,
    }),
    ApiUnauthorizedResponse({
      description:
        'Sessão ausente, inválida ou expirada; credenciais inválidas',
      type: RespostaErroDto,
    }),
    ApiForbiddenResponse({
      description:
        'Sem permissão para a funcionalidade, acesso inativo ou troca de senha pendente (MSGE-54)',
      type: RespostaErroDto,
    }),
    ApiNotFoundResponse({
      description: 'Registro não encontrado (MSGE-56)',
      type: RespostaErroDto,
    }),
    ApiConflictResponse({
      description: 'Valor já cadastrado',
      type: RespostaErroDto,
    }),
    ApiUnprocessableEntityResponse({
      description: 'Regra de negócio recusou a operação',
      type: RespostaErroDto,
    }),
    ApiInternalServerErrorResponse({
      description: 'Falha inesperada (MSGE-57)',
      type: RespostaErroDto,
    }),
    ApiServiceUnavailableResponse({
      description:
        'Serviço de autenticação sem resposta (MSGE-57); não é sessão perdida',
      type: RespostaErroDto,
    }),
  );
}
