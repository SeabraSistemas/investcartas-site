import type { Metadata } from "next";
import Link from "next/link";
import { CartaoCarta } from "@/components/cartas/cartao-carta";
import { FiltrosCartas } from "@/components/cartas/filtros";
import { administradorasDe, filtrarCartas, lerFiltros } from "@/lib/cartas";
import { lerVitrine } from "@/lib/cartas-dados";
import { conteudoDoSite } from "@/lib/conteudo-dados";

export const metadata: Metadata = {
  title: "Cartas contempladas disponíveis",
  description: "Cartas de crédito contempladas de imóveis, carros, motos e pesados. Filtre por crédito, entrada e parcela.",
};

const POR_PAGINA = 24;

type Parametros = Record<string, string | string[] | undefined>;

export default async function PaginaCartas({ searchParams }: { searchParams: Promise<Parametros> }) {
  const parametros = await searchParams;
  const filtros = lerFiltros(parametros);
  const [c, { cartas, exemplo }] = await Promise.all([conteudoDoSite(), lerVitrine()]);

  const filtradas = filtrarCartas(cartas, filtros);
  const paginas = Math.max(1, Math.ceil(filtradas.length / POR_PAGINA));
  const pagina = Math.min(paginas, Math.max(1, Number(parametros.pagina) || 1));
  const visiveis = filtradas.slice((pagina - 1) * POR_PAGINA, pagina * POR_PAGINA);

  function linkDaPagina(numero: number): string {
    const p = new URLSearchParams();
    for (const [chave, valor] of Object.entries(parametros)) {
      if (typeof valor === "string" && valor && chave !== "pagina") p.set(chave, valor);
    }
    if (numero > 1) p.set("pagina", String(numero));
    const consulta = p.toString();
    return consulta ? `/cartas?${consulta}` : "/cartas";
  }

  return (
    <div className="container-site py-12 md:py-16">
      <span className="eyebrow text-ouro">{exemplo ? c.vitrine.exemplo : c.vitrine.eyebrow}</span>
      <h1 className="mt-4 text-4xl md:text-6xl">
        <span className="ouro-metal">{filtradas.length.toLocaleString("pt-BR")}</span>{" "}
        {filtradas.length === 1 ? "carta pronta para você" : "cartas prontas para você"}
      </h1>

      <div className="mt-10">
        <FiltrosCartas filtros={filtros} administradoras={administradorasDe(cartas)} rotuloLimpar={c.vitrine.limpar} />
      </div>

      {visiveis.length === 0 ? (
        <p className="mt-16 text-center text-sm text-texto-suave">{c.vitrine.vazio}</p>
      ) : (
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {visiveis.map((carta) => (
            <CartaoCarta key={carta.codigo} carta={carta} empresa={c.empresa.nome} rotulo={c.vitrine.interesse} />
          ))}
        </div>
      )}

      {paginas > 1 && (
        <nav aria-label="Páginas" className="mt-12 flex items-center justify-center gap-6 text-xs uppercase tracking-[0.16em]">
          {pagina > 1 ? (
            <Link href={linkDaPagina(pagina - 1)} className="text-ouro-claro hover:underline">
              Anterior
            </Link>
          ) : (
            <span className="text-texto-suave/40">Anterior</span>
          )}
          <span className="text-texto-suave">
            {pagina} / {paginas}
          </span>
          {pagina < paginas ? (
            <Link href={linkDaPagina(pagina + 1)} className="text-ouro-claro hover:underline">
              Próxima
            </Link>
          ) : (
            <span className="text-texto-suave/40">Próxima</span>
          )}
        </nav>
      )}
    </div>
  );
}
