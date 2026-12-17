/** Controller de identidade — traduz HTTP <-> casos de uso de auth. */
import type { Request, Response } from "express";
import type { AutenticarUsuario } from "../../application/identidade/AutenticarUsuario";
import type { RegistrarUsuario } from "../../application/identidade/RegistrarUsuario";
import type { LoginBody, RegistrarUsuarioBody } from "../schemas/auth.schemas";

export class AuthController {
  constructor(
    private readonly registrarUsuario: RegistrarUsuario,
    private readonly autenticarUsuario: AutenticarUsuario,
  ) {}

  registrar = async (request: Request, response: Response) => {
    // 201 com o usuário criado — senha e hash NUNCA voltam.
    const body: RegistrarUsuarioBody = request.body;
    response.status(201).json(await this.registrarUsuario.execute(body));
  };

  login = async (request: Request, response: Response) => {
    const body: LoginBody = request.body;
    response.status(200).json(await this.autenticarUsuario.execute(body));
  };

  me = (request: Request, response: Response) => {
    // exigirAutenticacao rodou antes: request.user é o dono do token.
    response.status(200).json(request.user);
  };
}
