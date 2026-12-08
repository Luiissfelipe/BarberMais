'use client';

interface Props {
  valor: string;
  aoMudar: (valor: string) => void;
  aoPesquisar: () => void;
  placeholder: string;
  rotulo: string;
  textoNovo?: string;
  aoNovo?: () => void;
  ocupado?: boolean;
}

export function BarraPesquisa({ valor, aoMudar, aoPesquisar, placeholder, rotulo, textoNovo, aoNovo, ocupado }: Props) {
  return (
    <div className="toolbar">
      <div className="search">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#8a8a8a" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
          <circle cx="11" cy="11" r="7" />
          <path d="M20 20l-3.5-3.5" />
        </svg>
        <input
          type="text"
          value={valor}
          onChange={(e) => aoMudar(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') aoPesquisar();
          }}
          placeholder={placeholder}
          maxLength={60}
          aria-label={rotulo}
        />
      </div>
      <button type="button" onClick={aoPesquisar} disabled={ocupado}>
        Pesquisar
      </button>
      {textoNovo && aoNovo && (
        <button type="button" className="primary" onClick={aoNovo}>
          {textoNovo}
        </button>
      )}
    </div>
  );
}
