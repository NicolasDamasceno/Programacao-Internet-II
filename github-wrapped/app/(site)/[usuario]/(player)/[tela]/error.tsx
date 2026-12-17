"use client";

/**
 * Erro numa tela: fica DENTRO do player (o layout acima não é afetado),
 * então dá para tentar de novo sem perder a barra de progresso.
 */
export default function ErroTela({ retry }: { error: unknown; retry: () => void }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
      <p className="font-display text-2xl font-bold">Não deu para carregar esta tela</p>
      <p className="text-white/80">O banco ou a API do GitHub não responderam. Às vezes é só o limite de requisições.</p>
      <button onClick={() => retry()} className="rounded-full bg-white px-5 py-2 font-semibold text-zinc-900">
        Tentar de novo
      </button>
    </div>
  );
}
