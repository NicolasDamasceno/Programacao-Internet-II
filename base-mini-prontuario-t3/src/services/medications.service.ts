/**
 * Service de MedicationRequest (a prescrição de um atendimento).
 *
 * ARQ-3 (feito): o SQL foi extraído para
 * `repositories/medications.repository.ts`; este service conhece
 * apenas o PORT `MedicationsRepository`.
 *
 * ARQ-4 (feito): o service recebe o `encounterId` já como número,
 * não o `Request`. Ler `params` é tradução HTTP -> domínio,
 * trabalho do controller; o domínio não sabe que a web existe.
 */
import { getEncounterById } from "./encounters.service";
import { medicationsRepository } from "../repositories/medications.repository";
import type { CreateMedicationInput } from "../validation/medications.schemas";

export async function listMedicationsByEncounter(encounterId: number) {
  await getEncounterById(encounterId); // 404 se o atendimento não existe

  return medicationsRepository.findByEncounterId(encounterId);
}

export async function createMedication(encounterId: number, input: CreateMedicationInput) {
  await getEncounterById(encounterId);

  const id = await medicationsRepository.create(encounterId, input);
  const created = await medicationsRepository.findById(id);
  if (!created) {
    // Acabamos de inserir: se não voltou, a falha é do servidor (500),
    // não do cliente — por isso um Error comum, e não um HttpError.
    throw new Error(`Prescrição ${id} recém-criada não encontrada.`);
  }
  return created;
}
