# :package: Entrega Final

## :computer: Como executar o projeto

**Pré-requisitos:** Node.js 22.12 ou superior e npm. O banco SQLite é criado localmente pelo backend.

1. Clone o repositório e entre na pasta do projeto.
2. Configure e inicie o backend:

   ```bash
   cd backend
   npm install
   cp .env.example .env
   npm run seed
   npm run dev
   ```

   O backend ficará disponível em `http://localhost:3000`. A documentação da API fica em `http://localhost:3000/docs`.


    `npm run seed` carrega dados de exemplo e as contas de demonstração. Esse comando apaga os dados locais existentes e recria a base de demonstração.

3. Em outro terminal, instale as dependências e inicie o frontend:

   ```bash
   cd frontend
   npm install
   cp .env.example .env
   npm run dev
   ```

   Acesse o endereço informado pelo Vite.


## :key: Credenciais de acesso para teste

As credenciais abaixo são criadas pelo seed. Todas usam a senha `Senha123!`.

| Papel | E-mail |
| --- | --- |
| Usuário | `usuario1@achadex.com` |
| Administrador | `admin@achadex.com` |
| Superadministrador | `superadmin@achadex.com` |

## :robot: Uso de ferramentas de Inteligência Artificial

Sim. Cada integrante utilizou a CLI de sua preferência, entre Codex e Gemini. As ferramentas auxiliaram principalmente na identificação e correção de bugs visuais no frontend e na implementação de endpoints mais simples de CRUD.

## :construction: Maiores dificuldades encontradas

As principais dificuldades foram definir as regras de domínio, coordenar o trabalho em equipe e desenvolver o sistema de notificações integrado aos eventos da aplicação.

## :warning: Limitações conhecidas

- Fluxo de esqueci senha.
- Algumas validações de formato de entradas de form direto no frontend. Como horário de atendimento na criação de um prédio.
- Mensagens de erros mais amigáveis e específicas no frontend. Como quando um número de telefone fora do formato tenta ser cadastrado.


<!-- kit:fim-secoes-genericas -->

## :desktop_computer: Tecnologias e frameworks utilizados

**Frontend:**

Vue 3, TypeScript, Vite, Vuetify, Pinia, Vue Router, Axios e Material Design Icons.

**Backend:**

Node.js, TypeScript, Express, TypeORM, SQLite, class-validator, Multer e Swagger.


## :shipit: Operações implementadas para cada entidade da aplicação

| Entidade | Criação | Leitura | Atualização | Remoção |
| --- | --- | --- | --- | --- |
| Usuários e administradores | X | X | X | X |
| Itens e fotos | X | X | X | X |
| Prédios | X | X | X | X |
| Categorias | X | X | X | X |
| Relatos de perda | X | X | X | X |
| Entregas (handovers) | X | X |  |  |
| Regras de destinação | X | X | X | X |
| Destinações | X | X |  |  |
| Notificações | X | X | X |  |


## :neckbeard: Rotas da API REST utilizadas

Todas as rotas abaixo usam o prefixo `/api/v1`.

| Método HTTP | URL |
| --- | --- |
| POST | `/auth/register` |
| POST | `/auth/login` |
| POST | `/uploads` |
| GET | `/media/:filename` |
| GET, PATCH | `/users/me` |
| GET | `/items` |
| GET | `/items/:id` |
| POST, GET | `/admin/items` |
| GET | `/admin/items/:id` |
| GET | `/admin/items/:id/possible-owners` |
| PATCH, DELETE | `/admin/items/:id` |
| GET, POST | `/buildings` |
| GET, PATCH, DELETE | `/buildings/:id` |
| GET, POST | `/categories` |
| PATCH, DELETE | `/categories/:id` |
| POST | `/lost-reports` |
| GET | `/lost-reports/mine` |
| GET, PATCH | `/lost-reports/:id` |
| POST | `/lost-reports/:id/cancel` |
| GET | `/lost-reports/:id/suggestions` |
| POST | `/lost-reports/:id/suggestions/:itemId/confirm` |
| GET | `/admin/lost-reports` |
| GET | `/admin/lost-reports/:id` |
| POST | `/admin/lost-reports/:id/resolve` |
| GET | `/notifications` |
| GET | `/notifications/unread-count` |
| PATCH | `/notifications/read-all` |
| PATCH | `/notifications/:id/read` |
| POST | `/handovers` |
| GET | `/handovers` |
| GET | `/handovers/mine` |
| GET | `/handovers/:id` |
| GET, POST | `/disposition-rules` |
| GET, PATCH, DELETE | `/disposition-rules/:id` |
| POST, GET | `/dispositions` |
| GET | `/dispositions/:id` |
| GET, POST | `/admins` |
| GET, DELETE | `/admins/:id` |
| POST | `/jobs/disposition-eligibility` |
| GET | `/health` |

