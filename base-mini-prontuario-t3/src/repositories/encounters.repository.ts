/**
 * ============================================================
 * Repository de Encounter — a camada que BUSCA.
 * ------------------------------------------------------------
 * Mesmo desenho de patients.repository.ts:
 *   - EncountersRepository: o PORT (assíncrono, fala domínio).
 *   - SqliteEncountersRepository: o ADAPTER (SQL + snake_case).
 * ============================================================
 */
import { db } from "../database";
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
  /** Devolve o id gerado pelo banco. */
  create(patientId: number, input: CreateEncounterInput): Promise<number>;
}

/** A linha como o banco a devolve — este formato não sai deste arquivo. */
type EncounterRow = {
  id: number;
  patient_id: number;
  started_at: string;
  chief_complaint: string;
  notes: string | null;
};

function toEncounter(row: EncounterRow): Encounter {
  return {
    id: row.id,
    patientId: row.patient_id,
    startedAt: row.started_at,
    chiefComplaint: row.chief_complaint,
    notes: row.notes,
  };
}

const SELECT = "SELECT id, patient_id, started_at, chief_complaint, notes FROM encounters";

export class SqliteEncountersRepository implements EncountersRepository {
  async findByPatientId(patientId: number) {
    // Ordenamos no SQL: o banco tem índice e o dado chega pronto.
    const rows = db
      .prepare(`${SELECT} WHERE patient_id = ? ORDER BY started_at DESC`)
      .all(patientId) as EncounterRow[];
    return rows.map(toEncounter);
  }

  async findById(id: number) {
    const row = db.prepare(`${SELECT} WHERE id = ?`).get(id) as EncounterRow | undefined;
    return row ? toEncounter(row) : undefined;
  }

  async create(patientId: number, input: CreateEncounterInput) {
    const result = db
      .prepare(
        `INSERT INTO encounters (patient_id, started_at, chief_complaint, notes)
         VALUES (?, ?, ?, ?)`,
      )
      .run(patientId, input.startedAt, input.chiefComplaint, input.notes ?? null);
    return Number(result.lastInsertRowid);
  }
}

/** A instância que o resto do sistema usa — tipada pelo PORT. */
export const encountersRepository: EncountersRepository = new SqliteEncountersRepository();
