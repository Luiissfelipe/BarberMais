import type { Metadata } from 'next';
import { TelaProfissionais } from '@/features/profissionais/TelaProfissionais';

export const metadata: Metadata = { title: 'BarberMais — Manter Profissionais' };

export default function PaginaProfissionais() {
  return <TelaProfissionais />;
}
