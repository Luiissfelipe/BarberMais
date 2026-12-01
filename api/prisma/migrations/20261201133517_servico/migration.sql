-- CreateExtension
CREATE EXTENSION IF NOT EXISTS "unaccent" WITH SCHEMA public;

-- CreateFunction
CREATE FUNCTION "unaccent_imutavel"(text) RETURNS text
LANGUAGE sql IMMUTABLE PARALLEL SAFE STRICT
RETURN public.unaccent('public.unaccent'::regdictionary, $1);

-- CreateEnum
CREATE TYPE "StatusCadastro" AS ENUM ('ATIVO', 'INATIVO');

-- CreateTable
CREATE TABLE "Servico" (
    "id" UUID NOT NULL DEFAULT uuidv7(),
    "codigo" INTEGER GENERATED ALWAYS AS IDENTITY,
    "nome" VARCHAR(60) NOT NULL,
    "duracaoMin" INTEGER NOT NULL,
    "preco" DECIMAL(8,2) NOT NULL,
    "status" "StatusCadastro" NOT NULL DEFAULT 'ATIVO',

    CONSTRAINT "Servico_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Servico_codigo_key" ON "Servico"("codigo");

-- CreateIndex
CREATE UNIQUE INDEX "Servico_nome_normalizado_key" ON "Servico" (lower("unaccent_imutavel"("nome")));
