import { notFound, redirect } from "next/navigation";
import { TelaDestaque, TelaLinguagens, TelaNumeros, TelaResumo, TelaRitmo } from "@/components/Telas";
import { ehTela } from "@/lib/constantes";
import { usuarioDaRota } from "@/lib/usuario-da-rota";
import { buscarWrapped } from "@/lib/wrapped";

/**
 * /[usuario]/[tela]. Lê o Wrapped SALVO (com cache, tag wrapped-<usuario>):
 * nenhuma chamada ao GitHub ao navegar entre as telas.
 * O loading.tsx desta pasta cobre a espera pelo params e pelo banco.
 */
export default async function TelaPage({ params }: PageProps<"/[usuario]/[tela]">) {
  const { usuario: segmento, tela } = await params;
  const usuario = usuarioDaRota(segmento);
  if (!ehTela(tela)) notFound();

  const wrapped = await buscarWrapped(usuario);
  if (!wrapped) redirect(`/${usuario}`); // ainda não gerado: a capa oferece o botão

  switch (tela) {
    case "numeros":
      return <TelaNumeros m={wrapped.data} />;
    case "linguagens":
      return <TelaLinguagens m={wrapped.data} />;
    case "destaque":
      return <TelaDestaque m={wrapped.data} />;
    case "ritmo":
      return <TelaRitmo m={wrapped.data} />;
    case "resumo":
      return <TelaResumo wrapped={wrapped} />;
  }
}
