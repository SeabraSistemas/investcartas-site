import type { MetadataRoute } from "next";

import { urlDoSite } from "@/lib/endereco";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const URL_SITE = await urlDoSite();
  return ["", "/cartas", "/privacidade"].map((rota) => ({ url: `${URL_SITE}${rota}`, changeFrequency: "daily" }));
}
