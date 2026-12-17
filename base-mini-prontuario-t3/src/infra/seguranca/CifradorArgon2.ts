/** Adaptador de SAÍDA: a porta CifradorDeSenhas com argon2 (argon2id por padrão). */
import argon2 from "argon2";
import type { CifradorDeSenhas } from "../../application/identidade/portas/CifradorDeSenhas";

export class CifradorArgon2 implements CifradorDeSenhas {
  gerarHash(senha: string) {
    return argon2.hash(senha);
  }

  conferir(hash: string, senha: string) {
    return argon2.verify(hash, senha);
  }
}
