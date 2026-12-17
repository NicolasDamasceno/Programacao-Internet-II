/**
 * GET /api/wrapped/[usuario] — o JSON salvo do Wrapped mais recente.
 * 404 se não existir. Lê o banco direto (sem cache): a API devolve o
 * estado atual, inclusive o contador de visualizações.
 */
import { normalizarUsuario } from "@/lib/constantes";
import { lerWrapped } from "@/lib/wrapped";

export async function GET(_request: Request, { params }: RouteContext<"/api/wrapped/[usuario]">) {
  const usuario = normalizarUsuario(decodeURIComponent((await params).usuario));
  const wrapped = usuario ? await lerWrapped(usuario) : null;

  if (!wrapped) {
    return Response.json({ erro: "Wrapped não encontrado." }, { status: 404 });
  }
  return Response.json(wrapped);
}
