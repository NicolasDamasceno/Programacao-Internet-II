/**
 * ============================================================
 * Testes do NÚCLEO — sem Express, sem Prisma, sem banco.
 * ------------------------------------------------------------
 * É a promessa do hexágono cobrada: o caso de uso roda com um
 * repositório FAKE (implementação em memória da porta), não com
 * mock de SQLite. Se algum dia RegistrarPaciente precisar do banco
 * para ser testado, a fronteira vazou.
 * ============================================================
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import type {
  DadosDeNovoPaciente,
  RepositorioDePacientes,
} from "../src/application/pacientes/portas/RepositorioDePacientes";
import { RegistrarPaciente } from "../src/application/pacientes/RegistrarPaciente";
import { CnsDuplicadoError } from "../src/domain/DomainError";
import type { Paciente } from "../src/domain/Paciente";

/** Porta implementada em memória. `cnsQueOBancoRecusa` simula o UNIQUE vencendo a corrida. */
class PacientesEmMemoria implements RepositorioDePacientes {
  readonly salvos: Paciente[] = [];
  cnsQueOBancoRecusa: string | undefined;

  async listarTodos() {
    return [...this.salvos];
  }
  async buscarPorId(id: number) {
    return this.salvos.find((p) => p.id === id);
  }
  async buscarPorCns(nationalId: string) {
    return this.salvos.find((p) => p.nationalId === nationalId);
  }
  async salvar(dados: DadosDeNovoPaciente) {
    if (dados.nationalId === this.cnsQueOBancoRecusa) throw new CnsDuplicadoError();
    const paciente: Paciente = { ...dados, id: this.salvos.length + 1, photoUrl: null, active: true };
    this.salvos.push(paciente);
    return paciente.id;
  }
  async atualizarFoto() {}
}

const novo = { name: "Maria", birthDate: "1990-01-01", nationalId: "700000000000001" };

test("N1 — RegistrarPaciente com CNS já cadastrado lança CnsDuplicadoError e não grava", async () => {
  const repo = new PacientesEmMemoria();
  const registrar = new RegistrarPaciente(repo);
  await registrar.execute(novo);

  await assert.rejects(registrar.execute({ ...novo, name: "Outra Maria" }), CnsDuplicadoError);
  assert.equal(repo.salvos.length, 1, "a checagem da N1 deveria barrar ANTES de salvar");
});

test("N1 — corrida: quando o banco recusa o CNS, o caso de uso propaga CnsDuplicadoError (409, não 500)", async () => {
  const repo = new PacientesEmMemoria();
  repo.cnsQueOBancoRecusa = novo.nationalId; // a checagem passa; o UNIQUE barra
  await assert.rejects(new RegistrarPaciente(repo).execute(novo), CnsDuplicadoError);
});
