import type { NextConfig } from "next";


const nextConfig: NextConfig = {
  // A foto enviada pelo editor fica no Supabase e passa pelo otimizador de
  // imagens da hospedagem: cada tela recebe o tamanho de que precisa e o
  // Supabase só entrega o original uma vez (o tráfego de saída dele é o limite
  // do plano gratuito).
  images: {
    // Fixo: na Cloudflare o endereço do Supabase só existe depois da compilação.
    remotePatterns: [{ protocol: "https", hostname: "*.supabase.co", pathname: "/storage/v1/object/public/**" }],
    minimumCacheTTL: 2678400,
  },
  // Anexos dos chamados e a foto principal passam pela server action.
  experimental: {
    serverActions: { bodySizeLimit: "4mb" },
  },
};

export default nextConfig;

// Liga os recursos da Cloudflare (imagens, cache) no `next dev`.
import("@opennextjs/cloudflare").then((m) => m.initOpenNextCloudflareForDev());
