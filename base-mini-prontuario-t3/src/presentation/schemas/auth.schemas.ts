/**
 * ------------------------------------------------------------
 * AUTH-4 — Schemas de registro e login
 * ------------------------------------------------------------
 * Por que o REGISTRO valida o tamanho mínimo da senha, mas o LOGIN
 * não rejeita senha curta com 400?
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
import { PAPEIS } from "../../domain/Usuario";

export const registrarUsuarioSchema = z.object({
  name: z.string().trim().min(1, "Nome é obrigatório."),
  email: z.email("E-mail inválido."),
  password: z.string().min(8, "A senha precisa ter pelo menos 8 caracteres."),
  role: z.enum(PAPEIS),
});

export const loginSchema = z.object({
  email: z.email("E-mail inválido."),
  // Só "não vazio": SEM mínimo de tamanho (ver a pergunta acima).
  password: z.string().min(1, "Senha é obrigatória."),
});

export type RegistrarUsuarioBody = z.infer<typeof registrarUsuarioSchema>;
export type LoginBody = z.infer<typeof loginSchema>;
