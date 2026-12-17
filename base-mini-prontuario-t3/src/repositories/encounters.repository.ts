/**
 * ============================================================
 * Repository de Encounter — a camada que BUSCA.
 * ------------------------------------------------------------
 * Mesmo desenho de patients.repository.ts:
 *   - EncountersRepository: o PORT (assíncrono, fala domínio).
 *   - PrismaEncountersRepository: o ADAPTER (ORM-4; o adapter
 *     better-sqlite3 da trilha ARQ vive no histórico do git).
 * ============================================================
 */
import { prisma } from "../database";
import { toIntId } from "./ids";
import type { CreateEncounterInput } from "../validation/encounters.schemas";

/** Encounter como o domínio (e a API) o conhece. */
export type Encounter = {
  id: number;
  patientId: number;
  startedAt: string;
  chiefComplaint: string;
  notes: string | null;
};

export interface EncountersRepository {
  findByPatientId(patientId: number): Promise<Encounter[]>;
  findById(id: number): Promise<Encounter | undefined>;
  /**
   * Quem registrou o atendimento (AUTH-8). `null` = atendimento sem
   * autor (anterior à identidade); `undefined` = atendimento não existe.
   */
  findProfessionalId(id: number): Promise<number | null | undefined>;
  /** Devolve o id gerado pelo banco. */
  create(patientId: number, input: CreateEncounterInput, professionalId: number): Promise<number>;
}

/**
 * Os campos que o domínio conhece — e só eles. O professional_id
 * (AUTH-8) fica FORA de propósito: é dado de autorização, lido só
 * por findProfessionalId, e não muda o contrato da resposta.
 */
const ENCOUNTER_FIELDS = {
  id: true,
  patientId: true,
  startedAt: true,
  chiefComplaint: true,
  notes: true,
} as const;

export class PrismaEncountersRepository implements EncountersRepository {
  async findByPatientId(patientId: number) {
    const validId = toIntId(patientId);
    if (validId === undefined) return [];
    // Ordenação no banco (há índice em patient_id); o dado chega pronto.
    return prisma.encounter.findMany({
      where: { patientId: validId },
      orderBy: { startedAt: "desc" },
      select: ENCOUNTER_FIELDS,
    });
  }

  async findById(id: number) {
    const validId = toIntId(id);
    if (validId === undefined) return undefined;
    const encounter = await prisma.encounter.findUnique({
      where: { id: validId },
      select: ENCOUNTER_FIELDS,
    });
    return encounter ?? undefined;
  }

  async findProfessionalId(id: number) {
    const validId = toIntId(id);
    if (validId === undefined) return undefined;
    const encounter = await prisma.encounter.findUnique({
      where: { id: validId },
      select: { professionalId: true },
    });
    return encounter ? encounter.professionalId : undefined;
  }

  async create(patientId: number, input: CreateEncounterInput, professionalId: number) {
    const encounter = await prisma.encounter.create({
      data: {
        patientId,
        startedAt: input.startedAt,
        chiefComplaint: input.chiefComplaint,
        notes: input.notes ?? null,
        professionalId,
      },
      select: { id: true },
    });
    return encounter.id;
  }
}

/** A instância que o resto do sistema usa — tipada pelo PORT. */
export const encountersRepository: EncountersRepository = new PrismaEncountersRepository();
