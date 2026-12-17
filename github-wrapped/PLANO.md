# PLANO.md — GitHub Wrapped (Next.js 16 + Supabase)

Plano de implementação feito com o agente a partir do enunciado em Markdown.
São 10 etapas, uma para cada recurso do Next.js, mais a preparação e a
entrega. Cada etapa termina com o app rodando e um commit. O campo
**Aprendizado** guarda o que ficou da etapa.

Versão instalada: **Next.js 16.5.3**, com Cache Components e Partial
Prefetching ligados pelo `create-next-app`. Toda decisão abaixo foi conferida
na documentação **que vem no pacote** (`node_modules/next/dist/docs/`), como
pede o `AGENTS.md`.

---

## Etapa 0 — Preparação
- `npx create-next-app@latest github-wrapped --yes` (TypeScript, Tailwind,
  App Router, Cache Components).
- `@supabase/supabase-js` e `server-only`.
- `supabase/schema.sql`: script do enunciado, mais duas views
  (`wrapped_ranking` e `reaction_counts`) e um índice em
  `reactions.wrapped_id`.
- `lib/github.ts` (API do GitHub), `lib/metrics.ts` (cálculo puro),
  `lib/supabase.ts` (cliente do servidor), `lib/wrapped.ts` (leituras e
  escritas no banco), `lib/constantes.ts` (o que o cliente também usa).

**Aprendizado:** o `AGENTS.md` gerado avisa que o Next 16 não é o que o modelo
conhece de treino, e isso se confirmou. `error.tsx` recebe `retry` (não mais
`reset`), e `params` é uma `Promise`. Com Cache Components, todo dado que só
existe na requisição precisa de um `<Suspense>` acima. Isso vale para
`params`, banco, API e até `useParams()` num Client Component (o player deu
`blocking-prerender-client-hook` no dev até ganhar o seu `<Suspense>`).

## Etapa 1 — Sistema de Roteamento
- Rotas estáticas: `/` e `/ranking`. Dinâmicas: `/[usuario]` e
  `/[usuario]/[tela]`.
- Route groups: `(site)`, que dá o cabeçalho comum, e `(player)`, que dá o
  layout das telas. Nenhum dos dois entra na URL.
- Intercepting route: `[usuario]/@modal/(.)compartilhar` abre "Compartilhar"
  como modal. A página completa fica em `[usuario]/compartilhar`.

**Aprendizado:** o `(.)` é relativo a **segmento de rota**, não a pasta. O
`@modal` e o `(player)` não contam. Navegando dentro do app, aparece o modal;
com F5 ou o link direto, aparece a página inteira. O `default.tsx` do slot
evita o 404 quando nada está interceptado.

## Etapa 2 — Sistema de Layouts
- Layout raiz: `metadata` com `title.template`, e `next/font` com Geist e
  Space Grotesk.
- Layout do player em `[usuario]/(player)/layout.tsx`.

**Aprendizado:** o enunciado sugere `[tela]/layout.tsx`, mas um layout dentro
do segmento dinâmico pertence a **um valor** do segmento. Trocar de tela
remonta esse layout, e a barra de progresso recomeçaria. Subindo um nível,
para o grupo `(player)`, o layout é o mesmo para todas as telas e não remonta.
Testei com um layout temporário em `[tela]/`: depois de "Próxima", ele era um
elemento novo no DOM, e a barra do `(player)` continuava o mesmo elemento.

## Etapa 3 — Sistema de Navegação
- `<Link>` nos segmentos da barra, em anterior/próxima, na capa e no ranking.
- `useRouter().push` no avanço automático (fim da animação da barra), nas
  setas ← → e no clique na metade esquerda/direita. `router.prefetch` deixa a
  próxima tela pronta.

**Aprendizado:** `<Link>` já pré-carrega o que está visível. O `useRouter`
serve para navegar a partir de **eventos** (timer, teclado) que não são
cliques em link.

## Etapa 4 — Loading e Streaming
- `[tela]/loading.tsx`: esqueleto só do conteúdo da tela, porque o player
  fica no layout acima.
- Home e Ranking com dois `<Suspense>` independentes cada um.

**Aprendizado:** `loading.tsx` é açúcar para um `<Suspense>` em volta da
`page`. Com Cache Components, o que fica fora dos `<Suspense>` vira o shell
estático, servido na hora: no `next build`, `/` e `/ranking` saem como
estáticas (`○`, revalidando a cada minuto), e as rotas de usuário como
parcialmente pré-renderizadas (`◐`). Efeito colateral: como o `notFound()`
roda dentro do streaming, a página 404 aparece com status 200.

## Etapa 5 — Tratamento de Erros
- `notFound()` com `[usuario]/not-found.tsx` para login impossível ou usuário
  que o GitHub responde 404.
- `[usuario]/error.tsx` e `[tela]/error.tsx` com "Tentar de novo" (`retry()`)
  para limite da API (403/429) ou banco fora do ar.

**Aprendizado:** erro lançado dentro de `'use cache'` atravessa uma fronteira
de serialização e perde a classe. Por isso o 404 do GitHub volta como `null`
(resultado esperado, pode ir para o cache), e o limite estourado **lança**,
para não ser guardado no cache e chegar ao `error.tsx`.

## Etapa 6 — Server Components
- Toda busca de dados acontece em Server Components (páginas, `ListaRanking`,
  `Compartilhar`).
- `'use client'` só onde há estado ou evento do navegador: `Player`,
  `Reacoes`, `FormGerar`. Por exigência do Next.js, também `error.tsx`
  (error boundary) e `Modal` (fechar exige `router.back()`). O conteúdo do
  modal continua Server Component.

**Aprendizado:** o modal é um *client wrapper* com *server children*. O
componente cliente recebe o conteúdo já renderizado no servidor como
`children`. Com Cache Components, a rota de onde se saiu fica guardada
escondida (`<Activity>`). Depois de fechar o modal, ele continua no DOM, mas
invisível. Na hora de testar, conta a visibilidade, não a existência do
elemento.

## Etapa 7 — Busca de Dados
- `lib/github.ts` e `lib/wrapped.ts` importam `server-only`: se um Client
  Component os importar, o build quebra. `GITHUB_TOKEN` e
  `SUPABASE_SECRET_KEY` não têm `NEXT_PUBLIC_`.

**Aprendizado:** a proteção real do segredo é estrutural (`server-only` mais a
falta de `NEXT_PUBLIC_`), não depende de disciplina.

## Etapa 8 — Sistema de Cache
- `buscarPerfil` e `buscarDadosGithub`: `'use cache'`, `cacheLife('hours')`,
  `cacheTag('github-<usuario>')`.
- `buscarWrapped`: `cacheLife('hours')`, `cacheTag('wrapped-<usuario>')`.
- `buscarRanking`: `cacheLife('minutes')`, `cacheTag('ranking')`.

**Aprendizado:** argumentos viram parte da chave do cache. `cookies()` e
`headers()` não podem ser lidos dentro de `'use cache'`, então o cliente do
Supabase não depende de cookies. Em serverless, o cache em memória não
sobrevive entre instâncias. O que persiste é o que entrou no shell
pré-renderizado.

## Etapa 9 — Server Actions
- `gerarWrapped` (com `useActionState`): valida o login, busca, calcula, faz
  upsert, chama `updateTag('wrapped-<u>')` e `updateTag('ranking')` e
  redireciona.
- `atualizarWrapped`: `updateTag('github-<u>')` antes de buscar de novo e
  regravar.
- `reagir` (com `useActionState` e estado pendente): valida o tipo, grava e
  chama `updateTag`.

**Aprendizado:** `updateTag` só existe em Server Action. Ele garante "ler o
que acabei de escrever": a próxima leitura espera o dado novo e a rota atual é
renderizada de novo na resposta da action. Conferi no log do dev que, na
mesma action, a busca logo depois de `updateTag('github-<u>')` vai de novo à
API (3 requisições gastas). Por isso "Atualizar" não precisou de uma segunda
função sem cache.

## Etapa 10 — API Routes
- `GET /api/wrapped/[usuario]`: o JSON salvo, ou 404.
- `POST /api/wrapped/[usuario]/view`: chama a função SQL `increment_views`,
  sem corrida.

**Aprendizado:** Route Handler não pode usar `updateTag`. O equivalente é
`revalidateTag(tag, 'max')`, que serve o valor velho enquanto busca o novo
(stale-while-revalidate). Para um contador de visualizações, isso basta.

## Entrega
- Deploy na Vercel com `SUPABASE_URL`, `SUPABASE_SECRET_KEY` e
  `GITHUB_TOKEN`.
- README com a tabela "requisito → arquivo".
- Vídeo (narrado por mim).
