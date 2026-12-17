/**
 * ============================================================
 * Montagem da aplicação — SEM subir servidor.
 * ------------------------------------------------------------
 * Separar `app` (a máquina) de `listen` (ligar a máquina) é o
 * que torna o servidor TESTÁVEL: os testes importam o app e o
 * sobem numa porta efêmera, sem tocar a porta 3000.
 * ============================================================
 */
// Primeira linha de propósito: carrega o .env (DATABASE_URL para o
// Prisma; JWT_SECRET na trilha AUTH) antes de qualquer módulo ler
// process.env. Fica aqui — e não no server.ts — porque os testes
// importam o app direto.
import "dotenv/config";
import express from "express";
import { montarApi } from "./presentation/composicao";
import { tratarErroGlobal } from "./presentation/middlewares/tratarErroGlobal";

export const app = express();

/* Middlewares globais — rodam antes das rotas, na ordem em que aparecem */
app.use(express.json());
app.use(express.static("public"));
// As fotos enviadas ficam públicas em /uploads/<nome-gerado>.
app.use("/uploads", express.static("uploads"));

/* Saúde do serviço */
app.get("/api/health", (_request, response) => {
  response.json({ status: "ok" });
});

/* Recursos — a composição (adaptadores + casos de uso) mora em presentation/composicao.ts */
app.use("/api", montarApi());

/* O tratador de erros entra POR ÚLTIMO — depois de todas as rotas.
   Registrado antes, ele nunca vê os erros que nascem depois dele. */
app.use(tratarErroGlobal);
