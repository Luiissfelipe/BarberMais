import { Injectable, Logger } from '@nestjs/common';
import { ErroDeNegocio } from '../common/erros/erro-de-negocio.js';
import { Mensagens } from '../common/mensagens/mensagens.js';
import { MensagensTecnicas } from '../common/mensagens/mensagens-tecnicas.js';
import { StatusCadastro } from '../generated/prisma/enums.js';
import type { DadosServicoDto } from './dto/dados-servico.dto.js';
import type { ServicoPublicoDto } from './dto/servico-publico.dto.js';
import type { ServicoDto } from './dto/servico.dto.js';
import { ServicosRepository } from './servicos.repository.js';
import type { ServicoDoPainel } from './servicos.repository.js';

function converterParaDto(servico: ServicoDoPainel): ServicoDto {
  return {
    id: servico.id,
    codigo: servico.codigo,
    nome: servico.nome,
    duracaoMin: servico.duracaoMin,
    preco: servico.preco.toNumber(),
    status: servico.status,
    planosAtivos: servico._count.planos,
  };
}

@Injectable()
export class ServicosService {
  private readonly logger = new Logger(ServicosService.name);

  constructor(private readonly repository: ServicosRepository) {}

  async cadastrar(dto: DadosServicoDto): Promise<ServicoDto> {
    if (await this.repository.existeNome(dto.nome)) {
      throw new ErroDeNegocio(Mensagens.MSGE_22);
    }
    const servico = await this.repository.criar({
      nome: dto.nome,
      duracaoMin: dto.duracaoMin,
      preco: dto.preco,
    });
    this.logger.log('Serviço cadastrado', {
      servicoId: servico.id,
      codigo: servico.codigo,
    });
    return converterParaDto(servico);
  }

  async atualizar(id: string, dto: DadosServicoDto): Promise<ServicoDto> {
    await this.obter(id);
    if (await this.repository.existeNome(dto.nome, id)) {
      throw new ErroDeNegocio(Mensagens.MSGE_22);
    }
    const servico = await this.repository.atualizar(id, {
      nome: dto.nome,
      duracaoMin: dto.duracaoMin,
      preco: dto.preco,
    });
    this.logger.log('Serviço alterado', { servicoId: servico.id });
    return converterParaDto(servico);
  }

  inativar(id: string): Promise<ServicoDto> {
    return this.mudarStatus(id, StatusCadastro.INATIVO, 'Serviço inativado');
  }

  ativar(id: string): Promise<ServicoDto> {
    return this.mudarStatus(id, StatusCadastro.ATIVO, 'Serviço ativado');
  }

  async pesquisar(busca: string | undefined): Promise<ServicoDto[]> {
    const servicos = await this.repository.pesquisar(busca);
    return servicos.map(converterParaDto);
  }

  async listarAtivos(): Promise<ServicoPublicoDto[]> {
    const servicos = await this.repository.listarAtivos();
    return servicos.map(({ id, nome, duracaoMin, preco }) => ({
      id,
      nome,
      duracaoMin,
      preco: preco.toNumber(),
    }));
  }

  async consultar(id: string): Promise<ServicoDto> {
    return converterParaDto(await this.obter(id));
  }

  private async obter(id: string): Promise<ServicoDoPainel> {
    const servico = await this.repository.buscarPorId(id);
    if (!servico) {
      throw new ErroDeNegocio(MensagensTecnicas.NAO_ENCONTRADO);
    }
    return servico;
  }

  private async mudarStatus(
    id: string,
    status: StatusCadastro,
    registro: string,
  ): Promise<ServicoDto> {
    const atual = await this.obter(id);
    if (atual.status === status) {
      return converterParaDto(atual);
    }
    const servico = await this.repository.alterarStatus(id, status);
    this.logger.log(registro, { servicoId: servico.id });
    return converterParaDto(servico);
  }
}
