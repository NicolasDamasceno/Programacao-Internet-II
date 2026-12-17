/**
 * Constantes e validações compartilhadas. Módulo NEUTRO: importado por
 * Client Components (player, reações, formulário) e pelo servidor — por
 * isso não pode importar nada de servidor.
 */

/** As telas da retrospectiva, na ordem do player. */
export const TELAS = ["numeros", "linguagens", "destaque", "ritmo", "resumo"] as const;
export type Tela = (typeof TELAS)[number];

export const TITULO_DA_TELA: Record<Tela, string> = {
  numeros: "Números do ano",
  linguagens: "Linguagens",
  destaque: "Repositório destaque",
  ritmo: "Ritmo",
  resumo: "Resumo",
};

/** Segundos que cada tela fica na tela antes do avanço automático. */
export const SEGUNDOS_POR_TELA = 7;

export function ehTela(valor: string): valor is Tela {
  return (TELAS as readonly string[]).includes(valor);
}

/** Logins do GitHub: letras, números e hífens simples; até 39 caracteres. */
const LOGIN_GITHUB = /^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i;

/** Normaliza para minúsculas (o GitHub não diferencia) ou devolve null se inválido. */
export function normalizarUsuario(valor: unknown): string | null {
  if (typeof valor !== "string") return null;
  const usuario = valor.trim().replace(/^@/, "").toLowerCase();
  return LOGIN_GITHUB.test(usuario) ? usuario : null;
}

export const REACOES = ["fogo", "palmas", "uau"] as const;
export type Reacao = (typeof REACOES)[number];

export const EMOJI_DA_REACAO: Record<Reacao, string> = { fogo: "🔥", palmas: "👏", uau: "😮" };

export function ehReacao(valor: unknown): valor is Reacao {
  return typeof valor === "string" && (REACOES as readonly string[]).includes(valor);
}
