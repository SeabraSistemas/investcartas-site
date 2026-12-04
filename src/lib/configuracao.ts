import "server-only";

import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { cache } from "react";
import { supabase, supabaseConfigurado } from "@/lib/supabase";

/**
 * Ajustes do site guardados no banco (migração 0005), para nada depender das
 * variáveis da Vercel do cliente. Variável de ambiente, quando existe, vale
 * por cima. Sem Supabase e fora de produção: `.local/configuracao.json`.
 */

export const CHAVES_CONFIGURACAO = [
  "ga_id",
  "ads_id",
  "ads_conversao",
  "resend_chave",
  "seabra_email",
  "seabra_github",
] as const;
export type ChaveConfiguracao = (typeof CHAVES_CONFIGURACAO)[number];

const VARIAVEL: Record<ChaveConfiguracao, string> = {
  ga_id: "NEXT_PUBLIC_GA_ID",
  ads_id: "NEXT_PUBLIC_GOOGLE_ADS_ID",
  ads_conversao: "NEXT_PUBLIC_GOOGLE_ADS_CONVERSAO",
  resend_chave: "RESEND_API_KEY",
  seabra_email: "SEABRA_EMAIL_CONVITES",
  seabra_github: "SEABRA_GITHUB",
};

const ARQUIVO_LOCAL = path.join(process.cwd(), ".local", "configuracao.json");

type Configuracao = Record<ChaveConfiguracao, string>;

function modoLocal(): boolean {
  return !supabaseConfigurado() && process.env.NODE_ENV !== "production";
}

async function lerGuardado(): Promise<Partial<Configuracao>> {
  if (modoLocal()) {
    try {
      return JSON.parse(await readFile(ARQUIVO_LOCAL, "utf8")) as Partial<Configuracao>;
    } catch {
      return {};
    }
  }
  if (!supabaseConfigurado()) return {};

  const { data, error } = await supabase().from("configuracao").select("chave,valor");
  if (error) {
    // Tabela por criar: o site segue sem os ajustes.
    console.error("[configuracao] leitura falhou:", error.message);
    return {};
  }
  return Object.fromEntries((data ?? []).map((linha) => [linha.chave, linha.valor])) as Partial<Configuracao>;
}

/** Os ajustes em uso. Uma leitura por pedido. */
export const configuracao = cache(async (): Promise<Configuracao> => {
  const guardado = await lerGuardado();
  const resultado = {} as Configuracao;
  for (const chave of CHAVES_CONFIGURACAO) resultado[chave] = process.env[VARIAVEL[chave]] || guardado[chave] || "";
  return resultado;
});

export async function gravarConfiguracao(mudanca: Partial<Configuracao>): Promise<void> {
  if (modoLocal()) {
    const guardado = await lerGuardado();
    await mkdir(path.dirname(ARQUIVO_LOCAL), { recursive: true });
    await writeFile(ARQUIVO_LOCAL, JSON.stringify({ ...guardado, ...mudanca }, null, 2));
    return;
  }

  const linhas = Object.entries(mudanca).map(([chave, valor]) => ({
    chave,
    valor: valor ?? "",
    atualizado_em: new Date().toISOString(),
  }));
  const { error } = await supabase().from("configuracao").upsert(linhas);
  if (error) throw new Error(`Não consegui gravar o ajuste: ${error.message}`);
}
