/**
 * ============================================================
 * TRILHA AUTH — o guarda na porta
 * ------------------------------------------------------------
 * Na Arquitetura Hexagonal, este arquivo é um ADAPTER DE ENTRADA:
 * o guarda fica na PORTA (middleware), nunca dentro da cozinha
 * (service). O service recebe "quem é o usuário" já resolvido.
 * ============================================================
 */
import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { getJwtSecret } from "../config";
import { UnauthorizedError } from "../errors/HttpError";
import type { AuthenticatedUser } from "../services/auth.service";
import { tokenPayloadSchema } from "../validation/auth.schemas";

/**
 * O que o token comprova sobre quem chamou. O tipo mora no service
 * de auth (services não podem importar middlewares — régua) e é
 * reexportado aqui para quem já o procurava neste arquivo.
 */
export type { AuthenticatedUser };

// Anexamos o usuário autenticado ao Request para os controllers lerem.
declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
    }
  }
}

/* ------------------------------------------------------------
   AUTH-5 — requireAuth (autenticação: QUEM é você?)
   ------------------------------------------------------------
   Tradução de mundo externo (header HTTP) para domínio
   (request.user) — trabalho de BORDA. Tudo que falha aqui é 401:
   "não sei quem você é". O 403 ("sei, e não pode") é de outra
   peça (AUTH-6).
   ------------------------------------------------------------ */
export function requireAuth(request: Request, _response: Response, next: NextFunction) {
  const header = request.headers.authorization; // "Bearer x.y.z"
  if (!header?.startsWith("Bearer ")) {
    throw new UnauthorizedError("Autenticação necessária.");
  }
  const token = header.slice("Bearer ".length).trim();

  // Fora do try, de propósito: JWT_SECRET ausente é bug de CONFIGURAÇÃO
  // (500 + log), não culpa do cliente — não pode virar um 401.
  const secret = getJwtSecret();

  let payload: unknown;
  try {
    // `algorithms` fixo: um token com "alg": "none" (ou outro algoritmo)
    // é recusado — não deixamos o PRÓPRIO token escolher como é conferido.
    payload = jwt.verify(token, secret, { algorithms: ["HS256"] });
  } catch (error) {
    // jwt.verify LANÇA para token adulterado/expirado — e não só erros
    // "do JWT": um payload adulterado que deixa de ser JSON válido sai
    // como SyntaxError comum. QUALQUER falha ao conferir o token = 401;
    // filtrar só os erros conhecidos devolvia 500 ao ATAQUE 2.
    if (error instanceof jwt.TokenExpiredError) {
      throw new UnauthorizedError("Sessão expirada. Faça login novamente.");
    }
    throw new UnauthorizedError("Token inválido.");
  }

  const parsed = tokenPayloadSchema.safeParse(payload);
  if (!parsed.success) {
    throw new UnauthorizedError("Token inválido.");
  }

  // Só o que o domínio usa — `iat`/`exp` do JWT ficam na borda.
  request.user = { id: parsed.data.id, name: parsed.data.name, role: parsed.data.role };
  next();
}

/* ------------------------------------------------------------
   TODO AUTH-6 — (parte NÃO guiada da atividade)
   ------------------------------------------------------------
   A Apresentação de Condução para aqui de propósito.
   Você tem a matriz de permissões e os testes de ataque que
   precisam passar (requests.http, seção AUTH). Descubra o que
   falta construir aqui — e onde aplicá-lo.
   ------------------------------------------------------------ */
