import { Injectable, Logger } from '@nestjs/common';
import { Propagation, Transactional } from '@nestjs-cls/transactional';
import { ErroDeNegocio } from '../common/erros/erro-de-negocio.js';
import { horarioValido } from '../common/horario.js';
import { Mensagens } from '../common/mensagens/mensagens.js';
import { MensagensTecnicas } from '../common/mensagens/mensagens-tecnicas.js';
import { BarbeariaRepository } from './barbearia.repository.js';
import type {
  BarbeariaComHorarios,
  NovoHorario,
  NovosDadosBarbearia,
} from './barbearia.repository.js';
import { DIAS_DA_SEMANA, nomeDoDia, posicaoDoDia } from './dias-semana.js';
import type { AtualizarBarbeariaDto } from './dto/atualizar-barbearia.dto.js';
import type { BarbeariaDto } from './dto/barbearia.dto.js';
import type { HorarioFuncionamentoDto } from './dto/horario-funcionamento.dto.js';
import { ErroBarbeariaAusente } from './erro-barbearia-ausente.js';

function formatarCep(cep: string): string {
  return `${cep.slice(0, 5)}-${cep.slice(5)}`;
}

function converterParaDto(barbearia: BarbeariaComHorarios): BarbeariaDto {
  return {
    cep: formatarCep(barbearia.cep),
    logradouro: barbearia.logradouro,
    numero: barbearia.numero,
    complemento: barbearia.complemento,
    bairro: barbearia.bairro,
    cidade: barbearia.cidade,
    uf: barbearia.uf,
    horarios: barbearia.horarios.map((horario) => ({
      diaSemana: horario.diaSemana,
      aberto: horario.aberto,
      abertura: horario.abertura,
      fechamento: horario.fechamento,
    })),
  };
}

@Injectable()
export class BarbeariaService {
  private readonly logger = new Logger(BarbeariaService.name);

  constructor(private readonly repository: BarbeariaRepository) {}

  async consultar(): Promise<BarbeariaDto> {
    return converterParaDto(await this.obter());
  }

  // Funcionamento vigente, que não muda até o fim da transação de quem chama
  @Transactional(Propagation.Mandatory)
  async travarFuncionamento(): Promise<BarbeariaDto['horarios']> {
    await this.repository.travarParaLeitura();
    return (await this.consultar()).horarios;
  }

  async atualizar(dto: AtualizarBarbeariaDto): Promise<BarbeariaDto> {
    const horarios = this.validarHorarios(dto.horarios);
    const atualizada = await this.gravar({
      cep: dto.cep.replace('-', ''),
      logradouro: dto.logradouro,
      numero: dto.numero,
      complemento: dto.complemento || null,
      bairro: dto.bairro,
      cidade: dto.cidade,
      uf: dto.uf,
      horarios,
    });
    this.logger.log('Dados da barbearia alterados', {
      barbeariaId: atualizada.id,
    });
    return converterParaDto(atualizada);
  }

  @Transactional()
  private async gravar(
    dados: NovosDadosBarbearia,
  ): Promise<BarbeariaComHorarios> {
    await this.repository.travarParaAlteracao();
    const fora = await this.repository.contarProfissionaisFora(dados.horarios);
    if (fora > 0) {
      throw new ErroDeNegocio(Mensagens.MSGE_58(fora));
    }
    const atual = await this.obter();
    return this.repository.atualizar(atual.id, dados);
  }

  private async obter(): Promise<BarbeariaComHorarios> {
    const barbearia = await this.repository.buscar();
    if (!barbearia) {
      throw new ErroBarbeariaAusente();
    }
    return barbearia;
  }

  private validarHorarios(horarios: HorarioFuncionamentoDto[]): NovoHorario[] {
    const ordenados = [...horarios].sort(
      (a, b) => posicaoDoDia(a.diaSemana) - posicaoDoDia(b.diaSemana),
    );
    const completa = DIAS_DA_SEMANA.every(
      ({ dia }, indice) => ordenados[indice]?.diaSemana === dia,
    );
    if (!completa || ordenados.length !== DIAS_DA_SEMANA.length) {
      throw new ErroDeNegocio(MensagensTecnicas.CAMPO_INVALIDO);
    }
    const validados = ordenados.map((horario): NovoHorario => {
      const { diaSemana, aberto, abertura, fechamento } = horario;
      if (!aberto) {
        return { diaSemana, aberto, abertura: null, fechamento: null };
      }
      const nome = nomeDoDia(diaSemana);
      if (!abertura || !fechamento) {
        throw new ErroDeNegocio(Mensagens.MSGE_34(nome));
      }
      if (!horarioValido(abertura) || !horarioValido(fechamento)) {
        throw new ErroDeNegocio(Mensagens.MSGE_53(nome));
      }
      if (fechamento <= abertura) {
        throw new ErroDeNegocio(Mensagens.MSGE_35(nome));
      }
      return { diaSemana, aberto, abertura, fechamento };
    });
    if (!validados.some((horario) => horario.aberto)) {
      throw new ErroDeNegocio(Mensagens.MSGE_36);
    }
    return validados;
  }
}
