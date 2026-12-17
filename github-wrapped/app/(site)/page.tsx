import { Suspense } from "react";
import { FormGerar } from "@/components/FormGerar";
import { ListaRanking, ListaRankingCarregando } from "@/components/ListaRanking";

/**
 * Home. O topo é estático (entra no shell pré-renderizado); as duas listas
 * vêm do banco, cada uma no seu <Suspense> independente.
 */
export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-12 px-5 py-12">
      <section className="flex flex-col gap-6">
        <p className="font-mono text-sm uppercase tracking-widest text-emerald-400">Sua retrospectiva</p>
        <h1 className="font-display text-5xl font-bold leading-tight sm:text-6xl">
          O seu ano no GitHub,
          <br />
          em stories.
        </h1>
        <p className="max-w-xl text-lg text-zinc-300">
          Linguagens, repositório destaque, o seu ritmo de commits e um card para compartilhar. Digite um usuário:
        </p>
        <div className="max-w-2xl">
          <FormGerar />
        </div>
      </section>

      <div className="grid gap-10 md:grid-cols-2">
        <Suspense fallback={<ListaRankingCarregando titulo="Mais vistos" />}>
          <ListaRanking titulo="Mais vistos" ordem="views" limite={5} />
        </Suspense>
        <Suspense fallback={<ListaRankingCarregando titulo="Gerados recentemente" />}>
          <ListaRanking titulo="Gerados recentemente" ordem="updated_at" limite={5} />
        </Suspense>
      </div>
    </main>
  );
}
