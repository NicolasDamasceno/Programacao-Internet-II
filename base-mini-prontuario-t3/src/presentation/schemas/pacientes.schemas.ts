/**
 * Schemas de Paciente (Zod) — a FORMA da entrada HTTP, não regra de
 * negócio. O tipo inferido precisa caber no Input do caso de uso
 * (RegistrarPacienteInput): se divergir, o controller não compila.
 */
import { z } from "zod";

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

export const registrarPacienteSchema = z.object({
  name: z
    .string({ error: "O campo 'name' é obrigatório." })
    .trim()
    .min(1, "O campo 'name' não pode ser vazio."),
  birthDate: z
    .string({ error: "O campo 'birthDate' é obrigatório." })
    .regex(ISO_DATE, "Use o formato AAAA-MM-DD."),
  nationalId: z
    .string({ error: "O campo 'nationalId' é obrigatório." })
    .trim()
    .min(1, "O campo 'nationalId' não pode ser vazio."),
});

export type RegistrarPacienteBody = z.infer<typeof registrarPacienteSchema>;
