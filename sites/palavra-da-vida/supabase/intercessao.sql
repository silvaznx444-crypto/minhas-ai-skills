-- =========================================================
-- Ministério de Intercessão · banco dos pedidos de oração (Supabase)
-- ---------------------------------------------------------
-- Como usar: no painel do Supabase, abra SQL Editor → New query, cole
-- este arquivo inteiro, troque o e-mail da líder (procure LIDER@EXEMPLO.COM)
-- e clique em Run. Pode rodar de novo sem problema.
--
-- Regras:
-- - qualquer pessoa (o site) só consegue ENVIAR um pedido;
-- - só quem entrar com um e-mail da lista intercessao_lideres consegue
--   LER, marcar como orado e apagar;
-- - toda segunda-feira à 0h (horário de Brasília) os pedidos da semana
--   anterior são apagados.
-- =========================================================

-- 1. tabela dos pedidos
create table if not exists public.pedidos_oracao (
  id uuid primary key default gen_random_uuid(),
  criado_em timestamptz not null default now(),
  nome text check (char_length(nome) <= 80),
  contato text check (char_length(contato) <= 20),
  pedido text not null check (char_length(pedido) between 3 and 1500),
  orado boolean not null default false
);
create index if not exists pedidos_oracao_criado_em_idx on public.pedidos_oracao (criado_em desc);

-- 2. quem pode ler: os e-mails das líderes
create table if not exists public.intercessao_lideres (
  email text primary key,
  teste boolean not null default false   -- conta de teste: entra na área, mas não liga o banco no site
);
alter table public.intercessao_lideres add column if not exists teste boolean not null default false;
insert into public.intercessao_lideres (email) values (lower('LIDER@EXEMPLO.COM'))
  on conflict do nothing;

-- confere se quem está logado é líder (lê a lista sem expor a lista)
create or replace function public.eh_lider_intercessao()
returns boolean
language sql stable security definer
set search_path = public
as $$
  select exists (
    select 1 from public.intercessao_lideres
    where email = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;
revoke all on function public.eh_lider_intercessao() from public;
grant execute on function public.eh_lider_intercessao() to anon, authenticated;

-- o site só manda os pedidos para o banco quando já existe uma líder com acesso;
-- antes disso, eles continuam indo para o WhatsApp da Ariadna
create or replace function public.intercessao_pronta()
returns boolean
language sql stable security definer
set search_path = public
as $$
  select exists (select 1 from public.intercessao_lideres where not teste);
$$;
revoke all on function public.intercessao_pronta() from public;
grant execute on function public.intercessao_pronta() to anon, authenticated;

-- 3. permissões: o site só insere; a líder lê, marca e apaga
alter table public.pedidos_oracao enable row level security;
alter table public.intercessao_lideres enable row level security;

revoke all on public.pedidos_oracao from anon, authenticated;
revoke all on public.intercessao_lideres from anon, authenticated;

grant insert (nome, contato, pedido) on public.pedidos_oracao to anon, authenticated;
grant select, delete on public.pedidos_oracao to authenticated;
grant update (orado) on public.pedidos_oracao to authenticated;

drop policy if exists "qualquer pessoa envia pedido" on public.pedidos_oracao;
create policy "qualquer pessoa envia pedido" on public.pedidos_oracao
  for insert to anon, authenticated
  with check (orado = false);

drop policy if exists "lider le os pedidos" on public.pedidos_oracao;
create policy "lider le os pedidos" on public.pedidos_oracao
  for select to authenticated
  using (public.eh_lider_intercessao());

drop policy if exists "lider marca orado" on public.pedidos_oracao;
create policy "lider marca orado" on public.pedidos_oracao
  for update to authenticated
  using (public.eh_lider_intercessao())
  with check (public.eh_lider_intercessao());

drop policy if exists "lider apaga pedido" on public.pedidos_oracao;
create policy "lider apaga pedido" on public.pedidos_oracao
  for delete to authenticated
  using (public.eh_lider_intercessao());

-- 4. limpeza semanal: segunda-feira 03:00 UTC = 0h em Brasília
create extension if not exists pg_cron;
select cron.schedule(
  'limpar-pedidos-oracao',
  '0 3 * * 1',
  $$ delete from public.pedidos_oracao
     where criado_em < date_trunc('week', now() at time zone 'America/Sao_Paulo') at time zone 'America/Sao_Paulo' $$
);
