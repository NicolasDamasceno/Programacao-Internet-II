/**
 * ============================================================
 * TRILHA AUTH — o guarda na porta (adaptador de ENTRADA)
 * ------------------------------------------------------------
 * Traduz o header HTTP para a porta IdentificarUsuario e anexa o
 * resultado em `request.user`. Quem confere o token é o caso de uso
 * (e, atrás dele, o adaptador JWT) — este arquivo não conhece
 * jsonwebtoken nem o segredo.
 * ============================================================
 */
import type { NextFunction, Request, Response } from "express";
import type { IdentificarUsuario } from "../../application/identidade/IdentificarUsuario";
import type { UsuarioAutenticado } from "../../domain/Usuario";
import { HttpError } from "../erros/HttpError";

// Anexamos o usuário autenticado ao Request para os controllers lerem.
declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: UsuarioAutenticado;
    }
  }
}

/**
 * AUTH-5 — exigirAutenticacao (QUEM é você?). Tudo que falha aqui é
 * 401: sem header vira HttpError; token inválido/expirado chega como
 * TokenInvalidoError/SessaoExpiradaError, e o mapaDeErros dá o 401.
 * O 403 ("sei quem é, e não pode") é de outra peça (AUTH-6).
 */
export function exigirAutenticacao(identificarUsuario: IdentificarUsuario) {
  return async (request: Request, _response: Response, next: NextFunction) => {
    const header = request.headers.authorization; // "Bearer x.y.z"
    if (!header?.startsWith("Bearer ")) {
      throw new HttpError(401, "Autenticação necessária.");
    }
    const token = header.slice("Bearer ".length).trim();

    request.user = await identificarUsuario.execute({ token });
    next();
  };
}

/* ------------------------------------------------------------
   TODO AUTH-6 — (parte NÃO guiada da atividade)
   ------------------------------------------------------------
   A Apresentação de Condução para aqui de propósito.
   Você tem a matriz de permissões e os testes de ataque que
   precisam passar (requests.http, seção AUTH). Descubra o que
   falta construir aqui — e onde aplicá-lo.
   ------------------------------------------------------------ */
