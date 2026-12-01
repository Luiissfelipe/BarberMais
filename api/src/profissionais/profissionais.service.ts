import { Injectable, Logger } from '@nestjs/common';
import { Transactional } from '@nestjs-cls/transactional';
import type { UsuarioAutenticado } from '../auth/perfil.js';
import { BarbeariaService } from '../barbearia/barbearia.service.js';
import { nomeDoDia, posicaoDoDia } from '../barbearia/dias-semana.js';
import type { HorarioFuncionamentoRespostaDto } from '../barbearia/dto/horario-funcionamento-resposta.dto.js';
import { ErroDeNegocio } from '../common/erros/erro-de-negocio.js';
import { Mensagens } from '../common/mensagens/mensagens.js';
import { MensagensTecnicas } from '../common/mensagens/mensagens-tecnicas.js';
import { normalizarEmail } from '../common/normalizar-email.js';
import { StatusCadastro } from '../generated/prisma/enums.js';
import { Entidade, Operacao, Origem } from '../registro-operacao/operacao.js';
import { RegistroOperacaoService } from '../registro-operacao/registro-operacao.service.js';
import {
  ContaJaExiste,
  EmailRecusado,
  SenhaRecusada,
  SupabaseAdminService,
  SupabaseIndisponivel,
} from '../supabase/supabase-admin.service.js';
import type { AlterarHorariosDto } from './dto/alterar-horarios.dto.js';
import type { CadastrarProfissionalDto } from './dto/cadastrar-profissional.dto.js';
import type { EditarProfissionalDto } from './dto/editar-profissional.dto.js';
import type { HorarioAtendimentoDto } from './dto/horario-atendimento.dto.js';
import type { RedefinirSenhaDto } from './dto/redefinir-senha.dto.js';
import type { ProfissionalPublicoDto } from './dto/profissional-publico.dto.js';
import type { ProfissionalDto } from './dto/profissional.dto.js';
import { ProfissionaisRepository } from './profissionais.repository.js';
import type {
  DadosDoProfissional,
  NovoHorarioAtendimento,
  NovosDadosDoProfissional,
  ProfissionalCompleto,
} from './profissionais.repository.js';

interface EstadoDaTroca {
  contaPossivelmenteAlterada: boolean;
}

interface EstadoDaRedefinicao {
  senhaPossivelmenteAplicada: boolean;
  falhaIncerta: ErroDeNegocio | null;
}

const SENHA_MAXIMA_EM_BYTES = 72;
const HORARIO_VALIDO = /^([01]\d|2[0-3]):[0-5]\d$/;

function horarioValido(valor: string | null | undefined): valor is string {
  return typeof valor === 'string' && HORARIO_VALIDO.test(valor);
}

function ausente(valor: string | null | undefined): boolean {
  return valor === undefined || valor === null || valor === '';
}

function converterParaDto(profissional: ProfissionalCompleto): ProfissionalDto {
  return {
    id: profissional.id,
    codigo: profissional.codigo,
    nome: profissional.nome,
    especialidade: profissional.especialidade,
    percentualComissao: profissional.percentualComissao.toNumber(),
    status: profissional.status,
    email: profissional.usuario.email,
    horarios: profissional.horarios.map((horario) => ({
      diaSemana: horario.diaSemana,
      inicio: horario.inicio,
      fim: horario.fim,
      pausaInicio: horario.pausaInicio,
      pausaFim: horario.pausaFim,
    })),
  };
}

@Injectable()
export class ProfissionaisService {
  private readonly logger = new Logger(ProfissionaisService.name);

  constructor(
    private readonly repository: ProfissionaisRepository,
    private readonly barbearia: BarbeariaService,
    private readonly supabase: SupabaseAdminService,
    private readonly registroOperacao: RegistroOperacaoService,
  ) {}

  async cadastrar(
    dto: CadastrarProfissionalDto,
    responsavel: UsuarioAutenticado,
  ): Promise<ProfissionalDto> {
    const { horarios: funcionamento } = await this.barbearia.consultar();
    const dados: DadosDoProfissional = {
      nome: dto.nome,
      especialidade: dto.especialidade,
      percentualComissao: dto.percentualComissao,
      horarios: this.validarHorarios(dto.horarios, funcionamento),
    };
    const profissional =
      dto.cadastrarAdministrador === true
        ? await this.cadastrarAdministrador(dto, dados, responsavel)
        : await this.cadastrarComConta(dto, dados);
    this.logger.log('Profissional cadastrado', {
      profissionalId: profissional.id,
      codigo: profissional.codigo,
    });
    return converterParaDto(profissional);
  }

  async pesquisar(busca: string | undefined): Promise<ProfissionalDto[]> {
    const profissionais = await this.repository.pesquisar(busca);
    return profissionais.map(converterParaDto);
  }

  async consultar(id: string): Promise<ProfissionalDto> {
    return converterParaDto(await this.obter(id));
  }

  async alterar(
    id: string,
    dto: EditarProfissionalDto,
  ): Promise<ProfissionalDto> {
    const atual = await this.obter(id);
    const email = normalizarEmail(dto.email);
    if (email === normalizarEmail(atual.usuario.email)) {
      return this.salvarDados(atual, dto);
    }
    if (atual.usuario.administrador) {
      throw new ErroDeNegocio(MensagensTecnicas.CAMPO_NAO_PERMITIDO);
    }
    if (await this.repository.existeEmail(email, atual.usuarioId)) {
      throw new ErroDeNegocio(Mensagens.MSGE_05);
    }
    if (dto.confirmarAlteracaoEmail !== true) {
      throw new ErroDeNegocio(MensagensTecnicas.CONFIRMACAO_NECESSARIA);
    }
    return this.salvarDados(atual, dto, email);
  }

  inativar(id: string): Promise<ProfissionalDto> {
    return this.mudarStatus(
      id,
      StatusCadastro.INATIVO,
      'Profissional inativado',
    );
  }

  ativar(id: string): Promise<ProfissionalDto> {
    return this.mudarStatus(id, StatusCadastro.ATIVO, 'Profissional ativado');
  }

  listarAtivos(): Promise<ProfissionalPublicoDto[]> {
    return this.repository.listarAtivos();
  }

  async redefinirSenha(id: string, dto: RedefinirSenhaDto): Promise<void> {
    const atual = await this.obter(id);
    if (atual.usuario.administrador) {
      throw new ErroDeNegocio(MensagensTecnicas.CAMPO_NAO_PERMITIDO);
    }
    if (Buffer.byteLength(dto.senhaTemporaria) > SENHA_MAXIMA_EM_BYTES) {
      throw new ErroDeNegocio(Mensagens.MSGE_06);
    }
    if (dto.confirmarRedefinicao !== true) {
      throw new ErroDeNegocio(
        MensagensTecnicas.CONFIRMACAO_REDEFINICAO_NECESSARIA,
      );
    }
    const estado: EstadoDaRedefinicao = {
      senhaPossivelmenteAplicada: false,
      falhaIncerta: null,
    };
    try {
      await this.gravarRedefinicao(atual, dto.senhaTemporaria, estado);
    } catch (erro) {
      if (estado.senhaPossivelmenteAplicada) {
        this.logger.error(
          'A senha da conta pode ter sido redefinida no Supabase sem a gravação no banco: repetir a redefinição',
          { profissionalId: atual.id, usuarioId: atual.usuarioId },
        );
      }
      throw erro;
    }
    if (estado.falhaIncerta) {
      this.logger.warn(
        'Resultado da redefinição incerto no Supabase: troca de senha pendente mantida, repetir a redefinição',
        { profissionalId: atual.id, usuarioId: atual.usuarioId },
      );
      throw estado.falhaIncerta;
    }
    this.logger.log('Senha do profissional redefinida', {
      profissionalId: atual.id,
    });
  }

  @Transactional()
  private async gravarRedefinicao(
    atual: ProfissionalCompleto,
    senhaTemporaria: string,
    estado: EstadoDaRedefinicao,
  ): Promise<void> {
    await this.repository.exigirTrocaDeSenha(atual.usuarioId);
    await this.registroOperacao.registrar({
      origem: Origem.Usuario,
      operacao: Operacao.RedefinicaoSenhaProfissional,
      entidade: Entidade.Profissional,
      idItem: atual.id,
    });
    try {
      await this.supabase.definirSenha(atual.usuarioId, senhaTemporaria);
    } catch (erro) {
      if (erro instanceof SenhaRecusada) {
        throw new ErroDeNegocio(Mensagens.MSGE_06);
      }
      if (!(erro instanceof SupabaseIndisponivel)) {
        throw erro;
      }
      if (erro.status === 429) {
        throw new ErroDeNegocio(MensagensTecnicas.SERVICO_INDISPONIVEL);
      }
      estado.senhaPossivelmenteAplicada = true;
      estado.falhaIncerta = new ErroDeNegocio(
        MensagensTecnicas.SERVICO_INDISPONIVEL,
      );
      this.logger.debug('Resultado da senha temporária incerto no Supabase', {
        profissionalId: atual.id,
      });
      return;
    }
    estado.senhaPossivelmenteAplicada = true;
    this.logger.debug('Senha temporária aplicada no Supabase', {
      profissionalId: atual.id,
    });
  }

  private async obter(id: string): Promise<ProfissionalCompleto> {
    const profissional = await this.repository.buscarPorId(id);
    if (!profissional) {
      throw new ErroDeNegocio(MensagensTecnicas.NAO_ENCONTRADO);
    }
    return profissional;
  }

  private async mudarStatus(
    id: string,
    status: StatusCadastro,
    mensagemDoLog: string,
  ): Promise<ProfissionalDto> {
    const atual = await this.obter(id);
    if (atual.status === status) {
      return converterParaDto(atual);
    }
    const profissional = await this.repository.alterarStatus(id, status);
    this.logger.log(mensagemDoLog, { profissionalId: profissional.id });
    return converterParaDto(profissional);
  }

  private async salvarDados(
    atual: ProfissionalCompleto,
    dto: NovosDadosDoProfissional,
    novoEmail?: string,
  ): Promise<ProfissionalDto> {
    const dados = {
      nome: dto.nome,
      especialidade: dto.especialidade,
      percentualComissao: dto.percentualComissao,
    };
    const profissional = novoEmail
      ? await this.gravarComTrocaDeEmail(atual, dados, novoEmail)
      : await this.repository.atualizarDados(
          atual.id,
          dados,
          atual.usuario.administrador ? {} : { nome: dto.nome },
        );
    this.logger.log('Profissional alterado', {
      profissionalId: profissional.id,
      emailAlterado: novoEmail !== undefined,
    });
    return converterParaDto(profissional);
  }

  private async gravarComTrocaDeEmail(
    atual: ProfissionalCompleto,
    dados: NovosDadosDoProfissional,
    novoEmail: string,
  ): Promise<ProfissionalCompleto> {
    const estado: EstadoDaTroca = { contaPossivelmenteAlterada: false };
    try {
      return await this.gravarTrocaDeEmail(atual, dados, novoEmail, estado);
    } catch (erro) {
      if (estado.contaPossivelmenteAlterada) {
        this.logger.warn('Troca de e-mail não concluída depois do Supabase', {
          profissionalId: atual.id,
        });
        await this.desfazerTrocaNoSupabase(atual.usuarioId, novoEmail);
      }
      throw erro;
    }
  }

  @Transactional()
  private async gravarTrocaDeEmail(
    atual: ProfissionalCompleto,
    dados: NovosDadosDoProfissional,
    novoEmail: string,
    estado: EstadoDaTroca,
  ): Promise<ProfissionalCompleto> {
    const emailVigente = await this.repository.travarEmailDoUsuario(
      atual.usuarioId,
    );
    if (emailVigente === novoEmail) {
      return this.repository.atualizarDados(atual.id, dados, {
        nome: dados.nome,
      });
    }
    const profissional = await this.repository.atualizarDados(atual.id, dados, {
      nome: dados.nome,
      email: novoEmail,
    });
    await this.registroOperacao.registrar({
      origem: Origem.Usuario,
      operacao: Operacao.AlteracaoEmailProfissional,
      entidade: Entidade.Profissional,
      idItem: atual.id,
    });
    try {
      await this.supabase.alterarEmail(atual.usuarioId, novoEmail);
    } catch (erro) {
      throw this.traduzirFalhaDaTroca(erro, estado);
    }
    estado.contaPossivelmenteAlterada = true;
    this.logger.debug('Troca de e-mail aplicada no Supabase', {
      profissionalId: atual.id,
    });
    return profissional;
  }

  private traduzirFalhaDaTroca(erro: unknown, estado: EstadoDaTroca): unknown {
    if (erro instanceof ContaJaExiste) {
      return new ErroDeNegocio(Mensagens.MSGE_05);
    }
    if (erro instanceof EmailRecusado) {
      return new ErroDeNegocio(Mensagens.MSGE_04);
    }
    if (erro instanceof SupabaseIndisponivel && erro.status === 429) {
      return new ErroDeNegocio(MensagensTecnicas.SERVICO_INDISPONIVEL);
    }
    estado.contaPossivelmenteAlterada = true;
    if (erro instanceof SupabaseIndisponivel) {
      return new ErroDeNegocio(MensagensTecnicas.SERVICO_INDISPONIVEL);
    }
    return erro;
  }

  private async desfazerTrocaNoSupabase(
    usuarioId: string,
    novoEmail: string,
  ): Promise<void> {
    try {
      const emailNoBanco =
        await this.repository.buscarEmailDoUsuario(usuarioId);
      if (emailNoBanco === novoEmail) {
        this.logger.error(
          'Resultado da troca de e-mail incerto: o banco gravou e a conta foi mantida',
          { usuarioId },
        );
        return;
      }
      const idComNovoEmail = await this.supabase.buscarIdPorEmail(novoEmail);
      if (idComNovoEmail !== usuarioId) {
        this.logger.debug('O Supabase não aplicou a troca de e-mail', {
          usuarioId,
        });
        return;
      }
      if (emailNoBanco === null) {
        throw new Error('Usuário sem e-mail no banco');
      }
      await this.supabase.alterarEmail(usuarioId, emailNoBanco);
      this.logger.warn(
        'Troca de e-mail desfeita no Supabase: o banco não gravou',
        { usuarioId },
      );
    } catch (erro) {
      this.logger.error(
        'E-mail da conta do Supabase pode estar diferente do banco e não foi corrigido',
        {
          usuarioId,
          erro: erro instanceof Error ? erro.name : 'desconhecido',
        },
      );
    }
  }

  async alterarHorarios(
    id: string,
    dto: AlterarHorariosDto,
  ): Promise<ProfissionalDto> {
    const { horarios: funcionamento } = await this.barbearia.consultar();
    const horarios = this.validarHorarios(dto.horarios, funcionamento);
    const profissional = await this.repository.substituirHorarios(id, horarios);
    if (!profissional) {
      throw new ErroDeNegocio(MensagensTecnicas.NAO_ENCONTRADO);
    }
    this.logger.log('Horários de atendimento alterados', {
      profissionalId: profissional.id,
    });
    return converterParaDto(profissional);
  }

  private async cadastrarAdministrador(
    dto: CadastrarProfissionalDto,
    dados: DadosDoProfissional,
    responsavel: UsuarioAutenticado,
  ): Promise<ProfissionalCompleto> {
    if (dto.email !== undefined || dto.senha !== undefined) {
      throw new ErroDeNegocio(MensagensTecnicas.CAMPO_NAO_PERMITIDO);
    }
    return this.repository.criarParaUsuario(dados, responsavel.id);
  }

  private async cadastrarComConta(
    dto: CadastrarProfissionalDto,
    dados: DadosDoProfissional,
  ): Promise<ProfissionalCompleto> {
    if (dto.email === undefined || dto.senha === undefined) {
      throw new ErroDeNegocio(MensagensTecnicas.CAMPO_INVALIDO);
    }
    const email = normalizarEmail(dto.email);
    const senha = dto.senha;
    if (Buffer.byteLength(senha) > SENHA_MAXIMA_EM_BYTES) {
      throw new ErroDeNegocio(Mensagens.MSGE_06);
    }
    if (await this.repository.existeEmail(email)) {
      throw new ErroDeNegocio(Mensagens.MSGE_05);
    }
    const contaId = await this.criarContaNoSupabase(email, senha);
    try {
      return await this.repository.criarComConta(dados, {
        id: contaId,
        email,
      });
    } catch (erro) {
      if (await this.repository.existeUsuario(contaId)) {
        this.logger.error(
          'Resultado da gravação incerto: o profissional existe, a conta foi mantida',
          { usuarioId: contaId },
        );
      } else {
        await this.apagarContaOrfa(contaId);
      }
      throw erro;
    }
  }

  private async registrarPossivelContaOrfa(email: string): Promise<void> {
    try {
      const contaId = await this.supabase.buscarIdPorEmail(email);
      if (contaId) {
        this.logger.error(
          'Resposta incerta do Supabase: a conta foi criada e não foi apagada',
          { usuarioId: contaId },
        );
      }
    } catch (erro) {
      this.logger.warn('Não foi possível conferir se a conta foi criada', {
        erro: erro instanceof Error ? erro.name : 'desconhecido',
      });
    }
  }

  private async criarContaNoSupabase(
    email: string,
    senha: string,
  ): Promise<string> {
    try {
      return await this.supabase.criarConta(email, senha);
    } catch (erro) {
      if (erro instanceof ContaJaExiste) {
        this.logger.warn('Cadastro recusado: conta já existe no Supabase');
        throw new ErroDeNegocio(Mensagens.MSGE_05);
      }
      if (erro instanceof EmailRecusado) {
        throw new ErroDeNegocio(Mensagens.MSGE_04);
      }
      if (erro instanceof SenhaRecusada) {
        throw new ErroDeNegocio(Mensagens.MSGE_06);
      }
      if (erro instanceof SupabaseIndisponivel) {
        this.logger.warn('Serviço de autenticação indisponível no cadastro', {
          statusSupabase: erro.status,
        });
        if (erro.status !== 429) {
          await this.registrarPossivelContaOrfa(email);
        }
        throw new ErroDeNegocio(MensagensTecnicas.SERVICO_INDISPONIVEL);
      }
      throw erro;
    }
  }

  private async apagarContaOrfa(contaId: string): Promise<void> {
    try {
      await this.supabase.apagarConta(contaId);
      this.logger.warn('Conta apagada: o profissional não foi gravado', {
        usuarioId: contaId,
      });
    } catch (erro) {
      this.logger.error(
        'Conta órfã no Supabase: o profissional não foi gravado e a conta não foi apagada',
        {
          usuarioId: contaId,
          erro: erro instanceof Error ? erro.name : 'desconhecido',
        },
      );
    }
  }

  private validarHorarios(
    horarios: HorarioAtendimentoDto[],
    funcionamento: HorarioFuncionamentoRespostaDto[],
  ): NovoHorarioAtendimento[] {
    if (horarios.length === 0) {
      throw new ErroDeNegocio(Mensagens.MSGE_07);
    }
    const ordenados = [...horarios].sort(
      (a, b) => posicaoDoDia(a.diaSemana) - posicaoDoDia(b.diaSemana),
    );
    return ordenados.map((horario) => {
      const nome = nomeDoDia(horario.diaSemana);
      const { inicio, fim, pausaInicio, pausaFim } = horario;
      if (!horarioValido(inicio) || !horarioValido(fim) || fim <= inicio) {
        throw new ErroDeNegocio(Mensagens.MSGE_08);
      }
      const dia = funcionamento.find((f) => f.diaSemana === horario.diaSemana);
      if (!dia?.aberto || !dia.abertura || !dia.fechamento) {
        throw new ErroDeNegocio(MensagensTecnicas.CAMPO_INVALIDO);
      }
      if (inicio < dia.abertura || fim > dia.fechamento) {
        throw new ErroDeNegocio(
          Mensagens.MSGE_09(nome, dia.abertura, dia.fechamento),
        );
      }
      if (ausente(pausaInicio) && ausente(pausaFim)) {
        return {
          diaSemana: horario.diaSemana,
          inicio,
          fim,
          pausaInicio: null,
          pausaFim: null,
        };
      }
      if (!horarioValido(pausaInicio) || !horarioValido(pausaFim)) {
        throw new ErroDeNegocio(Mensagens.MSGE_10(nome));
      }
      if (pausaFim <= pausaInicio || pausaInicio < inicio || pausaFim > fim) {
        throw new ErroDeNegocio(Mensagens.MSGE_11(nome));
      }
      return {
        diaSemana: horario.diaSemana,
        inicio,
        fim,
        pausaInicio,
        pausaFim,
      };
    });
  }
}
