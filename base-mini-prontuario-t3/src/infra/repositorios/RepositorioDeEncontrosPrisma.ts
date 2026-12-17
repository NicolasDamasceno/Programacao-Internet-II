/** Adaptador de SAÍDA: a porta RepositorioDeEncontros com Prisma. */
import type {
  DadosDeNovoEncontro,
  RepositorioDeEncontros,
} from "../../application/encontros/portas/RepositorioDeEncontros";
import { prisma } from "../database";
import { toIntId } from "./ids";

/**
 * Os campos que o domínio conhece — e só eles. Quando a trilha AUTH
 * acrescentar professional_id ao model, ele não vaza na resposta por
 * acidente: entra aqui por decisão.
 */
const CAMPOS_DO_ENCONTRO = {
  id: true,
  patientId: true,
  startedAt: true,
  chiefComplaint: true,
  notes: true,
} as const;

export class RepositorioDeEncontrosPrisma implements RepositorioDeEncontros {
  async listarPorPaciente(patientId: number) {
    const validId = toIntId(patientId);
    if (validId === undefined) return [];
    // Ordenação no banco (há índice em patient_id); o dado chega pronto.
    return prisma.encounter.findMany({
      where: { patientId: validId },
      orderBy: { startedAt: "desc" },
      select: CAMPOS_DO_ENCONTRO,
    });
  }

  async buscarPorId(id: number) {
    const validId = toIntId(id);
    if (validId === undefined) return undefined;
    const encontro = await prisma.encounter.findUnique({
      where: { id: validId },
      select: CAMPOS_DO_ENCONTRO,
    });
    return encontro ?? undefined;
  }

  async salvar(patientId: number, dados: DadosDeNovoEncontro) {
    const encontro = await prisma.encounter.create({
      data: {
        patientId,
        startedAt: dados.startedAt,
        chiefComplaint: dados.chiefComplaint,
        notes: dados.notes ?? null,
      },
      select: { id: true },
    });
    return encontro.id;
  }
}
