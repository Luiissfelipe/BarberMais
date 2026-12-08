'use client';

import { useCallback, useState } from 'react';
import type { Aviso } from '@/lib/aviso';
import { ApiError, requestIdParaExibir, textoDoErro } from '@/lib/erros';

export function useErros() {
  const [aviso, setAviso] = useState<Aviso | null>(null);
  const [invalidos, setInvalidos] = useState<string[]>([]);

  const falha = useCallback((texto: string, campos: string[] = [], requestId: string | null = null) => {
    setAviso({ tipo: 'err', texto, requestId });
    setInvalidos(campos);
    window.scrollTo(0, 0);
  }, []);

  const falhaDaApi = useCallback(
    (erro: unknown, camposPorCodigo: Record<string, string[]> = {}) => {
      const api = erro instanceof ApiError ? erro : null;
      const campos = api?.campos.length ? api.campos : (api && camposPorCodigo[api.codigo]) || [];
      falha(textoDoErro(erro), campos, requestIdParaExibir(erro));
    },
    [falha],
  );

  const limpar = useCallback(() => {
    setAviso(null);
    setInvalidos([]);
  }, []);

  const classe = useCallback(
    (campo: string, base = 'f') => (invalidos.includes(campo) ? `${base} invalid` : base),
    [invalidos],
  );

  return { aviso, setAviso, invalidos, setInvalidos, falha, falhaDaApi, limpar, classe };
}
