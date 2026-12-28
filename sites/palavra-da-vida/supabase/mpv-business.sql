-- =========================================================
-- MPV Business · cadastros de negócios e anúncios do mural (Supabase)
-- ---------------------------------------------------------
-- Como usar: no painel do Supabase, abra SQL Editor → New query, cole
-- este arquivo inteiro e clique em Run. Pode rodar de novo sem problema.
-- Depois coloque os e-mails de quem libera (procure "quem libera" abaixo).
--
-- Regras:
-- - qualquer pessoa (o site) só consegue ENVIAR um pedido, que entra como
--   "pendente" e não aparece no site;
-- - o público só VÊ o que foi liberado (e, no mural, só nos 30 dias do anúncio);
-- - só quem entrar com um e-mail da lista mpv_admins (a Pra. Luciana e o
--   Sebastião) vê os pendentes, libera, recusa, renova e apaga;
-- - quem liberou e quando fica gravado sozinho;
-- - limite por WhatsApp: até 2 negócios aguardando e até 3 anúncios no ar ou
--   aguardando ao mesmo tempo.
-- =========================================================

-- 1. quem libera
create table if not exists public.mpv_admins (
  email text primary key,
  teste boolean not null default false   -- conta de teste: entra na área, mas não liga o banco no site
);
alter table public.mpv_admins add column if not exists teste boolean not null default false;
-- quem libera: troque pelos e-mails da Pra. Luciana e do Sebastião e rode só estas linhas
-- insert into public.mpv_admins (email) values (lower('email-da-pastora@exemplo.com')), (lower('email-do-sebastiao@exemplo.com'))
--   on conflict do nothing;

create or replace function public.eh_admin_mpv()
returns boolean
language sql stable security definer
set search_path = public
as $$
  select exists (
    select 1 from public.mpv_admins
    where email = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;
revoke all on function public.eh_admin_mpv() from public;
grant execute on function public.eh_admin_mpv() to anon, authenticated;

-- o site só manda os cadastros para o banco quando já existe alguém que libera;
-- antes disso, eles continuam indo para o WhatsApp da Pra. Luciana
create or replace function public.mpv_pronto()
returns boolean
language sql stable security definer
set search_path = public
as $$
  select exists (select 1 from public.mpv_admins where not teste);
$$;
revoke all on function public.mpv_pronto() from public;
grant execute on function public.mpv_pronto() to anon, authenticated;

-- 2. negócios e profissionais do catálogo
create table if not exists public.mpv_negocios (
  id uuid primary key default gen_random_uuid(),
  criado_em timestamptz not null default now(),
  status text not null default 'pendente' check (status in ('pendente', 'liberado', 'recusado')),
  decidido_em timestamptz,
  decidido_por text,
  nome text not null check (char_length(nome) between 3 and 80),          -- dono(a)
  negocio text not null check (char_length(negocio) between 2 and 80),
  categoria text not null check (char_length(categoria) between 2 and 40),
  descricao text not null check (char_length(descricao) between 10 and 500),
  whatsapp text not null check (whatsapp ~ '^[0-9]{10,13}$'),
  instagram text check (instagram is null or instagram ~ '^[A-Za-z0-9._]{1,30}$')
);
alter table public.mpv_negocios add column if not exists teste boolean not null default false;  -- exemplo: nunca aparece no site
create index if not exists mpv_negocios_status_idx on public.mpv_negocios (status, criado_em desc);

-- 3. anúncios do mural (30 dias no ar depois de liberado; renovável uma vez)
create sequence if not exists public.mpv_anuncios_codigo_seq start 101;
create table if not exists public.mpv_anuncios (
  id uuid primary key default gen_random_uuid(),
  codigo text not null unique default ('A-' || lpad(nextval('public.mpv_anuncios_codigo_seq')::text, 3, '0')),
  criado_em timestamptz not null default now(),
  status text not null default 'pendente' check (status in ('pendente', 'liberado', 'recusado')),
  decidido_em timestamptz,
  decidido_por text,
  renovado_em timestamptz,
  nome text not null check (char_length(nome) between 3 and 80),
  tipo text not null check (tipo in ('Vendo', 'Doo', 'Troco', 'Alugo', 'Procuro')),
  titulo text not null check (char_length(titulo) between 2 and 60),
  descricao text not null check (char_length(descricao) between 10 and 500),
  preco text check (preco is null or char_length(preco) <= 20),
  whatsapp text not null check (whatsapp ~ '^[0-9]{10,13}$')
);
alter table public.mpv_anuncios add column if not exists teste boolean not null default false;  -- exemplo: nunca aparece no site
create index if not exists mpv_anuncios_status_idx on public.mpv_anuncios (status, criado_em desc);

-- o anúncio está no ar? (liberado e dentro dos 30 dias, contando da renovação se houver)
create or replace function public.mpv_anuncio_no_ar(a public.mpv_anuncios)
returns boolean
language sql stable
as $$
  select a.status = 'liberado'
     and coalesce(a.renovado_em, a.decidido_em) > now() - interval '30 days';
$$;

-- 4. grava sozinho quem decidiu e quando; limita pedidos por WhatsApp
create or replace function public.mpv_ao_decidir()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.status is distinct from old.status then
    new.decidido_em := now();
    new.decidido_por := lower(coalesce(auth.jwt() ->> 'email', ''));
  end if;
  return new;
end;
$$;

drop trigger if exists mpv_negocios_decidir on public.mpv_negocios;
create trigger mpv_negocios_decidir before update on public.mpv_negocios
  for each row execute function public.mpv_ao_decidir();
drop trigger if exists mpv_anuncios_decidir on public.mpv_anuncios;
create trigger mpv_anuncios_decidir before update on public.mpv_anuncios
  for each row execute function public.mpv_ao_decidir();

create or replace function public.mpv_limite_negocios()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if (select count(*) from public.mpv_negocios
      where whatsapp = new.whatsapp and status = 'pendente') >= 2 then
    raise exception 'limite: este WhatsApp já tem cadastros aguardando liberação' using errcode = 'P0001';
  end if;
  return new;
end;
$$;
drop trigger if exists mpv_negocios_limite on public.mpv_negocios;
create trigger mpv_negocios_limite before insert on public.mpv_negocios
  for each row execute function public.mpv_limite_negocios();

create or replace function public.mpv_limite_anuncios()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if (select count(*) from public.mpv_anuncios a
      where a.whatsapp = new.whatsapp
        and (a.status = 'pendente' or public.mpv_anuncio_no_ar(a))) >= 3 then
    raise exception 'limite: até 3 anúncios por pessoa ao mesmo tempo' using errcode = 'P0001';
  end if;
  return new;
end;
$$;
drop trigger if exists mpv_anuncios_limite on public.mpv_anuncios;
create trigger mpv_anuncios_limite before insert on public.mpv_anuncios
  for each row execute function public.mpv_limite_anuncios();

-- 5. permissões
alter table public.mpv_admins enable row level security;
alter table public.mpv_negocios enable row level security;
alter table public.mpv_anuncios enable row level security;

revoke all on public.mpv_admins from anon, authenticated;
revoke all on public.mpv_negocios from anon, authenticated;
revoke all on public.mpv_anuncios from anon, authenticated;
revoke all on sequence public.mpv_anuncios_codigo_seq from anon, authenticated;
grant usage on sequence public.mpv_anuncios_codigo_seq to anon, authenticated;

-- o site envia (só estes campos; o resto vem do padrão: pendente, sem decisão)
grant insert (nome, negocio, categoria, descricao, whatsapp, instagram) on public.mpv_negocios to anon, authenticated;
grant insert (nome, tipo, titulo, descricao, preco, whatsapp) on public.mpv_anuncios to anon, authenticated;

-- o público lê só os campos do cartão (nunca quem liberou)
grant select (id, criado_em, decidido_em, nome, negocio, categoria, descricao, whatsapp, instagram)
  on public.mpv_negocios to anon;
grant select (id, codigo, criado_em, decidido_em, renovado_em, nome, tipo, titulo, descricao, preco, whatsapp)
  on public.mpv_anuncios to anon;
grant select on public.mpv_negocios, public.mpv_anuncios to authenticated;

-- quem libera muda só a situação (e renova anúncio) e pode apagar
grant update (status) on public.mpv_negocios to authenticated;
grant update (status, renovado_em) on public.mpv_anuncios to authenticated;
grant delete on public.mpv_negocios, public.mpv_anuncios to authenticated;

drop policy if exists "site envia negocio" on public.mpv_negocios;
create policy "site envia negocio" on public.mpv_negocios
  for insert to anon, authenticated
  with check (status = 'pendente' and decidido_em is null and decidido_por is null);

drop policy if exists "publico ve liberados" on public.mpv_negocios;
create policy "publico ve liberados" on public.mpv_negocios
  for select to anon, authenticated
  using ((status = 'liberado' and not teste) or public.eh_admin_mpv());

drop policy if exists "admin decide negocio" on public.mpv_negocios;
create policy "admin decide negocio" on public.mpv_negocios
  for update to authenticated
  using (public.eh_admin_mpv())
  with check (public.eh_admin_mpv());

drop policy if exists "admin apaga negocio" on public.mpv_negocios;
create policy "admin apaga negocio" on public.mpv_negocios
  for delete to authenticated
  using (public.eh_admin_mpv());

drop policy if exists "site envia anuncio" on public.mpv_anuncios;
create policy "site envia anuncio" on public.mpv_anuncios
  for insert to anon, authenticated
  with check (status = 'pendente' and decidido_em is null and decidido_por is null and renovado_em is null);

drop policy if exists "publico ve anuncios no ar" on public.mpv_anuncios;
create policy "publico ve anuncios no ar" on public.mpv_anuncios
  for select to anon, authenticated
  using ((status = 'liberado' and not teste and coalesce(renovado_em, decidido_em) > now() - interval '30 days') or public.eh_admin_mpv());

drop policy if exists "admin decide anuncio" on public.mpv_anuncios;
create policy "admin decide anuncio" on public.mpv_anuncios
  for update to authenticated
  using (public.eh_admin_mpv())
  with check (public.eh_admin_mpv());

drop policy if exists "admin apaga anuncio" on public.mpv_anuncios;
create policy "admin apaga anuncio" on public.mpv_anuncios
  for delete to authenticated
  using (public.eh_admin_mpv());

-- 6. limpeza mensal (dia 1, 03:00 UTC): apaga recusados com mais de 30 dias
--    e anúncios que saíram do ar há mais de 30 dias
create extension if not exists pg_cron;
select cron.schedule(
  'limpar-mpv-business',
  '0 3 1 * *',
  $$ delete from public.mpv_negocios where status = 'recusado' and decidido_em < now() - interval '30 days';
     delete from public.mpv_anuncios where status = 'recusado' and decidido_em < now() - interval '30 days';
     delete from public.mpv_anuncios where status = 'liberado' and coalesce(renovado_em, decidido_em) < now() - interval '60 days'; $$
);
