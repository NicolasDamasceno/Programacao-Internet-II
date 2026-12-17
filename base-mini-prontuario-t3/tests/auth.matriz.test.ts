/**
 * ============================================================
 * Matriz de permissões — as células que auth.attacks.test.ts
 * não cobre. Nasceu da revisão adversarial da trilha AUTH (V5):
 * sem isto, "admin não prescreve" e "recepção não vê prescrição"
 * só eram conferidos à mão.
 * ============================================================
 */
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import type { Server } from "node:http";
import jwt from "jsonwebtoken";
import { getJwtSecret } from "../src/config";
import { startServer, jsonRequest } from "./helpers";

let server: Server;
let api: ReturnType<typeof jsonRequest>;
const token: Record<"admin" | "profissional" | "recepcao", string> = { admin: "", profissional: "", recepcao: "" };

const suffix = Math.floor(Math.random() * 1e9);

before(async () => {
  let base: string;
  ({ base, server } = await startServer());
  api = jsonRequest(base);
  for (const role of ["admin", "profissional", "recepcao"] as const) {
    const credentials = { email: `matriz.${role}.${suffix}@teste.local`, password: "senha-forte-de-teste" };
    const registered = await api("/api/auth/register", {
      method: "POST",
      body: JSON.stringify({ ...credentials, name: `Matriz ${role}`, role }),
    });
    assert.equal(registered.status, 201);
    const logged = await api("/api/auth/login", { method: "POST", body: JSON.stringify(credentials) });
    token[role] = ((await logged.json()) as { token: string }).token;
  }
});

after(() => server.close());

const as = (role: keyof typeof token) => ({ Authorization: `Bearer ${token[role]}` });
const prescription = JSON.stringify({ medication: "Dipirona 500mg", dosage: "1 comprimido de 6/6h" });

async function encounterBy(role: keyof typeof token): Promise<number> {
  const res = await api("/api/patients/1/encounters", {
    method: "POST",
    headers: as(role),
    body: JSON.stringify({ startedAt: "2026-09-05T10:00", chiefComplaint: `Registrado por ${role}` }),
  });
  assert.equal(res.status, 201);
  return ((await res.json()) as { id: number }).id;
}

test("admin registra atendimento, mas NÃO prescreve — nem no próprio atendimento -> 403", async () => {
  const id = await encounterBy("admin");
  const res = await api(`/api/encounters/${id}/medications`, { method: "POST", headers: as("admin"), body: prescription });
  assert.equal(res.status, 403);
});

test("recepção não vê prescrições -> 403; admin e profissional veem -> 200", async () => {
  assert.equal((await api("/api/encounters/1/medications", { headers: as("recepcao") })).status, 403);
  assert.equal((await api("/api/encounters/1/medications", { headers: as("admin") })).status, 200);
  assert.equal((await api("/api/encounters/1/medications", { headers: as("profissional") })).status, 200);
});

test("atendimento sem autor (seed, anterior à identidade): ninguém prescreve -> 403", async () => {
  const res = await api("/api/encounters/1/medications", { method: "POST", headers: as("profissional"), body: prescription });
  assert.equal(res.status, 403);
});

test("prescrever em atendimento inexistente -> 404 (não 403, não 500)", async () => {
  const res = await api("/api/encounters/999999/medications", { method: "POST", headers: as("profissional"), body: prescription });
  assert.equal(res.status, 404);
});

test("token VÁLIDO de usuário que não existe mais registrando atendimento -> 401, nunca 500 (V1)", async () => {
  // Assinado com o segredo real: simula um token emitido antes de um db:reset.
  const orphan = jwt.sign({ id: 2_147_483_000, name: "Fantasma", role: "profissional" }, getJwtSecret(), {
    algorithm: "HS256",
    expiresIn: "1m",
  });
  const res = await api("/api/patients/1/encounters", {
    method: "POST",
    headers: { Authorization: `Bearer ${orphan}` },
    body: JSON.stringify({ startedAt: "2026-09-05T10:00", chiefComplaint: "Crachá de ninguém" }),
  });
  assert.equal(res.status, 401);
});
