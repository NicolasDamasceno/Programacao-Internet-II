-- ============================================================
-- GitHub Wrapped — esquema do banco (Supabase / Postgres)
-- Rode inteiro no SQL Editor do Supabase (ou `supabase db query`).
-- Partiu do script do enunciado; as extensões estão marcadas.
-- ============================================================

create table wrapped (
  id uuid primary key default gen_random_uuid(),
  username text not null,
  year int not null,
  data jsonb not null,
  views int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (username, year)
);

create table reactions (
  id bigint generated always as identity primary key,
  wrapped_id uuid not null references wrapped(id) on delete cascade,
  kind text not null check (kind in ('fogo', 'palmas', 'uau')),
  created_at timestamptz not null default now()
);

-- EXTENSÃO: as contagens por Wrapped agrupam por wrapped_id.
create index reactions_wrapped_id_idx on reactions (wrapped_id);

-- leitura pública; escrita só pelo servidor (chave secreta)
alter table wrapped enable row level security;
alter table reactions enable row level security;
create policy "leitura publica" on wrapped for select using (true);
create policy "leitura publica" on reactions for select using (true);

-- contador de visualizações sem condição de corrida
create function increment_views(w uuid) returns void
language sql as $$
  update wrapped set views = views + 1 where id = w;
$$;

-- EXTENSÃO: ranking num lugar só. Uma linha por Wrapped com o total de
-- reações; a página /ranking ordena por `views` ou por `reacoes`.
-- security_invoker: a view respeita o RLS de quem consulta.
create view wrapped_ranking with (security_invoker = true) as
select
  w.id,
  w.username,
  w.year,
  w.views,
  w.updated_at,
  w.data -> 'perfil' ->> 'nome' as nome,
  w.data -> 'perfil' ->> 'avatarUrl' as avatar_url,
  count(r.id)::int as reacoes
from wrapped w
left join reactions r on r.wrapped_id = w.id
group by w.id;

-- EXTENSÃO: contagem de reações por tipo, para o card de resumo.
create view reaction_counts with (security_invoker = true) as
select wrapped_id, kind, count(*)::int as total
from reactions
group by wrapped_id, kind;
