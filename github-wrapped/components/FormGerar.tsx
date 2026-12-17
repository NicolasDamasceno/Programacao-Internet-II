"use client";
/**
 * Formulário "Gerar Wrapped". Client Component só pelo useActionState:
 * mostra o erro da validação (feita no servidor) e o estado pendente.
 */
import { useActionState } from "react";
import { gerarWrapped, type EstadoGerar } from "@/lib/actions";

export function FormGerar({ usuario, rotulo = "Gerar Wrapped" }: { usuario?: string; rotulo?: string }) {
  const [estado, acao, pendente] = useActionState<EstadoGerar, FormData>(gerarWrapped, { usuario });

  return (
    <form action={acao} className="flex w-full flex-col gap-3">
      <div className="flex w-full flex-col justify-center gap-3 sm:flex-row">
        <label htmlFor="usuario" className="sr-only">
          Usuário do GitHub
        </label>
        <input
          id="usuario"
          name="usuario"
          // usuário fixo (capa de quem ainda não tem Wrapped): campo oculto
          type={usuario ? "hidden" : "text"}
          defaultValue={estado.usuario ?? usuario}
          placeholder="seu-usuario-do-github"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          required
          maxLength={40}
          className="flex-1 rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-lg outline-none placeholder:text-zinc-500 focus:border-emerald-400"
        />
        <button
          type="submit"
          disabled={pendente}
          className="rounded-xl bg-emerald-400 px-6 py-3 font-semibold text-zinc-950 transition hover:bg-emerald-300 disabled:cursor-wait disabled:opacity-60"
        >
          {pendente ? "Gerando…" : rotulo}
        </button>
      </div>
      <p aria-live="polite" className="min-h-6 text-center text-sm text-rose-300 sm:text-left">
        {estado.erro}
      </p>
    </form>
  );
}
