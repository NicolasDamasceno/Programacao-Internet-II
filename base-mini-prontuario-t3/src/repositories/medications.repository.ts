/**
 * ============================================================
 * Repository de MedicationRequest — a camada que BUSCA.
 * ------------------------------------------------------------
 * Mesmo desenho de patients/encounters.repository.ts:
 *   - MedicationsRepository: o PORT (assíncrono, fala domínio).
 *   - SqliteMedicationsRepository: o ADAPTER (SQL + snake_case).
 * ============================================================
 */
import { db } from "../database";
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

/** A linha como o banco a devolve — este formato não sai deste arquivo. */
type MedicationRow = {
  id: number;
  encounter_id: number;
  medication: string;
  dosage: string;
};

function toMedicationRequest(row: MedicationRow): MedicationRequest {
  return {
    id: row.id,
    encounterId: row.encounter_id,
    medication: row.medication,
    dosage: row.dosage,
  };
}

const SELECT = "SELECT id, encounter_id, medication, dosage FROM medication_requests";

export class SqliteMedicationsRepository implements MedicationsRepository {
  async findByEncounterId(encounterId: number) {
    const rows = db
      .prepare(`${SELECT} WHERE encounter_id = ? ORDER BY id`)
      .all(encounterId) as MedicationRow[];
    return rows.map(toMedicationRequest);
  }

  async findById(id: number) {
    const row = db.prepare(`${SELECT} WHERE id = ?`).get(id) as MedicationRow | undefined;
    return row ? toMedicationRequest(row) : undefined;
  }

  async create(encounterId: number, input: CreateMedicationInput) {
    const result = db
      .prepare(
        `INSERT INTO medication_requests (encounter_id, medication, dosage)
         VALUES (?, ?, ?)`,
      )
      .run(encounterId, input.medication, input.dosage);
    return Number(result.lastInsertRowid);
  }
}

/** A instância que o resto do sistema usa — tipada pelo PORT. */
export const medicationsRepository: MedicationsRepository = new SqliteMedicationsRepository();
