import "server-only";

import { CONTEUDO_PADRAO } from "@/content/site";
import { configuracao } from "@/lib/configuracao";
import { urlDoSite } from "@/lib/endereco";

/**
 * Envio de email pelo Resend, por `fetch` — sem dependência nova.
 *
 * Duas regras, como em `src/lib/supabase.ts` e `ifthenpay.ts`:
 *
 * 1. **Nunca lança.** Um email que falha não pode impedir um chamado de ser
 *    gravado, nem uma encomenda de ser criada. Devolve `false` e regista no log.
 * 2. **Sem chave, não faz nada** — o site publica na mesma.
 *
 * Remetente: enquanto o domínio o domínio próprio não estiver verificado no Resend, usa
 * `onboarding@resend.dev`, que só entrega ao email dono da conta Resend. Depois
 * de verificar o domínio, definir `EMAIL_REMETENTE` na Vercel
 * (ex.: `Invest Cartas <contato@dominio>`) — sem mexer no código.
 */

const REMETENTE_PREDEFINIDO = "Invest Cartas <onboarding@resend.dev>";

export interface Email {
  para: string | string[];
  assunto: string;
  /** Texto simples; as quebras de linha são preservadas. */
  texto: string;
  /** A versão bonita (HTML, de `email-modelo.ts`). Sem ela, o texto vai numa caixa simples. */
  html?: string;
  /** Resposta vai para aqui (ex.: o email da cliente, nos contactos). */
  responderPara?: string;
  /** Ficheiros anexos (ex.: a confirmação da compra em PDF). */
  anexos?: { nome: string; conteudo: Uint8Array }[];
}

/** Endereço público do site, para as ligações nos emails. Trocar na Vercel (`SITE_URL`) quando o domínio estiver ativo. */
export function urlSite(): string {
  return urlDoSite();
}

/**
 * Corre depois de a resposta ao browser/ifthenpay ter saído, para um email
 * lento não atrasar o checkout nem o callback. Fora de um pedido (scripts) o
 * `after` não existe — nesse caso espera-se pelo envio.
 */
export async function emSegundoPlano(tarefa: () => Promise<unknown>): Promise<void> {
  const protegida = () => tarefa().catch((erro) => console.error("[email] tarefa falhou:", erro));
  try {
    const { after } = await import("next/server");
    after(protegida);
  } catch {
    await protegida();
  }
}

export async function emailConfigurado(): Promise<boolean> {
  return Boolean((await configuracao()).resend_chave);
}

function escapar(texto: string): string {
  return texto.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

export async function enviarEmail({ para, assunto, texto, html, responderPara, anexos }: Email): Promise<boolean> {
  const chave = (await configuracao()).resend_chave;
  if (!chave) return false;

  try {
    const resposta = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${chave}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: process.env.EMAIL_REMETENTE ?? REMETENTE_PREDEFINIDO,
        to: Array.isArray(para) ? para : [para],
        subject: assunto,
        text: texto,
        html: html ?? `<div style="font-family:system-ui,sans-serif;font-size:15px;line-height:1.5;white-space:pre-wrap">${escapar(texto)}</div>`,
        // Quem responde a um email da loja fala com a Invest Cartas: um remetente a
        // que não se pode responder pesa nos filtros do Hotmail e do Outlook.
        reply_to: responderPara ?? CONTEUDO_PADRAO.empresa.email,
        ...(anexos?.length
          ? { attachments: anexos.map((a) => ({ filename: a.nome, content: Buffer.from(a.conteudo).toString("base64") })) }
          : {}),
      }),
      signal: AbortSignal.timeout(8000),
    });

    if (!resposta.ok) {
      console.error(`[email] Resend recusou (${resposta.status}):`, await resposta.text());
      return false;
    }
    return true;
  } catch (erro) {
    console.error("[email] falhou:", erro);
    return false;
  }
}
