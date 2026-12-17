/**
 * O conteúdo de cada tela da retrospectiva (Server Components puros:
 * recebem as métricas já calculadas e salvas no banco).
 */
import Image from "next/image";
import Link from "next/link";
import { EMOJI_DA_REACAO, REACOES } from "@/lib/constantes";
import { DIAS_DA_SEMANA, FAIXAS, type Metricas } from "@/lib/metrics";
import type { WrappedComReacoes } from "@/lib/wrapped";
import { Reacoes } from "./Reacoes";

const numero = new Intl.NumberFormat("pt-BR");

function Rotulo({ children }: { children: React.ReactNode }) {
  return <p className="font-mono text-xs uppercase tracking-[0.2em] text-white/70">{children}</p>;
}

export function TelaNumeros({ m }: { m: Metricas }) {
  const itens = [
    { valor: m.numeros.repositorios, rotulo: "repositórios públicos" },
    { valor: m.numeros.seguidores, rotulo: "seguidores" },
    { valor: m.numeros.estrelas, rotulo: "estrelas recebidas" },
  ];
  return (
    <div className="entrar flex flex-1 flex-col justify-center gap-6">
      <Rotulo>Números de {m.ano}</Rotulo>
      {itens.map((item) => (
        <div key={item.rotulo}>
          <p className="font-display text-6xl font-bold">{numero.format(item.valor)}</p>
          <p className="text-lg text-white/85">{item.rotulo}</p>
        </div>
      ))}
      <p className="text-white/80">
        {m.numeros.reposCriadosNoAno > 0
          ? `${m.numeros.reposCriadosNoAno} ${m.numeros.reposCriadosNoAno === 1 ? "repositório nasceu" : "repositórios nasceram"} em ${m.ano}.`
          : `Nenhum repositório novo em ${m.ano} — ano de cuidar dos que já existiam.`}
      </p>
    </div>
  );
}

export function TelaLinguagens({ m }: { m: Metricas }) {
  return (
    <div className="entrar flex flex-1 flex-col justify-center gap-5">
      <Rotulo>Linguagens</Rotulo>
      {m.linguagens.length === 0 ? (
        <p className="font-display text-3xl font-bold">Nenhum repositório com linguagem detectada ainda.</p>
      ) : (
        <>
          <h2 className="font-display text-4xl font-bold leading-tight">
            Você fala <span className="text-emerald-200">{m.linguagens[0]!.nome}</span>
          </h2>
          <ol className="flex flex-col gap-3">
            {m.linguagens.map((l, i) => (
              <li key={l.nome} className="flex flex-col gap-1">
                <div className="flex justify-between text-lg">
                  <span>
                    <span className="mr-2 font-mono text-white/60">{i + 1}</span>
                    {l.nome}
                  </span>
                  <span className="text-white/80">
                    {l.repos} {l.repos === 1 ? "repo" : "repos"}
                  </span>
                </div>
                <div className="h-2 rounded-full bg-white/20">
                  <div className="h-full rounded-full bg-white" style={{ width: `${l.percentual}%` }} />
                </div>
              </li>
            ))}
          </ol>
          <p className="text-sm text-white/70">Pela linguagem principal de cada repositório próprio (sem forks).</p>
        </>
      )}
    </div>
  );
}

export function TelaDestaque({ m }: { m: Metricas }) {
  const d = m.destaque;
  return (
    <div className="entrar flex flex-1 flex-col justify-center gap-5">
      <Rotulo>Repositório destaque</Rotulo>
      {!d ? (
        <p className="font-display text-3xl font-bold">Ainda não há repositórios próprios por aqui.</p>
      ) : (
        <>
          <h2 className="break-words font-display text-4xl font-bold">{d.nome}</h2>
          <p className="font-display text-6xl font-bold">
            ★ {numero.format(d.estrelas)}
          </p>
          {d.descricao && <p className="text-lg text-white/85">{d.descricao}</p>}
          {d.linguagem && <p className="text-white/70">em {d.linguagem}</p>}
          <a
            href={d.url}
            target="_blank"
            rel="noreferrer"
            className="self-start rounded-full bg-white px-5 py-2 font-semibold text-zinc-900"
          >
            Ver no GitHub ↗
          </a>
        </>
      )}
    </div>
  );
}

const data = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "short", timeZone: "America/Sao_Paulo" });

export function TelaRitmo({ m }: { m: Metricas }) {
  const r = m.ritmo;
  return (
    <div className="entrar flex flex-1 flex-col justify-center gap-5">
      <Rotulo>Ritmo</Rotulo>
      {!r ? (
        <p className="font-display text-3xl font-bold">Nenhuma atividade pública nos últimos 30 dias.</p>
      ) : (
        <>
          <h2 className="font-display text-4xl font-bold leading-tight">
            Seu dia é <span className="text-emerald-200">{r.diaMaisAtivo}</span>, de{" "}
            <span className="text-emerald-200">{r.faixaMaisAtiva}</span>.
          </h2>
          <div className="flex h-28 items-end gap-2">
            {r.porDia.map((n, i) => (
              <div key={DIAS_DA_SEMANA[i]} className="flex flex-1 flex-col items-center gap-1">
                <div
                  className="w-full rounded-t bg-white/90"
                  style={{ height: `${Math.max(4, (n / Math.max(...r.porDia)) * 100)}%` }}
                  title={`${n} eventos`}
                />
                <span className="text-xs text-white/70">{DIAS_DA_SEMANA[i]!.slice(0, 3)}</span>
              </div>
            ))}
          </div>
          <ul className="grid grid-cols-2 gap-2 text-sm">
            {FAIXAS.map((f, i) => (
              <li key={f.nome} className="rounded-lg bg-black/20 px-3 py-2">
                {f.nome} <span className="text-white/60">({f.de}h–{f.ate}h)</span>: <b>{r.porFaixa[i]}</b>
              </li>
            ))}
          </ul>
          <p className="text-sm text-white/75">
            Base: {r.totalEventos} eventos públicos de {data.format(new Date(r.de))} a {data.format(new Date(r.ate))}. A API de
            eventos do GitHub só mostra os últimos 30 dias (até 300 eventos), então este é o seu ritmo recente, não o do ano
            inteiro.
          </p>
        </>
      )}
    </div>
  );
}

/** O card de resumo — também usado na página/modal de compartilhar. */
export function CartaoResumo({ m }: { m: Metricas }) {
  return (
    <div className="flex flex-col gap-4 rounded-2xl bg-black/25 p-5">
      <div className="flex items-center gap-3">
        <Image src={m.perfil.avatarUrl} alt="" width={56} height={56} className="rounded-full" />
        <div>
          <p className="font-display text-xl font-bold">{m.perfil.nome}</p>
          <p className="text-sm text-white/70">GitHub Wrapped {m.ano}</p>
        </div>
      </div>
      <dl className="grid grid-cols-3 gap-2 text-center">
        <div>
          <dt className="text-xs text-white/70">repos</dt>
          <dd className="font-display text-2xl font-bold">{numero.format(m.numeros.repositorios)}</dd>
        </div>
        <div>
          <dt className="text-xs text-white/70">estrelas</dt>
          <dd className="font-display text-2xl font-bold">{numero.format(m.numeros.estrelas)}</dd>
        </div>
        <div>
          <dt className="text-xs text-white/70">seguidores</dt>
          <dd className="font-display text-2xl font-bold">{numero.format(m.numeros.seguidores)}</dd>
        </div>
      </dl>
      <ul className="flex flex-col gap-1 text-sm">
        {m.linguagens[0] && (
          <li>
            Linguagem nº 1: <b>{m.linguagens[0].nome}</b>
          </li>
        )}
        {m.destaque && (
          <li>
            Destaque: <b>{m.destaque.nome}</b> (★ {numero.format(m.destaque.estrelas)})
          </li>
        )}
        {m.ritmo && (
          <li>
            Ritmo: <b>{m.ritmo.diaMaisAtivo}</b> de <b>{m.ritmo.faixaMaisAtiva}</b>
          </li>
        )}
      </ul>
    </div>
  );
}

export function TelaResumo({ wrapped }: { wrapped: WrappedComReacoes }) {
  return (
    <div className="entrar flex flex-1 flex-col justify-center gap-5">
      <Rotulo>Resumo</Rotulo>
      <CartaoResumo m={wrapped.data} />
      <p className="text-center text-sm text-white/80">
        {REACOES.map((r) => `${EMOJI_DA_REACAO[r]} ${wrapped.reacoes[r]}`).join("   ")}
      </p>
      <Reacoes usuario={wrapped.username} />
      <Link href="/ranking" className="text-center text-sm text-white/80 underline">
        Ver o ranking
      </Link>
    </div>
  );
}
