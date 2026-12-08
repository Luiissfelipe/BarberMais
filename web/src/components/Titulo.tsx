import type { ReactNode } from 'react';

interface Props {
  sobretitulo: string;
  inicio: string;
  destaque: string;
  children?: ReactNode;
}

export function Titulo({ sobretitulo, inicio, destaque, children }: Props) {
  return (
    <>
      <div className="eyebrow">{sobretitulo}</div>
      <h1>
        {inicio} <em>{destaque}</em>
      </h1>
      {children && <p className="sub">{children}</p>}
    </>
  );
}
