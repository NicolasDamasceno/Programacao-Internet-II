/**
 * Conteúdo de "Compartilhar" (Server Component): o card de resumo, o link
 * público e atalhos para WhatsApp e X. Usado pela página completa e pelo
 * modal (rota interceptada) — o mesmo conteúdo nos dois lugares.
 */
import { notFound } from "next/navigation";
import { CartaoResumo } from "@/components/Telas";
import { urlDoSite, usuarioDaRota } from "@/lib/usuario-da-rota";
import { buscarWrapped } from "@/lib/wrapped";

export async function Compartilhar({ params }: { params: Promise<{ usuario: string }> }) {
  const usuario = usuarioDaRota((await params).usuario);
  const wrapped = await buscarWrapped(usuario);
  if (!wrapped) notFound();

  const link = `${urlDoSite()}/${usuario}`;
  const texto = `Olha o meu GitHub Wrapped ${wrapped.year}!`;
  return (
    <div className="flex flex-col gap-5">
      <h2 className="font-display text-2xl font-bold">Compartilhar</h2>
      <div className="rounded-3xl bg-gradient-to-br from-emerald-500 via-teal-700 to-indigo-950 p-4">
        <CartaoResumo m={wrapped.data} />
      </div>
      <label className="flex flex-col gap-1 text-sm text-zinc-300">
        Link público
        <input
          readOnly
          value={link}
          className="rounded-lg border border-white/15 bg-white/5 px-3 py-2 font-mono text-zinc-100"
        />
      </label>
      <div className="flex gap-3">
        <a
          href={`https://wa.me/?text=${encodeURIComponent(`${texto} ${link}`)}`}
          target="_blank"
          rel="noreferrer"
          className="flex-1 rounded-full bg-emerald-400 px-4 py-2 text-center font-semibold text-zinc-950"
        >
          WhatsApp
        </a>
        <a
          href={`https://x.com/intent/post?text=${encodeURIComponent(texto)}&url=${encodeURIComponent(link)}`}
          target="_blank"
          rel="noreferrer"
          className="flex-1 rounded-full border border-white/20 px-4 py-2 text-center font-semibold"
        >
          X / Twitter
        </a>
      </div>
    </div>
  );
}

export function CompartilharCarregando() {
  return <div className="h-96 animate-pulse rounded-3xl bg-white/5" aria-busy="true" />;
}
