import { CredenciaisInvalidasError } from "../../domain/DomainError";
import type { Usuario, UsuarioAutenticado } from "../../domain/Usuario";
import type { UseCase } from "../UseCase";
import type { CifradorDeSenhas } from "./portas/CifradorDeSenhas";
import type { RepositorioDeUsuarios } from "./portas/RepositorioDeUsuarios";
import type { ServicoDeTokens } from "./portas/ServicoDeTokens";

export type AutenticarUsuarioInput = { email: string; password: string };
export type AutenticarUsuarioOutput = { token: string; user: Usuario };

/**
 * Comando: login. Duas promessas:
 *   1. Nunca diz QUAL campo errou (ATAQUE 5) — uma resposta só.
 *   2. Nem pelo TEMPO: e-mail inexistente confere a senha contra um
 *      hash fictício, então demora o mesmo que um e-mail existente
 *      (sem enumeração de e-mails por timing).
 */
export class AutenticarUsuario implements UseCase<AutenticarUsuarioInput, AutenticarUsuarioOutput> {
  private hashFicticio: Promise<string> | undefined;

  constructor(
    private readonly usuarios: RepositorioDeUsuarios,
    private readonly cifrador: CifradorDeSenhas,
    private readonly tokens: ServicoDeTokens,
  ) {}

  async execute({ email, password }: AutenticarUsuarioInput): Promise<AutenticarUsuarioOutput> {
    const usuario = await this.usuarios.buscarPorEmail(email);

    if (!usuario) {
      this.hashFicticio ??= this.cifrador.gerarHash("senha-ficticia-para-equalizar-o-tempo");
      await this.cifrador.conferir(await this.hashFicticio, password);
      throw new CredenciaisInvalidasError();
    }
    if (!(await this.cifrador.conferir(usuario.passwordHash, password))) {
      throw new CredenciaisInvalidasError();
    }

    // O token é LEGÍVEL por qualquer um (base64, não criptografia):
    // só id, name, role. Nada de e-mail, hash, CNS.
    const autenticado: UsuarioAutenticado = { id: usuario.id, name: usuario.name, role: usuario.role };
    return {
      token: this.tokens.emitir(autenticado),
      user: { ...autenticado, email: usuario.email },
    };
  }
}
