import type { Metadata } from 'next';
import { TelaBarbearia } from '@/features/barbearia/TelaBarbearia';

export const metadata: Metadata = { title: 'BarberMais — Manter Dados da Barbearia' };

export default function PaginaBarbearia() {
  return <TelaBarbearia />;
}
