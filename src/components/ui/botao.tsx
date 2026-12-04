import { cva, type VariantProps } from "class-variance-authority";
import Link from "next/link";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

/**
 * Botão da Invest Cartas.
 *
 * Cantos praticamente retos (2 px) e maiúsculas espaçadas — é o que separa o
 * registo editorial do registo "loja de template". As transições são lentas de
 * propósito.
 */
const variantes = cva(
  "inline-flex items-center justify-center gap-2 rounded-[var(--radius-suave)] font-[family-name:var(--font-ui)] uppercase tracking-[0.14em] transition-all duration-300 disabled:pointer-events-none disabled:opacity-40 cursor-pointer",
  {
    variants: {
      variante: {
        primario: "bg-ouro text-fundo hover:bg-texto",
        secundario: "border border-texto text-texto hover:bg-texto hover:text-fundo",
        claro: "bg-fundo text-texto hover:bg-fundo-3",
        fantasma: "text-texto hover:text-ouro underline-offset-4 hover:underline",
      },
      tamanho: {
        pequeno: "h-9 px-4 text-[0.6875rem]",
        medio: "h-11 px-7 text-xs",
        grande: "h-14 px-10 text-xs",
        bloco: "h-14 w-full px-6 text-xs",
      },
    },
    defaultVariants: { variante: "primario", tamanho: "medio" },
  },
);

type VariantesBotao = VariantProps<typeof variantes>;

export function Botao({
  className,
  variante,
  tamanho,
  ...props
}: ComponentProps<"button"> & VariantesBotao) {
  return <button className={cn(variantes({ variante, tamanho }), className)} {...props} />;
}

/** Mesma aparência, mas navega. Usar sempre que a ação for ir para outro sítio. */
export function BotaoLink({
  className,
  variante,
  tamanho,
  ...props
}: ComponentProps<typeof Link> & VariantesBotao) {
  return <Link className={cn(variantes({ variante, tamanho }), className)} {...props} />;
}
