# prisma/ — a pasta que a trilha ORM vai povoar

O Prisma já está instalado (`prisma` + `@prisma/client`), mas o
`schema.prisma` é tarefa sua (TODO ORM-1..2):

1. `npx prisma init --datasource-provider sqlite` (ajuste o
   `DATABASE_URL` no `.env` — veja `.env.example`).
2. `npx prisma db pull` — o Prisma lê o banco existente e escreve
   os models. Repare: ele fala `snake_case`, como o banco.
3. Renomeie models e campos para o padrão da API com `@@map` /
   `@map` (ex.: model `Patient` ↦ tabela `patients`,
   campo `birthDate` ↦ coluna `birth_date`).
4. `npx prisma generate` e reimplemente os repositories mantendo
   a MESMA interface — o service não pode perceber a troca.
5. Marque a baseline de migrations conforme visto em aula; a
   partir daí vale o invariante OP-1 (esquema só muda por
   migration — a tabela `users` da trilha AUTH nasce assim).

## Como a baseline foi feita (ORM-5)

    npx prisma migrate diff --from-empty       --to-schema-datamodel prisma/schema.prisma --script       > prisma/migrations/0_init/migration.sql
    npx prisma migrate resolve --applied 0_init   # registra, NÃO executa

`npm run db:reset` agora é `prisma migrate reset --force`: recria o
banco pelas migrations e roda o seed (`database/seed.sql`, via
`migrations.seed` do `prisma.config.ts`). O antigo
`scripts/reset-db.ts` (better-sqlite3 + schema.sql) foi aposentado.

Atenção: o `0_init` contém `Pragma writable_schema` — é como o Prisma
recria o índice interno `sqlite_autoindex_patients_1` (o UNIQUE do
CNS). Foi ensaiado do zero numa cópia antes de ir para o projeto.

Consequência (achado O3 da revisão): num banco ANTIGO apenas marcado
com `resolve --applied`, esse índice é implícito (do `UNIQUE` inline e
impossível de dropar); num banco criado do zero pelo `0_init`, é
explícito. Para não existirem dois "mesmos" bancos diferentes, **todo
ambiente passa por `npm run db:reset`** — nenhum banco legado fica
para trás (o deste projeto já foi recriado assim).
