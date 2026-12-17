import { EncontroNaoEncontradoError } from "../../domain/DomainError";
import type { Prescricao } from "../../domain/Prescricao";
import type { RepositorioDeEncontros } from "../encontros/portas/RepositorioDeEncontros";
import type { UseCase } from "../UseCase";
import type { DadosDeNovaPrescricao, RepositorioDePrescricoes } from "./portas/RepositorioDePrescricoes";

export type PrescreverMedicamentoInput = DadosDeNovaPrescricao & { encounterId: number };

/** Comando: prescreve um medicamento dentro de um atendimento existente. */
export class PrescreverMedicamento implements UseCase<PrescreverMedicamentoInput, Prescricao> {
  constructor(
    private readonly encontros: RepositorioDeEncontros,
    private readonly prescricoes: RepositorioDePrescricoes,
  ) {}

  async execute({ encounterId, ...dados }: PrescreverMedicamentoInput): Promise<Prescricao> {
    if (!(await this.encontros.buscarPorId(encounterId))) {
      throw new EncontroNaoEncontradoError();
    }

    const id = await this.prescricoes.salvar(encounterId, dados);
    const criada = await this.prescricoes.buscarPorId(id);
    if (!criada) {
      throw new Error(`Prescrição ${id} recém-criada não encontrada.`);
    }
    return criada;
  }
}
