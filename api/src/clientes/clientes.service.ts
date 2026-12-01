import { Injectable, Logger } from '@nestjs/common';
import { ErroDeNegocio } from '../common/erros/erro-de-negocio.js';
import { Mensagens } from '../common/mensagens/mensagens.js';
import { MensagensTecnicas } from '../common/mensagens/mensagens-tecnicas.js';
import type { Cliente } from '../generated/prisma/client.js';
import { ClientesRepository } from './clientes.repository.js';
import type { ClienteDto } from './dto/cliente.dto.js';
import type { DadosClienteDto } from './dto/dados-cliente.dto.js';

function converterParaDto(cliente: Cliente): ClienteDto {
  return {
    id: cliente.id,
    codigo: cliente.codigo,
    nome: cliente.nome,
    telefone: cliente.telefone,
    status: cliente.status,
  };
}

@Injectable()
export class ClientesService {
  private readonly logger = new Logger(ClientesService.name);

  constructor(private readonly repository: ClientesRepository) {}

  async cadastrar(dto: DadosClienteDto): Promise<ClienteDto> {
    if (await this.repository.existeTelefone(dto.telefone)) {
      throw new ErroDeNegocio(Mensagens.MSGE_15);
    }
    const cliente = await this.repository.criar({
      nome: dto.nome,
      telefone: dto.telefone,
    });
    this.logger.log('Cliente cadastrado', {
      clienteId: cliente.id,
      codigo: cliente.codigo,
    });
    return converterParaDto(cliente);
  }

  async atualizar(id: string, dto: DadosClienteDto): Promise<ClienteDto> {
    await this.obter(id);
    if (await this.repository.existeTelefone(dto.telefone, id)) {
      throw new ErroDeNegocio(Mensagens.MSGE_15);
    }
    const cliente = await this.repository.atualizar(id, {
      nome: dto.nome,
      telefone: dto.telefone,
    });
    this.logger.log('Cliente alterado', { clienteId: cliente.id });
    return converterParaDto(cliente);
  }

  async pesquisar(busca: string | undefined): Promise<ClienteDto[]> {
    const clientes = await this.repository.pesquisar(busca);
    return clientes.map(converterParaDto);
  }

  async consultar(id: string): Promise<ClienteDto> {
    return converterParaDto(await this.obter(id));
  }

  private async obter(id: string): Promise<Cliente> {
    const cliente = await this.repository.buscarPorId(id);
    if (!cliente) {
      throw new ErroDeNegocio(MensagensTecnicas.NAO_ENCONTRADO);
    }
    return cliente;
  }
}
