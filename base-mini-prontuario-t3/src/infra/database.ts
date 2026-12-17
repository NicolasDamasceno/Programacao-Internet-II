/**
 * Conexão única com o banco — o Prisma Client.
 *
 * Só os adaptadores de infra/repositorios/ podem conhecê-lo — a régua
 * cobra (`so-repositorios-importam-o-driver`). Fica FORA da pasta
 * repositorios/ de propósito: lá dentro, qualquer arquivo da pasta
 * poderia reexportar `prisma` sem a regra perceber (achado O1 da
 * revisão adversarial da trilha ORM).
 *
 * Uma instância para o processo inteiro — cada `new PrismaClient()`
 * abriria sua própria conexão.
 */
import { PrismaClient } from "@prisma/client";

export const prisma = new PrismaClient();
