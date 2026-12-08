'use client';

import { useCallback, useEffect, useState } from 'react';
import { Mensagem } from '@/components/Mensagem';
import { Titulo } from '@/components/Titulo';
import { useSessao } from '@/contexts/SessaoContext';
import { useErros } from '@/hooks/useErros';
import { DIAS_SEMANA, HORA, HORARIOS_15_MIN, UFS, decimal, mascaraCep } from '@/lib/formatos';
import { MSGE, MSGS } from '@/lib/mensagens';
import { nivelDeAcesso } from '@/lib/permissoes';
import type { Barbearia, HorarioFuncionamento, ProfissionalPublico, ServicoPublico } from '@/lib/tipos';
import { obterBarbearia, profissionaisAtivos, salvarBarbearia, servicosAtivos } from '@/services/barbearia';

interface Endereco {
  cep: string;
  logradouro: string;
  numero: string;
  complemento: string;
  bairro: string;
  cidade: string;
  uf: string;
}

const ENDERECO_VAZIO: Endereco = { cep: '', logradouro: '', numero: '', complemento: '', bairro: '', cidade: '', uf: '' };

function paraEndereco(b: Barbearia): Endereco {
  return {
    cep: b.cep,
    logradouro: b.logradouro,
    numero: b.numero,
    complemento: b.complemento ?? '',
    bairro: b.bairro,
    cidade: b.cidade,
    uf: b.uf,
  };
}

function paraHorarios(b: Barbearia): HorarioFuncionamento[] {
  return DIAS_SEMANA.map(
    ({ dia }) => b.horarios.find((h) => h.diaSemana === dia) ?? { diaSemana: dia, aberto: false, abertura: null, fechamento: null },
  );
}

export function TelaBarbearia() {
  const { usuario } = useSessao();
  const somenteLeitura = nivelDeAcesso(usuario, 'barbearia') !== 'total';
  const [endereco, setEndereco] = useState<Endereco>(ENDERECO_VAZIO);
  const [horarios, setHorarios] = useState<HorarioFuncionamento[]>([]);
  const [servicos, setServicos] = useState<ServicoPublico[]>([]);
  const [profissionais, setProfissionais] = useState<ProfissionalPublico[]>([]);
  const [carregado, setCarregado] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const erros = useErros();
  const { falhaDaApi, setAviso, limpar } = erros;

  const carregar = useCallback(async () => {
    try {
      const [barbearia, ativosS, ativosP] = await Promise.all([obterBarbearia(), servicosAtivos(), profissionaisAtivos()]);
      setEndereco(paraEndereco(barbearia));
      setHorarios(paraHorarios(barbearia));
      setServicos(ativosS);
      setProfissionais(ativosP);
      setCarregado(true);
    } catch (erro) {
      falhaDaApi(erro);
    }
  }, [falhaDaApi]);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  const mudar = (campo: keyof Endereco) => (valor: string) => setEndereco((e) => ({ ...e, [campo]: valor }));

  function mudarDia(i: number, parcial: Partial<HorarioFuncionamento>) {
    setHorarios((lista) => lista.map((h, j) => (j === i ? { ...h, ...parcial } : h)));
  }

  function abrirDia(i: number, aberto: boolean) {
    const h = horarios[i];
    mudarDia(i, aberto && !h.abertura ? { aberto, abertura: '08:00', fechamento: '20:00' } : { aberto });
  }

  async function salvar() {
    limpar();
    const e = endereco;
    if (!/^\d{5}-\d{3}$/.test(e.cep.trim())) return erros.falha(MSGE.CEP, ['cep']);
    if (!e.logradouro.trim()) return erros.falha(MSGE.LOGRADOURO, ['logradouro']);
    if (!e.numero.trim()) return erros.falha(MSGE.NUMERO, ['numero']);
    if (!e.bairro.trim()) return erros.falha(MSGE.BAIRRO, ['bairro']);
    if (!e.cidade.trim()) return erros.falha(MSGE.CIDADE, ['cidade']);
    if (!e.uf) return erros.falha(MSGE.UF, ['uf']);
    let abertos = 0;
    for (let i = 0; i < horarios.length; i++) {
      const h = horarios[i];
      if (!h.aberto) continue;
      abertos++;
      const nome = DIAS_SEMANA[i].nome;
      const abertura = h.abertura ?? '';
      const fechamento = h.fechamento ?? '';
      if (!abertura || !fechamento) return erros.falha(MSGE.horarioFuncionamento(nome), [abertura ? `fe${i}` : `ab${i}`]);
      if (!HORA.test(abertura) || !HORA.test(fechamento))
        return erros.falha(MSGE.formatoHorarioFuncionamento(nome), [HORA.test(abertura) ? `fe${i}` : `ab${i}`]);
      if (fechamento <= abertura) return erros.falha(MSGE.fechamentoAntes(nome), [`fe${i}`]);
    }
    if (!abertos) return erros.falha(MSGE.NENHUM_DIA_ABERTO);

    setSalvando(true);
    try {
      const salvo = await salvarBarbearia({
        cep: e.cep.trim(),
        logradouro: e.logradouro.trim(),
        numero: e.numero.trim(),
        complemento: e.complemento.trim() || null,
        bairro: e.bairro.trim(),
        cidade: e.cidade.trim(),
        uf: e.uf,
        horarios: horarios.map((h) => ({
          diaSemana: h.diaSemana,
          aberto: h.aberto,
          abertura: h.aberto ? h.abertura : null,
          fechamento: h.aberto ? h.fechamento : null,
        })),
      });
      setEndereco(paraEndereco(salvo));
      setHorarios(paraHorarios(salvo));
      setAviso({ tipo: 'ok', texto: MSGS.BARBEARIA_ALTERADA });
      window.scrollTo(0, 0);
    } catch (erro) {
      falhaDaApi(erro);
    } finally {
      setSalvando(false);
    }
  }

  async function cancelar() {
    limpar();
    await carregar();
  }

  const linha1 = [endereco.logradouro.trim(), endereco.numero.trim()].filter(Boolean).join(', ') +
    (endereco.complemento.trim() ? ` – ${endereco.complemento.trim()}` : '');
  const linha2 = [endereco.bairro.trim(), [endereco.cidade.trim(), endereco.uf].filter(Boolean).join(' - ')].filter(Boolean).join(', ');
  const textoEndereco =
    [linha1, linha2, endereco.cep.trim() && `CEP ${endereco.cep.trim()}`].filter(Boolean).join(' · ') || 'Endereço da barbearia';
  const grupos: { ini: number; fim: number; texto: string }[] = [];
  horarios.forEach((h, i) => {
    const texto = h.aberto ? (h.abertura && h.fechamento ? `${h.abertura} às ${h.fechamento}` : '—') : 'Fechado';
    const ultimo = grupos[grupos.length - 1];
    if (ultimo && ultimo.texto === texto) ultimo.fim = i;
    else grupos.push({ ini: i, fim: i, texto });
  });

  const desabilitado = somenteLeitura || !carregado;

  return (
    <main className="tela-barbearia">
      <Titulo sobretitulo={somenteLeitura ? 'Consulta' : 'Administração'} inicio="Manter" destaque="Dados da Barbearia">
        Endereço e horário de funcionamento da barbearia, exibidos no site de agendamento junto com os serviços e profissionais ativos
      </Titulo>
      <Mensagem aviso={erros.aviso} />

      <div className="card">
        <h2>Endereço</h2>
        <div className="grid2">
          <div>
            <label htmlFor="fCep">
              CEP <span className="req">*</span>
            </label>
            <input id="fCep" className={erros.classe('cep')} type="text" inputMode="numeric" maxLength={9} placeholder="00000-000" value={endereco.cep} onChange={(e) => mudar('cep')(mascaraCep(e.target.value))} disabled={desabilitado} />
          </div>
          <div>
            <label htmlFor="fRua">
              Logradouro <span className="req">*</span>
            </label>
            <input id="fRua" className={erros.classe('logradouro')} type="text" maxLength={60} placeholder="Rua, avenida..." value={endereco.logradouro} onChange={(e) => mudar('logradouro')(e.target.value)} disabled={desabilitado} />
          </div>
          <div>
            <label htmlFor="fNum">
              Número <span className="req">*</span>
            </label>
            <input id="fNum" className={erros.classe('numero')} type="text" maxLength={10} placeholder="S/N" value={endereco.numero} onChange={(e) => mudar('numero')(e.target.value)} disabled={desabilitado} />
          </div>
          <div>
            <label htmlFor="fComp">Complemento</label>
            <input id="fComp" className={erros.classe('complemento')} type="text" maxLength={40} placeholder="Sala, loja..." value={endereco.complemento} onChange={(e) => mudar('complemento')(e.target.value)} disabled={desabilitado} />
          </div>
        </div>
        <div className="grid3">
          <div>
            <label htmlFor="fBairro">
              Bairro <span className="req">*</span>
            </label>
            <input id="fBairro" className={erros.classe('bairro')} type="text" maxLength={40} value={endereco.bairro} onChange={(e) => mudar('bairro')(e.target.value)} disabled={desabilitado} />
          </div>
          <div>
            <label htmlFor="fCidade">
              Cidade <span className="req">*</span>
            </label>
            <input id="fCidade" className={erros.classe('cidade')} type="text" maxLength={40} value={endereco.cidade} onChange={(e) => mudar('cidade')(e.target.value)} disabled={desabilitado} />
          </div>
          <div>
            <label htmlFor="fUf">
              UF <span className="req">*</span>
            </label>
            <select id="fUf" className={erros.classe('uf')} value={endereco.uf} onChange={(e) => mudar('uf')(e.target.value)} disabled={desabilitado}>
              <option value="">Selecione</option>
              {UFS.map((uf) => (
                <option key={uf} value={uf}>
                  {uf}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="card">
        <h2>
          Horário de funcionamento <span className="req">*</span>
        </h2>
        <div>
          {horarios.map((h, i) => {
            const nome = DIAS_SEMANA[i].nome;
            return (
              <div className="hr" key={h.diaSemana}>
                <div className="dia">{nome}</div>
                <label className="ab" htmlFor={`hA${i}`}>
                  <input id={`hA${i}`} type="checkbox" checked={h.aberto} onChange={(e) => abrirDia(i, e.target.checked)} disabled={desabilitado} /> Aberto
                </label>
                <div>
                  <label className="l" htmlFor={`hI${i}`}>
                    Abertura
                  </label>
                  <select id={`hI${i}`} className={erros.classe(`ab${i}`, 'f hora')} value={h.aberto ? (h.abertura ?? '') : ''} onChange={(e) => mudarDia(i, { abertura: e.target.value || null })} disabled={desabilitado || !h.aberto} aria-label={`Abertura - ${nome}`}>
                    <option value="">--:--</option>
                    {HORARIOS_15_MIN.map((hh) => (
                      <option key={hh}>{hh}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="l" htmlFor={`hF${i}`}>
                    Fechamento
                  </label>
                  <select id={`hF${i}`} className={erros.classe(`fe${i}`, 'f hora')} value={h.aberto ? (h.fechamento ?? '') : ''} onChange={(e) => mudarDia(i, { fechamento: e.target.value || null })} disabled={desabilitado || !h.aberto} aria-label={`Fechamento - ${nome}`}>
                    <option value="">--:--</option>
                    {HORARIOS_15_MIN.map((hh) => (
                      <option key={hh}>{hh}</option>
                    ))}
                  </select>
                </div>
              </div>
            );
          })}
          {!horarios.length && <div className="empty">Carregando…</div>}
        </div>
        <div className="hint" style={{ marginTop: 12 }}>
          Os profissionais têm seus horários de atendimento definidos dentro deste horário (Manter Profissionais). Para reduzir
          o horário ou fechar um dia, ajuste antes os profissionais que atendem fora do novo horário. Feriados e dias sem
          atendimento são tratados pelo bloqueio de horários na agenda.
        </div>
      </div>

      <div className="card">
        <h2>Serviços exibidos no site</h2>
        <div className="chips">
          {servicos.length ? (
            servicos.map((s) => (
              <span className="chip" key={s.id}>
                {s.nome}
                <small>
                  {s.duracaoMin} min · R$ {decimal(s.preco)}
                </small>
              </span>
            ))
          ) : (
            <span className="none">Nenhum serviço ativo no cadastro de serviços.</span>
          )}
        </div>
        <div className="hint" style={{ marginTop: 12 }}>
          Os serviços ativos do cadastro de serviços são exibidos automaticamente no site. Para incluir ou retirar um serviço da
          vitrine, use Manter Serviços (ativar ou inativar).
        </div>
      </div>

      <div className="card">
        <h2>Profissionais exibidos no site</h2>
        <div className="chips">
          {profissionais.length ? (
            profissionais.map((p) => (
              <span className="chip" key={p.id}>
                {p.nome}
                <small>{p.especialidade}</small>
              </span>
            ))
          ) : (
            <span className="none">Nenhum profissional ativo no cadastro de profissionais.</span>
          )}
        </div>
        <div className="hint" style={{ marginTop: 12 }}>
          Os profissionais ativos do cadastro de profissionais são exibidos automaticamente no site. Para incluir ou retirar um
          profissional, use Manter Profissionais (ativar ou inativar).
        </div>
      </div>

      <div className="card">
        <h2>Prévia no site</h2>
        <div className="previa" aria-live="polite">
          <div className="corpo">
            <div className="tit">Onde estamos</div>
            <div className="end">{textoEndereco}</div>
            <div className="tit">Horário de funcionamento</div>
            <div className="hrs">
              {grupos.map((g) => (
                <div key={g.ini}>
                  <span>{g.ini === g.fim ? DIAS_SEMANA[g.ini].abrev : `${DIAS_SEMANA[g.ini].abrev} a ${DIAS_SEMANA[g.fim].abrev}`}</span>
                  <span>{g.texto}</span>
                </div>
              ))}
            </div>
            <div className="tit">Nossos serviços</div>
            <div className="chips" style={{ marginBottom: 14 }}>
              {servicos.map((s) => (
                <span className="chip" key={s.id}>
                  {s.nome}
                </span>
              ))}
            </div>
            <div className="tit">Nossos profissionais</div>
            <div className="chips">
              {profissionais.map((p) => (
                <span className="chip" key={p.id}>
                  {p.nome}
                </span>
              ))}
            </div>
            <div className="cta">
              <button type="button" className="primary" title="Leva o cliente ao agendamento">
                Agendar
              </button>
            </div>
            <details className="pol">
              <summary>Política de Privacidade</summary>
              <p>
                Texto fixo, definido pela equipe de desenvolvimento. Informa quais dados pessoais são coletados (nome e
                telefone), para que são usados e como o titular pode pedir a exclusão deles. O cliente novo dá o aceite desse
                texto no primeiro agendamento.
              </p>
            </details>
          </div>
        </div>
        {!somenteLeitura && (
          <div className="actions">
            <button type="button" className="primary" onClick={salvar} disabled={salvando || !carregado}>
              {salvando ? 'Salvando…' : 'Salvar'}
            </button>
            <button type="button" onClick={cancelar} disabled={salvando || !carregado}>
              Cancelar
            </button>
          </div>
        )}
      </div>
    </main>
  );
}
