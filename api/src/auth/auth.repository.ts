import { Inject, Injectable } from '@nestjs/common';
import { TransactionHost } from '@nestjs-cls/transactional';
import { normalizarEmail } from '../common/normalizar-email.js';
import type { TransacaoHost } from '../database/transacao-host.js';
import type { Prisma } from '../generated/prisma/client.js';

const COM_PROFISSIONAL = {
  profissional: { select: { id: true, status: true } },
} satisfies Prisma.UsuarioInclude;

export type UsuarioComProfissional = Prisma.UsuarioGetPayload<{
  include: typeof COM_PROFISSIONAL;
}>;

export const MAX_TENTATIVAS_INVALIDAS = 5;
export const MINUTOS_DE_BLOQUEIO = 15;

export interface TentativaReservada {
  tentativasInvalidas: number;
  bloqueou: boolean;
}

@Injectable()
export class AuthRepository {
  constructor(
    @Inject(TransactionHost) private readonly txHost: TransacaoHost,
  ) {}

  buscarUsuarioPorEmail(email: string): Promise<UsuarioComProfissional | null> {
    return this.txHost.tx.usuario.findFirst({
      where: { email: normalizarEmail(email) },
      include: COM_PROFISSIONAL,
    });
  }

  buscarUsuarioPorId(id: string): Promise<UsuarioComProfissional | null> {
    return this.txHost.tx.usuario.findUnique({
      where: { id },
      include: COM_PROFISSIONAL,
    });
  }

  async reservarTentativa(id: string): Promise<TentativaReservada | null> {
    const linhas = await this.txHost.tx.$queryRaw<TentativaReservada[]>`
      UPDATE "Usuario" SET
        "tentativasInvalidas" = CASE
          WHEN "bloqueadoAte" IS NULL THEN "tentativasInvalidas" + 1
          ELSE 1
        END,
        "bloqueadoAte" = CASE
          WHEN (
            CASE
              WHEN "bloqueadoAte" IS NULL THEN "tentativasInvalidas" + 1
              ELSE 1
            END
          ) >= ${MAX_TENTATIVAS_INVALIDAS}::int
          THEN now() + make_interval(mins => ${MINUTOS_DE_BLOQUEIO}::int)
          ELSE NULL
        END
      WHERE "id" = ${id}::uuid
        AND ("bloqueadoAte" IS NULL OR "bloqueadoAte" <= now())
      RETURNING "tentativasInvalidas", ("bloqueadoAte" IS NOT NULL) AS "bloqueou"
    `;
    return linhas[0] ?? null;
  }

  async devolverTentativa(id: string): Promise<void> {
    await this.txHost.tx.$executeRaw`
      UPDATE "Usuario" SET
        "tentativasInvalidas" = GREATEST("tentativasInvalidas" - 1, 0),
        "bloqueadoAte" = CASE
          WHEN GREATEST("tentativasInvalidas" - 1, 0) < ${MAX_TENTATIVAS_INVALIDAS}::int
          THEN NULL
          ELSE "bloqueadoAte"
        END
      WHERE "id" = ${id}::uuid AND "tentativasInvalidas" > 0
    `;
  }

  async zerarTentativas(id: string): Promise<void> {
    await this.txHost.tx.usuario.updateMany({
      where: { id, tentativasInvalidas: { gt: 0 } },
      data: { tentativasInvalidas: 0, bloqueadoAte: null },
    });
  }

  async concluirTrocaDeSenha(id: string): Promise<void> {
    await this.txHost.tx.usuario.updateMany({
      where: { id },
      data: { trocaSenhaPendente: false },
    });
  }

  async buscarMinutosDeBloqueioRestantes(id: string): Promise<number> {
    const linhas = await this.txHost.tx.$queryRaw<{ minutos: number }[]>`
      SELECT GREATEST(
        ceil(extract(epoch FROM ("bloqueadoAte" - now())) / 60),
        1
      )::int AS "minutos"
      FROM "Usuario"
      WHERE "id" = ${id}::uuid AND "bloqueadoAte" > now()
    `;
    return linhas[0]?.minutos ?? 1;
  }
}
