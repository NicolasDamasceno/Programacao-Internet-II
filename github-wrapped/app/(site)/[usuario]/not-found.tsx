import Link from "next/link";

/** Usado pelo notFound() da capa, das telas e do compartilhar. */
export default function UsuarioNaoEncontrado() {
  return (
    <main className="mx-auto flex max-w-xl flex-1 flex-col items-center justify-center gap-6 px-5 py-16 text-center">
      <p className="font-display text-7xl font-bold text-emerald-400">404</p>
      <h1 className="font-display text-3xl font-bold">Não encontramos esse Wrapped</h1>
      <p className="text-zinc-400">
        O usuário não existe no GitHub (confira o login: é o que aparece em github.com/login) ou o endereço da tela
        está errado.
      </p>
      <Link href="/" className="rounded-full bg-emerald-400 px-6 py-3 font-semibold text-zinc-950 hover:bg-emerald-300">
        Tentar outro usuário
      </Link>
    </main>
  );
}
