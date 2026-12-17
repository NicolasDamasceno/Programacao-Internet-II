/**
 * Chamadas à API REST do GitHub — só no servidor.
 *
 * O token (GITHUB_TOKEN) vai no cabeçalho Authorization e nunca chega ao
 * navegador: `server-only` faz o build falhar se um Client Component
 * importar este arquivo.
 *
 * Cache: as funções exportadas usam 'use cache' com a tag
 * `github-<usuario>`. Gerar o mesmo Wrapped duas vezes na mesma hora não
 * gasta o limite da API; o botão "Atualizar" chama updateTag nessa tag
 * para forçar a busca de novo.
 */
import "server-only";
import { cacheLife, cacheTag } from "next/cache";

const API = "https://api.github.com";
const POR_PAGINA = 100;
/** A API de eventos devolve no máximo 300 eventos (3 páginas de 100). */
const MAX_PAGINAS_EVENTOS = 3;
const MAX_PAGINAS_REPOS = 3;

export type PerfilGithub = {
  login: string;
  name: string | null;
  avatar_url: string;
  html_url: string;
  public_repos: number;
  followers: number;
  created_at: string;
};

export type RepoGithub = {
  name: string;
  html_url: string;
  description: string | null;
  language: string | null;
  stargazers_count: number;
  fork: boolean;
  created_at: string;
};

export type EventoGithub = {
  type: string;
  created_at: string;
};

export type DadosGithub = {
  perfil: PerfilGithub;
  repos: RepoGithub[];
  eventos: EventoGithub[];
};

/** Tag de cache das chamadas de um usuário (usada também pelo updateTag). */
export const tagGithub = (usuario: string) => `github-${usuario}`;

function cabecalhos(): HeadersInit {
  const token = process.env.GITHUB_TOKEN;
  return {
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
    "User-Agent": "github-wrapped-ifpi",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

/**
 * GET na API. Devolve `null` para 404 (usuário inexistente) e LANÇA para
 * limite estourado (403/429) ou qualquer outra falha — esses erros não
 * podem ser guardados no cache, e precisam chegar ao error.tsx.
 */
async function chamar<T>(caminho: string): Promise<T | null> {
  const resposta = await fetch(`${API}${caminho}`, { headers: cabecalhos() });

  if (resposta.status === 404) return null;
  if (resposta.status === 429 || (resposta.status === 403 && resposta.headers.get("x-ratelimit-remaining") === "0")) {
    throw new Error("Limite de requisições da API do GitHub atingido. Tente de novo em alguns minutos.");
  }
  if (!resposta.ok) {
    throw new Error(`A API do GitHub respondeu ${resposta.status} em ${caminho}.`);
  }
  return (await resposta.json()) as T;
}

/** Junta páginas de 100 até a última incompleta ou o limite de páginas. */
async function paginado<T>(caminho: string, maxPaginas: number): Promise<T[]> {
  const itens: T[] = [];
  for (let pagina = 1; pagina <= maxPaginas; pagina++) {
    const lote = await chamar<T[]>(`${caminho}${caminho.includes("?") ? "&" : "?"}per_page=${POR_PAGINA}&page=${pagina}`);
    if (!lote) break;
    itens.push(...lote);
    if (lote.length < POR_PAGINA) break;
  }
  return itens;
}

/** Perfil público. `null` se o usuário não existe. Usado pela capa. */
export async function buscarPerfil(usuario: string): Promise<PerfilGithub | null> {
  "use cache";
  cacheLife("hours");
  cacheTag(tagGithub(usuario));

  return chamar<PerfilGithub>(`/users/${encodeURIComponent(usuario)}`);
}

/** Perfil + repositórios + eventos recentes: a matéria-prima do Wrapped. */
export async function buscarDadosGithub(usuario: string): Promise<DadosGithub | null> {
  "use cache";
  cacheLife("hours");
  cacheTag(tagGithub(usuario));

  const login = encodeURIComponent(usuario);
  const perfil = await chamar<PerfilGithub>(`/users/${login}`);
  if (!perfil) return null;

  const [repos, eventos] = await Promise.all([
    paginado<RepoGithub>(`/users/${login}/repos?type=owner&sort=updated`, MAX_PAGINAS_REPOS),
    paginado<EventoGithub>(`/users/${login}/events/public`, MAX_PAGINAS_EVENTOS),
  ]);
  // Só os campos usados: cada repo da API tem ~80 campos, e tudo o que
  // sai daqui é serializado na entrada de cache.
  return {
    perfil: {
      login: perfil.login,
      name: perfil.name,
      avatar_url: perfil.avatar_url,
      html_url: perfil.html_url,
      public_repos: perfil.public_repos,
      followers: perfil.followers,
      created_at: perfil.created_at,
    },
    repos: repos.map(({ name, html_url, description, language, stargazers_count, fork, created_at }) => ({
      name,
      html_url,
      description,
      language,
      stargazers_count,
      fork,
      created_at,
    })),
    eventos: eventos.map(({ type, created_at }) => ({ type, created_at })),
  };
}
