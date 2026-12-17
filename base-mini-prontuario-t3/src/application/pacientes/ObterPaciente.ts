import { PacienteNaoEncontradoError } from "../../domain/DomainError";
import type { Paciente } from "../../domain/Paciente";
import type { UseCase } from "../UseCase";
import type { RepositorioDePacientes } from "./portas/RepositorioDePacientes";

export type ObterPacienteInput = { id: number };

/** Consulta: um paciente pelo id — ou PacienteNaoEncontradoError. */
export class ObterPaciente implements UseCase<ObterPacienteInput, Paciente> {
  constructor(private readonly pacientes: RepositorioDePacientes) {}

  async execute({ id }: ObterPacienteInput): Promise<Paciente> {
    const paciente = await this.pacientes.buscarPorId(id);
    if (!paciente) {
      throw new PacienteNaoEncontradoError();
    }
    return paciente;
  }
}
