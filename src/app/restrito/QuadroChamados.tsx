"use client";

import { Plus } from "lucide-react";
import { useState } from "react";
import { DetalheChamado } from "./DetalheChamado";
import { NavRestrito } from "./NavRestrito";
import { NovoChamado } from "./NovoChamado";
import { sairAction } from "./acoes";
import { Botao } from "@/components/ui/botao";
import {
  CLASSE_ESTADO,
  CLASSE_PRIORIDADE,
  ESTADOS,
  ESTADOS_ABERTOS,
  formatarData,
  ROTULO_ESTADO,
  ROTULO_PRIORIDADE,
  ROTULO_TIPO,
  type Chamado,
  type Comentario,
  type Estado,
  type Papel,
} from "@/lib/chamados";
import { cn } from "@/lib/utils";

/**
 * Lista de chamados com filtro por estado.
 *
 * Lista e não kanban de colunas: em celular — que é onde a Invest Cartas vai estar
 * quando reparar em alguma coisa — um quadro de cinco colunas obriga a rolar na
 * horizontal para ver o que quer que seja. Uma lista filtrável dá a mesma
 * informação e funciona nos dois sítios.
 */
export function QuadroChamados({
  chamados,
  comentarios,
  nome,
  papel,
}: {
  chamados: Chamado[];
  comentarios: Record<string, Comentario[]>;
  nome: string;
  papel: Papel;
}) {
  const [filtro, setFiltro] = useState<Estado | "todos">("todos");
  const [aberto, setAberto] = useState<Chamado | null>(null);
  const [novoAberto, setNovoAberto] = useState(false);

  const visiveis = filtro === "todos" ? chamados : chamados.filter((c) => c.status === filtro);
  const porResolver = chamados.filter((c) => ESTADOS_ABERTOS.includes(c.status)).length;

  function contar(estado: Estado) {
    return chamados.filter((c) => c.status === estado).length;
  }

  return (
    <div className="container-site py-12 md:py-16">
      <NavRestrito ativo="/restrito" />

      <header className="mt-4 flex flex-wrap items-start justify-between gap-6">
        <div>
          <p className="eyebrow text-texto-suave">Olá, {nome}</p>
          <h1 className="mt-3.5 text-4xl md:text-5xl">Chamados</h1>
          <p className="mt-4 max-w-xl text-sm leading-relaxed text-texto-suave">
            {chamados.length === 0
              ? "Nenhum pedido aberto."
              : `${porResolver} ${porResolver === 1 ? "pedido à espera" : "pedidos à espera"} de ${
                  chamados.length
                } no total.`}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Botao onClick={() => setNovoAberto(true)}>
            <Plus className="size-4" /> Novo pedido
          </Botao>
          <form action={sairAction}>
            <Botao type="submit" variante="fantasma" tamanho="pequeno">
              Sair
            </Botao>
          </form>
        </div>
      </header>

      <nav aria-label="Filtrar por estado" className="mt-10 flex flex-wrap gap-2 border-b border-borda pb-4">
        <BotaoFiltro ativo={filtro === "todos"} onClick={() => setFiltro("todos")}>
          Todos ({chamados.length})
        </BotaoFiltro>
        {ESTADOS.map((estado) => {
          const total = contar(estado);
          if (total === 0) return null;
          return (
            <BotaoFiltro key={estado} ativo={filtro === estado} onClick={() => setFiltro(estado)}>
              {ROTULO_ESTADO[estado]} ({total})
            </BotaoFiltro>
          );
        })}
      </nav>

      {visiveis.length === 0 ? (
        <p className="mt-14 text-sm text-texto-suave">Nada neste estado.</p>
      ) : (
        <ul className="mt-8 flex flex-col gap-3">
          {visiveis.map((chamado) => (
            <li key={chamado.id}>
              <button
                type="button"
                onClick={() => setAberto(chamado)}
                className="w-full cursor-pointer border border-borda bg-fundo p-5 text-left transition-colors duration-200 hover:border-texto md:p-6"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={cn("eyebrow px-2.5 py-1.5", CLASSE_ESTADO[chamado.status])}>
                      {ROTULO_ESTADO[chamado.status]}
                    </span>
                    <span className="eyebrow border border-borda px-2.5 py-1.5 text-texto-suave">
                      {ROTULO_TIPO[chamado.tipo]}
                    </span>
                    {chamado.prioridade === "alta" && (
                      <span className={cn("eyebrow px-2.5 py-1.5", CLASSE_PRIORIDADE.alta)}>
                        Prioridade {ROTULO_PRIORIDADE[chamado.prioridade]}
                      </span>
                    )}
                  </div>
                  <span className="text-xs text-texto-suave">{formatarData(chamado.criado_em)}</span>
                </div>

                <h2 className="mt-4 text-lg">{chamado.titulo}</h2>
                <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-texto-suave">
                  {chamado.descricao}
                </p>

                <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-texto-suave">
                  <span>por {chamado.criado_por}</span>
                  {chamado.pagina && <span>· {chamado.pagina}</span>}
                  {chamado.imagens.length > 0 && (
                    <span>
                      · {chamado.imagens.length}{" "}
                      {chamado.imagens.length === 1 ? "imagem" : "imagens"}
                    </span>
                  )}
                  {(comentarios[chamado.id]?.filter((c) => c.kind === "comentario").length ?? 0) >
                    0 && (
                    <span>
                      ·{" "}
                      {comentarios[chamado.id].filter((c) => c.kind === "comentario").length}{" "}
                      comentários
                    </span>
                  )}
                </div>
              </button>
            </li>
          ))}
        </ul>
      )}

      <NovoChamado aberto={novoAberto} aoFechar={() => setNovoAberto(false)} />

      {aberto && (
        <DetalheChamado
          chamado={aberto}
          comentarios={comentarios[aberto.id] ?? []}
          papel={papel}
          aoFechar={() => setAberto(null)}
        />
      )}
    </div>
  );
}

function BotaoFiltro({
  ativo,
  onClick,
  children,
}: {
  ativo: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={ativo}
      className={cn(
        "cursor-pointer border px-3 py-2 text-xs transition-colors duration-200",
        ativo ? "border-texto bg-texto text-fundo" : "border-borda hover:border-texto",
      )}
    >
      {children}
    </button>
  );
}
