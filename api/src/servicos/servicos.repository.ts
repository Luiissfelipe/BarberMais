import { Inject, Injectable } from '@nestjs/common';
import { TransactionHost } from '@nestjs-cls/transactional';
import { ErroDeNegocio } from '../common/erros/erro-de-negocio.js';
import { Mensagens } from '../common/mensagens/mensagens.js';
import { condicaoNomeOuCodigo } from '../database/condicao-pesquisa.js';
import type { TransacaoHost } from '../database/transacao-host.js';
import { Prisma } from '../generated/prisma/client.js';
import type { Servico } from '../generated/prisma/client.js';
import { StatusCadastro } from '../generated/prisma/enums.js';

const COM_PLANOS_ATIVOS = {
  _count: {
    select: {
      planos: { where: { planoAssinatura: { status: StatusCadastro.ATIVO } } },
    },
  },
} satisfies Prisma.ServicoInclude;

export type ServicoDoPainel = Prisma.ServicoGetPayload<{
  include: typeof COM_PLANOS_ATIVOS;
}>;

export interface DadosDoServico {
  nome: string;
  duracaoMin: number;
  preco: number;
}

@Injectable()
export class ServicosRepository {
  constructor(
    @Inject(TransactionHost) private readonly txHost: TransacaoHost,
  ) {}

  criar(dados: DadosDoServico): Promise<ServicoDoPainel> {
    return this.traduzirNomeRepetido(
      this.txHost.tx.servico.create({
        data: dados,
        include: COM_PLANOS_ATIVOS,
      }),
    );
  }

  atualizar(id: string, dados: DadosDoServico): Promise<ServicoDoPainel> {
    return this.traduzirNomeRepetido(
      this.txHost.tx.servico.update({
        where: { id },
        data: dados,
        include: COM_PLANOS_ATIVOS,
      }),
    );
  }

  alterarStatus(id: string, status: StatusCadastro): Promise<ServicoDoPainel> {
    return this.txHost.tx.servico.update({
      where: { id },
      data: { status },
      include: COM_PLANOS_ATIVOS,
    });
  }

  async existeNome(nome: string, exceto?: string): Promise<boolean> {
    const encontrados = await this.txHost.tx.$queryRaw<unknown[]>`
      SELECT 1
      FROM "Servico"
      WHERE lower("unaccent_imutavel"("nome"))
          = lower("unaccent_imutavel"(${nome}::text))
        AND (${exceto ?? null}::uuid IS NULL OR "id" <> ${exceto ?? null}::uuid)
      LIMIT 1
    `;
    return encontrados.length > 0;
  }

  buscarPorId(id: string): Promise<ServicoDoPainel | null> {
    return this.txHost.tx.servico.findUnique({
      where: { id },
      include: COM_PLANOS_ATIVOS,
    });
  }

  listarAtivos(): Promise<Servico[]> {
    return this.txHost.tx.servico.findMany({
      where: { status: StatusCadastro.ATIVO },
      orderBy: { codigo: 'asc' },
    });
  }

  async pesquisar(busca: string | undefined): Promise<ServicoDoPainel[]> {
    if (!busca) {
      return this.txHost.tx.servico.findMany({
        include: COM_PLANOS_ATIVOS,
        orderBy: { codigo: 'asc' },
      });
    }
    const ids = await this.txHost.tx.$queryRaw<{ id: string }[]>`
      SELECT "id"
      FROM "Servico"
      WHERE ${condicaoNomeOuCodigo(busca)}
    `;
    return this.txHost.tx.servico.findMany({
      where: { id: { in: ids.map(({ id }) => id) } },
      include: COM_PLANOS_ATIVOS,
      orderBy: { codigo: 'asc' },
    });
  }

  private async traduzirNomeRepetido(
    operacao: Promise<ServicoDoPainel>,
  ): Promise<ServicoDoPainel> {
    try {
      return await operacao;
    } catch (erro) {
      if (
        erro instanceof Prisma.PrismaClientKnownRequestError &&
        erro.code === 'P2002'
      ) {
        throw new ErroDeNegocio(Mensagens.MSGE_22);
      }
      throw erro;
    }
  }
}
