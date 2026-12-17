# AGENTS.md — mini-prontuario-t3

Leia isto antes de qualquer tarefa. Cada linha daqui é paga em
toda mensagem da sessão — por isso o arquivo é curto de propósito.

## Stack
Node 22 · Express 5 · TypeScript strict · Prisma 6 (SQLite; o
better-sqlite3 saiu na trilha ORM) · Zod 4 · Multer.
Frontend vanilla em `public/` — **fora do escopo de qualquer tarefa**.

## Comandos
- `npm run dev` — sobe em http://localhost:3000
- `npm run db:reset` — `prisma migrate reset --force`: recria pelas migrations + seed.
  O Prisma BLOQUEIA esse comando quando chamado por agente de IA: pare e peça
  consentimento explícito ao humano (ele apaga todos os dados).
- `npm run check:n1` — prova de concorrência da invariante N1 (CNS → 409)
- `npm run check` — `tsc --noEmit`
- `npm run arch` — dependency-cruiser (regras de camada)
- `npm run test` — testes de API (porta efêmera)
- `npm run gate` — tudo acima na ordem. **É o "Done when" padrão.**
- Teste manual: `requests.http` (extensão REST Client)

## Layout (Arquitetura Hexagonal) e a Regra da Dependência
- `src/domain/` entidades, papéis, erros de domínio →
  **ZERO imports** (nem de outra camada, nem de pacote npm)
- `src/application/<contexto>/` casos de uso (1 classe = 1 operação,
  único método `execute()`) + `portas/` (interfaces de saída) →
  importa só `domain/`, **nenhum pacote npm**
- `src/infra/` ADAPTADORES de saída: `repositorios/` (Prisma),
  `seguranca/` (argon2, JWT). `infra/database.ts` = conexão; só
  `infra/repositorios/` a importa
- `src/presentation/` ADAPTADORES de entrada: `rotas/` (só ligam
  fios), `controllers/`, `middlewares/`, `schemas/` (Zod), `erros/`
- `src/presentation/composicao.ts` — raiz de composição: o ÚNICO
  arquivo fora de infra/ que instancia adaptadores
As regras acima são EXECUTÁVEIS: `.dependency-cruiser.cjs`.

## Convenções que divergem do padrão
- Caso de uso no infinitivo do domínio: `RegistrarPaciente`,
  `ObterPaciente`, `PrescreverMedicamento`. Antes de criar um,
  copie a forma de um irmão em `application/pacientes/`.
- Toda dependência externa de caso de uso é uma porta (interface)
  em `application/<contexto>/portas/`, injetada pelo construtor.
- Controller é classe; método de rota é arrow function de campo
  (`metodo = async (req, res) => {...}`) — nunca `.bind(this)`.
  Sem try/catch: o Express 5 leva o erro ao `tratarErroGlobal`.
- Rota só faz `validar(schema) → controller.metodo`.
- Erro de regra = classe em `domain/DomainError.ts` com `codigo`
  (string), nunca status HTTP. O status mora em
  `presentation/erros/mapaDeErros.ts` (o `tsc` cobra a linha).
  Erro de forma da requisição (arquivo ausente, header faltando)
  = `HttpError` de `presentation/erros/`.
- Todo erro sai por `presentation/middlewares/tratarErroGlobal.ts`
  no contrato `{ error: { message, statusCode, details } }`.
  Nenhum `res.status().json({ error })` manual fora dele, e
  nenhum `instanceof` novo lá dentro — linha nova no mapa.
- Banco fala `snake_case`; API fala `camelCase`. A tradução mora
  no adaptador de `infra/repositorios/` — nunca vaza para cima.
- SQL sempre parametrizado (`?`). Concatenação de string em query
  é defeito, não estilo.
- Teste de caso de uso usa repositório FAKE (porta em memória),
  nunca banco — ver `tests/nucleo.test.ts`.

## Escopo fechado de bibliotecas (vale para você também)
Permitidas nesta etapa: `express`, `better-sqlite3`, `zod`,
`multer`, `prisma`/`@prisma/client`, `argon2`, `jsonwebtoken`,
`dotenv`. **Não instale nada além disso.** Se a solução "precisa"
de outra lib, pare e pergunte ao humano.

## Do-not
- Não tocar em `public/`, `database/schema.sql` (histórico) nem
  em migrations já aplicadas.
- Não editar `gate.sh` ou `.dependency-cruiser.cjs` para "passar".
  Gate desabilitado = entrega reprovada.
- Não criar camadas/abstrações fora das trilhas TODO sem discutir
  (`INVARIANTES.md` explica o porquê).
- Segredos só via `.env` (nunca hardcode, nunca commit).
- Alterações em migration, contrato de API ou auth exigem
  aprovação explícita do humano antes de aplicar.

## Invariantes
Estão em `INVARIANTES.md` — leia antes de tarefas que toquem
CNS, papéis de usuário, migrations ou dependências entre camadas.
