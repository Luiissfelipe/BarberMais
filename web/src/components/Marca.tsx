import Link from 'next/link';

export function Marca({ href = '/painel' }: { href?: string }) {
  return (
    <Link href={href} className="brand" aria-label="BarberMais - painel inicial">
      <svg width="36" height="36" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <rect width="48" height="48" rx="4" fill="#f5c518" />
        <path d="M24 8 L24 40" stroke="#0a0a0a" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M16 12 Q24 8 32 12" stroke="#0a0a0a" strokeWidth="2.5" strokeLinecap="round" fill="none" />
        <circle cx="16" cy="18" r="4" fill="#0a0a0a" />
        <circle cx="32" cy="18" r="4" fill="#0a0a0a" />
        <path d="M16 22 L16 36 Q16 38 18 38 L20 38" stroke="#0a0a0a" strokeWidth="2" strokeLinecap="round" fill="none" />
        <path d="M32 22 L32 36 Q32 38 30 38 L28 38" stroke="#0a0a0a" strokeWidth="2" strokeLinecap="round" fill="none" />
        <path d="M20 38 Q24 40 28 38" stroke="#0a0a0a" strokeWidth="2" strokeLinecap="round" fill="none" />
      </svg>
      <span className="name">
        BARBER<em>MAIS</em>
      </span>
    </Link>
  );
}
