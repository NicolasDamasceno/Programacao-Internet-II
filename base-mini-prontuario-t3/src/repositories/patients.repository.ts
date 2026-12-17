/**
 * ============================================================
 * Repository de Patient — a camada que BUSCA.
 * ------------------------------------------------------------
 * Duas peças neste arquivo (ports & adapters):
 *   - PatientsRepository: o PORT. É o contrato que o service
 *     enxerga — descreve NECESSIDADE, não tecnologia.
 *   - PrismaPatientsRepository: o ADAPTER. O único lugar de
 *     Patient que conhece o Prisma Client.
 *
 * ORM-3: o adapter better-sqlite3 (SqlitePatientsRepository, da
 * trilha ARQ) foi substituído por este, atrás da MESMA interface —
 * o service não foi tocado. A versão SQLite vive no histórico do git.
 * ============================================================
 */
import { Prisma, type Patient as PatientModel } from "@prisma/client";
import { prisma } from "../database";
import { toIntId } from "./ids";
import type { CreatePatientInput } from "../validation/patients.schemas";

/** Patient como o domínio (e a API) o conhece: camelCase, active booleano. */
export type Patient = {
  id: number;
  name: string;
  birthDate: string;
  nationalId: string;
  photoUrl: string | null;
  active: boolean;
};

/**
 * Erro de DOMÍNIO do contrato: o CNS já existe (invariante N1).
 * Mora ao lado do port porque faz parte dele — qualquer adapter
 * deve lançá-lo. Quem decide que isso vira 409 é o service.
 */
export class DuplicateNationalIdError extends Error {
  constructor() {
    super("CNS já cadastrado.");
    this.name = "DuplicateNationalIdError";
  }
}

export interface PatientsRepository {
  findAll(): Promise<Patient[]>;
  findById(id: number): Promise<Patient | undefined>;
  findByNationalId(nationalId: string): Promise<Patient | undefined>;
  /**
   * Devolve o id gerado pelo banco.
   * Lança DuplicateNationalIdError se o CNS já existir.
   */
  create(input: CreatePatientInput): Promise<number>;
  updatePhoto(id: number, photoUrl: string): Promise<void>;
}

/**
 * Tradução Prisma -> domínio. O @map já resolveu o snake_case;
 * o que sobra é o `active` (Int 0/1 no SQLite) virar boolean.
 * Campo a campo, de propósito: coluna nova no model não vaza.
 */
function toPatient(model: PatientModel): Patient {
  return {
    id: model.id,
    name: model.name,
    birthDate: model.birthDate,
    nationalId: model.nationalId,
    photoUrl: model.photoUrl,
    active: model.active === 1,
  };
}

export class PrismaPatientsRepository implements PatientsRepository {
  async findAll() {
    const models = await prisma.patient.findMany({ orderBy: { name: "asc" } });
    return models.map(toPatient);
  }

  async findById(id: number) {
    const validId = toIntId(id);
    if (validId === undefined) return undefined;
    const model = await prisma.patient.findUnique({ where: { id: validId } });
    return model ? toPatient(model) : undefined;
  }

  async findByNationalId(nationalId: string) {
    const model = await prisma.patient.findUnique({ where: { nationalId } });
    return model ? toPatient(model) : undefined;
  }

  async create(input: CreatePatientInput) {
    try {
      // O Prisma parametriza tudo: `name` JAMAIS vira comando SQL.
      const model = await prisma.patient.create({
        data: {
          name: input.name,
          birthDate: input.birthDate,
          nationalId: input.nationalId,
          active: 1,
        },
      });
      return model.id;
    } catch (error) {
      // P2002 = UNIQUE violado. Em Patient o único @unique além do id
      // (autoincrement) é o nationalId — então é CNS repetido.
      // Traduzimos o vocabulário do Prisma para o do contrato.
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
        throw new DuplicateNationalIdError();
      }
      throw error; // qualquer outra falha segue intacta (vira 500 + log)
    }
  }

  async updatePhoto(id: number, photoUrl: string) {
    await prisma.patient.update({ where: { id }, data: { photoUrl } });
  }
}

/**
 * A instância que o resto do sistema usa — tipada pelo PORT.
 * Trocar de persistência é trocar esta linha (foi o que o ORM-3 fez).
 */
export const patientsRepository: PatientsRepository = new PrismaPatientsRepository();
