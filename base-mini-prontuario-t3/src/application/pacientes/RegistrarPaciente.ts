import { CnsDuplicadoError } from "../../domain/DomainError";
import type { Paciente } from "../../domain/Paciente";
import type { UseCase } from "../UseCase";
import type { DadosDeNovoPaciente, RepositorioDePacientes } from "./portas/RepositorioDePacientes";

export type RegistrarPacienteInput = DadosDeNovoPaciente;

/**
 * Comando: cadastra um paciente. Guardião da invariante N1 (CNS único).
 *
 * A checagem abaixo cobre o caso sequencial. Entre ela e o INSERT há
 * uma janela de corrida: quem fecha a porta de verdade é o UNIQUE do
 * banco, e o adaptador o traduz para o MESMO CnsDuplicadoError (409).
 */
export class RegistrarPaciente implements UseCase<RegistrarPacienteInput, Paciente> {
  constructor(private readonly pacientes: RepositorioDePacientes) {}

  async execute(input: RegistrarPacienteInput): Promise<Paciente> {
    if (await this.pacientes.buscarPorCns(input.nationalId)) {
      throw new CnsDuplicadoError();
    }

    const id = await this.pacientes.salvar(input);
    const criado = await this.pacientes.buscarPorId(id);
    if (!criado) {
      // Acabamos de inserir: se não voltou, a falha é do servidor (500).
      throw new Error(`Paciente ${id} recém-criado não encontrado.`);
    }
    return criado;
  }
}
