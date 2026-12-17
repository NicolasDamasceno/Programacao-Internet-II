import Link from "next/link";
import { Suspense } from "react";
import { Compartilhar, CompartilharCarregando } from "@/components/Compartilhar";

/**
 * /[usuario]/compartilhar como PÁGINA COMPLETA: é o que aparece ao abrir o
 * link direto ou recarregar. Navegando dentro do app, quem aparece é o
 * modal (@modal/(.)compartilhar), por cima da tela atual.
 */
export default function CompartilharPage({ params }: PageProps<"/[usuario]/compartilhar">) {
  return (
    <main className="mx-auto flex w-full max-w-md flex-col gap-6 px-5 py-12">
      <Suspense fallback={<CompartilharCarregando />}>
        <Compartilhar params={params} />
      </Suspense>
      <Suspense>
        {params.then(({ usuario }) => (
          <Link href={`/${usuario}`} className="text-center text-sm text-zinc-400 underline">
            Ver o Wrapped
          </Link>
        ))}
      </Suspense>
    </main>
  );
}
