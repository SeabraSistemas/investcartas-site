import type { Metadata } from "next";
import { urlDoSite } from "@/lib/endereco";
import { Montserrat, Playfair_Display } from "next/font/google";
import { Cabecalho } from "@/components/layout/cabecalho";
import { GoogleTag } from "@/components/layout/google-tag";
import { Rodape } from "@/components/layout/rodape";
import { WhatsAppFlutuante } from "@/components/layout/whatsapp-flutuante";
import { ProvedorConteudo } from "@/components/conteudo-contexto";
import { conteudoDoSite } from "@/lib/conteudo-dados";
import "./globals.css";

const fonteTitulo = Playfair_Display({ subsets: ["latin"], variable: "--fonte-titulo", display: "swap" });
const fonteUi = Montserrat({ subsets: ["latin"], variable: "--fonte-ui", display: "swap" });

const URL_SITE = urlDoSite();

export async function generateMetadata(): Promise<Metadata> {
  const { empresa, hero } = await conteudoDoSite();
  return {
    metadataBase: new URL(URL_SITE),
    title: {
      default: `${empresa.nome} | Cartas de crédito contempladas`,
      template: `%s | ${empresa.nome}`,
    },
    description: hero.texto,
    openGraph: {
      siteName: empresa.nome,
      locale: "pt_BR",
      type: "website",
      images: ["/marca/logo.jpg"],
    },
  };
}

export default async function LayoutRaiz({ children }: { children: React.ReactNode }) {
  const conteudo = await conteudoDoSite();

  return (
    <html lang="pt-BR" className={`${fonteTitulo.variable} ${fonteUi.variable}`}>
      <body className="flex min-h-svh flex-col">
        <ProvedorConteudo conteudo={conteudo}>
          <Cabecalho />
          <main className="flex-1">{children}</main>
          <Rodape />
          <WhatsAppFlutuante />
        </ProvedorConteudo>
        <GoogleTag />
      </body>
    </html>
  );
}
