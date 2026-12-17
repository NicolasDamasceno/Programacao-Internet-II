/**
 * Adaptador de SAÍDA: a porta RepositorioDeUsuarios com Prisma.
 * O hash sai daqui (o login precisa conferir), mas é o caso de uso
 * quem garante que ele nunca vai para uma resposta.
 */
import { Prisma } from "@prisma/client";
import type {
  DadosDeNovoUsuario,
  RepositorioDeUsuarios,
} from "../../application/identidade/portas/RepositorioDeUsuarios";
import { EmailDuplicadoError } from "../../domain/DomainError";
import type { Papel } from "../../domain/Usuario";
import { prisma } from "../database";

export class RepositorioDeUsuariosPrisma implements RepositorioDeUsuarios {
  async buscarPorEmail(email: string) {
    const usuario = await prisma.user.findUnique({ where: { email } });
    // `role` é String no SQLite; só entra no banco depois do Zod (z.enum),
    // então o cast documenta uma garantia que já existe na entrada.
    return usuario ? { ...usuario, role: usuario.role as Papel } : undefined;
  }

  async salvar(dados: DadosDeNovoUsuario) {
    try {
      const criado = await prisma.user.create({ data: dados, select: { id: true } });
      return criado.id;
    } catch (error) {
      // P2002 = UNIQUE violado. Em User o único @unique além do id é o e-mail.
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
        throw new EmailDuplicadoError();
      }
      throw error;
    }
  }
}
