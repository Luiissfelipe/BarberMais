-- CreateTable
CREATE TABLE "Profissional" (
    "id" UUID NOT NULL DEFAULT uuidv7(),
    "codigo" INTEGER GENERATED ALWAYS AS IDENTITY,
    "nome" VARCHAR(60) NOT NULL,
    "especialidade" VARCHAR(40) NOT NULL,
    "percentualComissao" DECIMAL(5,2) NOT NULL,
    "status" "StatusCadastro" NOT NULL DEFAULT 'ATIVO',
    "usuarioId" UUID NOT NULL,

    CONSTRAINT "Profissional_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "HorarioAtendimento" (
    "id" UUID NOT NULL DEFAULT uuidv7(),
    "profissionalId" UUID NOT NULL,
    "diaSemana" "DiaSemana" NOT NULL,
    "inicio" VARCHAR(5) NOT NULL,
    "fim" VARCHAR(5) NOT NULL,
    "pausaInicio" VARCHAR(5),
    "pausaFim" VARCHAR(5),

    CONSTRAINT "HorarioAtendimento_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Profissional_codigo_key" ON "Profissional"("codigo");

-- CreateIndex
CREATE UNIQUE INDEX "Profissional_usuarioId_key" ON "Profissional"("usuarioId");

-- CreateIndex
CREATE UNIQUE INDEX "HorarioAtendimento_profissionalId_diaSemana_key" ON "HorarioAtendimento"("profissionalId", "diaSemana");

-- AddForeignKey
ALTER TABLE "Profissional" ADD CONSTRAINT "Profissional_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "Usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HorarioAtendimento" ADD CONSTRAINT "HorarioAtendimento_profissionalId_fkey" FOREIGN KEY ("profissionalId") REFERENCES "Profissional"("id") ON DELETE CASCADE ON UPDATE CASCADE;
