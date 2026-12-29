-- =========================================================
-- Painel dos pastores (Supabase)
-- ---------------------------------------------------------
-- Rode este arquivo ANTES de mpv-business.sql. Pode rodar de novo sem problema.
--
-- O que tem aqui:
-- 1. painel_pastores: quem entra no painel (site/#painel). Todo pastor da lista
--    mexe no site inteiro. Ninguém consegue criar conta sozinho: o acesso nasce
--    de um convite (link de uso único, vale 7 dias) feito por outro pastor.
-- 2. site_conteudo: o que os pastores mudaram no site (textos, fotos, links,
--    contatos, telefones, partes escondidas). O site junta isso com o que está
--    no index.html; apagar uma linha volta ao original.
-- 3. site_historico: cada mudança, com quem fez e quando, para poder desfazer.
-- 4. bucket "site" no Storage: as fotos e os vídeos enviados pelo painel.
-- =========================================================

-- 1. quem entra
create table if not exists public.painel_pastores (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references auth.users (id) on delete set null,
  nome text not null check (char_length(nome) between 2 and 60),
  email text,
  teste boolean not null default false,        -- conta de teste: entra, mas não liga o banco do MPV Business no site
  convite_hash text unique,                    -- só a "impressão digital" do convite; o código em si nunca fica guardado
  convite_ate timestamptz,
  criado_em timestamptz not null default now(),
  criado_por text,
  ultimo_acesso timestamptz
);
alter table public.painel_pastores enable row level security;
revoke all on public.painel_pastores from anon, authenticated;   -- só pelas funções abaixo

create or replace function public.eh_pastor()
returns boolean language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.painel_pastores where user_id = auth.uid()); $$;

create or replace function public.painel_nome()
returns text language sql stable security definer set search_path = ''
as $$ select nome from public.painel_pastores where user_id = auth.uid(); $$;

-- quem sou eu (também marca o último acesso)
create or replace function public.painel_eu()
returns json language plpgsql volatile security definer set search_path = ''
as $$
declare r public.painel_pastores;
begin
  update public.painel_pastores set ultimo_acesso = now() where user_id = auth.uid() returning * into r;
  if r.id is null then return null; end if;
  return json_build_object('nome', r.nome, 'email', r.email, 'teste', r.teste);
end; $$;

create or replace function public.painel_equipe()
returns json language plpgsql stable security definer set search_path = ''
as $$
begin
  if not public.eh_pastor() then raise exception 'sem_acesso' using errcode = '42501'; end if;
  return (select coalesce(json_agg(json_build_object(
      'id', id, 'nome', nome, 'email', email, 'teste', teste, 'tem_conta', user_id is not null,
      'convite_ate', case when convite_ate > now() then convite_ate end,
      'ultimo_acesso', ultimo_acesso, 'eu', user_id = auth.uid()) order by criado_em), '[]'::json)
    from public.painel_pastores);
end; $$;

create or replace function public.painel_codigo(p_id uuid)
returns text language plpgsql volatile security definer set search_path = ''
as $$
declare c text := encode(extensions.gen_random_bytes(20), 'hex');
begin
  update public.painel_pastores
     set convite_hash = encode(extensions.digest(c, 'sha256'), 'hex'), convite_ate = now() + interval '7 days'
   where id = p_id;
  if not found then raise exception 'nao_achei' using errcode = 'P0001'; end if;
  return c;
end; $$;

-- convida um pastor novo: devolve o código do link
create or replace function public.painel_convidar(p_nome text)
returns text language plpgsql volatile security definer set search_path = ''
as $$
declare v_id uuid;
begin
  if not public.eh_pastor() then raise exception 'sem_acesso' using errcode = '42501'; end if;
  insert into public.painel_pastores (nome, criado_por) values (btrim(p_nome), public.painel_nome()) returning id into v_id;
  return public.painel_codigo(v_id);
end; $$;

-- link novo para quem não usou o convite ou esqueceu a senha
create or replace function public.painel_link(p_id uuid)
returns text language plpgsql volatile security definer set search_path = ''
as $$
begin
  if not public.eh_pastor() then raise exception 'sem_acesso' using errcode = '42501'; end if;
  return public.painel_codigo(p_id);
end; $$;

create or replace function public.painel_remover(p_id uuid)
returns boolean language plpgsql volatile security definer set search_path = ''
as $$
declare v_uid uuid; v_ok boolean;
begin
  if not public.eh_pastor() then raise exception 'sem_acesso' using errcode = '42501'; end if;
  select user_id, true into v_uid, v_ok from public.painel_pastores where id = p_id;
  if v_ok is null then return false; end if;
  if v_uid = auth.uid() then raise exception 'voce_mesmo' using errcode = 'P0001'; end if;
  delete from public.painel_pastores where id = p_id;
  if v_uid is not null then delete from auth.users where id = v_uid; end if;
  return true;
end; $$;

-- quem abre o link vê só o nome (e o e-mail, se for troca de senha)
create or replace function public.painel_convite(p_codigo text)
returns json language sql stable security definer set search_path = ''
as $$
  select json_build_object('nome', nome, 'email', case when user_id is not null then email end, 'novo', user_id is null)
  from public.painel_pastores
  where convite_hash = encode(extensions.digest(coalesce(p_codigo, ''), 'sha256'), 'hex') and convite_ate > now();
$$;

-- aceita o convite: cria a conta (ou troca a senha de quem já tem) e gasta o link
create or replace function public.painel_aceitar(p_codigo text, p_email text, p_senha text)
returns json language plpgsql volatile security definer set search_path = ''
as $$
declare
  r public.painel_pastores;
  v_email text := lower(btrim(coalesce(p_email, '')));
  v_uid uuid; v_hash text;
begin
  select * into r from public.painel_pastores
   where convite_hash = encode(extensions.digest(coalesce(p_codigo, ''), 'sha256'), 'hex') and convite_ate > now()
   for update;
  if r.id is null then raise exception 'convite_invalido' using errcode = 'P0001'; end if;
  if char_length(coalesce(p_senha, '')) < 8 or octet_length(p_senha) > 72 then raise exception 'senha_curta' using errcode = 'P0001'; end if;

  if r.user_id is not null then
    v_uid := r.user_id;
    v_email := r.email;
    update auth.users set encrypted_password = extensions.crypt(p_senha, extensions.gen_salt('bf', 10)), updated_at = now() where id = v_uid;
    delete from auth.sessions where user_id = v_uid;   -- sai de todos os aparelhos antigos
  else
    if v_email !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$' or char_length(v_email) > 200 then
      raise exception 'email_invalido' using errcode = 'P0001';
    end if;
    select id, encrypted_password into v_uid, v_hash from auth.users where email = v_email and not is_sso_user;
    if v_uid is not null then
      -- a conta já existe: só vincula se a senha for a dela e se ainda não for de outro pastor
      if exists (select 1 from public.painel_pastores where user_id = v_uid)
         or v_hash is distinct from extensions.crypt(p_senha, v_hash) then
        raise exception 'email_em_uso' using errcode = 'P0001';
      end if;
    else
      v_uid := gen_random_uuid();
      insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
          raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
          confirmation_token, recovery_token, email_change_token_new, email_change)
        values ('00000000-0000-0000-0000-000000000000', v_uid, 'authenticated', 'authenticated', v_email,
          extensions.crypt(p_senha, extensions.gen_salt('bf', 10)), now(),
          '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, now(), now(), '', '', '', '');
      insert into auth.identities (provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
        values (v_uid::text, v_uid, jsonb_build_object('sub', v_uid::text, 'email', v_email, 'email_verified', true, 'phone_verified', false),
          'email', now(), now(), now());
    end if;
  end if;

  update public.painel_pastores set user_id = v_uid, email = v_email, convite_hash = null, convite_ate = null where id = r.id;
  return json_build_object('email', v_email);
end; $$;

revoke all on function public.eh_pastor(), public.painel_nome(), public.painel_eu(), public.painel_equipe(),
  public.painel_codigo(uuid), public.painel_convidar(text), public.painel_link(uuid), public.painel_remover(uuid),
  public.painel_convite(text), public.painel_aceitar(text, text, text) from public, anon, authenticated;
grant execute on function public.eh_pastor() to anon, authenticated;
grant execute on function public.painel_nome(), public.painel_eu(), public.painel_equipe(), public.painel_convidar(text),
  public.painel_link(uuid), public.painel_remover(uuid) to authenticated;
grant execute on function public.painel_convite(text), public.painel_aceitar(text, text, text) to anon, authenticated;

-- 2. o que mudou no site
create table if not exists public.site_conteudo (
  chave text primary key check (char_length(chave) between 3 and 200),
  valor jsonb not null check (octet_length(valor::text) <= 60000),
  pagina text check (char_length(pagina) <= 60),
  rotulo text check (char_length(rotulo) <= 200),
  atualizado_em timestamptz not null default now(),
  atualizado_por text
);
-- 3. histórico
create table if not exists public.site_historico (
  id bigint generated always as identity primary key,
  chave text not null,
  pagina text,
  rotulo text,
  antes jsonb,
  depois jsonb,
  quando timestamptz not null default now(),
  quem text
);
create index if not exists site_historico_quando_idx on public.site_historico (quando desc);

create or replace function public.site_carimbo()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  new.atualizado_em := now();
  new.atualizado_por := public.painel_nome();
  return new;
end; $$;
drop trigger if exists site_conteudo_carimbo on public.site_conteudo;
create trigger site_conteudo_carimbo before insert or update on public.site_conteudo
  for each row execute function public.site_carimbo();

create or replace function public.site_anota()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if tg_op = 'DELETE' then
    insert into public.site_historico (chave, pagina, rotulo, antes, depois, quem)
      values (old.chave, old.pagina, old.rotulo, old.valor, null, public.painel_nome());
  elsif tg_op = 'INSERT' then
    insert into public.site_historico (chave, pagina, rotulo, antes, depois, quem)
      values (new.chave, new.pagina, new.rotulo, null, new.valor, public.painel_nome());
  elsif new.valor is distinct from old.valor then
    insert into public.site_historico (chave, pagina, rotulo, antes, depois, quem)
      values (new.chave, new.pagina, new.rotulo, old.valor, new.valor, public.painel_nome());
  end if;
  return null;
end; $$;
drop trigger if exists site_conteudo_anota on public.site_conteudo;
create trigger site_conteudo_anota after insert or update or delete on public.site_conteudo
  for each row execute function public.site_anota();
revoke all on function public.site_carimbo(), public.site_anota() from public, anon, authenticated;

alter table public.site_conteudo enable row level security;
alter table public.site_historico enable row level security;
revoke all on public.site_conteudo, public.site_historico from anon, authenticated;
grant select, delete on public.site_conteudo to authenticated;
grant insert (chave, valor, pagina, rotulo), update (chave, valor, pagina, rotulo) on public.site_conteudo to authenticated;
grant select on public.site_historico to authenticated;

drop policy if exists "pastor mexe no conteudo" on public.site_conteudo;
create policy "pastor mexe no conteudo" on public.site_conteudo
  for all to authenticated using (public.eh_pastor()) with check (public.eh_pastor());
drop policy if exists "pastor ve o historico" on public.site_historico;
create policy "pastor ve o historico" on public.site_historico
  for select to authenticated using (public.eh_pastor());

-- o que o site lê: tudo de uma vez, sem nomes nem datas
create or replace function public.site_publicado()
returns jsonb language sql stable security definer set search_path = ''
as $$ select coalesce(jsonb_object_agg(chave, valor), '{}'::jsonb) from public.site_conteudo; $$;
revoke all on function public.site_publicado() from public;
grant execute on function public.site_publicado() to anon, authenticated;

-- 4. fotos e vídeos enviados pelo painel (qualquer pessoa vê; só pastor envia e apaga)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values ('site', 'site', true, 20971520, array['image/jpeg', 'image/png', 'image/webp', 'video/mp4'])
  on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;
drop policy if exists "pastor envia foto" on storage.objects;
create policy "pastor envia foto" on storage.objects
  for insert to authenticated with check (bucket_id = 'site' and public.eh_pastor());
drop policy if exists "pastor ve fotos" on storage.objects;
create policy "pastor ve fotos" on storage.objects
  for select to authenticated using (bucket_id = 'site' and public.eh_pastor());
drop policy if exists "pastor apaga foto" on storage.objects;
create policy "pastor apaga foto" on storage.objects
  for delete to authenticated using (bucket_id = 'site' and public.eh_pastor());

-- 5. limpeza: histórico com mais de um ano (dia 1, 03:10 UTC)
create extension if not exists pg_cron;
select cron.schedule('limpar-historico-site', '10 3 1 * *',
  $$ delete from public.site_historico where quando < now() - interval '1 year' $$);

-- 6. primeiro convite num projeto novo (depois disso, os convites saem do próprio painel):
--    tire os "--" das linhas abaixo, troque o nome e rode. O resultado é o código; o link é
--    https://SEU-SITE/#painel/convite/CODIGO (uso único, vale 7 dias).
-- with c as (select encode(extensions.gen_random_bytes(20), 'hex') as codigo),
--      p as (insert into public.painel_pastores (nome, convite_hash, convite_ate)
--            select 'Nome do pastor', encode(extensions.digest(codigo, 'sha256'), 'hex'), now() + interval '7 days' from c)
-- select codigo from c;
