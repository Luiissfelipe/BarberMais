-- CreateTable
CREATE TABLE "PlanoAssinatura" (
    "id" UUID NOT NULL DEFAULT uuidv7(),
    "codigo" INTEGER GENERATED ALWAYS AS IDENTITY,
    "nome" VARCHAR(60) NOT NULL,
    "periodicidade" VARCHAR(10) NOT NULL DEFAULT 'Mensal',
    "preco" DECIMAL(8,2) NOT NULL,
    "status" "StatusCadastro" NOT NULL DEFAULT 'ATIVO',

    CONSTRAINT "PlanoAssinatura_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ServicoPlanoAssinatura" (
    "planoAssinaturaId" UUID NOT NULL,
    "servicoId" UUID NOT NULL,

    CONSTRAINT "ServicoPlanoAssinatura_pkey" PRIMARY KEY ("planoAssinaturaId","servicoId")
);

-- CreateIndex
CREATE UNIQUE INDEX "PlanoAssinatura_codigo_key" ON "PlanoAssinatura"("codigo");

-- CreateIndex
CREATE UNIQUE INDEX "PlanoAssinatura_nome_normalizado_key" ON "PlanoAssinatura" (lower("unaccent_imutavel"("nome")));

-- CreateIndex
CREATE INDEX "ServicoPlanoAssinatura_servicoId_idx" ON "ServicoPlanoAssinatura"("servicoId");

-- AddForeignKey
ALTER TABLE "ServicoPlanoAssinatura" ADD CONSTRAINT "ServicoPlanoAssinatura_planoAssinaturaId_fkey" FOREIGN KEY ("planoAssinaturaId") REFERENCES "PlanoAssinatura"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ServicoPlanoAssinatura" ADD CONSTRAINT "ServicoPlanoAssinatura_servicoId_fkey" FOREIGN KEY ("servicoId") REFERENCES "Servico"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
