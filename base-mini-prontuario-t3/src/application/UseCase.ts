/**
 * Contrato comum a todo caso de uso — a "forma" da porta de entrada.
 * Uma classe = uma operação de negócio = um único `execute()` (CQS:
 * comando muda estado e devolve o mínimo; consulta só lê).
 */
export interface UseCase<Input, Output> {
  execute(input: Input): Promise<Output>;
}
