/** Rotas de Prescrição, aninhadas em /api/encounters/:encounterId/medications. */
import { Router } from "express";
import type { PrescricoesController } from "../controllers/PrescricoesController";
import { validar } from "../middlewares/validar";
import { prescreverMedicamentoSchema } from "../schemas/prescricoes.schemas";

export function rotasDePrescricoes(controller: PrescricoesController): Router {
  const router = Router({ mergeParams: true });

  router.get("/", controller.listarPorEncontro);
  router.post("/", validar(prescreverMedicamentoSchema), controller.prescrever);

  return router;
}
