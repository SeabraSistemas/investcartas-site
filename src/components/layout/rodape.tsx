import Link from "next/link";
import { AtSign, Clock, Lock, Mail, MapPin, Phone } from "lucide-react";
import { MENU } from "@/content/site";
import { conteudoDoSite } from "@/lib/conteudo-dados";
import { LinkWhatsApp } from "./link-whatsapp";
import { Marca } from "./marca";

export async function Rodape() {
  const c = await conteudoDoSite();
  const documento = [c.empresa.razaoSocial, c.empresa.cnpj && `CNPJ ${c.empresa.cnpj}`].filter(Boolean).join(" · ");

  return (
    <footer className="border-t border-borda bg-fundo-2">
      <div className="container-site grid gap-12 py-14 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <Marca grande nome={c.empresa.nome} assinatura={c.empresa.assinatura} />
          <p className="texto-corrido mt-6 max-w-sm text-sm text-texto-suave">{c.hero.texto}</p>
        </div>

        <div>
          <p className="eyebrow text-ouro">{c.rodape.navegacao}</p>
          <ul className="mt-5 flex flex-col gap-3 text-sm text-texto-suave">
            {MENU.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="hover:text-texto">
                  {item.rotulo}
                </Link>
              </li>
            ))}
            <li>
              <Link href="/privacidade" className="hover:text-texto">
                {c.rodape.privacidade}
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <p className="eyebrow text-ouro">{c.rodape.contato}</p>
          <ul className="mt-5 flex flex-col gap-3 text-sm text-texto-suave">
            <li>
              <LinkWhatsApp className="flex items-center gap-2.5 hover:text-texto">
                <Phone className="size-4 text-ouro" strokeWidth={1.5} />
                {c.empresa.telefoneLegivel}
              </LinkWhatsApp>
            </li>
            <li>
              <a href={`mailto:${c.empresa.email}`} className="flex items-center gap-2.5 hover:text-texto">
                <Mail className="size-4 text-ouro" strokeWidth={1.5} />
                {c.empresa.email}
              </a>
            </li>
            {c.empresa.instagram.startsWith("https://") && (
              <li>
                <a href={c.empresa.instagram} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2.5 hover:text-texto">
                  <AtSign className="size-4 text-ouro" strokeWidth={1.5} />
                  Instagram
                </a>
              </li>
            )}
            <li className="flex items-center gap-2.5">
              <MapPin className="size-4 text-ouro" strokeWidth={1.5} />
              {c.empresa.cidade}
            </li>
            <li className="flex items-center gap-2.5">
              <Clock className="size-4 text-ouro" strokeWidth={1.5} />
              {c.empresa.atendimento}
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-borda">
        <div className="container-site flex flex-col gap-4 py-6 text-xs text-texto-suave md:flex-row md:items-start md:justify-between">
          <div className="max-w-2xl">
            <p className="texto-corrido">{c.rodape.aviso}</p>
            {documento && <p className="mt-2">{documento}</p>}
          </div>
          <p className="flex shrink-0 items-center gap-3">
            © {new Date().getFullYear()} {c.empresa.nome}. {c.rodape.direitos}
            <Link href="/restrito" aria-label="Área restrita" className="text-texto-suave/50 hover:text-ouro">
              <Lock className="size-3.5" strokeWidth={1.5} />
            </Link>
          </p>
        </div>
      </div>
    </footer>
  );
}
