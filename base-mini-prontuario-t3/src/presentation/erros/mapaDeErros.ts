/**
 * Única fonte de verdade: codigo do domínio -> status HTTP.
 *
 * Erro de domínio novo = uma linha aqui, nunca um `instanceof` novo
 * no middleware. O tipo `Record<CodigoDeErro, number>` torna isso
 * executável: código sem linha (ou linha sem código) é erro de `tsc`.
 */
import type { CodigoDeErro } from "../../domain/DomainError";

export const mapaDeErros: Record<CodigoDeErro, number> = {
  PACIENTE_NAO_ENCONTRADO: 404,
  CNS_DUPLICADO: 409,
  ENCONTRO_NAO_ENCONTRADO: 404,
  EMAIL_DUPLICADO: 409,
  CREDENCIAIS_INVALIDAS: 401,
  TOKEN_INVALIDO: 401,
  SESSAO_EXPIRADA: 401,
};
