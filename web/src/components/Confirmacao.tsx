'use client';

import { useEffect, useRef, type ReactNode } from 'react';

interface Props {
  aberta: boolean;
  titulo?: string;
  texto: string;
  children?: ReactNode;
  ocupado?: boolean;
  aoConfirmar: () => void;
  aoCancelar: () => void;
}

const FOCAVEIS = 'button:not([disabled]), input:not([disabled]), select:not([disabled])';

export function Confirmacao({ aberta, titulo = 'Confirmação', texto, children, ocupado, aoConfirmar, aoCancelar }: Props) {
  const caixa = useRef<HTMLDivElement>(null);
  const origem = useRef<Element | null>(null);

  useEffect(() => {
    if (!aberta) return;
    origem.current = document.activeElement;
    const primeiro = caixa.current?.querySelector<HTMLElement>(children ? 'input' : '[data-nao]');
    primeiro?.focus();
    return () => {
      const anterior = origem.current;
      if (anterior instanceof HTMLElement && document.body.contains(anterior)) anterior.focus();
    };
  }, [aberta]);

  useEffect(() => {
    if (!aberta) return;
    function teclado(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        if (!ocupado) aoCancelar();
      } else if (e.key === 'Tab' && caixa.current) {
        const itens = Array.from(caixa.current.querySelectorAll<HTMLElement>(FOCAVEIS));
        if (!itens.length) return;
        const i = itens.indexOf(document.activeElement as HTMLElement);
        if (e.shiftKey && i <= 0) {
          e.preventDefault();
          itens[itens.length - 1].focus();
        } else if (!e.shiftKey && i === itens.length - 1) {
          e.preventDefault();
          itens[0].focus();
        }
      }
    }
    document.addEventListener('keydown', teclado);
    return () => document.removeEventListener('keydown', teclado);
  }, [aberta, ocupado, aoCancelar]);

  if (!aberta) return null;

  return (
    <div
      className="overlay"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !ocupado) aoCancelar();
      }}
    >
      <div ref={caixa} className="modal" role="dialog" aria-modal="true" aria-labelledby="modalTitulo" aria-describedby="modalTexto">
        <h3 id="modalTitulo">{titulo}</h3>
        <p id="modalTexto">{texto}</p>
        {children && <div className="extra">{children}</div>}
        <div className="actions">
          <button type="button" data-nao onClick={aoCancelar} disabled={ocupado}>
            Não
          </button>
          <button
            type="button"
            className="primary"
            onClick={aoConfirmar}
            disabled={ocupado}
          >
            Sim
          </button>
        </div>
      </div>
    </div>
  );
}
