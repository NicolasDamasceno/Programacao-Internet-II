/**
 * Tradução de ids na fronteira com o Prisma.
 *
 * O Prisma VALIDA e COAGE o tipo antes de consultar (`Int` = 32 bits):
 * NaN vira PrismaClientValidationError (500) e 1.5 é truncado para 1
 * (devolveria OUTRO registro). O better-sqlite3 só comparava e não
 * achava linha (404). Para o contrato não mudar, id que não é um Int32
 * válido é traduzido aqui para "não existe".
 *
 * Limite aceito: o rowid do SQLite tem 64 bits, mas o `Int` do Prisma
 * tem 32. Ids acima de 2.147.483.647 não são endereçáveis por este
 * adapter — inalcançável num prontuário que nasce do id 1.
 */
const INT32_MAX = 2_147_483_647;

export function toIntId(id: number): number | undefined {
  return Number.isInteger(id) && Math.abs(id) <= INT32_MAX ? id : undefined;
}
