'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { Mensagem } from '@/components/Mensagem';
import { Titulo } from '@/components/Titulo';
import { useSessao } from '@/contexts/SessaoContext';
import { deixarAviso, type Aviso } from '@/lib/aviso';
import { ApiError, requestIdParaExibir, textoDoErro } from '@/lib/erros';
import { SENHA_MAXIMA, senhaValida } from '@/lib/formatos';
import { MSGE, MSGS } from '@/lib/mensagens';
import { apagarSessaoLocal } from '@/lib/supabase';
import { entrar, trocarSenha } from '@/services/auth';

type Campo = 'senhaAtual' | 'novaSenha' | 'confirmacao';

const CAMPO_POR_CODIGO: Record<string, Campo[]> = {
  'MSGE-06': ['novaSenha'],
  'MSGE-44': ['senhaAtual'],
  'MSGE-45': ['novaSenha'],
  'MSGE-46': ['confirmacao'],
};

export default function PaginaTrocarSenha() {
  const router = useRouter();
  const { usuario, atualizarUsuario } = useSessao();
  const obrigatoria = usuario.trocaSenhaPendente;
  const [valores, setValores] = useState<Record<Campo, string>>({ senhaAtual: '', novaSenha: '', confirmacao: '' });
  const [aviso, setAviso] = useState<Aviso | null>(null);
  const [invalidos, setInvalidos] = useState<string[]>([]);
  const [enviando, setEnviando] = useState(false);

  const mudar = (campo: Campo) => (e: { target: { value: string } }) =>
    setValores((v) => ({ ...v, [campo]: e.target.value }));

  function falha(texto: string, campos: string[], requestId: string | null = null) {
    setAviso({ tipo: 'err', texto, requestId });
    setInvalidos(campos);
    if (campos[0]) document.getElementById(campos[0])?.focus();
  }

  async function aoEnviar(e: FormEvent) {
    e.preventDefault();
    const { senhaAtual, novaSenha, confirmacao } = valores;
    if (!senhaAtual) return falha(MSGE.SENHA_ATUAL, ['senhaAtual']);
    if (!novaSenha) return falha(MSGE.NOVA_SENHA, ['novaSenha']);
    if (!senhaValida(novaSenha)) return falha(MSGE.SENHA_INVALIDA, ['novaSenha']);
    if (!confirmacao) return falha(MSGE.CONFIRME_SENHA, ['confirmacao']);
    if (novaSenha === senhaAtual) return falha(MSGE.NOVA_IGUAL_ATUAL, ['novaSenha']);
    if (confirmacao !== novaSenha) return falha(MSGE.CONFIRMACAO_DIFERENTE, ['confirmacao']);

    setEnviando(true);
    setAviso(null);
    setInvalidos([]);
    try {
      await trocarSenha({ senhaAtual, novaSenha, confirmacao });
    } catch (erro) {
      const campos =
        erro instanceof ApiError && erro.campos.length
          ? erro.campos
          : erro instanceof ApiError
            ? (CAMPO_POR_CODIGO[erro.codigo] ?? [])
            : [];
      falha(textoDoErro(erro), campos, requestIdParaExibir(erro));
      setEnviando(false);
      return;
    }

    deixarAviso({ tipo: 'ok', texto: MSGS.SENHA_ALTERADA });
    try {
      const atualizado = await entrar(usuario.email, novaSenha);
      atualizarUsuario(atualizado);
      router.replace('/painel');
    } catch {
      await apagarSessaoLocal();
      router.replace('/login');
    }
  }

  const classe = (campo: Campo) => `f${invalidos.includes(campo) ? ' invalid' : ''}`;

  return (
    <main className="estreito tela-acesso">
      <Titulo sobretitulo={obrigatoria ? 'Primeiro acesso' : 'Minha conta'} inicio="Trocar" destaque="senha">
        {obrigatoria
          ? 'Por segurança, defina uma nova senha antes de acessar o painel.'
          : 'Informe a senha atual e a nova senha.'}
      </Titulo>
      <Mensagem aviso={aviso} />
      <form className="card" onSubmit={aoEnviar} noValidate>
        <div className="campo">
          <label htmlFor="senhaAtual">
            Senha atual <span className="req">*</span>
          </label>
          <input id="senhaAtual" className={classe('senhaAtual')} type="password" autoComplete="current-password" maxLength={SENHA_MAXIMA} placeholder="Digite a senha atual" value={valores.senhaAtual} onChange={mudar('senhaAtual')} autoFocus />
        </div>
        <div className="campo">
          <label htmlFor="novaSenha">
            Nova senha <span className="req">*</span>
          </label>
          <input id="novaSenha" className={classe('novaSenha')} type="password" autoComplete="new-password" maxLength={SENHA_MAXIMA} placeholder="De 8 a 64 caracteres" value={valores.novaSenha} onChange={mudar('novaSenha')} />
          <div className="hint">Informe uma senha com 8 a 64 caracteres. A senha anterior deixa de funcionar.</div>
        </div>
        <div className="campo">
          <label htmlFor="confirmacao">
            Confirmar nova senha <span className="req">*</span>
          </label>
          <input id="confirmacao" className={classe('confirmacao')} type="password" autoComplete="new-password" maxLength={SENHA_MAXIMA} placeholder="Repita a nova senha" value={valores.confirmacao} onChange={mudar('confirmacao')} />
        </div>
        <div className="actions">
          <button type="submit" className="primary" disabled={enviando}>
            {enviando ? 'Salvando…' : 'Salvar'}
          </button>
          {!obrigatoria && (
            <button type="button" onClick={() => router.push('/painel')} disabled={enviando}>
              Cancelar
            </button>
          )}
        </div>
      </form>
    </main>
  );
}
