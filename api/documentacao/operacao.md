# Operação

Detalhes do Docker e do banco, cuidados na implantação, recuperação do Administrador, logs, backup e restauração. Volta para o [README](../README.md).

- [Detalhes do Docker](#detalhes-do-docker)
- [Banco de dados (Prisma 7)](#banco-de-dados-prisma-7)
- [Configuração do Supabase na implantação](#configuração-do-supabase-na-implantação)
- [Recuperar o acesso do Administrador](#recuperar-o-acesso-do-administrador)
- [Retenção dos logs](#retenção-dos-logs)
- [Backup e restauração](#backup-e-restauração)
- [Depois de restaurar um backup](#depois-de-restaurar-um-backup)

## Detalhes do Docker

- O Compose desta pasta (`api/docker-compose.yml`) se chama `barbermais` e tem três serviços: `postgres` (imagem `postgres:18`), `migrate` e `api`. Os dois últimos usam a mesma imagem (`barbermais-api`), construída uma só vez pelo `Dockerfile` e executada como o usuário `node`. A `api` tem healthcheck: uma conexão TCP à porta da API, de dentro do contêiner, que conta como saudável se for aceita. É TCP de propósito: uma requisição HTTP a `/` geraria uma linha `warn` (`404`) a cada 10 s no log. O check prova que o processo escuta, não que o banco responde (sem banco a API nem chega a escutar, porque a subida falha).
- O `migrate` roda `prisma migrate deploy` e termina. A `api` só inicia depois que o banco fica saudável (`pg_isready` por TCP, porque durante a inicialização o servidor temporário do PostgreSQL só escuta no socket local) **e** o `migrate` termina com sucesso. Se uma migration falhar, a API não sobe: veja `docker compose logs migrate`.
- Em um reinício com os dados já existentes, o `migrate` não reaplica nada ("No pending migrations to apply").
- A imagem traz o `openssl` e o motor de migrations do Prisma, baixado no build (o npm bloqueia o `postinstall` do `@prisma/engines`, então o `Dockerfile` roda esse script de propósito). Sem isso o `migrate` teria que baixar o motor a cada subida. O `prisma` (a CLI) está em `dependencies` de propósito: a imagem de produção roda `prisma migrate deploy` e o `npm prune --omit=dev` removeria a CLI se ela ficasse só em `devDependencies`.
- O banco fica em `127.0.0.1:5432`, acessível só da própria máquina. A API fica na porta `PORT`.
- Os dados ficam no volume `postgres_data`, montado em `/var/lib/postgresql`: a partir do PostgreSQL 18 a imagem guarda os dados em `/var/lib/postgresql/18/docker`, e montar em `/var/lib/postgresql/data` não persistiria.
- `docker compose down` mantém os dados; `docker compose down -v` apaga o volume.
- Sem `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB` ou `PORT` no `.env`, o Compose se recusa a subir e diz qual falta.
- Conferir o banco: `docker compose exec postgres psql -U <POSTGRES_USER> -d <POSTGRES_DB> -c "SELECT version(), uuidv7();"`.
- O `docker-compose.yml` da raiz do repositório inclui este arquivo (`include`) e acrescenta o serviço `web`, o painel, construído pelo `web/Dockerfile`. O nome do projeto é o mesmo (`barbermais`), então os dois arquivos usam os mesmos contêineres e o mesmo volume. Os caminhos e o `.env` deste arquivo continuam lidos a partir de `api/`. As variáveis `NEXT_PUBLIC_*` do painel vêm do `.env` da raiz e entram no build da imagem, e o `web` só sobe depois que a `api` fica saudável. Sem essas variáveis, o Compose da raiz se recusa a rodar qualquer comando (até `ps`, `logs` e `down`) e diz qual falta. Com o `.env` da raiz preenchido, os comandos `docker compose` desta página também funcionam na raiz. O `include` precisa do Docker Compose 2.20 ou mais novo.
- Depois de subir pela raiz, rodar o Compose dentro de `api/` avisa que o `web` é um contêiner órfão. É só um aviso: não use `--remove-orphans`, que remove o painel.

## Banco de dados (Prisma 7)

- O modelo fica em `prisma/schema.prisma`, com os nomes iguais aos do diagrama de classes, em camelCase, também no banco (tabela `"Usuario"`, coluna `"trocaSenhaPendente"`). Em SQL escrito à mão, os identificadores levam aspas duplas.
- A URL do banco fica em `prisma.config.ts`, que lê o `.env`; o schema não tem URL.
- O client é gerado em `src/generated/prisma`, que não vai para o git. O `migrate dev` do Prisma 7 não gera o client: depois de mudar o schema, rode `npx prisma generate`. O Dockerfile já gera o client no build.
- O Prisma 7 exige driver adapter; a API usa `@prisma/adapter-pg`, criado em `src/database/prisma.service.ts`. Só os repositories injetam o `PrismaService`.
- No Docker as migrations são aplicadas pelo serviço `migrate`. Para rodar a API e o Prisma fora do Docker, suba só o banco e aplique pela sua máquina:

```bash
docker compose up -d postgres
npx prisma migrate deploy
```

## Configuração do Supabase na implantação

O `POST /auth/login` e o `MSGE-49` só valem para quem passa pela API. No painel do Supabase, manter o cadastro público (signup) e o login anônimo desligados (estado em 01/12/2026, conferido em `/auth/v1/settings`) e não configurar SMTP próprio sem reavaliar o risco (a redefinição é só pelo Administrador, RF-01.E3; `/recover` e `/otp` não podem ser desligados no painel); senão quem tem a chave publicável pode tentar senhas direto no Supabase sem o bloqueio de 5 tentativas e, errando o e-mail do cadastro, o dono do endereço errado poderia pedir um link de acesso.

O tempo de vida do token de acesso ("JWT expiry") do projeto é de 900 segundos (o padrão do Supabase é 3600): é o máximo que um token continua aceito pela API depois de a sessão ser encerrada. Um projeto novo precisa do mesmo ajuste.

## Recuperar o acesso do Administrador

O sistema não envia e-mail e a API não redefine a senha do Administrador (`MSGE-51`): quem a esqueceu procura a equipe de desenvolvimento, que **primeiro confirma, fora do sistema, que o pedido é do proprietário** (RF-13) e só então define uma senha nova pela API administrativa do Supabase.

- **Conta bloqueada por tentativas inválidas** (`MSGE-40`): se a senha é conhecida, não há o que fazer além de esperar os 15 minutos. Trocar a senha também não libera o bloqueio.
- **Senha esquecida, ou acima de 64 caracteres** (ver o aviso em [Instalar o Administrador](../README.md#instalar-o-administrador)): siga os passos abaixo.

Precisa de uma máquina com o projeto, as dependências instaladas (`npm install`) e um `.env` com o `SUPABASE_URL` e a `SUPABASE_SECRET_KEY` do ambiente a recuperar.

1. Pegue o `id` do Administrador (o mesmo da conta no Supabase). Abra o banco com `docker compose exec postgres psql -U <POSTGRES_USER> -d <POSTGRES_DB>` e rode `SELECT "id" FROM "Usuario" WHERE "administrador";`.
2. Na pasta `api/`, crie o arquivo temporário `recuperar-administrador.mjs`:

```js
import { createInterface } from 'node:readline/promises';
import { createClient } from '@supabase/supabase-js';

const [id] = process.argv.slice(2);
const terminal = createInterface({ input: process.stdin, output: process.stdout });
const senha = await terminal.question('Nova senha: ');
terminal.close();
const tamanho = [...senha].length;
if (tamanho < 8 || tamanho > 64 || Buffer.byteLength(senha) > 72) {
  console.error('A senha precisa ter de 8 a 64 caracteres e até 72 bytes.');
  process.exit(1);
}
const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SECRET_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});
const { error } = await supabase.auth.admin.updateUserById(id, { password: senha });
if (error) {
  console.error(`Falhou: ${error.code ?? error.status}`);
  process.exit(1);
}
console.log('Senha alterada.');
```

3. Rode `node --env-file=.env recuperar-administrador.mjs <id>` e digite a senha quando pedida. Ela aparece na tela, mas não fica no histórico do terminal; não a passe como argumento.
4. Apague o arquivo e entregue a senha ao proprietário fora do sistema.

O que esperar depois:

- A troca encerra as sessões abertas da conta (observado no Supabase real; a documentação oficial não diz). Um access token já emitido continua aceito até vencer, até 15 minutos.
- O sistema **não** exige a troca no primeiro acesso. Para que só o proprietário conheça a senha, ele pode trocá-la pela própria tela (Trocar senha).
- A operação não passa pela API: não gera `RegistroOperacao` nem linha no log dela.

## Retenção dos logs

A API escreve só na saída padrão. No Docker Compose os logs ficam com o contêiner, sem rotação, e somem quando ele é recriado. Guardar os registros de erro por 90 dias (RNF-19) depende de para onde a hospedagem enviar essa saída, o que ainda não foi decidido.

## Backup e restauração

O backup é manual (RNF-08): fazer um por dia, guardar fora do servidor, com a data no nome, e manter 7 dias. O arquivo contém dados pessoais: guarde-o em local protegido e **fora do repositório**. Os comandos gravam dentro do contêiner e copiam o arquivo para fora, porque o `>` do PowerShell do Windows corrompe arquivo binário.

```bash
docker compose exec postgres pg_dump -U <POSTGRES_USER> -d <POSTGRES_DB> -Fc -f /tmp/barbermais.dump
docker compose cp postgres:/tmp/barbermais.dump <pasta>/barbermais-AAAA-MM-DD.dump
docker compose exec postgres rm /tmp/barbermais.dump
```

A restauração é sempre num banco novo, com a API parada:

```bash
docker compose stop api
docker compose cp <pasta>/barbermais-AAAA-MM-DD.dump postgres:/tmp/barbermais.dump
docker compose exec postgres createdb -U <POSTGRES_USER> barbermais_restaurado
docker compose exec postgres pg_restore -U <POSTGRES_USER> -d barbermais_restaurado --exit-on-error /tmp/barbermais.dump
docker compose exec postgres rm /tmp/barbermais.dump
```

Depois, ainda com a API parada, [reaplique as exclusões](#depois-de-restaurar-um-backup) no banco restaurado (`docker compose exec postgres psql -U <POSTGRES_USER> -d barbermais_restaurado`), aponte `POSTGRES_DB` e `DATABASE_URL` do `.env` para ele e suba com `docker compose up -d`. O banco anterior continua no volume, com os dados, até ser apagado.

As contas de acesso ficam no Supabase e não entram no backup. Depois de restaurar uma cópia antiga, um profissional cadastrado depois dela fica com conta no Supabase sem cadastro na API (e o e-mail preso até a conta ser apagada no painel), e um e-mail trocado depois dela fica diferente nos dois lados.

## Depois de restaurar um backup

O registro `EXCLUSAO_CLIENTE` (só ids, sem dado pessoal) está no mesmo banco do backup, então um backup **mais antigo que a exclusão também perde o registro**. Para não trazer de volta dados já excluídos, exporte e guarde fora do banco, **a cada exclusão** (uma lista só a cada backup deixa de fora as exclusões posteriores a ele), os ids excluídos com data e responsável (`SELECT "idItem", "dataHora", "responsavelId" FROM "RegistroOperacao" WHERE "operacao" = 'EXCLUSAO_CLIENTE'`, sem dado pessoal) e, depois de restaurar, reaplique: `UPDATE "Cliente" SET "nome" = 'Cliente anonimizado', "telefone" = 'anon-' || "codigo", "anonimizado" = true WHERE "anonimizado" = false AND "id" IN (<ids da lista>)`. **Mantenha a API parada entre restaurar e reaplicar** (senão os dados voltam a ser servidos). Para recompor a auditoria perdida, reinsira os registros com `INSERT INTO "RegistroOperacao" ("operacao", "entidade", "idItem", "dataHora", "responsavelId") ...` (o gatilho só bloqueia `UPDATE`, `DELETE` e `TRUNCATE`). Se a lista estiver vazia, pule o comando (`IN ()` é erro de sintaxe). A data da solicitação não é restaurada por esse comando. Não há rotina automática: o backup e a reaplicação são manuais.
