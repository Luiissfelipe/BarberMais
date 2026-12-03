import { Inject, Injectable } from '@nestjs/common';
import { TransactionHost } from '@nestjs-cls/transactional';
import { ErroDeNegocio } from '../common/erros/erro-de-negocio.js';
import { Mensagens } from '../common/mensagens/mensagens.js';
import { condicaoNomeOuCodigo } from '../database/condicao-pesquisa.js';
import type { TransacaoHost } from '../database/transacao-host.js';
import { Prisma } from '../generated/prisma/client.js';
import type { StatusCadastro } from '../generated/prisma/enums.js';

const COMPLETO = {
  servicos: {
    select: {
      servico: {
        select: { id: true, codigo: true, nome: true, status: true },
      },
    },
    orderBy: { servico: { codigo: 'asc' } },
  },
} satisfies Prisma.PlanoAssinaturaInclude;

export type PlanoCompleto = Prisma.PlanoAssinaturaGetPayload<{
  include: typeof COMPLETO;
}>;

export interface DadosDoPlano {
  nome: string;
  preco: number;
  servicoIds: string[];
}

export interface SituacaoDoServico {
  id: string;
  status: StatusCadastro;
}

@Injectable()
export class PlanosAssinaturaRepository {
  constructor(
    @Inject(TransactionHost) private readonly txHost: TransacaoHost,
  ) {}

  criar({ nome, preco, servicoIds }: DadosDoPlano): Promise<PlanoCompleto> {
    return this.traduzirNomeRepetido(
      this.txHost.tx.planoAssinatura.create({
        data: {
          nome,
          preco,
          servicos: { create: servicoIds.map((servicoId) => ({ servicoId })) },
        },
        include: COMPLETO,
      }),
    );
  }

  atualizar(
    id: string,
    { nome, preco, servicoIds }: DadosDoPlano,
  ): Promise<PlanoCompleto> {
    return this.traduzirNomeRepetido(
      this.txHost.tx.planoAssinatura.update({
        where: { id },
        data: {
          nome,
          preco,
          servicos: {
            deleteMany: {},
            create: servicoIds.map((servicoId) => ({ servicoId })),
          },
        },
        include: COMPLETO,
      }),
    );
  }

  alterarStatus(id: string, status: StatusCadastro): Promise<PlanoCompleto> {
    return this.txHost.tx.planoAssinatura.update({
      where: { id },
      data: { status },
      include: COMPLETO,
    });
  }

  /** Trava a linha do plano até o fim da transação; falso se ele não existe. */
  async travar(id: string): Promise<boolean> {
    const linhas = await this.txHost.tx.$queryRaw<unknown[]>`
      SELECT 1 FROM "PlanoAssinatura" WHERE "id" = ${id}::uuid FOR NO KEY UPDATE
    `;
    return linhas.length > 0;
  }

  buscarServicos(ids: string[]): Promise<SituacaoDoServico[]> {
    return this.txHost.tx.servico.findMany({
      where: { id: { in: ids } },
      select: { id: true, status: true },
    });
  }

  async existeNome(nome: string, exceto?: string): Promise<boolean> {
    const encontrados = await this.txHost.tx.$queryRaw<unknown[]>`
      SELECT 1
      FROM "PlanoAssinatura"
      WHERE lower("unaccent_imutavel"("nome"))
          = lower("unaccent_imutavel"(${nome}::text))
        AND (${exceto ?? null}::uuid IS NULL OR "id" <> ${exceto ?? null}::uuid)
      LIMIT 1
    `;
    return encontrados.length > 0;
  }

  buscarPorId(id: string): Promise<PlanoCompleto | null> {
    return this.txHost.tx.planoAssinatura.findUnique({
      where: { id },
      include: COMPLETO,
    });
  }

  async pesquisar(busca: string | undefined): Promise<PlanoCompleto[]> {
    if (!busca) {
      return this.txHost.tx.planoAssinatura.findMany({
        include: COMPLETO,
        orderBy: { codigo: 'asc' },
      });
    }
    const ids = await this.txHost.tx.$queryRaw<{ id: string }[]>`
      SELECT "id"
      FROM "PlanoAssinatura"
      WHERE ${condicaoNomeOuCodigo(busca)}
    `;
    return this.txHost.tx.planoAssinatura.findMany({
      where: { id: { in: ids.map(({ id }) => id) } },
      include: COMPLETO,
      orderBy: { codigo: 'asc' },
    });
  }

  private async traduzirNomeRepetido(
    operacao: Promise<PlanoCompleto>,
  ): Promise<PlanoCompleto> {
    try {
      return await operacao;
    } catch (erro) {
      if (
        erro instanceof Prisma.PrismaClientKnownRequestError &&
        erro.code === 'P2002'
      ) {
        throw new ErroDeNegocio(Mensagens.MSGE_26);
      }
      throw erro;
    }
  }
}
