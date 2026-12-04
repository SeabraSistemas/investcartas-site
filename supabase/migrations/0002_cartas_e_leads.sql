-- Cartas contempladas (a vitrine do site) e contatos recebidos pelo formulário.
-- Acesso só pelo servidor, com a service role: RLS ligada e sem políticas.

create table if not exists public.cartas (
  codigo          text primary key,

  tipo            text not null
                    check (tipo in ('imovel', 'auto', 'moto', 'pesado')),
  administradora  text not null,

  -- Dinheiro em centavos, sempre inteiro.
  credito         bigint not null check (credito > 0),
  entrada         bigint not null check (entrada >= 0),
  parcelas        text not null default '',
  parcela_valor   bigint,
  saldo_devedor   bigint,

  status          text not null default 'disponivel'
                    check (status in ('disponivel', 'reservada', 'vendida')),
  destaque        boolean not null default false,

  criado_em       timestamptz not null default now(),
  atualizado_em   timestamptz not null default now()
);

create or replace function public.tg_cartas_atualizar_data() returns trigger
language plpgsql as $$
begin
  new.atualizado_em := now();
  return new;
end
$$;

drop trigger if exists trg_cartas_atualizado_em on public.cartas;
create trigger trg_cartas_atualizado_em
before update on public.cartas
for each row execute function public.tg_cartas_atualizar_data();

create index if not exists idx_cartas_status on public.cartas (status);
create index if not exists idx_cartas_credito_desc on public.cartas (credito desc);

alter table public.cartas enable row level security;


create table if not exists public.leads (
  id            text primary key
                  default substring(replace(gen_random_uuid()::text, '-', ''), 1, 8),
  nome          text not null,
  telefone      text not null,
  objetivo      text,
  mensagem      text,
  codigo_carta  text,
  -- De onde veio a visita (utm_source / utm_campaign), para medir os anúncios.
  origem        text,
  atendido      boolean not null default false,
  criado_em     timestamptz not null default now()
);

create index if not exists idx_leads_criado_em_desc on public.leads (criado_em desc);

alter table public.leads enable row level security;

notify pgrst, 'reload schema';
