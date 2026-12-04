import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Star, Trash2 } from "lucide-react";
import { NavRestrito } from "../NavRestrito";
import { alternarDestaqueAction, apagarCartaAction, mudarStatusAction } from "./acoes";
import { ImportarCartas, NovaCarta } from "./FormulariosCartas";
import {
  formatarReais,
  percentualEntrada,
  ROTULO_STATUS_CARTA,
  ROTULO_TIPO_CARTA,
  STATUS_CARTA,
  type StatusCarta,
} from "@/lib/cartas";
import { lerTodasAsCartas } from "@/lib/cartas-dados";
import { sessaoAtual } from "@/lib/sessao";
import { supabaseConfigurado } from "@/lib/supabase";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Cartas", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

const CLASSE_STATUS: Record<StatusCarta, string> = {
  disponivel: "border-sucesso/50 text-sucesso",
  reservada: "border-aviso/50 text-aviso",
  vendida: "border-borda text-texto-suave",
};

export default async function PaginaCartasRestrita() {
  if (!(await sessaoAtual()) || !supabaseConfigurado()) redirect("/restrito");

  const cartas = await lerTodasAsCartas();

  return (
    <div className="container-site py-12 md:py-16">
      <NavRestrito ativo="/restrito/cartas" />
      <h1 className="mt-8 text-4xl md:text-5xl">Cartas</h1>

      <div className="mt-10 flex flex-col gap-5">
        <NovaCarta />
        <ImportarCartas />
      </div>

      <div className="mt-12 overflow-x-auto">
        <table className="w-full min-w-[52rem] text-left text-sm">
          <thead>
            <tr className="border-b border-borda text-[0.6875rem] uppercase tracking-[0.16em] text-texto-suave">
              <th className="py-3 pr-4 font-medium">Código</th>
              <th className="py-3 pr-4 font-medium">Tipo</th>
              <th className="py-3 pr-4 font-medium">Administradora</th>
              <th className="py-3 pr-4 text-right font-medium">Crédito</th>
              <th className="py-3 pr-4 text-right font-medium">Entrada</th>
              <th className="py-3 pr-4 font-medium">Parcelas</th>
              <th className="py-3 pr-4 font-medium">Status</th>
              <th className="py-3 font-medium" />
            </tr>
          </thead>
          <tbody>
            {cartas.map((carta) => (
              <tr key={carta.codigo} className="border-b border-borda/60">
                <td className="py-3 pr-4 font-mono text-xs">{carta.codigo}</td>
                <td className="py-3 pr-4">{ROTULO_TIPO_CARTA[carta.tipo]}</td>
                <td className="py-3 pr-4">{carta.administradora}</td>
                <td className="py-3 pr-4 text-right tabular-nums">{formatarReais(carta.credito)}</td>
                <td className="py-3 pr-4 text-right tabular-nums">
                  {formatarReais(carta.entrada)}{" "}
                  <span className="text-xs text-texto-suave">{percentualEntrada(carta)}%</span>
                </td>
                <td className="py-3 pr-4">{carta.parcelas}</td>
                <td className="py-3 pr-4">
                  <div className="flex gap-1.5">
                    {STATUS_CARTA.map((status) => (
                      <form key={status} action={mudarStatusAction}>
                        <input type="hidden" name="codigo" value={carta.codigo} />
                        <input type="hidden" name="status" value={status} />
                        <button
                          type="submit"
                          disabled={carta.status === status}
                          className={cn(
                            "cursor-pointer rounded-full border px-2.5 py-1 text-[0.625rem] uppercase tracking-wider",
                            carta.status === status
                              ? CLASSE_STATUS[status]
                              : "border-transparent text-texto-suave/50 hover:text-texto",
                          )}
                        >
                          {ROTULO_STATUS_CARTA[status]}
                        </button>
                      </form>
                    ))}
                  </div>
                </td>
                <td className="py-3">
                  <div className="flex justify-end gap-3">
                    <form action={alternarDestaqueAction}>
                      <input type="hidden" name="codigo" value={carta.codigo} />
                      <input type="hidden" name="destaque" value={carta.destaque ? "nao" : "sim"} />
                      <button
                        type="submit"
                        aria-label={carta.destaque ? "Tirar o destaque" : "Destacar"}
                        className="cursor-pointer p-1"
                      >
                        <Star
                          className={cn("size-4", carta.destaque ? "fill-ouro text-ouro" : "text-texto-suave/50")}
                          strokeWidth={1.5}
                        />
                      </button>
                    </form>
                    <form action={apagarCartaAction}>
                      <input type="hidden" name="codigo" value={carta.codigo} />
                      <button type="submit" aria-label="Apagar" className="cursor-pointer p-1 text-texto-suave/50 hover:text-erro">
                        <Trash2 className="size-4" strokeWidth={1.5} />
                      </button>
                    </form>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {cartas.length === 0 && <p className="mt-8 text-sm text-texto-suave">Nenhuma carta cadastrada.</p>}
      </div>
    </div>
  );
}
