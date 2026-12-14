-- =====================================================================
-- VOX — pagamentos pelo Mercado Pago
-- Mensal: assinatura no cartão, cobrada sozinha todo mês (quem assina no teste só paga quando ele acaba).
-- Anual: pagamento único, no Pix ou no cartão (parcelado ou não); vale um ano.
-- Quem fica sem teste e sem assinatura passa a só consultar: vê tudo, apaga o que quiser,
-- mas não cria nem edita até assinar. Nada é apagado.
-- Só o servidor (a Edge Function "pagamento") grava pagamentos e muda o plano da conta.
-- Rode uma vez, depois das outras migrações.
-- =====================================================================

alter table public.contas add column if not exists periodo text check (periodo in ('mensal', 'anual'));

-- Histórico: a assinatura mensal, cada cobrança dela e cada pagamento anual.
create table if not exists public.pagamentos (
  id               uuid primary key default gen_random_uuid(),
  conta_id         uuid not null references public.contas on delete cascade,
  tipo             text not null check (tipo in ('assinatura', 'cobranca', 'avulso')),
  mp_id            text not null check (char_length(mp_id) between 1 and 64),
  assinatura_mp_id text,
  plano            public.plano not null,
  periodo          text not null check (periodo in ('mensal', 'anual')),
  metodo           text not null check (metodo in ('cartao', 'pix')),
  valor_centavos   integer not null check (valor_centavos > 0),
  situacao         text not null,
  detalhe          text,
  cartao_final     text check (cartao_final ~ '^[0-9]{4}$'),
  pix_copia_cola   text,
  pix_qr           text,
  pix_expira       timestamptz,
  aplicado_em      timestamptz,
  criado_em        timestamptz not null default now(),
  atualizado_em    timestamptz not null default now(),
  unique (tipo, mp_id)
);
create index if not exists pagamentos_conta_idx on public.pagamentos (conta_id, criado_em desc);
alter table public.pagamentos enable row level security;
drop policy if exists "ver meus pagamentos" on public.pagamentos;
create policy "ver meus pagamentos" on public.pagamentos for select to authenticated
  using (conta_id in (select public.minhas_contas()));
revoke all on public.pagamentos from anon, authenticated;
grant select on public.pagamentos to authenticated;

-- A conta pode criar e editar agora?
-- Teste: até o fim dos 14 dias. Ativa ou cobrança atrasada: até 5 dias depois da data de renovação
-- (o Mercado Pago tenta cobrar de novo nesse meio tempo). Cancelada: até o fim do que já foi pago.
create or replace function public.acesso_ativo(p_conta uuid) returns boolean
language sql stable set search_path = public as $$
  select coalesce((
    select case
      when c.situacao = 'teste' then c.teste_ate > now()
      when c.situacao in ('ativa', 'atrasada') then c.renova_em is null or c.renova_em > now() - interval '5 days'
      when c.situacao = 'cancelada' then c.renova_em > now()
      else false
    end
    from public.contas c where c.id = p_conta), false)
$$;
revoke execute on function public.acesso_ativo(uuid) from public, anon;
grant execute on function public.acesso_ativo(uuid) to authenticated;

-- Plano que vale agora: o plano da conta enquanto há acesso; sem acesso, as regras do Essencial.
create or replace function public.plano_efetivo(p_conta uuid) returns public.plano
language sql stable set search_path = public as $$
  select case
    when c.plano = 'essencial' then 'essencial'::public.plano
    when public.acesso_ativo(c.id) then c.plano
    else 'essencial'::public.plano
  end
  from public.contas c where c.id = p_conta
$$;

-- Sem acesso, o app só consulta. Vale para quem é da conta; o mídia kit, o pedido de orçamento,
-- o aceite da proposta e a assinatura do contrato (feitos pela marca) continuam funcionando.
create or replace function public.exige_acesso() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_conta uuid; v_situacao public.situacao_assinatura;
begin
  if auth.uid() is null then return new; end if;
  if tg_table_name = 'criadores' then v_conta := new.conta_id;
  else select conta_id into v_conta from public.criadores where id = new.criador_id; end if;
  if v_conta is null or public.acesso_ativo(v_conta) then return new; end if;
  if not exists (select 1 from public.membros where conta_id = v_conta and user_id = auth.uid()) then return new; end if;
  select situacao into v_situacao from public.contas where id = v_conta;
  if v_situacao = 'teste' then
    raise exception 'Seu teste grátis acabou. Assine um plano para voltar a editar; seus dados continuam aqui.';
  end if;
  raise exception 'Sua assinatura não está ativa. Assine de novo para voltar a editar; seus dados continuam aqui.';
end $$;
revoke execute on function public.exige_acesso() from public, anon, authenticated;

do $$ declare t text; begin
  foreach t in array array['criadores', 'marcas', 'precos', 'publis', 'agenda', 'cobrancas', 'propostas', 'contratos'] loop
    execute format('drop trigger if exists %s on public.%I', t || '_acesso', t);
    execute format('create trigger %s before insert or update on public.%I for each row execute function public.exige_acesso()', t || '_acesso', t);
  end loop;
end $$;

-- O que o app mostra sobre a conta.
create or replace view public.minha_conta with (security_invoker = true) as
select c.id, c.nome, c.plano, c.situacao, c.teste_ate, c.renova_em,
       public.plano_efetivo(c.id) as plano_em_uso,
       case when c.situacao = 'teste' and c.teste_ate > now()
            then ceil(extract(epoch from c.teste_ate - now()) / 86400)::int else 0 end as dias_de_teste,
       public.acesso_ativo(c.id) as acesso,
       c.periodo,
       (c.gateway_assinatura_id is not null) as assinatura_mensal
  from public.contas c;


-- ---------------------------------------------------------------------
-- Usadas só pelo servidor (Edge Function "pagamento"), nunca pelo app.
-- ---------------------------------------------------------------------

-- Quando a primeira cobrança de uma assinatura nova deve acontecer: no fim do teste ou do que já foi pago.
create or replace function public.mp_inicio(p_conta uuid) returns timestamptz
language sql stable set search_path = public as $$
  select greatest(now(),
    case when c.situacao = 'teste' then c.teste_ate end,
    case when c.situacao in ('ativa', 'cancelada') and public.acesso_ativo(c.id) then c.renova_em end)
  from public.contas c where c.id = p_conta
$$;

-- Assinatura mensal criada ou mudou. p_adotar: é a assinatura que a pessoa acabou de fazer.
create or replace function public.mp_assinatura(p_conta uuid, p_mp_id text, p_plano public.plano, p_status text,
  p_proxima timestamptz, p_valor_centavos integer, p_cartao text default null, p_adotar boolean default false)
returns void language plpgsql set search_path = public as $$
declare c public.contas;
begin
  insert into public.pagamentos (conta_id, tipo, mp_id, plano, periodo, metodo, valor_centavos, situacao, cartao_final)
  values (p_conta, 'assinatura', p_mp_id, p_plano, 'mensal', 'cartao', p_valor_centavos, p_status, p_cartao)
  on conflict (tipo, mp_id) do update set plano = excluded.plano, valor_centavos = excluded.valor_centavos,
    situacao = excluded.situacao, cartao_final = coalesce(excluded.cartao_final, public.pagamentos.cartao_final),
    atualizado_em = now();
  select * into c from public.contas where id = p_conta for update;
  if not found then return; end if;

  -- Sem p_adotar (aviso do Mercado Pago), só vale para a assinatura atual ou para uma conta sem
  -- assinatura e sem plano anual em dia (ex.: a resposta ao site se perdeu no caminho).
  if p_status = 'authorized' and (p_adotar or c.gateway_assinatura_id = p_mp_id
       or (c.gateway_assinatura_id is null and not (c.periodo = 'anual' and public.acesso_ativo(p_conta)))) then
    update public.contas set
      plano = p_plano, periodo = 'mensal', gateway = 'mercadopago', gateway_assinatura_id = p_mp_id,
      situacao = case when c.gateway_assinatura_id = p_mp_id and c.situacao = 'atrasada' then 'atrasada'
                      else 'ativa' end::public.situacao_assinatura,
      renova_em = case when c.gateway_assinatura_id = p_mp_id then greatest(c.renova_em, p_proxima)
                       else coalesce(p_proxima, public.mp_inicio(p_conta)) end
     where id = p_conta;
  elsif p_status in ('cancelled', 'paused') and c.gateway_assinatura_id = p_mp_id then
    update public.contas set situacao = 'cancelada', gateway_assinatura_id = null where id = p_conta;
  end if;
end $$;

-- Cobrança de um mês da assinatura (aprovada ou recusada).
create or replace function public.mp_cobranca(p_conta uuid, p_mp_id text, p_assinatura text, p_plano public.plano,
  p_status text, p_valor_centavos integer, p_proxima timestamptz, p_detalhe text default null)
returns void language plpgsql set search_path = public as $$
declare c public.contas;
begin
  insert into public.pagamentos (conta_id, tipo, mp_id, assinatura_mp_id, plano, periodo, metodo, valor_centavos, situacao, detalhe)
  values (p_conta, 'cobranca', p_mp_id, p_assinatura, p_plano, 'mensal', 'cartao', p_valor_centavos, p_status, p_detalhe)
  on conflict (tipo, mp_id) do update set situacao = excluded.situacao, detalhe = excluded.detalhe,
    valor_centavos = excluded.valor_centavos, atualizado_em = now();
  select * into c from public.contas where id = p_conta for update;
  if not found or c.gateway_assinatura_id is distinct from p_assinatura then return; end if;
  if p_status = 'approved' then
    update public.contas set situacao = 'ativa',
      renova_em = greatest(c.renova_em, coalesce(p_proxima, now() + interval '1 month'))
     where id = p_conta;
  elsif p_status in ('rejected', 'cancelled', 'refunded', 'charged_back') and c.situacao = 'ativa' then
    update public.contas set situacao = 'atrasada' where id = p_conta;
  end if;
end $$;

-- Pagamento do plano anual (Pix ou cartão). Aprovado: um ano a partir do fim do teste ou do que já
-- foi pago. Devolve o id da assinatura mensal que deve ser cancelada no Mercado Pago, se houver.
create or replace function public.mp_avulso(p_conta uuid, p_mp_id text, p_plano public.plano, p_metodo text,
  p_status text, p_valor_centavos integer, p_detalhe text default null, p_cartao text default null,
  p_pix_copia_cola text default null, p_pix_qr text default null, p_pix_expira timestamptz default null)
returns text language plpgsql set search_path = public as $$
declare c public.contas; pg public.pagamentos; v_antiga text;
begin
  insert into public.pagamentos (conta_id, tipo, mp_id, plano, periodo, metodo, valor_centavos, situacao, detalhe,
    cartao_final, pix_copia_cola, pix_qr, pix_expira)
  values (p_conta, 'avulso', p_mp_id, p_plano, 'anual', p_metodo, p_valor_centavos, p_status, p_detalhe,
    p_cartao, p_pix_copia_cola, p_pix_qr, p_pix_expira)
  on conflict (tipo, mp_id) do update set situacao = excluded.situacao, detalhe = excluded.detalhe,
    cartao_final = coalesce(excluded.cartao_final, public.pagamentos.cartao_final),
    pix_copia_cola = coalesce(excluded.pix_copia_cola, public.pagamentos.pix_copia_cola),
    pix_qr = coalesce(excluded.pix_qr, public.pagamentos.pix_qr),
    pix_expira = coalesce(excluded.pix_expira, public.pagamentos.pix_expira),
    atualizado_em = now();
  select * into c from public.contas where id = p_conta for update;
  if not found then return null; end if;
  select * into pg from public.pagamentos where tipo = 'avulso' and mp_id = p_mp_id;

  if p_status = 'approved' and pg.aplicado_em is null then
    v_antiga := c.gateway_assinatura_id;
    update public.contas set plano = pg.plano, periodo = 'anual', situacao = 'ativa', gateway = 'mercadopago',
      gateway_assinatura_id = null, renova_em = public.mp_inicio(p_conta) + interval '1 year'
     where id = p_conta;
    update public.pagamentos set aplicado_em = now() where id = pg.id;
    return v_antiga;
  elsif p_status in ('refunded', 'charged_back') and pg.aplicado_em is not null then
    update public.contas set renova_em = renova_em - interval '1 year' where id = p_conta and periodo = 'anual';
    update public.pagamentos set aplicado_em = null where id = pg.id;
  end if;
  return null;
end $$;

revoke execute on function public.mp_inicio(uuid),
  public.mp_assinatura(uuid, text, public.plano, text, timestamptz, integer, text, boolean),
  public.mp_cobranca(uuid, text, text, public.plano, text, integer, timestamptz, text),
  public.mp_avulso(uuid, text, public.plano, text, text, integer, text, text, text, text, timestamptz)
  from public, anon, authenticated;
