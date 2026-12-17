/**
 * ============================================================
 * Erros de domínio — o núcleo NOMEIA o que aconteceu.
 * ------------------------------------------------------------
 * Nenhum erro daqui sabe o que é HTTP: cada um carrega um
 * `codigo` (string semântica), nunca um status. Quem traduz
 * codigo -> status é `presentation/erros/mapaDeErros.ts`.
 *
 * `CodigoDeErro` é a lista fechada de códigos. O mapa é tipado
 * por ela: criar um erro novo sem a linha correspondente no mapa
 * deixa o `tsc` vermelho — a regra não depende de memória.
 * ============================================================
 */
export type CodigoDeErro =
  | "PACIENTE_NAO_ENCONTRADO"
  | "CNS_DUPLICADO"
  | "ENCONTRO_NAO_ENCONTRADO"
  | "EMAIL_DUPLICADO"
  | "CREDENCIAIS_INVALIDAS"
  | "TOKEN_INVALIDO"
  | "SESSAO_EXPIRADA";

export abstract class DomainError extends Error {
  abstract readonly codigo: CodigoDeErro;

  constructor(message: string) {
    super(message);
    this.name = new.target.name;
  }
}

export class PacienteNaoEncontradoError extends DomainError {
  readonly codigo = "PACIENTE_NAO_ENCONTRADO";
  constructor() {
    super("Paciente não encontrado.");
  }
}

/** Invariante N1: dois pacientes jamais compartilham o CNS. */
export class CnsDuplicadoError extends DomainError {
  readonly codigo = "CNS_DUPLICADO";
  constructor() {
    super("Já existe um paciente com este CNS.");
  }
}

export class EncontroNaoEncontradoError extends DomainError {
  readonly codigo = "ENCONTRO_NAO_ENCONTRADO";
  constructor() {
    super("Atendimento não encontrado.");
  }
}

export class EmailDuplicadoError extends DomainError {
  readonly codigo = "EMAIL_DUPLICADO";
  constructor() {
    super("Já existe um usuário com este e-mail.");
  }
}

/** Login nunca diz QUAL campo errou: uma mensagem só (ATAQUE 5). */
export class CredenciaisInvalidasError extends DomainError {
  readonly codigo = "CREDENCIAIS_INVALIDAS";
  constructor() {
    super("Credenciais inválidas.");
  }
}

export class TokenInvalidoError extends DomainError {
  readonly codigo = "TOKEN_INVALIDO";
  constructor() {
    super("Token inválido.");
  }
}

export class SessaoExpiradaError extends DomainError {
  readonly codigo = "SESSAO_EXPIRADA";
  constructor() {
    super("Sessão expirada. Faça login novamente.");
  }
}
