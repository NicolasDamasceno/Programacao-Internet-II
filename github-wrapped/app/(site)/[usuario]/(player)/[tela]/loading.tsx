/**
 * loading.tsx: o Next.js envolve a page.tsx desta tela num <Suspense> com
 * este fallback. Como o player está num layout acima, só o conteúdo da tela
 * vira esqueleto — a barra de progresso continua no lugar.
 */
export default function TelaCarregando() {
  return (
    <div className="flex flex-1 flex-col justify-center gap-4" aria-busy="true">
      <div className="h-6 w-32 animate-pulse rounded bg-white/20" />
      <div className="h-16 w-3/4 animate-pulse rounded bg-white/20" />
      <div className="h-24 w-full animate-pulse rounded bg-white/10" />
    </div>
  );
}
