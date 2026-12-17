# Mini-Prontuário T3

Projeto-fio do **Tópico 3 — Arquiteturas em Camadas, ORM e Autenticação**
(TEC.1052 · Programação para Internet II · ADS/IFPI).

Ele chega **funcionando de ponta a ponta** no estado em que o Tópico 2
terminou — camadas Route/Controller/Service, hierarquia de erros,
validação Zod, upload de foto — e já **evoluído** com o recurso de
prescrições (MedicationRequest). O Tópico 3 o transforma três vezes:

| Trilha | O que muda | O que NÃO pode mudar |
|---|---|---|
| **ARQ** | Nasce a camada Repository (ports & adapters); as 2 violações plantadas da Regra da Dependência são corrigidas | O comportamento da API (os testes são a prova) |
| **ORM** | better-sqlite3 sai, Prisma entra — atrás da mesma interface | A interface dos repositories e o comportamento |
| **AUTH** | Identidade (argon2 + JWT), papéis e a matriz de permissões | Tudo que já passava continua passando — e os ataques passam a falhar |

## Suba em 4 comandos

```bash
npm install
cp .env.example .env # DATABASE_URL (Prisma) e JWT_SECRET — o .env nunca é commitado
npm run db:reset     # cria database/prontuario.db pelas migrations do Prisma + seed
npm run dev          # http://localhost:3000
```

Desde a trilha ORM o banco é criado por `prisma migrate reset` (migrations
em `prisma/migrations/`), e o `db:reset` também gera o Prisma Client. Sem
o `.env`, nada sobe: o Prisma não acha o `DATABASE_URL`.

A interface completa está em `http://localhost:3000` (ela é **fora do
escopo** de todas as tarefas — mas leia o código dela: é a revisão viva
do Tópico 1). Os testes manuais de API estão em `requests.http`.

## Os comandos que importam

| Comando | O que faz |
|---|---|
| `npm run dev` | Sobe o servidor com recarga automática |
| `npm run db:reset` | Recria o banco com o seed |
| `npm run check` | Tipos (`tsc --noEmit`) |
| `npm run arch` | Regras de arquitetura (dependency-cruiser) |
| `npm run test` | Testes de API (servidor real, porta efêmera) |
| `npm run gate` | **Tudo acima, na ordem. É o "Done when" de qualquer tarefa.** |

> **O gate chega com UMA luz vermelha — de propósito.**
> `npm run arch` acusa **2 violações plantadas** da Regra da
> Dependência. Encontrá-las é exercício do Encontro 1; corrigi-las é
> parte da trilha ARQ. Todas as outras checagens chegam verdes — e o
> seu trabalho é **mantê-las verdes** enquanto o vermelho vira verde.

## O mapa do território

```
mini-prontuario-t3/
├── AGENTS.md                ← regras do projeto (humanos E agentes leem)
├── CLAUDE.md                ← 2 linhas: aponta para AGENTS + INVARIANTES
├── INVARIANTES.md           ← o que nunca pode quebrar (com enforcement)
├── gate.sh                  ← o portão: tipos + arquitetura + testes + segredos
├── .dependency-cruiser.cjs  ← as regras de camada, executáveis
├── requests.http            ← testes manuais (inclui os ATAQUES da trilha AUTH)
├── database/                ← schema.sql + seed.sql (vira histórico na trilha ORM)
├── prisma/                  ← schema.prisma + migrations/ (trilha ORM; ver LEIA-ME)
├── docs/
│   ├── code_review.md       ← roteiro da revisão adversarial
│   └── adr/0000-template.md ← modelo de ADR (nível 3 da atividade)
├── src/
│   ├── app.ts               ← montagem (testável) · server.ts só liga
│   ├── routes/              ← só roteiam        ┐
│   ├── controllers/         ← só traduzem HTTP  │ A Regra da
│   ├── services/            ← decidem           │ Dependência
│   ├── repositories/        ← ports + adapters  ┘ aponta p/ dentro
│   ├── errors/ · middlewares/ · validation/
│   └── database.ts          ← Prisma Client (só repositories o importam)
├── tests/
│   ├── api.smoke.test.ts    ← a definição executável de "sem quebrar"
│   └── auth.attacks.test.ts ← dormem até a trilha AUTH nascer
└── public/                  ← frontend pronto (fora do escopo das tarefas)
```

## As trilhas de TODOs

Cada `TODO` no código diz **o que** fazer e **por quê** — nunca o código
pronto. A ordem importa: **ARQ → ORM → AUTH**.

### Trilha ARQ — Arquitetura (camada Repository)
| TODO | Onde | Tarefa |
|---|---|---|
| ARQ-1 | `services/patients.service.ts` | Interface `PatientsRepository` + adapter SQLite; o SQL sai do service |
| ARQ-2 | `services/encounters.service.ts` | Mesmo movimento para Encounter |
| ARQ-3 | `services/medications.service.ts` | Mesmo movimento para MedicationRequest |
| ARQ-4 e ARQ-5 | *(encontre-as)* | Corrigir as **2 violações plantadas** que o `npm run arch` acusa |
| ARQ-6 | `.dependency-cruiser.cjs` | Promover a régua: criar a regra "só repositories importam o driver" (a regra nasce DEPOIS da camada, senão é só ruído) |

### Trilha ORM — Prisma atrás da interface
O passo a passo mora em **`prisma/LEIA-ME.md`** (ORM-1 a ORM-5:
init → `db pull` → `@map`/`@@map` → repositories Prisma → baseline de
migrations). A partir daí vale o invariante **OP-1**: esquema só muda
por migration.

### Trilha AUTH — identidade e permissão
| TODO | Onde | Tarefa |
|---|---|---|
| AUTH-1 | `errors/HttpError.ts` | `UnauthorizedError` (401) e `ForbiddenError` (403) |
| AUTH-2 | *(migration Prisma)* | Tabela `users` (name, email único, password_hash, role) |
| AUTH-3 | `routes/auth.routes.ts` | `register` · `login` · `me` (+ controller + service) |
| AUTH-4 | `validation/auth.schemas.ts` | Schemas de registro e login |
| AUTH-5 | `middlewares/auth.ts` | `requireAuth` — verificação do JWT |
| AUTH-6 | `middlewares/auth.ts` | `requireRole(...papeis)` — 403 por papel (feito) |
| AUTH-7 | `routes/*.routes.ts` | Matriz aplicada nas portas: `requireAuth` em todo recurso + `requireRole` onde o papel importa (feito) |
| AUTH-8 | migration + `services/medications.service.ts` | `encounters.professional_id` + "só quem registrou prescreve" no service (feito) |

**Matriz de permissões** (o contrato da parte não guiada):

| Ação | admin | profissional | recepcao | sem token |
|---|---|---|---|---|
| Ver pacientes/atendimentos | ✅ | ✅ | ✅ | 401 |
| Criar paciente / foto | ✅ | ✅ | ✅ | 401 |
| Registrar atendimento | ✅ | ✅ | ❌ 403 | 401 |
| Ver prescrições | ✅ | ✅ | ❌ 403 | 401 |
| **Prescrever** | ❌ 403 | ✅ *só no atendimento que registrou* | ❌ 403 | 401 |

> A última linha é o coração da atividade: prescrever não é questão de
> **papel**, é questão de **domínio** — nem admin prescreve, e um
> profissional não prescreve no atendimento de outro. Middleware nenhum
> resolve isso sozinho. (`tests/auth.attacks.test.ts`, ATAQUE 6.)

## Entrega — Atividade C (Arquiteturas em Camadas, ORM e Autenticação)

A história está nos commits (`git log -- base-mini-prontuario-t3`) e o
passo a passo, com evidência colada, está no `IA.md`.

### Nível 1 — Refatorar sem quebrar (ARQ + ORM) ✔
- **ARQ-1..3:** os ports `PatientsRepository`, `EncountersRepository` e
  `MedicationsRepository` + adapters. Todo o SQL saiu dos services.
- **ARQ-4/5:** as 2 violações plantadas caíram. O service de prescrições
  deixou de receber o `Request` do express; o controller de atendimentos
  deixou de consultar o banco, e a checagem dele era redundante com
  `getPatientById`.
- **ARQ-6:** a régua ganhou `so-repositories-importam-o-driver`, a única
  mudança no `.dependency-cruiser.cjs`.
- **ORM-1..5:** `db pull` → `@map`/`@@map` → adapters Prisma atrás das
  **mesmas** interfaces. O diff em `src/services/` ficou vazio na troca. A
  baseline de migrations foi feita e o `better-sqlite3` foi aposentado.
- **Extra (R1):** fechada a corrida da N1. Dois POSTs simultâneos com o mesmo
  CNS davam 500; agora o `P2002` do UNIQUE é traduzido para o mesmo 409, e
  `npm run check:n1` prova isso (10 POSTs × 5 rodadas → 1×201 + 9×409).

### Nível 2 — Trilha AUTH completa ✔
- **AUTH-1..5:** `UnauthorizedError`/`ForbiddenError`; tabela `users` por
  migration; register/login/me com argon2id + JWT HS256 (payload só com
  `id`, `name`, `role`); `requireAuth`, que traduz qualquer falha do
  `jwt.verify` para 401.
- **AUTH-6:** `requireRole` responde 403 por papel.
- **AUTH-7:** a matriz aplicada nas rotas. Recepção continua criando paciente
  (ATAQUE 4).
- **AUTH-8:** `encounters.professional_id` por migration, e a regra "só quem
  registrou prescreve" **no service de prescrições**. O middleware só vê o
  crachá; a regra precisa do autor do atendimento, que é um dado.
- **Prova:** `npm run gate` verde com 22/22 testes: smoke, os 7 de
  `auth.attacks` (zero SKIP) e os 5 de `auth.matriz` (as células da matriz
  que os ataques não cobrem). A1–A7 do `requests.http` conferem. A tela de
  login acende sozinha e o crachá mostra o papel.

### Pergunta de projeto do AUTH-4 — por que o login não rejeita senha curta com 400?
Porque o login não é o lugar de aplicar política de senha: é o lugar de
**conferir credencial**. No registro, o mínimo de 8 caracteres protege o
usuário, porque senha fraca não entra. No login, a senha já existe. Responder
400 para "senha curta" e 401 para "senha errada" criaria duas respostas
diferentes para a mesma pergunta, "essas credenciais valem?", e isso:
1. **ensina a política ao atacante:** ele descobre o tamanho mínimo e para de
   gastar tentativas com senhas curtas, o que encolhe o espaço de força bruta;
2. **abre um caminho que nem confere a credencial:** o 400 sai do Zod antes do
   argon2, então o tempo de resposta também fica diferente;
3. **quebra a regra de uma resposta só:** toda falha de login é o mesmo 401
   "Credenciais inválidas.", com o mesmo tempo. Por isso o e-mail inexistente
   confere contra um hash fictício.

### Autoavaliação
**(a) A decisão mais difícil** foi onde colocar "só quem registrou o
atendimento prescreve". A tentação era resolver no middleware, junto com o
papel. Mas o middleware só sabe **quem** chamou, não **de quem é** o
atendimento. A regra precisa de um dado do banco (`professional_id`), então
mora no service, e o service confere o papel de novo para que "nem admin
prescreve" não dependa de a rota ter sido montada certa. A consequência que
assumi: os atendimentos do seed ficam sem autor e ninguém prescreve neles.
Inventar um autor para dado histórico seria mentir no prontuário.

**(b) Um achado de IA recusado:** na revisão da AUTH, o revisor apontou que o
atendimento registrado por um admin nunca pode receber prescrição, e sugeriu
gravar `null` como autor quando quem registra é admin (V2 no `IA.md`).
Recusei: isso apaga **quem registrou** o atendimento, que é dado de auditoria.
A matriz diz que o admin registra e não prescreve. Se esse comportamento
estiver errado, quem muda primeiro é a matriz, não o dado.

**(c) O que eu faria diferente:**
- Leria o enunciado inteiro antes de qualquer refatoração. Uma reorganização
  hexagonal feita no mesmo projeto reescreveu a régua, o que a Seção 3 proíbe,
  e precisou voltar para um branch (`atividade-hexagonal`).
- Escreveria a prova de concorrência da N1 junto com o teste sequencial, e não
  depois da revisão adversarial.
- Fecharia o registro público com papel escolhido pelo cliente (V3) assim que
  os testes permitissem: hoje qualquer pessoa se cadastra como admin.

## Escopo fechado de bibliotecas

`express` · `better-sqlite3` · `zod` · `multer` · `prisma`/`@prisma/client`
· `argon2` · `jsonwebtoken` · `dotenv` — **e nada além disso**, para você
e para qualquer agente que trabalhe aqui (está no `AGENTS.md`).

## Problemas comuns

| Sintoma | Causa provável |
|---|---|
| `npm run test` falha em tudo | Esqueceu `npm run db:reset` antes |
| `Missing required environment variable: DATABASE_URL` / 500 em tudo | Falta o `.env` — `cp .env.example .env` e rode `npm run db:reset` |
| `tsc`: `has no exported member 'Patient'` (de `@prisma/client`) | Client não gerado — rode `npm run db:reset` (ou `npx prisma generate`) |
| Upload responde 500 em vez de 413 | O tradutor do `LIMIT_FILE_SIZE` no errorHandler foi tocado |
| `mergeParams` — `req.params.id` undefined | Router aninhado sem `{ mergeParams: true }` |
| `arch` verde "do nada" | Alguém editou `.dependency-cruiser.cjs` — isso reprova a entrega (AGENTS.md § Do-not) |
| 401 em tudo depois da trilha AUTH | Falta `JWT_SECRET` no `.env` (copie de `.env.example`) |
