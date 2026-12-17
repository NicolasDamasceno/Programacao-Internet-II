import "server-only";
import { notFound } from "next/navigation";
import { normalizarUsuario } from "./constantes";

/**
 * O segmento [usuario] da URL, validado. Formato impossível para um login
 * do GitHub = 404 direto, sem gastar chamada à API.
 */
export function usuarioDaRota(segmento: string): string {
  const usuario = normalizarUsuario(decodeURIComponent(segmento));
  if (!usuario) notFound();
  return usuario;
}

/** URL pública do app: produção na Vercel, ou localhost no desenvolvimento. */
export function urlDoSite(): string {
  const producao = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  return producao ? `https://${producao}` : "http://localhost:3000";
}
