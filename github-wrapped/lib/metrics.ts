/**
 * Cálculo das métricas do Wrapped. Função pura: recebe os dados crus do
 * GitHub e devolve o JSON que vai para a coluna `data` (jsonb).
 * Roda UMA vez, ao gerar; as telas só leem o resultado salvo.
 */
import type { DadosGithub } from "./github";

export const DIAS_DA_SEMANA = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"] as const;

export const FAIXAS = [
  { nome: "madrugada", de: 0, ate: 6 },
  { nome: "manhã", de: 6, ate: 12 },
  { nome: "tarde", de: 12, ate: 18 },
  { nome: "noite", de: 18, ate: 24 },
] as const;

/** Horários contados no fuso de Brasília. */
const FUSO = "America/Sao_Paulo";

export type Metricas = {
  ano: number;
  geradoEm: string;
  perfil: {
    login: string;
    nome: string;
    avatarUrl: string;
    url: string;
    membroDesde: number;
  };
  numeros: {
    repositorios: number;
    seguidores: number;
    estrelas: number;
    reposCriadosNoAno: number;
  };
  /** Top 5 pela linguagem principal de cada repositório (forks fora). */
  linguagens: { nome: string; repos: number; percentual: number }[];
  destaque: {
    nome: string;
    descricao: string | null;
    url: string;
    estrelas: number;
    linguagem: string | null;
  } | null;
  /** null quando não houve nenhum evento público nos últimos 30 dias. */
  ritmo: {
    totalEventos: number;
    de: string;
    ate: string;
    diaMaisAtivo: string;
    faixaMaisAtiva: string;
    porDia: number[];
    porFaixa: number[];
  } | null;
};

function indiceDoMaior(valores: number[]): number {
  return valores.reduce((melhor, valor, i) => (valor > valores[melhor]! ? i : melhor), 0);
}

const relogio = new Intl.DateTimeFormat("en-US", {
  timeZone: FUSO,
  weekday: "short",
  hour: "numeric",
  hourCycle: "h23",
});
const DIA_EN = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function diaEHora(iso: string): { dia: number; hora: number } {
  const partes = relogio.formatToParts(new Date(iso));
  const dia = DIA_EN.indexOf(partes.find((p) => p.type === "weekday")!.value);
  const hora = Number(partes.find((p) => p.type === "hour")!.value);
  return { dia, hora };
}

export function calcularMetricas(dados: DadosGithub, ano: number, agora: Date): Metricas {
  const { perfil, repos, eventos } = dados;
  const proprios = repos.filter((r) => !r.fork);

  const contagem = new Map<string, number>();
  for (const repo of proprios) {
    if (repo.language) contagem.set(repo.language, (contagem.get(repo.language) ?? 0) + 1);
  }
  const comLinguagem = [...contagem.values()].reduce((soma, n) => soma + n, 0);
  const linguagens = [...contagem.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 5)
    .map(([nome, n]) => ({ nome, repos: n, percentual: Math.round((n / comLinguagem) * 100) }));

  const maisEstrelado = proprios.reduce<(typeof proprios)[number] | null>(
    (melhor, repo) => (!melhor || repo.stargazers_count > melhor.stargazers_count ? repo : melhor),
    null,
  );

  let ritmo: Metricas["ritmo"] = null;
  if (eventos.length > 0) {
    const porDia = Array<number>(7).fill(0);
    const porFaixa = Array<number>(FAIXAS.length).fill(0);
    for (const evento of eventos) {
      const { dia, hora } = diaEHora(evento.created_at);
      porDia[dia]!++;
      porFaixa[FAIXAS.findIndex((f) => hora >= f.de && hora < f.ate)]!++;
    }
    const datas = eventos.map((e) => e.created_at).sort();
    ritmo = {
      totalEventos: eventos.length,
      de: datas[0]!,
      ate: datas[datas.length - 1]!,
      diaMaisAtivo: DIAS_DA_SEMANA[indiceDoMaior(porDia)]!,
      faixaMaisAtiva: FAIXAS[indiceDoMaior(porFaixa)]!.nome,
      porDia,
      porFaixa,
    };
  }

  return {
    ano,
    geradoEm: agora.toISOString(),
    perfil: {
      login: perfil.login,
      nome: perfil.name || perfil.login,
      avatarUrl: perfil.avatar_url,
      url: perfil.html_url,
      membroDesde: new Date(perfil.created_at).getUTCFullYear(),
    },
    numeros: {
      repositorios: perfil.public_repos,
      seguidores: perfil.followers,
      estrelas: repos.reduce((soma, r) => soma + r.stargazers_count, 0),
      reposCriadosNoAno: repos.filter((r) => new Date(r.created_at).getUTCFullYear() === ano).length,
    },
    linguagens,
    destaque: maisEstrelado && {
      nome: maisEstrelado.name,
      descricao: maisEstrelado.description,
      url: maisEstrelado.html_url,
      estrelas: maisEstrelado.stargazers_count,
      linguagem: maisEstrelado.language,
    },
    ritmo,
  };
}
