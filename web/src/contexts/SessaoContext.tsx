'use client';

import { createContext, useContext } from 'react';
import type { UsuarioAtual } from '@/lib/tipos';

export interface ValorSessao {
  usuario: UsuarioAtual;
  atualizarUsuario: (usuario: UsuarioAtual) => void;
  sair: () => Promise<void>;
}

export const SessaoContext = createContext<ValorSessao | null>(null);

export function useSessao(): ValorSessao {
  const valor = useContext(SessaoContext);
  if (!valor) throw new Error('useSessao só pode ser usado dentro da área restrita.');
  return valor;
}
