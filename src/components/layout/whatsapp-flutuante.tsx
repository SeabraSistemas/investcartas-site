import { MessageCircle } from "lucide-react";
import { LinkWhatsApp } from "./link-whatsapp";

export function WhatsAppFlutuante() {
  return (
    <LinkWhatsApp
      aria-label="Falar no WhatsApp"
      className="fixed bottom-5 right-5 z-40 grid size-14 place-items-center rounded-full bg-[#1faa59] text-white shadow-[0_8px_30px_rgba(0,0,0,0.5)] transition-transform hover:scale-105"
    >
      <MessageCircle className="size-6" strokeWidth={1.8} />
    </LinkWhatsApp>
  );
}
