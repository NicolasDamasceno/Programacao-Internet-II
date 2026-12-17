import { PacienteNaoEncontradoError } from "../../domain/DomainError";
import type { Encontro } from "../../domain/Encontro";
import type { RepositorioDePacientes } from "../pacientes/portas/RepositorioDePacientes";
import type { UseCase } from "../UseCase";
import type { RepositorioDeEncontros } from "./portas/RepositorioDeEncontros";

export type ListarEncontrosDoPacienteInput = { patientId: number };

/** Consulta: os atendimentos de um paciente — 404 se ele não existe. */
export class ListarEncontrosDoPaciente
  implements UseCase<ListarEncontrosDoPacienteInput, Encontro[]>
{
  constructor(
    private readonly pacientes: RepositorioDePacientes,
    private readonly encontros: RepositorioDeEncontros,
  ) {}

  async execute({ patientId }: ListarEncontrosDoPacienteInput): Promise<Encontro[]> {
    if (!(await this.pacientes.buscarPorId(patientId))) {
      throw new PacienteNaoEncontradoError();
    }
    return this.encontros.listarPorPaciente(patientId);
  }
}
