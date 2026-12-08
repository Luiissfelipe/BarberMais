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
import type { Plano, Servico } from '@/lib/tipos';
import { alterarPlano, ativarPlano, cadastrarPlano, inativarPlano, pesquisarPlanos } from '@/services/planos';
import { pesquisarServicos } from '@/services/servicos';

function naoEncontrado(erro: unknown): boolean {
  return erro instanceof ApiError && erro.status === 404;
}

export function TelaPlanos() {
  const { usuario } = useSessao();
  const podeAlterar = nivelDeAcesso(usuario, 'planos') === 'total';
  const lista = useListagem(pesquisarPlanos, MSGE.NENHUM_PLANO);
  const [formulario, setFormulario] = useState<{ plano: Plano | null } | null>(null);
  const [alvo, setAlvo] = useState<Plano | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const sobretitulo = podeAlterar ? 'Administração' : 'Consulta';

  async function alternarStatus() {
    if (!alvo) return;
    setOcupado(true);
    const inativar = alvo.status === 'ATIVO';
    try {
      const salvo = inativar ? await inativarPlano(alvo.id) : await ativarPlano(alvo.id);
      setAlvo(null);
      await lista.recarregar({
        aviso: { tipo: 'ok', texto: inativar ? MSGS.PLANO_INATIVADO : MSGS.PLANO_ATIVADO },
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

  function fecharFormulario(aviso?: Aviso) {
    setFormulario(null);
    void lista.recarregar(aviso ? { aviso } : {});
  }

  if (formulario) {
    return (
      <main className="tela-planos">
        <FormPlano
          plano={formulario.plano}
          somenteLeitura={!podeAlterar}
          sobretitulo={sobretitulo}
          aoCancelar={() => fecharFormulario()}
          aoSumir={(aviso) => fecharFormulario(aviso)}
          aoSalvar={(salvo, novo) => {
            setFormulario(null);
            void lista.recarregar({
              aviso: { tipo: 'ok', texto: novo ? MSGS.PLANO_CADASTRADO : MSGS.PLANO_ALTERADO },
              focoId: salvo.id,
            });
          }}
        />
      </main>
    );
  }

  return (
    <main className="tela-planos">
      <Titulo sobretitulo={sobretitulo} inicio="Manter" destaque="Planos de Assinatura">
        Gerenciamento dos planos de assinatura oferecidos pela barbearia
      </Titulo>
      <Mensagem aviso={lista.aviso} />
      <div className="card">
        <h2>Planos cadastrados</h2>
        <BarraPesquisa
          valor={lista.termo}
          aoMudar={lista.setTermo}
          aoPesquisar={lista.pesquisar}
          ocupado={lista.carregando}
          placeholder="Pesquisar por código ou nome..."
          rotulo="Pesquisar plano por código ou nome"
          textoNovo={podeAlterar ? '+ Novo plano' : undefined}
          aoNovo={() => setFormulario({ plano: null })}
        />
        <table>
          <thead>
            <tr>
              <th style={{ width: 80 }}>Cód.</th>
              <th style={{ width: 190 }}>Nome do plano</th>
              <th>Serviços inclusos</th>
              <th style={{ width: 120 }}>Periodicidade</th>
              <th className="num" style={{ width: 110 }}>Preço (R$)</th>
              <th style={{ width: 100 }}>Status</th>
              <th className="num" style={{ width: 180 }}>Ações</th>
            </tr>
          </thead>
          <tbody>
            {lista.itens?.map((p) => (
              <tr key={p.id}>
                <td className="cod" data-label="Cód.">{codigo3(p.codigo)}</td>
                <td className="nome" data-label="Plano">{p.nome}</td>
                <td className="servs-td" data-label="Serviços inclusos">{p.servicos.map((s) => s.nome).join(', ')}</td>
                <td data-label="Periodicidade">{p.periodicidade}</td>
                <td className="num" data-label="Preço (R$)">{decimal(p.preco)}</td>
                <td data-label="Status">
                  <span className={`badge ${p.status === 'ATIVO' ? 'ativo' : 'inativo'}`}>{p.status === 'ATIVO' ? 'Ativo' : 'Inativo'}</span>
                </td>
                <td className="acoes">
                  <button type="button" className="sm" onClick={() => setFormulario({ plano: p })}>
                    {podeAlterar ? 'Editar' : 'Ver'}
                  </button>
                  {podeAlterar && (
                    <button type="button" className={`sm${p.status === 'ATIVO' ? ' danger' : ''}`} onClick={() => setAlvo(p)}>
                      {p.status === 'ATIVO' ? 'Inativar' : 'Ativar'}
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {lista.itens === null && <div className="empty">Carregando…</div>}
        {lista.itens?.length === 0 && <div className="empty">Nenhum plano encontrado.</div>}
      </div>

      <Confirmacao
        aberta={!!alvo}
        texto={alvo?.status === 'ATIVO' ? MSGC.INATIVAR_PLANO : MSGC.ATIVAR_PLANO}
        ocupado={ocupado}
        aoConfirmar={alternarStatus}
        aoCancelar={() => setAlvo(null)}
      />
    </main>
  );
}

interface PropsForm {
  plano: Plano | null;
  somenteLeitura: boolean;
  sobretitulo: string;
  aoSalvar: (salvo: Plano, novo: boolean) => void;
  aoCancelar: () => void;
  aoSumir: (aviso: Aviso) => void;
}

function FormPlano({ plano, somenteLeitura, sobretitulo, aoSalvar, aoCancelar, aoSumir }: PropsForm) {
  const [nome, setNome] = useState(plano?.nome ?? '');
  const [preco, setPreco] = useState(plano ? decimal(plano.preco) : '');
  const [marcados, setMarcados] = useState<string[]>(plano?.servicos.map((s) => s.id) ?? []);
  const [servicos, setServicos] = useState<Servico[] | null>(null);
  const [salvando, setSalvando] = useState(false);
  const erros = useErros();
  const { falhaDaApi } = erros;

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  useEffect(() => {
    let ativo = true;
    pesquisarServicos()
      .then((lista) => ativo && setServicos(lista))
      .catch((erro) => {
        if (!ativo) return;
        setServicos([]);
        falhaDaApi(erro);
      });
    return () => {
      ativo = false;
    };
  }, [falhaDaApi]);

  const noPlano = new Set(plano?.servicos.map((s) => s.id) ?? []);
  const opcoes: { id: string; nome: string; ativo: boolean }[] = servicos
    ? servicos
        .filter((s) => s.status === 'ATIVO' || noPlano.has(s.id))
        .map((s) => ({ id: s.id, nome: s.nome, ativo: s.status === 'ATIVO' }))
    : [];
  for (const s of plano?.servicos ?? []) {
    if (!opcoes.some((o) => o.id === s.id)) opcoes.push({ id: s.id, nome: s.nome, ativo: s.status === 'ATIVO' });
  }

  function alternar(id: string, marcado: boolean) {
    setMarcados((atual) => (marcado ? [...atual, id] : atual.filter((x) => x !== id)));
  }

  async function salvar() {
    erros.limpar();
    const nomeLimpo = nome.trim();
    const valor = paraNumero(preco);
    if (!nomeLimpo) return erros.falha(MSGE.NOME_PLANO, ['nome']);
    if (valor === null || valor <= 0 || valor > 999_999.99) return erros.falha(MSGE.PRECO, ['preco']);
    const selecionados = opcoes.filter((o) => marcados.includes(o.id)).map((o) => o.id);
    if (!selecionados.length) return erros.falha(MSGE.SERVICOS_PLANO, ['servicoIds']);

    setSalvando(true);
    try {
      const dados = { nome: nomeLimpo, preco: valor, servicoIds: selecionados };
      const salvo = plano ? await alterarPlano(plano.id, dados) : await cadastrarPlano(dados);
      aoSalvar(salvo, !plano);
    } catch (erro) {
      setSalvando(false);
      if (plano && naoEncontrado(erro)) {
        aoSumir(avisoDeErro(erro));
        return;
      }
      erros.falhaDaApi(erro, { 'MSGE-26': ['nome'], 'MSGE-52': ['servicoIds'] });
    }
  }

  return (
    <>
      <Titulo sobretitulo={sobretitulo} inicio={somenteLeitura ? 'Consultar' : plano ? 'Alterar' : 'Novo'} destaque="Plano">
        {somenteLeitura ? 'Dados do plano selecionado.' : 'Preencha os dados do plano. Os campos marcados com * são obrigatórios.'}
      </Titulo>
      <Mensagem aviso={erros.aviso} />
      <div className="card">
        <h2>Dados do plano</h2>
        <div className="grid">
          <div>
            <label htmlFor="fCodigo">Código</label>
            <input id="fCodigo" className="f" type="text" readOnly value={plano ? codigo3(plano.codigo) : 'Automático'} />
          </div>
          <div>
            <label htmlFor="fNome">
              Nome do plano <span className="req">*</span>
            </label>
            <input id="fNome" className={erros.classe('nome')} type="text" maxLength={60} placeholder="Ex.: Plano Corte e Barba" value={nome} onChange={(e) => setNome(e.target.value)} disabled={somenteLeitura} autoFocus={!somenteLeitura} />
          </div>
          <div>
            <label htmlFor="fPer">Periodicidade</label>
            <input id="fPer" className="f" type="text" readOnly value="Mensal" />
          </div>
          <div>
            <label htmlFor="fPreco">
              Preço (R$) <span className="req">*</span>
            </label>
            <input id="fPreco" className={erros.classe('preco')} type="text" inputMode="decimal" maxLength={9} placeholder="0,00" value={preco} onChange={(e) => setPreco(e.target.value)} disabled={somenteLeitura} />
          </div>
        </div>
        <div className="hint" style={{ marginTop: 14 }}>
          O status do plano é alterado na listagem, pelos comandos Inativar e Ativar.
        </div>
      </div>

      <div className="card">
        <h2>
          Serviços inclusos <span className="req">*</span>
        </h2>
        {servicos === null ? (
          <div className="empty">Carregando serviços…</div>
        ) : (
          <div className={erros.classe('servicoIds', 'servs')} role="group" aria-label="Serviços inclusos no plano">
            {opcoes.map((o) => {
              const liberado = !somenteLeitura && (o.ativo || noPlano.has(o.id));
              return (
                <label key={o.id} className={`serv${liberado ? '' : ' off'}`}>
                  <input type="checkbox" checked={marcados.includes(o.id)} disabled={!liberado} onChange={(e) => alternar(o.id, e.target.checked)} />{' '}
                  {o.nome}
                  {!o.ativo && <small>serviço inativo</small>}
                </label>
              );
            })}
            {!opcoes.length && <div className="empty">Nenhum serviço ativo em Manter Serviços.</div>}
          </div>
        )}
        <div className="hint" style={{ marginTop: 12 }}>
          Marque os serviços cobertos pelo plano. O uso dos serviços inclusos é ilimitado durante o período vigente da assinatura.
        </div>
        <div className="actions">
          {!somenteLeitura && (
            <button type="button" className="primary" onClick={salvar} disabled={salvando || servicos === null}>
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
