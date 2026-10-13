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
