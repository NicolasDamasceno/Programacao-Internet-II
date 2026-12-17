import { PacienteNaoEncontradoError } from "../../domain/DomainError";
import type { Paciente } from "../../domain/Paciente";
import type { UseCase } from "../UseCase";
import type { RepositorioDePacientes } from "./portas/RepositorioDePacientes";

export type AtualizarFotoDoPacienteInput = { id: number; photoUrl: string };

/**
 * Comando: associa a foto (já gravada pelo adaptador de upload) ao
 * paciente. O núcleo recebe só a URL — não sabe que multer existe.
 */
export class AtualizarFotoDoPaciente implements UseCase<AtualizarFotoDoPacienteInput, Paciente> {
  constructor(private readonly pacientes: RepositorioDePacientes) {}

  async execute({ id, photoUrl }: AtualizarFotoDoPacienteInput): Promise<Paciente> {
    if (!(await this.pacientes.buscarPorId(id))) {
      throw new PacienteNaoEncontradoError(); // 404 antes de gravar
    }
    await this.pacientes.atualizarFoto(id, photoUrl);

    const atualizado = await this.pacientes.buscarPorId(id);
    if (!atualizado) {
      throw new Error(`Paciente ${id} sumiu durante a atualização da foto.`);
    }
    return atualizado;
  }
}
