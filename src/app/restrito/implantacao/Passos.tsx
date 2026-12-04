"use client";

import { useActionState, useEffect, useState, useSyncExternalStore, useTransition } from "react";
import { ArrowUpRight, Check, Copy, Lock, Minus } from "lucide-react";
import { adminPassoAction, conferirPassoAction, pularPassoAction, salvarAdsAction, type ResultadoAds, type ResultadoPasso } from "./acoes";
import { Botao } from "@/components/ui/botao";
import type { Papel } from "@/lib/chamados";
import {
  montarPassos,
  passoAberto,
  passoAtual,
  type Contexto,
  type IdPasso,
  type Passo,
  type Progresso,
} from "@/lib/implantacao";
import { cn } from "@/lib/utils";

type Fixo = Pick<Contexto, "seabraEmail" | "seabraGithub" | "repositorioModelo">;

interface Props {
  fixo: Fixo;
  progressoInicial: Record<IdPasso, Progresso>;
  papel: Papel;
  /** Passos mostrados nesta tela, em ordem. */
  ids: readonly IdPasso[];
  /** Endereço provisório, sem banco: o progresso fica guardado neste navegador. */
  noNavegador: boolean;
  /** Conversão do Google Ads já gravada (só o admin vê). */
  ads?: { id: string; conversao: string };
}

const CHAVE_LOCAL = "investcartas-primeiros-passos";

// O que este navegador guardou, lido sem efeito (e igual no servidor: vazio).
function assinarLocal(aviso: () => void) {
  window.addEventListener("storage", aviso);
  window.addEventListener(CHAVE_LOCAL, aviso);
  return () => {
    window.removeEventListener("storage", aviso);
    window.removeEventListener(CHAVE_LOCAL, aviso);
  };
}

function lerLocal(bruto: string): Partial<Record<IdPasso, Progresso>> {
  try {
    return JSON.parse(bruto) as Partial<Record<IdPasso, Progresso>>;
  } catch {
    return {};
  }
}

export function Passos({ fixo, progressoInicial, papel, ids, noNavegador, ads }: Props) {
  const bruto = useSyncExternalStore(
    assinarLocal,
    () => localStorage.getItem(CHAVE_LOCAL) ?? "{}",
    () => "{}",
  );
  const [escolhido, setEscolhido] = useState<IdPasso | null>(null);

  let progresso = progressoInicial;
  if (noNavegador) {
    const salvo = lerLocal(bruto);
    progresso = { ...progressoInicial };
    for (const id of ids) if (salvo[id]) progresso[id] = { ...progressoInicial[id], ...salvo[id] };
  }

  function registrar(id: IdPasso, resultado: ResultadoPasso) {
    if (noNavegador) {
      const salvo = lerLocal(localStorage.getItem(CHAVE_LOCAL) ?? "{}");
      salvo[id] = { ...progressoInicial[id], estado: "feito", valor: resultado.valor ?? "", detalhe: resultado.detalhe ?? "" };
      localStorage.setItem(CHAVE_LOCAL, JSON.stringify(salvo));
      window.dispatchEvent(new Event(CHAVE_LOCAL));
    }
    setEscolhido(null);
  }

  const todos = montarPassos({
    ...fixo,
    empresa: progresso.email.valor,
    dominio: progresso.dominio.valor,
    github: progresso.github.valor,
    banco: progresso.banco.valor,
    site: progresso.publicar.valor,
  });
  const passos = ids.map((id) => todos.find((passo) => passo.id === id)!);
  const atual = passoAtual(progresso, ids);
  const id = escolhido ?? atual;
  const passo = id ? passos.find((item) => item.id === id)! : null;
  const resolvidos = passos.filter((item) => progresso[item.id].estado !== "pendente").length;

  return (
    <div className="mt-8">
      <div className="flex items-center gap-4">
        <div className="h-1 flex-1 overflow-hidden rounded-full bg-fundo-3">
          <div className="h-full bg-ouro transition-all duration-500" style={{ width: `${(resolvidos / passos.length) * 100}%` }} />
        </div>
        <span className="text-xs uppercase tracking-[0.16em] text-texto-suave">
          {resolvidos} de {passos.length}
        </span>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[19rem_1fr]">
        <ol className="flex gap-2 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible lg:pb-0">
          {passos.map((item, indice) => {
            const estado = progresso[item.id].estado;
            const aberto = passoAberto(item.id, progresso, ids);
            return (
              <li key={item.id} className="shrink-0">
                <button
                  type="button"
                  disabled={!aberto}
                  onClick={() => setEscolhido(item.id)}
                  aria-current={item.id === id ? "step" : undefined}
                  className={cn(
                    "flex w-full cursor-pointer items-center gap-3 rounded-[var(--radius-suave)] border px-3 py-2.5 text-left text-sm transition-colors disabled:cursor-not-allowed disabled:opacity-45",
                    item.id === id ? "border-ouro/60 bg-ouro-vela" : "border-transparent hover:border-borda",
                  )}
                >
                  <span
                    className={cn(
                      "grid size-7 shrink-0 place-items-center rounded-full border text-xs",
                      estado === "feito" && "border-sucesso/50 bg-sucesso-vela text-sucesso",
                      estado === "dispensado" && "border-borda text-texto-suave",
                      estado === "pendente" && (item.id === atual ? "border-ouro text-ouro-claro" : "border-borda text-texto-suave"),
                    )}
                  >
                    {estado === "feito" ? (
                      <Check className="size-3.5" />
                    ) : estado === "dispensado" ? (
                      <Minus className="size-3.5" />
                    ) : aberto ? (
                      indice + 1
                    ) : (
                      <Lock className="size-3" />
                    )}
                  </span>
                  <span className="hidden whitespace-nowrap lg:inline">{item.titulo}</span>
                </button>
              </li>
            );
          })}
        </ol>

        {passo ? (
          <PainelPasso
            key={passo.id}
            passo={passo}
            numero={passos.indexOf(passo) + 1}
            progresso={progresso[passo.id]}
            aberto={passoAberto(passo.id, progresso, ids)}
            papel={papel}
            noNavegador={noNavegador}
            informado={{
              email: progresso.email.valor,
              dominio: progresso.dominio.valor,
              github: progresso.github.valor,
              banco: progresso.banco.valor,
            }}
            aoConferir={(resultado) => registrar(passo.id, resultado)}
          />
        ) : (
          <Concluido noNavegador={noNavegador} site={progresso.publicar.valor} />
        )}
      </div>

      {papel === "admin" && !noNavegador && ads && <AjustesAds ads={ads} />}
    </div>
  );
}

function Concluido({ noNavegador, site }: { noNavegador: boolean; site: string }) {
  return (
    <section className="cartao p-6 md:p-8">
      <span className="grid size-12 place-items-center rounded-full border border-sucesso/50 bg-sucesso-vela text-sucesso">
        <Check className="size-5" />
      </span>
      <h2 className="mt-6 text-3xl">{noNavegador ? "Seu site está no ar" : "Tudo pronto"}</h2>
      {noNavegador && site && (
        <>
          <p lang="pt-BR" className="texto-corrido mt-4 text-sm text-texto">
            Os próximos passos continuam no painel do seu site. Entre com o mesmo e-mail e a mesma senha desta área.
          </p>
          <a
            href={`${site}/restrito/implantacao`}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-6 inline-flex h-11 items-center gap-2 rounded-[var(--radius-suave)] bg-ouro px-7 text-xs uppercase tracking-[0.14em] text-fundo transition-colors hover:bg-texto"
          >
            Abrir o painel do meu site
            <ArrowUpRight className="size-4" />
          </a>
        </>
      )}
    </section>
  );
}

function PainelPasso({
  passo,
  numero,
  progresso,
  aberto,
  papel,
  noNavegador,
  informado,
  aoConferir,
}: {
  passo: Passo;
  numero: number;
  progresso: Progresso;
  aberto: boolean;
  papel: Papel;
  noNavegador: boolean;
  informado: { email: string; dominio: string; github: string; banco: string };
  aoConferir: (resultado: ResultadoPasso) => void;
}) {
  const [resultado, enviar, enviando] = useActionState<ResultadoPasso, FormData>(conferirPassoAction, {});

  // Conferiu: volta a acompanhar o passo atual, que agora é o seguinte.
  useEffect(() => {
    if (resultado.conferido) aoConferir(resultado);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resultado.conferido]);

  const podeConferir = aberto && progresso.estado !== "dispensado";
  const rotuloBotao = enviando
    ? "Conferindo…"
    : passo.semConferencia
      ? "Já fiz, avançar"
      : progresso.estado === "feito"
        ? "Conferir de novo"
        : "Conferir e avançar";

  return (
    <section className="cartao p-6 md:p-8">
      <span className="eyebrow text-ouro">Passo {numero}</span>
      <h2 className="mt-3 text-3xl">{passo.titulo}</h2>
      <p className="mt-2 text-xs uppercase tracking-[0.14em] text-texto-suave">{passo.resumo}</p>

      {progresso.estado === "feito" && (
        <p className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-[var(--radius-suave)] border border-sucesso/40 bg-sucesso-vela px-4 py-3 text-sm text-sucesso">
          <Check className="size-4 shrink-0" />
          <span className="font-medium">Conferido</span>
          {progresso.valor && <span className="break-all">{progresso.valor}</span>}
          {progresso.detalhe && <span className="text-sucesso/80">{progresso.detalhe}</span>}
        </p>
      )}
      {progresso.estado === "dispensado" && (
        <p className="mt-6 rounded-[var(--radius-suave)] border border-borda px-4 py-3 text-sm text-texto-suave">Dispensado</p>
      )}

      <ol className="mt-8 flex flex-col gap-6">
        {passo.instrucoes.map((instrucao, indice) => (
          <li key={indice} className="flex gap-4">
            <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-fundo-3 text-[0.6875rem] text-ouro-claro">
              {indice + 1}
            </span>
            <div className="min-w-0 flex-1">
              <p lang="pt-BR" className="texto-corrido text-sm text-texto">
                {instrucao.texto}
              </p>
              {(instrucao.link || instrucao.copiar?.some(Boolean)) && (
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  {instrucao.link && (
                    <a
                      href={instrucao.link.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-9 items-center gap-2 rounded-[var(--radius-suave)] border border-ouro/50 px-4 text-[0.6875rem] uppercase tracking-[0.14em] text-ouro-claro transition-colors hover:bg-ouro hover:text-fundo"
                    >
                      {instrucao.link.rotulo}
                      <ArrowUpRight className="size-3.5" />
                    </a>
                  )}
                  {instrucao.copiar?.filter(Boolean).map((texto) => <Copiar key={texto} texto={texto} />)}
                </div>
              )}
            </div>
          </li>
        ))}
      </ol>

      {podeConferir && (
        <form action={enviar} className="mt-8 border-t border-borda pt-6">
          <input type="hidden" name="passo" value={passo.id} />
          <input type="hidden" name="email" value={informado.email} />
          <input type="hidden" name="dominio" value={informado.dominio} />
          <input type="hidden" name="github" value={informado.github} />
          <input type="hidden" name="banco" value={informado.banco} />
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            {passo.campo && (
              <label className="flex-1 text-xs uppercase tracking-[0.14em] text-texto-suave">
                {passo.campo.rotulo}
                <input
                  name="valor"
                  type={passo.campo.secreto ? "password" : "text"}
                  required
                  autoComplete="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  placeholder={passo.campo.exemplo}
                  defaultValue={passo.campo.secreto ? "" : progresso.valor}
                  className="campo mt-2 normal-case tracking-normal text-texto"
                />
              </label>
            )}
            <Botao type="submit" disabled={enviando}>
              {rotuloBotao}
            </Botao>
          </div>
          {resultado.erro && (
            <p role="alert" lang="pt-BR" className="texto-corrido mt-4 rounded-[var(--radius-suave)] border border-erro/40 px-4 py-3 text-sm text-erro">
              {resultado.erro}
            </p>
          )}
        </form>
      )}

      {passo.opcional && !noNavegador && aberto && progresso.estado === "pendente" && (
        <form action={pularPassoAction} className="mt-4">
          <input type="hidden" name="passo" value={passo.id} />
          <Botao type="submit" variante="secundario" tamanho="pequeno">
            Pular
          </Botao>
        </form>
      )}

      {papel === "admin" && !noNavegador && <AcoesAdmin passo={passo} progresso={progresso} />}
    </section>
  );
}

function Copiar({ texto }: { texto: string }) {
  const [copiado, setCopiado] = useState(false);

  return (
    <button
      type="button"
      onClick={async () => {
        await navigator.clipboard.writeText(texto);
        setCopiado(true);
        setTimeout(() => setCopiado(false), 2000);
      }}
      className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-[var(--radius-suave)] border border-borda bg-fundo px-3 font-mono text-xs text-texto transition-colors hover:border-ouro/60"
    >
      {texto}
      {copiado ? <Check className="size-3.5 text-sucesso" /> : <Copy className="size-3.5 text-texto-suave" />}
    </button>
  );
}

function AcoesAdmin({ passo, progresso }: { passo: Passo; progresso: Progresso }) {
  const [pendente, iniciar] = useTransition();

  function agir(acao: string) {
    const dados = new FormData();
    dados.set("passo", passo.id);
    dados.set("acao", acao);
    iniciar(() => adminPassoAction(dados));
  }

  return (
    <div className="mt-8 border-t border-borda pt-6">
      <span className="eyebrow text-texto-suave">Admin</span>
      <div className="mt-3 flex flex-wrap gap-2">
        {progresso.estado === "pendente" ? (
          <Botao type="button" variante="secundario" tamanho="pequeno" disabled={pendente} onClick={() => agir("dispensar")}>
            Dispensar
          </Botao>
        ) : (
          <Botao type="button" variante="secundario" tamanho="pequeno" disabled={pendente} onClick={() => agir("reabrir")}>
            Reabrir
          </Botao>
        )}
      </div>
    </div>
  );
}

function AjustesAds({ ads }: { ads: { id: string; conversao: string } }) {
  const [resultado, enviar, enviando] = useActionState<ResultadoAds, FormData>(salvarAdsAction, {});

  return (
    <form action={enviar} className="cartao mt-8 p-6 md:p-8">
      <span className="eyebrow text-texto-suave">Admin · Google Ads</span>
      <div className="mt-4 grid gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
        <label className="text-xs uppercase tracking-[0.14em] text-texto-suave">
          ID da conta
          <input name="ads_id" defaultValue={ads.id} placeholder="AW-123456789" className="campo mt-2 normal-case tracking-normal text-texto" />
        </label>
        <label className="text-xs uppercase tracking-[0.14em] text-texto-suave">
          Conversão
          <input
            name="ads_conversao"
            defaultValue={ads.conversao}
            placeholder="AW-123456789/AbCdEf"
            className="campo mt-2 normal-case tracking-normal text-texto"
          />
        </label>
        <Botao type="submit" disabled={enviando}>
          {enviando ? "Gravando…" : "Gravar"}
        </Botao>
      </div>
      {resultado.erro && <p className="mt-3 text-sm text-erro">{resultado.erro}</p>}
      {resultado.aviso && <p className="mt-3 text-sm text-sucesso">{resultado.aviso}</p>}
    </form>
  );
}
