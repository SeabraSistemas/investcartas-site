"use client";

import { createContext, useContext } from "react";
import type { Conteudo } from "@/content/site";

const Contexto = createContext<Conteudo | null>(null);

/** Entrega o conteúdo do site aos componentes de cliente (botões de WhatsApp, formulário). */
export function ProvedorConteudo({ conteudo, children }: { conteudo: Conteudo; children: React.ReactNode }) {
  return <Contexto.Provider value={conteudo}>{children}</Contexto.Provider>;
}

export function useConteudo(): Conteudo {
  const conteudo = useContext(Contexto);
  if (!conteudo) throw new Error("useConteudo fora do ProvedorConteudo.");
  return conteudo;
}
