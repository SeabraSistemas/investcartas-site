-- Ajustes do site guardados no banco (ID do Analytics, chave do Resend,
-- conversão do Google Ads), para ninguém precisar mexer nas variáveis da
-- Vercel do cliente. Acesso só pelo servidor, com a service role.

create table if not exists public.configuracao (
  chave          text primary key,
  valor          text not null default '',
  atualizado_em  timestamptz not null default now()
);

alter table public.configuracao enable row level security;

notify pgrst, 'reload schema';
