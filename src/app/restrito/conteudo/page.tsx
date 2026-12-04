import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ChevronDown } from "lucide-react";
import { NavRestrito } from "../NavRestrito";
import { EditorSecao } from "./EditorSecao";
import { CONTEUDO_PADRAO } from "@/content/site";
import { ROTULO_SECAO, SECOES, type Valor } from "@/lib/conteudo";
import { conteudoDoSite, conteudoEditavel, secoesEditadas } from "@/lib/conteudo-dados";
import { sessaoAtual } from "@/lib/sessao";

export const metadata: Metadata = { title: "Textos do site", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

type Bloco = { [chave: string]: Valor };

export default async function PaginaConteudo() {
  if (!(await sessaoAtual()) || !conteudoEditavel()) redirect("/restrito");

  const [conteudo, editadas] = await Promise.all([conteudoDoSite(), secoesEditadas()]);

  return (
    <div className="container-site py-12 md:py-16">
      <NavRestrito ativo="/restrito/conteudo" />
      <h1 className="mt-8 text-4xl md:text-5xl">Textos do site</h1>

      <div className="mt-10 flex flex-col gap-3">
        {SECOES.map((secao) => {
          const valor = conteudo[secao] as Bloco;
          return (
            <details key={secao} className="cartao group">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 p-5">
                <span className="flex items-center gap-3 text-lg font-medium">
                  {ROTULO_SECAO[secao]}
                  {editadas.includes(secao) && (
                    <span className="rounded-full border border-ouro/40 px-2.5 py-0.5 text-[0.625rem] uppercase tracking-[0.14em] text-ouro-claro">
                      Editado
                    </span>
                  )}
                </span>
                <ChevronDown className="size-5 text-texto-suave transition-transform group-open:rotate-180" strokeWidth={1.5} />
              </summary>
              <div className="border-t border-borda p-5">
                <EditorSecao
                  secao={secao}
                  valor={valor}
                  padrao={CONTEUDO_PADRAO[secao] as Bloco}
                  editada={editadas.includes(secao)}
                />
              </div>
            </details>
          );
        })}
      </div>
    </div>
  );
}
