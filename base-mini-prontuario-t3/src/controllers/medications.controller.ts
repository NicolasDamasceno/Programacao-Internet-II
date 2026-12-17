/**
 * Controller de MedicationRequest.
 */
import type { Request, Response } from "express";
import { currentUser } from "../middlewares/auth";
import * as medicationsService from "../services/medications.service";

export async function listByEncounter(request: Request, response: Response) {
  const medications = await medicationsService.listMedicationsByEncounter(
    Number(request.params.encounterId),
  );
  response.status(200).json(medications);
}

export async function create(request: Request, response: Response) {
  const created = await medicationsService.createMedication(
    Number(request.params.encounterId),
    request.body,
    currentUser(request), // a regra fina (AUTH-8) decide no service
  );
  response.status(201).json(created);
}
