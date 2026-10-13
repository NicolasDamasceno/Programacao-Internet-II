/**
 * Conexão única com o banco — o Prisma Client (trilha ORM).
 *
 * Este arquivo é INFRAESTRUTURA. Pela Regra da Dependência, só os
 * Repositories podem conhecê-lo — e a régua cobra:
 * `so-repositories-importam-o-driver` proíbe qualquer outra camada
 * de importar `src/database` (ou o @prisma/client direto).
 *
 * Por que aqui, e não em src/repositories/? Porque um arquivo DENTRO
 * de repositories/ fica fora do alcance da regra: um service poderia
 * importar `{ prisma }` de lá e pular o port sem o gate perceber
 * (achado O1 da revisão adversarial da trilha ORM).
 *
 * Uma instância para o processo inteiro — cada `new PrismaClient()`
 * abriria sua própria conexão.
 */
import { PrismaClient } from "@prisma/client";

export const prisma = new PrismaClient();
