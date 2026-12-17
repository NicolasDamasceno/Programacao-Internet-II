/**
 * Porta de SAÍDA de Paciente — o núcleo declara o que precisa,
 * não como é feito. Quem implementa: infra/repositorios/.
 */
import type { Paciente } from "../../../domain/Paciente";

export type DadosDeNovoPaciente = {
  name: string;
  birthDate: string;
  nationalId: string;
};

export interface RepositorioDePacientes {
  listarTodos(): Promise<Paciente[]>;
  buscarPorId(id: number): Promise<Paciente | undefined>;
  buscarPorCns(nationalId: string): Promise<Paciente | undefined>;
  /**
   * Devolve o id gerado. Lança `CnsDuplicadoError` se o CNS já
   * existir — inclusive quando quem barra é o UNIQUE do banco
   * (a janela de corrida da N1). Todo adaptador deve cumprir isso.
   */
  salvar(dados: DadosDeNovoPaciente): Promise<number>;
  atualizarFoto(id: number, photoUrl: string): Promise<void>;
}
