# Front-end BarberMais

Painel administrativo da BarberMais em **Next.js (App Router)**, React e TypeScript, como definido na documentação (Next.js no front, NestJS no back, Supabase só para o login). O visual e o comportamento seguem os protótipos do Cap. 5 e as figuras 19 a 22 (login, troca de senha e painel).

Telas: login, troca de senha (obrigatória no primeiro acesso), painel inicial por perfil, Manter Profissionais (RF-01), Manter Clientes (RF-02), Manter Serviços (RF-03), Manter Planos de Assinatura (RF-04) e Manter Dados da Barbearia (RF-05). Todas falam com a API da pasta `api/`.

## Rodar em desenvolvimento

Precisa do Node.js 20.9 ou mais novo (o projeto usa o 24, como a API) e da API no ar.

```bash
cd web
cp .env.example .env.local    # e preencha os valores
npm install
npm run dev                   # http://localhost:3001
```

`.env.local`:

| Variável | Valor |
|---|---|
| `NEXT_PUBLIC_API_URL` | Endereço da API, sem barra no fim (`http://localhost:3000`) |
| `NEXT_PUBLIC_SUPABASE_URL` | URL do projeto Supabase (a mesma `SUPABASE_URL` da API) |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Chave **publicável** do Supabase (`sb_publishable_...`) |

Nunca coloque a chave secreta (`sb_secret_...`) aqui: as variáveis `NEXT_PUBLIC_*` vão para o navegador. A chave secreta fica só no `.env` da API.

### O que a API precisa para aceitar o front

No `api/.env`, libere a origem do front no CORS (a API recusa qualquer origem não listada):

```
CORS_ORIGENS=http://localhost:3001
```

E crie o Administrador uma vez (`npm run instalar:administrador`, veja `api/README.md`). Esse é o login do primeiro acesso.

## Como o front usa a API

- **Login**: `POST /auth/login` devolve a sessão do Supabase, que o front guarda com o `@supabase/supabase-js` só para renovar o token sozinho (a API diz que a renovação é feita pelo front direto no Supabase). Em seguida, `GET /auth/eu` traz o nome, os perfis e se a troca de senha está pendente.
- **Toda requisição** leva `Authorization: Bearer <token>` (`src/lib/http.ts`). As respostas de erro seguem o formato único da API (`{ statusCode, codigo, message, requestId, erros? }`): a tela mostra o `message` e destaca os campos de `erros[].campo`.
- **Casos tratados para qualquer tela**: `401` (sessão expirada, inclusive depois de 8 horas) volta para o login com a MSGE-48; `403` `MSGE-49` (acesso inativo) também; `403` `MSGE-54` leva à troca de senha obrigatória. `503` `MSGE-57` (serviço de autenticação fora do ar) só mostra a mensagem e deixa tentar de novo, sem deslogar.
- **Registro não encontrado** (`404` `MSGE-56`): a tela volta para a listagem, recarrega e mostra a mensagem.
- **Troca de senha**: o Supabase encerra as sessões quando a senha muda, então o front entra de novo com a senha nova logo depois do `204`. A senha nova tem de 8 a 64 caracteres e até 72 bytes. A senha atual errada conta no mesmo bloqueio do login (`429` `MSGE-40`), sem deslogar.
- **Saída**: se `POST /auth/sair` falhar (por exemplo, `503`), o front avisa e mantém a sessão, para o usuário tentar de novo.
- **Profissionais**: a edição manda os dados e os `horarios` juntos, num único `PUT /profissionais/:id`. Os horários são de 15 em 15 minutos e são conferidos dia a dia, na ordem da API (MSGE-08, 50, 09, 10 e 11). O Administrador pode se cadastrar como profissional ("Sou eu (Administrador)", sem e-mail e senha). No cadastro dele, o e-mail fica desabilitado e o botão Redefinir senha não aparece (MSGE-51).
- **Serviços**: a confirmação de inativar (MSGC-08) busca o `GET /servicos/:id` na hora, para usar o `planosAtivos` atualizado.
- **Planos**: no cadastro, só os serviços ativos aparecem; na alteração, um serviço inativo que já está no plano pode ficar ou sair. A periodicidade é sempre "Mensal" e não é enviada.
- **Barbearia**: horário vazio é MSGE-34; fora de `HH:MM` ou da grade de 15 minutos é MSGE-53. Reduzir o horário com profissional atendendo fora dele é recusado pela API com MSGE-58.
- **Mensagens**: as de sucesso (MSGS), de confirmação (MSGC) e de pesquisa sem resultado ficam no front (`src/lib/mensagens.ts`), como a API pede; as de erro vêm da API, com o texto da documentação. As telas também conferem os campos antes de enviar, na mesma ordem dos protótipos.
- **Perfis** (item 4.4): o Administrador consulta e altera tudo; o Profissional só consulta, exceto em clientes, onde inclui e altera (bloquear, liberar e excluir são do Administrador). O front só esconde os comandos; quem garante é a API (`403` `MSGE-47`).
- **Identificadores**: os registros usam o `id` (UUID) nas rotas e mostram o `codigo` sequencial na tela.

## Estrutura

```
src/
├─ app/                    rotas do Next.js (App Router)
│  ├─ login/               tela de login (pública)
│  └─ (painel)/            área restrita: confere a sessão antes de abrir qualquer tela
│     ├─ painel/  trocar-senha/  profissionais/  clientes/  servicos/  planos/  barbearia/
├─ features/               telas, uma pasta por módulo (lista, formulário e confirmações)
├─ components/             cabeçalho, mensagem, confirmação, barra de pesquisa, título
├─ hooks/                  listagem com pesquisa e erros de formulário
├─ services/               uma função por rota da API, por módulo
├─ lib/                    cliente HTTP, sessão (Supabase), tipos, mensagens, formatos, permissões
└─ contexts/               usuário autenticado
```

As camadas seguem a mesma ideia da API (RNF-13): a tela (`features/`) não chama `fetch`; ela usa os `services/`, que usam o `lib/http.ts`.

## Comandos

| Comando | O que faz |
|---|---|
| `npm run dev` | Sobe em desenvolvimento na porta 3001 |
| `npm run build` | Gera o build de produção |
| `npm run start` | Sobe o build de produção na porta 3001 |
| `npm run typecheck` | Confere os tipos com o TypeScript |

## Docker (RNF-14)

O `Dockerfile` gera uma imagem enxuta (saída `standalone` do Next.js), que sobe na porta 3001. As variáveis `NEXT_PUBLIC_*` entram como argumentos de build, porque são embutidas no build: se mudar alguma, construa a imagem de novo.

O jeito mais simples é o `docker-compose.yml` da raiz do repositório, que sobe banco, API e painel juntos ([Como rodar](../README.md#como-rodar)). Ele lê as três variáveis do `.env` da raiz (modelo em `.env.example`, na raiz) e só sobe o painel depois que a API fica saudável. Na raiz:

```bash
cp .env.example .env           # e preencha os valores
docker compose up -d --build   # http://localhost:3001
```

Para construir só a imagem do painel, sem o Compose:

```bash
docker build -t barbermais-web \
  --build-arg NEXT_PUBLIC_API_URL=http://localhost:3000 \
  --build-arg NEXT_PUBLIC_SUPABASE_URL=https://<projeto>.supabase.co \
  --build-arg NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_... .
docker run -p 3001:3001 barbermais-web
```

Como essas variáveis vão para o navegador, use só a chave publicável. A chave secreta do Supabase nunca entra no build, no `.env.local`, no `.env` da raiz nem nos `.env.example`.
