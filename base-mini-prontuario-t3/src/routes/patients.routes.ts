/**
 * Rotas de Patient — a camada que só ROTEIA.
 * Método + caminho + esteira de middlewares + controller. Nada mais.
 *
 * AUTH-7 — matriz: ver, criar paciente e enviar foto valem para os
 * TRÊS papéis (admin, profissional, recepcao). Basta o crachá — sem
 * requireRole aqui, de propósito: trancar a recepção é mão pesada
 * (ATAQUE 4).
 */
import { Router } from "express";
import * as patientsController from "../controllers/patients.controller";
import { requireAuth } from "../middlewares/auth";
import { validate } from "../middlewares/validate";
import { uploadPhoto } from "../middlewares/upload";
import { createPatientSchema } from "../validation/patients.schemas";

export const patientsRouter = Router();

// Upload incluído: o crachá é conferido ANTES do multer gravar em disco.
patientsRouter.use(requireAuth);

patientsRouter.get("/", patientsController.list);
patientsRouter.get("/:id", patientsController.getById);
patientsRouter.post("/", validate(createPatientSchema), patientsController.create);
patientsRouter.post("/:id/photo", uploadPhoto.single("photo"), patientsController.uploadPhoto);
