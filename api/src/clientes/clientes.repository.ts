import { Inject, Injectable } from '@nestjs/common';
import { TransactionHost } from '@nestjs-cls/transactional';
import { ErroDeNegocio } from '../common/erros/erro-de-negocio.js';
import { Mensagens } from '../common/mensagens/mensagens.js';
import { MensagensTecnicas } from '../common/mensagens/mensagens-tecnicas.js';
import { condicaoNomeOuCodigo } from '../database/condicao-pesquisa.js';
import type { TransacaoHost } from '../database/transacao-host.js';
import { Prisma } from '../generated/prisma/client.js';
import type { Cliente } from '../generated/prisma/client.js';
import type { StatusCliente } from '../generated/prisma/enums.js';

export interface DadosDoCliente {
  nome: string;
  telefone: string;
}

export interface DadosDaAnonimizacao extends DadosDoCliente {
  dataSolicitacao: string;
}

const SO_TELEFONE = /^[\d\s()-]+$/;
const MINIMO_DIGITOS_TELEFONE = 3;

@Injectable()
export class ClientesRepository {
  constructor(
    @Inject(TransactionHost) private readonly txHost: TransacaoHost,
  ) {}

  criar(dados: DadosDoCliente): Promise<Cliente> {
    return this.traduzirFalhas(this.txHost.tx.cliente.create({ data: dados }));
  }

  atualizar(id: string, dados: DadosDoCliente): Promise<Cliente> {
    return this.traduzirFalhas(
      this.txHost.tx.cliente.update({
        where: { id, anonimizado: false },
        data: dados,
      }),
    );
  }

  async alterarStatus(
    id: string,
    de: StatusCliente,
    para: StatusCliente,
  ): Promise<boolean> {
    const { count } = await this.txHost.tx.cliente.updateMany({
      where: { id, anonimizado: false, status: de },
      data: { status: para },
    });
    return count === 1;
  }

  async anonimizar(id: string, dados: DadosDaAnonimizacao): Promise<boolean> {
    const { count } = await this.txHost.tx.cliente.updateMany({
      where: { id, anonimizado: false },
      data: {
        nome: dados.nome,
        telefone: dados.telefone,
        anonimizado: true,
        dataSolicitacaoExclusao: new Date(`${dados.dataSolicitacao}T00:00:00Z`),
      },
    });
    return count === 1;
  }

  async existeTelefone(telefone: string, exceto?: string): Promise<boolean> {
    const encontrado = await this.txHost.tx.cliente.findFirst({
      where: { telefone, ...(exceto ? { id: { not: exceto } } : {}) },
      select: { id: true },
    });
    return encontrado !== null;
  }

  buscarPorId(id: string): Promise<Cliente | null> {
    return this.txHost.tx.cliente.findFirst({
      where: { id, anonimizado: false },
    });
  }

  async pesquisar(busca: string | undefined): Promise<Cliente[]> {
    if (!busca) {
      return this.txHost.tx.cliente.findMany({
        where: { anonimizado: false },
        orderBy: { codigo: 'asc' },
      });
    }
    const digitos = busca.replace(/\D/g, '');
    const porTelefone =
      SO_TELEFONE.test(busca) && digitos.length >= MINIMO_DIGITOS_TELEFONE
        ? Prisma.sql`OR position(${digitos}::text IN regexp_replace("telefone", '[^0-9]', '', 'g')) > 0`
        : Prisma.empty;
    const ids = await this.txHost.tx.$queryRaw<{ id: string }[]>`
      SELECT "id"
      FROM "Cliente"
      WHERE "anonimizado" = false
        AND (${condicaoNomeOuCodigo(busca)} ${porTelefone})
    `;
    return this.txHost.tx.cliente.findMany({
      where: { id: { in: ids.map(({ id }) => id) }, anonimizado: false },
      orderBy: { codigo: 'asc' },
    });
  }

  private async traduzirFalhas(operacao: Promise<Cliente>): Promise<Cliente> {
    try {
      return await operacao;
    } catch (erro) {
      if (erro instanceof Prisma.PrismaClientKnownRequestError) {
        if (erro.code === 'P2002') {
          throw new ErroDeNegocio(Mensagens.MSGE_15);
        }
        if (erro.code === 'P2025') {
          throw new ErroDeNegocio(MensagensTecnicas.NAO_ENCONTRADO);
        }
      }
      throw erro;
    }
  }
}
