/** Controller de Prescrição — traduz HTTP <-> casos de uso. */
import type { Request, Response } from "express";
import type { ListarPrescricoesDoEncontro } from "../../application/prescricoes/ListarPrescricoesDoEncontro";
import type { PrescreverMedicamento } from "../../application/prescricoes/PrescreverMedicamento";
import type { PrescreverMedicamentoBody } from "../schemas/prescricoes.schemas";

export class PrescricoesController {
  constructor(
    private readonly listarPrescricoesDoEncontro: ListarPrescricoesDoEncontro,
    private readonly prescreverMedicamento: PrescreverMedicamento,
  ) {}

  listarPorEncontro = async (request: Request, response: Response) => {
    const prescricoes = await this.listarPrescricoesDoEncontro.execute({
      encounterId: Number(request.params.encounterId),
    });
    response.status(200).json(prescricoes);
  };

  prescrever = async (request: Request, response: Response) => {
    const body: PrescreverMedicamentoBody = request.body;
    const criada = await this.prescreverMedicamento.execute({
      ...body,
      encounterId: Number(request.params.encounterId),
    });
    response.status(201).json(criada);
  };
}
