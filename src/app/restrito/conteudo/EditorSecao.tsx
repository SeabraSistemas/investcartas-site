"use client";

import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { useActionState, useState, useTransition } from "react";
import { Botao } from "@/components/ui/botao";
import {
  CAMPOS_IMAGEM,
  CAMPOS_OCULTOS,
  emBranco,
  LISTAS_FIXAS,
  ROTULO_CAMPO,
  type Valor,
} from "@/lib/conteudo";
import { restaurarConteudoAction, salvarConteudoAction, type ResultadoConteudo } from "./acoes";

const INICIAL: ResultadoConteudo = {};

type Bloco = { [chave: string]: Valor };

/** Tira linhas e itens vazios antes de gravar. */
function limpar(valor: Valor): Valor {
  if (typeof valor === "string") return valor.trim();
  if (Array.isArray(valor)) {
    return valor.map(limpar).filter((item) => (typeof item === "string" ? item !== "" : true));
  }
  return Object.fromEntries(Object.entries(valor).map(([chave, item]) => [chave, limpar(item)]));
}

/**
 * Editor de uma seção do site. Os campos saem da forma do texto de origem
 * (`padrao`); o estado é o objeto inteiro da seção, enviado como JSON.
 */
export function EditorSecao({
  secao,
  valor: inicial,
  padrao,
  editada,
}: {
  secao: string;
  valor: Bloco;
  padrao: Bloco;
  editada: boolean;
}) {
  const [valor, setValor] = useState<Bloco>(inicial);
  const [estado, acao, pendente] = useActionState(async (anterior: ResultadoConteudo, dados: FormData) => {
    const resultado = await salvarConteudoAction(anterior, dados);
    // O servidor pode ter mudado o valor (foto nova): o editor passa a partir dele.
    if (resultado.gravado) setValor(resultado.gravado as Bloco);
    return resultado;
  }, INICIAL);
  const [restaurando, iniciarRestauro] = useTransition();

  function restaurar() {
    iniciarRestauro(async () => {
      const dados = new FormData();
      dados.set("secao", secao);
      await restaurarConteudoAction(dados);
      setValor(padrao);
    });
  }

  return (
    <div className="flex flex-col gap-6">
      <form action={acao} className="flex flex-col gap-5">
        <input type="hidden" name="secao" value={secao} />
        <input type="hidden" name="valor" value={JSON.stringify(limpar(valor))} />

        <CamposDoBloco bloco={valor} padrao={padrao} caminho={secao} aoMudar={setValor} />

        <div className="flex flex-wrap items-center gap-5">
          <Botao type="submit" disabled={pendente}>
            {pendente ? "Gravando…" : "Gravar"}
          </Botao>
          {estado.erro && (
            <p role="alert" className="text-xs text-erro">
              {estado.erro}
            </p>
          )}
          {estado.aviso && !pendente && (
            <p role="status" className="text-xs text-sucesso">
              {estado.aviso}
            </p>
          )}
        </div>
      </form>

      {editada && (
        <button
          type="button"
          onClick={restaurar}
          disabled={restaurando}
          className="cursor-pointer self-start text-[0.6875rem] uppercase tracking-[0.14em] text-texto-suave hover:text-texto disabled:opacity-50"
        >
          {restaurando ? "Restaurando…" : "Restaurar o original"}
        </button>
      )}
    </div>
  );
}

function CamposDoBloco({
  bloco,
  padrao,
  caminho,
  aoMudar,
}: {
  bloco: Bloco;
  padrao: Bloco;
  caminho: string;
  aoMudar: (novo: Bloco) => void;
}) {
  return (
    <div className="grid gap-5 sm:grid-cols-2">
      {Object.entries(padrao).map(([chave, modelo]) => {
        const local = `${caminho}.${chave}`;
        if (CAMPOS_OCULTOS.has(local)) return null;

        return (
          <Campo
            key={chave}
            chave={chave}
            caminho={local}
            valor={bloco[chave] ?? emBranco(modelo)}
            modelo={modelo}
            aoMudar={(novo) => aoMudar({ ...bloco, [chave]: novo })}
          />
        );
      })}
    </div>
  );
}

function Campo({
  chave,
  caminho,
  valor,
  modelo,
  aoMudar,
}: {
  chave: string;
  caminho: string;
  valor: Valor;
  modelo: Valor;
  aoMudar: (novo: Valor) => void;
}) {
  const rotulo = ROTULO_CAMPO[chave] ?? chave;

  if (typeof modelo === "string") {
    const texto = typeof valor === "string" ? valor : "";

    if (CAMPOS_IMAGEM.has(caminho)) {
      return (
        <div className="sm:col-span-2">
          <span className="eyebrow text-texto-suave">{rotulo}</span>
          <div className="mt-2 flex flex-wrap items-center gap-5">
            {/* eslint-disable-next-line @next/next/no-img-element -- prévia no painel; o site usa next/image. */}
            <img src={texto} alt="" className="h-32 w-auto rounded-[var(--radius-suave)] border border-borda object-cover" />
            <input
              key={texto}
              type="file"
              name={`imagem:${chave}`}
              accept="image/jpeg,image/png,image/webp"
              className="cursor-pointer text-sm file:mr-4 file:cursor-pointer file:rounded-[var(--radius-suave)] file:border file:border-borda file:bg-transparent file:px-4 file:py-2 file:text-xs file:uppercase file:tracking-[0.14em] file:text-texto"
            />
          </div>
        </div>
      );
    }

    const longo = modelo.length > 60;
    return (
      <label className={longo ? "sm:col-span-2" : undefined}>
        <span className="eyebrow text-texto-suave">{rotulo}</span>
        {longo ? (
          <textarea value={texto} onChange={(e) => aoMudar(e.target.value)} rows={3} className="campo mt-2 resize-y" />
        ) : (
          <input value={texto} onChange={(e) => aoMudar(e.target.value)} className="campo mt-2" />
        )}
      </label>
    );
  }

  if (Array.isArray(modelo)) {
    const itens = Array.isArray(valor) ? valor : [];
    const exemplo = modelo[0];

    // Lista de textos: uma linha por item.
    if (typeof exemplo === "string") {
      return (
        <label className="sm:col-span-2">
          <span className="eyebrow text-texto-suave">{rotulo} (um por linha)</span>
          <textarea
            value={itens.join("\n")}
            onChange={(e) => aoMudar(e.target.value.split("\n"))}
            rows={Math.min(10, Math.max(3, itens.length + 1))}
            className="campo mt-2 resize-y"
          />
        </label>
      );
    }

    // Lista de blocos: cartões que se acrescentam, apagam e mudam de ordem.
    const fixa = LISTAS_FIXAS.has(caminho);
    const trocar = (indice: number, novo: Valor) => aoMudar(itens.map((item, i) => (i === indice ? novo : item)));
    const mover = (indice: number, passo: number) => {
      const destino = indice + passo;
      if (destino < 0 || destino >= itens.length) return;
      const copia = [...itens];
      [copia[indice], copia[destino]] = [copia[destino], copia[indice]];
      aoMudar(copia);
    };

    return (
      <div className="sm:col-span-2">
        <span className="eyebrow text-texto-suave">{rotulo}</span>
        <ul className="mt-2 flex flex-col gap-3">
          {itens.map((item, indice) => (
            <li key={indice} className="rounded-[var(--radius-media)] border border-borda p-4">
              <CamposDoBloco
                bloco={item as Bloco}
                padrao={exemplo as Bloco}
                caminho={caminho}
                aoMudar={(novo) => trocar(indice, novo)}
              />
              {!fixa && (
                <div className="mt-3 flex justify-end gap-1 text-texto-suave">
                  <BotaoIcone rotulo="Subir" onClick={() => mover(indice, -1)}>
                    <ArrowUp className="size-4" strokeWidth={1.5} />
                  </BotaoIcone>
                  <BotaoIcone rotulo="Descer" onClick={() => mover(indice, 1)}>
                    <ArrowDown className="size-4" strokeWidth={1.5} />
                  </BotaoIcone>
                  <BotaoIcone rotulo="Remover" onClick={() => aoMudar(itens.filter((_, i) => i !== indice))}>
                    <Trash2 className="size-4" strokeWidth={1.5} />
                  </BotaoIcone>
                </div>
              )}
            </li>
          ))}
        </ul>
        {!fixa && (
          <button
            type="button"
            onClick={() => aoMudar([...itens, emBranco(exemplo)])}
            className="mt-3 inline-flex cursor-pointer items-center gap-2 text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-ouro-claro hover:text-ouro"
          >
            <Plus className="size-4" strokeWidth={1.8} />
            Adicionar
          </button>
        )}
      </div>
    );
  }

  return (
    <fieldset className="sm:col-span-2">
      <legend className="eyebrow text-texto-suave">{rotulo}</legend>
      <div className="mt-2">
        <CamposDoBloco bloco={valor as Bloco} padrao={modelo} caminho={caminho} aoMudar={aoMudar} />
      </div>
    </fieldset>
  );
}

function BotaoIcone({ rotulo, onClick, children }: { rotulo: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" aria-label={rotulo} onClick={onClick} className="cursor-pointer p-1.5 hover:text-texto">
      {children}
    </button>
  );
}
