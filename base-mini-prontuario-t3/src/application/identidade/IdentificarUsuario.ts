import type { UsuarioAutenticado } from "../../domain/Usuario";
import type { UseCase } from "../UseCase";
import type { ServicoDeTokens } from "./portas/ServicoDeTokens";

export type IdentificarUsuarioInput = { token: string };

/**
 * Consulta: QUEM é o dono deste token? Porta de entrada usada pelo
 * middleware de autenticação — ele traduz o header HTTP, este caso
 * de uso decide. Falhas: TokenInvalidoError / SessaoExpiradaError.
 */
export class IdentificarUsuario implements UseCase<IdentificarUsuarioInput, UsuarioAutenticado> {
  constructor(private readonly tokens: ServicoDeTokens) {}

  async execute({ token }: IdentificarUsuarioInput): Promise<UsuarioAutenticado> {
    return this.tokens.conferir(token);
  }
}
