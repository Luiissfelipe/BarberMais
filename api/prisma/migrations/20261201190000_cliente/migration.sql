-- CreateEnum
CREATE TYPE "StatusCliente" AS ENUM ('ATIVO', 'BLOQUEADO');

-- CreateTable
CREATE TABLE "Cliente" (
    "id" UUID NOT NULL DEFAULT uuidv7(),
    "codigo" INTEGER GENERATED ALWAYS AS IDENTITY,
    "nome" VARCHAR(60) NOT NULL,
    "telefone" VARCHAR(15) NOT NULL,
    "status" "StatusCliente" NOT NULL DEFAULT 'ATIVO',
    "anonimizado" BOOLEAN NOT NULL DEFAULT false,
    "dataSolicitacaoExclusao" DATE,
    "dataAceitePolitica" DATE,

    CONSTRAINT "Cliente_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Cliente_codigo_key" ON "Cliente"("codigo");

-- CreateIndex
CREATE UNIQUE INDEX "Cliente_telefone_key" ON "Cliente"("telefone");
