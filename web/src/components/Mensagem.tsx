import type { Aviso } from '@/lib/aviso';

export function Mensagem({ aviso }: { aviso: Aviso | null }) {
  if (!aviso) return null;
  return (
    <div className={`msg ${aviso.tipo}`} role={aviso.tipo === 'err' ? 'alert' : 'status'}>
      {aviso.texto}
      {aviso.tipo === 'err' && aviso.requestId && (
        <span className="req-id">Código da requisição: {aviso.requestId}</span>
      )}
    </div>
  );
}
