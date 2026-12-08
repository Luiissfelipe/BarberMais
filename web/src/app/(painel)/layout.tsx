import type { ReactNode } from 'react';
import { AreaRestrita } from '@/features/sessao/AreaRestrita';

export default function LayoutPainel({ children }: { children: ReactNode }) {
  return <AreaRestrita>{children}</AreaRestrita>;
}
