/**
 * Rotas de MedicationRequest, aninhadas em
 * /api/encounters/:encounterId/medications.
 *
 * AUTH-7 — matriz: ver prescrições = admin e profissional;
 * prescrever = só profissional (admin e recepcao -> 403).
 * O "só no atendimento que registrou" NÃO está aqui: depende do
 * autor do atendimento, um dado — mora no service (AUTH-8).
 */
import { Router } from "express";
import * as medicationsController from "../controllers/medications.controller";
import { requireAuth, requireRole } from "../middlewares/auth";
import { validate } from "../middlewares/validate";
import { createMedicationSchema } from "../validation/medications.schemas";

export const medicationsRouter = Router({ mergeParams: true });

medicationsRouter.use(requireAuth);

medicationsRouter.get("/", requireRole("admin", "profissional"), medicationsController.listByEncounter);
medicationsRouter.post(
  "/",
  requireRole("profissional"),
  validate(createMedicationSchema),
  medicationsController.create,
);
