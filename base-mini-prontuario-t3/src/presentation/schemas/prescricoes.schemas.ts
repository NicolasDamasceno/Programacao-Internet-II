/** Schemas de Prescrição (Zod). */
import { z } from "zod";

export const prescreverMedicamentoSchema = z.object({
  medication: z
    .string({ error: "O campo 'medication' é obrigatório." })
    .trim()
    .min(1, "O campo 'medication' não pode ser vazio."),
  dosage: z
    .string({ error: "O campo 'dosage' é obrigatório." })
    .trim()
    .min(1, "O campo 'dosage' não pode ser vazio."),
});

export type PrescreverMedicamentoBody = z.infer<typeof prescreverMedicamentoSchema>;
