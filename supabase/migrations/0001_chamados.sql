-- ============================================================================
-- Central de chamados da Invest Cartas
--
-- Onde a Invest Cartas regista o que quer mudar no site e acompanha o andamento.
-- Começa pelos ajustes estéticos do protótipo, mas o modelo serve para pedidos
-- de funcionalidade daqui para a frente — daí `tipo` não ser só correção.
--
-- O desenho segue o modelo da central de chamados da Elmate, adaptado: menos
-- campos (não há setores nem análise de conflito entre demandas em voo) e sem
-- dependência de tabela de usuários, porque aqui são duas pessoas e a
-- autenticação é feita por cookie assinado na aplicação (ver src/lib/sessao.ts).
--
-- Acesso: exclusivamente pelo servidor, com a service role, depois de a
-- aplicação validar a sessão. Por isso **não** há RLS — pelo mesmo motivo e com
-- a mesma consequência do sistema da Elmate: a chave de serviço nunca pode
-- chegar ao browser. Ver src/lib/supabase.ts.
-- ============================================================================

create table if not exists public.chamados (
  id           text primary key
                 default substring(replace(gen_random_uuid()::text, '-', ''), 1, 8),

  tipo         text not null default 'estetica'
                 check (tipo in ('estetica', 'funcionalidade', 'correcao')),

  titulo       text not null,
  descricao    text not null,

  -- Onde no site. Texto livre e não FK: tanto aceita "/produto/vestido-ipanema"
  -- como "cabeçalho em celular", e sobrevive a rotas que mudem de nome.
  pagina       text,

  prioridade   text not null default 'media'
                 check (prioridade in ('baixa', 'media', 'alta')),

  status       text not null default 'Aberto'
                 check (status in (
                   'Aberto',
                   'Em desenvolvimento',
                   'Aguardando validacao',
                   'Validado',
                   'Recusado'
                 )),

  -- Até 5 URLs públicas do Supabase Storage. Numa central de chamados sobre
  -- estética, a captura de tela vale mais do que a descrição.
  imagens      text[] not null default '{}'
                 check (array_length(imagens, 1) is null
                        or array_length(imagens, 1) <= 5),

  -- Quem abriu e quem validou. Nome em texto, não FK: são duas pessoas, e uma
  -- tabela de usuários para isto seria cerimónia sem retorno.
  criado_por   text not null,
  validado_por text,
  validado_em  timestamptz,

  ativo        boolean not null default true,   -- arquivar sem perder histórico
  criado_em    timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

create or replace function public.tg_chamados_atualizar_data() returns trigger
language plpgsql as $$
begin
  new.atualizado_em := now();
  return new;
end
$$;

drop trigger if exists trg_chamados_atualizado_em on public.chamados;
create trigger trg_chamados_atualizado_em
before update on public.chamados
for each row execute function public.tg_chamados_atualizar_data();

create index if not exists idx_chamados_status on public.chamados (status);
create index if not exists idx_chamados_criado_em_desc on public.chamados (criado_em desc);
create index if not exists idx_chamados_ativo on public.chamados (ativo) where ativo = true;

comment on table public.chamados is
  'Pedidos de ajuste ao site da Invest Cartas. Acesso só pelo servidor, com service role.';
comment on column public.chamados.pagina is
  'Onde no site — rota ou descrição livre do sítio. Texto, não FK.';
comment on column public.chamados.imagens is
  'Até 5 URLs públicas do bucket "chamados" do Supabase Storage.';

-- ============================================================================
-- Comentários e trilha de mudanças de estado, na mesma tabela.
--
-- Ficam juntos de propósito: quem abre um chamado quer ler uma conversa em
-- ordem, não cruzar duas listas. `kind` distingue o que a pessoa escreveu do
-- que o sistema registou.
-- ============================================================================

create table if not exists public.chamado_comentarios (
  id          text primary key
                default substring(replace(gen_random_uuid()::text, '-', ''), 1, 8),

  id_chamado  text not null references public.chamados(id) on delete cascade,

  kind        text not null default 'comentario'
                check (kind in ('comentario', 'transicao')),

  autor       text not null,
  corpo       text,

  status_de   text,   -- preenchidos quando kind = 'transicao'
  status_para text,

  criado_em   timestamptz not null default now()
);

create index if not exists idx_chamado_comentarios_chamado
  on public.chamado_comentarios (id_chamado, criado_em);

comment on table public.chamado_comentarios is
  'Conversa de um chamado: comentários das pessoas e transições de estado do sistema.';

-- ============================================================================
-- Bucket dos anexos.
--
-- Público na leitura para que as capturas de tela apareçam nos cartões sem
-- URLs assinados. A escrita continua fechada: só o servidor, com a service
-- role, consegue gravar. São imagens de um site que ainda nem é público — o
-- risco de as tornar legíveis é nenhum, e a alternativa complicava a UI.
-- ============================================================================

insert into storage.buckets (id, name, public)
values ('chamados', 'chamados', true)
on conflict (id) do nothing;

notify pgrst, 'reload schema';

-- Travão de login da área restrita (src/lib/limite-tentativas.ts).
create table if not exists public.tentativas_acesso (
  chave          text primary key,
  tentativas     integer not null default 0,
  janela_inicio  timestamptz not null default now(),
  bloqueado_ate  timestamptz
);

alter table public.tentativas_acesso enable row level security;

notify pgrst, 'reload schema';
