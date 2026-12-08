export interface ItemErro {
  campo: string;
  codigo: string;
  message: string;
}

export class ApiError extends Error {
  readonly status: number;
  readonly codigo: string;
  readonly requestId: string | null;
  readonly erros: ItemErro[];

  constructor(status: number, codigo: string, mensagem: string, requestId: string | null, erros: ItemErro[] = []) {
    super(mensagem);
    this.name = 'ApiError';
    this.status = status;
    this.codigo = codigo;
    this.requestId = requestId;
    this.erros = erros;
  }

  get campos(): string[] {
    return this.erros.map((e) => e.campo.split('.')[0]);
  }
}

export const MENSAGEM_SEM_CONEXAO =
  'Não foi possível conectar ao servidor. Verifique a sua conexão e tente novamente.';
export const MENSAGEM_ERRO_INESPERADO =
  'Ocorreu um erro inesperado. Tente novamente em instantes.';

export function requestIdParaExibir(erro: unknown): string | null {
  return erro instanceof ApiError && erro.status >= 500 ? erro.requestId : null;
}

export function textoDoErro(erro: unknown): string {
  if (erro instanceof ApiError) return erro.message;
  return MENSAGEM_ERRO_INESPERADO;
}
