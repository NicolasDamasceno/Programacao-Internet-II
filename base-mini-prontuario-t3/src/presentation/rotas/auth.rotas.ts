/**
 * AUTH-3 — As portas da identidade
 *   POST /api/auth/register  -> 201 (senha vira hash argon2 no caso de uso;
 *                               texto puro JAMAIS toca o banco)
 *   POST /api/auth/login     -> 200 { token, user } (JWT assinado)
 *   GET  /api/auth/me        -> 200 o usuário do token (exigirAutenticacao)
 */
import { type RequestHandler, Router } from "express";
import type { AuthController } from "../controllers/AuthController";
import { validar } from "../middlewares/validar";
import { loginSchema, registrarUsuarioSchema } from "../schemas/auth.schemas";

export function rotasDeAuth(controller: AuthController, autenticado: RequestHandler): Router {
  const router = Router();

  router.post("/register", validar(registrarUsuarioSchema), controller.registrar);
  router.post("/login", validar(loginSchema), controller.login);
  router.get("/me", autenticado, controller.me);

  return router;
}
