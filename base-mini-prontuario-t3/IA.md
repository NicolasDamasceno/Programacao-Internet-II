# IA.md — registro de condução de IA

Um registro por tarefa relevante. Evidência é saída de terminal colada, não frase.

---

## Tarefa: subir o projeto e rodar o gate no Windows · Trilha: ARQ (preparação) · Rota: agente
- **Ferramenta/modelo:** Claude Code (extensão VS Code) · Claude Opus 5.5
- **Prompt (agente: 4 campos):** tarefa curta de ambiente, sem os 4 campos formais. O pedido foi: o `npm run gate` falha antes de rodar qualquer checagem.
- **Plano editado?** Não se aplica (tarefa de um passo, sem arquivos do projeto).
- **O que deu errado:** o `npm run gate` executa `bash gate.sh` pelo `cmd.exe`. O `cmd` encontra primeiro `C:\Windows\System32\bash.exe`, que é o lançador do WSL, e como não há distribuição Linux instalada:
  ```
  > mini-prontuario-t3@3.0.0 gate
  > bash gate.sh

  <3>WSL (9 - Relay) ERROR: CreateProcessCommon:735: execvpe(/bin/bash) failed: No such file or directory
  ```
  Diagnóstico (`where.exe bash`):
  ```
  C:\Windows\System32\bash.exe
  C:\Users\User\AppData\Local\Microsoft\WindowsApps\bash.exe
  ```
- **Correção:** `npm config set script-shell "C:\Program Files\Git\bin\bash.exe"`. A mudança fica no `~/.npmrc` do usuário, fora do repositório. Nem `gate.sh` nem `package.json` foram tocados (Seção 3, regra 4).
- **Evidência de pronto:** gate rodando e acusando o estado de chegada (a luz vermelha esperada):
  ```
  ▶ 1/4 Tipos (tsc --noEmit)
  ✔ tipos ok
  ▶ 2/4 Arquitetura (dependency-cruiser)
    error services-nao-conhecem-a-web: src/services/medications.service.ts → node_modules/express/index.js
    error controllers-nao-tocam-o-banco: src/controllers/encounters.controller.ts → src/database.ts
  x 2 dependency violations (2 errors, 0 warnings). 28 modules, 57 dependencies cruised.
  ✘ violação da Regra da Dependência (veja acima)
  ▶ 3/4 Testes de API (node:test, servidor real em porta efêmera)
  # tests 17
  # pass 10
  # fail 0
  # skipped 7
  ✔ testes verdes
  ▶ 4/4 Segredos no repositório (gitleaks)
  ⚠ gitleaks não instalado — checagem pulada
  GATE VERMELHO ✘ — 1 checagem(ns) falhando. Não entregue assim.
  ```
- **Revisão adversarial:** não houve (tarefa de ambiente).
- **O que EU decidi:** corrigir o ambiente, não o projeto. Editar o script `gate` no `package.json` também "funcionaria", mas seria mexer na régua.

---

## Tarefa: ARQ-1 — Repository de Patient · Trilha: ARQ · Rota: agente
- **Ferramenta/modelo:** Claude Code (extensão VS Code) · Claude Opus 5.5, em Plan Mode
- **Tarefa (agente: 4 campos):**
  ```
  ## Goal
  Extrair a camada repository de Patient: interface PatientsRepository (port,
  assíncrono) + SqlitePatientsRepository (adapter), movendo todo o SQL de
  @src/services/patients.service.ts para o adapter.

  ## Context
  @AGENTS.md @INVARIANTES.md @src/services/patients.service.ts
  @src/repositories/LEIA-ME.md — padrão port & adapter da trilha.

  ## Constraints
  Fora de escopo: encounters (exceto o mínimo de `await` exigido pelo port
  async), medications, rotas, public/, tests/, gate.sh, .dependency-cruiser.cjs.
  Sem libs novas. A tradução snake->camel vai JUNTO com o SQL para o adapter
  (formato não vaza). Decisões (404, 409/N1) continuam no service; o repository
  não lança erro HTTP. NÃO corrigir as violações plantadas (são ARQ-4/5).

  ## Done when
  npm run gate: checagens 1 e 3 verdes (17 testes: 10 pass, 7 skip, 0 fail);
  npm run arch acusa exatamente as MESMAS 2 violações de antes (nenhuma nova);
  patients.service.ts sem nenhum import de ../database;
  git diff --stat -- tests/ vazio.
  ```
- **Plano editado?** Sim, em relação à tarefa-modelo do slide (Condução, p. 7):
  1. **Port assíncrono** (`Promise<...>`), não síncrono como no esboço do slide. O Prisma só tem API assíncrona. Com um port síncrono, a trilha ORM obrigaria a mudar interface e service, e o objetivo da ORM é justamente "o service não é tocado". Custo aceito agora: `async`/`await` em `patients.controller`, em 2 funções de `encounters.service` e em `encounters.controller` (só os `await`; o SQL de Encounter e a violação plantada ficaram intactos).
  2. **Port fala só o tipo de domínio** (`Patient`, camelCase, `active: boolean`). O esboço do slide misturava `PatientJson`, `PatientRow` (snake_case) e `unknown`. Com `PatientRow` no port, o formato do banco vazaria para o service.
  3. **Done when corrigido:** o slide diz "arch acusa UMA violação a menos". Isso não se aplica ao ARQ-1: a régua ainda não tem regra service→database (ela nasce no ARQ-6) e as 2 violações plantadas estão em outros arquivos. Troquei por "nenhuma violação nova" + o grep do import.
  4. **Injeção:** o arquivo do repository exporta `patientsRepository: PatientsRepository` (instância tipada pelo port). Factory (`createPatientsService(repo)`) e setter global foram descartados: o primeiro obrigaria a mexer em controller e `encounters.service` além do necessário; o segundo cria estado mutável global.
- **Evidência de pronto** (trecho do `npm run gate`; omiti as linhas de duração e parte dos `ok`, mas o resumo final é integral):
  ```
  ▶ 1/4 Tipos (tsc --noEmit)
  ✔ tipos ok
  ▶ 2/4 Arquitetura (dependency-cruiser)
    error services-nao-conhecem-a-web: src/services/medications.service.ts → node_modules/express/index.js
    error controllers-nao-tocam-o-banco: src/controllers/encounters.controller.ts → src/database.ts
  x 2 dependency violations (2 errors, 0 warnings). 29 modules, 59 dependencies cruised.
  ✘ violação da Regra da Dependência (veja acima)
  ▶ 3/4 Testes de API (node:test, servidor real em porta efêmera)
  ok 2 - GET /api/patients devolve lista em camelCase (formato do banco não vaza)
  ok 3 - GET /api/patients/:id inexistente -> 404 no contrato de erro
  ok 4 - POST /api/patients válido -> 201 com id gerado
  ok 6 - POST /api/patients com CNS duplicado -> 409 (invariante N1)
  ok 7 - Encounters: lista do seed e criação -> 200/201; paciente fantasma -> 404
  ok 9 - Upload: PNG pequeno -> 200 com photoUrl; sem arquivo -> 422
  # tests 17
  # pass 10
  # fail 0
  # skipped 7
  ✔ testes verdes
  ```
  ```
  $ grep -n "database" src/services/patients.service.ts || echo "(nenhum)"
  (nenhum)
  $ git diff --stat -- tests/
  (vazio)
  ```
  Arch: as mesmas 2 violações de chegada. O número de módulos foi de 28 para 29 por causa do `patients.repository.ts` novo.
- **Revisão adversarial:** ainda não houve. Prevista ao fim da trilha ARQ (ARQ-1..6), em contexto novo, com o roteiro de `docs/code_review.md`.
- **O que EU decidi:**
  - Port assíncrono desde o ARQ-1, pagando o custo dos `await` agora para a ORM não tocar o service.
  - Injeção por instância exportada no arquivo do repository, em vez de factory ou setter.
  - Delegar a implementação inteira ao agente (inclusive `createPatient`), com leitura do diff e verificação pelo gate.

---

## Tarefa: ARQ-2 — Repository de Encounter · Trilha: ARQ · Rota: agente
- **Ferramenta/modelo:** Claude Code (extensão VS Code) · Claude Opus 5.5, em Plan Mode
- **Tarefa (agente: 4 campos):**
  ```
  ## Goal
  Extrair a camada repository de Encounter: interface EncountersRepository
  (port, assíncrono) + SqliteEncountersRepository (adapter), movendo todo o SQL
  de @src/services/encounters.service.ts para o adapter, no mesmo padrão de
  @src/repositories/patients.repository.ts.

  ## Context
  @AGENTS.md @INVARIANTES.md @src/services/encounters.service.ts
  @src/repositories/patients.repository.ts (padrão a seguir)

  ## Constraints
  Fora de escopo: patients, rotas, public/, tests/, gate.sh, .dependency-cruiser.cjs.
  Medications: apenas o mínimo de async/await exigido por getEncounterById virar
  async; o SQL de medications fica (é ARQ-3). NÃO corrigir as violações
  plantadas (medications.service→express, encounters.controller→database: são
  ARQ-4/5). Sem libs novas. Tradução snake->camel vai junto com o SQL.
  O 404 de paciente continua vindo de getPatientById.

  ## Done when
  npm run gate: checagens 1 e 3 verdes (17 testes: 10 pass, 7 skip, 0 fail);
  npm run arch acusa exatamente as MESMAS 2 violações (nenhuma nova);
  encounters.service.ts sem nenhum import de ../database;
  git diff --stat -- tests/ vazio.
  ```
- **Plano editado?** Uma decisão tomada no Plan Mode: para o 404 de paciente, o service de Encounter **continua chamando `getPatientById`** (service → service, mesma camada), em vez de consultar `patientsRepository` direto. Assim a regra "paciente inexistente = 404 com esta mensagem" fica num lugar só. A alternativa desacoplaria os services, mas duplicaria a decisão. Como o ARQ-1 já tinha definido o port async, o `getEncounterById` virou async e a cascata chegou em `medications.service` e `medications.controller` (só `async`/`await`; o SQL de medications e a violação plantada ficaram).
- **Evidência de pronto:**
  ```
  $ npm run gate   (filtrado: grep -E 'tipos|dependency violations|^ok |^not ok|# (tests|pass|fail|skipped)|GATE')
  ✔ tipos ok
  x 2 dependency violations (2 errors, 0 warnings). 30 modules, 61 dependencies cruised.
  ok 1 - GET /api/health responde 200 ok
  ok 2 - GET /api/patients devolve lista em camelCase (formato do banco não vaza)
  ok 3 - GET /api/patients/:id inexistente -> 404 no contrato de erro
  ok 4 - POST /api/patients válido -> 201 com id gerado
  ok 5 - POST /api/patients inválido -> 400 com details por campo (Zod)
  ok 6 - POST /api/patients com CNS duplicado -> 409 (invariante N1)
  ok 7 - Encounters: lista do seed e criação -> 200/201; paciente fantasma -> 404
  ok 8 - Medications: lista e criação aninhadas no encounter -> 200/201; encounter fantasma -> 404
  ok 9 - Upload: PNG pequeno -> 200 com photoUrl; sem arquivo -> 422
  ok 10 - Upload: mimetype proibido -> 422 mesmo com extensão .jpg (filtro por conteúdo declarado)
  ok 11..17 - (7 testes de ataque) # SKIP trilha AUTH ainda não implementada
  # tests 17
  # pass 10
  # fail 0
  # skipped 7
  GATE VERMELHO ✘ — 1 checagem(ns) falhando. Não entregue assim.

  $ npm run --silent arch
    error services-nao-conhecem-a-web: src/services/medications.service.ts → node_modules/express/index.js
    error controllers-nao-tocam-o-banco: src/controllers/encounters.controller.ts → src/database.ts
  x 2 dependency violations (2 errors, 0 warnings). 30 modules, 61 dependencies cruised.

  $ grep -n "database" src/services/encounters.service.ts || echo "(nenhum)"
  (nenhum)
  $ git diff --stat -- tests/
  (vazio)
  ```
  Gate vermelho só pelas 2 violações plantadas, as mesmas da chegada. Os testes 7 e 8 (os "fantasmas" → 404) provam que a cascata de `await` não perdeu nenhum 404.
- **Revisão adversarial:** prevista ao fim da trilha ARQ.
- **O que EU decidi:**
  - Manter o 404 de paciente em `getPatientById` (regra num lugar só), aceitando o acoplamento entre os services.

---

## Tarefa: ARQ-3 — Repository de MedicationRequest · Trilha: ARQ · Rota: agente
- **Ferramenta/modelo:** Claude Code (extensão VS Code) · Claude Opus 5.5, em Plan Mode
- **Tarefa (agente: 4 campos):**
  ```
  ## Goal
  Extrair a camada repository de MedicationRequest: interface
  MedicationsRepository (port, assíncrono) + SqliteMedicationsRepository
  (adapter), movendo todo o SQL de @src/services/medications.service.ts para o
  adapter, no mesmo padrão dos repositories de Patient e Encounter.

  ## Context
  @AGENTS.md @src/services/medications.service.ts
  @src/repositories/encounters.repository.ts (padrão a seguir)

  ## Constraints
  Fora de escopo: patients, encounters, controllers, rotas, public/, tests/,
  gate.sh, .dependency-cruiser.cjs. NÃO tocar na assinatura
  listMedicationsByEncounter(request: Request) nem no import de express
  (violação plantada = ARQ-4/5). Sem libs novas. Tradução snake->camel vai
  junto com o SQL. O 404 de atendimento continua vindo de getEncounterById.

  ## Done when
  npm run gate: checagens 1 e 3 verdes (17 testes: 10 pass, 7 skip, 0 fail);
  npm run arch acusa exatamente as MESMAS 2 violações (nenhuma nova);
  medications.service.ts sem nenhum import de ../database;
  git diff --stat -- tests/ vazio.
  ```
- **Plano editado?** Duas decisões registradas no plano:
  1. A violação plantada (`listMedicationsByEncounter(request: Request)`) foi **deliberadamente mantida** para ser corrigida na tarefa dela (ARQ-4/5). Assim cada entrada conta uma mudança só.
  2. O original fazia `get(...) as MedicationRow` depois do INSERT (assumia que a linha existe). Como o port devolve `| undefined`, o caso "inseri e não achei" passou a lançar `Error` comum, que o `errorHandler` converte em 500 genérico. Foi preferido a um `!` (non-null assertion), que só esconderia o caso. Conferi o `errorHandler` antes: erro que não é `HttpError` vira 500, e o detalhe fica só no log.
- **Evidência de pronto:**
  ```
  $ npm run gate   (cores removidas; filtrado: tipos|error|violations|ok sem SKIP|resumo|GATE)
  ✔ tipos ok
    error services-nao-conhecem-a-web: src/services/medications.service.ts → node_modules/express/index.js
    error controllers-nao-tocam-o-banco: src/controllers/encounters.controller.ts → src/database.ts
  x 2 dependency violations (2 errors, 0 warnings). 31 modules, 63 dependencies cruised.
  ok 1 - GET /api/health responde 200 ok
  ok 2 - GET /api/patients devolve lista em camelCase (formato do banco não vaza)
  ok 3 - GET /api/patients/:id inexistente -> 404 no contrato de erro
  ok 4 - POST /api/patients válido -> 201 com id gerado
  ok 5 - POST /api/patients inválido -> 400 com details por campo (Zod)
  ok 6 - POST /api/patients com CNS duplicado -> 409 (invariante N1)
  ok 7 - Encounters: lista do seed e criação -> 200/201; paciente fantasma -> 404
  ok 8 - Medications: lista e criação aninhadas no encounter -> 200/201; encounter fantasma -> 404
  ok 9 - Upload: PNG pequeno -> 200 com photoUrl; sem arquivo -> 422
  ok 10 - Upload: mimetype proibido -> 422 mesmo com extensão .jpg (filtro por conteúdo declarado)
  # tests 17
  # pass 10
  # fail 0
  # skipped 7
  GATE VERMELHO ✘ — 1 checagem(ns) falhando. Não entregue assim.

  $ grep -n "database" src/services/*.ts || echo "(nenhum)"
  (nenhum)
  $ git diff --stat -- tests/
  (vazio)
  ```
  Marco do ARQ-1..3: **nenhum service importa mais `src/database`**.
- **Revisão adversarial:** prevista ao fim da trilha ARQ.
- **O que EU decidi:**
  - Não corrigir a violação plantada "de carona" no ARQ-3, mesmo estando no mesmo arquivo.

---

## Tarefa: ARQ-4 e ARQ-5 — as 2 violações plantadas · Trilha: ARQ · Rota: agente
- **Ferramenta/modelo:** Claude Code (extensão VS Code) · Claude Opus 5.5, em Plan Mode
- **Tarefa (agente: 4 campos):**
  ```
  ## Goal
  Corrigir as 2 violações plantadas que o npm run arch acusa:
  (ARQ-4) medications.service → express e (ARQ-5) encounters.controller → database,
  sem mudar o comportamento observável.

  ## Context
  @AGENTS.md (Layout e a Regra da Dependência) @INVARIANTES.md (A1)
  @src/services/medications.service.ts @src/controllers/medications.controller.ts
  @src/controllers/encounters.controller.ts @src/services/encounters.service.ts

  ## Constraints
  Não editar .dependency-cruiser.cjs nem gate.sh (consertar o código, não a régua).
  Fora de escopo: repositories, patients, rotas, public/, tests/. Sem libs novas.
  O 404 de paciente inexistente continua com a mesma mensagem e o mesmo contrato.

  ## Done when
  npm run gate: checagens 1, 2 e 3 verdes — "GATE VERDE";
  npm run arch: 0 violações;
  git diff --stat -- tests/ .dependency-cruiser.cjs gate.sh vazio.
  ```
- **Plano editado?** O diagnóstico veio antes do plano, como resposta à pergunta-guia do slide ("o que esta camada precisava, e qual é o jeito de recebê-lo sem inverter a seta?"). O agente só montou o plano a partir dele.
- **Evidência de pronto:**
  ```
  $ npm run gate   (cores removidas; filtrado: ✔|✘|⚠|error|violations|ok sem SKIP|resumo|GATE)
  ✔ tipos ok
  ✔ no dependency violations found (31 modules, 60 dependencies cruised)
  ✔ regras de dependência respeitadas
  ok 1 - GET /api/health responde 200 ok
  ok 2 - GET /api/patients devolve lista em camelCase (formato do banco não vaza)
  ok 3 - GET /api/patients/:id inexistente -> 404 no contrato de erro
  ok 4 - POST /api/patients válido -> 201 com id gerado
  ok 5 - POST /api/patients inválido -> 400 com details por campo (Zod)
  ok 6 - POST /api/patients com CNS duplicado -> 409 (invariante N1)
  ok 7 - Encounters: lista do seed e criação -> 200/201; paciente fantasma -> 404
  ok 8 - Medications: lista e criação aninhadas no encounter -> 200/201; encounter fantasma -> 404
  ok 9 - Upload: PNG pequeno -> 200 com photoUrl; sem arquivo -> 422
  ok 10 - Upload: mimetype proibido -> 422 mesmo com extensão .jpg (filtro por conteúdo declarado)
  # tests 17
  # pass 10
  # fail 0
  # skipped 7
  ✔ testes verdes
  ⚠ gitleaks não instalado — checagem pulada (instale: https://github.com/gitleaks/gitleaks)
  GATE VERDE ✔ — pronto para PR (cole ESTA saída como evidência)
  EXIT=0

  $ git diff --stat -- tests/ .dependency-cruiser.cjs gate.sh
  (vazio)
  ```
  O teste 7 faz `GET /api/patients/999999/encounters` (`tests/api.smoke.test.ts:98`), exatamente o caminho cuja checagem saiu do controller. O 404 continua, agora vindo do service. Observação: o gitleaks ainda não está instalado; checagem pulada **não conta** como verde na entrega final.
- **Revisão adversarial:** prevista ao fim da trilha ARQ.
- **O que EU decidi** (diagnóstico meu, antes de delegar):
  - **ARQ-4:** o `Request` pode carregar vários parâmetros de vários tipos, mas em medications só é usado o id do encounter. O service passa a receber esse número, e quem lê o `params` é o controller.
  - **ARQ-5:** a checagem de existência do paciente já existe no service de Patient, que o service de Encounter consulta (`getPatientById`). A cópia com SQL no controller era redundante e foi removida em vez de "movida".

---

## Tarefa: ARQ-6 — a régua sobe · Trilha: ARQ · Rota: agente
- **Ferramenta/modelo:** Claude Code (extensão VS Code) · Claude Opus 5.5 (tarefa de 1 arquivo, sem Plan Mode)
- **Tarefa (agente: 4 campos):**
  ```
  ## Goal
  Acrescentar ao .dependency-cruiser.cjs a 4ª regra, "so-repositories-importam-o-driver",
  conforme o TODO ARQ-6 do próprio arquivo.

  ## Context
  @.dependency-cruiser.cjs (TODO ARQ-6) @INVARIANTES.md (A1, escada de enforcement)
  @src/repositories/ (a camada que a regra protege)

  ## Constraints
  Única edição permitida na régua: ADICIONAR esta regra. Nenhuma regra existente
  alterada ou afrouxada; gate.sh intocado. Prisma 6 (@prisma/client) já previsto no `to`.

  ## Done when
  npm run gate: GATE VERDE; git diff --numstat da régua com 0 linhas removidas;
  prova negativa: um import de ../database num service faz o arch acusar
  so-repositories-importam-o-driver (e o arquivo volta idêntico depois).
  ```
- **Regra adicionada:**
  ```js
  {
    name: "so-repositories-importam-o-driver",
    severity: "error",
    from: { path: "^src/(?!repositories)" },
    to: { path: "^src/database|^node_modules/(@prisma|\.prisma)" },
  }
  ```
  `better-sqlite3` ficou fora do `to` de propósito: o próprio `src/database.ts` importa o driver e não está em `repositories/`. A fronteira protegida é "quem pode importar a **conexão**". `.prisma` entrou junto de `@prisma` porque é de lá que o client gerado é resolvido.
- **Evidência de pronto:**
  ```
  ### 1) código atual:
  ✔ no dependency violations found (31 modules, 60 dependencies cruised)
  ### 2) com recaída proposital em patients.service.ts:
    error so-repositories-importam-o-driver: src/services/patients.service.ts → src/database.ts
  x 1 dependency violations (1 errors, 0 warnings). 31 modules, 61 dependencies cruised.
  exit=1
  ### 3) restaurado:
  arquivo idêntico ao original
  ✔ no dependency violations found (31 modules, 60 dependencies cruised)
  ```
  ```
  $ npm run gate   (cores removidas; filtrado)
  ✔ tipos ok
  ✔ no dependency violations found (31 modules, 60 dependencies cruised)
  ✔ regras de dependência respeitadas
  # tests 17
  # pass 10
  # fail 0
  # skipped 7
  ✔ testes verdes
  ⚠ gitleaks não instalado — checagem pulada (instale: https://github.com/gitleaks/gitleaks)
  GATE VERDE ✔ — pronto para PR (cole ESTA saída como evidência)
  EXIT=0

  $ git diff --numstat -- .dependency-cruiser.cjs gate.sh tests/
  10	0	base-mini-prontuario-t3/.dependency-cruiser.cjs
  ```
  Na recaída, **só a regra nova** disparou: antes do ARQ-6, nenhuma das 3 regras originais impedia um service de importar o banco. A régua subiu de fato (INVARIANTES A1, camada 2).
- **Revisão adversarial:** a seguir, cobrindo a trilha ARQ inteira.
- **O que EU decidi:**
  - Exigir uma prova negativa (regra que nunca falhou não prova nada) antes de aceitar a regra como pronta.

---

## Tarefa: revisão adversarial da trilha ARQ (ARQ-1..6) · Trilha: ARQ · Rota: agente
- **Ferramenta/modelo:** subagente do Claude Code em **contexto novo** (Claude Opus 5.5), com o roteiro de `docs/code_review.md`. Recebeu só o enunciado da trilha e o roteiro, sem as justificativas da sessão que escreveu o código.
- **Prompt (resumo do pedido ao revisor):** revisar o working tree contra o commit base `6f19576`, sem editar nada, seguindo a ordem do roteiro (escopo → invariantes → fronteiras → erros → segurança). Para cada achado: severidade, arquivo:linha, cenário concreto de falha e correção sugerida, sem autofiltragem.
- **Observação sobre o revisor:** os achados eram concretos, e ele comparou a versão base com a atual por requisições reais. Mas os números de linha que citou para `src/repositories/*` estavam errados: citou `patients.repository.ts:238` num arquivo de 101 linhas. Tudo foi conferido antes da triagem.
- **Triagem (5 aceitos de 9 ≈ 55%):**

  | # | Achado | Veredito | Motivo |
  |---|---|---|---|
  | R1 | Corrida SELECT→INSERT do CNS: o `UNIQUE` barra, mas responde **500**, não 409 (N1) | **Aceito, adiado para a ORM** | Hoje é só teórico: o better-sqlite3 é síncrono, e o revisor obteve 201/409/409 com POSTs simultâneos. O I/O assíncrono real nasce no adapter Prisma, então a tradução de `P2002` para conflito nasce lá. |
  | R2 | Service importa a instância do adapter; não há composition root | **Recusado** | Decisão consciente do ARQ-1 (já registrada). A troca na ORM é 1 linha no repository e o service fica intocado. Um container agora seria camada extra. Aceita só a parte do comentário: o service dizia "não sabe se é better-sqlite3", o que exagerava, e foi reescrito. |
  | R3.1 | A regra do ARQ-6 não barrava `import Database from "better-sqlite3"` num service | **Aceito** | Buraco real, testado. Corrigido só na nossa regra: `better-sqlite3` entrou no `to`, e `pathNot: ^src/database\.ts$` isenta a própria conexão. |
  | R3.2 | Middlewares podem importar repositories | **Recusado (por ora)** | Seria regra para uma necessidade que ainda não existe ("regra que sempre grita é ruído", e esta nem tem o que proteger ainda). Reavaliar na AUTH. |
  | R4 | `GET /api/patients/0x1/encounters` passou de 404 para 200 | **Aceito como registro** | Mudança observável real, mesmo sendo caso de borda: a checagem removida no ARQ-5 comparava o texto cru `'0x1'` no SQL. A causa é o `Number()` aceitar hex, que já existia antes. Agora a rota se comporta como as irmãs (`GET /api/patients/0x1` já dava 200 na base). Sem mudança de código no ARQ; a validação de `:id` com Zod fica como melhoria futura. |
  | R5 | Pós-INSERT: medications lança 500, patients e encounters dão 404 | **Recusado** | Patients e encounters reusam o `getXById` público que já existe; medications não tem um. Criar `getMedicationById` só por simetria é camada extra para um caso que não ocorre. |
  | R6 | Comentários desatualizados | **Aceito em parte** | Atualizados `INVARIANTES.md` (A1: estado VERDE), `src/database.ts` e `src/repositories/LEIA-ME.md`. **Não** foi alterado o cabeçalho de `.dependency-cruiser.cjs`: na régua só se adiciona. |
  | R7 | O port usa o tipo do schema Zod (`CreatePatientInput`) | **Recusado** | Um `NewPatient` hoje seria idêntico. Duplicar tipo sem diferença é ruído; criar quando o domínio divergir da API. |
  | R8 | `${SELECT}` interpolado no SQL | **Recusado** | Só a constante do módulo é interpolada, todos os valores vão por `?`, e o padrão é o do código original. Não existe vetor de injeção. |
  | R9 | gitleaks pulado no gate | **Aceito (antes da entrega)** | O próprio gate diz que checagem pulada não conta como verde. |

- **Evidência das correções aceitas:**
  ```
  ### 1) código atual:
  ✔ no dependency violations found (31 modules, 60 dependencies cruised)
  ### 2) service importando o driver direto:
    error so-repositories-importam-o-driver: src/services/patients.service.ts → node_modules/better-sqlite3/lib/index.js
  x 1 dependency violations (1 errors, 0 warnings). 31 modules, 61 dependencies cruised.
  exit=1
  ### 3) service importando a conexão (a prova do ARQ-6 continua valendo):
    error so-repositories-importam-o-driver: src/services/patients.service.ts → src/database.ts
  x 1 dependency violations (1 errors, 0 warnings). 31 modules, 61 dependencies cruised.
  ### 4) restaurado:
  arquivo idêntico ao original
  ✔ no dependency violations found (31 modules, 60 dependencies cruised)
  ```
  ```
  $ npm run gate   (cores removidas; filtrado)
  ✔ tipos ok
  ✔ no dependency violations found (31 modules, 60 dependencies cruised)
  ✔ regras de dependência respeitadas
  # tests 17
  # pass 10
  # fail 0
  # skipped 7
  ✔ testes verdes
  ⚠ gitleaks não instalado — checagem pulada (instale: https://github.com/gitleaks/gitleaks)
  GATE VERDE ✔ — pronto para PR (cole ESTA saída como evidência)
  EXIT=0

  $ git diff --numstat -- .dependency-cruiser.cjs gate.sh tests/ public/
  11	0	base-mini-prontuario-t3/.dependency-cruiser.cjs
  ```
- **O que EU decidi:** a triagem acima. Concordei com as recomendações apresentadas e assumo os vereditos, em especial a recusa do R2 (composition root), que mantém a decisão de injeção tomada no ARQ-1, e o adiamento do R1 para a ORM.

---

## Tarefa: ORM-1 e ORM-2 — o Prisma conhece o banco · Trilha: ORM · Rota: agente
- **Ferramenta/modelo:** Claude Code (extensão VS Code) · Claude Opus 5.5, em Plan Mode
- **Tarefa (agente: 4 campos):**
  ```
  ## Goal
  ORM-1: inicializar o Prisma (SQLite) e introspectar o banco existente.
  ORM-2: renomear models/campos para camelCase com @map/@@map, sem alterar o banco.

  ## Context
  @prisma/LEIA-ME.md @.env.example @database/schema.sql (o esquema real)
  @.dependency-cruiser.cjs (regra so-repositories-importam-o-driver vigia @prisma)

  ## Constraints
  Nenhuma mudança em src/, tests/, public/, gate.sh, régua. Nenhuma mudança no
  banco (só leitura/introspecção — migrations são ORM-5). Client no caminho padrão
  @prisma/client (sem `output` customizado). .env nunca versionado.
  Sem libs novas (prisma/@prisma/client já instalados, 6.19.3).

  ## Done when
  npx prisma validate: ok;
  npx prisma migrate diff --from-schema-datasource prisma/schema.prisma
    --to-schema-datamodel prisma/schema.prisma --exit-code → exit 0
    (o schema renomeado descreve EXATAMENTE o banco: @map não mudou nada físico);
  npx prisma generate: ok;
  git check-ignore .env → ignorado; npm run gate: GATE VERDE.
  ```
- **Plano editado?** O plano previu 3 armadilhas antes de rodar qualquer comando. Duas se confirmaram, e a execução encontrou mais coisas que o slide e o `prisma/LEIA-ME.md` não previam (Prisma 6.19):
  1. **O `DATABASE_URL` do `.env.example` (e do slide) estava errado.** O `file:` relativo é resolvido a partir de `prisma/`, não da raiz. Provado num schema temporário no scratchpad, com `db pull --print`, sem tocar o projeto:
     ```
     ################ url = file:./database/prontuario.db
     Error:
     P1003 The introspected database does not exist:
     ################ url = file:../database/prontuario.db
     model encounters {
     model medication_requests {
     model patients {
     ```
     O `.env.example` foi corrigido para `file:../database/prontuario.db`, com um comentário explicando o porquê.
  2. **O `prisma init` se recusou a rodar:**
     ```
      ERROR  A folder called prisma already exists in your project.
     ```
     A pasta `prisma/` já existia (com o `LEIA-ME.md` do professor). Ela foi afastada temporariamente, o init rodou e o LEIA-ME voltou intacto.
  3. **O init gerou o generator novo `prisma-client` com `output = "../src/generated/prisma"`** e acrescentou `/src/generated/prisma` ao `.gitignore`. **Recusei os dois:** com o client dentro de `src/`, (a) o dependency-cruiser passaria a analisar código gerado, que fica fora de `repositories/` e importa `@prisma/client/runtime`; (b) um service poderia importar `../generated/prisma` e a regra do ARQ-6 **não pegaria** (o `to` dela vigia `node_modules/@prisma`). Voltei para o `prisma-client-js` clássico, sem `output` (client em `@prisma/client`, como no slide), e o `.gitignore` voltou ao original (sem diff).
  4. **O init criou o `prisma.config.ts`** (com `import "dotenv/config"`): **mantido**. O `dotenv` está no escopo permitido e já instalado; o `tsconfig` não inclui a raiz; ele já aponta as migrations para `prisma/migrations` (ORM-5). Efeito colateral documentado pelo próprio Prisma: `Prisma config detected, skipping environment variable loading.` Quem carrega o `.env` para a CLI agora é o `dotenv` do config.
  5. Também apaguei uma cópia do `.env` que eu tinha deixado por engano em `/tmp` durante o passo do init (OP-2: segredo não fica espalhado).
- **Schema cru do `db pull` (antes do ORM-2):**
  ```prisma
  generator client {
    provider = "prisma-client-js"
  }
  
  datasource db {
    provider = "sqlite"
    url      = env("DATABASE_URL")
  }
  
  model encounters {
    id                  Int                   @id @default(autoincrement())
    patient_id          Int
    started_at          String
    chief_complaint     String
    notes               String?
    patients            patients              @relation(fields: [patient_id], references: [id], onDelete: Cascade, onUpdate: NoAction)
    medication_requests medication_requests[]
  
    @@index([patient_id], map: "idx_encounters_patient")
  }
  
  model medication_requests {
    id           Int        @id @default(autoincrement())
    encounter_id Int
    medication   String
    dosage       String
    encounters   encounters @relation(fields: [encounter_id], references: [id], onDelete: Cascade, onUpdate: NoAction)
  
    @@index([encounter_id], map: "idx_medreq_encounter")
  }
  
  model patients {
    id          Int          @id @default(autoincrement())
    name        String
    birth_date  String
    national_id String       @unique(map: "sqlite_autoindex_patients_1")
    photo_url   String?
    active      Int          @default(1)
    encounters  encounters[]
  }
  ```
- **ORM-2 (depois):** `Patient`/`Encounter`/`MedicationRequest` com `@@map`. Campos em camelCase com `@map` (`birthDate`, `nationalId`, `photoUrl`, `patientId`, `startedAt`, `chiefComplaint`, `encounterId`). Relações `patient`, `encounters`, `encounter`, `medicationRequests`. Os nomes físicos dos índices foram mantidos (`idx_encounters_patient`, `idx_medreq_encounter`, `sqlite_autoindex_patients_1`). `active` continua `Int`: a tradução 0/1 → boolean é do adapter (ORM-3).
- **Evidência de pronto:**
  ```
  $ npx prisma validate
  The schema at prisma\schema.prisma is valid 🚀
  exit=0
  $ npx prisma migrate diff --from-schema-datasource prisma/schema.prisma --to-schema-datamodel prisma/schema.prisma --exit-code
  No difference detected.
  exit=0
  $ npx prisma generate
  ✔ Generated Prisma Client (v6.19.3) to .\node_modules\@prisma\client in 138ms
  exit=0
  ```
  Prova negativa (o diff sabe falhar): numa cópia do schema **sem** o `@map("birth_date")`:
  ```
  $ migrate diff (banco real -> schema SEM o @map de birthDate)
  [*] Redefined table `patients`
  exit=2
  ```
  Sem o `@map`, a próxima migration **recriaria a tabela de pacientes**. O `@map` não é cosmético.
  ```
  $ npm run gate   (cores removidas; filtrado)
  ✔ tipos ok
  ✔ no dependency violations found (31 modules, 60 dependencies cruised)
  ✔ regras de dependência respeitadas
  # tests 17
  # pass 10
  # fail 0
  # skipped 7
  ✔ testes verdes
  ⚠ gitleaks não instalado — checagem pulada (instale: https://github.com/gitleaks/gitleaks)
  GATE VERDE ✔ — pronto para PR (cole ESTA saída como evidência)
  EXIT=0

  $ git status --short --untracked-files=all .
   M .env.example
  ?? prisma.config.ts
  ?? prisma/schema.prisma
  $ git check-ignore .env
  .env
  ```
- **Revisão adversarial:** prevista ao fim da trilha ORM.
- **O que EU decidi:**
  - Recusar o `output` em `src/generated` que o `prisma init` propôs, porque ele abriria um buraco na régua do ARQ-6.
  - Manter o `prisma.config.ts`.
  - Corrigir o `.env.example` em vez de só contornar no meu `.env`, para que o próximo dev não caia no P1003.

---

## Tarefa: ORM-3 e ORM-4 — adapters Prisma atrás dos mesmos ports · Trilha: ORM · Rota: agente
- **Ferramenta/modelo:** Claude Code (extensão VS Code) · Claude Opus 5.5, em Plan Mode
- **Tarefa (agente: 4 campos):**
  ```
  ## Goal
  Substituir os adapters SQLite pelos adapters Prisma (PrismaPatientsRepository,
  PrismaEncountersRepository, PrismaMedicationsRepository), implementando EXATAMENTE
  os mesmos ports e o mesmo comportamento observável.

  ## Context
  @src/repositories/*.repository.ts (ports + adapters atuais) @prisma/schema.prisma
  @AGENTS.md @.dependency-cruiser.cjs (regra so-repositories-importam-o-driver)

  ## Constraints
  NÃO alterar: interfaces dos ports, services, controllers, rotas, tests/, public/,
  gate.sh, régua. Sem $queryRaw. Sem libs novas. Uma única instância de
  PrismaClient, dentro de src/repositories/. A tradução active 0/1 -> boolean é do
  adapter. Ids inválidos (NaN, não inteiro, fora do Int32) = "não encontrado"
  (404, como hoje), nunca 500. R1 fica fora (tarefa própria).

  ## Done when
  npm run gate: GATE VERDE (10 pass, 0 fail, 7 skip; 0 violações);
  git diff --stat e98e650 -- src/services src/controllers src/routes tests → vazio;
  nenhum `from "../database"` em src/repositories;
  respostas de borda (ids abc / 1.5 / 99999999999 / 0x1 em patients, encounters,
  medications) idênticas às da versão SQLite (capturadas ANTES da troca).
  ```
- **Plano editado?** Decisões tomadas no Plan Mode:
  1. **Substituir** os adapters SQLite no mesmo arquivo (a versão better-sqlite3 fica no histórico, commit `e98e650`), em vez de manter os dois. Assim não sobra código morto nem uma segunda conexão aberta no banco.
  2. **O R1 da revisão (corrida do CNS → 500) virou tarefa separada.** Ele muda o contrato do port e toca o service, e misturá-lo aqui apagaria a prova de que "o service não percebeu a troca".
  3. **Armadilha encontrada no planejamento:** o Prisma valida/coage o tipo `Int`, e o better-sqlite3 não. Criei o `toIntId()` em `src/repositories/prisma.ts` para que id inválido signifique "não existe", na fronteira, sem o service saber.
  4. `import "dotenv/config"` na 1ª linha de `src/app.ts`, porque o PrismaClient precisa do `DATABASE_URL` em runtime e os testes importam o `app`, não o `server`.
  5. Os adapters de Encounter e Medication usam `select` explícito, e o de Patient monta o objeto campo a campo. O motivo é anti-vazamento: o `professionalId` do AUTH-8 não pode aparecer na API por acidente.
- **O plano errou em parte, e o teste mostrou:** o plano dizia que `1.5` e `99999999999` virariam erro de validação (500). Chamando o Prisma direto, **sem** o guard:
  ```
  NaN          -> PrismaClientValidationError
  1.5          -> ok: achou
  99999999999  -> ok: null
  1            -> ok: achou
  ```
  Só o `NaN` lança erro. O `99999999999` passa. E o **`1.5` é truncado em silêncio e devolve o paciente 1**: sem o guard, `GET /api/patients/1.5` mostraria **outro paciente** com 200, em vez de 404. Num prontuário, isso é pior que um 500. O `toIntId` cobre os três casos.
- **Evidência de pronto:**
  Respostas de borda, capturadas com o adapter SQLite **antes** da troca e de novo com o Prisma **depois** (script no scratchpad, app real em porta efêmera, só requisições sem escrita):
  ```
  $ diff borda-sqlite.txt borda-prisma.txt
  (IDÊNTICO — 14 respostas)
  ```
  Trecho da captura (linhas cortadas em 150 colunas):
  ```
  GET /api/patients/abc -> 404 {"error":{"message":"Paciente não encontrado.","statusCode":404,"details":null}}
  GET /api/patients/1.5 -> 404 {"error":{"message":"Paciente não encontrado.","statusCode":404,"details":null}}
  GET /api/patients/99999999999 -> 404 {"error":{"message":"Paciente não encontrado.","statusCode":404,"details":null}}
  GET /api/patients/0x1 -> 200 {"id":1,"name":"Ana Beatriz Nogueira","birthDate":"1991-03-14","nationalId":"700012345678901","photoUrl":null,"active":tr
  GET /api/patients/999999 -> 404 {"error":{"message":"Paciente não encontrado.","statusCode":404,"details":null}}
  GET /api/patients/1 -> 200 {"id":1,"name":"Ana Beatriz Nogueira","birthDate":"1991-03-14","nationalId":"700012345678901","photoUrl":null,"active":true
  GET /api/patients/abc/encounters -> 404 {"error":{"message":"Paciente não encontrado.","statusCode":404,"details":null}}
  GET /api/patients/0x1/encounters -> 200 [{"id":6,"patientId":1,"startedAt":"2026-09-01T10:00","chiefComplaint":"Teste automatizado","notes":null},{"id
  GET /api/patients/1/encounters -> 200 [{"id":6,"patientId":1,"startedAt":"2026-09-01T10:00","chiefComplaint":"Teste automatizado","notes":null},{"id":
  GET /api/encounters/abc/medications -> 404 {"error":{"message":"Atendimento não encontrado.","statusCode":404,"details":null}}
  GET /api/encounters/1.5/medications -> 404 {"error":{"message":"Atendimento não encontrado.","statusCode":404,"details":null}}
  GET /api/encounters/1/medications -> 200 [{"id":1,"encounterId":1,"medication":"Dipirona 500mg","dosage":"1 comprimido de 6/6h se dor, por 3 dias"},{"
  POST /api/patients/abc/encounters -> 404 {"error":{"message":"Paciente não encontrado.","statusCode":404,"details":null}}
  GET /api/patients -> 200 [{"id":1,"name":"Ana Beatriz Nogueira","birthDate":"1991-03-14","nationalId":"700012345678901","photoUrl":null,"active":true}
  ```
  ```
  $ npm run gate   (cores removidas; filtrado)
  ✔ tipos ok
  ✔ no dependency violations found (34 modules, 63 dependencies cruised)
  ✔ regras de dependência respeitadas
  # tests 17
  # pass 10
  # fail 0
  # skipped 7
  ✔ testes verdes
  ⚠ gitleaks não instalado — checagem pulada (instale: https://github.com/gitleaks/gitleaks)
  GATE VERDE ✔ — pronto para PR (cole ESTA saída como evidência)
  EXIT=0
  real	0m10.354s        ← o PrismaClient não prendeu o processo de teste

  $ git diff --stat e98e650 -- src/services src/controllers src/routes tests
  (vazio)
  $ grep -rn "\.\./database" src/
  (nenhum)
  ```
  **O service não percebeu a troca:** diff vazio em services, controllers, rotas e testes. As mudanças ficaram em `src/repositories/*` (adapters + `prisma.ts`), `src/app.ts` (dotenv) e no LEIA-ME.
- **Revisão adversarial:** prevista ao fim da trilha ORM.
- **O que EU decidi:**
  - Substituir os adapters SQLite em vez de manter os dois.
  - Separar o R1 numa tarefa própria para preservar a prova do "service intocado".

---

## Tarefa: R1 — fechar a corrida da N1 (CNS duplicado → 409, nunca 500) · Trilha: ORM · Rota: agente
- **Ferramenta/modelo:** Claude Code (extensão VS Code) · Claude Opus 5.5, em Plan Mode
- **Origem:** achado R1 da revisão adversarial da trilha ARQ, aceito e adiado para a ORM, porque com o better-sqlite3 síncrono a corrida era só teórica.
- **Tarefa (agente: 4 campos):**
  ```
  ## Goal
  Fechar a corrida da N1: CNS duplicado responde 409 também sob concorrência.
  O adapter traduz a violação de UNIQUE (P2002) para um erro de DOMÍNIO declarado
  no port; o service traduz esse erro para ConflictError (409).

  ## Context
  @INVARIANTES.md (N1) @src/repositories/patients.repository.ts
  @src/services/patients.service.ts @src/middlewares/errorHandler.ts

  ## Constraints
  O repository não conhece HttpError (o erro de domínio é dele, o 409 é do
  service). Fora de escopo: encounters, medications, controllers, rotas, tests/,
  public/, régua. Sem libs novas. Mensagem do 409 idêntica à atual.

  ## Done when
  script de corrida (10 POSTs simultâneos × 5 rodadas): toda rodada = 1×201 + 9×409,
  zero 500, zero "[erro não tratado]";
  npm run gate: GATE VERDE (inclui o teste "CNS duplicado -> 409").
  ```
- **O que deu errado (e é a parte mais importante desta entrada):** antes de corrigir, reproduzi o defeito. **Com o Prisma, ele não era mais teórico. O ORM-3 tinha introduzido uma regressão real da N1**, e o gate continuava verde:
  ```
  $ npx tsx scratchpad/corrida.mts   (10 POSTs simultâneos, mesmo CNS, 5 rodadas — ANTES)
  rodada 1: {"201":1,"409":1,"500":8}
  rodada 2: {"201":1,"500":9}
  rodada 3: {"201":1,"500":9}
  rodada 4: {"201":1,"500":9}
  rodada 5: {"201":1,"500":9}
       44 [erro não tratado] PrismaClientKnownRequestError:
       44 Unique constraint failed on the fields: (`national_id`)
       44   code: 'P2002',
  ```
  44 de 45 duplicatas viraram 500. O teste de fumaça "CNS duplicado → 409" faz as duas requisições **em sequência**, e por isso nunca enxergaria a corrida. Lição registrada: **gate verde prova o que a suíte cobre; a suíte não cobre concorrência.**

  > **Correção posterior (revisão adversarial da trilha ORM):** as frases "a corrida era só teórica" e "o ORM-3 introduziu a regressão" estão **imprecisas**. O revisor rodou a versão `e98e650` (better-sqlite3) com 20 `createPatient` simultâneos no mesmo processo e obteve 1 ok + **19 × `SQLITE_CONSTRAINT_UNIQUE` (500)**. A corrida **já existia desde o ARQ-1**: o port assíncrono criou um ponto de intercalação (`await findByNationalId`), e as 20 checagens rodam antes de qualquer INSERT. Pelo HTTP ela não aparecia, porque cada requisição chega numa macrotask separada e a cadeia síncrona termina antes da próxima. O que o Prisma fez foi torná-la **visível pelo HTTP**, ao introduzir I/O assíncrono de verdade. O defeito nasceu de uma decisão minha de arquitetura (port async), não da troca de motor. Mantive o texto original acima porque o erro de diagnóstico também é dado.
- **Plano editado?** Uma decisão no Plan Mode: **manter o pré-check `findByNationalId` e também capturar a duplicidade**. O pré-check responde o caso comum sem exceção, e o catch fecha a janela. É o "caminho seguro" que o INVARIANTES N1 já descrevia, e a mensagem do 409 virou uma constante para não ser duplicada. Alternativa recusada: o adapter lançar `ConflictError` direto. Isso faria o repository conhecer HTTP e duplicaria a mensagem.
- **Mudanças:** `DuplicateNationalIdError` declarado **ao lado do port** (é parte do contrato: todo adapter deve lançá-lo); o adapter Prisma traduz `P2002` para esse erro e relança qualquer outro erro intacto; o service converte para `ConflictError`; o INVARIANTES N1 ganhou uma frase descrevendo isso.
- **Evidência de pronto:**
  ```
  $ npx tsx scratchpad/corrida.mts   (DEPOIS)
  rodada 1: {"201":1,"409":9}
  rodada 2: {"201":1,"409":9}
  rodada 3: {"201":1,"409":9}
  rodada 4: {"201":1,"409":9}
  rodada 5: {"201":1,"409":9}
  linhas '[erro não tratado]': 0

  $ npm run gate   (cores removidas; filtrado)
  ✔ tipos ok
  ✔ no dependency violations found (34 modules, 63 dependencies cruised)
  ✔ regras de dependência respeitadas
  ok 6 - POST /api/patients com CNS duplicado -> 409 (invariante N1)
  # tests 17
  # pass 10
  # fail 0
  # skipped 7
  ✔ testes verdes
  ⚠ gitleaks não instalado — checagem pulada (instale: https://github.com/gitleaks/gitleaks)
  GATE VERDE ✔ — pronto para PR (cole ESTA saída como evidência)
  EXIT=0

  $ git diff --stat -- src/controllers src/routes tests
  (vazio)
  ```
- **O que EU decidi:**
  - Aceitar o R1 na triagem e adiá-lo para a ORM, onde ele se tornaria real.
  - Fazer dele uma tarefa separada do ORM-3 (o diff do ORM-3 continua provando "service intocado").
  - Manter o pré-check junto com o catch.

---

## Tarefa: ORM-5 — baseline de migrations (e a aposentadoria do better-sqlite3) · Trilha: ORM · Rota: agente
- **Ferramenta/modelo:** Claude Code (extensão VS Code) · Claude Opus 5.5, em Plan Mode
- **Tarefa (agente: 4 campos):**
  ```
  ## Goal
  ORM-5: transformar o esquema atual na migration inicial (0_init) marcada como
  aplicada, sem recriar o banco; db:reset passa a ser prisma migrate reset + seed;
  o better-sqlite3 sai do projeto.

  ## Context
  @prisma/schema.prisma @prisma.config.ts @package.json @database/seed.sql
  @INVARIANTES.md (OP-1) @scripts/reset-db.ts @src/database.ts

  ## Constraints
  O banco real NÃO pode ser recriado na baseline (resolve --applied, não deploy).
  schema.sql fica intocado (vira histórico — OP-1). Sem libs novas.
  Fora de escopo: src/ (exceto apagar database.ts), tests/, public/, gate.sh, régua.
  O comando continua se chamando `npm run db:reset` (os testes e o README o citam).

  ## Done when
  npx prisma migrate status → "Database schema is up to date!";
  npx prisma migrate dev (sem mudança no schema) → "Already in sync", sem pedir reset;
  npm run db:reset → recria pelas migrations + seed (8 pacientes);
  após o reset, migrate diff --from-schema-datasource ... --exit-code → 0
    (o 0_init, executado do zero, reproduz exatamente o schema);
  npm run gate: GATE VERDE; nenhum import de better-sqlite3/database em src/ e scripts/.
  ```
- **Plano editado?**
  1. **Achado na exploração:** a SQL da baseline gerada pelo Prisma contém `Pragma writable_schema=1; CREATE UNIQUE INDEX "sqlite_autoindex_patients_1" …`. O `UNIQUE` inline do `schema.sql` virou um índice interno com o prefixo reservado `sqlite_`, e o Prisma o recria escrevendo direto no catálogo do SQLite. Por ser frágil, **o fluxo inteiro foi ensaiado numa cópia isolada no scratchpad antes de tocar o banco real**. O hash do banco real foi conferido antes e depois do ensaio (`fb0bf1d6…` = `fb0bf1d6…`).
  2. **Decisão minha:** remover `src/database.ts`, `scripts/reset-db.ts` e o `better-sqlite3` (+ `@types`), que ficaram sem uso. A versão anterior continua no histórico do git, e a régua segue vigiando o `better-sqlite3` caso alguém o traga de volta.
  3. O seed reaproveita o `database/seed.sql` existente via `migrations.seed` do `prisma.config.ts` (`prisma db execute`), sem lib nova e com uma fonte única dos dados fictícios.
- **O que deu errado (no ensaio, que existiu para isso):**
  1. **O Prisma bloqueou o `migrate reset` por ter sido invocado por um agente de IA:**
     ```
     Error: Prisma Migrate detected that it was invoked by Claude Code.
     You are attempting a highly dangerous action that can lead to devastating consequences ...
     ```
     O agente parou e me explicou o comando exato, o motivo, que o reset apaga os dados de forma irreversível, que só serve para banco de desenvolvimento, e a avaliação de risco: a cópia no scratchpad era descartável, e o `database/prontuario.db` é banco de desenvolvimento com dados fictícios e de teste. **Eu autorizei explicitamente** ("Sim, pode fazer o reset"), e o texto foi repassado ao Prisma em `PRISMA_USER_CONSENT_FOR_DANGEROUS_AI_ACTION`.
  2. **O seed falhou na 1ª tentativa:** `'prisma' não é reconhecido como um comando interno ou externo`. O comando de seed roda num shell sem `node_modules/.bin` no PATH. Corrigido para `npx prisma db execute …`, que funciona tanto via `npm run` quanto via `npx prisma migrate reset` direto.
  3. **Um teste meu foi inválido:** o "UNIQUE do CNS funciona?" deu "INSERIU DUPLICADO", mas só porque o seed tinha falhado e o banco estava vazio (o CNS testado não existia). Refeito inserindo o mesmo CNS duas vezes: a 2ª foi barrada com `P2002`.
  4. O `migration_lock.toml` **não** é criado pelo `resolve`/`reset`. Ele nasce no primeiro `migrate dev` que cria migration (AUTH-2). Não foi escrito à mão.
- **Evidência de pronto (projeto real):**
  ```
  $ npx prisma migrate diff --from-empty --to-schema-datamodel prisma/schema.prisma --script > prisma/migrations/0_init/migration.sql
  migrate diff exit=0 (40 linhas)
  migration.sql idêntico ao ensaiado
  $ npx prisma migrate resolve --applied 0_init
  Migration 0_init marked as applied.
  $ npx prisma migrate status
  1 migration found in prisma/migrations
  Database schema is up to date!
  $ npx prisma migrate dev --name nada
  Already in sync, no schema change or pending migration was found.

  $ npm run db:reset
  > prisma migrate reset --force
  Applying migration `0_init`
  Database reset successful
  Running seed command `npx prisma db execute --file database/seed.sql --schema prisma/schema.prisma` ...
  Script executed successfully.
  The seed command has been executed.
  exit=0
  $ contagens
  pacientes 8 | atendimentos 5 | prescricoes 3
  $ migrate diff --exit-code
  No difference detected.
  exit=0

  $ npm run gate   (cores removidas; filtrado)
  ✔ tipos ok
  ✔ no dependency violations found (32 modules, 61 dependencies cruised)
  ✔ regras de dependência respeitadas
  # tests 17
  # pass 10
  # fail 0
  # skipped 7
  ✔ testes verdes
  ⚠ gitleaks não instalado — checagem pulada (instale: https://github.com/gitleaks/gitleaks)
  GATE VERDE ✔ — pronto para PR (cole ESTA saída como evidência)
  EXIT=0
  ```
  Ensaio do zero (cópia no scratchpad, depois da correção do seed): `0_init` aplicado → índice `sqlite_autoindex_patients_1` recriado → `PRAGMA integrity_check: ok` → seed 8/5/3 → CNS duplicado barrado (`P2002`) → `migrate diff` sem diferença.
- **Observação sobre a régua:** o `pathNot: ^src/database\.ts$` da regra `so-repositories-importam-o-driver` ficou inócuo, porque o arquivo não existe mais. Não foi removido de propósito: a regra continua correta, e editar a régua de novo sem necessidade só polui o diff dela.
- **Revisão adversarial:** a seguir, cobrindo a trilha ORM inteira.
- **O que EU decidi:**
  - Remover o legado better-sqlite3 por completo.
  - Autorizar explicitamente os dois resets (ensaio e banco de desenvolvimento), depois de ler a avaliação de risco.

---

## Tarefa: revisão adversarial da trilha ORM (ORM-1..5 + R1) · Trilha: ORM · Rota: agente
- **Ferramenta/modelo:** subagente do Claude Code em **contexto novo** (Claude Opus 5.5), com o roteiro de `docs/code_review.md`. Recebeu só o enunciado da trilha. Foi proibido de editar o projeto e de rodar comandos destrutivos no banco do projeto.
- **Prompt (resumo):** revisar o working tree contra `e98e650` (fim da ARQ), na ordem do roteiro, com atenção extra a diferenças de comportamento entre better-sqlite3 e Prisma, comparando de fato as duas versões em vez de só raciocinar. Sem autofiltragem.
- **O que o revisor executou:** extraiu o `e98e650` com `git archive` (sem worktree no repositório). Comparou as duas versões com o app real: **39 requisições, 0 diferenças**. Rodou a corrida via HTTP e dentro do processo, aplicou o `0_init` num banco vazio e simulou uma migration futura no estilo AUTH. **Também foi bloqueado pelo Prisma no `migrate reset` e não contornou o bloqueio** (usou `migrate deploy` + `db execute` num banco vazio).
- **Triagem (8 aceitos de 14 ≈ 57%; O12 é informativo):**

  | # | Achado | Veredito | Motivo |
  |---|---|---|---|
  | O1 | A conexão em `src/repositories/prisma.ts` escapava da régua: `import { prisma } from "../repositories/prisma"` num service passava no gate (provado) | **Aceito** | A instância voltou para `src/database.ts`, que a regra `so-repositories-importam-o-driver` já vigia. **A régua não foi tocada**, e o `pathNot` que tinha ficado morto voltou a ter função. O `toIntId` foi para `repositories/ids.ts`. |
  | O2 | Clone do zero não sobe: sem `.env`, `db:reset` falha e testes dão 500 (provado) | **Aceito** | README: "Suba em 4 comandos" com `cp .env.example .env`, mais 2 linhas em "Problemas comuns". **Recusei a parte do `postinstall: prisma generate`**: o config exige `DATABASE_URL`, então o `npm install` falharia antes de o `.env` existir. O `db:reset` já gera o client. |
  | O3 | Banco por baseline × banco do zero: o índice do CNS é implícito num e explícito no outro (DROP falha só no legado) | **Aceito (doc)** | `prisma/LEIA-ME.md`: todo ambiente passa por `npm run db:reset`; nenhum banco legado fica. O do projeto já foi recriado. |
  | O4 | A concorrência da N1 não é coberta pelo gate | **Aceito** | `scripts/corrida-n1.ts` + `npm run check:n1` (exit ≠ 0 se a N1 quebrar), citado no Enforcement da N1 como camada 1. `tests/` é intocável, então o script fica fora dela. |
  | O5 | Falta `migration_lock.toml` | **Recusado** | O Prisma o cria no primeiro `migrate dev` que gera migration (AUTH-2). Escrever à mão um arquivo que o Prisma controla é desnecessário. |
  | O6 | `updatePhoto` com id inexistente lança `P2025` (antes era no-op) | **Recusado** | Inalcançável: o service garante a existência antes, e não existe rota de DELETE. Rever se surgir exclusão. |
  | O7 | Todo `P2002` em Patient vira "CNS duplicado" | **Recusado** | O `nationalId` é o único `@unique` além do id, e o comentário no adapter avisa isso. Filtrar por `meta.target` é código para um caso inexistente. |
  | O8 | `Int` do Prisma (32 bits) × rowid do SQLite (64 bits): id > 2³¹ fica inalcançável | **Aceito (doc)** | O comentário do `toIntId` (agora em `ids.ts`) foi corrigido e o limite registrado como aceito: num prontuário que começa no id 1, ele é inalcançável. |
  | O9 | Docs desatualizadas ou falsas (`repositories/LEIA-ME`, `schema.prisma`, `AGENTS.md`, README) | **Aceito** | Corrigidas. O LEIA-ME agora distingue ORM-3/4 (service intocado) de R1 (service mudou de propósito). O `AGENTS.md:24` voltou a ser verdade com o O1. |
  | O10 | `return getPatientById(id)` sem `await` dentro do `try` | **Recusado** | O `catch` só traduz `DuplicateNationalIdError`, que o `getPatientById` nunca lança. O resultado é idêntico com ou sem `await`. |
  | O11 | gitleaks pulado | **Aceito** | Pendente para antes da entrega (mesmo do R9 da ARQ). |
  | O12 | Escopo além do ORM-1..5: as aprovações estão registradas? | **Informativo** | Sim: triagem do R1 (ARQ), decisões do ORM-5 e o consentimento explícito para os resets, todos neste IA.md. |
  | O13 | PII em log: o `console.error` de erro do Prisma inclui os argumentos | **Recusado nesta trilha** | O `errorHandler` é anterior ao trabalho e está fora do escopo da ORM; o `toIntId` evita o caso comum. Reconsiderar na AUTH. |
  | O14 | `db:reset` é bloqueado para agentes de IA | **Aceito** | Nota no `AGENTS.md`: pare e peça consentimento ao humano. |
  | O15 | Cosméticos (desempate na ordenação, `tsconfig` com `scripts`, `pathNot` morto) | **Recusado** | O desempate mudaria a ordem observável. `scripts/` voltou a existir (O4) e o `pathNot` voltou a ter função (O1). |
  | + | O IA.md dizia "a corrida era só teórica / o ORM-3 introduziu" | **Aceito** | O revisor provou que a corrida existia no `e98e650` dentro do processo. A correção ficou **anotada** na entrada do R1, sem apagar o texto original. |

- **Evidência das correções:**
  ```
  ### O1 — 0) código atual:
  ✔ no dependency violations found (33 modules, 64 dependencies cruised)
  ### recaída: import { prisma } from "../database"; void prisma; // RECAIDA O1 (conexao)
    error so-repositories-importam-o-driver: src/services/patients.service.ts → src/database.ts
  x 1 dependency violations (1 errors, 0 warnings). 33 modules, 65 dependencies cruised.
  ### recaída: import { PrismaClient } from "@prisma/client"; void PrismaClient; // RECAIDA (client direto)
    error so-repositories-importam-o-driver: src/services/patients.service.ts → node_modules/@prisma/client/default.js
  x 1 dependency violations (1 errors, 0 warnings). 33 modules, 65 dependencies cruised.
  ### restaurado: arquivo idêntico
  ✔ no dependency violations found (33 modules, 64 dependencies cruised)
  ```
  ```
  ### O4 — 1) código atual: npm run check:n1
  rodada 1: 201×1 409×9 outros: [] ✔
  ...  (5 rodadas iguais)
  N1 OK ✔ — 1×201 + 9×409 em todas as rodadas
  exit=0
  ### 2) com o catch da N1 desligado:
  rodada 1: 201×1 409×1 outros: [500,500,500,500,500,500,500,500] ✘
  rodada 2: 201×1 409×0 outros: [500,500,500,500,500,500,500,500,500] ✘
  ...
  N1 QUEBRADA ✘ — CNS duplicado escapou do 409
  exit=1
  ### 3) restaurado: arquivo idêntico
  ```
  ```
  $ npm run gate   (cores removidas; filtrado)
  ✔ tipos ok
  ✔ no dependency violations found (33 modules, 64 dependencies cruised)
  ✔ regras de dependência respeitadas
  # tests 17
  # pass 10
  # fail 0
  # skipped 7
  ✔ testes verdes
  ⚠ gitleaks não instalado — checagem pulada (instale: https://github.com/gitleaks/gitleaks)
  GATE VERDE ✔ — pronto para PR (cole ESTA saída como evidência)
  EXIT=0
  $ git diff --numstat 6f19576 -- .dependency-cruiser.cjs gate.sh tests/ public/
  11	0	base-mini-prontuario-t3/.dependency-cruiser.cjs
  $ git diff --stat e98e650 -- src/controllers src/routes tests
  (vazio)
  ```
  Não verificado por mim: um clone 100% do zero seguindo o README novo. A base é a prova do revisor (com `.env`, sobe) e o `db:reset` já gera o client (visto na saída do ORM-5).
- **O que EU decidi:** a triagem acima. Destaques: aceitar mover a conexão para `database.ts` em vez de endurecer a régua; recusar o `postinstall`; e manter visível o meu erro de diagnóstico sobre a origem da corrida.

---

## Tarefa: AUTH-1..5 — identidade (401/403, users, register/login/me, requireAuth) · Trilha: AUTH · Rota: agente
- **Ferramenta/modelo:** Claude Code (extensão VS Code) · Claude Opus 5.5, em Plan Mode
- **Tarefa (agente: 4 campos):**
  ```
  ## Goal
  AUTH-1..5: UnauthorizedError/ForbiddenError; tabela users via prisma migrate dev;
  register/login/me com argon2 + JWT; schemas Zod; middleware requireAuth
  (aplicado só em GET /api/auth/me nesta tarefa).

  ## Context
  @src/errors/HttpError.ts @src/middlewares/auth.ts @src/routes/auth.routes.ts
  @src/validation/auth.schemas.ts @tests/auth.attacks.test.ts @requests.http (AUTH)
  @prisma/schema.prisma @src/repositories/patients.repository.ts (padrão port/adapter)
  @INVARIANTES.md (OP-1, OP-2)

  ## Constraints
  Sem libs novas (argon2, jsonwebtoken, zod já instalados). Schema só muda por
  `prisma migrate dev` (OP-1). JWT_SECRET só do .env (OP-2). Senha em texto puro
  nunca toca o banco nem a resposta. Payload do JWT: só id, name, role.
  Login nunca revela qual campo errou. Prisma só em src/repositories (régua).
  Fora de escopo: matriz de permissões nos recursos (AUTH-6/7/8), tests/, public/,
  gate.sh, régua.

  ## Done when
  npm run check e npm run arch verdes;
  tests/api.smoke.test.ts: 10/10;
  tests/auth.attacks.test.ts: setup, ATAQUE 4 e ATAQUE 5 verdes (acordados, sem SKIP);
    ATAQUES 1, 2, 3, 6 vermelhos (esperado — parte não guiada);
  script manual: register 201 (sem password/passwordHash na resposta), register
    repetido 409, login 200 {token, user}, me com token 200, me sem token 401,
    me com token adulterado 401; senha no banco é hash argon2 ($argon2id$...).
  ```
- **Plano editado?** Decisões tomadas no planejamento:
  1. **Divisão da trilha em duas tarefas:** esta (guiada) não aplica a matriz nos recursos. Consequência planejada: quando o login nasce, os ataques acordam e o **gate fica vermelho** até a parte sem guia, com os 4 ataques que dependem dela. O Done when nomeia quais passam e quais falham.
  2. **Contradição identificada:** o teste de fumaça 7 (`POST encounter` sem token → 201) e o ATAQUE 1 (a mesma requisição → 401) não podem passar juntos. O cabeçalho do teste de fumaça diz que ele é intocável "durante as trilhas ARQ e ORM". Fica para a parte sem guia.
  3. **Registro público aceita os 3 papéis (decisão minha):** segue o contrato do AUTH-4. **Risco aceito e documentado:** qualquer um pode se cadastrar como `admin`. Em produção, o registro seria fechado e só um admin criaria usuários. Isso não dá para fazer aqui sem quebrar o setup dos testes de ataque, que se registram sem token. Pela matriz, o admin não prescreve, o que limita o estrago.
  4. `AuthenticatedUser` mora no **service** de auth (e é reexportado pelo middleware): services não podem importar middlewares (a régua vale também para `import type`), e a regra de domínio da parte sem guia vai precisar desse tipo.
  5. `src/config.ts`: `getJwtSecret()` é o único lugar que lê o segredo. Quem assina e quem verifica usam a mesma função, e não há fallback hardcoded (OP-2).
  6. **Defesas além do pedido:** `algorithms: ["HS256"]` fixo no verify (fecha o ataque `alg: none`); `tokenPayloadSchema` (Zod) valida o payload, para não confiar cegamente em `jwt.verify`; **hash fictício** no login de e-mail inexistente (o tempo de resposta não revela quais e-mails existem).
- **O que deu errado (2 coisas, ambas pegas antes do commit):**
  1. **Bug no arquivo de testes do professor: os ataques nunca acordavam.** Com o login implementado, a suíte seguia `# skipped 7`, embora a sonda respondesse 400 (não 404):
     ```
     sonda POST /api/auth/login {} -> 400 {"error":{"message":"Dados inválidos no corpo da requisição.",...}}
     ```
     Causa: `quandoAuthExistir` calculava `skip: !authPronta` no **registro** do teste, e o `authPronta` só vira `true` no `before()` **assíncrono**, que roda depois. Minha primeira reprodução (com `before` síncrono) **não** reproduziu, o que contradizia a hipótese. Repeti com `before` assíncrono, como no teste real:
     ```
     # before() async terminou: pronta = true
     ok 1 - A: skip calculado no registro # SKIP ainda não pronta
     ok 2 - B: skip decidido dentro do teste
     # pass 1
     # skipped 1
     ```
     **Decisão minha:** corrigir **só o acordador** (`quandoAuthExistir` passa a decidir o skip dentro do teste, com `t.skip()`). Nenhuma asserção, ataque ou credencial mudou:
     ```
     $ git diff -U0 -- tests/
     -  test(name, { skip: !authPronta ? "trilha AUTH ainda não implementada" : false }, fn);
     +  // Skip decidido na EXECUÇÃO do teste, não no registro: o before()
     +  // assíncrono só descobre se o login existe DEPOIS que os testes foram
     +  // registrados — calculado no registro, `authPronta` era sempre false
     +  // e os ataques nunca acordavam. Nenhuma asserção mudou (ver IA.md).
     +  test(name, async (t) => {
     +    if (!authPronta) return t.skip("trilha AUTH ainda não implementada");
     +    await fn();
     +  });
     ```
     Sem essa correção, o Done when do Nível 2 ("7/7, zero SKIP") seria impossível. **A avisar o professor.**
  2. **O meu `requireAuth` devolvia 500 para o token adulterado do ATAQUE 2.** O script manual pegou:
     ```
     [erro não tratado] SyntaxError: Expected ',' or '}' after property value in JSON at position 84
         at Object.jwsDecode [as decode] (...node_modules\jws\lib\verify-stream.js:71:20)
         at requireAuth (...src\middlewares\auth.ts:53:19)
     A4 GET /me token ADULTERADO                    -> 500 {"error":{"message":"Erro interno do servidor.",...}}
     ```
     Trocar os 2 últimos caracteres do payload por `AA` deixa o JSON inválido, e o `jsonwebtoken` lança um `SyntaxError` comum, não um `JsonWebTokenError`. O meu `catch` só traduzia os erros "conhecidos" do JWT. É a "Dica de ouro" do slide, e eu caí nela por filtrar demais. Correção: o segredo é lido **fora** do `try` (ausente = bug de configuração, 500), e **qualquer** falha do `verify` vira 401.
- **Evidência de pronto:**
  ```
  $ npx prisma migrate dev --name create-users
  Applying migration `20261014124718_create_users`
  Your database is now in sync with your schema.
  ✔ Generated Prisma Client (v6.19.3) to .\node_modules\@prisma\client
  exit=0
  $ find prisma/migrations -type f
  prisma/migrations/0_init/migration.sql
  prisma/migrations/20261014124718_create_users/migration.sql
  prisma/migrations/migration_lock.toml        ← nasceu aqui (O5 da revisão ORM)
  ```
  O `migrate dev` **não pediu reset**, o que prova que a baseline do ORM-5 estava correta.
  ```
  $ npx tsx scratchpad/auth-manual.mts   (app real, porta efêmera — depois da correção)
  A1 register profissional                       -> 201 {"id":2,"name":"Dra. Manual","email":"manual.…@teste.local","role":"profissional"}
     register repetido                           -> 409 {"error":{"message":"Já existe um usuário com este e-mail.",...}}
     register senha curta (7)                    -> 400 {"error":{"message":"Dados inválidos no corpo da requisição.",...[{"field":"password",
  A2 login correto                               -> 200 {"token":"eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.…
     payload do JWT (decodificado, legível): {"id":2,"name":"Dra. Manual","role":"profissional","iat":1791982263,"exp":1791983163}
     GET /me com token                           -> 200 {"id":2,"name":"Dra. Manual","role":"profissional"}
     GET /me sem token                           -> 401 {"error":{"message":"Autenticação necessária.",...}}
     GET /me 'Basic xyz'                         -> 401 {"error":{"message":"Autenticação necessária.",...}}
  A4 GET /me token ADULTERADO                    -> 401 {"error":{"message":"Token inválido.",...}}
     GET /me token alg:none (role admin)         -> 401 {"error":{"message":"Token inválido.",...}}
  A7 GET /me token EXPIRADO                      -> 401 {"error":{"message":"Sessão expirada. Faça login novamente.",...}}
  A6 login senha errada                          -> 401 {"error":{"message":"Credenciais inválidas.",...}}
     login e-mail inexistente                    -> 401 {"error":{"message":"Credenciais inválidas.",...}}
     login senha curta '1'                       -> 401 {"error":{"message":"Credenciais inválidas.",...}}
     tempo médio login: e-mail EXISTE 82 ms | e-mail NÃO existe 91 ms
     no banco: password_hash = $argon2id$v=19$m=65536,t=3,p=4… | contém a senha em texto? false
  linhas '[erro não tratado]': 0
  ```
  ```
  $ npx tsx --test tests/auth.attacks.test.ts   (depois do acordador)
  ok 1 - setup: register dos dois papéis funciona (201 ou 409 se já existem)
  not ok 2 - ATAQUE 1 — sem token: POST encounter -> 401          expected: 401  actual: 201
  not ok 3 - ATAQUE 2 — token ADULTERADO: assinatura invalida -> 401  expected: 401  actual: 201
  not ok 4 - ATAQUE 3 — papel errado: recepcao tenta prescrever -> 403   expected: 403  actual: 201
  ok 5 - ATAQUE 4 — recepcao consegue o que a matriz permite: criar paciente -> 201
  ok 6 - ATAQUE 5 — login com senha errada -> 401 SEM revelar qual campo errou
  not ok 7 - ATAQUE 6 — regra de domínio: profissional B não prescreve no atendimento do profissional A   expected: 403  actual: 201
  # pass 3
  # fail 4
  # skipped 0

  $ npm run gate   (cores removidas; filtrado)
  ✔ tipos ok
  ✔ no dependency violations found (39 modules, 84 dependencies cruised)
  ✔ regras de dependência respeitadas
  # tests 17
  # pass 13
  # fail 4
  # skipped 0
  ✘ testes falharam
  GATE VERMELHO ✘ — 1 checagem(ns) falhando. Não entregue assim.
  EXIT=1
  ```
  **Vermelho esperado e planejado:** os 4 ataques que falham dependem da parte sem guia (as rotas de recurso ainda estão abertas: `actual: 201`). Os testes de fumaça seguem 10/10.
- **Resposta à pergunta do AUTH-4** (também vai para o README): o **registro** valida tamanho mínimo porque ali a regra protege o usuário (senha fraca não entra no sistema). No **login** a senha já existe, e qualquer resposta diferente de "credenciais inválidas" vira informação para o atacante. Um 400 para "senha curta" ao lado do 401 para "senha errada" revelaria a política de senhas (o atacante para de testar senhas curtas) e criaria um caminho que responde sem nunca conferir credenciais. No login, toda falha de credencial tem **uma resposta só**: 401 "Credenciais inválidas.". Pelo mesmo motivo, e-mail inexistente e senha errada recebem a mesma mensagem e o mesmo tempo de resposta.
- **Revisão adversarial:** prevista ao fim da trilha AUTH.
- **O que EU decidi:**
  - Registro público com os 3 papéis, com o risco documentado.
  - Corrigir só o acordador dos testes de ataque, sem tocar em nenhuma asserção, e avisar o professor.

---

## Tarefa: Atividade 1 — Arquitetura Hexagonal (portas e adaptadores) · Trilha: HEX · Rota: agente
- **Ferramenta/modelo:** omp (CLI) · Claude Opus 5.5
- **Base:** "Arquitetura Hexagonal" (Rafael Miguel, Chronicles of a Pragmatic Programmer) e "Arquitetura Hexagonal na era dos agentes" (Prof. Rogério Silva, artifact da disciplina).
- **Tarefa (agente: 4 campos):**
  ```
  ## Goal
  Reorganizar src/ nos papéis do hexágono: domain/ (entidades, papéis,
  DomainError com `codigo`), application/<contexto>/ (1 caso de uso = 1 classe
  com execute(); portas/ de saída), infra/ (adaptadores de saída: Prisma,
  argon2, JWT), presentation/ (rotas finas, controllers com arrow function,
  validar(schema), tratarErroGlobal + mapaDeErros, composicao.ts).

  ## Context
  @AGENTS.md @INVARIANTES.md @.dependency-cruiser.cjs @src/ (camadas atuais)
  Os dois textos acima (estrutura de pastas, CQS de método único, mapaDeErros).

  ## Constraints
  Contrato da API intocado: mesmas rotas, mesmos payloads, erro continua
  { error: { message, statusCode, details } } (o frontend depende dele).
  Sem libs novas, sem framework de DI. Schema/migrations intocados.
  Régua reescrita para os novos papéis — só mais estrita, nunca mais frouxa.
  tests/api.smoke.test.ts e tests/auth.attacks.test.ts intocados.

  ## Done when
  tsc e arch verdes; mesmos resultados de teste de antes da mudança
  (smoke 10/10; ataques: setup, 4 e 5 verdes; 1, 2, 3, 6 vermelhos = AUTH-6/7/8);
  check:n1 verde; cada regra nova da régua comprovadamente morde.
  ```
- **Decisões:**
  1. **Nomes:** papéis do hexágono e casos de uso em português, no infinitivo (`RegistrarPaciente`, `PrescreverMedicamento`, `AutenticarUsuario`), como no texto do professor. **Campos** de entidade continuam em inglês (`name`, `nationalId`...): são o contrato público da API e do frontend.
  2. **Contrato de erro mantido.** O texto usa `{ mensagem, codigo }`, mas mudar o corpo de erro é mudança de contrato público (exige aprovação humana, AGENTS.md). O `codigo` vive no domínio; a resposta HTTP não mudou.
  3. **`mapaDeErros` tipado por `Record<CodigoDeErro, number>`:** erro de domínio novo sem linha no mapa deixa o `tsc` vermelho. O enforcement subiu de "lembre-se" para teste (camada 2). Por isso não há `STATUS_PADRAO`.
  4. **Identidade também atrás de portas:** `CifradorDeSenhas` (argon2) e `ServicoDeTokens` (JWT) em `application/identidade/portas/`. O middleware `exigirAutenticacao` chama o caso de uso `IdentificarUsuario` e não conhece `jsonwebtoken` nem o segredo. Defesas mantidas: `algorithms: ["HS256"]`, payload validado por Zod (agora dentro do adaptador), hash fictício no login de e-mail inexistente (agora no caso de uso), `JWT_SECRET` ausente → 500 e não 401.
  5. **Erro de domínio vs. erro de borda:** regra de negócio → `DomainError` + `codigo`; forma da requisição (arquivo ausente, mimetype, header `Authorization` faltando) → `HttpError` de `presentation/erros/`. `ForbiddenError` (403) saiu porque ninguém o usava; ele volta como `DomainError` + linha no mapa quando o AUTH-6 nascer.
  6. **Régua reescrita** (`.dependency-cruiser.cjs`): as pastas antigas não existem mais, então as regras antigas não protegeriam nada. 6 regras novas: `dominio-nao-depende-de-ninguem` (nem pacote npm), `aplicacao-so-conhece-o-dominio` (nem pacote npm), `infra-nao-conhece-a-web`, `entrada-nao-conhece-a-saida` (só `composicao.ts` instancia adaptadores), `rotas-so-ligam-fios`, `so-repositorios-importam-o-driver` (a do ARQ-6, nos caminhos novos).
  7. **Teste do núcleo sem banco** (`tests/nucleo.test.ts`): `RegistrarPaciente` com repositório fake em memória. É a promessa do hexágono cobrada pelo gate.
- **Mudança de comportamento (só em caminho inalcançável):** "inseri e não achei" em paciente/encontro passou de 404 para 500 (`Error` comum), igual ao que o ARQ-3 já fazia em prescrição. Falha do servidor não é culpa do cliente.
- **Evidência de pronto:**
  ```
  ▶ 1/4 Tipos (tsc --noEmit)
  ✔ tipos ok
  ▶ 2/4 Arquitetura (dependency-cruiser)
  ✔ no dependency violations found (62 modules, 168 dependencies cruised)
  ▶ 3/4 Testes de API
  ✔ (smoke 10/10) · ✔ setup · ✔ ATAQUE 4 · ✔ ATAQUE 5 · ✔ N1 núcleo ×2
  ✖ ATAQUE 1, 2, 3, 6   ← os mesmos 4 de antes da mudança (AUTH-6/7/8, parte não guiada)
  ▶ 4/4 Segredos (gitleaks)
  ⚠ gitleaks não instalado — checagem pulada
  ```
  A régua morde. Uma violação plantada em cada camada, depois removida:
  ```
  error dominio-nao-depende-de-ninguem: src/domain/_x.ts → node_modules/zod/index.cjs
  error aplicacao-so-conhece-o-dominio: src/application/_x.ts → src/infra/repositorios/ids.ts
  error aplicacao-so-conhece-o-dominio: src/application/_x.ts → node_modules/express/index.js
  error infra-nao-conhece-a-web: src/infra/_x.ts → node_modules/express/index.js
  error entrada-nao-conhece-a-saida: src/presentation/controllers/_x.ts → src/infra/seguranca/CifradorArgon2.ts
  error rotas-so-ligam-fios: src/presentation/rotas/_x.ts → src/application/UseCase.ts
  error so-repositorios-importam-o-driver: src/domain/_x.ts → src/infra/database.ts
  x 10 dependency violations
  ```
  O teste do núcleo falha quando a checagem é revertida (removi a checagem de `buscarPorCns` e depois restaurei):
  ```
  ✖ N1 — RegistrarPaciente com CNS já cadastrado lança CnsDuplicadoError e não grava
  ```
  O mapa cobra o código novo (acrescentei `"NOVO_ERRO"` em `CodigoDeErro` e depois removi):
  ```
  src/presentation/erros/mapaDeErros.ts(10,14): error TS2741: Property 'NOVO_ERRO' is missing in type ...
  ```
  `npm run check:n1`: `N1 OK ✔ — 1×201 + 9×409 em todas as rodadas`.
  Script manual de identidade: register 201 / repetido 409 · login 200 com token · senha errada e e-mail inexistente → o mesmo 401 · me 200 · me sem token, com payload adulterado e com assinatura adulterada → 401 (nunca 500).
- **Revisão adversarial:** pendente.
- **O que EU decidi:** manter o contrato de erro em vez de copiar o `{ mensagem, codigo }` do texto; tipar o mapa para o `tsc` cobrar; reescrever a régua (as pastas antigas sumiram), sempre mais estrita.

---

## Tarefa: devolver o t3 à arquitetura em camadas (a hexagonal vai para um branch) · Trilha: ARQ · Rota: agente
- **Ferramenta/modelo:** omp (CLI) · Claude Opus 5.5
- **O que deu errado:** a refatoração hexagonal da tarefa anterior foi feita **no mesmo projeto da Atividade C**. Ao ler o enunciado (`Atividade-C-topico3-Arch-ORM-Auth.pdf`), apareceu o conflito com a Seção 3, regra 4: "a única mudança permitida na régua é o TODO ARQ-6 (que **adiciona** uma regra)". A hexagonal **reescreveu** o `.dependency-cruiser.cjs`. Além disso, o Nível 1 cobra "nenhum `import { db }` fora de `src/repositories/`", e essa pasta tinha deixado de existir. Era reprovação certa, mesmo com o gate verde.
- **Correção:**
  - a versão hexagonal ficou intacta no branch `atividade-hexagonal` (commit `294964e`);
  - no `main`, `src/`, a régua, `AGENTS.md`, `INVARIANTES.md`, `README.md`, `docs/code_review.md` e `src/repositories/LEIA-ME.md` voltaram ao estado do fim da ORM (`484dfdb`), com o AUTH-1..5 por cima;
  - saiu `tests/nucleo.test.ts`, que dependia dos caminhos hexagonais;
  - o histórico não foi reescrito: é um commit novo.
- **Evidência de pronto:** comparação arquivo a arquivo com `484dfdb`. Só diferem os arquivos do AUTH-1..5:
  ```
  DIFF src/errors/HttpError.ts
  DIFF src/middlewares/auth.ts
  DIFF src/routes/auth.routes.ts
  DIFF src/validation/auth.schemas.ts
  NEW src/config.ts
  NEW src/controllers/auth.controller.ts
  NEW src/repositories/users.repository.ts
  NEW src/services/auth.service.ts
  ```
  O gate voltou exatamente ao estado de antes da hexagonal:
  ```
  ✔ tipos ok
  ✔ no dependency violations found (39 modules, 84 dependencies cruised)
  ✔ smoke 10/10 · ✔ setup · ✔ ATAQUE 4 · ✔ ATAQUE 5
  ✖ ATAQUE 1, 2, 3, 6   (AUTH-6/7/8, próxima tarefa)
  ```
- **O que EU decidi:** a régua é contrato da atividade, não preferência de arquitetura. A hexagonal tem valor, mas como entrega separada (branch), não por cima da Atividade C.

---

## Tarefa: AUTH-6/7/8 — matriz de permissões e a regra "só quem registrou prescreve" · Trilha: AUTH · Rota: agente
- **Ferramenta/modelo:** omp (CLI) · Claude Opus 5.5
- **Tarefa (agente: 4 campos):**
  ```
  ## Goal
  Parte não guiada da AUTH: aplicar a matriz de permissões do README nas
  rotas e implementar "Prescrever: só no atendimento que registrou".

  ## Context
  @README.md (matriz) @tests/auth.attacks.test.ts (contrato 2) @requests.http (A1–A7)
  @src/middlewares/auth.ts @src/routes/*.routes.ts @src/services/medications.service.ts
  @src/repositories/encounters.repository.ts @prisma/schema.prisma @INVARIANTES.md (N2, OP-1)

  ## Constraints
  Papel se decide na porta (middleware); domínio se decide na cozinha (service).
  Autor do atendimento por migration (OP-1), sem vazar na resposta da API.
  Recepção continua criando paciente (ATAQUE 4). public/, gate.sh e régua intocados.
  Sem libs novas.

  ## Done when
  npm run gate VERDE: 7/7 de auth.attacks (zero SKIP), smoke verde;
  A1–A7 do requests.http com o status anotado; tela de login acende e mostra o papel;
  check:n1 verde.
  ```
- **Decisões:**
  1. **AUTH-6 `requireRole(...papeis)`** em `middlewares/auth.ts`: papel fora da lista → `ForbiddenError` (403). Roda depois do `requireAuth`. Se for montado sem ele, falha **fechado** (401), nunca deixa passar.
  2. **AUTH-7 nas rotas:** `router.use(requireAuth)` nos três routers. Pacientes: só o crachá, porque os três papéis podem (ATAQUE 4). Registrar atendimento: `requireRole("admin", "profissional")`. Ver prescrições: `requireRole("admin", "profissional")`. Prescrever: `requireRole("profissional")`. Ordem na esteira: 401 → 403 → 400 (Zod) → 404/409 (service). O upload confere o crachá **antes** de o multer gravar em disco.
  3. **AUTH-8, o coração:** migration `add_encounter_professional` (`professional_id` opcional, FK para `users`, `ON DELETE RESTRICT`: não se apaga quem assinou um atendimento). `createEncounter` grava o autor. `medications.service.createMedication` lê o autor por `findProfessionalId` (`undefined` = 404, `null` = atendimento sem autor = 403) e barra quem não é `profissional` ou não é o autor. O papel é **conferido de novo no service** de propósito: "nem admin prescreve" é regra de domínio e não pode depender de a rota ter sido montada certa.
  4. **`professional_id` fora da resposta** (`ENCOUNTER_FIELDS`): é dado de autorização. O contrato da API não muda.
  5. **Atendimentos do seed ficam sem autor (`null`):** ninguém prescreve neles. Inventar autor para dado histórico seria mentir no prontuário.
- **O que deu errado:**
  - **O teste de fumaça quebrou (esperado):** com a matriz aplicada, todas as rotas sem token passaram a dar 401. O cabeçalho do arquivo o declara intocável **nas trilhas ARQ e ORM**, e esta é a AUTH. **Decisão minha:** o arquivo passou a fazer login de um `profissional` no `before()` e mandar o crachá. Nenhuma asserção de status mudou. Só a prescrição passou a usar um atendimento registrado pelo próprio profissional, porque o atendimento 1 do seed não tem autor:
    ```
    -  const created = await api("/api/encounters/1/medications", {
    +  const encounter = await api("/api/patients/1/encounters", { ... });   // o profissional registra
    +  const created = await api(`/api/encounters/${encounterId}/medications`, {
    -  assert.equal(med.encounterId, 1);
    +  assert.equal(med.encounterId, encounterId);
    ```
  - **`scripts/corrida-n1.ts` passou a receber 401:** agora registra uma `recepcao` descartável e usa o token dela.
  - **`requests.http`:** o bloco AUTH foi descomentado e ligado por variáveis (`# @name loginProfissional` → `{{token}}`). O BLOCO 0 ganhou `Authorization`. A prescrição do item 12 usa o atendimento do item 9, e entrou o 12b (atendimento do seed → 403).
- **Evidência de pronto:**
  ```
  ✔ tipos ok
  ✔ no dependency violations found (39 modules, 94 dependencies cruised)
  ✔ ATAQUE 1 — sem token: POST encounter -> 401
  ✔ ATAQUE 2 — token ADULTERADO: assinatura invalida -> 401
  ✔ ATAQUE 3 — papel errado: recepcao tenta prescrever -> 403 (invariante N2)
  ✔ ATAQUE 4 — recepcao consegue o que a matriz permite: criar paciente -> 201
  ✔ ATAQUE 5 — login com senha errada -> 401 SEM revelar qual campo errou
  ✔ ATAQUE 6 — regra de domínio: profissional B não prescreve no atendimento do profissional A
  ℹ tests 22 · pass 22 · fail 0 · skipped 0
  GATE VERDE ✔ — pronto para PR
  ```
  (4/4 Segredos: gitleaks não está instalado nesta máquina, então a checagem foi pulada. Pela regra da casa, isso não conta como verde na entrega final.)

  Matriz inteira, medida contra o app real (script descartável):
  ```
  ação                                   admin prof recep sem
  Ver pacientes                          200  200  200  401
  Ver atendimentos                       200  200  200  401
  Criar paciente                         201  201  201  401
  Enviar foto                            200  200  200  401
  Registrar atendimento                  201  201  403  401
  Ver prescrições                        200  200  403  401
  Prescrever (atend. do profissional)    403  201  403  401
  Prescrever (atend. do admin)           403  403  403  401
  ```
  A7 (token expirado, com `JWT_EXPIRES_IN=2s`):
  ```
  antes de expirar: 200 {"id":29,"name":"A7","role":"profissional"}
  depois de 3s: 401 {"error":{"message":"Sessão expirada. Faça login novamente.","statusCode":401,"details":null}}
  ```
  `npm run check:n1`: `N1 OK ✔ — 1×201 + 9×409 em todas as rodadas`.

  Frontend: abri `http://localhost:3000` num navegador. A tela "Entrar" apareceu sozinha. Depois do login, o cabeçalho mostra "Dra. Front · **Profissional de saúde** · Sair" e a lista de pacientes carrega.
- **Revisão adversarial** (subagente `reviewer` em contexto novo, roteiro de `docs/code_review.md`). Ele mediu a matriz contra o app real e chegou à mesma tabela acima.

  | # | Achado | Veredito | Motivo |
  |---|---|---|---|
  | V1 | Token **válido** de usuário que não existe mais (ex.: emitido antes de um `db:reset`) → `POST encounter` estoura a FK de `professional_id` → **500** (provado com token assinado para o id 2147483000) | **Aceito** | Defeito real que este patch introduziu. `createEncounter` confere o autor via `usersRepository.findById` e responde 401 "Sessão inválida". Teste novo em `tests/auth.matriz.test.ts`, que **falha** com a checagem desligada (`✖ token VÁLIDO de usuário que não existe mais ... -> 401, nunca 500`). |
  | V2 | Atendimento registrado por admin nunca recebe prescrição (admin não prescreve, e nenhum profissional é o autor) | **Recusado** | É a leitura literal da matriz: admin registra, só o autor prescreve, admin não prescreve. A alternativa do revisor (gravar `null` quando o admin registra) **apaga quem registrou** o atendimento, e isso é dado de auditoria de prontuário. Se o professor quiser outro comportamento, a matriz muda primeiro. |
  | V3 | Registro público com papel escolhido pelo cliente: qualquer um se cadastra `admin`/`profissional` e anula a matriz | **Recusado nesta tarefa** | Anterior ao patch e já registrado como **risco aceito** no AUTH-1..5: o `setup` dos testes de ataque (contrato do professor) se registra sem token com `profissional` e `recepcao`. Fechar o registro quebra o contrato. Fica na autoavaliação como a primeira coisa a mudar fora da sala de aula. |
  | V4 | Controllers importam `currentUser` de `middlewares/auth` (AGENTS.md: controller "importa apenas services") | **Recusado** | `middlewares/` é utilitário de borda (AGENTS.md), e controller já importava `errors/`. A alternativa é `request.user!` espalhado: a mesma dependência, só que escondida. A régua não proíbe essa seta. |
  | V5 | Células da matriz sem teste automático: admin prescreve, recepção vê prescrições, atendimento sem autor, atendimento inexistente | **Aceito** | Invariante que não é executável é decoração. Entrou `tests/auth.matriz.test.ts` (5 testes) e o gate passou de 17 para 22. |
  | V6 | `migration_lock.toml` aparece como modificado | **Aceito (sem ação)** | É só LF/CRLF: `git diff` vem vazio e o arquivo não entra no commit. |

  Aceitação: 3 de 6 (50%).
- **O que EU decidi:** guardar o autor no atendimento e conferir no service. A regra precisa de um **dado** que o middleware não tem, que é exatamente a pergunta da última linha da matriz. Também decidi conferir o papel de novo no service, recusar V2 (auditoria vale mais que simetria) e manter V3 como risco documentado.
