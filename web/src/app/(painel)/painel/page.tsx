'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Mensagem } from '@/components/Mensagem';
import { Titulo } from '@/components/Titulo';
import { useSessao } from '@/contexts/SessaoContext';
import { lerAviso, type Aviso } from '@/lib/aviso';
import { MODULOS, ROTULO_NIVEL, ehAdministrador, nivelDeAcesso } from '@/lib/permissoes';

export default function PaginaPainel() {
  const { usuario } = useSessao();
  const [aviso, setAviso] = useState<Aviso | null>(null);
  const admin = ehAdministrador(usuario);

  useEffect(() => {
    const deixado = lerAviso();
    if (deixado) setAviso(deixado);
  }, []);

  return (
    <main>
      <Titulo sobretitulo={admin ? 'Painel administrativo' : 'Painel do profissional'} inicio="Painel" destaque="inicial">
        Você entrou como {admin ? 'Administrador' : 'Profissional'}. Estão disponíveis as funcionalidades do seu perfil.
      </Titulo>
      <Mensagem aviso={aviso} />
      <div className="painel-grid">
        {MODULOS.map((m) => (
          <section key={m.modulo} className="painel-card">
            <h2>{m.titulo}</h2>
            <p>{m.descricao}</p>
            <div className="rodape-card">
              <span className="nivel">{ROTULO_NIVEL[nivelDeAcesso(usuario, m.modulo)]}</span>
              <Link href={m.rota} className="botao">
                Abrir
              </Link>
            </div>
          </section>
        ))}
      </div>
    </main>
  );
}
