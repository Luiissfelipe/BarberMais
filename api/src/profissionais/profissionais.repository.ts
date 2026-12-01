import { Inject, Injectable } from '@nestjs/common';
import { TransactionHost } from '@nestjs-cls/transactional';
import { ErroDeNegocio } from '../common/erros/erro-de-negocio.js';
import { Mensagens } from '../common/mensagens/mensagens.js';
import { normalizarEmail } from '../common/normalizar-email.js';
import type { TransacaoHost } from '../database/transacao-host.js';
import { Prisma } from '../generated/prisma/client.js';
import { StatusCadastro } from '../generated/prisma/enums.js';
import type { DiaSemana } from '../generated/prisma/enums.js';

const COMPLETO = {
  usuario: { select: { email: true, administrador: true } },
  horarios: { orderBy: { diaSemana: 'asc' } },
} satisfies Prisma.ProfissionalInclude;

export type ProfissionalCompleto = Prisma.ProfissionalGetPayload<{
  include: typeof COMPLETO;
}>;

export interface NovoHorarioAtendimento {
  diaSemana: DiaSemana;
  inicio: string;
  fim: string;
  pausaInicio: string | null;
  pausaFim: string | null;
}

export interface DadosDoProfissional {
  nome: string;
  especialidade: string;
  percentualComissao: number;
  horarios: NovoHorarioAtendimento[];
}

export interface NovosDadosDoProfissional {
  nome: string;
  especialidade: string;
  percentualComissao: number;
}

export interface ProfissionalPublico {
  id: string;
  nome: string;
  especialidade: string;
}

export interface ContaNova {
  id: string;
  email: string;
}

const CODIGO_MAXIMO = 2_147_483_647;

@Injectable()
export class ProfissionaisRepository {
  constructor(
    @Inject(TransactionHost) private readonly txHost: TransacaoHost,
  ) {}

  criarComConta(
    dados: DadosDoProfissional,
    conta: ContaNova,
  ): Promise<ProfissionalCompleto> {
    return this.traduzirDuplicidade(
      this.txHost.tx.profissional.create({
        data: {
          ...this.dadosBasicos(dados),
          usuario: {
            create: {
              id: conta.id,
              email: normalizarEmail(conta.email),
              nome: dados.nome,
              trocaSenhaPendente: true,
            },
          },
        },
        include: COMPLETO,
      }),
    );
  }

  criarParaUsuario(
    dados: DadosDoProfissional,
    usuarioId: string,
  ): Promise<ProfissionalCompleto> {
    return this.traduzirDuplicidade(
      this.txHost.tx.profissional.create({
        data: {
          ...this.dadosBasicos(dados),
          usuarioId,
        },
        include: COMPLETO,
      }),
    );
  }

  atualizarDados(
    id: string,
    dados: NovosDadosDoProfissional,
    usuario: { email?: string; nome?: string },
  ): Promise<ProfissionalCompleto> {
    return this.traduzirDuplicidade(
      this.txHost.withTransaction(async () => {
        await this.txHost.tx.$queryRaw`
          SELECT 1 FROM "Usuario"
          WHERE "id" = (SELECT "usuarioId" FROM "Profissional" WHERE "id" = ${id}::uuid)
          FOR NO KEY UPDATE
        `;
        return this.txHost.tx.profissional.update({
          where: { id },
          data: { ...dados, usuario: { update: usuario } },
          include: COMPLETO,
        });
      }),
    );
  }

  alterarStatus(
    id: string,
    status: StatusCadastro,
  ): Promise<ProfissionalCompleto> {
    return this.txHost.tx.profissional.update({
      where: { id },
      data: { status },
      include: COMPLETO,
    });
  }

  listarAtivos(): Promise<ProfissionalPublico[]> {
    return this.txHost.tx.profissional.findMany({
      where: { status: StatusCadastro.ATIVO },
      select: { id: true, nome: true, especialidade: true },
      orderBy: { codigo: 'asc' },
    });
  }

  async existeEmail(email: string, exceto?: string): Promise<boolean> {
    const usuario = await this.txHost.tx.usuario.findFirst({
      where: {
        email: normalizarEmail(email),
        ...(exceto ? { id: { not: exceto } } : {}),
      },
      select: { id: true },
    });
    return usuario !== null;
  }

  async travarEmailDoUsuario(id: string): Promise<string | null> {
    const linhas = await this.txHost.tx.$queryRaw<{ email: string }[]>`
      SELECT "email" FROM "Usuario" WHERE "id" = ${id}::uuid FOR NO KEY UPDATE
    `;
    return linhas[0]?.email ?? null;
  }

  async exigirTrocaDeSenha(usuarioId: string): Promise<void> {
    await this.txHost.tx.usuario.update({
      where: { id: usuarioId },
      data: { trocaSenhaPendente: true },
      select: { id: true },
    });
  }

  async buscarEmailDoUsuario(id: string): Promise<string | null> {
    const usuario = await this.txHost.tx.usuario.findUnique({
      where: { id },
      select: { email: true },
    });
    return usuario?.email ?? null;
  }

  async existeUsuario(id: string): Promise<boolean> {
    const usuario = await this.txHost.tx.usuario.findUnique({
      where: { id },
      select: { id: true },
    });
    return usuario !== null;
  }

  buscarPorId(id: string): Promise<ProfissionalCompleto | null> {
    return this.txHost.tx.profissional.findUnique({
      where: { id },
      include: COMPLETO,
    });
  }

  substituirHorarios(
    id: string,
    horarios: NovoHorarioAtendimento[],
  ): Promise<ProfissionalCompleto | null> {
    return this.txHost.withTransaction(async () => {
      const travado = await this.txHost.tx.$queryRaw<{ id: string }[]>`
        SELECT "id" FROM "Profissional" WHERE "id" = ${id}::uuid FOR NO KEY UPDATE
      `;
      if (travado.length === 0) {
        return null;
      }
      await this.txHost.tx.horarioAtendimento.deleteMany({
        where: { profissionalId: id },
      });
      await this.txHost.tx.horarioAtendimento.createMany({
        data: horarios.map((horario) => ({ ...horario, profissionalId: id })),
      });
      return this.txHost.tx.profissional.findUniqueOrThrow({
        where: { id },
        include: COMPLETO,
      });
    });
  }

  async pesquisar(busca: string | undefined): Promise<ProfissionalCompleto[]> {
    if (!busca) {
      return this.txHost.tx.profissional.findMany({
        include: COMPLETO,
        orderBy: { codigo: 'asc' },
      });
    }
    const codigo = /^\d+$/.test(busca) ? Number(busca) : null;
    const ids = await this.txHost.tx.$queryRaw<{ id: string }[]>`
      SELECT "id"
      FROM "Profissional"
      WHERE position(
              lower("unaccent_imutavel"(${busca}::text))
              IN lower("unaccent_imutavel"("nome"))
            ) > 0
         OR "codigo" = ${codigo !== null && codigo <= CODIGO_MAXIMO ? codigo : null}::int
    `;
    return this.txHost.tx.profissional.findMany({
      where: { id: { in: ids.map(({ id }) => id) } },
      include: COMPLETO,
      orderBy: { codigo: 'asc' },
    });
  }

  private dadosBasicos(dados: DadosDoProfissional) {
    return {
      nome: dados.nome,
      especialidade: dados.especialidade,
      percentualComissao: dados.percentualComissao,
      horarios: { create: dados.horarios },
    };
  }

  private async traduzirDuplicidade(
    operacao: Promise<ProfissionalCompleto>,
  ): Promise<ProfissionalCompleto> {
    try {
      return await operacao;
    } catch (erro) {
      if (
        erro instanceof Prisma.PrismaClientKnownRequestError &&
        erro.code === 'P2002'
      ) {
        throw new ErroDeNegocio(Mensagens.MSGE_05);
      }
      throw erro;
    }
  }
}
