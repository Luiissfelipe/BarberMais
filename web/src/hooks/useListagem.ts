'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { avisoDeErro, type Aviso } from '@/lib/aviso';

interface OpcoesCarga {
  aviso?: Aviso | null;
  focoId?: string;
  avisarVazio?: boolean;
}

export function useListagem<T extends { id: string }>(buscar: (termo: string) => Promise<T[]>, mensagemVazio: string) {
  const [termo, setTermo] = useState('');
  const [itens, setItens] = useState<T[] | null>(null);
  const [aviso, setAviso] = useState<Aviso | null>(null);
  const [carregando, setCarregando] = useState(false);
  const ultimaBusca = useRef('');
  const pedido = useRef(0);

  const carregar = useCallback(
    async (busca: string, opcoes: OpcoesCarga = {}) => {
      const meu = ++pedido.current;
      setCarregando(true);
      try {
        let termoUsado = busca.trim();
        let lista = await buscar(termoUsado);
        if (opcoes.focoId && termoUsado && !lista.some((i) => i.id === opcoes.focoId)) {
          termoUsado = '';
          lista = await buscar('');
        }
        if (meu !== pedido.current) return;
        ultimaBusca.current = termoUsado;
        setTermo(termoUsado);
        setItens(lista);
        if (opcoes.aviso) setAviso(opcoes.aviso);
        else if (opcoes.avisarVazio && !lista.length) setAviso({ tipo: 'err', texto: mensagemVazio });
        else setAviso(null);
      } catch (erro) {
        if (meu !== pedido.current) return;
        setAviso(avisoDeErro(erro));
      } finally {
        if (meu === pedido.current) setCarregando(false);
      }
    },
    [buscar, mensagemVazio],
  );

  useEffect(() => {
    void carregar('');
  }, [carregar]);

  return {
    termo,
    setTermo,
    itens,
    aviso,
    setAviso,
    carregando,
    pesquisar: () => carregar(termo, { avisarVazio: true }),
    recarregar: (opcoes: OpcoesCarga = {}) => carregar(ultimaBusca.current, opcoes),
  };
}
