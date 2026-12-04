"use server";

import { revalidatePath } from "next/cache";
import { ehStatusCarta, ehTipoCarta, lerPlanilha, lerReais, valorDaParcela } from "@/lib/cartas";
import { exigirSessao } from "@/lib/sessao";
import { supabase } from "@/lib/supabase";

export interface ResultadoCartas {
  erro?: string;
  aviso?: string;
}

function renovarVitrine() {
  revalidatePath("/");
  revalidatePath("/cartas");
  revalidatePath("/restrito/cartas");
}

function mensagem(erro: unknown): string {
  return erro instanceof Error ? erro.message : "Algo deu errado.";
}

/** Cria ou atualiza uma carta (a chave é o código). */
export async function salvarCartaAction(_anterior: ResultadoCartas, dados: FormData): Promise<ResultadoCartas> {
  try {
    await exigirSessao();

    const codigo = String(dados.get("codigo") ?? "").trim().toUpperCase();
    const tipo = String(dados.get("tipo") ?? "");
    const administradora = String(dados.get("administradora") ?? "").trim();
    const credito = lerReais(String(dados.get("credito") ?? ""));
    const entrada = lerReais(String(dados.get("entrada") ?? ""));
    const parcelas = String(dados.get("parcelas") ?? "").trim();

    if (!codigo || !administradora) return { erro: "Código e administradora são obrigatórios." };
    if (!ehTipoCarta(tipo)) return { erro: "Tipo inválido." };
    if (!credito) return { erro: "Informe o crédito." };
    if (entrada === null) return { erro: "Informe a entrada." };

    const { error } = await supabase()
      .from("cartas")
      .upsert({
        codigo,
        tipo,
        administradora,
        credito,
        entrada,
        parcelas,
        parcela_valor: valorDaParcela(parcelas),
        saldo_devedor: lerReais(String(dados.get("saldo_devedor") ?? "")),
        destaque: dados.get("destaque") === "on",
      });

    if (error) return { erro: `Não consegui gravar: ${error.message}` };

    renovarVitrine();
    return { aviso: `Carta ${codigo} gravada.` };
  } catch (erro) {
    return { erro: mensagem(erro) };
  }
}

/** Várias cartas de uma vez, coladas da planilha. */
export async function importarCartasAction(_anterior: ResultadoCartas, dados: FormData): Promise<ResultadoCartas> {
  try {
    await exigirSessao();

    const { cartas, erros } = lerPlanilha(String(dados.get("planilha") ?? ""));
    if (cartas.length === 0) return { erro: erros[0] ?? "Nenhuma linha para importar." };

    const { error } = await supabase().from("cartas").upsert(cartas);
    if (error) return { erro: `Não consegui importar: ${error.message}` };

    renovarVitrine();
    const recusadas = erros.length ? ` ${erros.length} recusada(s): ${erros.slice(0, 3).join(" ")}` : "";
    return { aviso: `${cartas.length} carta(s) importada(s).${recusadas}` };
  } catch (erro) {
    return { erro: mensagem(erro) };
  }
}

export async function mudarStatusAction(dados: FormData): Promise<void> {
  await exigirSessao();
  const codigo = String(dados.get("codigo") ?? "");
  const status = String(dados.get("status") ?? "");
  if (!codigo || !ehStatusCarta(status)) return;

  const { error } = await supabase().from("cartas").update({ status }).eq("codigo", codigo);
  if (error) throw new Error(`Não consegui mudar o status: ${error.message}`);
  renovarVitrine();
}

export async function alternarDestaqueAction(dados: FormData): Promise<void> {
  await exigirSessao();
  const codigo = String(dados.get("codigo") ?? "");
  if (!codigo) return;

  const { error } = await supabase()
    .from("cartas")
    .update({ destaque: dados.get("destaque") === "sim" })
    .eq("codigo", codigo);
  if (error) throw new Error(`Não consegui mudar o destaque: ${error.message}`);
  renovarVitrine();
}

export async function apagarCartaAction(dados: FormData): Promise<void> {
  await exigirSessao();
  const codigo = String(dados.get("codigo") ?? "");
  if (!codigo) return;

  const { error } = await supabase().from("cartas").delete().eq("codigo", codigo);
  if (error) throw new Error(`Não consegui apagar: ${error.message}`);
  renovarVitrine();
}

export async function marcarAtendidoAction(dados: FormData): Promise<void> {
  await exigirSessao();
  const id = String(dados.get("id") ?? "");
  if (!id) return;

  const { error } = await supabase()
    .from("leads")
    .update({ atendido: dados.get("atendido") === "sim" })
    .eq("id", id);
  if (error) throw new Error(`Não consegui atualizar o contato: ${error.message}`);
  revalidatePath("/restrito/leads");
}
