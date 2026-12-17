import { PacienteNaoEncontradoError } from "../../domain/DomainError";
import type { Encontro } from "../../domain/Encontro";
import type { RepositorioDePacientes } from "../pacientes/portas/RepositorioDePacientes";
import type { UseCase } from "../UseCase";
import type { DadosDeNovoEncontro, RepositorioDeEncontros } from "./portas/RepositorioDeEncontros";

export type RegistrarEncontroInput = DadosDeNovoEncontro & { patientId: number };

/**
 * Comando: registra um atendimento para um paciente existente.
 *
 * TODO AUTH-8 — (parte NÃO guiada) quando `professional_id`
 * existir em encounters, este caso de uso passa a registrar
 * QUEM registrou — e nasce aqui a regra de domínio da matriz
 * de permissões que middleware nenhum resolve sozinho.
 */
export class RegistrarEncontro implements UseCase<RegistrarEncontroInput, Encontro> {
  constructor(
    private readonly pacientes: RepositorioDePacientes,
    private readonly encontros: RepositorioDeEncontros,
  ) {}

  async execute({ patientId, ...dados }: RegistrarEncontroInput): Promise<Encontro> {
    if (!(await this.pacientes.buscarPorId(patientId))) {
      throw new PacienteNaoEncontradoError();
    }

    const id = await this.encontros.salvar(patientId, dados);
    const criado = await this.encontros.buscarPorId(id);
    if (!criado) {
      throw new Error(`Atendimento ${id} recém-criado não encontrado.`);
    }
    return criado;
  }
}
