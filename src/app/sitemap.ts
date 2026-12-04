import type { MetadataRoute } from "next";

import { urlDoSite } from "@/lib/endereco";

const URL_SITE = urlDoSite();

export default function sitemap(): MetadataRoute.Sitemap {
  return ["", "/cartas", "/privacidade"].map((rota) => ({ url: `${URL_SITE}${rota}`, changeFrequency: "daily" }));
}
