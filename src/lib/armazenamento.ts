import "server-only";

import { supabase } from "./supabase";

/**
 * Upload de imagens para um bucket do Supabase Storage.
 *
 * Partilhado entre a central de chamados (bucket `chamados`, anexos de
 * capturas de tela) e o backoffice do catálogo (bucket `produtos`,
 * fotografias de produto) — mesma validação, mesmo padrão de nome
 * aleatório, só o bucket muda.
 */
export async function carregarImagens(
  bucket: string,
  arquivos: File[],
  { max = 5, maxBytes = 5 * 1024 * 1024 }: { max?: number; maxBytes?: number } = {},
): Promise<string[]> {
  const validos = arquivos.filter((f) => f.size > 0).slice(0, max);
  const urls: string[] = [];

  for (const arquivo of validos) {
    if (!arquivo.type.startsWith("image/")) {
      throw new Error(`"${arquivo.name}" não é uma imagem.`);
    }
    if (arquivo.size > maxBytes) {
      throw new Error(`"${arquivo.name}" passa dos ${Math.round(maxBytes / (1024 * 1024))} MB.`);
    }

    const extensao = arquivo.name.split(".").pop()?.toLowerCase() ?? "png";
    const caminho = `${crypto.randomUUID()}.${extensao}`;

    const { error } = await supabase()
      .storage.from(bucket)
      // Nome único por envio: o arquivo nunca muda, pode ficar um ano em cache.
      .upload(caminho, arquivo, { contentType: arquivo.type, upsert: false, cacheControl: "31536000" });

    if (error) throw new Error(`Falhou o envio de "${arquivo.name}": ${error.message}`);

    const { data } = supabase().storage.from(bucket).getPublicUrl(caminho);
    urls.push(data.publicUrl);
  }

  return urls;
}
