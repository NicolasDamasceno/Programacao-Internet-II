/**
 * Lista do ranking (Server Component assíncrono). Cada uso fica dentro do
 * seu próprio <Suspense>: uma lista lenta não segura a outra.
 */
import Image from "next/image";
import Link from "next/link";
import { buscarRanking } from "@/lib/wrapped";

type Props = {
  titulo: string;
  ordem: "views" | "reacoes" | "updated_at";
  limite?: number;
};

export async function ListaRanking({ titulo, ordem, limite = 10 }: Props) {
  const itens = await buscarRanking(ordem, limite);

  return (
    <section className="flex flex-col gap-3">
      <h2 className="font-display text-xl font-bold">{titulo}</h2>
      {itens.length === 0 ? (
        <p className="text-zinc-400">Nenhum Wrapped ainda. Gere o primeiro!</p>
      ) : (
        <ol className="flex flex-col gap-2">
          {itens.map((item, i) => (
            <li key={`${item.username}-${item.year}`}>
              <Link
                href={`/${item.username}`}
                className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 px-3 py-2 transition hover:border-emerald-400/60"
              >
                <span className="w-6 text-right font-mono text-sm text-zinc-500">{i + 1}</span>
                {item.avatar_url && (
                  <Image src={item.avatar_url} alt="" width={36} height={36} className="rounded-full" />
                )}
                <span className="flex-1 truncate">
                  <span className="font-semibold">{item.nome ?? item.username}</span>{" "}
                  <span className="text-zinc-400">@{item.username}</span>
                </span>
                <span className="text-sm text-zinc-300">
                  {ordem === "reacoes"
                    ? `${item.reacoes} ${item.reacoes === 1 ? "reação" : "reações"}`
                    : `${item.views} ${item.views === 1 ? "visualização" : "visualizações"}`}
                </span>
              </Link>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

export function ListaRankingCarregando({ titulo }: { titulo: string }) {
  return (
    <section className="flex flex-col gap-3" aria-busy="true">
      <h2 className="font-display text-xl font-bold">{titulo}</h2>
      {Array.from({ length: 4 }, (_, i) => (
        <div key={i} className="h-13 animate-pulse rounded-xl bg-white/5" />
      ))}
    </section>
  );
}
