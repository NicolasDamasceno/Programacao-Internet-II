/**
 * Controller de Encounter.
 *
 * ARQ-5 (feito): a checagem "paciente existe?" com SQL que morava
 * aqui saiu. Ela era redundante: o service já pergunta a
 * getPatientById, que lança o 404. Controller só traduz HTTP.
 */
import type { Request, Response } from "express";
import * as encountersService from "../services/encounters.service";

export async function listByPatient(request: Request, response: Response) {
  const encounters = await encountersService.listEncountersByPatient(Number(request.params.id));
  response.status(200).json(encounters);
}

export async function create(request: Request, response: Response) {
  const created = await encountersService.createEncounter(
    Number(request.params.id),
    request.body,
  );
  response.status(201).json(created);
}
