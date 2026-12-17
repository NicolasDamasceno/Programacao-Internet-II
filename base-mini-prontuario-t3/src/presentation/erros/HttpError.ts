/**
 * Erro que NASCE na borda HTTP — problemas de forma da requisição
 * que o domínio nem chega a ver (arquivo ausente, mimetype proibido,
 * header de autenticação faltando). Erro de REGRA de negócio não
 * mora aqui: é DomainError, com `codigo`, traduzido por mapaDeErros.
 */
export class HttpError extends Error {
  constructor(
    readonly statusCode: number,
    message: string,
  ) {
    super(message);
    this.name = new.target.name;
  }
}
