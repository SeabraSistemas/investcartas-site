"use server";

import { avisarContato } from "@/app/restrito/avisos";
import { ipDoPedido, minutosDeEspera, REGRA_CONTACTO_IP, registarFalha } from "@/lib/limite-tentativas";
import { supabase, supabaseConfigurado } from "@/lib/supabase";

export interface ResultadoContato {
  ok?: boolean;
  erro?: string;
}

/**
 * Formulário "Receber proposta". Grava o contato na tabela `leads` e avisa por
 * e-mail. Sem Supabase (site ainda em montagem), aceita e não grava.
 */
export async function enviarContatoAction(_anterior: ResultadoContato, dados: FormData): Promise<ResultadoContato> {
  // Campo invisível: gente não preenche, robô preenche.
  if (String(dados.get("site") ?? "")) return { ok: true };

  const nome = String(dados.get("nome") ?? "").trim().slice(0, 120);
  const telefone = String(dados.get("telefone") ?? "").replace(/[^\d+]/g, "").slice(0, 20);
  const objetivo = String(dados.get("objetivo") ?? "").trim().slice(0, 40) || null;
  const mensagem = String(dados.get("mensagem") ?? "").trim().slice(0, 1000) || null;
  const origem = String(dados.get("origem") ?? "").trim().slice(0, 120) || null;

  if (nome.length < 2) return { erro: "Informe o seu nome." };
  if (telefone.replace(/\D/g, "").length < 10) return { erro: "Informe o WhatsApp com DDD." };

  if (!supabaseConfigurado()) return { ok: true };

  // Cada envio conta: no máximo cinco por hora do mesmo endereço.
  const chave = `contato:ip:${await ipDoPedido()}`;
  if (await minutosDeEspera(chave)) return { erro: "Muitos envios seguidos. Fale com a gente pelo WhatsApp." };
  await registarFalha(chave, REGRA_CONTACTO_IP);

  const { error } = await supabase().from("leads").insert({ nome, telefone, objetivo, mensagem, origem });
  if (error) {
    console.error("[contato] não gravou:", error.message);
    return { erro: "Não foi possível enviar agora. Fale com a gente pelo WhatsApp." };
  }

  await avisarContato({ nome, telefone, objetivo, mensagem });
  return { ok: true };
}
