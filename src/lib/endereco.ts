/**
 * Endereço público do site, para sitemap, metadados e links dos e-mails.
 *
 * `SITE_URL` quando definido; senão o domínio principal que a própria Vercel
 * informa (passa a ser o domínio do cliente assim que ele o liga ao projeto).
 */
export function urlDoSite(): string {
  const bruto =
    process.env.SITE_URL ??
    (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : undefined) ??
    "http://localhost:3210";
  return bruto.replace(/\/$/, "");
}
