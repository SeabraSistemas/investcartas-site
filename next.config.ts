import type { NextConfig } from "next";

const SUPABASE = process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL;

const nextConfig: NextConfig = {
  // A foto enviada pelo editor fica no Supabase e passa pelo otimizador da
  // Vercel: cada tela recebe o tamanho de que precisa e o Supabase só entrega
  // o original uma vez (o tráfego de saída dele é o limite do plano gratuito).
  images: {
    remotePatterns: SUPABASE ? [new URL(`${SUPABASE}/storage/v1/object/public/**`)] : [],
    minimumCacheTTL: 2678400,
  },
  // As migrações rodam pelo próprio site (/api/preparar): vão junto no pacote.
  outputFileTracingIncludes: { "/api/preparar": ["./supabase/migrations/*.sql"] },
  // Anexos dos chamados e a foto principal passam pela server action.
  experimental: {
    serverActions: { bodySizeLimit: "4mb" },
  },
};

export default nextConfig;
