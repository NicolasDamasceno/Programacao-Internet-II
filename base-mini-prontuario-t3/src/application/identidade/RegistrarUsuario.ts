import type { Papel, Usuario } from "../../domain/Usuario";
import type { UseCase } from "../UseCase";
import type { CifradorDeSenhas } from "./portas/CifradorDeSenhas";
import type { RepositorioDeUsuarios } from "./portas/RepositorioDeUsuarios";

export type RegistrarUsuarioInput = {
  name: string;
  email: string;
  password: string;
  role: Papel;
};

/**
 * Comando: cria um usuário. A senha vira hash AQUI, antes de o
 * repositório ver qualquer coisa — texto puro jamais toca o banco.
 * E-mail repetido: o repositório lança EmailDuplicadoError (409).
 */
export class RegistrarUsuario implements UseCase<RegistrarUsuarioInput, Usuario> {
  constructor(
    private readonly usuarios: RepositorioDeUsuarios,
    private readonly cifrador: CifradorDeSenhas,
  ) {}

  async execute({ name, email, password, role }: RegistrarUsuarioInput): Promise<Usuario> {
    const passwordHash = await this.cifrador.gerarHash(password);
    const id = await this.usuarios.salvar({ name, email, role, passwordHash });
    return { id, name, email, role };
  }
}
