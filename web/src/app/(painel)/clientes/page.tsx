import type { Metadata } from 'next';
import { TelaClientes } from '@/features/clientes/TelaClientes';

export const metadata: Metadata = { title: 'BarberMais — Manter Clientes' };

export default function PaginaClientes() {
  return <TelaClientes />;
}
