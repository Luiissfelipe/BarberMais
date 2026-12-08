'use client';

import { useEffect, useState } from 'react';
import { BarraPesquisa } from '@/components/BarraPesquisa';
import { Confirmacao } from '@/components/Confirmacao';
import { Mensagem } from '@/components/Mensagem';
import { Titulo } from '@/components/Titulo';
import { useSessao } from '@/contexts/SessaoContext';
import { useErros } from '@/hooks/useErros';
import { useListagem } from '@/hooks/useListagem';
import { avisoDeErro, type Aviso } from '@/lib/aviso';
import { ApiError } from '@/lib/erros';
import { codigo3, dataParaIso, digitos, hoje, mascaraData, mascaraTelefone } from '@/lib/formatos';
import { MSGC, MSGE, MSGS } from '@/lib/mensagens';
import { nivelDeAcesso } from '@/lib/permissoes';
import type { Cliente } from '@/lib/tipos';
import {
  alterarCliente,
  bloquearCliente,
  cadastrarCliente,
  excluirCliente,
  liberarCliente,
  pesquisarClientes,
} from '@/services/clientes';

type Acao = 'bloquear' | 'liberar' | 'excluir';

const TEXTO_CONFIRMACAO: Record<Acao, string> = {
  bloquear: MSGC.BLOQUEAR_CLIENTE,
  liberar: MSGC.LIBERAR_CLIENTE,
  excluir: MSGC.EXCLUIR_CLIENTE,
};

export function TelaClientes() {
  const { usuario } = useSessao();
  const admin = nivelDeAcesso(usuario, 'clientes') === 'total';
  const lista = useListagem(pesquisarClientes, MSGE.NENHUM_CLIENTE);
  const [formulario, setFormulario] = useState<{ cliente: Cliente | null } | null>(null);
  const [alvo, setAlvo] = useState<{ cliente: Cliente; acao: Acao } | null>(null);
  const [dataSolicitacao, setDataSolicitacao] = useState('');
  const [erroData, setErroData] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const sobretitulo = admin ? 'Administração' : 'Profissional';

  function confirmar(cliente: Cliente, acao: Acao) {
    lista.setAviso(null);
    setDataSolicitacao(hoje());
    setErroData('');
    setAlvo({ cliente, acao });
  }

  async function executar() {
    if (!alvo) return;
    const { cliente, acao } = alvo;
    let iso: string | null = null;
    if (acao === 'excluir') {
      iso = dataParaIso(dataSolicitacao);
      if (!iso) {
        setErroData(MSGE.DATA_SOLICITACAO);
        return;
      }
    }
    setOcupado(true);
    try {
      if (acao === 'excluir') {
        await excluirCliente(cliente.id, iso as string);
        setAlvo(null);
        await lista.recarregar({ aviso: { tipo: 'ok', texto: MSGS.CLIENTE_EXCLUIDO } });
      } else {
        const salvo = acao === 'bloquear' ? await bloquearCliente(cliente.id) : await liberarCliente(cliente.id);
        setAlvo(null);
        await lista.recarregar({
          aviso: { tipo: 'ok', texto: acao === 'bloquear' ? MSGS.CLIENTE_BLOQUEADO : MSGS.CLIENTE_LIBERADO },
          focoId: salvo.id,
        });
      }
    } catch (erro) {
      if (erro instanceof ApiError && erro.codigo === 'MSGE-16') {
        setErroData(erro.message);
      } else {
        setAlvo(null);
        const aviso = avisoDeErro(erro);
        if (erro instanceof ApiError && erro.status === 404) await lista.recarregar({ aviso });
        else lista.setAviso(aviso);
      }
    } finally {
      setOcupado(false);
    }
  }

  if (formulario) {
    return (
      <main className="tela-clientes">
        <FormCliente
          cliente={formulario.cliente}
          sobretitulo={sobretitulo}
          aoCancelar={() => {
            setFormulario(null);
            void lista.recarregar();
          }}
          aoSumir={(aviso) => {
            setFormulario(null);
            void lista.recarregar({ aviso });
          }}
          aoSalvar={(salvo, novo) => {
            setFormulario(null);
            void lista.recarregar({
              aviso: { tipo: 'ok', texto: novo ? MSGS.CLIENTE_CADASTRADO : MSGS.CLIENTE_ALTERADO },
              focoId: salvo.id,
            });
          }}
        />
      </main>
    );
  }

  return (
    <main className="tela-clientes">
      <Titulo sobretitulo={sobretitulo} inicio="Manter" destaque="Clientes">
        Gerenciamento dos clientes da barbearia
      </Titulo>
      <Mensagem aviso={lista.aviso} />
      <div className="card">
        <h2>Clientes cadastrados</h2>
        <BarraPesquisa
          valor={lista.termo}
          aoMudar={lista.setTermo}
          aoPesquisar={lista.pesquisar}
          ocupado={lista.carregando}
          placeholder="Pesquisar por código, nome ou telefone..."
          rotulo="Pesquisar cliente por código, nome ou telefone"
          textoNovo="+ Novo cliente"
          aoNovo={() => setFormulario({ cliente: null })}
        />
        <table>
          <thead>
            <tr>
              <th style={{ width: 80 }}>Cód.</th>
              <th>Nome</th>
              <th style={{ width: 150 }}>Telefone</th>
              <th style={{ width: 100 }}>Status</th>
              <th className="num" style={{ width: admin ? 250 : 110 }}>Ações</th>
            </tr>
          </thead>
          <tbody>
            {lista.itens?.map((c) => {
              const bloqueado = c.status === 'BLOQUEADO';
              return (
                <tr key={c.id}>
                  <td className="cod" data-label="Cód.">{codigo3(c.codigo)}</td>
                  <td className="nome" data-label="Nome">{c.nome}</td>
                  <td data-label="Telefone" style={{ whiteSpace: 'nowrap' }}>{c.telefone}</td>
                  <td data-label="Status">
                    <span className={`badge ${bloqueado ? 'bloq' : 'ativo'}`}>{bloqueado ? 'Bloqueado' : 'Ativo'}</span>
                  </td>
                  <td className="acoes">
                    <button type="button" className="sm" onClick={() => setFormulario({ cliente: c })}>
                      Editar
                    </button>
                    {admin && (
                      <>
                        <button type="button" className={`sm${bloqueado ? '' : ' danger'}`} onClick={() => confirmar(c, bloqueado ? 'liberar' : 'bloquear')}>
                          {bloqueado ? 'Liberar' : 'Bloquear'}
                        </button>
                        <button type="button" className="sm danger" onClick={() => confirmar(c, 'excluir')}>
                          Excluir
                        </button>
                      </>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {lista.itens === null && <div className="empty">Carregando…</div>}
        {lista.itens?.length === 0 && <div className="empty">Nenhum cliente encontrado.</div>}
      </div>

      <Confirmacao
        aberta={!!alvo}
        texto={alvo ? TEXTO_CONFIRMACAO[alvo.acao] : ''}
        ocupado={ocupado}
        aoConfirmar={executar}
        aoCancelar={() => setAlvo(null)}
      >
        {alvo?.acao === 'excluir' && (
          <>
            <label htmlFor="fData">
              Data da solicitação do titular <span className="req">*</span>
            </label>
            <input
              id="fData"
              className={`f${erroData ? ' invalid' : ''}`}
              type="text"
              inputMode="numeric"
              maxLength={10}
              placeholder="dd/mm/aaaa"
              value={dataSolicitacao}
              onChange={(e) => setDataSolicitacao(mascaraData(e.target.value))}
            />
            <div className="hint" style={{ color: 'var(--err)' }} role="alert">
              {erroData}
            </div>
          </>
        )}
      </Confirmacao>
    </main>
  );
}

interface PropsForm {
  cliente: Cliente | null;
  sobretitulo: string;
  aoSalvar: (salvo: Cliente, novo: boolean) => void;
  aoCancelar: () => void;
  aoSumir: (aviso: Aviso) => void;
}

function FormCliente({ cliente, sobretitulo, aoSalvar, aoCancelar, aoSumir }: PropsForm) {
  const [nome, setNome] = useState(cliente?.nome ?? '');
  const [telefone, setTelefone] = useState(cliente?.telefone ?? '');
  const [salvando, setSalvando] = useState(false);
  const erros = useErros();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  async function salvar() {
    erros.limpar();
    const nomeLimpo = nome.trim();
    const tel = mascaraTelefone(telefone);
    if (!nomeLimpo) return erros.falha(MSGE.NOME_CLIENTE, ['nome']);
    if (digitos(tel).length < 10) return erros.falha(MSGE.TELEFONE, ['telefone']);

    setSalvando(true);
    try {
      const dados = { nome: nomeLimpo, telefone: tel };
      const salvo = cliente ? await alterarCliente(cliente.id, dados) : await cadastrarCliente(dados);
      aoSalvar(salvo, !cliente);
    } catch (erro) {
      setSalvando(false);
      if (cliente && erro instanceof ApiError && erro.status === 404) {
        aoSumir(avisoDeErro(erro));
        return;
      }
      erros.falhaDaApi(erro, { 'MSGE-15': ['telefone'] });
    }
  }

  return (
    <>
      <Titulo sobretitulo={sobretitulo} inicio={cliente ? 'Alterar' : 'Novo'} destaque="Cliente">
        Preencha os dados do cliente. Os campos marcados com * são obrigatórios.
      </Titulo>
      <Mensagem aviso={erros.aviso} />
      <div className="card">
        <h2>Dados do cliente</h2>
        <div className="grid">
          <div>
            <label htmlFor="fCodigo">Código</label>
            <input id="fCodigo" className="f" type="text" readOnly value={cliente ? codigo3(cliente.codigo) : 'Automático'} />
          </div>
          <div>
            <label htmlFor="fNome">
              Nome <span className="req">*</span>
            </label>
            <input id="fNome" className={erros.classe('nome')} type="text" maxLength={60} placeholder="Ex.: Marcelo Andrade" value={nome} onChange={(e) => setNome(e.target.value)} autoFocus />
          </div>
          <div>
            <label htmlFor="fTel">
              Telefone <span className="req">*</span>
            </label>
            <input id="fTel" className={erros.classe('telefone')} type="text" inputMode="numeric" maxLength={15} placeholder="(00) 00000-0000" value={telefone} onChange={(e) => setTelefone(mascaraTelefone(e.target.value))} />
          </div>
        </div>
        <div className="hint" style={{ marginTop: 14 }}>
          O bloqueio do cliente para novos agendamentos (automático por faltas ou manual) e a sua liberação são feitos na
          listagem, pelos comandos Bloquear e Liberar.
        </div>
        <div className="actions">
          <button type="button" className="primary" onClick={salvar} disabled={salvando}>
            {salvando ? 'Salvando…' : 'Salvar'}
          </button>
          <button type="button" onClick={aoCancelar} disabled={salvando}>
            Cancelar
          </button>
        </div>
      </div>
    </>
  );
}
