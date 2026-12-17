/**
 * ============================================================
 * Prova de concorrência da invariante N1 (CNS único → 409).
 * ------------------------------------------------------------
 * Uso:  npm run check:n1      (precisa do .env e do banco criado)
 *
 * Dispara 10 POSTs SIMULTÂNEOS com o mesmo CNS, em 5 rodadas,
 * contra o app real numa porta efêmera. Resultado certo, por
 * rodada: 1×201 e 9×409 — nunca 500.
 *
 * Por que existe: o teste de fumaça só cobre o CNS duplicado em
 * SEQUÊNCIA, e a corrida (pré-check + INSERT) passa despercebida
 * por ele. Foi assim que ela ficou escondida até a revisão
 * adversarial (R1/O4 no IA.md). Fica fora de tests/ porque aquela
 * pasta é intocável; é a camada 1 do enforcement da N1.
 *
 * Desde a trilha AUTH, criar paciente exige crachá: o script
 * registra um usuário `recepcao` descartável e usa o token dele
 * (recepção pode criar paciente — matriz de permissões).
 *
 * Efeito colateral: cria 5 pacientes "Corrida N1" e 1 usuário no banco.
 * ============================================================
 */
import type { AddressInfo } from "node:net";
import { app } from "../src/app";

const RODADAS = 5;
const SIMULTANEOS = 10;

async function main() {
  const server = app.listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  const headers = { "Content-Type": "application/json", Authorization: `Bearer ${await tokenDeRecepcao(base)}` };

  let falhou = false;
  for (let rodada = 1; rodada <= RODADAS; rodada++) {
    const cns = `8${Math.floor(Math.random() * 1e14).toString().padStart(14, "0")}`;
    const body = JSON.stringify({ name: "Corrida N1", birthDate: "1990-01-01", nationalId: cns });

    const statuses = await Promise.all(
      Array.from({ length: SIMULTANEOS }, () =>
        fetch(`${base}/api/patients`, {
          method: "POST",
          headers,
          body,
        }).then((response) => response.status),
      ),
    );

    const criados = statuses.filter((s) => s === 201).length;
    const conflitos = statuses.filter((s) => s === 409).length;
    const ok = criados === 1 && conflitos === SIMULTANEOS - 1;
    if (!ok) falhou = true;
    console.log(`rodada ${rodada}: 201×${criados} 409×${conflitos} outros: [${statuses.filter((s) => s !== 201 && s !== 409).join(",")}] ${ok ? "✔" : "✘"}`);
  }

  server.close();
  console.log(falhou ? "N1 QUEBRADA ✘ — CNS duplicado escapou do 409" : "N1 OK ✔ — 1×201 + 9×409 em todas as rodadas");
  process.exit(falhou ? 1 : 0);
}

async function tokenDeRecepcao(base: string): Promise<string> {
  const credenciais = {
    email: `corrida.n1.${Date.now()}@teste.local`,
    password: "senha-forte-de-teste",
  };
  const headers = { "Content-Type": "application/json" };
  const registro = await fetch(`${base}/api/auth/register`, {
    method: "POST",
    headers,
    body: JSON.stringify({ ...credenciais, name: "Corrida N1", role: "recepcao" }),
  });
  if (registro.status !== 201) throw new Error(`register respondeu ${registro.status}`);
  const login = await fetch(`${base}/api/auth/login`, { method: "POST", headers, body: JSON.stringify(credenciais) });
  const { token } = (await login.json()) as { token: string };
  return token;
}

main();
