/**
 * POST /api/wrapped/[usuario]/view — registra uma visualização.
 * Chamado pelo player uma vez por sessão do navegador.
 * Route Handler não pode usar updateTag (só Server Actions): revalidateTag
 * com 'max' marca o ranking como velho e ele se atualiza em segundo plano.
 */
import { revalidateTag } from "next/cache";
import { normalizarUsuario } from "@/lib/constantes";
import { TAG_RANKING, registrarVisualizacao, tagWrapped } from "@/lib/wrapped";

export async function POST(_request: Request, { params }: RouteContext<"/api/wrapped/[usuario]/view">) {
  const usuario = normalizarUsuario(decodeURIComponent((await params).usuario));

  if (!usuario || !(await registrarVisualizacao(usuario))) {
    return Response.json({ erro: "Wrapped não encontrado." }, { status: 404 });
  }
  revalidateTag(TAG_RANKING, "max");
  revalidateTag(tagWrapped(usuario), "max");
  return new Response(null, { status: 204 });
}
