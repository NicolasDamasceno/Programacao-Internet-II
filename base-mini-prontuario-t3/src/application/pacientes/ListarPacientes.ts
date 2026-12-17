import type { Paciente } from "../../domain/Paciente";
import type { UseCase } from "../UseCase";
import type { RepositorioDePacientes } from "./portas/RepositorioDePacientes";

/** Consulta: todos os pacientes, em ordem alfabética. */
export class ListarPacientes implements UseCase<void, Paciente[]> {
  constructor(private readonly pacientes: RepositorioDePacientes) {}

  async execute(): Promise<Paciente[]> {
    return this.pacientes.listarTodos();
  }
}
