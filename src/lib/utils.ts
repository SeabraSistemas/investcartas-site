import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Formata cêntimos como preço português: 12900 → "129,00 €".
 * Vírgula decimal e símbolo depois do número, como manda o uso em Portugal.
 */
export function formatarPreco(centimos: number): string {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "EUR",
  }).format(centimos / 100);
}

/**
 * Como `formatarPreco`, mas sem casas decimais quando o valor é redondo:
 * 8000 → "80 €", 490 → "4,90 €". Para texto corrido, onde "80,00 €" pesa.
 */
export function formatarPrecoRedondo(centimos: number): string {
  const casas = centimos % 100 === 0 ? 0 : 2;
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "EUR",
    minimumFractionDigits: casas,
    maximumFractionDigits: casas,
  }).format(centimos / 100);
}

/** Desconto em percentagem inteira, para o badge de promoção. */
export function percentagemDesconto(preco: number, precoAnterior: number): number {
  return Math.round((1 - preco / precoAnterior) * 100);
}

/** Data por extenso, como se escreve em Portugal: "12 de janeiro de 2026". */
export function formatarData(iso: string): string {
  return new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "long", year: "numeric" }).format(
    new Date(iso),
  );
}
