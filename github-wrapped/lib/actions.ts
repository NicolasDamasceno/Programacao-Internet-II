"use server";
/**
 * Server Actions: as únicas portas de escrita do app.
 * Toda entrada é validada aqui — o formulário do navegador não é confiável.
 */
import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { buscarDadosGithub, tagGithub } from "./github";
import { calcularMetricas } from "./metrics";
import { ehReacao, normalizarUsuario, type Reacao } from "./constantes";
import { TAG_RANKING, registrarReacao, salvarWrapped, tagWrapped } from "./wrapped";

export type EstadoGerar = { erro?: string; usuario?: string };
export type EstadoReagir = { erro?: string; ultima?: Reacao };

/** Busca no GitHub, calcula, grava e invalida o cache. Devolve uma mensagem de erro ou null. */
async function gerarESalvar(usuario: string): Promise<string | null> {
  let dados;
  try {
    dados = await buscarDadosGithub(usuario);
  } catch (erro) {
    // Erros que atravessam um 'use cache' perdem a classe; a mensagem
    // genérica cobre limite estourado e falha da API.
    console.error(erro);
    return "Não foi possível falar com o GitHub agora (limite de requisições ou falha da API). Tente de novo em alguns minutos.";
  }
  if (!dados) return `O usuário "${usuario}" não existe no GitHub.`;

  const agora = new Date();
  await salvarWrapped(usuario, calcularMetricas(dados, agora.getFullYear(), agora));

  // Leitura das próprias escritas: a próxima renderização já busca o novo.
  updateTag(tagWrapped(usuario));
  updateTag(TAG_RANKING);
  return null;
}

/** Formulário da Home (useActionState): gera o Wrapped e redireciona para a capa. */
export async function gerarWrapped(_anterior: EstadoGerar, formData: FormData): Promise<EstadoGerar> {
  const digitado = formData.get("usuario");
  const usuario = normalizarUsuario(digitado);
  if (!usuario) {
    return {
      erro: "Digite um usuário do GitHub válido (letras, números e hífens, até 39 caracteres).",
      usuario: typeof digitado === "string" ? digitado : "",
    };
  }

  const erro = await gerarESalvar(usuario);
  if (erro) return { erro, usuario };
  redirect(`/${usuario}`); // fora de try/catch: redirect funciona lançando
}

/** Botão "Atualizar": descarta o cache do GitHub e regrava o Wrapped. */
export async function atualizarWrapped(usuarioDaRota: string): Promise<void> {
  const usuario = normalizarUsuario(usuarioDaRota);
  if (!usuario) throw new Error("Usuário inválido.");

  // Expira o cache do GitHub deste usuário: a busca logo abaixo, na mesma
  // action, já vai à API de novo (conferido no log: 3 requisições gastas).
  updateTag(tagGithub(usuario));
  const erro = await gerarESalvar(usuario);
  if (erro) throw new Error(erro); // cai no error.tsx com "Tentar de novo"
}

/** Reações (useActionState no Client Component). */
export async function reagir(usuarioDaRota: string, _anterior: EstadoReagir, formData: FormData): Promise<EstadoReagir> {
  const usuario = normalizarUsuario(usuarioDaRota);
  const kind = formData.get("kind");
  if (!usuario || !ehReacao(kind)) {
    return { erro: "Reação inválida." };
  }

  if (!(await registrarReacao(usuario, kind))) {
    return { erro: "Este Wrapped não existe mais." };
  }
  updateTag(tagWrapped(usuario)); // a contagem no resumo
  updateTag(TAG_RANKING); // "mais reagidos"
  return { ultima: kind };
}
