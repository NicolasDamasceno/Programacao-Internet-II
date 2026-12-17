/**
 * ------------------------------------------------------------
 * AUTH-3 — As portas da identidade
 * ------------------------------------------------------------
 *   POST /api/auth/register  -> 201 (senha vira hash argon2 no service;
 *                               texto puro JAMAIS toca o banco)
 *   POST /api/auth/login     -> 200 { token, user } (JWT assinado)
 *   GET  /api/auth/me        -> 200 o usuário do token (requireAuth)
 *
 * O frontend já consome os três: com o /me respondendo (e não 404),
 * a tela de login acende sozinha.
 * ------------------------------------------------------------
 */
import { Router } from "express";
import * as authController from "../controllers/auth.controller";
import { requireAuth } from "../middlewares/auth";
import { validate } from "../middlewares/validate";
import { loginSchema, registerSchema } from "../validation/auth.schemas";

export const authRouter = Router();

authRouter.post("/register", validate(registerSchema), authController.register);
authRouter.post("/login", validate(loginSchema), authController.login);
authRouter.get("/me", requireAuth, authController.me);
