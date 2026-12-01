# API BarberMais

API do sistema de agendamento e gestão de agenda da BarberMais (uma única barbearia). NestJS 12 em Node.js 24 LTS, TypeScript estrito, módulos ESM.

## Como rodar

```bash
cp .env.example .env     # ajuste os valores; o .env não vai para o git
npm install
npm run start:dev        # API em modo desenvolvimento, com recarga
```

## Docker (RNF-14)

Sobe o PostgreSQL 18, aplica as migrations e sobe a API com um único comando, a partir de `api/`, mesmo com o banco vazio:

```bash
cp .env.example .env
docker compose up -d --build
```

- O Compose se chama `barbermais` e tem três serviços: `postgres` (imagem `postgres:18`), `migrate` e `api`. Os dois últimos usam a mesma imagem (`barbermais-api`), construída uma só vez pelo `Dockerfile` e executada como o usuário `node`. A `api` tem healthcheck: uma conexão TCP à porta da API, de dentro do contêiner, que conta como saudável se for aceita. É TCP de propósito: uma requisição HTTP a `/` geraria uma linha `warn` (`404`) a cada 10 s no log. O check prova que o processo escuta, não que o banco responde (sem banco a API nem chega a escutar, porque a subida falha).
- O `migrate` roda `prisma migrate deploy` e termina. A `api` só inicia depois que o banco fica saudável (`pg_isready` por TCP, porque durante a inicialização o servidor temporário do PostgreSQL só escuta no socket local) **e** o `migrate` termina com sucesso. Se uma migration falhar, a API não sobe: veja `docker compose logs migrate`.
- Em um reinício com os dados já existentes, o `migrate` não reaplica nada ("No pending migrations to apply").
- A imagem traz o `openssl` e o motor de migrations do Prisma, baixado no build (o npm bloqueia o `postinstall` do `@prisma/engines`, então o `Dockerfile` roda esse script de propósito). Sem isso o `migrate` teria que baixar o motor a cada subida. O `prisma` (a CLI) está em `dependencies` de propósito: a imagem de produção roda `prisma migrate deploy` e o `npm prune --omit=dev` removeria a CLI se ela ficasse só em `devDependencies`.
- O banco fica em `127.0.0.1:5432`, acessível só da própria máquina. A API fica na porta `PORT`.
- Os dados ficam no volume `postgres_data`, montado em `/var/lib/postgresql`: a partir do PostgreSQL 18 a imagem guarda os dados em `/var/lib/postgresql/18/docker`, e montar em `/var/lib/postgresql/data` não persistiria.
- `docker compose down` mantém os dados; `docker compose down -v` apaga o volume.
- Sem `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB` ou `PORT` no `.env`, o Compose se recusa a subir e diz qual falta.
- Conferir o banco: `docker compose exec postgres psql -U <POSTGRES_USER> -d <POSTGRES_DB> -c "SELECT version(), uuidv7();"`.

## Variáveis de ambiente (RNF-14)

A API valida as variáveis ao subir (`src/config/env.validation.ts`). Todas as que ela lê são obrigatórias e não têm valor padrão, exceto `CORS_ORIGENS` e `ADMIN_*` (opcionais, abaixo): se faltar alguma obrigatória ou alguma for inválida, a API não inicia e lista quais são. O arquivo `.env` não vai para o git; o modelo é o `.env.example`. Cada tarefa que precisar de uma variável nova a declara em `env.validation.ts` e no `.env.example` e a documenta nesta tabela.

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
| `ADMIN_EMAIL`, `ADMIN_SENHA`, `ADMIN_NOME` | e-mail válido, senha com 8 ou mais caracteres, nome | Opcionais (valor vazio vale como ausente). Usadas só por `npm run instalar:administrador`. A senha só com letras e números (no Docker, `$` e `#` mudam a senha sem aviso, como em `POSTGRES_PASSWORD`). Apague a linha `ADMIN_SENHA` do `.env` depois de instalar |

No `.env`, `DATABASE_URL` aponta para `localhost`, para a API e o Prisma rodando na sua máquina. No Docker, o Compose a substitui por uma URL montada com `POSTGRES_*` e o host `postgres`. O Compose monta essa URL com a senha como ela está no `.env`, sem codificar, e `/`, `#` e `?` quebram a URL (o `migrate` sai com erro 1), enquanto o `$` é interpretado pelo próprio Compose e a senha muda sem aviso. Por isso use uma senha só com letras e números, por exemplo `openssl rand -hex 24`. Mantenha `DATABASE_URL` (a do `.env`, usada fora do Docker) e `POSTGRES_*` com os mesmos valores.

## Comandos

| Comando | O que faz |
|---|---|
| `npm run build` | Compila para `dist/` |
| `npm run lint` | Verifica o código com o oxlint |
| `npm run format` | Formata com o Prettier |
| `npm run start:dev` | Sobe em modo desenvolvimento |
| `npm run start:prod` | Sobe o build de `dist/` |
| `npm run instalar:administrador` | Compila e cria a conta do Administrador (no Supabase e em `Usuario`). Veja "Instalação do Administrador" |
| `npx prisma migrate dev --name <nome>` | Cria e aplica uma migration a partir do `schema.prisma` (desenvolvimento) |
| `npx prisma migrate deploy` | Aplica as migrations pendentes (sem criar nenhuma) |
| `npx prisma generate` | Gera o client em `src/generated/prisma` |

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

## E-mail do usuário

O e-mail é gravado sem espaços nas pontas e em minúsculas, e é único sem diferenciar maiúsculas e minúsculas: o índice `Usuario_email_minusculo_key` é sobre `lower("email")` (migration escrita à mão; o Prisma não expressa índice por expressão, por isso o `schema.prisma` não tem `@unique` em `email`). Toda busca por e-mail deve normalizá-lo antes. O Supabase também grava e compara o e-mail em minúsculas.

## Instalação do Administrador

A conta do Administrador não tem rota de cadastro: é criada na instalação.

1. Preencha `ADMIN_EMAIL`, `ADMIN_SENHA` (8 ou mais caracteres) e `ADMIN_NOME` no `.env`, com o banco no ar e as migrations aplicadas.
2. Rode `npm run instalar:administrador` (ou, no Docker, `docker compose run --rm api node dist/instalacao/instalar-administrador.js`).
3. Apague a linha `ADMIN_SENHA` do `.env` (a linha inteira, não só o valor).

O comando cria a conta no Supabase (e-mail já confirmado) e a linha em `Usuario` com o mesmo `id` e `administrador = true`. Pode ser rodado de novo: se o Administrador já existe, só confere que o `id` do banco é o da conta no Supabase (precisa só de `ADMIN_EMAIL`) e registra isso. Se a conta existe no Supabase mas não há linha no banco (execução interrompida, ou conta criada por outra pessoa antes), reaproveita a conta **e redefine a senha para `ADMIN_SENHA`**, para que uma senha escolhida por terceiros não valha. Se o e-mail pertencer a um usuário que não é Administrador, ou o `id` do banco não bater com o do Supabase, falha sem alterar nada. O log traz só identificadores.

## Login (`POST /auth/login`)

Recebe `email` e `senha` e devolve a sessão do Supabase como está (`access_token`, `refresh_token`, `expires_in`, `expires_at`, `token_type`). A renovação do token é feita pelo front direto no Supabase.

- A tentativa é **reservada antes** de consultar o Supabase, num único `UPDATE … RETURNING` no banco (a hora é a do banco). Só a reserva que acha a conta livre segue para o Supabase; com a conta bloqueada, a resposta é 429 `MSGE-40` (minutos restantes arredondados para cima), mesmo com a senha certa. Assim, ao longo de um bloqueio, no máximo 5 consultas ao Supabase ficam em andamento por conta, mesmo com requisições paralelas.
- A 5ª reserva grava o bloqueio de 15 minutos; se o Supabase responder `invalid_credentials`, a resposta já é `MSGE-40`. Login bem-sucedido zera o contador. Bloqueio vencido recomeça a contagem em 1.
- Só `invalid_credentials` mantém a tentativa contada. Qualquer outro desfecho (429 do Supabase, falha de rede, prazo de 10 s estourado, erro inesperado) devolve a tentativa.
- E-mail sem conta recebe o mesmo 401 `MSGE-39` e não conta tentativa (não há conta para bloquear). Risco aceito: a resposta mais rápida e o `MSGE-40` só existir para contas existentes permitem distinguir contas.
- Limite de requisições (429), resposta 5xx, falha de rede ou prazo estourado do Supabase viram 503 (`SERVICO_INDISPONIVEL`). Os demais erros do Supabase (por exemplo `email_not_confirmed`) viram 500.
- A resposta leva `Cache-Control: no-store`.
- O login usa a chave secreta e repassa o IP de `req.ip` no cabeçalho `Sb-Forwarded-For`, para o limite por IP do Supabase valer por usuário e não pelo servidor. O cabeçalho do cliente nunca é repassado. Atrás de proxy, `trust proxy` precisa ser definido junto com a hospedagem, senão `req.ip` é o do proxy.
- Log: `warn` para tentativa inválida e para bloqueio, `log` para login concluído; só `usuarioId`, nunca e-mail nem senha.
- **Acesso inativo** (`403` `MSGE-49`): profissional com `Profissional.status = INATIVO` que não é Administrador. A recusa vem **depois** de a senha ser conferida (a mensagem não revela a quem não tem a senha que a conta existe e está inativa): a API zera o contador de tentativas (a senha estava certa), encerra a sessão que o Supabase acabou de abrir e **não devolve tokens**. Senha errada de conta inativa continua `401` `MSGE-39`. O Administrador inativado como profissional entra normalmente, só com o perfil de Administrador. Log `warn`: `Login recusado: acesso inativo`, só com `usuarioId`.

## Autenticação das rotas e perfis

- **Todas as rotas exigem sessão por padrão**: o `AuthGuard` (`src/auth/auth.guard.ts`) é global (`APP_GUARD`). Rota aberta precisa de `@Publico()` (`src/auth/decorators/publico.decorator.ts`); hoje só o `POST /auth/login` e o `GET /barbearia`. Rotas que não existem respondem 404 sem passar pelo guard.
- **Token**: `Authorization: Bearer <access_token>` (o esquema vale em qualquer caixa). O `ValidadorToken` valida a assinatura localmente com `jose`, no JWKS do projeto (`<SUPABASE_URL>/auth/v1/.well-known/jwks.json`, derivado da `SUPABASE_URL`, sem variável nova), aceita só `ES256`, exige o emissor `<SUPABASE_URL>/auth/v1`, a audiência `authenticated` e as claims `sub` (UUID) e `exp`. As chaves ficam em cache por 10 min, são recarregadas quando aparece um `kid` desconhecido (no máximo a cada 30 s) e a busca tem prazo de 5 s (valores fixados em `validador-token.service.ts`). Passados os 10 min, o `jose` busca as chaves de novo e **não** reaproveita as antigas se a busca falhar: com o Supabase fora do ar, as requisições autenticadas respondem 503 até ele voltar. A validade do token tem tolerância de 5 s de relógio.
- **Sessão de 8 horas**: pelo carimbo `amr[method=password].timestamp` do token, que é o instante do login e se mantém quando o token é renovado (conferido no código do Supabase e com o projeto real: o carimbo é o mesmo antes e depois da renovação, e o guard aceita o token renovado). Passadas 8 h do login, o token deixa de valer mesmo que ainda não tenha expirado, e o front precisa pedir novo login. Token sem esse carimbo, com carimbo inválido ou no futuro (acima de 1 min de diferença de relógio) é recusado; se houver mais de um carimbo `password`, vale o mais antigo.
- **Respostas**: sem token, token malformado, expirado, de outra chave, com `alg` diferente de `ES256`, sem o carimbo do login, com sessão de mais de 8 h ou de usuário que não existe em `Usuario` → `401` `MSGE-48`. Falha ao obter as chaves do Supabase (fora do ar, prazo de 5 s, resposta inválida) → `503` `SERVICO_INDISPONIVEL`, e **não** `401`, para uma falha do Supabase não deslogar todos os usuários. Perfil insuficiente → `403` `MSGE-47` (a checagem de perfil vem depois da de sessão: sem token é sempre `401`).
- **Perfis**: `@Perfis(Perfil.ADMINISTRADOR)`, `@Perfis(Perfil.PROFISSIONAL)` ou os dois juntos, em controller ou método (`src/auth/decorators/perfis.decorator.ts`); sem `@Perfis`, qualquer usuário autenticado entra. O perfil vem de `Usuario.administrador` e do `Profissional` ligado ao usuário: quem não é Administrador tem `PROFISSIONAL`; o Administrador tem `ADMINISTRADOR`, mais `PROFISSIONAL` quando está cadastrado como profissional **ativo**. Inativado como profissional, continua só com `ADMINISTRADOR` (entra no painel e deixa de ser oferecido em novos agendamentos). `UsuarioAutenticado.profissionalId` traz o `Profissional` ligado, ou `null`. Uma rota que o item 4.4 libera a ambos leva os dois perfis na lista. `@Perfis` exige ao menos um perfil (não compila vazio), e o do **método substitui** o do controller, não soma. **Cuidado**: controller ou método novo sem `@Perfis` fica aberto a qualquer usuário autenticado, inclusive o Profissional: conferir a coluna do Administrador e a do Profissional no item 4.4 ao criar cada rota. `@Publico()` também vale por herança de classe e não tem como ser desfeito num método.
- **Usuário autenticado**: o guard grava o `usuarioId` no contexto da requisição (`ContextoRequisicao`, usado pelo registro de operações e pela linha de log) e o usuário completo na requisição; o controller o recebe com `@UsuarioAtual()` e passa o `id` ao service. O service nunca lê o corpo da requisição para saber quem é o usuário.
- **`GET /auth/eu`**: devolve `id`, `nome`, `email`, `trocaSenhaPendente` e `perfis` do usuário autenticado, para o front montar o painel (a resposta do login só traz a sessão), com `Cache-Control: no-store`. A resposta é montada campo a campo: um campo novo em `UsuarioAutenticado` não vai para a resposta sem ser incluído de propósito.
- **Sessão depois de sair**: o guard confere a assinatura e o `Usuario`, não consulta o Supabase a cada requisição; um access token já emitido vale até o `exp` (1 h por padrão) mesmo depois de a sessão ser encerrada (risco conhecido e aceito; só o refresh token deixa de funcionar). Reduzir o tempo de vida do token no painel do Supabase diminui essa janela.
- **Log**: a recusa aparece na linha da requisição (`warn`, 401/403); falha do JWKS gera um `warn` com o nome e o `code` do erro. Nunca se registra o token.
- **Troca de senha pendente**: com `Usuario.trocaSenhaPendente = true`, o guard recusa qualquer rota com `403` `TROCA_DE_SENHA_PENDENTE`, **antes** da checagem de perfil, exceto as marcadas com `@PermitirComTrocaPendente()` (`GET /auth/eu`, `POST /auth/trocar-senha` e `POST /auth/sair`). O valor vem do banco a cada requisição, então a troca vale na hora. Rota nova liberada nesse estado é exceção: só se for parte da própria troca ou da saída.
- **Acesso inativo**: o guard também recusa, com `403` `MSGE-49`, o profissional inativado que não é Administrador. Como o `Profissional` é lido do banco a cada requisição, a inativação vale na hora, mesmo com o token ainda válido. A checagem vem antes da troca pendente e da de perfil, então o profissional inativado também recebe `403` em `POST /auth/sair` e `POST /auth/trocar-senha`. Usuário que não é Administrador e não tem `Profissional` ativo (linha órfã, que a API nunca cria) também recebe `MSGE-49`: o acesso nunca vem de "não ser Administrador".

## Trocar a senha e sair

- **`POST /auth/trocar-senha`** (`204`, qualquer usuário autenticado, mesmo com a troca pendente): corpo `senhaAtual`, `novaSenha`, `confirmacao`. Campos vazios → `400` `MSGE-41`, `42` ou `43`; nova com menos de 8 caracteres → `400` `MSGE-06`. Depois da validação do corpo, a ordem é: senha atual incorreta → `422` `MSGE-44` (nunca `401`, para o front não deslogar); nova igual à atual → `422` `MSGE-45`; confirmação diferente → `400` `MSGE-46`. Só então grava.
- **Conferência da senha atual**: o Supabase não tem uma operação de verificar senha, então a API faz um `signInWithPassword` com a senha atual (com o `Sb-Forwarded-For` do login) e encerra na hora a sessão que ele abriu. Essa conferência **não** conta no bloqueio de tentativas do login (risco aceito: RA-13).
- **Gravação**: `auth.admin.updateUserById` com a senha nova (o Supabase guarda o hash) e, só depois, `trocaSenhaPendente = false`. Nessa ordem, uma falha no meio nunca deixa a senha temporária valendo com a pendência já zerada. O inverso pode acontecer: se o Supabase gravar a senha e o banco falhar em seguida, a resposta é `500`, a senha nova já vale e a pendência continua ligada (a API registra um `error` com o `usuarioId`); repetir a mesma requisição dá `422` `MSGE-44` (a senha atual agora é a nova) e a saída é entrar com a senha nova e trocá-la por uma terceira (RA-15). **Efeito observado no Supabase real (27/11/2026; a documentação oficial não diz): `updateUserById` com a senha revoga todas as sessões do usuário, inclusive a de quem trocou.** O refresh token de qualquer sessão (a atual e as outras) passa a responder `refresh_token_not_found`; os access tokens já emitidos continuam valendo até o `exp` (1 h por padrão, RA-08). Por isso a API não chama `signOut` depois da troca, e o front, depois do `204`, deve entrar de novo com `POST /auth/login` e a senha nova (que ele acabou de receber do usuário).
- **`POST /auth/sair`** (`204`, qualquer usuário autenticado, mesmo com a troca pendente): `auth.admin.signOut(<token da requisição>, 'local')` encerra só a sessão atual. Sessão que o Supabase já não conhece (`session_not_found` ou `user_not_found`) conta como encerrada; qualquer outro erro, inclusive 401 ou 403 de chave inválida, não é mascarado e vira `500`.
- **Erros do Supabase**: 429, 5xx, falha de rede e prazo de 10 s viram `503` `SERVICO_INDISPONIVEL`; o corpo da troca não é gravado nesses casos. `weak_password` (a política do projeto no Supabase for mais rígida que a nossa) e outros 4xx inesperados viram `500` (RA-14). O prazo de 10 s vale para toda chamada do cliente administrativo (incluída a instalação do Administrador, em que um prazo estourado aparece como `AuthRetryableFetchError`). Clique duplo em "Trocar": se a segunda requisição chegar depois de a primeira concluir, ela recebe `422` `MSGE-44` sobre uma troca que deu certo; o front deve travar o botão enquanto a requisição está em andamento.
- **Registro de operação sensível**: não grava `RegistroOperacao` (a lista do RNF-11 só tem e-mail e redefinição de senha de profissional). Log `log`: `Senha trocada` e `Saída concluída`, só com `usuarioId`.

## Dados da barbearia (`/barbearia`)

- **Registro único**: a tabela `"Barbearia"` tem uma só linha e `"HorarioFuncionamento"` tem sete (uma por dia, chave única `(barbeariaId, diaSemana)`). Um índice único numa expressão constante impede uma segunda barbearia. A migration já cria a linha com o endereço de exemplo do protótipo (CEP 76380-000, Rua Exemplo, 100, Centro, Goianésia/GO) e o funcionamento padrão (segunda a sábado, 08:00 às 20:00; domingo fechado): o Administrador troca o endereço no primeiro acesso.
- **`GET /barbearia`** (público, sem login): devolve `cep` (sempre como `00000-000`), `logradouro`, `numero`, `complemento` (ou `null`), `bairro`, `cidade`, `uf` e `horarios` (sete itens, de `SEGUNDA` a `DOMINGO`, com `diaSemana`, `aberto`, `abertura` e `fechamento`, estes dois `null` em dia fechado). Serve o site, o Administrador e o Profissional, que leem os mesmos dados. Sem cache de aplicação: a alteração aparece na próxima consulta.
- **`PUT /barbearia`** (só Administrador; Profissional recebe `403` `MSGE-47`): substitui o endereço e os sete horários de uma vez, numa única operação do banco (nada é gravado se algo falhar), e devolve a barbearia gravada. O corpo leva os sete dias, sem repetir. As mensagens de sucesso (MSGS-20 e MSGS-23) ficam no front. O aviso de agendamentos que ficam fora do novo horário (MSGS-23) só entra quando existir `Agendamento`.
- **Validação do endereço** (`400`, um item por campo): CEP com 8 dígitos, com ou sem hífen, gravado só com os dígitos (`MSGE-28`); logradouro, número, bairro e cidade em branco depois de aparados (`MSGE-29` a `32`); UF fora das 27 (`MSGE-33`). Tamanhos máximos do Cap. 5 (60, 10, 40, 40, 40) e caracteres de controle (NUL, quebra de linha, tabulação) vão para `CAMPO_INVALIDO`, porque a documentação não tem mensagem para eles. O complemento é opcional; vazio vira `null`.
- **Validação dos horários** (service, na ordem da semana): dia aberto sem abertura ou fechamento, ou fora de `HH:MM` em intervalos de 15 minutos → `400` `MSGE-34`; fechamento igual ou anterior à abertura → `400` `MSGE-35`; nenhum dia aberto → `400` `MSGE-36`. O nome do dia na mensagem vem escrito como no protótipo (`Segunda-feira`, `Sábado`). Dia fechado ignora abertura e fechamento enviados (texto ou `null`) e grava `null`. Dia ausente ou repetido, item que não seja objeto ou `diaSemana` desconhecido → `CAMPO_INVALIDO`; o service também confere os sete dias distintos, sem depender do DTO. Sem trava de `CHECK` ou de `DELETE` no banco (RA-17).
- **Sem `RegistroOperacao`**: o RNF-11 não lista a alteração dos dados da barbearia. Log `log`: `Dados da barbearia alterados`, só com o `barbeariaId`.

## Serviços (`/servicos`)

- **Rotas**: `POST /servicos`, `PUT /servicos/:id`, `PATCH /servicos/:id/inativar` e `PATCH /servicos/:id/ativar` (só Administrador; Profissional recebe `403` `MSGE-47`); `GET /servicos?busca=` e `GET /servicos/:id` (Administrador e Profissional); `GET /servicos/ativos` (público, sem login). As mensagens de sucesso (MSGS-12 a 15) e as confirmações (MSGC-08 e 09) ficam no front.
- **Editar** (`PUT`): mesmo corpo e mesmas validações do `POST` (nome, duração e preço; `codigo` e `status` não podem ser enviados). Mantém `id`, `codigo` e `status`. Salvar com o próprio nome, ou só trocando a caixa ou o acento dele, é permitido; o nome de outro serviço (ativo ou inativo) → `409` `MSGE-22`. Serviço inexistente → `404` `NAO_ENCONTRADO`. A alteração vale para os novos agendamentos; os agendamentos já feitos guardam a própria cópia de nome, duração e preço.
- **Inativar e ativar** (`PATCH`, sem corpo): respondem `200` com o serviço. São idempotentes: pedir o estado em que o serviço já está devolve `200` sem gravar e sem log (a documentação não tem mensagem para esse caso). O inativo continua no cadastro, na pesquisa, no `GET /servicos/:id` e pode ser editado; só some de `/servicos/ativos`. A contagem de planos ativos da MSGC-08 entra com os planos.
- **`GET /servicos/ativos`** (público): só os serviços `ATIVO`, ordenados por `codigo`, com `id`, `nome`, `duracaoMin` e `preco` (sem `codigo` nem `status`). A API não guarda cache (a mudança aparece na próxima consulta) e não envia `Cache-Control`; o front não deve cachear a resposta além de 1 minuto. Dois `PATCH` simultâneos iguais gravam duas vezes e logam duas vezes, com o mesmo estado final.
- **Resposta** (`ServicoDto`): `id` (UUID, para a rota de detalhe), `codigo` (inteiro sequencial, só para exibição e pesquisa), `nome`, `duracaoMin`, `preco` (número, duas casas) e `status` (`ATIVO` ou `INATIVO`; todo serviço novo nasce `ATIVO`). `POST` responde `201`.
- **Código sequencial**: coluna `GENERATED ALWAYS AS IDENTITY` (o Prisma gera `SERIAL` para `autoincrement()`, então a migration foi escrita à mão e o Prisma não acusa drift). A identity do PostgreSQL não volta atrás: uma inserção que falha (por exemplo, a perdedora de uma corrida pelo mesmo nome) deixa um buraco na sequência. O service checa o nome antes de gravar, então um nome repetido comum não gasta código.
- **Nome único sem caixa e sem acento**: índice único em `lower("unaccent_imutavel"("nome"))`. A migration cria a extensão `unaccent` do PostgreSQL (vem no contrib da imagem oficial e é "trusted": o dono do banco pode criá-la) e a função `"unaccent_imutavel"`, que fixa o dicionário para poder ser usada em índice. A extensão fica no schema `public` (se ela já existir em outro schema, como em algumas hospedagens, a migration falha na hora). Depois de atualizar o PostgreSQL ou a imagem do banco, rode `REINDEX INDEX "Servico_nome_normalizado_key";`, porque o índice depende do arquivo de regras do `unaccent`. O índice decide corridas entre requisições simultâneas; o repository traduz a violação para `409` `MSGE-22`. Espaços nas pontas são aparados; espaços no meio contam como parte do nome.
- **Validação** (`400`, um item por campo): nome em branco (`MSGE-19`); duração que não seja número inteiro múltiplo de 15 entre 15 e 480, ausente ou em texto (`MSGE-20`); preço ausente, em texto, menor que 0,01, acima de 999.999,99 ou com mais de duas casas (`MSGE-21`). Nome com mais de 60 caracteres ou com caractere de controle vai para `CAMPO_INVALIDO`, porque a documentação não tem mensagem para eles. Duração e preço precisam vir como número no JSON. Campo desconhecido (`codigo`, `status`, `id`) → `CAMPO_NAO_PERMITIDO`.
- **Pesquisa** (`busca`, até 60 caracteres, opcional): sem termo lista todos, ordenados por código. Com termo, devolve os serviços cujo nome contém o texto, sem diferenciar maiúsculas, minúsculas e acentos, e, se o termo for só dígitos, também o serviço com aquele código. `%` e `_` valem como texto. Sem resultado, `200` com lista vazia (a MSGE-23 é exibida pelo front).
- **`GET /servicos/:id`**: `id` que não é UUID → `400`; UUID sem serviço → `404` `NAO_ENCONTRADO`.
- **Sem `RegistroOperacao`**: o RNF-11 não lista o RF-03. Log `log`: `Serviço cadastrado` (com `servicoId` e `codigo`), `Serviço alterado`, `Serviço inativado` e `Serviço ativado` (só com `servicoId`).

## Profissionais (`/profissionais`)

- **Rotas**: `POST /profissionais` (só Administrador; Profissional recebe `403` `MSGE-47`); `GET /profissionais?busca=` e `GET /profissionais/:id` (Administrador e Profissional, com e-mail e comissão de todos). Edição, inativação e redefinição de senha entram nas tarefas seguintes. As mensagens de sucesso (MSGS-01) ficam no front.
- **Cadastro** (`POST`): `nome` (até 60), `especialidade` (até 40), `percentualComissao` (número de 0 a 100, até duas casas, no JSON como número), `email` (formato válido, até 80), `senha` (8 a 64 caracteres e até 72 bytes, o limite do bcrypt do Supabase) e `horarios`: só os dias em que o profissional atende (de 1 a 7, sem repetir), cada um com `diaSemana`, `inicio`, `fim` (`HH:MM`) e, opcionais, `pausaInicio` e `pausaFim`. Responde `201` com `ProfissionalDto` (`id`, `codigo`, `nome`, `especialidade`, `percentualComissao`, `status` sempre `ATIVO` no cadastro, `email` e `horarios`); a senha nunca volta. O profissional nasce com a troca de senha pendente: o primeiro login o leva à troca (`TROCA_DE_SENHA_PENDENTE`).
- **Administrador como profissional**: `cadastrarAdministrador: true` no mesmo `POST` liga o `Profissional` à conta do Administrador autenticado. Nada é criado no Supabase; `email` e `senha` **não** podem vir junto (`400` `CAMPO_NAO_PERMITIDO`); nome, especialidade, comissão e horários continuam obrigatórios. Depois disso `GET /auth/eu` passa a devolver os dois perfis. Cadastrar o Administrador de novo (ativo ou inativado) → `409` `MSGE-05`.
- **Validação** (`400`, um item por campo): nome em branco (`MSGE-01`), especialidade em branco (`MSGE-02`), comissão ausente, em texto, fora de 0 a 100 ou com mais de duas casas (`MSGE-03`), e-mail inválido (`MSGE-04`), senha ausente, fora de 8 a 64 caracteres, com mais de 72 bytes ou recusada pelo Supabase por política de senha, `weak_password` (`MSGE-06`), nenhum dia (`MSGE-07`). Nome ou especialidade acima do tamanho ou com caractere de controle → `CAMPO_INVALIDO` (sem mensagem na documentação). No service, na ordem da semana, dia a dia: início ou término ausente, fora de `HH:MM` ou com término igual ou anterior ao início → `400` `MSGE-08`; fora do funcionamento da barbearia no dia → `422` `MSGE-09` (com o horário do dia); pausa com só um dos campos ou fora de `HH:MM` → `400` `MSGE-10`; pausa fora do atendimento do dia ou com término igual ou anterior ao início → `422` `MSGE-11`. A pausa pode começar no início e terminar no fim do atendimento. Dia em que a barbearia está fechada, dia repetido ou desconhecido → `CAMPO_INVALIDO` (sem mensagem na documentação). Os horários não precisam estar em intervalos de 15 minutos. E-mail já usado (qualquer usuário, sem diferenciar caixa) → `409` `MSGE-05`.
- **Conta de acesso**: o e-mail é normalizado (aparado e em minúsculas). Ordem: valida tudo → confere o e-mail no banco → `auth.admin.createUser` (e-mail já confirmado, senha no Supabase, que guarda o hash) → grava `Usuario` (mesmo `id` da conta), `Profissional` e horários numa **única escrita do Prisma, atômica** → se a gravação falhar, apaga a conta recém-criada (`deleteUser`), **a não ser que o `Usuario` com aquele id exista** (resultado incerto, como uma queda de conexão depois do `COMMIT`: nesse caso a conta é mantida e a API registra um `error`). Se o Supabase não conseguir apagar, a API registra um `error` com o `usuarioId` da conta órfã e responde `500`; **o e-mail fica preso** (`email_exists` do Supabase vira `409` `MSGE-05`) até alguém apagar a conta no painel do Supabase (RA-21). A API nunca reaproveita uma conta existente no Supabase sem `Usuario` (diferente da instalação do Administrador): redefinir a senha de uma conta que ela não criou abriria espaço para tomada de conta e corrida entre dois cadastros do mesmo e-mail. Supabase com limite de requisições, 5xx, rede ou prazo de 10 s → `503` `SERVICO_INDISPONIVEL`, sem gravar nada no banco (se a resposta se perdeu depois de o Supabase criar a conta, a API procura a conta pelo e-mail e registra um `error` com o id, sem apagá-la às cegas; o e-mail fica preso como na conta órfã); e-mail recusado pelo Supabase (`email_address_invalid`) → `400` `MSGE-04`.
- **Código sequencial**: identity `GENERATED ALWAYS`, como em serviços (a migration foi editada à mão; sem drift). Uma gravação que falha deixa um buraco na sequência.
- **Pesquisa** (`busca`, até 60 caracteres): igual à dos serviços (nome contém o texto, sem caixa e sem acento; só dígitos também casam o código; `%` e `_` são texto; sem termo lista todos; sem resultado `200` com lista vazia, e a MSGE-12 é do front). Ordenada por código; inclui inativos.
- **Perfis e acesso**: ver "Autenticação das rotas e perfis" (perfil duplo do Administrador e `MSGE-49`). As consultas respondem com `Cache-Control: no-store`.
- **Configuração do Supabase na implantação (RA-22)**: o `POST /auth/login` e o `MSGE-49` só valem para quem passa pela API. No painel do Supabase, manter o cadastro público (signup) e o login anônimo desligados (estado em 01/12/2026, conferido em `/auth/v1/settings`) e não configurar SMTP próprio sem reavaliar o risco (a redefinição é só pelo Administrador, RF-01.E3; `/recover` e `/otp` não podem ser desligados no painel); senão quem tem a chave publicável pode tentar senhas direto no Supabase sem o bloqueio de 5 tentativas e, errando o e-mail do cadastro, o dono do endereço errado poderia pedir um link de acesso.
- **Sem `RegistroOperacao`** no cadastro (o RNF-11 só lista a troca de e-mail e a redefinição de senha). Log `log`: `Profissional cadastrado` (com `profissionalId` e `codigo`); `warn`: `Conta apagada: o profissional não foi gravado`; `error`: `Conta órfã no Supabase…` (com `usuarioId`). Nunca nome, e-mail ou senha.

## Transações e registro de operações (RNF-11)

- As transações usam `nestjs-cls` com o adaptador do Prisma. O service abre a transação com `@Transactional()` e os repositories usam o `TransactionHost` (`txHost.tx`) em vez do `PrismaService`; no construtor, `@Inject(TransactionHost) private readonly txHost: TransacaoHost`, com o tipo `TransacaoHost` de `src/database/transacao-host.ts` (o `@Inject` é necessário porque o tipo é um alias): assim tudo que o service grava, inclusive o registro da operação, entra na mesma transação. Se o método lançar um erro, tudo é desfeito. Nunca use `prisma.$transaction` direto.
- Para registrar uma operação sensível, o service de cada módulo chama `RegistroOperacaoService.registrar({ origem, operacao, entidade, idItem, valorAnterior? })` dentro de um método `@Transactional()`. Fora de uma transação ele se recusa a gravar.
- `operacao` e `entidade` são enums em `src/registro-operacao/operacao.ts`. Uma operação nova entra ali.
- O responsável é o usuário autenticado, lido de `ContextoRequisicao.usuarioId` (`src/common/contexto-requisicao.ts`), que o guard de autenticação preenche. Nunca vem do corpo da requisição. `origem` diz de quem é a operação: `Origem.Usuario` (toda ação feita por uma pessoa) exige o usuário no contexto e, sem ele, o `registrar` lança `ErroResponsavelAusente` (vira `500`, e o nome do erro aparece no log) em vez de gravar sem responsável; `Origem.Sistema` (tarefas automáticas, sem usuário) grava o responsável vazio, mesmo que haja usuário no contexto.
- `valorAnterior` nunca guarda dado pessoal. Na troca de e-mail de profissional ele fica vazio.
- A tabela `"RegistroOperacao"` é imutável: um trigger do banco rejeita `UPDATE`, `DELETE` e `TRUNCATE`, e o repository só insere (a documentação só exige registrar; se uma tarefa futura precisar consultar os registros, a leitura entra então, com limite). Não existe rota de edição nem de exclusão.
- O trigger está numa migration escrita à mão. Para criar uma migration assim: `npx prisma migrate dev --create-only --name <nome>`, escrever o SQL no arquivo gerado e rodar `npx prisma migrate dev`. O Prisma não toca em triggers e funções que não estão no `schema.prisma`.
- Em desenvolvimento, linhas de `"RegistroOperacao"` só saem com `npx prisma migrate reset` ou apagando o volume do banco (`docker compose down -v`), nunca por `DELETE`.

## Logs técnicos

- Usam o `Logger` do Nest e saem na saída padrão (`docker compose logs api`). Com `NODE_ENV=development`: texto colorido, níveis `log`, `warn`, `error`, `fatal`, `debug` e `verbose`. Com `production`: uma linha JSON por evento, níveis `log`, `warn`, `error` e `fatal`; erros vão para a saída de erro. Com `test` (ou sem `NODE_ENV`): texto, só os níveis de produção. A configuração fica em `src/common/logger.ts`.
- **Cada requisição** gera uma linha ao terminar, inclusive as barradas antes de chegar ao controller (login recusado, 401, 403, rota inexistente): método, caminho **sem a query string**, status, duração em ms, `requestId` e, quando há usuário autenticado, `usuarioId`. O nível segue o status: até 399 `log`, 400 a 499 `warn`, 500 em diante `error`. O `requestId` é gerado pela API e devolvido no cabeçalho `x-request-id`, para o front ou um usuário informar qual requisição falhou. Se a conexão for encerrada antes da resposta (o cliente desistiu ou o servidor a derrubou), sai uma linha `warn` "conexão encerrada antes da resposta", com os mesmos identificadores, `abortada: true` e a duração, mas sem status. O código está em `src/common/log-requisicao.ts`.
- Falhas inesperadas (500) são registradas pelo `FiltroExcecoes`, em `error`, no contexto `FiltroExcecoes`, com o `requestId`, o nome e o `code` do erro e as linhas `at …` da pilha (nunca a mensagem), logo antes da linha da requisição.
- Na subida e no encerramento: `Bootstrap` (porta), `PrismaService` (conexão aberta e fechada). Com o adaptador `pg` do Prisma 7 a conexão só abre na primeira consulta, então na subida o `PrismaService` faz um `SELECT 1`: com o banco inalcançável a API não sobe, em vez de subir e falhar na primeira requisição: registra uma linha `fatal` no contexto `Bootstrap`, só com o nome e o `code` do erro (nunca a mensagem nem a URL do banco), e encerra com código 1. A espera é de até 5 s depois de o Nest iniciar, o `connectionTimeoutMillis` configurado (no `pg` seria "sem limite"); porta fechada falha em poucos centésimos de segundo. Erros de configuração (variável de ambiente ausente ou inválida) são registrados pelo próprio Nest, com a lista das variáveis, e também encerram com código 1. O encerramento por `SIGTERM` (por exemplo, `docker compose stop`) fecha a conexão com o banco.
- Convenção nos services: `private readonly logger = new Logger(NomeDoService.name)` e um log de nível `log` depois de cada operação de negócio concluída, com os identificadores envolvidos. Dentro de uma transação, uma linha escrita antes do fim do método pode descrever algo que depois será desfeito: use `debug` nesses casos, como em `RegistroOperacaoService`.
- **Nunca registrar**: corpo da requisição, cabeçalhos, query string, senhas, tokens, nome, telefone ou e-mail. Registrar só identificadores (`id`). O `redact` do logger (`password`, `senha`, `token`, `authorization`, `email`, `nome`, `telefone`, `cookie`, `secret`, `apiKey` e similares, em qualquer nível do objeto; casa pelo nome do campo, não pelo valor) é uma rede de proteção para objetos passados ao logger, não uma licença para logar esses dados.
- Limites conhecidos: o `requestId` aparece na linha da requisição e na linha de falha do filtro (500); as demais linhas (por exemplo, as dos services) não o trazem e se ligam à requisição pelo horário. A retenção de 90 dias dos registros de erro depende de para onde a saída padrão for enviada, e a hospedagem ainda não foi decidida; o `docker compose` guarda os logs só enquanto o contêiner existir.

## Erros e validação

- **Formato único** de toda resposta de erro (`src/common/erros/`): `{ statusCode, codigo, message, requestId, erros? }`. `codigo` é o código `MSGE-nn` da documentação ou um código técnico; `message` é o texto exato da documentação; `requestId` é o mesmo do cabeçalho `x-request-id`; `erros` só aparece na validação, um item por campo: `{ campo, codigo, message }`. O `codigo` e a `message` do topo são os do primeiro item.
- **Quem produz o erro**: o service lança `new ErroDeNegocio(Mensagens.MSGE_05)`; o catálogo (`src/common/mensagens/mensagens.ts`) tem as 49 mensagens do Cap. 5, com código, status HTTP e texto exatos, e funções para as que têm variável (`Mensagens.MSGE_40(minutos)`, `Mensagens.MSGE_09(dia, abertura, fechamento)`). O catálogo foi gerado a partir da tabela do Cap. 5 e conferido nela (49 de 49); se o Cap. 5 mudar, gerar de novo e conferir.
- **Pesquisa sem resultado e mensagens de sucesso**: a API **nunca** lança MSGE-12, 18, 23 e 27: pesquisa sem resultado é `200` com lista vazia e o front exibe a mensagem (as quatro ficam no catálogo, com `404`, só como referência do texto). As mensagens de sucesso (MSGS) também são exibidas pelo front; a API responde `200` ou `204` sem a mensagem. Decisão de 01/12/2026.
- **Quem formata**: o filtro global `FiltroExcecoes` pega tudo (erros de negócio, do Nest, JSON malformado e falhas inesperadas) e responde no formato único. O texto da resposta vem sempre do catálogo, nunca da exceção original, então nenhum detalhe interno vaza. Falha inesperada vira `500` com `ERRO_INTERNO`; o filtro registra só os `5xx`, com o `requestId` (os `4xx` já saem na linha da requisição). O log de qualquer exceção leva só o nome, o `code` (quando é texto) e as linhas `at …` da pilha, nunca a mensagem, porque ela pode trazer valores dos dados, como e-mail ou token; a mensagem é retirada da pilha antes de as linhas serem filtradas, para que uma mensagem com uma linha parecida com `    at …` também não passe. O status só é aproveitado de `HttpException`: o adaptador do Nest já converte os erros do leitor de corpo e da URL (JSON malformado, corpo acima do limite, charset ou codificação não suportados, percent-encoding inválido) em `HttpException` antes de o filtro rodar. Qualquer outro objeto com `status` ou `statusCode`, como um erro de biblioteca (`jose`, Supabase), vira `500` `ERRO_INTERNO`, para um `401` de fora não se passar por sessão expirada: quem chama a biblioteca precisa traduzir o erro dela para `ErroDeNegocio` ou `HttpException`.
- **Status por mensagem**: `400` campo inválido, `409` valor repetido, `422` regra de negócio recusada, `401` credenciais (MSGE-39) e sessão (MSGE-48), `403` sem permissão ou acesso inativo (MSGE-47, 49), `429` bloqueio por tentativas (MSGE-40). Nunca `401` para erro que não seja de sessão ou de login, porque o front pode tratar qualquer `401` como sessão perdida. Sem token, token inválido ou expirado: `401` com a MSGE-48.
- **Códigos técnicos** (a documentação não tem mensagem para esses casos; os textos são provisórios, até o Samuel documentar): `ERRO_INTERNO` (500), `SERVICO_INDISPONIVEL` (503, serviço de autenticação sem resposta, com o mesmo texto do `ERRO_INTERNO`), `TROCA_DE_SENHA_PENDENTE` (403, troca de senha obrigatória ainda não feita), `NAO_ENCONTRADO` (404, rota ou recurso), `REQUISICAO_INVALIDA` (400, por exemplo JSON malformado), `CAMPO_INVALIDO` e `CAMPO_NAO_PERMITIDO` (validação).
- **Os repositories traduzem os erros do banco** (por exemplo, valor repetido) para `ErroDeNegocio`. Um erro do banco que chegue ao filtro sem tradução é tratado como `500`.
- **Validação de entrada**: `ValidationPipe` global (`src/common/validacao.ts`) com `whitelist` e `forbidNonWhitelisted` (propriedade desconhecida é erro), `transform` e `stopAtFirstError` (um erro por campo). O DTO aponta para o **código** da mensagem, e o pipe resolve o texto: `@IsNotEmpty({ message: msge('MSGE-01') })`. O `msge` (`src/common/mensagens/mensagens.ts`) só aceita os códigos das 43 mensagens fixas do catálogo: um código com erro de digitação, inexistente ou de mensagem com variável não compila (o editor também completa os códigos). Mensagens com variável (MSGE-09, 10, 11, 34, 35 e 40) não servem para DTO; saem do service, por `ErroDeNegocio`. Se um código inexistente chegar ao pipe por outro caminho, ele sai como `CAMPO_INVALIDO`, e um campo sem condições registradas também. Campos numéricos vindos da query string chegam como texto: use `@Type(() => Number)` no DTO. O corpo JSON é estrito (`"50"` não vira número). Nenhum DTO deixa a mensagem padrão do class-validator, que está em inglês: o pipe a troca por `CAMPO_INVALIDO`.
- **Configuração da aplicação** em um lugar só: `configurarApp` (`src/common/configurar-app.ts`), usada pelo `main.ts`. O middleware que abre o contexto da requisição (e gera o `requestId`) é montado ali, antes do leitor de corpo; montado pelo módulo, ele rodaria depois, e um JSON malformado sairia sem `requestId` e sem linha de log.

## Documentação da API (Swagger)

- Interface em `/docs` e contrato em JSON em `/docs/json`, **só com `NODE_ENV=development`**; em qualquer outro valor (`production`, `test`) as duas respondem `404`, de modo que uma hospedagem que esqueça de definir a variável não publica o contrato da API. Código em `src/common/documentacao.ts`.
- **Todo controller novo** leva `@ApiTags('nome')`, `@ApiErros()` (descreve uma vez as respostas de erro no formato único) e `@ApiBearerAuth()` quando a rota é autenticada. Respostas de sucesso: `@ApiOkResponse({ type: X })` ou `@ApiCreatedResponse({ type: X })`.
- **Todo campo de DTO** leva `@ApiProperty()` (ou `@ApiPropertyOptional()`), com `minimum`, `maximum` e `type` quando houver regra de validação equivalente, e `type: () => OutroDto` em campo aninhado. É explícito de propósito: o plugin do Swagger para o CLI do Nest **não funciona** em pasta com acento no caminho (no Windows, como `...\Área de Trabalho\...`): ele gera um `import` corrompido (`Á` vira `/u00C1`) e a API compilada não sobe. Para usar o plugin, o repositório precisa estar em um caminho só com ASCII em todas as máquinas da equipe; nesse caso, ligar o plugin em `nest-cli.json` e tirar os `@ApiProperty` repetidos.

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
├─ instalacao/             comando que instala o Administrador (fora da API HTTP)
└─ <modulo>/               um por área: clientes, planos-assinatura [a criar]
```

## Camadas (RNF-13)

Cada módulo de negócio tem `<modulo>.module.ts`, `<modulo>.controller.ts`, `<modulo>.service.ts`, `<modulo>.repository.ts` e a pasta `dto/`.

- **Controller**: recebe a requisição, valida a entrada (DTO com `class-validator`) e aplica o guard de perfil. Não tem regra de negócio.
- **Service**: concentra as regras de negócio (RN-xx), usa as mensagens da documentação e chama o registro de operações nas operações sensíveis.
- **Repository**: única camada que acessa o banco. Não há SQL nem acesso ao banco fora dos repositories.

## Convenções

- Domínio em português, sem acento nos identificadores (`Profissional`, `fimVigencia`, `/profissionais`); vocabulário técnico em inglês (`Controller`, `Service`, `Repository`, `Module`, `Guard`, `Dto`).
- Arquivos em kebab-case; imports relativos terminam em `.js` (projeto ESM).
- Comentário só para explicar, em poucas palavras, o que uma função ou variável faz; nunca cita requisitos, regras de negócio ou tarefas. Uma explicação maior vai para este README, não para o código.
- Nunca há valor sensível no código; a configuração sensível vem de variável de ambiente.
