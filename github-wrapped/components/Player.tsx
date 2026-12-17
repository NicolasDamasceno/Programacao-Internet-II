"use client";
/**
 * Player de stories. Fica no layout do route group (player), ACIMA de
 * [tela]: trocar de tela troca só o `children`, e este componente — com a
 * barra de progresso — continua montado.
 *
 * - Avanço automático: a barra ativa anima por SEGUNDOS_POR_TELA; no
 *   animationend, router.push para a próxima tela.
 * - Setas ← →, espaço (pausa), clique na metade esquerda/direita.
 * - <Link> em cada segmento da barra e nos botões anterior/próxima.
 * - Registra uma visualização por sessão (POST na API Route).
 */
import Link from "next/link";
import { useParams, useRouter, useSelectedLayoutSegment } from "next/navigation";
import { useEffect, useState, type MouseEvent, type ReactNode } from "react";
import { SEGUNDOS_POR_TELA, TELAS, TITULO_DA_TELA, ehTela } from "@/lib/constantes";

export function Player({ children }: { children: ReactNode }) {
  const router = useRouter();
  const params = useParams<{ usuario: string; tela?: string }>();
  const usuario = params.usuario;
  // A tela deste layout. Com o modal de compartilhar aberto, a URL muda
  // (/usuario/compartilhar), mas o segmento abaixo do player continua o mesmo.
  const segmento = useSelectedLayoutSegment();
  const tela = segmento && ehTela(segmento) ? segmento : TELAS[0];
  const indice = TELAS.indexOf(tela);
  const modalAberto = params.tela === undefined;

  const [pausadoPeloUsuario, setPausadoPeloUsuario] = useState(false);
  const pausado = pausadoPeloUsuario || modalAberto;

  const anterior = indice > 0 ? `/${usuario}/${TELAS[indice - 1]}` : `/${usuario}`;
  const proxima = indice < TELAS.length - 1 ? `/${usuario}/${TELAS[indice + 1]}` : null;

  useEffect(() => {
    if (proxima) router.prefetch(proxima);
  }, [proxima, router]);

  useEffect(() => {
    if (modalAberto) return;
    function aoTeclar(evento: KeyboardEvent) {
      if (evento.key === "ArrowRight" && proxima) router.push(proxima);
      else if (evento.key === "ArrowLeft") router.push(anterior);
      else if (evento.key === " ") {
        evento.preventDefault();
        setPausadoPeloUsuario((p) => !p);
      }
    }
    window.addEventListener("keydown", aoTeclar);
    return () => window.removeEventListener("keydown", aoTeclar);
  }, [anterior, proxima, router, modalAberto]);

  useEffect(() => {
    const chave = `wrapped-visto-${usuario}`;
    if (sessionStorage.getItem(chave)) return;
    sessionStorage.setItem(chave, "1");
    void fetch(`/api/wrapped/${usuario}/view`, { method: "POST" });
  }, [usuario]);

  function aoClicar(evento: MouseEvent<HTMLDivElement>) {
    // Clique em link, botão ou formulário segue o fluxo normal.
    if ((evento.target as HTMLElement).closest("a, button, input, form, label")) return;
    const { left, width } = evento.currentTarget.getBoundingClientRect();
    if (evento.clientX - left < width / 3) router.push(anterior);
    else if (proxima) router.push(proxima);
  }

  return (
    <div className="flex flex-1 items-center justify-center px-3 py-6">
      <div className="relative flex aspect-[9/16] max-h-[calc(100vh-7rem)] w-full max-w-md flex-col overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-500 via-teal-700 to-indigo-950 shadow-2xl">
        <div className="flex gap-1.5 p-3" role="progressbar" aria-valuemin={1} aria-valuemax={TELAS.length} aria-valuenow={indice + 1}>
          {TELAS.map((t, i) => (
            <Link
              key={t}
              href={`/${usuario}/${t}`}
              aria-label={TITULO_DA_TELA[t]}
              className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/30"
            >
              <span
                className={`block h-full bg-white ${i < indice ? "w-full" : i === indice ? "progresso-ativo" : "w-0"}`}
                style={
                  i === indice
                    ? { animationDuration: `${SEGUNDOS_POR_TELA}s`, animationPlayState: pausado ? "paused" : "running" }
                    : undefined
                }
                onAnimationEnd={() => {
                  if (proxima) router.push(proxima);
                }}
              />
            </Link>
          ))}
        </div>

        <div className="flex items-center justify-between px-4 text-sm text-white/80">
          <Link href={`/${usuario}`} className="font-semibold hover:text-white">
            @{usuario}
          </Link>
          <button
            type="button"
            onClick={() => setPausadoPeloUsuario((p) => !p)}
            className="rounded-full px-3 py-1 hover:bg-white/10"
            aria-label={pausado ? "Continuar" : "Pausar"}
          >
            {pausado ? "▶" : "❚❚"}
          </button>
        </div>

        <div onClick={aoClicar} className="flex flex-1 cursor-pointer flex-col overflow-y-auto px-6 py-6">
          {children}
        </div>

        <div className="flex items-center justify-between p-4 text-sm">
          <Link href={anterior} className="rounded-full bg-black/25 px-4 py-2 hover:bg-black/40">
            ← {indice > 0 ? "Anterior" : "Capa"}
          </Link>
          <span className="text-white/60">
            {indice + 1}/{TELAS.length}
          </span>
          {proxima ? (
            <Link href={proxima} className="rounded-full bg-black/25 px-4 py-2 hover:bg-black/40">
              Próxima →
            </Link>
          ) : (
            <Link href={`/${usuario}/compartilhar`} className="rounded-full bg-white px-4 py-2 font-semibold text-zinc-900">
              Compartilhar
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
