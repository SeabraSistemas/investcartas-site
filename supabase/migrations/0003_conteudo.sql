-- Conteúdo editável do site (/restrito/conteudo): uma linha por seção, com o
-- JSON que substitui o texto de origem de src/content/site.ts.
-- Sem esta migração o site mostra os textos de origem.

create table if not exists public.conteudo (
  secao          text primary key,
  valor          jsonb not null,
  atualizado_por text,
  atualizado_em  timestamptz not null default now()
);

alter table public.conteudo enable row level security;

-- Imagens enviadas pelo editor (foto principal). Leitura pública; só o
-- servidor grava.
insert into storage.buckets (id, name, public)
values ('conteudo', 'conteudo', true)
on conflict (id) do nothing;

notify pgrst, 'reload schema';
