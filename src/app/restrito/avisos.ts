import "server-only";

import { headers } from "next/headers";
import { configuracao } from "@/lib/configuracao";
import { enviarEmail } from "@/lib/email";
import type { Estado, Papel } from "@/lib/chamados";

/**
 * Avisos por email da central de chamados.
 *
 * Quem faz a ação avisa o outro lado: a cliente abre/comenta → avisa o admin;
 * o admin move/comenta → avisa a cliente. Os emails vivem aqui (servidor) e não
 * em `src/lib/chamados.ts`, que o browser também importa.
 * O do admin é o e-mail dos convites (tabela `configuracao`). Sobrescrevíveis
 * por CHAMADOS_EMAIL_ADMIN e CHAMADOS_EMAIL_CLIENTE.
 */
async function emailDoPapel(papel: Papel): Promise<string> {
  if (papel === "admin") return process.env.CHAMADOS_EMAIL_ADMIN ?? (await configuracao()).seabra_email;
  return process.env.CHAMADOS_EMAIL_CLIENTE ?? "invest.cartas@gmail.com";
}

async function ligacao(): Promise<string> {
  const origem = (await headers()).get("origin") ?? "http://localhost:3210";
  return `${origem}/restrito`;
}

function cortar(texto: string, max = 600): string {
  return texto.length > max ? `${texto.slice(0, max)}…` : texto;
}

/** Avisa o lado oposto ao de quem agiu. Nunca lança — ver `enviarEmail`. */
export async function avisarChamado(opcoes: {
  autor: { nome: string; papel: Papel };
  evento: string;
  titulo: string;
  corpo?: string | null;
  /** Estado para onde o chamado foi movido, quando o aviso é de uma transição. */
  para?: Estado;
}) {
  const destino = await emailDoPapel(opcoes.autor.papel === "admin" ? "cliente" : "admin");
  const link = await ligacao();

  await enviarEmail({
    para: destino,
    assunto: `[Invest Cartas] ${opcoes.evento}: ${opcoes.titulo}`,
    texto: [
      `${opcoes.autor.nome} — ${opcoes.evento.toLowerCase()}`,
      `Chamado: ${opcoes.titulo}`,
      opcoes.corpo ? `\n${cortar(opcoes.corpo)}` : "",
      `\nAbrir: ${link}`,
    ]
      .filter(Boolean)
      .join("\n"),
  });
}

/** Novo contato pelo formulário do site: avisa a Invest Cartas por e-mail. */
export async function avisarContato(contato: {
  nome: string;
  telefone: string;
  objetivo: string | null;
  mensagem: string | null;
}) {
  await enviarEmail({
    para: await emailDoPapel("cliente"),
    assunto: `[Invest Cartas] Novo contato: ${contato.nome}`,
    texto: [
      `Nome: ${contato.nome}`,
      `WhatsApp: ${contato.telefone}`,
      contato.objetivo ? `Procura: ${contato.objetivo}` : "",
      contato.mensagem ? `\n${cortar(contato.mensagem)}` : "",
      `\nAbrir: ${(await ligacao()).replace(/\/restrito$/, "/restrito/leads")}`,
    ]
      .filter(Boolean)
      .join("\n"),
  });
}

/** Um dos primeiros passos foi concluído pelo cliente: avisa o admin. */
export async function avisarPasso(passo: { titulo: string; valor: string; detalhe: string }) {
  await enviarEmail({
    para: await emailDoPapel("admin"),
    assunto: `[Invest Cartas] Passo concluído: ${passo.titulo}`,
    texto: [
      `Passo: ${passo.titulo}`,
      passo.valor ? `Informado: ${passo.valor}` : "",
      passo.detalhe,
      `\nAbrir: ${(await ligacao()).replace(/\/restrito$/, "/restrito/implantacao")}`,
    ]
      .filter(Boolean)
      .join("\n"),
  });
}
