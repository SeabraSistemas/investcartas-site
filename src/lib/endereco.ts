import { headers } from "next/headers";

/**
 * Endereço público do site, para sitemap e metadados.
 *
 * `SITE_URL` quando definido; senão o endereço pelo qual o site foi aberto.
 * Assim vale sem configuração nenhuma: primeiro o .workers.dev da Cloudflare,
 * depois o domínio do cliente, assim que ele o liga ao site.
 */
export async function urlDoSite(): Promise<string> {
  if (process.env.SITE_URL) return process.env.SITE_URL.replace(/\/$/, "");

  const cabecalhos = await headers();
  const host = cabecalhos.get("x-forwarded-host") ?? cabecalhos.get("host");
  if (!host) return "http://localhost:3210";
  const local = host.startsWith("localhost") || host.startsWith("127.");
  const protocolo = cabecalhos.get("x-forwarded-proto") ?? (local ? "http" : "https");
  return `${protocolo}://${host}`;
}
