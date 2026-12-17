/**
 * Controller de Auth — traduz HTTP <-> service de identidade.
 * O corpo chega validado pelo Zod (validate na rota).
 */
import type { Request, Response } from "express";
import * as authService from "../services/auth.service";

export async function register(request: Request, response: Response) {
  // 201 com o usuário criado — senha e hash NUNCA voltam (o service garante).
  response.status(201).json(await authService.register(request.body));
}

export async function login(request: Request, response: Response) {
  response.status(200).json(await authService.login(request.body));
}

export function me(request: Request, response: Response) {
  // requireAuth rodou antes: request.user é o usuário do token.
  response.status(200).json(request.user);
}
