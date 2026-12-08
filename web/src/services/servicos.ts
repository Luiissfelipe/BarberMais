import { api } from '@/lib/http';
import type { DadosServico, Servico } from '@/lib/tipos';

export function pesquisarServicos(busca = ''): Promise<Servico[]> {
  return api<Servico[]>('GET', '/servicos', undefined, { query: { busca } });
}

export function obterServico(id: string): Promise<Servico> {
  return api<Servico>('GET', `/servicos/${encodeURIComponent(id)}`);
}

export function cadastrarServico(dados: DadosServico): Promise<Servico> {
  return api<Servico>('POST', '/servicos', dados);
}

export function alterarServico(id: string, dados: DadosServico): Promise<Servico> {
  return api<Servico>('PUT', `/servicos/${encodeURIComponent(id)}`, dados);
}

export function inativarServico(id: string): Promise<Servico> {
  return api<Servico>('PATCH', `/servicos/${encodeURIComponent(id)}/inativar`);
}

export function ativarServico(id: string): Promise<Servico> {
  return api<Servico>('PATCH', `/servicos/${encodeURIComponent(id)}/ativar`);
}
