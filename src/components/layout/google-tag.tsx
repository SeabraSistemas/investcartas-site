import Script from "next/script";
import { configuracao } from "@/lib/configuracao";

/**
 * Google Analytics e Google Ads numa só tag. Os IDs vêm dos ajustes do site
 * (Primeiros passos) ou das variáveis NEXT_PUBLIC_GA_ID e
 * NEXT_PUBLIC_GOOGLE_ADS_ID. A conversão do Ads fica em `window.conversaoAds`
 * para o clique no WhatsApp e o formulário registrarem.
 */
export async function GoogleTag() {
  const { ga_id, ads_id, ads_conversao } = await configuracao();
  const ids = [ga_id, ads_id].filter(Boolean);
  if (ids.length === 0) return null;

  return (
    <>
      <Script src={`https://www.googletagmanager.com/gtag/js?id=${ids[0]}`} strategy="afterInteractive" />
      <Script id="google-tag" strategy="afterInteractive">
        {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());${ids
          .map((id) => `gtag('config',${JSON.stringify(id)});`)
          .join("")}window.conversaoAds=${JSON.stringify(ads_conversao)};`}
      </Script>
    </>
  );
}
