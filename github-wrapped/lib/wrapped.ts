/**
 * Acesso ao banco (tabelas `wrapped` e `reactions`) — só no servidor.
 *
 * Leituras usadas por Server Components têm 'use cache':
 * - um Wrapped (e suas reações) fica na tag `wrapped-<usuario>`;
 * - as listas de ranking ficam na tag `ranking`.
 * As Server Actions chamam updateTag nessas tags depois de gravar.
 */
import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import type { Reacao } from "./constantes";
import type { Metricas } from "./metrics";
import { supabase } from "./supabase";

export const tagWrapped = (usuario: string) => `wrapped-${usuario}`;
export const TAG_RANKING = "ranking";

export type Wrapped = {
  id: string;
  username: string;
  year: number;
  data: Metricas;
  views: number;
  updated_at: string;
};

export type WrappedComReacoes = Wrapped & { reacoes: Record<Reacao, number> };

export type ItemRanking = {
  username: string;
  year: number;
  nome: string | null;
  avatar_url: string | null;
  views: number;
  reacoes: number;
};

/** Leitura crua, sem cache — usada pela API Route, que devolve o JSON salvo. */
export async function lerWrapped(usuario: string): Promise<Wrapped | null> {
  const { data, error } = await supabase()
    .from("wrapped")
    .select("id, username, year, data, views, updated_at")
    .eq("username", usuario)
    .order("year", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw new Error(`Falha ao ler o Wrapped de ${usuario}: ${error.message}`);
  return data as Wrapped | null;
}

/** O Wrapped mais recente do usuário, com a contagem de reações. */
export async function buscarWrapped(usuario: string): Promise<WrappedComReacoes | null> {
  "use cache";
  cacheLife("hours");
  cacheTag(tagWrapped(usuario));

  const wrapped = await lerWrapped(usuario);
  if (!wrapped) return null;

  const { data, error } = await supabase()
    .from("reaction_counts")
    .select("kind, total")
    .eq("wrapped_id", wrapped.id);
  if (error) throw new Error(`Falha ao contar reações: ${error.message}`);

  const reacoes: Record<Reacao, number> = { fogo: 0, palmas: 0, uau: 0 };
  for (const linha of data as { kind: Reacao; total: number }[]) reacoes[linha.kind] = linha.total;
  return { ...wrapped, reacoes };
}

/** Ranking por visualizações, reações ou data de geração. */
export async function buscarRanking(
  ordem: "views" | "reacoes" | "updated_at",
  limite = 10,
): Promise<ItemRanking[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag(TAG_RANKING);

  const { data, error } = await supabase()
    .from("wrapped_ranking")
    .select("username, year, nome, avatar_url, views, reacoes")
    .order(ordem, { ascending: false })
    .limit(limite);
  if (error) throw new Error(`Falha ao ler o ranking: ${error.message}`);
  return data as ItemRanking[];
}

/** Cria ou regrava o Wrapped do ano (unique username + year). */
export async function salvarWrapped(usuario: string, metricas: Metricas): Promise<void> {
  const { error } = await supabase()
    .from("wrapped")
    .upsert(
      { username: usuario, year: metricas.ano, data: metricas, updated_at: metricas.geradoEm },
      { onConflict: "username,year" },
    );
  if (error) throw new Error(`Falha ao salvar o Wrapped de ${usuario}: ${error.message}`);
}

/** Registra uma reação no Wrapped mais recente. false se o Wrapped não existe. */
export async function registrarReacao(usuario: string, kind: Reacao): Promise<boolean> {
  const wrapped = await lerWrapped(usuario);
  if (!wrapped) return false;
  const { error } = await supabase().from("reactions").insert({ wrapped_id: wrapped.id, kind });
  if (error) throw new Error(`Falha ao registrar a reação: ${error.message}`);
  return true;
}

/** +1 visualização via função SQL (sem condição de corrida). false se não existe. */
export async function registrarVisualizacao(usuario: string): Promise<boolean> {
  const wrapped = await lerWrapped(usuario);
  if (!wrapped) return false;
  const { error } = await supabase().rpc("increment_views", { w: wrapped.id });
  if (error) throw new Error(`Falha ao registrar a visualização: ${error.message}`);
  return true;
}
