import "server-only";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * Cliente Supabase do lado do servidor.
 *
 * Duas regras que este arquivo existe para garantir:
 *
 * 1. **Nunca lançar no import.** O cliente é criado à chamada, não ao carregar
 *    o módulo. Se lançasse no topo, o build da Vercel falhava enquanto as
 *    chaves não estivessem configuradas — e o site inteiro deixava de publicar
 *    por causa de uma área restrita que nem toda a gente usa.
 *
 * 2. **A chave de serviço nunca chega ao browser.** O `server-only` no topo faz
 *    o build falhar em voz alta se algum componente de cliente importar isto
 *    por engano. É a diferença entre um erro de compilação e uma chave de
 *    administração publicada no JavaScript da página.
 */

/** A integração Supabase da Vercel cria estas variáveis; os nomes variam entre versões. */
function urlBanco(): string | undefined {
  return process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL;
}

function chaveBanco(): string | undefined {
  return process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.SUPABASE_SECRET_KEY;
}

export function supabaseConfigurado(): boolean {
  return Boolean(urlBanco() && chaveBanco());
}

/**
 * O Supabase recusa, de vez em quando e por instantes, pedidos perfeitamente
 * válidos com `JWT issued at future`: a porta de entrada deles gera uma
 * credencial interna e, se os relógios dos servidores deles se desencontram,
 * o seguinte considera-a "do futuro". Já derrubou um build, um teste e um
 * pedido de uma página (um 500 a uma visitante).
 *
 * O pedido é recusado **antes** de fazer qualquer coisa, por isso repeti-lo é
 * seguro — até numa escrita. Repete-se só este erro, poucas vezes e com pausa;
 * qualquer outra resposta passa tal como veio.
 */
const TENTATIVAS_RELOGIO = 5;
const PAUSA_RELOGIO_MS = 300;

export async function fetchResistente(entrada: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  for (let tentativa = 1; ; tentativa++) {
    const resposta = await fetch(entrada, init);
    if (resposta.ok || tentativa >= TENTATIVAS_RELOGIO) return resposta;

    const corpo = await resposta.clone().text().catch(() => "");
    if (!/JWT issued at future/i.test(corpo)) return resposta;

    await new Promise((resolver) => setTimeout(resolver, PAUSA_RELOGIO_MS * tentativa));
  }
}

let cliente: SupabaseClient | null = null;

export function supabase(): SupabaseClient {
  if (cliente) return cliente;

  const url = urlBanco();
  const chave = chaveBanco();

  if (!url || !chave) {
    throw new Error(
      "Supabase por configurar. Defina NEXT_PUBLIC_SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY. Ver docs/chamados.md.",
    );
  }

  // A área restrita corre inteiramente no servidor e valida o acesso antes de
  // tocar na base, por isso usa a service role e dispensa RLS e sessões do
  // Supabase — o mesmo modelo do sistema da Elmate.
  cliente = createClient(url, chave, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: fetchResistente },
  });

  return cliente;
}

/** Bucket do Supabase Storage onde ficam os anexos dos chamados. */
export const BUCKET_ANEXOS = "chamados";
