# repositories/ — a camada que a trilha ARQ povoou

Antes da trilha ARQ esta pasta estava vazia, e o SQL morava nos
services, misturando "decidir" com "buscar". A trilha desfez essa
mistura.

Cada recurso tem um arquivo aqui com **duas coisas**:

1. A **interface** (o *port*): `PatientsRepository`,
   `EncountersRepository`, `MedicationsRepository` — o contrato
   que o service enxerga. É assíncrona (Promise) para servir tanto
   ao better-sqlite3 quanto ao Prisma.
2. A **implementação** (o *adapter*): hoje `PrismaPatientsRepository`
   etc. (trilha ORM). Na trilha ARQ eram `SqlitePatientsRepository`
   etc., com better-sqlite3 — essa versão vive no histórico do git.
   A tradução de formato (ex.: `active` 0/1 -> boolean) mora aqui.

Cada arquivo termina exportando a instância usada pelo sistema
(`patientsRepository` etc.), tipada pelo port.

A instância única do Prisma Client mora em `src/database.ts` — FORA
desta pasta de propósito: é lá que a régua vigia. (Dentro de
repositories/ ela ficaria fora do alcance da regra — achado O1.)
`ids.ts` traduz ids inválidos para "não existe" na fronteira.

Na trilha ORM, cada adapter SQLite foi trocado pelo gêmeo em Prisma —
e a prova de que a arquitetura funcionou é o service **não ter
percebido a troca**: no ORM-3/4, `git diff` vazio em `src/services/`.
(Depois, a tarefa R1 mudou o contrato de Patient DE PROPÓSITO —
`DuplicateNationalIdError` — e aí sim o service mudou.)

A fronteira é permanente: o ARQ-6 acrescentou ao
`.dependency-cruiser.cjs` a regra `so-repositories-importam-o-driver`.
