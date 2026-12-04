import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BadgeCheck, Clock, MessageCircle, Phone, Quote, ShieldCheck } from "lucide-react";
import { CartaoCarta, ICONE_TIPO } from "@/components/cartas/cartao-carta";
import { FormularioContato } from "@/components/cartas/formulario-contato";
import { LinkWhatsApp } from "@/components/layout/link-whatsapp";
import type { TipoCarta } from "@/lib/cartas";
import { conteudoDoSite } from "@/lib/conteudo-dados";
import { lerVitrine } from "@/lib/cartas-dados";

// A vitrine da página inicial renova a cada cinco minutos; o painel força a
// renovação quando uma carta é gravada.
export const revalidate = 300;

const BOTAO_OURO =
  "inline-flex h-12 items-center justify-center gap-2 rounded-[var(--radius-suave)] bg-ouro px-7 text-xs font-semibold uppercase tracking-[0.16em] text-fundo transition-colors hover:bg-ouro-claro";
const BOTAO_FIO =
  "inline-flex h-12 items-center justify-center gap-2 rounded-[var(--radius-suave)] border border-ouro/60 px-7 text-xs font-semibold uppercase tracking-[0.16em] text-ouro-claro transition-colors hover:bg-ouro hover:text-fundo";

const ICONES_SELO = [ShieldCheck, BadgeCheck, Clock];

export default async function PaginaInicial() {
  const [c, { cartas, exemplo }] = await Promise.all([conteudoDoSite(), lerVitrine()]);
  const disponiveis = cartas.filter((c) => c.status === "disponivel");
  const destaques = [...disponiveis.filter((c) => c.destaque), ...disponiveis.filter((c) => !c.destaque)].slice(0, 6);

  return (
    <>
      {/* Abertura */}
      <section className="relative overflow-hidden">
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[radial-gradient(60%_70%_at_78%_35%,rgba(212,169,74,0.16),transparent_70%)]"
        />
        <div className="container-site relative grid items-center gap-12 py-16 md:grid-cols-[1.15fr_0.85fr] md:py-28">
          <div>
            <span className="eyebrow text-ouro">{c.hero.eyebrow}</span>
            <h1 className="mt-6 text-[2.6rem] leading-[1.05] md:text-7xl">
              {c.hero.tituloA} <em className="ouro-metal block pb-2">{c.hero.tituloB}</em>
            </h1>
            <p className="texto-corrido mt-6 max-w-lg text-base text-texto-suave">{c.hero.texto}</p>

            <div className="mt-9 flex flex-wrap gap-3">
              <Link href="/cartas" className={BOTAO_OURO}>
                {c.hero.botaoCartas}
                <ArrowRight className="size-4" strokeWidth={1.8} />
              </Link>
              <LinkWhatsApp className={BOTAO_FIO}>
                <MessageCircle className="size-4" strokeWidth={1.8} />
                {c.hero.botaoWhatsApp}
              </LinkWhatsApp>
            </div>

            <ul className="mt-9 flex flex-wrap gap-x-7 gap-y-3 text-xs text-texto-suave">
              {c.hero.selos.map((selo, indice) => {
                const Icone = ICONES_SELO[indice % ICONES_SELO.length];
                return (
                  <li key={selo} className="flex items-center gap-2">
                    <Icone className="size-4 text-ouro" strokeWidth={1.5} />
                    {selo}
                  </li>
                );
              })}
            </ul>
          </div>

          <figure className="relative mx-auto w-full max-w-sm">
            <div
              aria-hidden="true"
              className="absolute -inset-3 rounded-[1.25rem] bg-[radial-gradient(70%_60%_at_50%_40%,rgba(212,169,74,0.28),transparent)] blur-xl"
            />
            <div className="relative aspect-[4/5] overflow-hidden rounded-[var(--radius-media)] border border-ouro/40">
              <Image
                src={c.hero.foto}
                alt={c.empresa.pessoas}
                fill
                priority
                sizes="(min-width: 768px) 24rem, 90vw"
                className="object-cover"
              />
              <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-fundo via-fundo/70 to-transparent" />
              <figcaption className="absolute inset-x-0 bottom-0 p-6 text-center">
                <div className="fio-ouro mx-auto mb-4 w-2/3" />
                <p className="text-sm font-semibold">{c.empresa.pessoas}</p>
                <p className="mt-1 text-xs text-ouro">{c.empresa.cargo}</p>
              </figcaption>
            </div>
          </figure>
        </div>
      </section>

      {/* Números */}
      <section className="border-y border-borda bg-fundo-2">
        <dl className="container-site flex flex-wrap justify-around gap-y-8 py-10">
          {c.numeros.itens.map((numero) => (
            <div key={numero.rotulo + numero.valor} className="w-1/2 text-center md:w-auto md:flex-1">
              <dd className="ouro-metal font-[family-name:var(--font-titulo)] text-4xl">{numero.valor}</dd>
              <dt className="eyebrow mt-2 text-texto-suave">{numero.rotulo}</dt>
            </div>
          ))}
        </dl>
      </section>

      {/* Objetivos */}
      <section className="container-site py-20 md:py-28">
        <Titulo eyebrow={c.objetivos.eyebrow} titulo={c.objetivos.titulo} />
        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {c.objetivos.itens.map((item) => {
            const Icone = ICONE_TIPO[item.tipo as TipoCarta] ?? ICONE_TIPO.imovel;
            return (
              <Link key={item.tipo} href={`/cartas?tipo=${item.tipo}`} className="cartao group flex flex-col p-7">
                <span className="grid size-12 place-items-center rounded-full border border-ouro/40 bg-ouro-vela text-ouro">
                  <Icone className="size-5" strokeWidth={1.4} />
                </span>
                <h3 className="mt-6 text-2xl">{item.titulo}</h3>
                <p className="mt-3 flex-1 text-sm leading-relaxed text-texto-suave">{item.texto}</p>
                <span className="mt-6 flex items-center gap-2 text-[0.6875rem] font-semibold uppercase tracking-[0.16em] text-ouro-claro">
                  {c.objetivos.botao}
                  <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-1" strokeWidth={1.8} />
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Vitrine */}
      <section className="border-y border-borda bg-fundo-2">
        <div className="container-site py-20 md:py-28">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <Titulo eyebrow={exemplo ? c.vitrine.exemplo : c.vitrine.eyebrow} titulo={c.vitrine.titulo} />
            <Link href="/cartas" className={BOTAO_FIO}>
              {c.vitrine.verTodas}
              <ArrowRight className="size-4" strokeWidth={1.8} />
            </Link>
          </div>
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {destaques.map((carta) => (
              <CartaoCarta key={carta.codigo} carta={carta} empresa={c.empresa.nome} rotulo={c.vitrine.interesse} />
            ))}
          </div>
        </div>
      </section>

      {/* Vantagens */}
      <section id="vantagens" className="container-site scroll-mt-24 py-20 md:py-28">
        <Titulo eyebrow={c.vantagens.eyebrow} titulo={c.vantagens.titulo} />
        <ol className="mt-12 grid gap-x-10 gap-y-10 md:grid-cols-2">
          {c.vantagens.itens.map((item, indice) => (
            <li key={item.titulo} className="flex gap-6 border-t border-borda pt-7">
              <span className="ouro-metal font-[family-name:var(--font-titulo)] text-4xl">
                {String(indice + 1).padStart(2, "0")}
              </span>
              <div>
                <h3 className="font-[family-name:var(--font-ui)] text-sm font-semibold uppercase tracking-[0.16em]">
                  {item.titulo}
                </h3>
                <p className="texto-corrido mt-3 text-sm text-texto-suave">{item.texto}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* Administradoras */}
      <section className="border-y border-borda bg-fundo-2">
        <div className="container-site py-16 text-center md:py-20">
          <span className="eyebrow text-ouro">{c.administradoras.eyebrow}</span>
          <h2 className="mt-4 text-3xl md:text-4xl">{c.administradoras.titulo}</h2>
          <p className="mx-auto mt-4 max-w-xl text-sm text-texto-suave">{c.administradoras.texto}</p>
          <ul className="mx-auto mt-10 flex max-w-4xl flex-wrap justify-center gap-2.5">
            {c.administradoras.nomes.map((nome) => (
              <li key={nome} className="rounded-full border border-borda px-4 py-2 text-xs tracking-wide text-texto-suave">
                {nome}
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Quem somos */}
      <section id="quem-somos" className="container-site grid scroll-mt-24 items-center gap-12 py-20 md:grid-cols-2 md:py-28">
        <div>
          <Titulo eyebrow={c.quemSomos.eyebrow} titulo={c.quemSomos.titulo} />
          <p className="texto-corrido mt-6 text-sm text-texto-suave">{c.quemSomos.texto}</p>
          <ul className="mt-8 grid grid-cols-2 gap-4 text-sm">
            {c.quemSomos.pontos.map((ponto) => (
              <li key={ponto} className="flex items-center gap-2.5">
                <BadgeCheck className="size-4 shrink-0 text-ouro" strokeWidth={1.5} />
                {ponto}
              </li>
            ))}
          </ul>
          <LinkWhatsApp className={`${BOTAO_OURO} mt-9`}>
            <MessageCircle className="size-4" strokeWidth={1.8} />
            {c.quemSomos.botao}
          </LinkWhatsApp>
        </div>

        <figure className="cartao border-ouro/30 p-8 md:p-10">
          <Quote className="size-8 text-ouro" strokeWidth={1.2} />
          <span className="eyebrow mt-6 text-texto-suave">{c.depoimentos.titulo}</span>
          {c.depoimentos.itens.map((item, indice) => (
            <div key={indice}>
              <blockquote className="mt-5 font-[family-name:var(--font-titulo)] text-2xl leading-snug">
                “{item.texto}”
              </blockquote>
              <figcaption className="eyebrow mt-6 text-ouro">{item.autor}</figcaption>
            </div>
          ))}
        </figure>
      </section>

      {/* Contato */}
      <section id="contato" className="scroll-mt-24 border-t border-borda bg-fundo-2">
        <div className="container-site grid gap-12 py-20 md:grid-cols-2 md:py-28">
          <div>
            <Titulo eyebrow={c.contato.eyebrow} titulo={c.contato.titulo} />
            <div className="mt-9 flex flex-wrap gap-3">
              <LinkWhatsApp className={BOTAO_OURO}>
                <MessageCircle className="size-4" strokeWidth={1.8} />
                {c.contato.whatsapp}
              </LinkWhatsApp>
              <a href={`tel:+${c.empresa.telefone}`} className={BOTAO_FIO}>
                <Phone className="size-4" strokeWidth={1.8} />
                {c.contato.ligar}
              </a>
            </div>
            <p className="mt-9 text-sm text-texto-suave">
              {c.empresa.telefoneLegivel} · {c.empresa.cidade} · {c.empresa.atendimento}
            </p>
          </div>
          <FormularioContato />
        </div>
      </section>
    </>
  );
}

function Titulo({ eyebrow, titulo }: { eyebrow: string; titulo: string }) {
  return (
    <div className="max-w-2xl">
      <span className="eyebrow text-ouro">{eyebrow}</span>
      <h2 className="mt-4 text-3xl md:text-5xl">{titulo}</h2>
    </div>
  );
}
