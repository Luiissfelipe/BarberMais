import { api } from '@/lib/http';
import type { Cliente, DadosCliente } from '@/lib/tipos';

const rota = (id: string) => `/clientes/${encodeURIComponent(id)}`;

export function pesquisarClientes(busca = ''): Promise<Cliente[]> {
  return api<Cliente[]>('GET', '/clientes', undefined, { query: { busca } });
}

export function cadastrarCliente(dados: DadosCliente): Promise<Cliente> {
  return api<Cliente>('POST', '/clientes', dados);
}

export function alterarCliente(id: string, dados: DadosCliente): Promise<Cliente> {
  return api<Cliente>('PUT', rota(id), dados);
}

export function bloquearCliente(id: string): Promise<Cliente> {
  return api<Cliente>('PATCH', `${rota(id)}/bloquear`);
}

export function liberarCliente(id: string): Promise<Cliente> {
  return api<Cliente>('PATCH', `${rota(id)}/liberar`);
}

export function excluirCliente(id: string, dataSolicitacao: string): Promise<void> {
  return api<void>('POST', `${rota(id)}/excluir`, { dataSolicitacao });
}
