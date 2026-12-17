/**
 * ============================================================
 * Service de Auth — identidade (AUTH-3).
 * ------------------------------------------------------------
 * Duas promessas que este arquivo cumpre:
 *   1. Senha em texto puro JAMAIS toca o banco: o argon2 roda
 *      aqui, ANTES de o repository ver qualquer coisa.
 *   2. Login nunca diz QUAL campo errou: e-mail inexistente e
 *      senha errada recebem a mesma resposta — e o mesmo tempo.
 * ============================================================
 */
import argon2 from "argon2";
import jwt, { type SignOptions } from "jsonwebtoken";
import { getJwtExpiresIn, getJwtSecret } from "../config";
import { ConflictError, UnauthorizedError } from "../errors/HttpError";
import { DuplicateEmailError, usersRepository } from "../repositories/users.repository";
import type { LoginInput, RegisterInput, Role } from "../validation/auth.schemas";

/**
 * Quem chamou, já resolvido a partir do token. Mora AQUI (e não no
 * middleware) porque services não podem importar middlewares — e
 * as regras de domínio da matriz vão precisar deste tipo.
 */
export type AuthenticatedUser = {
  id: number;
  name: string;
  role: Role;
};

/** O que sai numa resposta HTTP: nunca senha, nunca hash. */
export type PublicUser = AuthenticatedUser & { email: string };

const CREDENCIAIS_INVALIDAS = "Credenciais inválidas.";

/**
 * Hash de uma senha que ninguém conhece, calculado uma vez. Quando o
 * e-mail não existe, conferimos contra ELE: o login demora o mesmo
 * que com e-mail existente, e o tempo de resposta não revela quais
 * e-mails estão cadastrados (enumeração por timing).
 */
let dummyHash: Promise<string> | undefined;
function getDummyHash() {
  dummyHash ??= argon2.hash("senha-ficticia-para-equalizar-o-tempo");
  return dummyHash;
}

export async function register(input: RegisterInput): Promise<PublicUser> {
  const passwordHash = await argon2.hash(input.password); // argon2id por padrão

  try {
    const id = await usersRepository.create({
      name: input.name,
      email: input.email,
      role: input.role,
      passwordHash,
    });
    return { id, name: input.name, email: input.email, role: input.role };
  } catch (error) {
    if (error instanceof DuplicateEmailError) {
      throw new ConflictError("Já existe um usuário com este e-mail.");
    }
    throw error;
  }
}

export async function login(input: LoginInput) {
  const user = await usersRepository.findByEmail(input.email);

  const passwordOk = user
    ? await argon2.verify(user.passwordHash, input.password)
    : (await argon2.verify(await getDummyHash(), input.password), false);

  if (!user || !passwordOk) {
    // NUNCA diga qual campo errou (ATAQUE 5).
    throw new UnauthorizedError(CREDENCIAIS_INVALIDAS);
  }

  // Payload de JWT é LEGÍVEL por qualquer um (base64, não criptografia):
  // só o que o front precisa — id, name, role. Nada de e-mail, hash, CNS.
  const payload: AuthenticatedUser = { id: user.id, name: user.name, role: user.role };
  const token = jwt.sign(payload, getJwtSecret(), {
    algorithm: "HS256",
    expiresIn: getJwtExpiresIn() as SignOptions["expiresIn"],
  });

  const publicUser: PublicUser = { ...payload, email: user.email };
  return { token, user: publicUser };
}
