# repositories/ — a camada que a trilha ARQ povoou

Antes da trilha ARQ esta pasta estava vazia, e o SQL morava nos
services, misturando "decidir" com "buscar". A trilha desfez essa
mistura.

Cada recurso tem um arquivo aqui com **duas coisas**:

1. A **interface** (o *port*): `PatientsRepository`,
   `EncountersRepository`, `MedicationsRepository` — o contrato
   que o service enxerga. É assíncrona (Promise) para servir tanto
   ao better-sqlite3 quanto ao Prisma.
2. A **implementação SQLite** (o *adapter*):
   `SqlitePatientsRepository` etc. — o único lugar do sistema que
   pode importar `src/database`. A tradução snake_case -> camelCase
   mora aqui, junto com o SQL.

Cada arquivo termina exportando a instância usada pelo sistema
(`patientsRepository` etc.), tipada pelo port.

Na trilha ORM, cada adapter ganha um irmão gêmeo em Prisma — e a
prova de que a arquitetura funcionou é o service **não perceber a
troca** (muda só a linha da instância).

A fronteira é permanente: o ARQ-6 acrescentou ao
`.dependency-cruiser.cjs` a regra `so-repositories-importam-o-driver`.
