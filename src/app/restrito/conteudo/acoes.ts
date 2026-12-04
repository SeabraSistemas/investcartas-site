"use server";

import { revalidatePath } from "next/cache";
import { CAMPOS_IMAGEM, ehSecao, type Valor } from "@/lib/conteudo";
import { guardarImagem, restaurarSecao, salvarSecao } from "@/lib/conteudo-dados";
import { exigirSessao } from "@/lib/sessao";

export interface ResultadoConteudo {
  erro?: string;
  aviso?: string;
  /** O que ficou gravado, para o editor acompanhar (ex.: o endereço da foto nova). */
  gravado?: Valor;
}

/** Grava uma seção do site. O que chega é encaixado na forma do original antes de gravar. */
export async function salvarConteudoAction(_anterior: ResultadoConteudo, dados: FormData): Promise<ResultadoConteudo> {
  try {
    const sessao = await exigirSessao();

    const secao = String(dados.get("secao") ?? "");
    if (!ehSecao(secao)) return { erro: "Seção inválida." };

    let valor: Record<string, unknown>;
    try {
      valor = JSON.parse(String(dados.get("valor") ?? "{}"));
    } catch {
      return { erro: "Não consegui ler o que foi enviado." };
    }

    // Imagens novas: sobem primeiro e o endereço entra no lugar do campo.
    for (const [nome, entrada] of dados.entries()) {
      if (!nome.startsWith("imagem:") || !(entrada instanceof File) || entrada.size === 0) continue;
      const campo = nome.slice("imagem:".length);
      if (!CAMPOS_IMAGEM.has(`${secao}.${campo}`)) continue;
      valor[campo] = await guardarImagem(entrada);
    }

    const gravado = await salvarSecao(secao, valor, sessao.nome);

    // O conteúdo aparece em todas as páginas (cabeçalho, rodapé, WhatsApp).
    revalidatePath("/", "layout");
    return { aviso: "Gravado.", gravado };
  } catch (erro) {
    return { erro: erro instanceof Error ? erro.message : "Algo deu errado." };
  }
}

export async function restaurarConteudoAction(dados: FormData): Promise<void> {
  await exigirSessao();
  const secao = String(dados.get("secao") ?? "");
  if (!ehSecao(secao)) return;

  await restaurarSecao(secao);
  revalidatePath("/", "layout");
}
