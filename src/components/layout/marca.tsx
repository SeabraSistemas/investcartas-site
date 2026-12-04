import Link from "next/link";
import { cn } from "@/lib/utils";

/** O símbolo do logotipo: quatro barras e a seta a subir, em dourado metálico. */
export function Simbolo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 50" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="ouro-simbolo" x1="0" y1="0" x2="0.35" y2="1">
          <stop offset="0" stopColor="#f7e3a1" />
          <stop offset="0.45" stopColor="#d9ae4f" />
          <stop offset="0.75" stopColor="#a67c26" />
          <stop offset="1" stopColor="#e8c66f" />
        </linearGradient>
      </defs>
      <g fill="url(#ouro-simbolo)">
        <path d="M6 38l9-4v14H6zM19 32l9-4v20h-9zM32 29l9-5v24h-9zM45 20l9-6v34h-9z" />
        <path d="M2 30L26 13l8 6L52 7l-4-4 14-3-2 14-4-4-22 15-8-6L4 33z" />
      </g>
    </svg>
  );
}

export function Marca({
  nome,
  assinatura,
  className,
  grande = false,
}: {
  nome: string;
  assinatura: string;
  className?: string;
  grande?: boolean;
}) {
  return (
    <Link href="/" aria-label={nome} className={cn("flex items-center gap-3", className)}>
      <Simbolo className={grande ? "h-12 w-auto" : "h-8 w-auto"} />
      <span className="flex flex-col leading-none">
        <span
          className={cn(
            "ouro-metal whitespace-nowrap font-[family-name:var(--font-ui)] font-bold tracking-[0.08em]",
            grande ? "text-2xl" : "text-base",
          )}
        >
          INVEST <span className="font-light opacity-70">|</span> CARTAS
        </span>
        <span
          className={cn(
            "mt-1.5 whitespace-nowrap font-[family-name:var(--font-ui)] uppercase tracking-[0.3em] text-ouro/80",
            grande ? "text-[0.625rem]" : "text-[0.5rem]",
          )}
        >
          {assinatura}
        </span>
      </span>
    </Link>
  );
}
