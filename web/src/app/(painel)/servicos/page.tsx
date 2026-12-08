import type { Metadata } from 'next';
import { TelaServicos } from '@/features/servicos/TelaServicos';

export const metadata: Metadata = { title: 'BarberMais — Manter Serviços' };

export default function PaginaServicos() {
  return <TelaServicos />;
}
