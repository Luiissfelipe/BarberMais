import { Injectable, Logger } from '@nestjs/common';
import { ErroDeNegocio } from '../common/erros/erro-de-negocio.js';
import { Mensagens } from '../common/mensagens/mensagens.js';
import { MensagensTecnicas } from '../common/mensagens/mensagens-tecnicas.js';
import type { Servico } from '../generated/prisma/client.js';
import type { CriarServicoDto } from './dto/criar-servico.dto.js';
import type { ServicoDto } from './dto/servico.dto.js';
import { ServicosRepository } from './servicos.repository.js';

function converterParaDto(servico: Servico): ServicoDto {
  return {
    id: servico.id,
    codigo: servico.codigo,
    nome: servico.nome,
    duracaoMin: servico.duracaoMin,
    preco: servico.preco.toNumber(),
    status: servico.status,
  };
}

@Injectable()
export class ServicosService {
  private readonly logger = new Logger(ServicosService.name);

  constructor(private readonly repository: ServicosRepository) {}

  async cadastrar(dto: CriarServicoDto): Promise<ServicoDto> {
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

  async pesquisar(busca: string | undefined): Promise<ServicoDto[]> {
    const servicos = await this.repository.pesquisar(busca);
    return servicos.map(converterParaDto);
  }

  async consultar(id: string): Promise<ServicoDto> {
    const servico = await this.repository.buscarPorId(id);
    if (!servico) {
      throw new ErroDeNegocio(MensagensTecnicas.NAO_ENCONTRADO);
    }
    return converterParaDto(servico);
  }
}
