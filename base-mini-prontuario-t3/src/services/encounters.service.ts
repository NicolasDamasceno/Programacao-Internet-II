/**
 * Service de Encounter.
 *
 * ARQ-2 (feito): o SQL foi extraído para
 * `repositories/encounters.repository.ts`; este service conhece
 * apenas o PORT `EncountersRepository`. O 404 de paciente continua
 * vindo de `getPatientById` — a regra mora num lugar só.
 *
 * TODO AUTH-8 — (parte NÃO guiada) quando `professional_id`
 * existir em encounters, `createEncounter` passa a registrar
 * QUEM registrou — e nasce aqui a regra de domínio da matriz
 * de permissões que middleware nenhum resolve sozinho.
 */
import { NotFoundError } from "../errors/HttpError";
import { encountersRepository } from "../repositories/encounters.repository";
import { getPatientById } from "./patients.service";
import type { CreateEncounterInput } from "../validation/encounters.schemas";

export async function listEncountersByPatient(patientId: number) {
  await getPatientById(patientId); // 404 se o paciente não existe
  return encountersRepository.findByPatientId(patientId);
}

export async function getEncounterById(id: number) {
  const encounter = await encountersRepository.findById(id);
  if (!encounter) {
    throw new NotFoundError("Atendimento não encontrado.");
  }
  return encounter;
}

export async function createEncounter(patientId: number, input: CreateEncounterInput) {
  await getPatientById(patientId);

  const id = await encountersRepository.create(patientId, input);
  return getEncounterById(id);
}
