/**
 * ============================================================
 * Service de Patient — a camada que DECIDE.
 * ------------------------------------------------------------
 * Aqui moram as regras de negócio (404, CNS único). Nada de
 * req/res, nada de SQL.
 *
 * ARQ-1 (feito): o acesso a dados foi extraído para
 * `repositories/patients.repository.ts`. Este service conhece
 * o TIPO do port `PatientsRepository`: nenhuma linha daqui depende
 * de better-sqlite3 ou Prisma. (A instância concreta vem do módulo
 * do repository — trocar de adapter é editar lá, não aqui.)
 * A tradução snake_case ->
 * camelCase também foi junto com o SQL: o que chega aqui já é
 * o formato do domínio.
 * ============================================================
 */
import { ConflictError, NotFoundError } from "../errors/HttpError";
import {
  DuplicateNationalIdError,
  patientsRepository,
} from "../repositories/patients.repository";
import type { CreatePatientInput } from "../validation/patients.schemas";

const CNS_DUPLICADO = "Já existe um paciente com este CNS.";

export async function listPatients() {
  return patientsRepository.findAll();
}

export async function getPatientById(id: number) {
  const patient = await patientsRepository.findById(id);

  if (!patient) {
    // "Não encontrei" não é problema do servidor: é 404, não 500.
    throw new NotFoundError("Paciente não encontrado.");
  }
  return patient;
}

export async function createPatient(input: CreatePatientInput) {
  // Invariante N1: CNS único. Deixar o INSERT estourar viraria um
  // 500 mentiroso — o servidor está ótimo; o dado é que repetiu.
  const duplicate = await patientsRepository.findByNationalId(input.nationalId);

  if (duplicate) {
    throw new ConflictError(CNS_DUPLICADO);
  }

  try {
    const id = await patientsRepository.create(input);
    return getPatientById(id);
  } catch (error) {
    // A janela de corrida: duas requisições com o mesmo CNS passam
    // juntas pela checagem acima. O UNIQUE do banco barra a segunda,
    // e o repository avisa no vocabulário do domínio — aqui ela vira
    // o mesmo 409, nunca um 500 (invariante N1).
    if (error instanceof DuplicateNationalIdError) {
      throw new ConflictError(CNS_DUPLICADO);
    }
    throw error;
  }
}

export async function setPatientPhoto(id: number, photoUrl: string) {
  await getPatientById(id); // garante o 404 antes de gravar
  await patientsRepository.updatePhoto(id, photoUrl);
  return getPatientById(id);
}
