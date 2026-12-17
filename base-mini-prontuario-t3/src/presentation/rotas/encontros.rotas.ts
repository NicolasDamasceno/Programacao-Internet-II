/**
 * Rotas de Encontro, aninhadas em /api/patients/:id/encounters.
 *
 * `mergeParams: true` é o detalhe que ninguém esquece duas vezes:
 * sem ele, o `:id` do router pai não chega em `req.params` aqui.
 */
import { Router } from "express";
import type { EncontrosController } from "../controllers/EncontrosController";
import { validar } from "../middlewares/validar";
import { registrarEncontroSchema } from "../schemas/encontros.schemas";

export function rotasDeEncontros(controller: EncontrosController): Router {
  const router = Router({ mergeParams: true });

  router.get("/", controller.listarPorPaciente);
  router.post("/", validar(registrarEncontroSchema), controller.registrar);

  return router;
}
