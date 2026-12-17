/**
 * Porta de SAÍDA: transformar senha em hash e conferir. O núcleo
 * não sabe se é argon2, bcrypt ou scrypt — só que texto puro
 * nunca passa daqui para o repositório.
 */
export interface CifradorDeSenhas {
  gerarHash(senha: string): Promise<string>;
  conferir(hash: string, senha: string): Promise<boolean>;
}
