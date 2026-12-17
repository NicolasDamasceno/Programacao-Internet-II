/**
 * Fábrica de middleware de validação: recebe um schema Zod e devolve
 * o handler que roda ANTES do controller. Validação não responde HTTP:
 * se falhar, o ZodError segue para o tratarErroGlobal (400 + details).
 */
import type { NextFunction, Request, Response } from "express";
import type { ZodType } from "zod";

export function validar(schema: ZodType) {
  return (request: Request, _response: Response, next: NextFunction) => {
    const resultado = schema.safeParse(request.body);
    if (!resultado.success) {
      throw resultado.error;
    }
    // Daqui em diante o corpo é o validado E transformado (trim, coerções).
    request.body = resultado.data;
    next();
  };
}
