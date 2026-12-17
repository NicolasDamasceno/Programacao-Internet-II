/**
 * ============================================================
 * O ÚNICO lugar que transforma erro em resposta HTTP.
 * ------------------------------------------------------------
 * Contrato de erro da API (o frontend depende dele — errors.js):
 *
 *   { "error": { "message": "...", "statusCode": 404, "details": null } }
 *
 * Express 5: um `throw` (ou Promise rejeitada) dentro de handler
 * chega aqui sozinho — controllers não precisam de try/catch.
 *
 * Domínio nunca escolhe status: ele lança DomainError com `codigo`,
 * e quem decide o número é o mapaDeErros.
 * ============================================================
 */
import type { NextFunction, Request, Response } from "express";
import { ZodError } from "zod";
import { DomainError } from "../../domain/DomainError";
import { HttpError } from "../erros/HttpError";
import { mapaDeErros } from "../erros/mapaDeErros";

export function tratarErroGlobal(
  erro: unknown,
  _request: Request,
  response: Response,
  // Express identifica um middleware de ERRO pela aridade 4.
  // Remover este parâmetro "inútil" quebra tudo silenciosamente.
  _next: NextFunction,
) {
  if (erro instanceof ZodError) {
    const details = erro.issues.map((issue) => ({
      field: issue.path.join(".") || "(corpo)",
      problem: issue.message,
    }));
    responder(response, 400, "Dados inválidos no corpo da requisição.", details);
    return;
  }

  if (erro instanceof DomainError) {
    responder(response, mapaDeErros[erro.codigo], erro.message);
    return;
  }

  if (erro instanceof HttpError) {
    responder(response, erro.statusCode, erro.message);
    return;
  }

  // O multer sinaliza arquivo grande demais com um código próprio.
  // Traduzimos para a NOSSA semântica (413) em vez de vazar a dele.
  if (isMulterFileSizeError(erro)) {
    responder(response, 413, "Arquivo excede o limite de 2MB.");
    return;
  }

  // Erro que não conhecemos = bug nosso. O cliente recebe um 500
  // genérico; o DETALHE fica no log do servidor, nunca na resposta.
  console.error("[erro não tratado]", erro);
  responder(response, 500, "Erro interno do servidor.");
}

function responder(response: Response, statusCode: number, message: string, details: unknown = null) {
  response.status(statusCode).json({ error: { message, statusCode, details } });
}

function isMulterFileSizeError(erro: unknown): boolean {
  return typeof erro === "object" && erro !== null && "code" in erro && erro.code === "LIMIT_FILE_SIZE";
}
