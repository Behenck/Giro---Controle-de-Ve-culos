# Veículos

Controle de veículos: abastecimentos, médias, manutenção, relatórios e integração com IA (MCP).
Um único projeto Next.js com Postgres.

## Deploy no Coolify

1. Suba esta pasta para um repositório Git (GitHub, GitLab…).
2. No Coolify, crie um projeto e adicione um banco **PostgreSQL**. Copie a **Postgres URL (internal)**.
3. No mesmo projeto, adicione o repositório como aplicação, com **Build Pack: Dockerfile** e porta **3000**.
4. Em *Environment Variables* da aplicação, defina:
   - `DATABASE_URL`: a URL copiada no passo 2
   - `APP_PASSWORD`: a senha de entrada, com 8 caracteres ou mais
5. Em *Domains*, use `https://seu-dominio` (com o DNS apontado para o servidor). Depois, faça o deploy.
6. No banco, abra *Backups* e agende uma cópia diária.

As tabelas são criadas sozinhas quando a aplicação sobe.

## Rodar no computador

```sh
docker run -d --name veiculos-db -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=veiculos -p 5432:5432 postgres:16-alpine
cp .env.example .env    # preencha APP_PASSWORD
npm install
npm run dev             # http://localhost:3000
npm test                # regras de média, lembretes e números
```

Para ver o sistema preenchido com os dados do protótipo (**apaga os veículos do banco**):

```sh
docker exec -i veiculos-db psql -U postgres veiculos < db/demo.sql
```

## Onde fica cada coisa

- `lib/calc.ts`: regras (média, situação dos lembretes, formatos)
- `lib/db.ts`: conexão e tabelas; para mudar o banco, acrescente um item em `MIGRACOES`
- `lib/dados.ts`: leitura, validação e gravação, usadas pelas telas e pela IA
- `lib/mcp.ts`: ferramentas da IA, servidas em `/mcp`
- `app/actions.ts`: ações dos formulários
