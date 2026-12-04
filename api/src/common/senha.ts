export const SENHA_MINIMA = 8;
export const SENHA_MAXIMA = 64;
const SENHA_MAXIMA_EM_BYTES = 72;

/** Indica se a senha passa do máximo de bytes que o serviço de autenticação aceita. */
export function excedeBytesDaSenha(senha: string): boolean {
  return Buffer.byteLength(senha) > SENHA_MAXIMA_EM_BYTES;
}
