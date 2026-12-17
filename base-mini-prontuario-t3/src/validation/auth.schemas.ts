/**
 * ------------------------------------------------------------
 * AUTH-4 — Schemas de registro e login
 * ------------------------------------------------------------
 * Pergunta de projeto (resposta completa no README): por que o
 * REGISTRO valida o tamanho mínimo da senha, mas o LOGIN não
 * rejeita senha curta com 400?
 *
 * Porque no registro a regra protege o usuário (senha fraca não
 * entra). No login, a senha já existe — e uma resposta diferente
 * para "senha curta" (400) e "senha errada" (401) ensinaria ao
 * atacante a política de senhas e criaria um caminho que nem
 * chega a conferir credenciais. No login, toda falha de credencial
 * tem UMA resposta só: 401 "Credenciais inválidas.".
 * ------------------------------------------------------------
 */
import { z } from "zod";

export const ROLES = ["admin", "profissional", "recepcao"] as const;
export type Role = (typeof ROLES)[number];

export const registerSchema = z.object({
  name: z.string().trim().min(1, "Nome é obrigatório."),
  email: z.email("E-mail inválido."),
  password: z.string().min(8, "A senha precisa ter pelo menos 8 caracteres."),
  role: z.enum(ROLES),
});

export const loginSchema = z.object({
  email: z.email("E-mail inválido."),
  // Só "não vazio": SEM mínimo de tamanho (ver a pergunta acima).
  password: z.string().min(1, "Senha é obrigatória."),
});

/**
 * O que um token VÁLIDO precisa carregar. A assinatura prova que o
 * payload não foi alterado — não que ele tem o formato que o código
 * espera. Validar aqui evita confiar cegamente em `jwt.verify`.
 */
export const tokenPayloadSchema = z.object({
  id: z.number().int().positive(),
  name: z.string(),
  role: z.enum(ROLES),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
