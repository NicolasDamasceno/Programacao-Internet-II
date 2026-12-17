/**
 * Rotas de Paciente — só ligam fios: método + caminho + esteira de
 * middlewares + controller. Nenhuma lógica aqui.
 *
 * TODO AUTH-7 — (parte NÃO guiada) a matriz de permissões diz
 * quem pode passar por cada porta. Aplique-a aqui quando o que
 * falta em middlewares/autenticacao.ts existir.
 */
import { Router } from "express";
import type { PacientesController } from "../controllers/PacientesController";
import { uploadPhoto } from "../middlewares/upload";
import { validar } from "../middlewares/validar";
import { registrarPacienteSchema } from "../schemas/pacientes.schemas";

export function rotasDePacientes(controller: PacientesController): Router {
  const router = Router();

  router.get("/", controller.listar);
  router.get("/:id", controller.obterPorId);
  router.post("/", validar(registrarPacienteSchema), controller.registrar);
  router.post("/:id/photo", uploadPhoto.single("photo"), controller.enviarFoto);

  return router;
}
