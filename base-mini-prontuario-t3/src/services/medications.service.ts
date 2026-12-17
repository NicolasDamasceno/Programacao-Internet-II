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
 *
 * AUTH-8 (feito): a última linha da matriz mora AQUI. "Só o
 * profissional que registrou o atendimento prescreve nele" depende
 * de um DADO (o autor do atendimento) que o middleware não tem —
 * ele só vê o crachá. O middleware barra o papel; o service barra
 * o atendimento alheio.
 */
import { getEncounterById } from "./encounters.service";
import { ForbiddenError, NotFoundError } from "../errors/HttpError";
import { encountersRepository } from "../repositories/encounters.repository";
import { medicationsRepository } from "../repositories/medications.repository";
import type { AuthenticatedUser } from "./auth.service";
import type { CreateMedicationInput } from "../validation/medications.schemas";

export async function listMedicationsByEncounter(encounterId: number) {
  await getEncounterById(encounterId); // 404 se o atendimento não existe

  return medicationsRepository.findByEncounterId(encounterId);
}

export async function createMedication(
  encounterId: number,
  input: CreateMedicationInput,
  prescriber: AuthenticatedUser,
) {
  const authorId = await encountersRepository.findProfessionalId(encounterId);
  if (authorId === undefined) {
    throw new NotFoundError("Atendimento não encontrado.");
  }
  // O papel é conferido de novo, de propósito: "nem admin prescreve" é
  // regra de domínio, e não pode depender de a rota ter sido montada
  // com o requireRole certo. Atendimento sem autor (null) também barra.
  if (prescriber.role !== "profissional" || authorId !== prescriber.id) {
    throw new ForbiddenError("Só o profissional que registrou o atendimento pode prescrever nele.");
  }

  const id = await medicationsRepository.create(encounterId, input);
  const created = await medicationsRepository.findById(id);
  if (!created) {
    // Acabamos de inserir: se não voltou, a falha é do servidor (500),
    // não do cliente — por isso um Error comum, e não um HttpError.
    throw new Error(`Prescrição ${id} recém-criada não encontrada.`);
  }
  return created;
}
