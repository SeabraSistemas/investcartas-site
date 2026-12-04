import "server-only";

import { CARTAS_EXEMPLO } from "@/data/cartas-exemplo";
import type { Carta } from "@/lib/cartas";
import { supabase, supabaseConfigurado } from "@/lib/supabase";

/**
 * Leitura das cartas. Único ponto por onde a vitrine recebe dados: sem
 * Supabase, devolve as cartas de exemplo; com Supabase, só a tabela `cartas`.
 */

const COLUNAS = "codigo,tipo,administradora,credito,entrada,parcelas,parcela_valor,saldo_devedor,status,destaque";

export interface Vitrine {
  cartas: Carta[];
  /** `true` enquanto a base não está ligada: a página avisa que são exemplos. */
  exemplo: boolean;
}

/** Cartas que aparecem no site: disponíveis e reservadas. Vendidas saem. */
export async function lerVitrine(): Promise<Vitrine> {
  if (!supabaseConfigurado()) return { cartas: CARTAS_EXEMPLO, exemplo: true };

  const { data, error } = await supabase()
    .from("cartas")
    .select(COLUNAS)
    .neq("status", "vendida")
    .order("credito", { ascending: false })
    .limit(5000);

  if (error) {
    // Uma falha da base não derruba a página inicial: mostra a vitrine vazia.
    console.error("[cartas] leitura falhou:", error.message);
    return { cartas: [], exemplo: false };
  }
  return { cartas: (data ?? []) as Carta[], exemplo: false };
}

/** Todas, para o painel. Quem chama já validou a sessão. */
export async function lerTodasAsCartas(): Promise<Carta[]> {
  const { data, error } = await supabase()
    .from("cartas")
    .select(COLUNAS)
    .order("criado_em", { ascending: false })
    .limit(5000);

  if (error) throw new Error(`Não consegui ler as cartas: ${error.message}`);
  return (data ?? []) as Carta[];
}

export interface Lead {
  id: string;
  nome: string;
  telefone: string;
  objetivo: string | null;
  mensagem: string | null;
  codigo_carta: string | null;
  origem: string | null;
  atendido: boolean;
  criado_em: string;
}

export async function lerLeads(): Promise<Lead[]> {
  const { data, error } = await supabase()
    .from("leads")
    .select("*")
    .order("criado_em", { ascending: false })
    .limit(500);

  if (error) throw new Error(`Não consegui ler os contatos: ${error.message}`);
  return (data ?? []) as Lead[];
}
