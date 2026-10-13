/**
 * ============================================================
 * Repository de Patient — a camada que BUSCA.
 * ------------------------------------------------------------
 * Duas peças neste arquivo (ports & adapters):
 *   - PatientsRepository: o PORT. É o contrato que o service
 *     enxerga — descreve NECESSIDADE, não tecnologia.
 *   - SqlitePatientsRepository: o ADAPTER. O único lugar de
 *     Patient que conhece SQL, better-sqlite3 e snake_case.
 *
 * O port é assíncrono (Promise) mesmo com o better-sqlite3 sendo
 * síncrono: o Prisma (trilha ORM) só fala Promise, e o contrato
 * precisa servir aos dois adapters sem o service perceber a troca.
 * ============================================================
 */
import { db } from "../database";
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

export interface PatientsRepository {
  findAll(): Promise<Patient[]>;
  findById(id: number): Promise<Patient | undefined>;
  findByNationalId(nationalId: string): Promise<Patient | undefined>;
  /** Devolve o id gerado pelo banco. */
  create(input: CreatePatientInput): Promise<number>;
  updatePhoto(id: number, photoUrl: string): Promise<void>;
}

/** A linha como o banco a devolve — este formato não sai deste arquivo. */
type PatientRow = {
  id: number;
  name: string;
  birth_date: string;
  national_id: string;
  photo_url: string | null;
  active: number;
};

/** Tradução banco -> domínio. O formato interno NUNCA vaza para cima. */
function toPatient(row: PatientRow): Patient {
  return {
    id: row.id,
    name: row.name,
    birthDate: row.birth_date,
    nationalId: row.national_id,
    photoUrl: row.photo_url,
    active: row.active === 1,
  };
}

const SELECT = "SELECT id, name, birth_date, national_id, photo_url, active FROM patients";

export class SqlitePatientsRepository implements PatientsRepository {
  async findAll() {
    const rows = db.prepare(`${SELECT} ORDER BY name`).all() as PatientRow[];
    return rows.map(toPatient);
  }

  async findById(id: number) {
    const row = db.prepare(`${SELECT} WHERE id = ?`).get(id) as PatientRow | undefined;
    return row ? toPatient(row) : undefined;
  }

  async findByNationalId(nationalId: string) {
    const row = db
      .prepare(`${SELECT} WHERE national_id = ?`)
      .get(nationalId) as PatientRow | undefined;
    return row ? toPatient(row) : undefined;
  }

  async create(input: CreatePatientInput) {
    // Os `?` são a diferença entre dado e código: o conteúdo de
    // `name` JAMAIS será interpretado como comando SQL.
    const result = db
      .prepare(
        `INSERT INTO patients (name, birth_date, national_id, active)
         VALUES (?, ?, ?, 1)`,
      )
      .run(input.name, input.birthDate, input.nationalId);
    return Number(result.lastInsertRowid);
  }

  async updatePhoto(id: number, photoUrl: string) {
    db.prepare("UPDATE patients SET photo_url = ? WHERE id = ?").run(photoUrl, id);
  }
}

/**
 * A instância que o resto do sistema usa — tipada pelo PORT.
 * Trocar de persistência (trilha ORM) é trocar esta linha.
 */
export const patientsRepository: PatientsRepository = new SqlitePatientsRepository();
