import { Injectable, Logger } from '@nestjs/common';
import { Transactional } from '@nestjs-cls/transactional';
import { ehDataReal, hojeEmBrasilia } from '../common/data-civil.js';
import { ErroDeNegocio } from '../common/erros/erro-de-negocio.js';
import { Mensagens } from '../common/mensagens/mensagens.js';
import { MensagensTecnicas } from '../common/mensagens/mensagens-tecnicas.js';
import type { Cliente } from '../generated/prisma/client.js';
import { StatusCliente } from '../generated/prisma/enums.js';
import { Entidade, Operacao, Origem } from '../registro-operacao/operacao.js';
import { RegistroOperacaoService } from '../registro-operacao/registro-operacao.service.js';
import { ClientesRepository } from './clientes.repository.js';
import type { ClienteDto } from './dto/cliente.dto.js';
import type { DadosClienteDto } from './dto/dados-cliente.dto.js';
import type { ExcluirClienteDto } from './dto/excluir-cliente.dto.js';

const NOME_ANONIMIZADO = 'Cliente anonimizado';
const PREFIXO_TELEFONE_ANONIMIZADO = 'anon-';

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

  constructor(
    private readonly repository: ClientesRepository,
    private readonly registroOperacao: RegistroOperacaoService,
  ) {}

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

  bloquear(id: string): Promise<ClienteDto> {
    return this.mudarStatus(
      id,
      StatusCliente.ATIVO,
      StatusCliente.BLOQUEADO,
      Operacao.BloqueioCliente,
      'Cliente bloqueado',
    );
  }

  liberar(id: string): Promise<ClienteDto> {
    return this.mudarStatus(
      id,
      StatusCliente.BLOQUEADO,
      StatusCliente.ATIVO,
      Operacao.LiberacaoCliente,
      'Cliente liberado',
    );
  }

  async excluir(id: string, dto: ExcluirClienteDto): Promise<void> {
    if (
      !ehDataReal(dto.dataSolicitacao) ||
      dto.dataSolicitacao > hojeEmBrasilia()
    ) {
      throw new ErroDeNegocio(Mensagens.MSGE_16);
    }
    await this.gravarExclusao(id, dto.dataSolicitacao);
    this.logger.log('Cliente excluído', { clienteId: id });
  }

  async pesquisar(busca: string | undefined): Promise<ClienteDto[]> {
    const clientes = await this.repository.pesquisar(busca);
    return clientes.map(converterParaDto);
  }

  async consultar(id: string): Promise<ClienteDto> {
    return converterParaDto(await this.obter(id));
  }

  private async mudarStatus(
    id: string,
    de: StatusCliente,
    para: StatusCliente,
    operacao: Operacao,
    mensagemDoLog: string,
  ): Promise<ClienteDto> {
    const { cliente, alterado } = await this.gravarMudancaDeStatus(
      id,
      de,
      para,
      operacao,
    );
    if (alterado) {
      this.logger.log(mensagemDoLog, { clienteId: cliente.id });
    }
    return converterParaDto(cliente);
  }

  @Transactional()
  private async gravarMudancaDeStatus(
    id: string,
    de: StatusCliente,
    para: StatusCliente,
    operacao: Operacao,
  ): Promise<{ cliente: Cliente; alterado: boolean }> {
    const atual = await this.obter(id);
    if (atual.status !== de) {
      return { cliente: atual, alterado: false };
    }
    if (!(await this.repository.alterarStatus(id, de, para))) {
      return { cliente: await this.obter(id), alterado: false };
    }
    await this.registroOperacao.registrar({
      origem: Origem.Usuario,
      operacao,
      entidade: Entidade.Cliente,
      idItem: id,
      valorAnterior: de,
    });
    return { cliente: await this.obter(id), alterado: true };
  }

  @Transactional()
  private async gravarExclusao(
    id: string,
    dataSolicitacao: string,
  ): Promise<void> {
    const atual = await this.obter(id);
    const anonimizado = await this.repository.anonimizar(id, {
      nome: NOME_ANONIMIZADO,
      telefone: `${PREFIXO_TELEFONE_ANONIMIZADO}${atual.codigo}`,
      dataSolicitacao,
    });
    if (!anonimizado) {
      throw new ErroDeNegocio(MensagensTecnicas.NAO_ENCONTRADO);
    }
    await this.registroOperacao.registrar({
      origem: Origem.Usuario,
      operacao: Operacao.ExclusaoCliente,
      entidade: Entidade.Cliente,
      idItem: id,
    });
  }

  private async obter(id: string): Promise<Cliente> {
    const cliente = await this.repository.buscarPorId(id);
    if (!cliente) {
      throw new ErroDeNegocio(MensagensTecnicas.NAO_ENCONTRADO);
    }
    return cliente;
  }
}
