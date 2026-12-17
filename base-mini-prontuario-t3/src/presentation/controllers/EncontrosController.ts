/** Controller de Encontro — traduz HTTP <-> casos de uso. */
import type { Request, Response } from "express";
import type { ListarEncontrosDoPaciente } from "../../application/encontros/ListarEncontrosDoPaciente";
import type { RegistrarEncontro } from "../../application/encontros/RegistrarEncontro";
import type { RegistrarEncontroBody } from "../schemas/encontros.schemas";

export class EncontrosController {
  constructor(
    private readonly listarEncontrosDoPaciente: ListarEncontrosDoPaciente,
    private readonly registrarEncontro: RegistrarEncontro,
  ) {}

  listarPorPaciente = async (request: Request, response: Response) => {
    const encontros = await this.listarEncontrosDoPaciente.execute({
      patientId: Number(request.params.id),
    });
    response.status(200).json(encontros);
  };

  registrar = async (request: Request, response: Response) => {
    const body: RegistrarEncontroBody = request.body;
    const criado = await this.registrarEncontro.execute({ ...body, patientId: Number(request.params.id) });
    response.status(201).json(criado);
  };
}
