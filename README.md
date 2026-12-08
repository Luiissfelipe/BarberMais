# BarberMais

Sistema web de agendamento e gestão de agenda para uma barbearia de pequeno porte, com um único estabelecimento. Hoje a barbearia controla a agenda à mão, por anotações e mensagens no WhatsApp. O objetivo é reduzir o tempo gasto com esse atendimento, as faltas de clientes e os horários ociosos. Projeto da disciplina de Fábrica de Software do curso de Tecnologia em Sistemas para Internet da Universidade Estadual de Goiás (UEG), Unidade Goianésia, 2026.

O repositório tem duas aplicações:

| Pasta                   | O que é                                                               | Tecnologia                                     |
| ----------------------- | --------------------------------------------------------------------- | ---------------------------------------------- |
| [`api/`](api/README.md) | API REST com as regras de negócio                                     | NestJS 12, Node.js 24, PostgreSQL 18, Prisma 7 |
| [`web/`](web/README.md) | Painel administrativo, usado pelo Administrador e pelos profissionais | Next.js 16, React, TypeScript                  |

O Supabase é usado só para a autenticação. Os demais dados ficam no PostgreSQL da API.

## O que está pronto

Esta versão entrega o escopo do semestre: a base do projeto e os requisitos abaixo, na API e no painel.

| Requisito | Funcionalidade                                                                                                 |
| --------- | -------------------------------------------------------------------------------------------------------------- |
| RF-13     | Login, sessão de 8 horas, troca de senha (obrigatória no primeiro acesso) e bloqueio após 5 tentativas erradas |
| RF-05     | Endereço, horário de funcionamento e prévia do site da barbearia                                               |
| RF-03     | Serviços, com duração e preço                                                                                  |
| RF-01     | Profissionais, com horários de atendimento e acesso ao painel                                                  |
| RF-02     | Clientes, com bloqueio e exclusão com anonimização                                                             |
| RF-04     | Planos de assinatura mensais e os serviços inclusos                                                            |

Ficam para depois os requisitos RF-06 a RF-12: assinaturas dos clientes, agenda, agendamento (pelo site e pelo painel, com as notificações por WhatsApp), lista de espera, registro de atendimento e pagamento, relatórios e dashboard. Os testes automatizados também ficam para depois.

## Como rodar

Precisa do Docker com Compose 2.20 ou mais novo e de um projeto no Supabase.

1. **Configuração da API** (em `api/`): copie `.env.example` para `.env` e preencha os valores. Para liberar o painel, defina `CORS_ORIGENS=http://localhost:3001`. A configuração do Supabase está no [README da API](api/README.md#configurar-o-supabase).
2. **Configuração do painel** (na raiz): copie `.env.example` para `.env` e preencha a URL da API, a URL do Supabase e a chave publicável. A URL da API é o endereço que o navegador acessa, com a porta do `PORT` (`http://localhost:3000` no exemplo). Esses valores entram no build do painel: se mudar algum, suba de novo com `--build`.
3. **Subir**: na raiz, rode `docker compose up -d --build`. O comando sobe o PostgreSQL 18, aplica as migrations, sobe a API na porta definida em `PORT` (3000 no exemplo) e o painel em `http://localhost:3001`.
4. **Administrador**: a conta do Administrador não tem tela de cadastro e é criada uma vez, na instalação. Siga [Instalar o Administrador](api/README.md#instalar-o-administrador).

Para desenvolver sem Docker, com o Node.js 24, os passos estão no [README da API](api/README.md#rodar-sem-docker-desenvolvimento) e no [README do painel](web/README.md#rodar-em-desenvolvimento).

Os arquivos `.env` e `.env.local` não vão para o git. A chave secreta do Supabase fica só no `api/.env`, nunca no `.env` da raiz nem no painel.

## Comandos

| Onde   | Comando                          | O que faz                                                                                                      |
| ------ | -------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| raiz   | `docker compose up -d --build`   | Sobe banco, migrations, API e painel                                                                           |
| raiz   | `docker compose down`            | Para tudo e mantém os dados (`down -v` apaga o banco)                                                          |
| `api/` | `docker compose up -d --build`   | Sobe só banco, migrations e API                                                                                |
| `api/` | `npm run start:dev`              | API em desenvolvimento, sem Docker (passos no [README da API](api/README.md#rodar-sem-docker-desenvolvimento)) |
| `api/` | `npm run build`                  | Compila a API                                                                                                  |
| `api/` | `npm run lint`                   | Lint com checagem de tipos                                                                                     |
| `api/` | `npm run instalar:administrador` | Cria a conta do Administrador                                                                                  |
| `web/` | `npm run dev`                    | Painel em desenvolvimento, na porta 3001                                                                       |
| `web/` | `npm run build`                  | Build de produção do painel                                                                                    |
| `web/` | `npm run typecheck`              | Checagem de tipos do painel                                                                                    |

## Arquitetura

- **Camadas na API:** o controller recebe e valida a entrada, o service concentra as regras de negócio e o repository é a única camada que acessa o banco.
- **Camadas no painel:** a tela não chama a API diretamente. Ela usa os serviços de cada módulo, que passam por um cliente HTTP único.
- **Erros:** todo erro da API sai num formato único, `{ statusCode, codigo, message, requestId, erros? }`. As mensagens seguem o texto da documentação do projeto.
- **Perfis:** o Administrador altera tudo. O Profissional consulta e, em clientes, também inclui e altera. O painel esconde os comandos que o perfil não pode usar, mas quem garante a regra é a API.
- **Operações sensíveis:** ficam registradas com usuário, data e hora, operação e item afetado.
- **Identificadores:** todo registro tem um `id` UUID v7 gerado pelo banco. Profissionais, clientes, serviços e planos também têm um `codigo` sequencial, só para exibição e pesquisa.

Mais detalhes:

- [`api/documentacao/modulos.md`](api/documentacao/modulos.md): regras de cada módulo e de cada rota.
- [`api/documentacao/erros-e-logs.md`](api/documentacao/erros-e-logs.md): erros, logs, transações e Swagger.
- [`api/documentacao/operacao.md`](api/documentacao/operacao.md): Docker, banco, Supabase e backup.
- [`web/README.md`](web/README.md): como o painel usa a API.
- `documentacao/`, na branch `main`: a documentação do projeto compilada (requisitos, protótipos, modelagem e arquitetura) e as figuras.

## Como contribuir

- **Branches:** a `main` recebe só versões validadas com o cliente, e a `develop` é a de integração. Cada mudança sai da `develop` numa branch com prefixo e requisito, por exemplo `feat/rf-02-manter-clientes` ou `fix/...`. As branches do painel levam o sufixo `-front`.
- **Commits:** Conventional Commits em inglês, no imperativo e em minúsculas, por exemplo `feat(clientes): add the client deletion`. Cada commit traz uma mudança lógica.
- **Pull requests:** sempre para a `develop`, revisados por outro integrante e integrados com "Create a merge commit". No fim de cada sprint, depois da validação com o cliente, a `develop` sobe para a `main` por PR.
- **Segredos:** nunca entram no repositório. Toda configuração sensível é variável de ambiente.

## Equipe

- Caio Campos Justino: design visual e front-end
- Luís Felipe Morais: gestão do projeto e desenvolvimento full-stack
- Samuel Gomes dos Santos: documentação

Orientador: Prof. Vanderlei Sousa.

## Licença

[MIT](LICENSE).
