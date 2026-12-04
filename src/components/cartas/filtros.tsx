import Link from "next/link";
import { Search } from "lucide-react";
import {
  formatarReais,
  ORDENS,
  ROTULO_ORDEM,
  ROTULO_TIPO_CARTA,
  temFiltro,
  TIPOS_CARTA,
  type Filtros,
} from "@/lib/cartas";

function valor(centavos: number | null): string {
  return centavos === null ? "" : formatarReais(centavos).replace("R$", "").trim();
}

/**
 * Filtros da vitrine. Formulário GET puro: os filtros vivem na URL, o
 * servidor filtra, e o link pode ser enviado a um cliente já filtrado.
 */
export function FiltrosCartas({
  filtros,
  administradoras,
  rotuloLimpar,
}: {
  filtros: Filtros;
  administradoras: string[];
  rotuloLimpar: string;
}) {
  return (
    <form action="/cartas" className="cartao grid grid-cols-2 gap-4 p-5 lg:grid-cols-4">
      <label className="col-span-2">
        <span className="eyebrow text-texto-suave">Busca</span>
        <span className="relative mt-2 block">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-texto-suave" strokeWidth={1.5} />
          <input name="q" defaultValue={filtros.q} placeholder="Código ou administradora" className="campo pl-9" />
        </span>
      </label>

      <label>
        <span className="eyebrow text-texto-suave">Tipo</span>
        <select name="tipo" defaultValue={filtros.tipo} className="campo mt-2">
          <option value="">Todos</option>
          {TIPOS_CARTA.map((tipo) => (
            <option key={tipo} value={tipo}>
              {ROTULO_TIPO_CARTA[tipo]}
            </option>
          ))}
        </select>
      </label>

      <label>
        <span className="eyebrow text-texto-suave">Administradora</span>
        <select name="adm" defaultValue={filtros.adm} className="campo mt-2">
          <option value="">Todas</option>
          {administradoras.map((nome) => (
            <option key={nome}>{nome}</option>
          ))}
        </select>
      </label>

      <CampoReais nome="credito_min" rotulo="Crédito de" inicial={valor(filtros.creditoMin)} />
      <CampoReais nome="credito_max" rotulo="Crédito até" inicial={valor(filtros.creditoMax)} />
      <CampoReais nome="entrada_max" rotulo="Entrada até" inicial={valor(filtros.entradaMax)} />
      <CampoReais nome="parcela_max" rotulo="Parcela até" inicial={valor(filtros.parcelaMax)} />

      <label className="col-span-2">
        <span className="eyebrow text-texto-suave">Ordenar</span>
        <select name="ordem" defaultValue={filtros.ordem} className="campo mt-2">
          {ORDENS.map((ordem) => (
            <option key={ordem} value={ordem}>
              {ROTULO_ORDEM[ordem]}
            </option>
          ))}
        </select>
      </label>

      <div className="flex items-end gap-3 col-span-2">
        <button
          type="submit"
          className="h-11 flex-1 cursor-pointer rounded-[var(--radius-suave)] bg-ouro text-[0.6875rem] font-semibold uppercase tracking-[0.16em] text-fundo transition-colors hover:bg-ouro-claro"
        >
          Buscar
        </button>
        {temFiltro(filtros) && (
          <Link
            href="/cartas"
            className="grid h-11 place-items-center rounded-[var(--radius-suave)] border border-borda px-5 text-[0.6875rem] uppercase tracking-[0.16em] text-texto-suave hover:text-texto"
          >
            {rotuloLimpar}
          </Link>
        )}
      </div>
    </form>
  );
}

function CampoReais({ nome, rotulo, inicial }: { nome: string; rotulo: string; inicial: string }) {
  return (
    <label>
      <span className="eyebrow text-texto-suave">{rotulo}</span>
      <span className="relative mt-2 block">
        <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-texto-suave">R$</span>
        <input name={nome} defaultValue={inicial} inputMode="numeric" className="campo pl-10" />
      </span>
    </label>
  );
}
