# INVARIANTES.md — o que nunca pode quebrar

Anatomia de cada entrada: **invariante** (a regra) · **caminho
seguro** (como fazer certo) · **enforcement** (o que a torna
executável — porque *invariante que não é executável é decoração*).

Escada de enforcement: `advisório (texto) → teste → hook/CI`.
Regra de promoção: violou 1× → reescreva a entrada mais clara;
2× → vire teste; 3× → vire hook.

---

## A1 — Direção de dependência
- **Invariante:** dependências apontam para dentro do hexágono. `domain/` não importa de `application/`, `infra/` nem `presentation/` (nem pacote npm algum); `application/` só conhece `domain/`; `infra/` não conhece a web; `presentation/` só conhece `infra/` pela raiz de composição (`composicao.ts`); só `infra/repositorios/` conhece o driver do banco.
- **Caminho seguro:** precisa de algo externo no núcleo? Declare uma interface (porta) em `application/<contexto>/portas/`, implemente o adaptador em `infra/` e ligue os dois em `presentation/composicao.ts`.
- **Enforcement:** `npm run arch` (dependency-cruiser, regras `dominio-nao-depende-de-ninguem`, `aplicacao-so-conhece-o-dominio`, `infra-nao-conhece-a-web`, `entrada-nao-conhece-a-saida`, `rotas-so-ligam-fios`, `so-repositorios-importam-o-driver`) — **camada 2 (teste)**, dentro do `gate.sh`. *Estado atual: VERDE.* A promessa do hexágono também é cobrada: `tests/nucleo.test.ts` roda `RegistrarPaciente` com repositório fake, sem banco.

## N1 — CNS único
- **Invariante:** dois pacientes jamais compartilham `national_id`. Tentativa de duplicar responde `409`, nunca `500`.
- **Caminho seguro:** a checagem mora no caso de uso `RegistrarPaciente` (e no `UNIQUE` do banco como última linha de defesa). Nunca insira paciente direto pelo repositório fora do caso de uso. Honestidade técnica: entre o SELECT e o INSERT existe uma janela de corrida — o `UNIQUE` é quem fecha a porta de verdade. Quando ele fecha, o adaptador traduz a violação (`P2002` no Prisma) para o mesmo `CnsDuplicadoError` do domínio, e o `mapaDeErros` responde `409`.
- **Enforcement:** `tests/nucleo.test.ts` (núcleo isolado: falha se a checagem do caso de uso for removida) e `tests/api.smoke.test.ts` ("CNS duplicado → 409", ponta a ponta) — **camada 2**, dentro do gate — cobrem o caso SEQUENCIAL. A concorrência é coberta por `npm run check:n1` (`scripts/corrida-n1.ts`: 10 POSTs simultâneos × 5 rodadas → 1×201 + 9×409) — **camada 1** (roda à mão), candidata a subir para o gate.

## N2 — Prescrição exige papel autorizado
- **Invariante:** `POST /api/encounters/:id/medications` só com papel `profissional` (e a regra fina de domínio da trilha AUTH: só quem registrou o atendimento prescreve nele). `recepcao` recebe `403`; sem token, `401`.
- **Caminho seguro:** o *quem é você* fica no middleware (adaptador de entrada); a regra fina fica no caso de uso (`PrescreverMedicamento`) — jamais espalhada em rotas.
- **Enforcement:** hoje **camada 1 (advisório)** — sobe para camada 2 quando a trilha AUTH existir: `tests/auth.attacks.test.ts` liga sozinho e o gate passa a cobrar os 401/403.

## OP1 — Esquema só muda por migration
- **Invariante:** a partir da trilha ORM, nenhuma mudança de esquema fora de `prisma migrate`. `schema.sql` vira histórico; editar o `.db` na mão é corromper a linha do tempo.
- **Caminho seguro:** `npx prisma migrate dev --name descreva-a-mudanca`; migration aplicada nunca é editada — cria-se outra.
- **Enforcement:** **camada 1 (advisório)** + revisão de PR (qualquer diff em `prisma/migrations/` exige aprovação humana explícita — ver AGENTS.md § Do-not).

## OP2 — Segredo nunca encosta no repositório
- **Invariante:** `JWT_SECRET` e afins vivem só no `.env` (gitignorado). Nenhum token, senha ou chave em código, teste, requests.http commitado ou log.
- **Caminho seguro:** `.env.example` documenta as chaves sem os valores; `process.env` é o único acesso.
- **Enforcement:** `gitleaks` no `gate.sh` — **camada 2**, promovível a hook de pre-commit (camada 3) na primeira violação real.
