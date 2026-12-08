'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState, type FormEvent } from 'react';
import { Marca } from '@/components/Marca';
import { Mensagem } from '@/components/Mensagem';
import { Titulo } from '@/components/Titulo';
import { avisoDeErro, lerAviso, type Aviso } from '@/lib/aviso';
import { ApiError } from '@/lib/erros';
import { EMAIL } from '@/lib/formatos';
import { MSGE } from '@/lib/mensagens';
import { tokenAtual } from '@/lib/supabase';
import { entrar } from '@/services/auth';

export default function PaginaLogin() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [aviso, setAviso] = useState<Aviso | null>(null);
  const [invalidos, setInvalidos] = useState<string[]>([]);
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    const deixado = lerAviso();
    if (deixado) {
      setAviso(deixado);
      return;
    }
    tokenAtual()
      .then((token) => {
        if (token) router.replace('/painel');
      })
      .catch(() => undefined);
  }, [router]);

  async function aoEnviar(e: FormEvent) {
    e.preventDefault();
    const emailLimpo = email.trim();
    if (!emailLimpo) return falha(MSGE.INFORME_EMAIL, ['email']);
    if (!senha) return falha(MSGE.INFORME_SENHA, ['senha']);
    if (!EMAIL.test(emailLimpo)) return falha(MSGE.EMAIL, ['email']);

    setEnviando(true);
    setAviso(null);
    setInvalidos([]);
    try {
      const usuario = await entrar(emailLimpo, senha);
      router.replace(usuario.trocaSenhaPendente ? '/trocar-senha' : '/painel');
    } catch (erro) {
      lerAviso();
      const campos = erro instanceof ApiError ? erro.campos : [];
      setAviso(avisoDeErro(erro));
      setInvalidos(campos.length ? campos : erro instanceof ApiError && erro.status === 401 ? ['email', 'senha'] : []);
      setSenha('');
      setEnviando(false);
    }
  }

  function falha(texto: string, campos: string[]) {
    setAviso({ tipo: 'err', texto });
    setInvalidos(campos);
    document.getElementById(campos[0])?.focus();
  }

  const classe = (campo: string) => `f${invalidos.includes(campo) ? ' invalid' : ''}`;

  return (
    <>
      <header className="topo">
        <Marca href="/login" />
      </header>
      <main className="estreito tela-acesso">
        <Titulo sobretitulo="Acesso ao painel" inicio="Entrar no" destaque="sistema">
          Informe o e-mail e a senha cadastrados para acessar o painel da barbearia.
        </Titulo>
        <Mensagem aviso={aviso} />
        <form className="card" onSubmit={aoEnviar} noValidate>
          <div className="campo">
            <label htmlFor="email">
              E-mail <span className="req">*</span>
            </label>
            <input
              id="email"
              className={classe('email')}
              type="email"
              inputMode="email"
              autoComplete="username"
              maxLength={80}
              placeholder="nome@exemplo.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoFocus
            />
          </div>
          <div className="campo">
            <label htmlFor="senha">
              Senha <span className="req">*</span>
            </label>
            <input
              id="senha"
              className={classe('senha')}
              type="password"
              autoComplete="current-password"
              maxLength={64}
              placeholder="Digite a sua senha"
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
            />
          </div>
          <div className="actions">
            <button type="submit" className="primary largo" disabled={enviando}>
              {enviando ? 'Entrando…' : 'Entrar'}
            </button>
          </div>
          <p className="rodape">
            Esqueceu a senha? Procure o Administrador da barbearia, que define uma senha temporária para o seu acesso.
          </p>
        </form>
      </main>
    </>
  );
}
