'use client';

import { CONFIG } from './config';
import { ApiError, MENSAGEM_ERRO_INESPERADO, MENSAGEM_SEM_CONEXAO, type ItemErro } from './erros';
import { apagarSessaoLocal, tokenAtual } from './supabase';
import { deixarAviso } from './aviso';
import { MSGE } from './mensagens';

type Metodo = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

interface Opcoes {
  publica?: boolean;
  query?: Record<string, string | undefined>;
}

export async function api<T>(metodo: Metodo, caminho: string, corpo?: unknown, opcoes: Opcoes = {}): Promise<T> {
  const cabecalhos: Record<string, string> = { Accept: 'application/json' };
  if (corpo !== undefined) cabecalhos['Content-Type'] = 'application/json';
  if (!opcoes.publica) {
    const token = await tokenAtual();
    if (!token) {
      await sessaoPerdida(MSGE.SESSAO_EXPIRADA);
      throw new ApiError(401, 'MSGE-48', MSGE.SESSAO_EXPIRADA, null);
    }
    cabecalhos.Authorization = `Bearer ${token}`;
  }

  let url = CONFIG.apiUrl + caminho;
  if (opcoes.query) {
    const params = new URLSearchParams();
    for (const [chave, valor] of Object.entries(opcoes.query)) {
      if (valor !== undefined && valor !== '') params.set(chave, valor);
    }
    const texto = params.toString();
    if (texto) url += `?${texto}`;
  }

  const controle = new AbortController();
  const prazo = setTimeout(() => controle.abort(), CONFIG.prazoRequisicaoMs);
  let resposta: Response;
  try {
    resposta = await fetch(url, {
      method: metodo,
      headers: cabecalhos,
      body: corpo === undefined ? undefined : JSON.stringify(corpo),
      signal: controle.signal,
      cache: 'no-store',
    });
  } catch {
    throw new ApiError(0, 'SEM_CONEXAO', MENSAGEM_SEM_CONEXAO, null);
  } finally {
    clearTimeout(prazo);
  }

  if (resposta.status === 204) return undefined as T;

  const dados: unknown = await resposta.json().catch(() => null);
  if (resposta.ok) return dados as T;

  const erro = paraApiError(resposta, dados);
  if (!opcoes.publica) await tratarErroDeSessao(erro);
  throw erro;
}

function paraApiError(resposta: Response, dados: unknown): ApiError {
  const corpo = (dados ?? {}) as {
    codigo?: unknown;
    message?: unknown;
    requestId?: unknown;
    erros?: unknown;
  };
  const requestId =
    (typeof corpo.requestId === 'string' ? corpo.requestId : null) ?? resposta.headers.get('x-request-id');
  const erros: ItemErro[] = Array.isArray(corpo.erros)
    ? corpo.erros.filter(
        (e): e is ItemErro => !!e && typeof (e as ItemErro).campo === 'string',
      )
    : [];
  return new ApiError(
    resposta.status,
    typeof corpo.codigo === 'string' ? corpo.codigo : 'MSGE-57',
    typeof corpo.message === 'string' ? corpo.message : MENSAGEM_ERRO_INESPERADO,
    requestId,
    erros,
  );
}

async function tratarErroDeSessao(erro: ApiError): Promise<void> {
  if (erro.status === 401) {
    await sessaoPerdida(erro.message);
  } else if (erro.status === 403 && erro.codigo === 'MSGE-49') {
    await sessaoPerdida(erro.message);
  } else if (erro.status === 403 && erro.codigo === 'MSGE-54') {
    if (!window.location.pathname.startsWith('/trocar-senha')) window.location.replace('/trocar-senha');
  }
}

async function sessaoPerdida(texto: string): Promise<void> {
  await apagarSessaoLocal();
  deixarAviso({ tipo: 'err', texto });
  if (!window.location.pathname.startsWith('/login')) window.location.replace('/login');
}
