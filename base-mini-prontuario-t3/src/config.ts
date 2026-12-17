/**
 * Configuração de autenticação lida do ambiente (.env — invariante OP-2).
 *
 * Um único lugar para ler o segredo: quem ASSINA (auth.service) e quem
 * VERIFICA (middleware requireAuth) usam a mesma função — "assinou com
 * um segredo e verificou com outro" deixa de ser possível.
 */

export function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    // Sem fallback hardcoded, de propósito: segredo no código é
    // reprovação (OP-2). Falha alto — vira 500 + log no errorHandler.
    throw new Error("JWT_SECRET ausente no ambiente — copie .env.example para .env.");
  }
  return secret;
}

/** Validade do token, ex.: "15m", "5s" (o A7 do requests.http usa 5s). */
export function getJwtExpiresIn(): string {
  return process.env.JWT_EXPIRES_IN ?? "15m";
}
