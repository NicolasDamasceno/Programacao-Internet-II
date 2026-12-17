/** Prescrição = HL7 FHIR MedicationRequest, sempre dentro de um Encontro. */
export type Prescricao = {
  readonly id: number;
  readonly encounterId: number;
  readonly medication: string;
  readonly dosage: string;
};
