import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { NavRestrito } from "../NavRestrito";
import { marcarAtendidoAction } from "../cartas/acoes";
import { formatarData } from "@/lib/chamados";
import { lerLeads } from "@/lib/cartas-dados";
import { sessaoAtual } from "@/lib/sessao";
import { supabaseConfigurado } from "@/lib/supabase";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Contatos", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function PaginaLeads() {
  if (!(await sessaoAtual()) || !supabaseConfigurado()) redirect("/restrito");

  const leads = await lerLeads();

  return (
    <div className="container-site py-12 md:py-16">
      <NavRestrito ativo="/restrito/leads" />
      <h1 className="mt-8 text-4xl md:text-5xl">Contatos</h1>

      {leads.length === 0 ? (
        <p className="mt-10 text-sm text-texto-suave">Nenhum contato recebido.</p>
      ) : (
        <ul className="mt-10 flex flex-col gap-3">
          {leads.map((lead) => (
            <li key={lead.id} className={cn("cartao flex flex-wrap items-start justify-between gap-4 p-5", lead.atendido && "opacity-55")}>
              <div className="min-w-0">
                <p className="font-semibold">{lead.nome}</p>
                <p className="mt-1 text-sm text-texto-suave">
                  {[lead.objetivo, lead.origem, formatarData(lead.criado_em)].filter(Boolean).join(" · ")}
                </p>
                {lead.mensagem && <p className="texto-corrido mt-3 text-sm">{lead.mensagem}</p>}
              </div>
              <div className="flex items-center gap-3">
                <a
                  href={`https://wa.me/${lead.telefone.replace(/\D/g, "").replace(/^(?!55)/, "55")}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-[var(--radius-suave)] border border-ouro px-4 py-2 text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-ouro-claro hover:bg-ouro hover:text-fundo"
                >
                  {lead.telefone}
                </a>
                <form action={marcarAtendidoAction}>
                  <input type="hidden" name="id" value={lead.id} />
                  <input type="hidden" name="atendido" value={lead.atendido ? "nao" : "sim"} />
                  <button type="submit" className="cursor-pointer text-[0.6875rem] uppercase tracking-[0.14em] text-texto-suave hover:text-texto">
                    {lead.atendido ? "Reabrir" : "Atendido"}
                  </button>
                </form>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
