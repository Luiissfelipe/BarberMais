-- CreateEnum
CREATE TYPE "DiaSemana" AS ENUM ('SEGUNDA', 'TERCA', 'QUARTA', 'QUINTA', 'SEXTA', 'SABADO', 'DOMINGO');

-- CreateTable
CREATE TABLE "Barbearia" (
    "id" UUID NOT NULL DEFAULT uuidv7(),
    "cep" VARCHAR(8) NOT NULL,
    "logradouro" VARCHAR(60) NOT NULL,
    "numero" VARCHAR(10) NOT NULL,
    "complemento" VARCHAR(40),
    "bairro" VARCHAR(40) NOT NULL,
    "cidade" VARCHAR(40) NOT NULL,
    "uf" VARCHAR(2) NOT NULL,

    CONSTRAINT "Barbearia_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "HorarioFuncionamento" (
    "id" UUID NOT NULL DEFAULT uuidv7(),
    "barbeariaId" UUID NOT NULL,
    "diaSemana" "DiaSemana" NOT NULL,
    "aberto" BOOLEAN NOT NULL,
    "abertura" VARCHAR(5),
    "fechamento" VARCHAR(5),

    CONSTRAINT "HorarioFuncionamento_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "HorarioFuncionamento_barbeariaId_diaSemana_key" ON "HorarioFuncionamento"("barbeariaId", "diaSemana");

-- AddForeignKey
ALTER TABLE "HorarioFuncionamento" ADD CONSTRAINT "HorarioFuncionamento_barbeariaId_fkey" FOREIGN KEY ("barbeariaId") REFERENCES "Barbearia"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- CreateIndex
CREATE UNIQUE INDEX "Barbearia_registro_unico_key" ON "Barbearia" ((true));

-- Seed
WITH "nova" AS (
    INSERT INTO "Barbearia" ("cep", "logradouro", "numero", "bairro", "cidade", "uf")
    VALUES ('76380000', 'Rua Exemplo', '100', 'Centro', 'Goianésia', 'GO')
    RETURNING "id"
)
INSERT INTO "HorarioFuncionamento" ("barbeariaId", "diaSemana", "aberto", "abertura", "fechamento")
SELECT "nova"."id", "dia"."nome"::"DiaSemana", "dia"."aberto",
       CASE WHEN "dia"."aberto" THEN '08:00' END,
       CASE WHEN "dia"."aberto" THEN '20:00' END
FROM "nova"
CROSS JOIN (VALUES
    ('SEGUNDA', true),
    ('TERCA', true),
    ('QUARTA', true),
    ('QUINTA', true),
    ('SEXTA', true),
    ('SABADO', true),
    ('DOMINGO', false)
) AS "dia"("nome", "aberto");
