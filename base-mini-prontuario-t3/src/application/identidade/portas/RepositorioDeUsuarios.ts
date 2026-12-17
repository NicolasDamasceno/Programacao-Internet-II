/** Porta de SAÍDA de Usuário. Quem implementa: infra/repositorios/. */
import type { Papel } from "../../../domain/Usuario";

/** O usuário como fica guardado — inclui o hash, só para conferência. */
export type RegistroDeUsuario = {
  id: number;
  name: string;
  email: string;
  role: Papel;
  passwordHash: string;
};

export type DadosDeNovoUsuario = Omit<RegistroDeUsuario, "id">;

export interface RepositorioDeUsuarios {
  buscarPorEmail(email: string): Promise<RegistroDeUsuario | undefined>;
  /** Devolve o id gerado. Lança `EmailDuplicadoError` se o e-mail já existir. */
  salvar(dados: DadosDeNovoUsuario): Promise<number>;
}
