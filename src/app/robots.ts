import type { MetadataRoute } from "next";

import { urlDoSite } from "@/lib/endereco";

/**
 * Enquanto o site estiver num endereço provisório (SITE_PROVISORIO=1), nada é
 * indexado: o Google só deve conhecer o domínio definitivo.
 */
export default async function robots(): Promise<MetadataRoute.Robots> {
  if (process.env.SITE_PROVISORIO === "1") {
    return { rules: [{ userAgent: "*", disallow: "/" }] };
  }

  return {
    rules: [{ userAgent: "*", allow: "/", disallow: "/restrito" }],
    sitemap: `${await urlDoSite()}/sitemap.xml`,
  };
}
