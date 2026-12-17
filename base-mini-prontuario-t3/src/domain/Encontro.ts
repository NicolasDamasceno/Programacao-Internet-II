/** Encontro = HL7 FHIR Encounter: um atendimento de um Paciente. */
export type Encontro = {
  readonly id: number;
  readonly patientId: number;
  readonly startedAt: string;
  readonly chiefComplaint: string;
  readonly notes: string | null;
};
