/** Porta de SAÍDA de Prescrição. Quem implementa: infra/repositorios/. */
import type { Prescricao } from "../../../domain/Prescricao";

export type DadosDeNovaPrescricao = {
  medication: string;
  dosage: string;
};

export interface RepositorioDePrescricoes {
  listarPorEncontro(encounterId: number): Promise<Prescricao[]>;
  buscarPorId(id: number): Promise<Prescricao | undefined>;
  /** Devolve o id gerado. */
  salvar(encounterId: number, dados: DadosDeNovaPrescricao): Promise<number>;
}
