/** Adaptador de SAÍDA: a porta RepositorioDePrescricoes com Prisma. */
import type {
  DadosDeNovaPrescricao,
  RepositorioDePrescricoes,
} from "../../application/prescricoes/portas/RepositorioDePrescricoes";
import { prisma } from "../database";
import { toIntId } from "./ids";

/** Os campos que o domínio conhece — e só eles. */
const CAMPOS_DA_PRESCRICAO = {
  id: true,
  encounterId: true,
  medication: true,
  dosage: true,
} as const;

export class RepositorioDePrescricoesPrisma implements RepositorioDePrescricoes {
  async listarPorEncontro(encounterId: number) {
    const validId = toIntId(encounterId);
    if (validId === undefined) return [];
    return prisma.medicationRequest.findMany({
      where: { encounterId: validId },
      orderBy: { id: "asc" },
      select: CAMPOS_DA_PRESCRICAO,
    });
  }

  async buscarPorId(id: number) {
    const validId = toIntId(id);
    if (validId === undefined) return undefined;
    const prescricao = await prisma.medicationRequest.findUnique({
      where: { id: validId },
      select: CAMPOS_DA_PRESCRICAO,
    });
    return prescricao ?? undefined;
  }

  async salvar(encounterId: number, dados: DadosDeNovaPrescricao) {
    const prescricao = await prisma.medicationRequest.create({
      data: { encounterId, medication: dados.medication, dosage: dados.dosage },
      select: { id: true },
    });
    return prescricao.id;
  }
}
