/**
 * Porta de SAÍDA: emitir e conferir a credencial de sessão.
 * Hoje um JWT (infra/seguranca/); o núcleo só vê o contrato.
 */
import type { UsuarioAutenticado } from "../../../domain/Usuario";

export interface ServicoDeTokens {
  emitir(usuario: UsuarioAutenticado): string;
  /**
   * Devolve quem o token comprova ser. Lança `SessaoExpiradaError`
   * (token vencido) ou `TokenInvalidoError` (qualquer outra falha).
   */
  conferir(token: string): UsuarioAutenticado;
}
