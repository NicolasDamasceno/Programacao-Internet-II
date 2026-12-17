/**
 * Identidade: os papéis e o que se sabe de quem chamou.
 * Os papéis moram no domínio porque a matriz de permissões
 * (e a regra fina "só quem registrou o atendimento prescreve")
 * é regra de negócio — não detalhe de validação de entrada.
 */
export const PAPEIS = ["admin", "profissional", "recepcao"] as const;
export type Papel = (typeof PAPEIS)[number];

/** O que um token válido comprova sobre quem chamou. */
export type UsuarioAutenticado = {
  readonly id: number;
  readonly name: string;
  readonly role: Papel;
};

/** O que pode sair numa resposta: nunca senha, nunca hash. */
export type Usuario = UsuarioAutenticado & {
  readonly email: string;
};
