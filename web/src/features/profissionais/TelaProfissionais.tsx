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
import {
  DIAS_SEMANA,
  EMAIL,
  HORA,
  SENHA_MAXIMA,
  codigo3,
  comissaoValida,
  decimal,
  mascaraHora,
  resumoDias,
  senhaValida,
} from '@/lib/formatos';
import { MSGC, MSGE, MSGS } from '@/lib/mensagens';
import { ehAdministrador, nivelDeAcesso } from '@/lib/permissoes';
import type { CadastroProfissional, HorarioAtendimento, Profissional, UsuarioAtual } from '@/lib/tipos';
import { usuarioAtual } from '@/services/auth';
import { obterBarbearia } from '@/services/barbearia';
import {
  alterarProfissional,
  ativarProfissional,
  cadastrarProfissional,
  inativarProfissional,
  pesquisarProfissionais,
  redefinirSenha,
} from '@/services/profissionais';

function mesmoEmail(a: string, b: string): boolean {
  return a.trim().toLowerCase() === b.trim().toLowerCase();
}

function naoEncontrado(erro: unknown): boolean {
  return erro instanceof ApiError && erro.status === 404;
}

export function TelaProfissionais() {
  const { usuario, atualizarUsuario } = useSessao();
  const admin = ehAdministrador(usuario);
  const podeAlterar = nivelDeAcesso(usuario, 'profissionais') === 'total';
  const adminJaProfissional = usuario.perfis.includes('PROFISSIONAL');
  const lista = useListagem(pesquisarProfissionais, MSGE.NENHUM_PROFISSIONAL);
  const [formulario, setFormulario] = useState<{ profissional: Profissional | null } | null>(null);
  const [alvo, setAlvo] = useState<Profissional | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const sobretitulo = podeAlterar ? 'Administração' : 'Consulta';

  const doAdministrador = (p: Profissional) => admin && mesmoEmail(p.email, usuario.email);

  async function alternarStatus() {
    if (!alvo) return;
    setOcupado(true);
    const inativar = alvo.status === 'ATIVO';
    try {
      const salvo = inativar ? await inativarProfissional(alvo.id) : await ativarProfissional(alvo.id);
      setAlvo(null);
      await lista.recarregar({
        aviso: { tipo: 'ok', texto: inativar ? MSGS.PROFISSIONAL_INATIVADO : MSGS.PROFISSIONAL_ATIVADO },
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
    const p = formulario.profissional;
    return (
      <main className="tela-profissionais">
        <FormProfissional
          profissional={p}
          usuario={usuario}
          somenteLeitura={!podeAlterar}
          doAdministrador={!!p && doAdministrador(p)}
          podeCadastrarAdministrador={!p && admin && !adminJaProfissional}
          sobretitulo={sobretitulo}
          aoCancelar={() => fecharFormulario()}
          aoSumir={(aviso) => fecharFormulario(aviso)}
          aoSalvar={(salvo, novo, administrador) => {
            setFormulario(null);
            if (administrador) {
              usuarioAtual()
                .then(atualizarUsuario)
                .catch(() => undefined);
            }
            void lista.recarregar({
              aviso: { tipo: 'ok', texto: novo ? MSGS.PROFISSIONAL_CADASTRADO : MSGS.PROFISSIONAL_ALTERADO },
              focoId: salvo.id,
            });
          }}
        />
      </main>
    );
  }

  return (
    <main className="tela-profissionais">
      <Titulo sobretitulo={sobretitulo} inicio="Manter" destaque="Profissionais">
        Gerenciamento dos profissionais da barbearia
      </Titulo>
      <Mensagem aviso={lista.aviso} />
      <div className="card">
        <h2>Profissionais cadastrados</h2>
        <BarraPesquisa
          valor={lista.termo}
          aoMudar={lista.setTermo}
          aoPesquisar={lista.pesquisar}
          ocupado={lista.carregando}
          placeholder="Pesquisar por código ou nome..."
          rotulo="Pesquisar profissional por código ou nome"
          textoNovo={podeAlterar ? '+ Novo profissional' : undefined}
          aoNovo={() => setFormulario({ profissional: null })}
        />
        <table>
          <thead>
            <tr>
              <th style={{ width: 80 }}>Cód.</th>
              <th>Nome</th>
              <th style={{ width: 150 }}>Especialidade</th>
              <th style={{ width: 190 }}>Atendimento</th>
              <th className="num" style={{ width: 100 }}>Comissão (%)</th>
              <th style={{ width: 90 }}>Status</th>
              <th className="num" style={{ width: 170 }}>Ações</th>
            </tr>
          </thead>
          <tbody>
            {lista.itens?.map((p) => (
              <tr key={p.id}>
                <td className="cod" data-label="Cód.">{codigo3(p.codigo)}</td>
                <td className="nome" data-label="Nome">{p.nome}</td>
                <td data-label="Especialidade">{p.especialidade}</td>
                <td data-label="Atendimento">{resumoDias(p.horarios.map((h) => h.diaSemana))}</td>
                <td className="num" data-label="Comissão (%)">{decimal(p.percentualComissao)}</td>
                <td data-label="Status">
                  <span className={`badge ${p.status === 'ATIVO' ? 'ativo' : 'inativo'}`}>{p.status === 'ATIVO' ? 'Ativo' : 'Inativo'}</span>
                </td>
                <td className="acoes">
                  <button type="button" className="sm" onClick={() => setFormulario({ profissional: p })}>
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
        {lista.itens?.length === 0 && <div className="empty">Nenhum profissional encontrado.</div>}
      </div>

      <Confirmacao
        aberta={!!alvo}
        texto={alvo?.status === 'ATIVO' ? MSGC.inativarProfissional() : MSGC.ATIVAR_PROFISSIONAL}
        ocupado={ocupado}
        aoConfirmar={alternarStatus}
        aoCancelar={() => setAlvo(null)}
      />
    </main>
  );
}

interface Dia {
  marcado: boolean;
  inicio: string;
  fim: string;
  pausaInicio: string;
  pausaFim: string;
}

const DIA_VAZIO: Dia = { marcado: false, inicio: '', fim: '', pausaInicio: '', pausaFim: '' };

type Funcionamento = ([string, string] | null)[];

function diasDoProfissional(p: Profissional | null): Dia[] {
  return DIAS_SEMANA.map(({ dia }) => {
    const h = p?.horarios.find((x) => x.diaSemana === dia);
    return h
      ? { marcado: true, inicio: h.inicio, fim: h.fim, pausaInicio: h.pausaInicio ?? '', pausaFim: h.pausaFim ?? '' }
      : { ...DIA_VAZIO };
  });
}

interface PropsForm {
  profissional: Profissional | null;
  usuario: UsuarioAtual;
  somenteLeitura: boolean;
  doAdministrador: boolean;
  podeCadastrarAdministrador: boolean;
  sobretitulo: string;
  aoSalvar: (salvo: Profissional, novo: boolean, administrador: boolean) => void;
  aoCancelar: () => void;
  aoSumir: (aviso: Aviso) => void;
}

function FormProfissional({
  profissional,
  usuario,
  somenteLeitura,
  doAdministrador,
  podeCadastrarAdministrador,
  sobretitulo,
  aoSalvar,
  aoCancelar,
  aoSumir,
}: PropsForm) {
  const [nome, setNome] = useState(profissional?.nome ?? '');
  const [especialidade, setEspecialidade] = useState(profissional?.especialidade ?? '');
  const [comissao, setComissao] = useState(profissional ? decimal(profissional.percentualComissao) : '');
  const [email, setEmail] = useState(profissional?.email ?? '');
  const [senha, setSenha] = useState('');
  const [souEu, setSouEu] = useState(false);
  const [dias, setDias] = useState<Dia[]>(() => diasDoProfissional(profissional));
  const [diasInvalidos, setDiasInvalidos] = useState<number[]>([]);
  const [funcionamento, setFuncionamento] = useState<Funcionamento | null>(null);
  const [semFuncionamento, setSemFuncionamento] = useState(false);
  const [confirmarEmail, setConfirmarEmail] = useState(false);
  const [redefinindo, setRedefinindo] = useState(false);
  const [senhaTemporaria, setSenhaTemporaria] = useState('');
  const [erroModal, setErroModal] = useState('');
  const [salvando, setSalvando] = useState(false);
  const erros = useErros();
  const { falhaDaApi } = erros;
  const emailBloqueado = doAdministrador || souEu;

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  useEffect(() => {
    let ativo = true;
    obterBarbearia()
      .then((b) => {
        if (!ativo) return;
        setFuncionamento(
          DIAS_SEMANA.map(({ dia }) => {
            const h = b.horarios.find((x) => x.diaSemana === dia);
            return h?.aberto && h.abertura && h.fechamento ? [h.abertura, h.fechamento] : null;
          }),
        );
      })
      .catch((erro) => {
        if (!ativo) return;
        setSemFuncionamento(true);
        setFuncionamento(DIAS_SEMANA.map(() => null));
        falhaDaApi(erro);
      });
    return () => {
      ativo = false;
    };
  }, [falhaDaApi]);

  function mudarDia(i: number, parcial: Partial<Dia>) {
    setDias((lista) => lista.map((d, j) => (j === i ? { ...d, ...parcial } : d)));
  }

  function marcarDia(i: number, marcado: boolean) {
    const func = funcionamento?.[i];
    if (marcado) {
      const d = dias[i];
      mudarDia(i, { marcado, inicio: d.inicio || func?.[0] || '08:00', fim: d.fim || func?.[1] || '20:00' });
    } else {
      mudarDia(i, { ...DIA_VAZIO });
      setDiasInvalidos((lista) => lista.filter((x) => x !== i));
    }
  }

  function marcarSouEu(marcado: boolean) {
    setSouEu(marcado);
    if (marcado) {
      if (!nome.trim()) setNome(usuario.nome);
      setEmail(usuario.email);
      setSenha('');
    } else {
      setEmail('');
    }
  }

  function recusar(texto: string, campos: string[] = [], dia?: number): null {
    setDiasInvalidos(dia === undefined ? [] : [dia]);
    erros.falha(texto, campos);
    return null;
  }

  function validar(): HorarioAtendimento[] | null {
    erros.limpar();
    setDiasInvalidos([]);
    if (!nome.trim()) return recusar(MSGE.NOME_PROFISSIONAL, ['nome']);
    if (!especialidade.trim()) return recusar(MSGE.ESPECIALIDADE, ['especialidade']);
    if (comissaoValida(comissao) === null) return recusar(MSGE.COMISSAO, ['percentualComissao']);
    if (!emailBloqueado && !EMAIL.test(email.trim())) return recusar(MSGE.EMAIL, ['email']);
    if (!profissional && !souEu && !senhaValida(senha)) return recusar(MSGE.SENHA_INVALIDA, ['senha']);

    const marcados = dias.map((d, i) => ({ d, i })).filter(({ d }) => d.marcado);
    if (!marcados.length) return recusar(MSGE.NENHUM_DIA);
    for (const { d, i } of marcados) {
      const nomeDia = DIAS_SEMANA[i].nome;
      if (!HORA.test(d.inicio) || !HORA.test(d.fim) || d.fim <= d.inicio) return recusar(MSGE.HORARIO_DIA, [], i);
      const func = funcionamento?.[i];
      if (!semFuncionamento) {
        if (!func) return recusar(MSGE.diaFechado(nomeDia), [], i);
        if (d.inicio < func[0] || d.fim > func[1]) return recusar(MSGE.foraDoFuncionamento(nomeDia, func[0], func[1]), [], i);
      }
      if (!d.pausaInicio && !d.pausaFim) continue;
      if (!HORA.test(d.pausaInicio) || !HORA.test(d.pausaFim)) return recusar(MSGE.pausaIncompleta(nomeDia), [], i);
      if (d.pausaFim <= d.pausaInicio || d.pausaInicio < d.inicio || d.pausaFim > d.fim)
        return recusar(MSGE.pausaForaDoDia(nomeDia), [], i);
    }
    return marcados.map(({ d, i }) => ({
      diaSemana: DIAS_SEMANA[i].dia,
      inicio: d.inicio,
      fim: d.fim,
      pausaInicio: d.pausaInicio || null,
      pausaFim: d.pausaFim || null,
    }));
  }

  async function salvar(emailConfirmado = false) {
    const horarios = validar();
    if (!horarios) return;
    const base = {
      nome: nome.trim(),
      especialidade: especialidade.trim(),
      percentualComissao: comissaoValida(comissao) as number,
      horarios,
    };
    const emailInformado = email.trim();
    const trocaEmail = !!profissional && !doAdministrador && !mesmoEmail(emailInformado, profissional.email);
    if (trocaEmail && !emailConfirmado) {
      setConfirmarEmail(true);
      return;
    }

    setSalvando(true);
    try {
      if (!profissional) {
        const dados: CadastroProfissional = souEu
          ? { ...base, cadastrarAdministrador: true }
          : { ...base, email: emailInformado, senha };
        const salvo = await cadastrarProfissional(dados);
        aoSalvar(salvo, true, souEu);
        return;
      }
      const salvo = await alterarProfissional(profissional.id, {
        ...base,
        email: doAdministrador ? profissional.email : emailInformado,
        ...(trocaEmail ? { confirmarAlteracaoEmail: true } : {}),
      });
      aoSalvar(salvo, false, false);
    } catch (erro) {
      setSalvando(false);
      if (erro instanceof ApiError && erro.codigo === 'CONFIRMACAO_NECESSARIA') {
        setConfirmarEmail(true);
        return;
      }
      if (profissional && naoEncontrado(erro)) {
        aoSumir(avisoDeErro(erro));
        return;
      }
      falhaDaApi(erro, { 'MSGE-05': ['email'], 'MSGE-51': ['email'], 'MSGE-06': ['senha'] });
    }
  }

  async function confirmarRedefinicao() {
    if (!profissional) return;
    if (!senhaValida(senhaTemporaria)) {
      setErroModal(MSGE.SENHA_INVALIDA);
      return;
    }
    setSalvando(true);
    try {
      await redefinirSenha(profissional.id, senhaTemporaria);
      setRedefinindo(false);
      erros.setInvalidos([]);
      erros.setAviso({ tipo: 'ok', texto: MSGS.SENHA_REDEFINIDA });
      window.scrollTo(0, 0);
    } catch (erro) {
      if (erro instanceof ApiError && erro.codigo === 'MSGE-06') {
        setErroModal(erro.message);
      } else if (naoEncontrado(erro)) {
        setRedefinindo(false);
        aoSumir(avisoDeErro(erro));
      } else {
        setRedefinindo(false);
        falhaDaApi(erro);
      }
    } finally {
      setSalvando(false);
    }
  }

  const travado = somenteLeitura || salvando;

  return (
    <>
      <Titulo
        sobretitulo={sobretitulo}
        inicio={somenteLeitura ? 'Consultar' : profissional ? 'Alterar' : 'Novo'}
        destaque="Profissional"
      >
        {somenteLeitura
          ? 'Dados do profissional selecionado.'
          : 'Preencha os dados do profissional. Os campos marcados com * são obrigatórios.'}
      </Titulo>
      <Mensagem aviso={erros.aviso} />

      <div className="card">
        <h2>Dados do profissional</h2>
        {podeCadastrarAdministrador && (
          <div style={{ marginBottom: 14 }}>
            <label className="chk" htmlFor="fSouEu">
              <input id="fSouEu" type="checkbox" checked={souEu} onChange={(e) => marcarSouEu(e.target.checked)} disabled={salvando} /> Sou eu
              (Administrador)
            </label>
            <div className="hint">
              Marque para atender também como profissional, com o seu próprio acesso. O e-mail e a senha não são pedidos.
            </div>
          </div>
        )}
        <div className="grid">
          <div>
            <label htmlFor="fCodigo">Código</label>
            <input id="fCodigo" className="f" type="text" readOnly value={profissional ? codigo3(profissional.codigo) : 'Automático'} />
          </div>
          <div>
            <label htmlFor="fNome">
              Nome <span className="req">*</span>
            </label>
            <input id="fNome" className={erros.classe('nome')} type="text" maxLength={60} placeholder="Ex.: João Silva" value={nome} onChange={(e) => setNome(e.target.value)} disabled={somenteLeitura} autoFocus={!somenteLeitura} />
          </div>
          <div>
            <label htmlFor="fEsp">
              Especialidade <span className="req">*</span>
            </label>
            <input id="fEsp" className={erros.classe('especialidade')} type="text" maxLength={40} placeholder="Ex.: Corte masculino" value={especialidade} onChange={(e) => setEspecialidade(e.target.value)} disabled={somenteLeitura} />
          </div>
          <div>
            <label htmlFor="fCom">
              Comissão (%) <span className="req">*</span>
            </label>
            <input id="fCom" className={erros.classe('percentualComissao')} type="text" inputMode="decimal" maxLength={6} placeholder="0,00" value={comissao} onChange={(e) => setComissao(e.target.value)} disabled={somenteLeitura} />
          </div>
        </div>
        <div className="grid2">
          <div>
            <label htmlFor="fEmail">
              E-mail de acesso {!emailBloqueado && <span className="req">*</span>}
            </label>
            <input id="fEmail" className={erros.classe('email')} type="text" inputMode="email" maxLength={80} placeholder="nome@exemplo.com" autoComplete="off" value={email} onChange={(e) => setEmail(e.target.value)} disabled={somenteLeitura || emailBloqueado} />
            {doAdministrador && !somenteLeitura && (
              <div className="hint">Os dados de acesso do Administrador são alterados somente pela equipe de desenvolvimento.</div>
            )}
          </div>
          {!profissional ? (
            !souEu && (
              <div>
                <label htmlFor="fSenha">
                  Senha inicial <span className="req">*</span>
                </label>
                <input id="fSenha" className={erros.classe('senha')} type="password" maxLength={SENHA_MAXIMA} placeholder="De 8 a 64 caracteres" autoComplete="new-password" value={senha} onChange={(e) => setSenha(e.target.value)} />
                <div className="hint">O profissional deverá trocá-la no primeiro acesso.</div>
              </div>
            )
          ) : (
            !somenteLeitura &&
            !doAdministrador && (
              <div>
                <label>Senha</label>
                <button
                  type="button"
                  onClick={() => {
                    setSenhaTemporaria('');
                    setErroModal('');
                    setRedefinindo(true);
                  }}
                  disabled={salvando}
                >
                  Redefinir senha
                </button>
                <div className="hint">A senha é trocada pelo próprio profissional. Use este comando só em caso de esquecimento.</div>
              </div>
            )
          )}
        </div>
        <div className="hint" style={{ marginTop: 14 }}>
          O status do profissional é alterado na listagem, pelos comandos Inativar e Ativar.
        </div>
      </div>

      <div className="card">
        <h2>
          Horários de atendimento <span className="req">*</span>
        </h2>
        {funcionamento === null ? (
          <div className="empty">Carregando o horário de funcionamento…</div>
        ) : (
          <div className="dias">
            <div className="dias-h">
              <span>Dia da semana</span>
              <span>Funcionamento</span>
              <span>Início</span>
              <span>Término</span>
              <span>Pausa de</span>
              <span>Pausa até</span>
            </div>
            {DIAS_SEMANA.map(({ nome: nomeDia }, i) => {
              const d = dias[i];
              const func = funcionamento[i];
              const fechado = !semFuncionamento && !func;
              const classes = ['dia', fechado ? 'fechado' : '', diasInvalidos.includes(i) ? 'invalid' : ''].filter(Boolean).join(' ');
              const campoHora = (campo: 'inicio' | 'fim' | 'pausaInicio' | 'pausaFim', rotulo: string, aria: string) => (
                <div className="t" data-l={rotulo}>
                  <input
                    type="text"
                    className="h"
                    inputMode="numeric"
                    maxLength={5}
                    placeholder="HH:MM"
                    aria-label={`${aria} - ${nomeDia}`}
                    value={d[campo]}
                    onChange={(e) => mudarDia(i, { [campo]: mascaraHora(e.target.value) })}
                    disabled={travado || !d.marcado}
                  />
                </div>
              );
              return (
                <div className={classes} key={nomeDia}>
                  <label className="chk">
                    <input
                      type="checkbox"
                      checked={d.marcado}
                      onChange={(e) => marcarDia(i, e.target.checked)}
                      disabled={travado || (fechado && !d.marcado)}
                      aria-label={`Atende na ${nomeDia.toLowerCase()}`}
                    />{' '}
                    {nomeDia}
                  </label>
                  <div className="fn">{func ? `${func[0]} às ${func[1]}` : semFuncionamento ? '—' : 'Fechado'}</div>
                  {campoHora('inicio', 'Início', 'Início')}
                  {campoHora('fim', 'Término', 'Término')}
                  {campoHora('pausaInicio', 'Pausa de', 'Início da pausa')}
                  {campoHora('pausaFim', 'Pausa até', 'Término da pausa')}
                </div>
              );
            })}
          </div>
        )}
        <div className="hint" style={{ marginTop: 12 }}>
          Marque os dias em que o profissional atende e informe o horário de início e de término de cada um, dentro do horário
          de funcionamento da barbearia (Manter Dados da Barbearia), em intervalos de 15 minutos (por exemplo, 08:00, 08:15,
          08:30). Os horários são sugeridos a partir desse funcionamento, e os dias em que a barbearia está fechada não podem
          ser marcados. Se o profissional faz uma pausa no dia, como o almoço, informe o início e o término dela (opcional);
          nesse intervalo ele não fica disponível para agendamento.
        </div>
        <div className="actions">
          {!somenteLeitura && (
            <button type="button" className="primary" onClick={() => salvar()} disabled={salvando || funcionamento === null}>
              {salvando ? 'Salvando…' : 'Salvar'}
            </button>
          )}
          <button type="button" onClick={aoCancelar} disabled={salvando}>
            {somenteLeitura ? 'Voltar' : 'Cancelar'}
          </button>
        </div>
      </div>

      <Confirmacao
        aberta={confirmarEmail}
        texto={MSGC.ALTERAR_EMAIL}
        ocupado={salvando}
        aoConfirmar={() => {
          setConfirmarEmail(false);
          void salvar(true);
        }}
        aoCancelar={() => setConfirmarEmail(false)}
      />

      <Confirmacao
        aberta={redefinindo}
        texto={MSGC.REDEFINIR_SENHA}
        ocupado={salvando}
        aoConfirmar={confirmarRedefinicao}
        aoCancelar={() => setRedefinindo(false)}
      >
        {erroModal && (
          <div className="msg err" role="alert" style={{ marginBottom: 12 }}>
            {erroModal}
          </div>
        )}
        <label htmlFor="fSenhaTemp">
          Senha temporária <span className="req">*</span>
        </label>
        <input
          id="fSenhaTemp"
          className={`f${erroModal ? ' invalid' : ''}`}
          type="password"
          maxLength={SENHA_MAXIMA}
          placeholder="De 8 a 64 caracteres"
          autoComplete="new-password"
          value={senhaTemporaria}
          onChange={(e) => setSenhaTemporaria(e.target.value)}
        />
      </Confirmacao>
    </>
  );
}
