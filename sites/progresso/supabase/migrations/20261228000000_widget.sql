-- Widget do iPhone: uma chave própria, que só vê métricas e hábitos e só marca hábito e check-in.
-- Nunca devolve reflexões, diário nem anotações. O banco guarda só o resumo (hash) da chave.
create table public.widget_chaves (
  usuario_id uuid primary key references auth.users (id) on delete cascade,
  hash bytea not null unique,
  criado_em timestamptz not null default now(),
  usado_em timestamptz
);
alter table public.widget_chaves enable row level security;
create policy dono_le on public.widget_chaves for select to authenticated using (usuario_id = (select auth.uid()));
create policy dono_apaga on public.widget_chaves for delete to authenticated using (usuario_id = (select auth.uid()));
revoke all on public.widget_chaves from anon, authenticated;
grant select (usuario_id, criado_em, usado_em), delete on public.widget_chaves to authenticated;
grant all on public.widget_chaves to service_role;

-- Gerar de novo troca a chave: a anterior para de funcionar na hora.
create or replace function public.criar_chave_widget() returns text
language plpgsql security definer set search_path = '' as $$
declare v text := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
begin
  if auth.uid() is null then raise exception 'sem sessão' using errcode = '42501'; end if;
  insert into public.widget_chaves (usuario_id, hash) values (auth.uid(), sha256(convert_to(v, 'UTF8')))
  on conflict (usuario_id) do update set hash = excluded.hash, criado_em = now(), usado_em = null;
  return v;
end $$;

create or replace function public.widget_dono(p_chave text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v uuid;
begin
  update public.widget_chaves set usado_em = now()
    where hash = sha256(convert_to(coalesce(p_chave, ''), 'UTF8')) returning usuario_id into v;
  if v is null then raise exception 'chave inválida' using errcode = '28000'; end if;
  return v;
end $$;

create or replace function public.widget_resumo(p_chave text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  u uuid := public.widget_dono(p_chave);
  v_hoje date; v_dom date; v_feito boolean; v_seq int;
begin
  select (now() at time zone fuso)::date into v_hoje from public.perfis where id = u;
  v_dom := v_hoje - extract(dow from v_hoje)::int;
  select exists (select 1 from public.checkins where usuario_id = u and data = v_hoje and concluido_em is not null) into v_feito;
  -- hoje em aberto não interrompe a sequência
  select count(*) into v_seq from (
    select data, row_number() over (order by data desc) as n from public.checkins
    where usuario_id = u and concluido_em is not null and data <= v_hoje
  ) d where d.data = v_hoje - (case when v_feito then 0 else 1 end) - (d.n::int - 1);
  return jsonb_build_object(
    'hoje', v_hoje,
    'checkin', v_feito,
    'sequencia', v_seq,
    'semana', (select jsonb_agg(exists (select 1 from public.checkins c where c.usuario_id = u and c.data = v_dom + i and c.concluido_em is not null) order by i)
               from generate_series(0, 6) i),
    'desafio', (select v_hoje - inicio + 1 from public.desafios where usuario_id = u and encerrado_em is null),
    'habitos', (select coalesce(jsonb_agg(jsonb_build_object('id', h.id, 'pilar', h.pilar, 'titulo', h.titulo,
                 'feito', exists (select 1 from public.habito_registros r where r.habito_id = h.id and r.data = v_hoje)) order by h.pilar, h.ordem), '[]')
               from public.habitos h where h.usuario_id = u and h.ativo));
end $$;

-- Define o estado (não alterna): repetir o mesmo toque não desfaz nada.
create or replace function public.widget_habito(p_chave text, p_habito uuid, p_feito boolean) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare u uuid := public.widget_dono(p_chave); v_hoje date;
begin
  select (now() at time zone fuso)::date into v_hoje from public.perfis where id = u;
  if not exists (select 1 from public.habitos where id = p_habito and usuario_id = u) then
    raise exception 'hábito não encontrado' using errcode = 'P0002';
  end if;
  if p_feito then
    insert into public.habito_registros (usuario_id, habito_id, data) values (u, p_habito, v_hoje) on conflict do nothing;
  else
    delete from public.habito_registros where usuario_id = u and habito_id = p_habito and data = v_hoje;
  end if;
  return public.widget_resumo(p_chave);
end $$;

-- Grava as sete respostas do dia em que o check-in foi aberto, sem mexer nas reflexões já escritas no app.
create or replace function public.widget_checkin(p_chave text, p_data date, p_respostas jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare u uuid := public.widget_dono(p_chave); v_hoje date;
begin
  select (now() at time zone fuso)::date into v_hoje from public.perfis where id = u;
  if p_data is null or p_data not in (v_hoje, v_hoje - 1) then raise exception 'data inválida' using errcode = '22023'; end if;
  insert into public.checkins (usuario_id, data, pensei_antes, brincadeiras, obrigacoes, carinho, atencao, promessas, espiritual, concluido_em)
  values (u, p_data, p_respostas ->> 'pensei_antes', p_respostas ->> 'brincadeiras', p_respostas ->> 'obrigacoes', p_respostas ->> 'carinho',
          p_respostas ->> 'atencao', p_respostas ->> 'promessas', p_respostas ->> 'espiritual', now())
  on conflict (usuario_id, data) do update set
    pensei_antes = excluded.pensei_antes, brincadeiras = excluded.brincadeiras, obrigacoes = excluded.obrigacoes, carinho = excluded.carinho,
    atencao = excluded.atencao, promessas = excluded.promessas, espiritual = excluded.espiritual,
    concluido_em = coalesce(public.checkins.concluido_em, excluded.concluido_em);
  return public.widget_resumo(p_chave);
end $$;

revoke all on function public.criar_chave_widget() from public, anon;
grant execute on function public.criar_chave_widget() to authenticated;
revoke all on function public.widget_dono(text) from public, anon, authenticated;
do $$
declare f text;
begin
  foreach f in array array['widget_resumo(text)', 'widget_habito(text, uuid, boolean)', 'widget_checkin(text, date, jsonb)'] loop
    execute format('revoke all on function public.%s from public', f);
    execute format('grant execute on function public.%s to anon, authenticated', f);
  end loop;
end $$;
