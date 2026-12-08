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
import { codigo3, decimal, paraNumero } from '@/lib/formatos';
import { MSGC, MSGE, MSGS } from '@/lib/mensagens';
import { nivelDeAcesso } from '@/lib/permissoes';
import type { Servico } from '@/lib/tipos';
import {
  alterarServico,
  ativarServico,
  cadastrarServico,
  inativarServico,
  obterServico,
  pesquisarServicos,
} from '@/services/servicos';

function naoEncontrado(erro: unknown): boolean {
  return erro instanceof ApiError && erro.status === 404;
}

export function TelaServicos() {
  const { usuario } = useSessao();
  const podeAlterar = nivelDeAcesso(usuario, 'servicos') === 'total';
  const lista = useListagem(pesquisarServicos, MSGE.NENHUM_SERVICO);
  const [formulario, setFormulario] = useState<{ servico: Servico | null } | null>(null);
  const [alvo, setAlvo] = useState<Servico | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const sobretitulo = podeAlterar ? 'Administração' : 'Consulta';

  async function alternarStatus() {
    if (!alvo) return;
    setOcupado(true);
    const inativar = alvo.status === 'ATIVO';
    try {
      const salvo = inativar ? await inativarServico(alvo.id) : await ativarServico(alvo.id);
      setAlvo(null);
      await lista.recarregar({
        aviso: { tipo: 'ok', texto: inativar ? MSGS.SERVICO_INATIVADO : MSGS.SERVICO_ATIVADO },
        focoId: salvo.id,
      });
    } catch (erro) {
      setAlvo(null);
      if (naoEncontrado(erro)) await lista.recarregar({ aviso: avisoDeErro(erro) });
      else lista.setAviso(avisoDeErro(erro));
    } finally {
      setOcupado(false);
    }
  }

  async function abrirConfirmacao(s: Servico) {
    if (s.status !== 'ATIVO') {
      setAlvo(s);
      return;
    }
    setOcupado(true);
    try {
      setAlvo(await obterServico(s.id));
    } catch (erro) {
      if (naoEncontrado(erro)) await lista.recarregar({ aviso: avisoDeErro(erro) });
      else lista.setAviso(avisoDeErro(erro));
    } finally {
      setOcupado(false);
    }
  }

  function fecharFormulario(aviso?: Aviso) {
    setFormulario(null);
    void lista.recarregar(aviso ? { aviso } : {});
  }

  if (formulario) {
    return (
      <main className="tela-servicos">
        <FormServico
          servico={formulario.servico}
          somenteLeitura={!podeAlterar}
          sobretitulo={sobretitulo}
          aoCancelar={() => fecharFormulario()}
          aoSumir={(aviso) => fecharFormulario(aviso)}
          aoSalvar={(salvo, novo) => {
            setFormulario(null);
            void lista.recarregar({
              aviso: { tipo: 'ok', texto: novo ? MSGS.SERVICO_CADASTRADO : MSGS.SERVICO_ALTERADO },
              focoId: salvo.id,
            });
          }}
        />
      </main>
    );
  }

  return (
    <main className="tela-servicos">
      <Titulo sobretitulo={sobretitulo} inicio="Manter" destaque="Serviços">
        Gerenciamento dos serviços oferecidos pela barbearia
      </Titulo>
      <Mensagem aviso={lista.aviso} />
      <div className="card">
        <h2>Serviços cadastrados</h2>
        <BarraPesquisa
          valor={lista.termo}
          aoMudar={lista.setTermo}
          aoPesquisar={lista.pesquisar}
          ocupado={lista.carregando}
          placeholder="Pesquisar por código ou nome..."
          rotulo="Pesquisar serviço por código ou nome"
          textoNovo={podeAlterar ? '+ Novo serviço' : undefined}
          aoNovo={() => setFormulario({ servico: null })}
        />
        <table>
          <thead>
            <tr>
              <th style={{ width: 140 }}>Cód. serviço</th>
              <th>Nome do serviço</th>
              <th className="num" style={{ width: 160 }}>Duração (min)</th>
              <th className="num" style={{ width: 120 }}>Preço (R$)</th>
              <th style={{ width: 110 }}>Status</th>
              <th className="num" style={{ width: 190 }}>Ações</th>
            </tr>
          </thead>
          <tbody>
            {lista.itens?.map((s) => (
              <tr key={s.id}>
                <td className="cod" data-label="Cód. serviço">{codigo3(s.codigo)}</td>
                <td className="nome" data-label="Nome do serviço">{s.nome}</td>
                <td className="num" data-label="Duração (min)">{s.duracaoMin}</td>
                <td className="num" data-label="Preço (R$)">{decimal(s.preco)}</td>
                <td data-label="Status">
                  <span className={`badge ${s.status === 'ATIVO' ? 'ativo' : 'inativo'}`}>{s.status === 'ATIVO' ? 'Ativo' : 'Inativo'}</span>
                </td>
                <td className="acoes">
                  <button type="button" className="sm" onClick={() => setFormulario({ servico: s })}>
                    {podeAlterar ? 'Editar' : 'Ver'}
                  </button>
                  {podeAlterar && (
                    <button type="button" className={`sm${s.status === 'ATIVO' ? ' danger' : ''}`} onClick={() => void abrirConfirmacao(s)} disabled={ocupado}>
                      {s.status === 'ATIVO' ? 'Inativar' : 'Ativar'}
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {lista.itens === null && <div className="empty">Carregando…</div>}
        {lista.itens?.length === 0 && <div className="empty">Nenhum serviço encontrado.</div>}
      </div>

      <Confirmacao
        aberta={!!alvo}
        texto={alvo?.status === 'ATIVO' ? MSGC.inativarServico(alvo.planosAtivos) : MSGC.ATIVAR_SERVICO}
        ocupado={ocupado}
        aoConfirmar={alternarStatus}
        aoCancelar={() => setAlvo(null)}
      />
    </main>
  );
}

interface PropsForm {
  servico: Servico | null;
  somenteLeitura: boolean;
  sobretitulo: string;
  aoSalvar: (salvo: Servico, novo: boolean) => void;
  aoCancelar: () => void;
  aoSumir: (aviso: Aviso) => void;
}

function FormServico({ servico, somenteLeitura, sobretitulo, aoSalvar, aoCancelar, aoSumir }: PropsForm) {
  const [nome, setNome] = useState(servico?.nome ?? '');
  const [duracao, setDuracao] = useState(servico ? String(servico.duracaoMin) : '');
  const [preco, setPreco] = useState(servico ? decimal(servico.preco) : '');
  const [salvando, setSalvando] = useState(false);
  const erros = useErros();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  async function salvar() {
    erros.limpar();
    const nomeLimpo = nome.trim();
    const minutos = Number(duracao.trim());
    const valor = paraNumero(preco);
    if (!nomeLimpo) return erros.falha(MSGE.NOME_SERVICO, ['nome']);
    if (!/^\d+$/.test(duracao.trim()) || minutos < 15 || minutos > 480 || minutos % 15 !== 0)
      return erros.falha(MSGE.DURACAO, ['duracaoMin']);
    if (valor === null || valor <= 0 || valor > 999_999.99) return erros.falha(MSGE.PRECO, ['preco']);

    setSalvando(true);
    try {
      const dados = { nome: nomeLimpo, duracaoMin: minutos, preco: valor };
      const salvo = servico ? await alterarServico(servico.id, dados) : await cadastrarServico(dados);
      aoSalvar(salvo, !servico);
    } catch (erro) {
      setSalvando(false);
      if (servico && naoEncontrado(erro)) {
        aoSumir(avisoDeErro(erro));
        return;
      }
      erros.falhaDaApi(erro, { 'MSGE-22': ['nome'] });
    }
  }

  return (
    <>
      <Titulo sobretitulo={sobretitulo} inicio={somenteLeitura ? 'Consultar' : servico ? 'Alterar' : 'Novo'} destaque="Serviço">
        {somenteLeitura
          ? 'Dados do serviço selecionado.'
          : 'Preencha os dados do serviço. Os campos marcados com * são obrigatórios.'}
      </Titulo>
      <Mensagem aviso={erros.aviso} />
      <div className="card">
        <h2>Dados do serviço</h2>
        <div className="grid">
          <div>
            <label htmlFor="fCodigo">Código</label>
            <input id="fCodigo" className="f" type="text" readOnly value={servico ? codigo3(servico.codigo) : 'Automático'} />
          </div>
          <div>
            <label htmlFor="fNome">
              Nome do serviço <span className="req">*</span>
            </label>
            <input id="fNome" className={erros.classe('nome')} type="text" maxLength={60} placeholder="Ex.: Corte de cabelo" value={nome} onChange={(e) => setNome(e.target.value)} disabled={somenteLeitura} autoFocus={!somenteLeitura} />
          </div>
          <div>
            <label htmlFor="fDuracao">
              Duração (minutos) <span className="req">*</span>
            </label>
            <input id="fDuracao" className={erros.classe('duracaoMin')} type="text" inputMode="numeric" maxLength={3} placeholder="Ex.: 30" value={duracao} onChange={(e) => setDuracao(e.target.value.replace(/\D/g, ''))} disabled={somenteLeitura} />
          </div>
          <div>
            <label htmlFor="fPreco">
              Preço (R$) <span className="req">*</span>
            </label>
            <input id="fPreco" className={erros.classe('preco')} type="text" inputMode="decimal" maxLength={9} placeholder="0,00" value={preco} onChange={(e) => setPreco(e.target.value)} disabled={somenteLeitura} />
          </div>
        </div>
        <div className="hint" style={{ marginTop: 14 }}>
          A duração é em minutos, múltipla de 15. O status do serviço é alterado na listagem, pelos comandos Inativar e Ativar.
        </div>
        <div className="actions">
          {!somenteLeitura && (
            <button type="button" className="primary" onClick={salvar} disabled={salvando}>
              {salvando ? 'Salvando…' : 'Salvar'}
            </button>
          )}
          <button type="button" onClick={aoCancelar} disabled={salvando}>
            {somenteLeitura ? 'Voltar' : 'Cancelar'}
          </button>
        </div>
      </div>
    </>
  );
}
