-- DropIndex
DROP INDEX "Usuario_email_key";

-- CreateIndex
CREATE UNIQUE INDEX "Usuario_email_minusculo_key" ON "Usuario" (lower("email"));
