/**
 * Service de Encounter.
 *
 * ARQ-2 (feito): o SQL foi extraído para
 * `repositories/encounters.repository.ts`; este service conhece
 * apenas o PORT `EncountersRepository`. O 404 de paciente continua
 * vindo de `getPatientById` — a regra mora num lugar só.
 *
 * AUTH-8: `createEncounter` registra QUEM registrou (professional_id).
 * É esse dado que a regra "só quem registrou prescreve" consulta
 * (medications.service).
 */
import { NotFoundError, UnauthorizedError } from "../errors/HttpError";
import { encountersRepository } from "../repositories/encounters.repository";
import { usersRepository } from "../repositories/users.repository";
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

export async function createEncounter(
  patientId: number,
  input: CreateEncounterInput,
  professionalId: number,
) {
  // O id vem do token, que pode sobreviver ao usuário (ex.: token
  // emitido antes de um db:reset). Sem esta checagem, o INSERT batia
  // na FK de professional_id e virava 500 — a revisão adversarial
  // (achado V1) provou. Autor que não existe = "não sei quem é": 401.
  if (!(await usersRepository.findById(professionalId))) {
    throw new UnauthorizedError("Sessão inválida. Faça login novamente.");
  }
  await getPatientById(patientId);

  const id = await encountersRepository.create(patientId, input, professionalId);
  return getEncounterById(id);
}
