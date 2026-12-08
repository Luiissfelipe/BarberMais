import Link from 'next/link';
import { Marca } from '@/components/Marca';

export default function NaoEncontrada() {
  return (
    <>
      <header className="topo">
        <Marca />
      </header>
      <main className="estreito">
        <div className="eyebrow">Página não encontrada</div>
        <h1>
          Endereço <em>inválido</em>
        </h1>
        <p className="sub">A página que você tentou abrir não existe.</p>
        <Link href="/painel" className="botao">
          Voltar ao painel
        </Link>
      </main>
    </>
  );
}
