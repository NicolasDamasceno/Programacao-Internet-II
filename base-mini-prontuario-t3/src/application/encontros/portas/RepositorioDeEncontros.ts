/** Porta de SAÍDA de Encontro. Quem implementa: infra/repositorios/. */
import type { Encontro } from "../../../domain/Encontro";

export type DadosDeNovoEncontro = {
  startedAt: string;
  chiefComplaint: string;
  notes?: string;
};

export interface RepositorioDeEncontros {
  /** Mais recentes primeiro. */
  listarPorPaciente(patientId: number): Promise<Encontro[]>;
  buscarPorId(id: number): Promise<Encontro | undefined>;
  /** Devolve o id gerado. */
  salvar(patientId: number, dados: DadosDeNovoEncontro): Promise<number>;
}
