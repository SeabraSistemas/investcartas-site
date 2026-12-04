import { Bike, Building2, Car, Truck } from "lucide-react";
import { LinkWhatsApp } from "@/components/layout/link-whatsapp";
import { WHATSAPP } from "@/content/site";
import {
  formatarReais,
  percentualEntrada,
  resumoCarta,
  ROTULO_TIPO_CARTA,
  type Carta,
  type TipoCarta,
} from "@/lib/cartas";

export const ICONE_TIPO: Record<TipoCarta, typeof Car> = {
  imovel: Building2,
  auto: Car,
  moto: Bike,
  pesado: Truck,
};

export function CartaoCarta({ carta, empresa, rotulo }: { carta: Carta; empresa: string; rotulo: string }) {
  const Icone = ICONE_TIPO[carta.tipo];
  const reservada = carta.status === "reservada";

  return (
    <article className="cartao flex flex-col p-6">
      <header className="flex items-start justify-between gap-4">
        <div>
          <p className="text-base font-semibold">{carta.administradora}</p>
          <p className="mt-1 font-mono text-[0.6875rem] tracking-wider text-texto-suave">{carta.codigo}</p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-ouro/40 bg-ouro-vela px-3 py-1 text-[0.625rem] font-medium uppercase tracking-[0.16em] text-ouro-claro">
          <Icone className="size-3.5" strokeWidth={1.6} />
          {ROTULO_TIPO_CARTA[carta.tipo]}
        </span>
      </header>

      <div className="mt-6">
        <span className="eyebrow text-texto-suave">Crédito</span>
        <p className="ouro-metal mt-1.5 font-[family-name:var(--font-titulo)] text-3xl">
          {formatarReais(carta.credito)}
        </p>
      </div>

      <dl className="mt-6 grid grid-cols-2 gap-x-4 gap-y-4 border-t border-borda pt-5 text-sm">
        <div>
          <dt className="eyebrow text-texto-suave">Entrada</dt>
          <dd className="mt-1.5 font-medium">
            {formatarReais(carta.entrada)}{" "}
            <span className="text-xs text-texto-suave">{percentualEntrada(carta)}%</span>
          </dd>
        </div>
        <div>
          <dt className="eyebrow text-texto-suave">Parcelas</dt>
          <dd className="mt-1.5 font-medium">{carta.parcelas || "—"}</dd>
        </div>
        {carta.saldo_devedor !== null && (
          <div className="col-span-2">
            <dt className="eyebrow text-texto-suave">Saldo devedor</dt>
            <dd className="mt-1.5 text-texto-suave">{formatarReais(carta.saldo_devedor)}</dd>
          </div>
        )}
      </dl>

      <LinkWhatsApp
        mensagem={WHATSAPP.carta(empresa, carta.codigo, resumoCarta(carta))}
        className="mt-6 inline-flex h-11 items-center justify-center rounded-[var(--radius-suave)] border border-ouro text-[0.6875rem] font-semibold uppercase tracking-[0.16em] text-ouro-claro transition-colors hover:bg-ouro hover:text-fundo"
      >
        {reservada ? "Reservada · entrar na fila" : rotulo}
      </LinkWhatsApp>
    </article>
  );
}
