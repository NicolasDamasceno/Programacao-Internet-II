"use client";
/**
 * Botões de reação. useActionState chama a Server Action `reagir` e dá o
 * estado pendente; a contagem atualizada vem do servidor (updateTag na
 * action renderiza a rota de novo).
 */
import { useActionState } from "react";
import { reagir, type EstadoReagir } from "@/lib/actions";
import { EMOJI_DA_REACAO, REACOES } from "@/lib/constantes";

const ROTULO = { fogo: "Fogo", palmas: "Palmas", uau: "Uau" } as const;

export function Reacoes({ usuario }: { usuario: string }) {
  const [estado, acao, pendente] = useActionState<EstadoReagir, FormData>(reagir.bind(null, usuario), {});

  return (
    <form action={acao} className="flex flex-col items-center gap-2">
      <div className="flex gap-3">
        {REACOES.map((r) => (
          <button
            key={r}
            type="submit"
            name="kind"
            value={r}
            disabled={pendente}
            aria-label={ROTULO[r]}
            className="rounded-full bg-white/15 px-4 py-2 text-2xl transition hover:scale-110 hover:bg-white/25 disabled:opacity-50"
          >
            {EMOJI_DA_REACAO[r]}
          </button>
        ))}
      </div>
      <p aria-live="polite" className="min-h-5 text-sm text-white/80">
        {pendente
          ? "Enviando…"
          : estado.erro
            ? estado.erro
            : estado.ultima
              ? `${EMOJI_DA_REACAO[estado.ultima]} Reação registrada!`
              : "Reaja a este Wrapped"}
      </p>
    </form>
  );
}
