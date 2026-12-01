import { Inject, Injectable } from '@nestjs/common';
import { TransactionHost } from '@nestjs-cls/transactional';
import { ErroDeNegocio } from '../common/erros/erro-de-negocio.js';
import { Mensagens } from '../common/mensagens/mensagens.js';
import { condicaoNomeOuCodigo } from '../database/condicao-pesquisa.js';
import type { TransacaoHost } from '../database/transacao-host.js';
import { Prisma } from '../generated/prisma/client.js';
import type { Servico } from '../generated/prisma/client.js';
import { StatusCadastro } from '../generated/prisma/enums.js';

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

  criar(dados: DadosDoServico): Promise<Servico> {
    return this.traduzirNomeRepetido(
      this.txHost.tx.servico.create({ data: dados }),
    );
  }

  atualizar(id: string, dados: DadosDoServico): Promise<Servico> {
    return this.traduzirNomeRepetido(
      this.txHost.tx.servico.update({ where: { id }, data: dados }),
    );
  }

  alterarStatus(id: string, status: StatusCadastro): Promise<Servico> {
    return this.txHost.tx.servico.update({ where: { id }, data: { status } });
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

  buscarPorId(id: string): Promise<Servico | null> {
    return this.txHost.tx.servico.findUnique({ where: { id } });
  }

  listarAtivos(): Promise<Servico[]> {
    return this.txHost.tx.servico.findMany({
      where: { status: StatusCadastro.ATIVO },
      orderBy: { codigo: 'asc' },
    });
  }

  async pesquisar(busca: string | undefined): Promise<Servico[]> {
    if (!busca) {
      return this.txHost.tx.servico.findMany({ orderBy: { codigo: 'asc' } });
    }
    const ids = await this.txHost.tx.$queryRaw<{ id: string }[]>`
      SELECT "id"
      FROM "Servico"
      WHERE ${condicaoNomeOuCodigo(busca)}
    `;
    return this.txHost.tx.servico.findMany({
      where: { id: { in: ids.map(({ id }) => id) } },
      orderBy: { codigo: 'asc' },
    });
  }

  private async traduzirNomeRepetido(
    operacao: Promise<Servico>,
  ): Promise<Servico> {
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
