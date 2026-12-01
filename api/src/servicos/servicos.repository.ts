import { Inject, Injectable } from '@nestjs/common';
import { TransactionHost } from '@nestjs-cls/transactional';
import { ErroDeNegocio } from '../common/erros/erro-de-negocio.js';
import { Mensagens } from '../common/mensagens/mensagens.js';
import type { TransacaoHost } from '../database/transacao-host.js';
import { Prisma } from '../generated/prisma/client.js';
import type { Servico } from '../generated/prisma/client.js';

export interface NovoServico {
  nome: string;
  duracaoMin: number;
  preco: number;
}

const CODIGO_MAXIMO = 2_147_483_647;

@Injectable()
export class ServicosRepository {
  constructor(
    @Inject(TransactionHost) private readonly txHost: TransacaoHost,
  ) {}

  async criar(dados: NovoServico): Promise<Servico> {
    try {
      return await this.txHost.tx.servico.create({ data: dados });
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

  async existeNome(nome: string): Promise<boolean> {
    const encontrados = await this.txHost.tx.$queryRaw<unknown[]>`
      SELECT 1
      FROM "Servico"
      WHERE lower("unaccent_imutavel"("nome"))
          = lower("unaccent_imutavel"(${nome}::text))
      LIMIT 1
    `;
    return encontrados.length > 0;
  }

  buscarPorId(id: string): Promise<Servico | null> {
    return this.txHost.tx.servico.findUnique({ where: { id } });
  }

  async pesquisar(busca: string | undefined): Promise<Servico[]> {
    if (!busca) {
      return this.txHost.tx.servico.findMany({ orderBy: { codigo: 'asc' } });
    }
    const codigo = /^\d+$/.test(busca) ? Number(busca) : null;
    const ids = await this.txHost.tx.$queryRaw<{ id: string }[]>`
      SELECT "id"
      FROM "Servico"
      WHERE position(
              lower("unaccent_imutavel"(${busca}::text))
              IN lower("unaccent_imutavel"("nome"))
            ) > 0
         OR "codigo" = ${codigo !== null && codigo <= CODIGO_MAXIMO ? codigo : null}::int
    `;
    return this.txHost.tx.servico.findMany({
      where: { id: { in: ids.map(({ id }) => id) } },
      orderBy: { codigo: 'asc' },
    });
  }
}
