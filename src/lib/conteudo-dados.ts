import "server-only";

import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { cache } from "react";
import { CONTEUDO_PADRAO, type Conteudo, type Secao } from "@/content/site";
import { combinar, montarConteudo, type Valor } from "@/lib/conteudo";
import { supabase, supabaseConfigurado } from "@/lib/supabase";

/**
 * Onde o conteúdo editado fica guardado.
 *
 * - Com Supabase: tabela `conteudo` (uma linha por seção) e bucket `conteudo`
 *   para as imagens (migração 0003).
 * - Sem Supabase, só fora de produção: `.local/conteudo.json` e
 *   `public/local/`, para a edição funcionar no computador antes de a conta
 *   do cliente existir. Em produção sem Supabase o site mostra o original.
 */

const ARQUIVO_LOCAL = path.join(process.cwd(), ".local", "conteudo.json");
const PASTA_IMAGENS_LOCAL = path.join(process.cwd(), "public", "local");
export const BUCKET_CONTEUDO = "conteudo";

type Salvos = Partial<Record<Secao, unknown>>;

function modoLocal(): boolean {
  return !supabaseConfigurado() && process.env.NODE_ENV !== "production";
}

/** `true` quando há onde gravar: o painel só abre o editor nesse caso. */
export function conteudoEditavel(): boolean {
  return supabaseConfigurado() || modoLocal();
}

async function lerLocal(): Promise<Salvos> {
  try {
    return JSON.parse(await readFile(ARQUIVO_LOCAL, "utf8")) as Salvos;
  } catch {
    return {};
  }
}

async function lerSalvos(): Promise<Salvos> {
  if (modoLocal()) return lerLocal();
  if (!supabaseConfigurado()) return {};

  const { data, error } = await supabase().from("conteudo").select("secao,valor");
  if (error) {
    // Tabela por criar ou base fora do ar: o site mostra o texto de origem.
    console.error("[conteudo] leitura falhou:", error.message);
    return {};
  }

  const salvos: Salvos = {};
  for (const linha of data ?? []) salvos[linha.secao as Secao] = linha.valor;
  return salvos;
}

/** O conteúdo em uso no site. Uma leitura por pedido, por mais componentes que o chamem. */
export const conteudoDoSite = cache(async (): Promise<Conteudo> => montarConteudo(await lerSalvos()));

/** Seções que já foram editadas, para o painel mostrar "Restaurar o original". */
export async function secoesEditadas(): Promise<Secao[]> {
  return Object.keys(await lerSalvos()) as Secao[];
}

/** Grava a seção e devolve o que ficou gravado (já encaixado na forma do original). */
export async function salvarSecao(secao: Secao, valor: unknown, autor: string): Promise<Valor> {
  // Passa sempre pela forma do original: nada fora dela chega à base.
  const limpo = combinar(CONTEUDO_PADRAO[secao] as Valor, valor);

  if (modoLocal()) {
    const salvos = await lerLocal();
    salvos[secao] = limpo;
    await mkdir(path.dirname(ARQUIVO_LOCAL), { recursive: true });
    await writeFile(ARQUIVO_LOCAL, JSON.stringify(salvos, null, 2));
    return limpo;
  }

  const { error } = await supabase()
    .from("conteudo")
    .upsert({ secao, valor: limpo, atualizado_por: autor, atualizado_em: new Date().toISOString() });
  if (error) throw new Error(`Não consegui gravar: ${error.message}`);
  return limpo;
}

export async function restaurarSecao(secao: Secao): Promise<void> {
  if (modoLocal()) {
    const salvos = await lerLocal();
    delete salvos[secao];
    await mkdir(path.dirname(ARQUIVO_LOCAL), { recursive: true });
    await writeFile(ARQUIVO_LOCAL, JSON.stringify(salvos, null, 2));
    return;
  }

  const { error } = await supabase().from("conteudo").delete().eq("secao", secao);
  if (error) throw new Error(`Não consegui restaurar: ${error.message}`);
}

const EXTENSOES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
const MAX_IMAGEM = 3.5 * 1024 * 1024;

/** Guarda uma imagem enviada pelo editor e devolve o endereço para pôr no conteúdo. */
export async function guardarImagem(arquivo: File): Promise<string> {
  const extensao = EXTENSOES[arquivo.type];
  if (!extensao) throw new Error("A imagem precisa ser JPG, PNG ou WebP.");
  if (arquivo.size > MAX_IMAGEM) throw new Error("A imagem passa de 3,5 MB.");

  const nome = `${crypto.randomUUID()}.${extensao}`;

  if (modoLocal()) {
    await mkdir(PASTA_IMAGENS_LOCAL, { recursive: true });
    await writeFile(path.join(PASTA_IMAGENS_LOCAL, nome), Buffer.from(await arquivo.arrayBuffer()));
    return `/local/${nome}`;
  }

  const { error } = await supabase()
    .storage.from(BUCKET_CONTEUDO)
    .upload(nome, arquivo, { contentType: arquivo.type, upsert: false, cacheControl: "31536000" });
  if (error) throw new Error(`Falhou o envio da imagem: ${error.message}`);

  return supabase().storage.from(BUCKET_CONTEUDO).getPublicUrl(nome).data.publicUrl;
}
