import { Injectable, Logger } from '@nestjs/common';
import { Transactional } from '@nestjs-cls/transactional';
import { ErroDeNegocio } from '../common/erros/erro-de-negocio.js';
import { ErroDeValidacao } from '../common/erros/erro-de-validacao.js';
import { Mensagens } from '../common/mensagens/mensagens.js';
import { MensagensTecnicas } from '../common/mensagens/mensagens-tecnicas.js';
import { StatusCadastro } from '../generated/prisma/enums.js';
import type { DadosPlanoDto } from './dto/dados-plano.dto.js';
import type { PlanoDto } from './dto/plano.dto.js';
import { PlanosAssinaturaRepository } from './planos-assinatura.repository.js';
import type { PlanoCompleto } from './planos-assinatura.repository.js';

function converterParaDto(plano: PlanoCompleto): PlanoDto {
  return {
    id: plano.id,
    codigo: plano.codigo,
    nome: plano.nome,
    periodicidade: plano.periodicidade,
    preco: plano.preco.toNumber(),
    status: plano.status,
    servicos: plano.servicos.map(({ servico }) => ({
      id: servico.id,
      codigo: servico.codigo,
      nome: servico.nome,
      status: servico.status,
    })),
  };
}

@Injectable()
export class PlanosAssinaturaService {
  private readonly logger = new Logger(PlanosAssinaturaService.name);

  constructor(private readonly repository: PlanosAssinaturaRepository) {}

  async cadastrar(dto: DadosPlanoDto): Promise<PlanoDto> {
    if (await this.repository.existeNome(dto.nome)) {
      throw new ErroDeNegocio(Mensagens.MSGE_26);
    }
    await this.validarServicos(dto.servicoIds, new Set());
    const plano = await this.repository.criar({
      nome: dto.nome,
      preco: dto.preco,
      servicoIds: dto.servicoIds,
    });
    this.logger.log('Plano cadastrado', {
      planoId: plano.id,
      codigo: plano.codigo,
    });
    return converterParaDto(plano);
  }

  async atualizar(id: string, dto: DadosPlanoDto): Promise<PlanoDto> {
    const plano = await this.gravarAlteracao(id, dto);
    this.logger.log('Plano alterado', { planoId: plano.id });
    return converterParaDto(plano);
  }

  inativar(id: string): Promise<PlanoDto> {
    return this.mudarStatus(id, StatusCadastro.INATIVO, 'Plano inativado');
  }

  ativar(id: string): Promise<PlanoDto> {
    return this.mudarStatus(id, StatusCadastro.ATIVO, 'Plano ativado');
  }

  async pesquisar(busca: string | undefined): Promise<PlanoDto[]> {
    const planos = await this.repository.pesquisar(busca);
    return planos.map(converterParaDto);
  }

  async consultar(id: string): Promise<PlanoDto> {
    return converterParaDto(await this.obter(id));
  }

  @Transactional()
  private async gravarAlteracao(
    id: string,
    dto: DadosPlanoDto,
  ): Promise<PlanoCompleto> {
    if (!(await this.repository.travar(id))) {
      throw new ErroDeNegocio(MensagensTecnicas.NAO_ENCONTRADO);
    }
    const atual = await this.obter(id);
    if (await this.repository.existeNome(dto.nome, id)) {
      throw new ErroDeNegocio(Mensagens.MSGE_26);
    }
    await this.validarServicos(
      dto.servicoIds,
      new Set(atual.servicos.map(({ servico }) => servico.id)),
    );
    return this.repository.atualizar(id, {
      nome: dto.nome,
      preco: dto.preco,
      servicoIds: dto.servicoIds,
    });
  }

  private async mudarStatus(
    id: string,
    status: StatusCadastro,
    registro: string,
  ): Promise<PlanoDto> {
    const atual = await this.obter(id);
    if (atual.status === status) {
      return converterParaDto(atual);
    }
    const plano = await this.repository.alterarStatus(id, status);
    this.logger.log(registro, { planoId: plano.id });
    return converterParaDto(plano);
  }

  private async obter(id: string): Promise<PlanoCompleto> {
    const plano = await this.repository.buscarPorId(id);
    if (!plano) {
      throw new ErroDeNegocio(MensagensTecnicas.NAO_ENCONTRADO);
    }
    return plano;
  }

  /** Recusa serviço inexistente e serviço inativo que o plano ainda não tem. */
  private async validarServicos(
    ids: string[],
    jaIncluidos: Set<string>,
  ): Promise<void> {
    const servicos = await this.repository.buscarServicos(ids);
    const permitidos = servicos.filter(
      ({ id, status }) =>
        status === StatusCadastro.ATIVO || jaIncluidos.has(id),
    );
    if (permitidos.length !== ids.length) {
      throw new ErroDeValidacao([
        {
          campo: 'servicoIds',
          codigo: MensagensTecnicas.CAMPO_INVALIDO.codigo,
          message: MensagensTecnicas.CAMPO_INVALIDO.texto,
        },
      ]);
    }
  }
}
