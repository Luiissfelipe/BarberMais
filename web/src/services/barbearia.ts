import { api } from '@/lib/http';
import type { Barbearia, ProfissionalPublico, ServicoPublico } from '@/lib/tipos';

export function obterBarbearia(): Promise<Barbearia> {
  return api<Barbearia>('GET', '/barbearia', undefined, { publica: true });
}

export function salvarBarbearia(dados: Barbearia): Promise<Barbearia> {
  return api<Barbearia>('PUT', '/barbearia', dados);
}

export function servicosAtivos(): Promise<ServicoPublico[]> {
  return api<ServicoPublico[]>('GET', '/servicos/ativos', undefined, { publica: true });
}

export function profissionaisAtivos(): Promise<ProfissionalPublico[]> {
  return api<ProfissionalPublico[]>('GET', '/profissionais/ativos', undefined, { publica: true });
}
