import type { Metadata } from "next";
import { Suspense } from "react";
import { ListaRanking, ListaRankingCarregando } from "@/components/ListaRanking";

export const metadata: Metadata = { title: "Ranking" };

/** /ranking: dois <Suspense> independentes, um por lista. */
export default function RankingPage() {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-10 px-5 py-12">
      <h1 className="font-display text-4xl font-bold">Ranking</h1>
      <div className="grid gap-10 md:grid-cols-2">
        <Suspense fallback={<ListaRankingCarregando titulo="Mais vistos" />}>
          <ListaRanking titulo="Mais vistos" ordem="views" />
        </Suspense>
        <Suspense fallback={<ListaRankingCarregando titulo="Mais reagidos" />}>
          <ListaRanking titulo="Mais reagidos" ordem="reacoes" />
        </Suspense>
      </div>
    </main>
  );
}
