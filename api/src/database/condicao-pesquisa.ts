import { Prisma } from '../generated/prisma/client.js';

const CODIGO_MAXIMO = 2_147_483_647;

/**
 * Trecho de SQL que casa o nome, sem diferenciar caixa e acento, ou o código
 * da linha; serve às tabelas que têm as colunas "nome" e "codigo".
 */
export function condicaoNomeOuCodigo(busca: string): Prisma.Sql {
  const codigo = /^\d+$/.test(busca) ? Number(busca) : null;
  return Prisma.sql`(
    position(
      lower("unaccent_imutavel"(${busca}::text))
      IN lower("unaccent_imutavel"("nome"))
    ) > 0
    OR "codigo" = ${codigo !== null && codigo <= CODIGO_MAXIMO ? codigo : null}::int
  )`;
}
