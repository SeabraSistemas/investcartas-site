"use client";

import type { ComponentProps } from "react";
import { useConteudo } from "@/components/conteudo-contexto";
import { linkWhatsApp, WHATSAPP } from "@/content/site";

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
    /** Conversão do Google Ads, escrita pela `GoogleTag`. */
    conversaoAds?: string;
  }
}

/** Avisa o Google (Analytics e Ads) de um contato. Sem as tags, não faz nada. */
export function registrarContato(meio: "whatsapp" | "formulario" | "telefone") {
  if (typeof window === "undefined" || !window.gtag) return;
  window.gtag("event", "generate_lead", { meio });
  if (window.conversaoAds) window.gtag("event", "conversion", { send_to: window.conversaoAds });
}

/** Link para o WhatsApp da empresa, com a mensagem já escrita e a conversão medida. */
export function LinkWhatsApp({
  mensagem,
  children,
  ...props
}: Omit<ComponentProps<"a">, "href"> & { mensagem?: string }) {
  const { empresa } = useConteudo();

  return (
    <a
      href={linkWhatsApp(empresa.telefone, mensagem ?? WHATSAPP.geral(empresa.nome))}
      target="_blank"
      rel="noopener noreferrer"
      onClick={() => registrarContato("whatsapp")}
      {...props}
    >
      {children}
    </a>
  );
}
