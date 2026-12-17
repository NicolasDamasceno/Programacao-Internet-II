/**
 * ============================================================
 * Repository de MedicationRequest — a camada que BUSCA.
 * ------------------------------------------------------------
 * Mesmo desenho de patients/encounters.repository.ts:
 *   - MedicationsRepository: o PORT (assíncrono, fala domínio).
 *   - PrismaMedicationsRepository: o ADAPTER (ORM-4; o adapter
 *     better-sqlite3 da trilha ARQ vive no histórico do git).
 * ============================================================
 */
import { prisma } from "../database";
import { toIntId } from "./ids";
import type { CreateMedicationInput } from "../validation/medications.schemas";

/** A prescrição como o domínio (e a API) a conhece — no FHIR, MedicationRequest. */
export type MedicationRequest = {
  id: number;
  encounterId: number;
  medication: string;
  dosage: string;
};

export interface MedicationsRepository {
  findByEncounterId(encounterId: number): Promise<MedicationRequest[]>;
  findById(id: number): Promise<MedicationRequest | undefined>;
  /** Devolve o id gerado pelo banco. */
  create(encounterId: number, input: CreateMedicationInput): Promise<number>;
}

/** Os campos que o domínio conhece — e só eles. */
const MEDICATION_FIELDS = {
  id: true,
  encounterId: true,
  medication: true,
  dosage: true,
} as const;

export class PrismaMedicationsRepository implements MedicationsRepository {
  async findByEncounterId(encounterId: number) {
    const validId = toIntId(encounterId);
    if (validId === undefined) return [];
    return prisma.medicationRequest.findMany({
      where: { encounterId: validId },
      orderBy: { id: "asc" },
      select: MEDICATION_FIELDS,
    });
  }

  async findById(id: number) {
    const validId = toIntId(id);
    if (validId === undefined) return undefined;
    const medication = await prisma.medicationRequest.findUnique({
      where: { id: validId },
      select: MEDICATION_FIELDS,
    });
    return medication ?? undefined;
  }

  async create(encounterId: number, input: CreateMedicationInput) {
    const medication = await prisma.medicationRequest.create({
      data: { encounterId, medication: input.medication, dosage: input.dosage },
      select: { id: true },
    });
    return medication.id;
  }
}

/** A instância que o resto do sistema usa — tipada pelo PORT. */
export const medicationsRepository: MedicationsRepository = new PrismaMedicationsRepository();
