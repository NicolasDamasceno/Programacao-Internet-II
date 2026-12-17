/**
 * ============================================================
 * Raiz de composição — o ÚNICO lugar que conhece todo mundo.
 * ------------------------------------------------------------
 * Instancia os adaptadores de saída (infra/), injeta-os pelos
 * construtores dos casos de uso (application/) e entrega os casos
 * de uso aos adaptadores de entrada (controllers, middlewares).
 *
 * Trocar de tecnologia (outro banco, outro hash, outro token) é
 * trocar UMA linha aqui — nenhum caso de uso percebe. Sem framework
 * de DI: composição manual, de propósito.
 *
 * A régua permite que este arquivo — e só ele, em presentation/ —
 * importe de infra/.
 * ============================================================
 */
import { Router } from "express";
import { ListarEncontrosDoPaciente } from "../application/encontros/ListarEncontrosDoPaciente";
import { RegistrarEncontro } from "../application/encontros/RegistrarEncontro";
import { AutenticarUsuario } from "../application/identidade/AutenticarUsuario";
import { IdentificarUsuario } from "../application/identidade/IdentificarUsuario";
import { RegistrarUsuario } from "../application/identidade/RegistrarUsuario";
import { AtualizarFotoDoPaciente } from "../application/pacientes/AtualizarFotoDoPaciente";
import { ListarPacientes } from "../application/pacientes/ListarPacientes";
import { ObterPaciente } from "../application/pacientes/ObterPaciente";
import { RegistrarPaciente } from "../application/pacientes/RegistrarPaciente";
import { ListarPrescricoesDoEncontro } from "../application/prescricoes/ListarPrescricoesDoEncontro";
import { PrescreverMedicamento } from "../application/prescricoes/PrescreverMedicamento";
import { RepositorioDeEncontrosPrisma } from "../infra/repositorios/RepositorioDeEncontrosPrisma";
import { RepositorioDePacientesPrisma } from "../infra/repositorios/RepositorioDePacientesPrisma";
import { RepositorioDePrescricoesPrisma } from "../infra/repositorios/RepositorioDePrescricoesPrisma";
import { RepositorioDeUsuariosPrisma } from "../infra/repositorios/RepositorioDeUsuariosPrisma";
import { CifradorArgon2 } from "../infra/seguranca/CifradorArgon2";
import { ServicoDeTokensJwt } from "../infra/seguranca/ServicoDeTokensJwt";
import { AuthController } from "./controllers/AuthController";
import { EncontrosController } from "./controllers/EncontrosController";
import { PacientesController } from "./controllers/PacientesController";
import { PrescricoesController } from "./controllers/PrescricoesController";
import { exigirAutenticacao } from "./middlewares/autenticacao";
import { rotasDeAuth } from "./rotas/auth.rotas";
import { rotasDeEncontros } from "./rotas/encontros.rotas";
import { rotasDePacientes } from "./rotas/pacientes.rotas";
import { rotasDePrescricoes } from "./rotas/prescricoes.rotas";

/** Monta a API inteira; app.ts a pendura em /api. */
export function montarApi(): Router {
  // Adaptadores de SAÍDA — implementam as portas.
  const pacientes = new RepositorioDePacientesPrisma();
  const encontros = new RepositorioDeEncontrosPrisma();
  const prescricoes = new RepositorioDePrescricoesPrisma();
  const usuarios = new RepositorioDeUsuariosPrisma();
  const cifrador = new CifradorArgon2();
  const tokens = new ServicoDeTokensJwt();

  // Adaptadores de ENTRADA — recebem os casos de uso prontos.
  const pacientesController = new PacientesController(
    new ListarPacientes(pacientes),
    new ObterPaciente(pacientes),
    new RegistrarPaciente(pacientes),
    new AtualizarFotoDoPaciente(pacientes),
  );
  const encontrosController = new EncontrosController(
    new ListarEncontrosDoPaciente(pacientes, encontros),
    new RegistrarEncontro(pacientes, encontros),
  );
  const prescricoesController = new PrescricoesController(
    new ListarPrescricoesDoEncontro(encontros, prescricoes),
    new PrescreverMedicamento(encontros, prescricoes),
  );
  const authController = new AuthController(
    new RegistrarUsuario(usuarios, cifrador),
    new AutenticarUsuario(usuarios, cifrador, tokens),
  );
  const autenticado = exigirAutenticacao(new IdentificarUsuario(tokens));

  const api = Router();
  api.use("/auth", rotasDeAuth(authController, autenticado));
  api.use("/patients", rotasDePacientes(pacientesController));
  api.use("/patients/:id/encounters", rotasDeEncontros(encontrosController));
  api.use("/encounters/:encounterId/medications", rotasDePrescricoes(prescricoesController));
  return api;
}
