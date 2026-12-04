import Link from "next/link";
import { MessageCircle } from "lucide-react";
import { MENU } from "@/content/site";
import { conteudoDoSite } from "@/lib/conteudo-dados";
import { LinkWhatsApp } from "./link-whatsapp";
import { Marca } from "./marca";

export async function Cabecalho() {
  const { empresa } = await conteudoDoSite();

  return (
    <header className="sticky top-0 z-40 border-b border-borda/70 bg-fundo/85 backdrop-blur-md">
      <div className="container-site flex h-16 items-center justify-between gap-4 md:h-20">
        <Marca nome={empresa.nome} assinatura={empresa.assinatura} />

        <nav aria-label="Principal" className="hidden items-center gap-8 md:flex">
          {MENU.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="text-xs uppercase tracking-[0.16em] text-texto-suave transition-colors hover:text-ouro-claro"
            >
              {item.rotulo}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-4">
          <LinkWhatsApp aria-label="Falar agora no WhatsApp" className="inline-flex h-10 items-center gap-2 whitespace-nowrap rounded-[var(--radius-suave)] bg-ouro px-3 min-[430px]:px-4 text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-fundo transition-colors hover:bg-ouro-claro">
            <MessageCircle className="size-4" strokeWidth={1.8} />
            <span className="hidden min-[430px]:inline">Falar agora</span>
          </LinkWhatsApp>
        </div>
      </div>
    </header>
  );
}
