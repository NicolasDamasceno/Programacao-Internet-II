/**
 * Adaptador de SAÍDA: implementa a porta RepositorioDePacientes com
 * Prisma. Único lugar de Paciente que conhece o ORM — e onde o formato
 * do banco (0/1, códigos de erro do Prisma) vira formato do domínio.
 */
import { Prisma, type Patient as PatientModel } from "@prisma/client";
import type {
  DadosDeNovoPaciente,
  RepositorioDePacientes,
} from "../../application/pacientes/portas/RepositorioDePacientes";
import { CnsDuplicadoError } from "../../domain/DomainError";
import type { Paciente } from "../../domain/Paciente";
import { prisma } from "../database";
import { toIntId } from "./ids";

/**
 * Prisma -> domínio. O @map já resolveu o snake_case; sobra o `active`
 * (Int 0/1 no SQLite) virar boolean. Campo a campo, de propósito:
 * coluna nova no model não vaza para a API.
 */
function paraPaciente(model: PatientModel): Paciente {
  return {
    id: model.id,
    name: model.name,
    birthDate: model.birthDate,
    nationalId: model.nationalId,
    photoUrl: model.photoUrl,
    active: model.active === 1,
  };
}

export class RepositorioDePacientesPrisma implements RepositorioDePacientes {
  async listarTodos() {
    const models = await prisma.patient.findMany({ orderBy: { name: "asc" } });
    return models.map(paraPaciente);
  }

  async buscarPorId(id: number) {
    const validId = toIntId(id);
    if (validId === undefined) return undefined;
    const model = await prisma.patient.findUnique({ where: { id: validId } });
    return model ? paraPaciente(model) : undefined;
  }

  async buscarPorCns(nationalId: string) {
    const model = await prisma.patient.findUnique({ where: { nationalId } });
    return model ? paraPaciente(model) : undefined;
  }

  async salvar(dados: DadosDeNovoPaciente) {
    try {
      // O Prisma parametriza tudo: `name` JAMAIS vira comando SQL.
      const model = await prisma.patient.create({
        data: { name: dados.name, birthDate: dados.birthDate, nationalId: dados.nationalId, active: 1 },
        select: { id: true },
      });
      return model.id;
    } catch (error) {
      // P2002 = UNIQUE violado. Em Patient o único @unique além do id
      // é o nationalId: CNS repetido (a corrida da N1). Traduzimos o
      // vocabulário do Prisma para o do domínio.
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
        throw new CnsDuplicadoError();
      }
      throw error; // qualquer outra falha segue intacta (500 + log)
    }
  }

  async atualizarFoto(id: number, photoUrl: string) {
    await prisma.patient.update({ where: { id }, data: { photoUrl } });
  }
}
