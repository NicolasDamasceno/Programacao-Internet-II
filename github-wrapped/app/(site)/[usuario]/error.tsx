"use client"; // error boundaries precisam ser Client Components

/**
 * Falha inesperada na capa ou no compartilhar — tipicamente o limite de
 * requisições da API do GitHub (403/429) ou o banco fora do ar.
 * `retry()` renderiza o segmento de novo, buscando os dados outra vez.
 */
export default function ErroUsuario({ error, retry }: { error: unknown; retry: () => void }) {
  return (
    <main className="mx-auto flex max-w-xl flex-1 flex-col items-center justify-center gap-6 px-5 py-16 text-center">
      <h1 className="font-display text-3xl font-bold">Algo deu errado</h1>
      <p className="text-zinc-400">
        Pode ser o limite de requisições da API do GitHub (60 por hora sem token). Espere um pouco e tente de novo.
      </p>
      {process.env.NODE_ENV === "development" && error instanceof Error && (
        <pre className="max-w-full overflow-auto rounded bg-white/5 p-3 text-left text-xs text-rose-300">{error.message}</pre>
      )}
      <button
        onClick={() => retry()}
        className="rounded-full bg-emerald-400 px-6 py-3 font-semibold text-zinc-950 hover:bg-emerald-300"
      >
        Tentar de novo
      </button>
    </main>
  );
}
