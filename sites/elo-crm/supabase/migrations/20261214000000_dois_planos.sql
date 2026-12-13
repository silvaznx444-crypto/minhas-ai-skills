-- =====================================================================
-- VOX — dois planos: Essencial (R$ 89,90/mês) e Pro (R$ 119,90/mês)
-- Todo mundo começa com 14 dias do Pro, sem cartão. O Essencial existe para o Pro parecer o óbvio:
-- até 5 publis em andamento, sem propostas e contratos por link e com o selo do VOX no mídia kit.
-- Os nomes internos mudam: comeco → essencial e criador → pro ("agencia" fica para depois).
-- Rode uma vez, depois das outras migrações.
-- =====================================================================

alter type public.plano rename value 'comeco' to 'essencial';
alter type public.plano rename value 'criador' to 'pro';
alter table public.contas alter column plano set default 'pro';
alter table public.contas alter column situacao set default 'teste';

-- Plano que vale agora. Teste vencido ou assinatura cancelada cai no Essencial.
-- Quando o pagamento estiver ligado, quem não assinar deve passar a só consultar os dados.
create or replace function public.plano_efetivo(p_conta uuid) returns public.plano
language sql stable set search_path = public as $$
  select case
    when c.plano = 'essencial' then 'essencial'::public.plano
    when c.situacao = 'teste' and c.teste_ate > now() then c.plano
    when c.situacao in ('ativa', 'atrasada') then c.plano
    else 'essencial'::public.plano
  end
  from public.contas c where c.id = p_conta
$$;

-- Essencial: até 5 publis em andamento (tudo que não está "pago").
create or replace function public.limite_publis() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_conta uuid; v_ativas int;
begin
  if new.etapa = 'pago' then return new; end if;
  if tg_op = 'UPDATE' and old.etapa <> 'pago' then return new; end if;
  select conta_id into v_conta from public.criadores where id = new.criador_id;
  if public.plano_efetivo(v_conta) <> 'essencial' then return new; end if;
  perform 1 from public.contas where id = v_conta for update;
  select count(*) into v_ativas
    from public.publis p join public.criadores cr on cr.id = p.criador_id
   where cr.conta_id = v_conta and p.etapa <> 'pago' and p.id <> new.id;
  if v_ativas >= 5 then
    raise exception 'O plano Essencial permite até 5 publis em andamento.'
      using hint = 'Conclua uma publi ou passe para o plano Pro.';
  end if;
  return new;
end $$;

-- Propostas e contratos por link: só no Pro (ou Agência).
create or replace function public.exige_plano_criador() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_conta uuid;
begin
  select conta_id into v_conta from public.criadores where id = new.criador_id;
  if public.plano_efetivo(v_conta) = 'essencial' then
    raise exception 'Propostas e contratos por link fazem parte do plano Pro.';
  end if;
  return new;
end $$;

-- Cadastro novo: todo mundo ganha 14 dias do Pro (o plano escolhido no site vale na hora de pagar).
create or replace function public.nova_conta() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_conta uuid; v_nome text;
begin
  v_nome := left(coalesce(nullif(trim(new.raw_user_meta_data ->> 'nome'), ''), split_part(new.email, '@', 1), 'Criador'), 120);
  insert into public.contas (nome, plano, situacao, teste_ate)
  values (v_nome, 'pro', 'teste', now() + interval '14 days')
  returning id into v_conta;
  insert into public.membros (conta_id, user_id, papel) values (v_conta, new.id, 'dono');
  insert into public.criadores (conta_id, nome, email) values (v_conta, v_nome, new.email);
  return new;
end $$;

-- Mídia kit: o selo do VOX aparece no Essencial.
create or replace function public.abrir_kit(p_slug text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare cr public.criadores;
begin
  select * into cr from public.criadores where kit_slug = lower(p_slug) and kit_publico;
  if not found then return null; end if;
  insert into public.kit_visitas (criador_id, dia, visitas)
  values (cr.id, (now() at time zone cr.fuso)::date, 1)
  on conflict (criador_id, dia) do update set visitas = public.kit_visitas.visitas + 1;
  return jsonb_build_object(
    'nome', cr.nome, 'instagram', cr.instagram, 'cidade', cr.cidade, 'nichos', cr.nichos,
    'bio', cr.bio, 'posicionamento', cr.posicionamento, 'foto_url', cr.foto_url,
    'seguidores', cr.seguidores, 'alcance_medio', cr.alcance_medio, 'engajamento', cr.engajamento,
    'formatos', cr.formatos, 'selo_elo', public.plano_efetivo(cr.conta_id) = 'essencial',
    'precos', case when cr.kit_mostra_precos then coalesce((
        select jsonb_agg(jsonb_build_object('item', item, 'descricao', descricao, 'valor_centavos', valor_centavos) order by ordem, item)
          from public.precos where criador_id = cr.id and no_kit), '[]'::jsonb) end);
end $$;

-- Contas que estavam no plano grátis (antes de existirem só planos pagos) ganham os 14 dias do Pro.
update public.contas set plano = 'pro', situacao = 'teste', teste_ate = now() + interval '14 days'
 where situacao = 'gratis';
