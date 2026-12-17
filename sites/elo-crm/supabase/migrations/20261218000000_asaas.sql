-- =====================================================================
-- VOX — pagamentos pelo Asaas (no lugar do Mercado Pago)
-- Pix do plano anual: gerado no próprio VOX. Cartão (mensal e anual): na página segura do Asaas
-- ("Asaas Checkout"), que volta para o VOX depois.
-- As regras de acesso (teste, ativa, atrasada, cancelada, só consulta) continuam as de 20261215000000_pagamentos.sql.
-- Rode uma vez, depois das outras migrações. Pode rodar de novo sem estragar nada.
-- =====================================================================

-- De qual sistema de pagamento veio cada linha do histórico (as antigas são do Mercado Pago).
-- A coluna mp_id guarda o código do pagamento no sistema de pagamento, seja ele qual for.
alter table public.pagamentos add column if not exists gateway text not null default 'mercadopago';
alter table public.pagamentos alter column gateway set default 'asaas';

-- Cada página de pagamento do Asaas aberta pelo VOX: diz de qual conta e de qual plano é o que for pago nela.
create table if not exists public.checkouts (
  id            text primary key check (char_length(id) between 1 and 64),
  conta_id      uuid not null references public.contas on delete cascade,
  plano         public.plano not null,
  periodo       text not null check (periodo in ('mensal', 'anual')),
  motivo        text not null check (motivo in ('assinar', 'cartao', 'anual')),
  comeca        timestamptz,                 -- mensal: quando a primeira cobrança deve acontecer
  assinatura_id text,                        -- mensal: a assinatura que nasceu desta página (adotada uma vez só)
  situacao      text not null default 'ACTIVE',
  criado_em     timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
create index if not exists checkouts_conta_idx on public.checkouts (conta_id, criado_em desc);
alter table public.checkouts enable row level security;
revoke all on public.checkouts from anon, authenticated;

-- Avisos do Asaas já tratados (o Asaas pode mandar o mesmo aviso mais de uma vez).
create table if not exists public.avisos (
  id          text primary key check (char_length(id) between 1 and 200),
  evento      text,
  recebido_em timestamptz not null default now()
);
alter table public.avisos enable row level security;
revoke all on public.avisos from anon, authenticated;


-- ---------------------------------------------------------------------
-- Usadas só pelo servidor (Edge Function "pagamento"), nunca pelo app.
-- Mesmas regras das funções mp_* da migração anterior, agora marcando o Asaas.
-- ---------------------------------------------------------------------

-- Assinatura mensal criada ou mudou. p_adotar: é a assinatura que a pessoa acabou de fazer.
create or replace function public.pag_assinatura(p_conta uuid, p_id text, p_plano public.plano, p_status text,
  p_proxima timestamptz, p_valor_centavos integer, p_cartao text default null, p_adotar boolean default false)
returns void language plpgsql set search_path = public as $$
declare c public.contas;
begin
  insert into public.pagamentos (conta_id, tipo, mp_id, plano, periodo, metodo, valor_centavos, situacao, cartao_final, gateway)
  values (p_conta, 'assinatura', p_id, p_plano, 'mensal', 'cartao', p_valor_centavos, p_status, p_cartao, 'asaas')
  on conflict (tipo, mp_id) do update set plano = excluded.plano, valor_centavos = excluded.valor_centavos,
    situacao = excluded.situacao, cartao_final = coalesce(excluded.cartao_final, public.pagamentos.cartao_final),
    atualizado_em = now();
  select * into c from public.contas where id = p_conta for update;
  if not found then return; end if;

  -- Sem p_adotar, só vale para a assinatura atual ou para uma conta sem assinatura e sem plano anual em dia.
  if p_status = 'authorized' and (p_adotar or c.gateway_assinatura_id = p_id
       or (c.gateway_assinatura_id is null and not (c.periodo = 'anual' and public.acesso_ativo(p_conta)))) then
    update public.contas set
      plano = p_plano, periodo = 'mensal', gateway = 'asaas', gateway_assinatura_id = p_id,
      situacao = case when c.gateway_assinatura_id = p_id and c.situacao = 'atrasada' then 'atrasada'
                      else 'ativa' end::public.situacao_assinatura,
      renova_em = case when c.gateway_assinatura_id = p_id then greatest(c.renova_em, p_proxima)
                       else coalesce(p_proxima, public.mp_inicio(p_conta)) end
     where id = p_conta;
  elsif p_status in ('cancelled', 'paused') and c.gateway_assinatura_id = p_id then
    update public.contas set situacao = 'cancelada', gateway_assinatura_id = null where id = p_conta;
  end if;
end $$;

-- Cobrança de um mês da assinatura (aprovada, recusada ou devolvida).
create or replace function public.pag_cobranca(p_conta uuid, p_id text, p_assinatura text, p_plano public.plano,
  p_status text, p_valor_centavos integer, p_proxima timestamptz, p_detalhe text default null, p_cartao text default null)
returns void language plpgsql set search_path = public as $$
declare c public.contas;
begin
  insert into public.pagamentos (conta_id, tipo, mp_id, assinatura_mp_id, plano, periodo, metodo, valor_centavos, situacao, detalhe, cartao_final, gateway)
  values (p_conta, 'cobranca', p_id, p_assinatura, p_plano, 'mensal', 'cartao', p_valor_centavos, p_status, p_detalhe, p_cartao, 'asaas')
  on conflict (tipo, mp_id) do update set situacao = excluded.situacao, detalhe = excluded.detalhe,
    valor_centavos = excluded.valor_centavos, cartao_final = coalesce(excluded.cartao_final, public.pagamentos.cartao_final),
    atualizado_em = now();
  -- o cartão que pagou a última cobrança é o da assinatura
  if p_cartao is not null then
    update public.pagamentos set cartao_final = p_cartao, atualizado_em = now() where tipo = 'assinatura' and mp_id = p_assinatura;
  end if;
  select * into c from public.contas where id = p_conta for update;
  if not found or c.gateway_assinatura_id is distinct from p_assinatura then return; end if;
  if p_status = 'approved' then
    update public.contas set situacao = 'ativa',
      renova_em = greatest(c.renova_em, coalesce(p_proxima, now() + interval '1 month'))
     where id = p_conta;
  elsif p_status in ('rejected', 'refunded', 'charged_back') and c.situacao = 'ativa' then
    update public.contas set situacao = 'atrasada' where id = p_conta;
  end if;
end $$;

-- Pagamento do plano anual (Pix ou cartão). Aprovado: um ano a partir do fim do teste ou do que já
-- foi pago. Devolve o id da assinatura mensal que deve ser cancelada no Asaas, se houver.
create or replace function public.pag_avulso(p_conta uuid, p_id text, p_plano public.plano, p_metodo text,
  p_status text, p_valor_centavos integer, p_detalhe text default null, p_cartao text default null,
  p_pix_copia_cola text default null, p_pix_qr text default null, p_pix_expira timestamptz default null)
returns text language plpgsql set search_path = public as $$
declare c public.contas; pg public.pagamentos; v_antiga text;
begin
  insert into public.pagamentos (conta_id, tipo, mp_id, plano, periodo, metodo, valor_centavos, situacao, detalhe,
    cartao_final, pix_copia_cola, pix_qr, pix_expira, gateway)
  values (p_conta, 'avulso', p_id, p_plano, 'anual', p_metodo, p_valor_centavos, p_status, p_detalhe,
    p_cartao, p_pix_copia_cola, p_pix_qr, p_pix_expira, 'asaas')
  on conflict (tipo, mp_id) do update set situacao = excluded.situacao, detalhe = excluded.detalhe,
    cartao_final = coalesce(excluded.cartao_final, public.pagamentos.cartao_final),
    pix_copia_cola = coalesce(excluded.pix_copia_cola, public.pagamentos.pix_copia_cola),
    pix_qr = coalesce(excluded.pix_qr, public.pagamentos.pix_qr),
    pix_expira = coalesce(excluded.pix_expira, public.pagamentos.pix_expira),
    atualizado_em = now();
  select * into c from public.contas where id = p_conta for update;
  if not found then return null; end if;
  select * into pg from public.pagamentos where tipo = 'avulso' and mp_id = p_id;

  if p_status = 'approved' and pg.aplicado_em is null then
    v_antiga := c.gateway_assinatura_id;
    update public.contas set plano = pg.plano, periodo = 'anual', situacao = 'ativa', gateway = 'asaas',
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

revoke execute on function
  public.pag_assinatura(uuid, text, public.plano, text, timestamptz, integer, text, boolean),
  public.pag_cobranca(uuid, text, text, public.plano, text, integer, timestamptz, text, text),
  public.pag_avulso(uuid, text, public.plano, text, text, integer, text, text, text, text, timestamptz)
  from public, anon, authenticated;
