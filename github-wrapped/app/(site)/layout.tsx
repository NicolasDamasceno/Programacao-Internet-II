import Link from "next/link";

/**
 * Layout do route group (site): o cabeçalho comum. Os parênteses no nome
 * da pasta organizam o código sem entrar na URL — "/ranking", não "/site/ranking".
 */
export default function SiteLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <header className="border-b border-white/10">
        <nav className="mx-auto flex max-w-5xl items-center justify-between px-5 py-4">
          <Link href="/" className="font-display text-lg font-bold tracking-tight">
            GitHub <span className="text-emerald-400">Wrapped</span>
          </Link>
          <Link href="/ranking" className="text-sm text-zinc-300 hover:text-white">
            Ranking
          </Link>
        </nav>
      </header>
      <div className="flex flex-1 flex-col">{children}</div>
    </>
  );
}
