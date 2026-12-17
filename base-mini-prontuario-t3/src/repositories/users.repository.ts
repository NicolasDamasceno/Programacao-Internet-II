/**
 * ============================================================
 * Repository de User — a camada que BUSCA (trilha AUTH).
 * ------------------------------------------------------------
 * Mesmo desenho dos outros repositories:
 *   - UsersRepository: o PORT (assíncrono, fala domínio).
 *   - PrismaUsersRepository: o ADAPTER.
 * O hash da senha SAI daqui (o service de login precisa dele para
 * conferir), mas é o service quem garante que ele nunca vai para
 * uma resposta HTTP.
 * ============================================================
 */
import { Prisma } from "@prisma/client";
import { prisma } from "../database";
import { toIntId } from "./ids";
import type { Role } from "../validation/auth.schemas";

/** O usuário como o banco o guarda — inclui o hash, só para conferência. */
export type UserRecord = {
  id: number;
  name: string;
  email: string;
  role: Role;
  passwordHash: string;
};

export type NewUser = Omit<UserRecord, "id">;

/** Erro de DOMÍNIO do contrato: e-mail já cadastrado. O 409 é decisão do service. */
export class DuplicateEmailError extends Error {
  constructor() {
    super("E-mail já cadastrado.");
    this.name = "DuplicateEmailError";
  }
}

export interface UsersRepository {
  findByEmail(email: string): Promise<UserRecord | undefined>;
  /** Só confere existência/papel — o hash não sai por aqui. */
  findById(id: number): Promise<Omit<UserRecord, "passwordHash"> | undefined>;
  /**
   * Devolve o id gerado pelo banco.
   * Lança DuplicateEmailError se o e-mail já existir.
   */
  create(user: NewUser): Promise<number>;
}

export class PrismaUsersRepository implements UsersRepository {
  async findByEmail(email: string) {
    const user = await prisma.user.findUnique({ where: { email } });
    // `role` é String no SQLite; só entra no banco depois do Zod (z.enum),
    // então o cast documenta uma garantia que já existe na entrada.
    return user ? { ...user, role: user.role as Role } : undefined;
  }

  async findById(id: number) {
    const validId = toIntId(id);
    if (validId === undefined) return undefined;
    const user = await prisma.user.findUnique({
      where: { id: validId },
      select: { id: true, name: true, email: true, role: true },
    });
    return user ? { ...user, role: user.role as Role } : undefined;
  }

  async create(user: NewUser) {
    try {
      const created = await prisma.user.create({ data: user, select: { id: true } });
      return created.id;
    } catch (error) {
      // P2002 = UNIQUE violado. Em User o único @unique além do id é o e-mail.
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
        throw new DuplicateEmailError();
      }
      throw error;
    }
  }
}

/** A instância que o resto do sistema usa — tipada pelo PORT. */
export const usersRepository: UsersRepository = new PrismaUsersRepository();
