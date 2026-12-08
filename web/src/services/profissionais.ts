import { api } from '@/lib/http';
import type { CadastroProfissional, EdicaoProfissional, Profissional } from '@/lib/tipos';

const rota = (id: string) => `/profissionais/${encodeURIComponent(id)}`;

export function pesquisarProfissionais(busca = ''): Promise<Profissional[]> {
  return api<Profissional[]>('GET', '/profissionais', undefined, { query: { busca } });
}

export function cadastrarProfissional(dados: CadastroProfissional): Promise<Profissional> {
  return api<Profissional>('POST', '/profissionais', dados);
}

export function alterarProfissional(id: string, dados: EdicaoProfissional): Promise<Profissional> {
  return api<Profissional>('PUT', rota(id), dados);
}

export function inativarProfissional(id: string): Promise<Profissional> {
  return api<Profissional>('PATCH', `${rota(id)}/inativar`);
}

export function ativarProfissional(id: string): Promise<Profissional> {
  return api<Profissional>('PATCH', `${rota(id)}/ativar`);
}

export function redefinirSenha(id: string, senhaTemporaria: string): Promise<void> {
  return api<void>('POST', `${rota(id)}/redefinir-senha`, { senhaTemporaria, confirmarRedefinicao: true });
}
