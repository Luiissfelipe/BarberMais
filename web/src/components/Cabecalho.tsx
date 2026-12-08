'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { Marca } from './Marca';
import { ehAdministrador } from '@/lib/permissoes';
import type { UsuarioAtual } from '@/lib/tipos';

interface Props {
  usuario: UsuarioAtual;
  aoSair: () => Promise<void>;
}

export function Cabecalho({ usuario, aoSair }: Props) {
  const caminho = usePathname();
  const [saindo, setSaindo] = useState(false);
  const pendente = usuario.trocaSenhaPendente;
  const admin = ehAdministrador(usuario);

  async function sair() {
    setSaindo(true);
    try {
      await aoSair();
    } finally {
      setSaindo(false);
    }
  }

  return (
    <header className="topo">
      <Marca />
      <div className="direita">
        <div className="user">
          {usuario.nome} <span className="perfil">· {admin ? 'Administrador' : 'Profissional'}</span>
        </div>
        <nav className="acoes-topo" aria-label="Conta">
          {!pendente && caminho !== '/painel' && (
            <Link href="/painel" className="botao">
              Painel
            </Link>
          )}
          {!pendente && caminho !== '/trocar-senha' && (
            <Link href="/trocar-senha" className="botao">
              Trocar senha
            </Link>
          )}
          <button type="button" onClick={sair} disabled={saindo}>
            Sair
          </button>
        </nav>
      </div>
    </header>
  );
}
