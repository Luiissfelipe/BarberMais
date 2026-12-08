import { api } from '@/lib/http';
import type { DadosPlano, Plano } from '@/lib/tipos';

const rota = (id: string) => `/planos-assinatura/${encodeURIComponent(id)}`;

export function pesquisarPlanos(busca = ''): Promise<Plano[]> {
  return api<Plano[]>('GET', '/planos-assinatura', undefined, { query: { busca } });
}

export function cadastrarPlano(dados: DadosPlano): Promise<Plano> {
  return api<Plano>('POST', '/planos-assinatura', dados);
}

export function alterarPlano(id: string, dados: DadosPlano): Promise<Plano> {
  return api<Plano>('PUT', rota(id), dados);
}

export function inativarPlano(id: string): Promise<Plano> {
  return api<Plano>('PATCH', `${rota(id)}/inativar`);
}

export function ativarPlano(id: string): Promise<Plano> {
  return api<Plano>('PATCH', `${rota(id)}/ativar`);
}
