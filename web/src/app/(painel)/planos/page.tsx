import type { Metadata } from 'next';
import { TelaPlanos } from '@/features/planos/TelaPlanos';

export const metadata: Metadata = { title: 'BarberMais — Manter Planos de Assinatura' };

export default function PaginaPlanos() {
  return <TelaPlanos />;
}
