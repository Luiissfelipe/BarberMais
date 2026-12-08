'use client';

import { requestIdParaExibir, textoDoErro } from './erros';

export type TipoAviso = 'ok' | 'err';

export interface Aviso {
  tipo: TipoAviso;
  texto: string;
  requestId?: string | null;
}

const CHAVE = 'barbermais:aviso';

export function deixarAviso(aviso: Aviso): void {
  try {
    window.sessionStorage.setItem(CHAVE, JSON.stringify(aviso));
  } catch {
  }
}

export function lerAviso(): Aviso | null {
  try {
    const bruto = window.sessionStorage.getItem(CHAVE);
    if (!bruto) return null;
    window.sessionStorage.removeItem(CHAVE);
    return JSON.parse(bruto) as Aviso;
  } catch {
    return null;
  }
}

export function avisoDeErro(erro: unknown): Aviso {
  return { tipo: 'err', texto: textoDoErro(erro), requestId: requestIdParaExibir(erro) };
}
