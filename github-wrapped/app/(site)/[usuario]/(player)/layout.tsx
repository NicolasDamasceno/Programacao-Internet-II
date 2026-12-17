import { Suspense } from "react";
import { Player } from "@/components/Player";

/**
 * Layout do route group (player): envolve TODAS as telas (/[usuario]/[tela]).
 *
 * Por que aqui, e não em [tela]/layout.tsx (a estrutura sugerida)? Um layout
 * DENTRO do segmento dinâmico [tela] pertence a um valor específico do
 * segmento: ir de /x/numeros para /x/linguagens troca o segmento e remonta
 * esse layout — a barra de progresso recomeçaria do zero. Um nível acima,
 * no grupo (player), o layout é o mesmo para todas as telas e persiste.
 *
 * O <Suspense>: o Player lê a URL (useParams), dado que só existe na
 * requisição. Sem a fronteira, o Next 16 recusa pré-renderizar a rota
 * (blocking-prerender-client-hook). Na navegação entre telas a URL já é
 * conhecida no navegador e o fallback não aparece.
 */
export default function PlayerLayout({ children }: LayoutProps<"/[usuario]">) {
  return (
    <Suspense fallback={<PlayerCarregando />}>
      <Player>{children}</Player>
    </Suspense>
  );
}

function PlayerCarregando() {
  return (
    <div className="flex flex-1 items-center justify-center px-3 py-6" aria-busy="true">
      <div className="aspect-[9/16] max-h-[calc(100vh-7rem)] w-full max-w-md animate-pulse rounded-3xl bg-gradient-to-br from-emerald-500/40 via-teal-700/40 to-indigo-950/40" />
    </div>
  );
}
