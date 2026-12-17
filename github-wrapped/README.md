# GitHub Wrapped — Next.js 16 + Supabase

A retrospectiva do ano de um usuário do GitHub em telas no estilo *stories*.
Cada Wrapped gerado fica salvo no banco e ganha um link público.

Atividade prática de Next.js. Programação para Internet II, IFPI, ADS IV, 2026.2.

- **App publicado:** https://github-wrapped-flame.vercel.app
- **Plano de desenvolvimento e aprendizado por etapa:** [`PLANO.md`](PLANO.md)
- **Script do banco:** [`supabase/schema.sql`](supabase/schema.sql)

## Stack

| Camada | Tecnologia |
|---|---|
| Framework | Next.js 16.5 (App Router, Cache Components, Partial Prefetching) + TypeScript |
| Banco | Supabase (Postgres), acessado só pelo servidor com `@supabase/supabase-js` |
| Dados externos | API REST do GitHub |
| Estilo | Tailwind CSS 4 |
| Hospedagem | Vercel (Hobby) |

Não há backend separado. Server Components, Server Actions e Route Handlers
do próprio Next.js fazem o papel de servidor.

## Como rodar localmente

```bash
npm install
cp .env.example .env.local   # preencha as três variáveis (abaixo)
npm run dev                  # http://localhost:3000
```

**Banco na nuvem:** crie um projeto no Supabase e rode `supabase/schema.sql`
inteiro no SQL Editor.

**Banco local (opcional, precisa de Docker):** `npx supabase start` sobe o
Postgres e a API REST com a configuração de `supabase/config.jsonc`. Depois
rode o schema no banco local:

```bash
docker exec -i supabase_db_github-wrapped psql -U postgres < supabase/schema.sql
```

No `.env.local`, use `SUPABASE_URL=http://127.0.0.1:54321` e a chave secreta
local que o Supabase CLI documenta.

## Variáveis de ambiente

Todas ficam **só no servidor**: nenhuma leva `NEXT_PUBLIC_`, e os arquivos
que as leem importam `server-only`.

| Variável | Obrigatória | Para quê |
|---|---|---|
| `SUPABASE_URL` | sim | URL do projeto (Project Settings → API) |
| `SUPABASE_SECRET_KEY` | sim | Chave secreta (`sb_secret_…`). Ignora o RLS, por isso só o servidor a usa |
| `GITHUB_TOKEN` | recomendada | Token fine-grained **sem permissões** (só dados públicos). Sem ele, o limite é 60 requisições/hora; com ele, 5.000 |

Na Vercel, as mesmas três vão em *Settings → Environment Variables*.
`VERCEL_PROJECT_PRODUCTION_URL` é preenchida pela própria Vercel e monta o
link público da tela "Compartilhar".

## Requisito → arquivo(s)

| # | Recurso | Onde foi atendido |
|---|---|---|
| 1 | **Roteamento** | Estáticas: `app/(site)/page.tsx` (`/`) e `app/(site)/ranking/page.tsx`. Dinâmicas: `app/(site)/[usuario]/page.tsx` e `app/(site)/[usuario]/(player)/[tela]/page.tsx`. Route groups: `(site)` e `(player)`. Intercepting route (modal): `app/(site)/[usuario]/@modal/(.)compartilhar/page.tsx`. Página completa: `app/(site)/[usuario]/compartilhar/page.tsx`. Slot: `@modal/default.tsx`, `@modal/page.tsx` e `@modal/[...resto]/page.tsx` |
| 2 | **Layouts** | Raiz com `metadata` e `next/font` (Geist e Space Grotesk): `app/layout.tsx`. Player que persiste entre as telas: `app/(site)/[usuario]/(player)/layout.tsx` com `components/Player.tsx`. Cabeçalho do grupo: `app/(site)/layout.tsx`. Slot do modal: `app/(site)/[usuario]/layout.tsx` |
| 3 | **Navegação** | `<Link>` na barra de progresso, em anterior/próxima, na capa e no ranking (`components/Player.tsx`, `components/ListaRanking.tsx`, `app/(site)/[usuario]/page.tsx`). `useRouter` no avanço automático, nas setas ← → e no clique em metade da tela (`components/Player.tsx`). `router.back()` fecha o modal (`components/Modal.tsx`) |
| 4 | **Loading e Streaming** | `app/(site)/[usuario]/(player)/[tela]/loading.tsx`. Dois `<Suspense>` independentes na Home (`app/(site)/page.tsx`) e no Ranking (`app/(site)/ranking/page.tsx`) |
| 5 | **Erros** | `notFound()` em `lib/usuario-da-rota.ts`, na capa (GitHub responde 404), na tela (tela inválida) e no compartilhar. A página própria é `app/(site)/[usuario]/not-found.tsx`. `error.tsx` com "Tentar de novo" (`retry()`): `app/(site)/[usuario]/error.tsx` e `app/(site)/[usuario]/(player)/[tela]/error.tsx` |
| 6 | **Server Components** | Todas as páginas e `components/ListaRanking.tsx`, `components/Telas.tsx` e `components/Compartilhar.tsx` buscam dados no servidor. `'use client'` aparece só em `Player.tsx`, `Reacoes.tsx` e `FormGerar.tsx`, além do que o Next.js exige: os `error.tsx` e o `Modal.tsx` (fechar pede `router.back()`; o conteúdo do modal continua Server Component) |
| 7 | **Busca de dados** | `lib/github.ts` (API do GitHub, token no cabeçalho), `lib/wrapped.ts` (banco), `lib/supabase.ts` (cliente com a chave secreta) e `lib/metrics.ts` (cálculo). Todos os de servidor importam `server-only` |
| 8 | **Cache** | `'use cache'` + `cacheLife` + `cacheTag`: `buscarPerfil` e `buscarDadosGithub` em `lib/github.ts` (`hours`, tag `github-<usuario>`); `buscarWrapped` (`hours`, tag `wrapped-<usuario>`) e `buscarRanking` (`minutes`, tag `ranking`) em `lib/wrapped.ts` |
| 9 | **Server Actions** | `lib/actions.ts`: `gerarWrapped` (valida, salva e redireciona; `useActionState` em `components/FormGerar.tsx`), `reagir` (`useActionState` com estado pendente em `components/Reacoes.tsx`) e `atualizarWrapped` (botão "Atualizar dados" na capa). As três chamam `updateTag` depois de gravar |
| 10 | **API Routes** | `GET /api/wrapped/[usuario]`: `app/api/wrapped/[usuario]/route.ts` (404 se não existir). `POST /api/wrapped/[usuario]/view`: `app/api/wrapped/[usuario]/view/route.ts`, chamado pelo player uma vez por sessão |

**Bônus feito:** avatares otimizados com `next/image`, liberando
`avatars.githubusercontent.com` em `images.remotePatterns` (`next.config.ts`).

## O que mudou em relação à estrutura sugerida

- **Player em `[usuario]/(player)/layout.tsx`, não em `[tela]/layout.tsx`.**
  Um layout dentro do segmento dinâmico `[tela]` pertence a um valor do
  segmento: trocar de tela o remonta. Testei pondo um layout temporário em
  `[tela]/` e marcando o elemento no DOM. Depois de "Próxima", o layout de
  `[tela]` era um elemento novo, e a barra do grupo `(player)` era o mesmo.
  Subir um nível para um route group mantém a barra montada e ainda cumpre o
  requisito de route group.
- **`@modal/page.tsx` e `@modal/[...resto]/page.tsx`** (os dois devolvem
  `null`). Um slot paralelo que não casa com a nova URL continua mostrando o
  que mostrava. Essas páginas fecham o modal quando se sai dele por um link
  (padrão da documentação de Parallel Routes).
- **`lib/constantes.ts`:** telas, reações e validação do login ficam num
  módulo neutro, que os Client Components também importam. `lib/wrapped.ts`
  concentra as consultas ao banco e `lib/usuario-da-rota.ts` valida o
  segmento `[usuario]`.
- **Duas views no banco** (`wrapped_ranking` e `reaction_counts`) e um índice
  em `reactions.wrapped_id`. O ranking "mais reagidos" precisa agrupar, e o
  cliente REST do Supabase não faz `GROUP BY`.

## Decisões e limites conhecidos

- **Ano:** é o ano em que o Wrapped é gerado. "Repositórios públicos",
  "seguidores" e "estrelas" são os totais da conta, porque a API não dá
  esses números por ano. Por isso a tela também mostra quantos repositórios
  foram criados no ano.
- **Ritmo:** a API de eventos devolve só os últimos 30 dias (até 300
  eventos), e a tela avisa isso. Os horários são contados no fuso de Brasília.
- **Status HTTP do `notFound()`:** a capa e as telas leem `params` dentro de
  um `<Suspense>`, o que o Cache Components exige para ter shell estático. A
  página de 404 aparece certa, mas o status já saiu como 200 quando o
  streaming começou. A API (`/api/wrapped/...`) responde 404 de verdade.
- **Visualizações:** uma por sessão do navegador (`sessionStorage`), sem
  autenticação. É um contador de interesse, não uma métrica auditável.
- **Usuário chamado `ranking`:** a rota estática `/ranking` tem prioridade
  sobre `/[usuario]`.
- **Modal depois de reagir, só na Vercel:** logo depois de uma reação, o
  link "Compartilhar" abre a página inteira em vez do modal. O roteador busca
  a rota interceptada e cai para uma navegação completa. Sem reagir antes, o
  modal abre normalmente na Vercel. Com `next start` local, abre como modal
  mesmo depois de reagir. A causa não foi isolada; o conteúdo aparece certo
  nos dois casos.
