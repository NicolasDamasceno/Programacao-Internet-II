/**
 * Cliente do Supabase para o SERVIDOR, com a chave secreta.
 *
 * - `server-only`: importar isto num Client Component quebra o build, então a
 *   chave nunca vai para o navegador. O navegador nunca fala com o banco.
 * - Não depende de cookies(): pode ser usado dentro de 'use cache'.
 */
import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let cliente: SupabaseClient | undefined;

export function supabase(): SupabaseClient {
  if (cliente) return cliente;

  const url = process.env.SUPABASE_URL;
  const chave = process.env.SUPABASE_SECRET_KEY;
  if (!url || !chave) {
    throw new Error("SUPABASE_URL e SUPABASE_SECRET_KEY precisam estar no .env.local (veja .env.example).");
  }
  cliente = createClient(url, chave, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return cliente;
}
