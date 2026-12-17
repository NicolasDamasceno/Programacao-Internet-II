/**
 * Adaptador de SAÍDA: a porta ServicoDeTokens com JWT (HS256).
 */
import jwt, { type SignOptions } from "jsonwebtoken";
import { z } from "zod";
import type { ServicoDeTokens } from "../../application/identidade/portas/ServicoDeTokens";
import { SessaoExpiradaError, TokenInvalidoError } from "../../domain/DomainError";
import { PAPEIS, type UsuarioAutenticado } from "../../domain/Usuario";
import { getJwtExpiresIn, getJwtSecret } from "../config";

/**
 * O que um token VÁLIDO precisa carregar. A assinatura prova que o
 * payload não foi alterado — não que ele tem o formato que o código
 * espera. Validar aqui evita confiar cegamente em `jwt.verify`.
 */
const payloadDoToken = z.object({
  id: z.number().int().positive(),
  name: z.string(),
  role: z.enum(PAPEIS),
});

export class ServicoDeTokensJwt implements ServicoDeTokens {
  emitir({ id, name, role }: UsuarioAutenticado): string {
    return jwt.sign({ id, name, role }, getJwtSecret(), {
      algorithm: "HS256",
      expiresIn: getJwtExpiresIn() as SignOptions["expiresIn"],
    });
  }

  conferir(token: string): UsuarioAutenticado {
    // Fora do try, de propósito: JWT_SECRET ausente é bug de CONFIGURAÇÃO
    // (500 + log), não culpa do cliente — não pode virar um 401.
    const secret = getJwtSecret();

    let payload: unknown;
    try {
      // `algorithms` fixo: um token com "alg": "none" (ou outro algoritmo)
      // é recusado — o PRÓPRIO token não escolhe como é conferido.
      payload = jwt.verify(token, secret, { algorithms: ["HS256"] });
    } catch (error) {
      // jwt.verify LANÇA para token adulterado/expirado — e não só erros
      // "do JWT": um payload adulterado que deixa de ser JSON sai como
      // SyntaxError comum. QUALQUER falha ao conferir o token = 401.
      if (error instanceof jwt.TokenExpiredError) {
        throw new SessaoExpiradaError();
      }
      throw new TokenInvalidoError();
    }

    const parsed = payloadDoToken.safeParse(payload);
    if (!parsed.success) {
      throw new TokenInvalidoError();
    }
    // Só o que o domínio usa — `iat`/`exp` do JWT ficam aqui.
    return { id: parsed.data.id, name: parsed.data.name, role: parsed.data.role };
  }
}
