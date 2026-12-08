import { ApiError } from '@/lib/erros';
import { api } from '@/lib/http';
import { apagarSessaoLocal, guardarSessao } from '@/lib/supabase';
import type { Sessao, UsuarioAtual } from '@/lib/tipos';

export async function entrar(email: string, senha: string): Promise<UsuarioAtual> {
  const sessao = await api<Sessao>('POST', '/auth/login', { email, senha }, { publica: true });
  await guardarSessao(sessao);
  return usuarioAtual();
}

export function usuarioAtual(): Promise<UsuarioAtual> {
  return api<UsuarioAtual>('GET', '/auth/eu');
}

export function trocarSenha(dados: { senhaAtual: string; novaSenha: string; confirmacao: string }): Promise<void> {
  return api<void>('POST', '/auth/trocar-senha', dados);
}

export async function sair(): Promise<void> {
  try {
    await api<void>('POST', '/auth/sair');
  } catch (erro) {
    if (erro instanceof ApiError && erro.status === 401) return;
    throw erro;
  }
  await apagarSessaoLocal();
}
