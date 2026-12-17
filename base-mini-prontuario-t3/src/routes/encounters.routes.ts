/**
 * Rotas de Encounter, aninhadas em /api/patients/:id/encounters.
 *
 * `mergeParams: true` é o detalhe que ninguém esquece duas vezes:
 * sem ele, o `:id` do router pai não chega em `req.params` aqui.
 *
 * AUTH-7 — matriz: ver atendimentos = os três papéis;
 * registrar atendimento = admin e profissional (recepcao -> 403).
 */
import { Router } from "express";
import * as encountersController from "../controllers/encounters.controller";
import { requireAuth, requireRole } from "../middlewares/auth";
import { validate } from "../middlewares/validate";
import { createEncounterSchema } from "../validation/encounters.schemas";

export const encountersRouter = Router({ mergeParams: true });

encountersRouter.use(requireAuth);

encountersRouter.get("/", encountersController.listByPatient);
encountersRouter.post(
  "/",
  requireRole("admin", "profissional"),
  validate(createEncounterSchema),
  encountersController.create,
);
