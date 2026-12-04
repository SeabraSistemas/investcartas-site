import "server-only";

import type { Chamado, Comentario } from "@/lib/chamados";
import { supabase } from "@/lib/supabase";

/**
 * Leituras da central de chamados.
 *
 * Separadas de `acoes.ts` de propósito: aquele arquivo tem `"use server"`, o
 * que transforma cada função exportada num endpoint invocável a partir do
 * browser. Ler o quadro é trabalho de um Server Component, não precisa dessa
 * exposição — e quanto menos superfície, melhor.
 *
 * Quem chama tem de ter validado a sessão antes. Ver `page.tsx`.
 */

export async function lerChamados(): Promise<Chamado[]> {
  const { data, error } = await supabase()
    .from("chamados")
    .select("*")
    .eq("ativo", true)
    .order("criado_em", { ascending: false });

  if (error) throw new Error(`Não consegui ler os chamados: ${error.message}`);
  return (data ?? []) as Chamado[];
}

/**
 * Todos os comentários de uma vez, agrupados por chamado.
 *
 * Uma consulta em vez de uma por cartão: são duas pessoas e umas dezenas de
 * pedidos, por isso trazer tudo custa menos do que a complexidade de carregar
 * a conversa só ao abrir o detalhe — e a janela abre instantânea.
 */
export async function lerComentarios(): Promise<Record<string, Comentario[]>> {
  const { data, error } = await supabase()
    .from("chamado_comentarios")
    .select("*")
    .order("criado_em", { ascending: true });

  if (error) throw new Error(`Não consegui ler os comentários: ${error.message}`);

  const agrupados: Record<string, Comentario[]> = {};
  for (const comentario of (data ?? []) as Comentario[]) {
    (agrupados[comentario.id_chamado] ??= []).push(comentario);
  }
  return agrupados;
}
