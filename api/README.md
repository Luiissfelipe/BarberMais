# API BarberMais

API do sistema de agendamento e gestão de agenda da BarberMais (uma única barbearia). NestJS 12 em Node.js 24 LTS, TypeScript estrito, módulos ESM, PostgreSQL 18, Prisma 7 e Supabase só para autenticação.

## Documentação

| Onde | O que tem |
|---|---|
| `/docs` (com a API no ar) | Contrato das rotas (Swagger), só em desenvolvimento |
| [Regras de cada módulo](documentacao/modulos.md) | Login, perfis e o comportamento de cada rota |
| [Erros, logs, transações e Swagger](documentacao/erros-e-logs.md) | Convenções para quem escreve código |
| [Operação](documentacao/operacao.md) | Detalhes do Docker e do banco, configuração do Supabase e restauração de backup |

## Rodar com Docker (RNF-14)

Precisa do Docker com Compose e de um projeto no Supabase (veja [Configurar o Supabase](#configurar-o-supabase)). A partir de `api/`:

```bash
cp .env.example .env     # ajuste os valores; o .env não vai para o git
docker compose up -d --build
```

O comando sobe o PostgreSQL 18, aplica as migrations e sobe a API, mesmo com o banco vazio. A API responde na porta `PORT` (`3000` no exemplo) e o banco só na própria máquina (`127.0.0.1:5432`).

- Logs: `docker compose logs api`. Se a API não subir, veja `docker compose logs migrate`.
- Parar: `docker compose down` mantém os dados; `docker compose down -v` **apaga** o banco.
- Para subir também o painel, use o `docker-compose.yml` da raiz do repositório ([Como rodar](../README.md#como-rodar)), que inclui este arquivo e usa o mesmo banco.

Depois da primeira subida, [instale o Administrador](#instalar-o-administrador).

## Rodar sem Docker (desenvolvimento)

Precisa do Node.js 24 e do mesmo `.env`. O banco pode continuar no Docker:

```bash
cp .env.example .env
npm install
docker compose up -d postgres
npx prisma migrate deploy
npx prisma generate
npm run start:dev        # recarrega a cada mudança
```

## Configurar o Supabase

No painel do projeto:

- use chaves de assinatura de token assimétricas (`ES256`);
- ative "IP Address Forwarding";
- mantenha o cadastro público (signup) e o login anônimo desligados;
- copie a URL do projeto e a chave secreta para o `.env`.

Não configure SMTP próprio sem reavaliar o risco. Por que o cadastro público e o SMTP importam: [Operação](documentacao/operacao.md#configuração-do-supabase-na-implantação).

## Instalar o Administrador

A conta do Administrador não tem rota de cadastro: é criada na instalação.

1. Preencha `ADMIN_EMAIL`, `ADMIN_SENHA` (de 8 a 64 caracteres, ver o aviso abaixo) e `ADMIN_NOME` no `.env`, com o banco no ar e as migrations aplicadas.
2. Rode `npm run instalar:administrador` (ou, no Docker, `docker compose run --rm api node dist/instalacao/instalar-administrador.js`).
3. Apague a linha `ADMIN_SENHA` do `.env` (a linha inteira, não só o valor).

O comando cria a conta no Supabase (e-mail já confirmado) e a linha em `Usuario` com o mesmo `id` e `administrador = true`. Pode ser rodado de novo: se o Administrador já existe, só confere que o `id` do banco é o da conta no Supabase (precisa só de `ADMIN_EMAIL`) e registra isso. Há um só Administrador: se já existe um com outro e-mail, o comando falha com código 1, sem chamar o Supabase e sem criar nada. Sem Administrador no banco, se a conta existe no Supabase mas não há linha no banco (execução interrompida, ou conta criada por outra pessoa antes), reaproveita a conta **e redefine a senha para `ADMIN_SENHA`**, para que uma senha escolhida por terceiros não valha. Se o e-mail pertencer a um usuário que não é Administrador, ou o `id` do banco não bater com o do Supabase, falha sem alterar nada. O log traz só identificadores.

**Use na `ADMIN_SENHA` no máximo 64 caracteres.** O comando só confere o mínimo de 8. Com mais de 64, o login funciona, mas o `POST /auth/trocar-senha` recusa a senha atual (`400` `MSGE-55`), e a redefinição pela tela de profissionais recusa o Administrador (`MSGE-51`). Para sair desse estado, siga [Recuperar o acesso do Administrador](documentacao/operacao.md#recuperar-o-acesso-do-administrador).

## Variáveis de ambiente (RNF-14)

A API valida as variáveis ao subir (`src/config/env.validation.ts`). Todas as que ela lê são obrigatórias e não têm valor padrão, exceto `CORS_ORIGENS` e `ADMIN_*` (opcionais, abaixo): se faltar alguma obrigatória ou alguma for inválida, a API não inicia e lista quais são. O arquivo `.env` não vai para o git; o modelo é o `.env.example`. Uma variável nova é declarada em `env.validation.ts` e no `.env.example` e documentada nesta tabela.

| Variável | Valores | Uso |
|---|---|---|
| `NODE_ENV` | `development`, `production` ou `test` | Ambiente de execução. Só `development` liga o Swagger e os logs `debug`/`verbose`; a hospedagem deve definir `production` |
| `PORT` | inteiro de 1 a 65535 | Porta HTTP da API |
| `POSTGRES_USER` | texto | Usuário do PostgreSQL (lido só pelo Docker Compose, por enquanto) |
| `POSTGRES_PASSWORD` | só letras e números, não vazio | Senha do PostgreSQL (lido só pelo Docker Compose, por enquanto) |
| `POSTGRES_DB` | texto | Banco criado na primeira subida (lido só pelo Docker Compose, por enquanto) |
| `DATABASE_URL` | `postgresql://usuario:senha@host:porta/banco` | Conexão da API e do Prisma com o banco |
| `SUPABASE_URL` | `https://<projeto>.supabase.co` | URL do projeto Supabase |
| `SUPABASE_SECRET_KEY` | `sb_secret_...` | Chave secreta do Supabase (só no servidor, nunca no front nem no git) |
| `CORS_ORIGENS` | origens `http(s)://host[:porta]` separadas por vírgula, sem barra no fim | Opcional. Origens do front liberadas no CORS (a resposta expõe `x-request-id`). Vazia ou ausente: nenhuma origem liberada; nunca `*` |
| `ADMIN_EMAIL`, `ADMIN_SENHA`, `ADMIN_NOME` | e-mail válido, senha com 8 ou mais caracteres (use até 64), nome | Opcionais (valor vazio vale como ausente). Usadas só por `npm run instalar:administrador`. A senha só com letras e números (no Docker, `$` e `#` mudam a senha sem aviso, como em `POSTGRES_PASSWORD`). Apague a linha `ADMIN_SENHA` do `.env` depois de instalar |

No `.env`, `DATABASE_URL` aponta para `localhost`, para a API e o Prisma rodando na sua máquina. No Docker, o Compose a substitui por uma URL montada com `POSTGRES_*` e o host `postgres`. O Compose monta essa URL com a senha como ela está no `.env`, sem codificar, e `/`, `#` e `?` quebram a URL (o `migrate` sai com erro 1), enquanto o `$` é interpretado pelo próprio Compose e a senha muda sem aviso. Por isso use uma senha só com letras e números, por exemplo `openssl rand -hex 24`. Mantenha `DATABASE_URL` (a do `.env`, usada fora do Docker) e `POSTGRES_*` com os mesmos valores.

## Comandos

| Comando | O que faz |
|---|---|
| `npm run build` | Compila para `dist/` |
| `npm run lint` | Verifica o código com o oxlint |
| `npm run format` | Formata com o Prettier |
| `npm run start:dev` | Sobe em modo desenvolvimento |
| `npm run start:prod` | Sobe o build de `dist/` |
| `npm run instalar:administrador` | Compila e cria a conta do Administrador (no Supabase e em `Usuario`). Veja [Instalar o Administrador](#instalar-o-administrador) |
| `npx prisma migrate dev --name <nome>` | Cria e aplica uma migration a partir do `schema.prisma` (desenvolvimento) |
| `npx prisma migrate deploy` | Aplica as migrations pendentes (sem criar nenhuma) |
| `npx prisma generate` | Gera o client em `src/generated/prisma` |

## Estrutura

```
src/
├─ main.ts, app.module.ts
├─ config/                 leitura e validação das variáveis de ambiente (RNF-14)
├─ database/               PrismaService e módulo global do banco
├─ generated/              client do Prisma (gerado, fora do git)
├─ common/                 contexto e log da requisição, erros, validação, mensagens e documentação
├─ registro-operacao/      registro de operações sensíveis (RNF-11)
├─ supabase/               cliente do Supabase (contas, senhas e login)
├─ auth/                   login, guard global, perfis, `GET /auth/eu`; troca de senha e saída
├─ barbearia/              endereço e horário de funcionamento (`/barbearia`)
├─ servicos/               cadastro, listagem e pesquisa de serviços (`/servicos`)
├─ profissionais/          cadastro com conta de acesso e horários (`/profissionais`)
├─ clientes/               cadastro, alteração, bloqueio, liberação, exclusão (anonimização), listagem e pesquisa de clientes (`/clientes`)
├─ planos-assinatura/      planos com serviços inclusos (`/planos-assinatura`)
└─ instalacao/             comando que instala o Administrador (fora da API HTTP)
```

## Camadas (RNF-13)

Cada módulo de negócio tem `<modulo>.module.ts`, `<modulo>.controller.ts`, `<modulo>.service.ts`, `<modulo>.repository.ts` e a pasta `dto/`.

- **Controller**: recebe a requisição, valida a entrada (DTO com `class-validator`) e aplica o guard de perfil. Não tem regra de negócio.
- **Service**: concentra as regras de negócio (RN-xx), usa as mensagens da documentação e chama o registro de operações nas operações sensíveis.
- **Repository**: única camada que acessa o banco. Não há SQL nem acesso ao banco fora dos repositories.

## Convenções

- Domínio em português, sem acento nos identificadores (`Profissional`, `fimVigencia`, `/profissionais`); vocabulário técnico em inglês (`Controller`, `Service`, `Repository`, `Module`, `Guard`, `Dto`).
- Arquivos em kebab-case; imports relativos terminam em `.js` (projeto ESM).
- Comentário só para explicar, em poucas palavras, o que uma função ou variável faz; nunca cita requisitos, regras de negócio ou tarefas. Uma explicação maior vai para `documentacao/`, não para o código.
- Nunca há valor sensível no código; a configuração sensível vem de variável de ambiente.
- Erros saem no formato único `{ statusCode, codigo, message, requestId, erros? }`, com o texto exato da documentação.
- Cada operação de negócio concluída gera um log só com identificadores; nunca corpo, senha, token nem dado pessoal.
- Controller novo leva `@ApiTags`, `@ApiErros()` e, se autenticado, `@ApiBearerAuth()`; todo campo de DTO leva `@ApiProperty()`.
- Detalhes em [Erros, logs, transações e Swagger](documentacao/erros-e-logs.md).
