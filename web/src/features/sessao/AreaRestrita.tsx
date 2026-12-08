'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Cabecalho } from '@/components/Cabecalho';
import { Marca } from '@/components/Marca';
import { Mensagem } from '@/components/Mensagem';
import { SessaoContext, type ValorSessao } from '@/contexts/SessaoContext';
import { avisoDeErro, deixarAviso, type Aviso } from '@/lib/aviso';
import { ApiError, requestIdParaExibir, textoDoErro } from '@/lib/erros';
import { MSGS } from '@/lib/mensagens';
import { tokenAtual } from '@/lib/supabase';
import type { UsuarioAtual } from '@/lib/tipos';
import { sair as sairDaApi, usuarioAtual } from '@/services/auth';

type Estado =
  | { fase: 'carregando' }
  | { fase: 'pronto'; usuario: UsuarioAtual }
  | { fase: 'erro'; texto: string; requestId: string | null };

export function AreaRestrita({ children }: { children: ReactNode }) {
  const router = useRouter();
  const caminho = usePathname();
  const [estado, setEstado] = useState<Estado>({ fase: 'carregando' });
  const [tentativa, setTentativa] = useState(0);
  const [erroSaida, setErroSaida] = useState<Aviso | null>(null);

  useEffect(() => {
    let ativo = true;
    (async () => {
      try {
        if (!(await tokenAtual())) {
          router.replace('/login');
          return;
        }
        const usuario = await usuarioAtual();
        if (ativo) setEstado({ fase: 'pronto', usuario });
      } catch (erro) {
        if (!ativo) return;
        if (erro instanceof ApiError && (erro.status === 401 || erro.codigo === 'MSGE-49')) return;
        setEstado({
          fase: 'erro',
          texto: textoDoErro(erro),
          requestId: requestIdParaExibir(erro),
        });
      }
    })();
    return () => {
      ativo = false;
    };
  }, [router, tentativa]);

  const usuario = estado.fase === 'pronto' ? estado.usuario : null;
  const pendente = !!usuario?.trocaSenhaPendente;
  const foraDaTroca = caminho !== '/trocar-senha';

  useEffect(() => {
    if (pendente && foraDaTroca) router.replace('/trocar-senha');
  }, [pendente, foraDaTroca, router]);

  const atualizarUsuario = useCallback((novo: UsuarioAtual) => setEstado({ fase: 'pronto', usuario: novo }), []);

  const sair = useCallback(async () => {
    setErroSaida(null);
    try {
      await sairDaApi();
    } catch (erro) {
      setErroSaida(avisoDeErro(erro));
      window.scrollTo(0, 0);
      return;
    }
    deixarAviso({ tipo: 'ok', texto: MSGS.SAIU });
    router.replace('/login');
  }, [router]);

  const valor = useMemo<ValorSessao | null>(
    () => (usuario ? { usuario, atualizarUsuario, sair } : null),
    [usuario, atualizarUsuario, sair],
  );

  if (estado.fase === 'erro') {
    return (
      <>
        <header className="topo">
          <Marca href="/login" />
        </header>
        <main className="estreito">
          <div className="msg err" role="alert">
            {estado.texto}
            {estado.requestId && <span className="req-id">Código da requisição: {estado.requestId}</span>}
          </div>
          <button
            type="button"
            className="primary"
            onClick={() => {
              setEstado({ fase: 'carregando' });
              setTentativa((t) => t + 1);
            }}
          >
            Tentar novamente
          </button>
        </main>
      </>
    );
  }

  if (!valor || (pendente && foraDaTroca)) {
    return <div className="carregando">Carregando…</div>;
  }

  return (
    <SessaoContext.Provider value={valor}>
      <Cabecalho usuario={valor.usuario} aoSair={sair} />
      {erroSaida && (
        <div style={{ maxWidth: 1040, margin: '24px auto -10px', padding: '0 24px' }}>
          <Mensagem aviso={erroSaida} />
        </div>
      )}
      {children}
    </SessaoContext.Provider>
  );
}
