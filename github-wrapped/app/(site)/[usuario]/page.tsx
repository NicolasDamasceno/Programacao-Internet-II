import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { FormGerar } from "@/components/FormGerar";
import { atualizarWrapped } from "@/lib/actions";
import { buscarPerfil } from "@/lib/github";
import { usuarioDaRota } from "@/lib/usuario-da-rota";
import { buscarWrapped } from "@/lib/wrapped";

/**
 * Capa (/[usuario]). `params` é uma Promise: quem a lê fica dentro do
 * <Suspense>, então a moldura da página entra no shell estático e o
 * conteúdo do usuário chega por streaming.
 */
export default function CapaPage({ params }: PageProps<"/[usuario]">) {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col items-center justify-center gap-8 px-5 py-12 text-center">
      <Suspense fallback={<CapaCarregando />}>
        <Capa params={params} />
      </Suspense>
    </main>
  );
}

async function Capa({ params }: Pick<PageProps<"/[usuario]">, "params">) {
  const usuario = usuarioDaRota((await params).usuario);
  const wrapped = await buscarWrapped(usuario);

  if (!wrapped) {
    // Ainda não gerado: o usuário existe no GitHub? (404 da API -> notFound)
    const perfil = await buscarPerfil(usuario);
    if (!perfil) notFound();
    return (
      <>
        <Image src={perfil.avatar_url} alt="" width={128} height={128} className="rounded-full" priority />
        <div className="flex flex-col gap-2">
          <h1 className="font-display text-4xl font-bold">{perfil.name ?? perfil.login}</h1>
          <p className="text-zinc-400">@{perfil.login} ainda não tem um Wrapped.</p>
        </div>
        <FormGerar usuario={usuario} />
      </>
    );
  }

  const { perfil } = wrapped.data;
  return (
    <>
      <p className="font-mono text-sm uppercase tracking-widest text-emerald-400">Retrospectiva {wrapped.year}</p>
      <Image
        src={perfil.avatarUrl}
        alt=""
        width={160}
        height={160}
        className="rounded-full ring-4 ring-emerald-400/60"
        priority
      />
      <div className="flex flex-col gap-2">
        <h1 className="font-display text-5xl font-bold">{perfil.nome}</h1>
        <p className="text-zinc-400">
          @{perfil.login} · no GitHub desde {perfil.membroDesde}
        </p>
      </div>
      <Link
        href={`/${usuario}/numeros`}
        prefetch
        className="rounded-full bg-emerald-400 px-10 py-4 text-lg font-bold text-zinc-950 transition hover:scale-105 hover:bg-emerald-300"
      >
        Começar
      </Link>
      <div className="flex flex-wrap items-center justify-center gap-3 text-sm">
        <Link href={`/${usuario}/compartilhar`} className="rounded-full border border-white/20 px-4 py-2 hover:border-white/50">
          Compartilhar
        </Link>
        {/* Server Action ligada ao usuário: busca de novo no GitHub e regrava */}
        <form action={atualizarWrapped.bind(null, usuario)}>
          <button type="submit" className="rounded-full border border-white/20 px-4 py-2 hover:border-white/50">
            Atualizar dados
          </button>
        </form>
      </div>
      <p className="text-xs text-zinc-500">
        {wrapped.views} {wrapped.views === 1 ? "visualização" : "visualizações"} · gerado em{" "}
        {new Date(wrapped.updated_at).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" })}
      </p>
    </>
  );
}

function CapaCarregando() {
  return (
    <div className="flex flex-col items-center gap-6" aria-busy="true">
      <div className="size-40 animate-pulse rounded-full bg-white/10" />
      <div className="h-12 w-64 animate-pulse rounded-lg bg-white/10" />
      <div className="h-14 w-40 animate-pulse rounded-full bg-white/10" />
    </div>
  );
}
