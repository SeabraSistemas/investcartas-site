-- Primeiros passos (/restrito/implantacao): uma linha por passo.
-- A coluna `segredo` guarda as chaves que o cliente cola (Vercel, Resend) até
-- o admin usá-las e apagá-las. Acesso só pelo servidor, com a service role:
-- RLS ligada e sem políticas.

create table if not exists public.implantacao (
  passo           text primary key,
  estado          text not null default 'pendente'
                    check (estado in ('pendente', 'feito', 'dispensado')),
  valor           text not null default '',
  detalhe         text not null default '',
  segredo         text,
  liberado        boolean not null default false,
  atualizado_por  text,
  atualizado_em   timestamptz not null default now()
);

alter table public.implantacao enable row level security;

notify pgrst, 'reload schema';
