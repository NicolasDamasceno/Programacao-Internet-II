import { EncontroNaoEncontradoError } from "../../domain/DomainError";
import type { Prescricao } from "../../domain/Prescricao";
import type { RepositorioDeEncontros } from "../encontros/portas/RepositorioDeEncontros";
import type { UseCase } from "../UseCase";
import type { RepositorioDePrescricoes } from "./portas/RepositorioDePrescricoes";

export type ListarPrescricoesDoEncontroInput = { encounterId: number };

/** Consulta: as prescrições de um atendimento — 404 se ele não existe. */
export class ListarPrescricoesDoEncontro
  implements UseCase<ListarPrescricoesDoEncontroInput, Prescricao[]>
{
  constructor(
    private readonly encontros: RepositorioDeEncontros,
    private readonly prescricoes: RepositorioDePrescricoes,
  ) {}

  async execute({ encounterId }: ListarPrescricoesDoEncontroInput): Promise<Prescricao[]> {
    if (!(await this.encontros.buscarPorId(encounterId))) {
      throw new EncontroNaoEncontradoError();
    }
    return this.prescricoes.listarPorEncontro(encounterId);
  }
}
