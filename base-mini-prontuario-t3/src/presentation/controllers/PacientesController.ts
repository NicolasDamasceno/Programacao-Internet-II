/**
 * Controller de Paciente — o adaptador de ENTRADA de verdade:
 * lê o `req`, chama o caso de uso, formata o `res`. Só.
 *
 * Métodos como arrow function de CAMPO: `this` fica preso ao
 * controller mesmo quando o Express chama `controller.registrar`
 * como referência solta — nada de `.bind(this)` espalhado.
 * Sem try/catch: no Express 5, erro lançado aqui chega sozinho
 * ao tratarErroGlobal.
 */
import type { Request, Response } from "express";
import type { AtualizarFotoDoPaciente } from "../../application/pacientes/AtualizarFotoDoPaciente";
import type { ListarPacientes } from "../../application/pacientes/ListarPacientes";
import type { ObterPaciente } from "../../application/pacientes/ObterPaciente";
import type { RegistrarPaciente } from "../../application/pacientes/RegistrarPaciente";
import { HttpError } from "../erros/HttpError";
import type { RegistrarPacienteBody } from "../schemas/pacientes.schemas";

export class PacientesController {
  constructor(
    private readonly listarPacientes: ListarPacientes,
    private readonly obterPaciente: ObterPaciente,
    private readonly registrarPaciente: RegistrarPaciente,
    private readonly atualizarFotoDoPaciente: AtualizarFotoDoPaciente,
  ) {}

  listar = async (_request: Request, response: Response) => {
    response.status(200).json(await this.listarPacientes.execute());
  };

  obterPorId = async (request: Request, response: Response) => {
    const paciente = await this.obterPaciente.execute({ id: Number(request.params.id) });
    response.status(200).json(paciente);
  };

  registrar = async (request: Request, response: Response) => {
    // O corpo chega VALIDADO por validar(registrarPacienteSchema).
    const body: RegistrarPacienteBody = request.body;
    response.status(201).json(await this.registrarPaciente.execute(body));
  };

  enviarFoto = async (request: Request, response: Response) => {
    // O multer só popula request.file quando o campo "photo" veio.
    if (!request.file) {
      throw new HttpError(422, "Envie o arquivo no campo 'photo'.");
    }
    const atualizado = await this.atualizarFotoDoPaciente.execute({
      id: Number(request.params.id),
      photoUrl: `/uploads/${request.file.filename}`,
    });
    response.status(200).json(atualizado);
  };
}
