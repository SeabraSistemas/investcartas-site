import "server-only";

import { headers } from "next/headers";
import { supabase } from "@/lib/supabase";

/**
 * Limite de tentativas falhadas, para travar quem anda a adivinhar
 * senhas (login da área restrita) ou emails de encomendas
 * (`/acompanhar`).
 *
 * Guarda as falhas na tabela `tentativas_acesso` (migração 0010) — numa
 * plataforma sem estado, como a Vercel, um contador em memória perdia-se a
 * cada pedido. Cada chave tem uma janela: ao fim de `maximo` falhas dentro
 * dela, fica bloqueada durante `bloqueioMin` minutos.
 *
 * **Falha para o lado de deixar entrar.** Se a tabela não existir (migração por
 * correr) ou a base estiver em baixo, ninguém fica bloqueado: um travão que
 * avaria não pode trancar a Invest Cartas fora da loja.
 */

export interface Regra {
  maximo: number;
  janelaMin: number;
  bloqueioMin: number;
}

/** Login da área restrita: por IP, e por utilizador (mais folgado, para ninguém ser trancado de fora por um estranho). */
export const REGRA_LOGIN_IP: Regra = { maximo: 6, janelaMin: 15, bloqueioMin: 15 };
export const REGRA_LOGIN_UTILIZADOR: Regra = { maximo: 20, janelaMin: 60, bloqueioMin: 15 };
/** Procura de encomendas por número + email. */
export const REGRA_ACOMPANHAR_IP: Regra = { maximo: 10, janelaMin: 15, bloqueioMin: 15 };
/**
 * Formulário de contactos: conta **cada mensagem enviada** (não só as falhas),
 * porque cada uma vira um email — e um aviso no Telegram da Invest Cartas. Cinco por
 * hora chega a quem tem mesmo o que dizer.
 */
export const REGRA_CONTACTO_IP: Regra = { maximo: 5, janelaMin: 60, bloqueioMin: 60 };

export async function ipDoPedido(): Promise<string> {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "desconhecido";
}

interface Linha {
  chave: string;
  tentativas: number;
  janela_inicio: string;
  bloqueado_ate: string | null;
}

async function ler(chave: string): Promise<Linha | null> {
  const { data, error } = await supabase().from("tentativas_acesso").select("*").eq("chave", chave).maybeSingle();
  if (error) throw error;
  return data as Linha | null;
}

/** Minutos que faltam para a chave poder tentar outra vez, ou `null` se não está bloqueada. */
export async function minutosDeEspera(...chaves: string[]): Promise<number | null> {
  try {
    const agora = Date.now();
    let espera = 0;
    for (const chave of chaves) {
      const linha = await ler(chave);
      const ate = linha?.bloqueado_ate ? new Date(linha.bloqueado_ate).getTime() : 0;
      if (ate > agora) espera = Math.max(espera, Math.ceil((ate - agora) / 60_000));
    }
    return espera > 0 ? espera : null;
  } catch (erro) {
    console.error("[limite] não consegui ler as tentativas — a deixar passar:", erro);
    return null;
  }
}

export async function registarFalha(chave: string, regra: Regra): Promise<void> {
  try {
    const agora = new Date();
    const linha = await ler(chave);
    const janelaAtiva =
      linha && new Date(linha.janela_inicio).getTime() + regra.janelaMin * 60_000 > agora.getTime();

    const tentativas = janelaAtiva ? linha.tentativas + 1 : 1;
    const bloquear = tentativas >= regra.maximo;

    const { error } = await supabase()
      .from("tentativas_acesso")
      .upsert({
        chave,
        tentativas: bloquear ? 0 : tentativas, // depois de bloquear recomeça a contar
        janela_inicio: janelaAtiva ? linha.janela_inicio : agora.toISOString(),
        bloqueado_ate: bloquear ? new Date(agora.getTime() + regra.bloqueioMin * 60_000).toISOString() : null,
      });
    if (error) throw error;
  } catch (erro) {
    console.error("[limite] não consegui registar a falha:", erro);
  }
}

/** Um acesso bem-sucedido limpa as falhas dessas chaves. */
export async function limparFalhas(...chaves: string[]): Promise<void> {
  try {
    await supabase().from("tentativas_acesso").delete().in("chave", chaves);
  } catch (erro) {
    console.error("[limite] não consegui limpar as falhas:", erro);
  }
}
