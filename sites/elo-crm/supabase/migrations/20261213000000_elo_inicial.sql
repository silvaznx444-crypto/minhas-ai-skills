-- =====================================================================
-- ELO CRM · banco de dados inicial (Supabase / Postgres 15+)
--
-- Rode este arquivo inteiro, uma vez, no SQL Editor do Supabase
-- (ou com `supabase db push` pela linha de comando).
--
-- Convenções
--   · Dinheiro em centavos (R$ 29,90 = 2990): soma sem erro de arredondamento.
--   · Toda informação de trabalho pertence a um criador; o criador pertence
--     a uma conta; a pessoa logada enxerga só as contas de que é membro.
--   · Quem protege os dados é o RLS (row level security) do Postgres:
--     mesmo que alguém tente pela API, só vê e mexe no que é seu.
-- =====================================================================


-- ---------------------------------------------------------------------
-- 1. Tipos
-- ---------------------------------------------------------------------
create type public.plano               as enum ('comeco', 'criador', 'agencia');
create type public.situacao_assinatura as enum ('gratis', 'teste', 'ativa', 'atrasada', 'cancelada');
create type public.papel_membro        as enum ('dono', 'equipe');
create type public.etapa_publi         as enum ('contato', 'proposta', 'fechado', 'entregue', 'pago');
create type public.origem_publi        as enum ('manual', 'midia_kit', 'whatsapp', 'indicacao');
create type public.tipo_agenda         as enum ('reels', 'stories', 'post', 'carrossel', 'tiktok', 'video', 'gravacao', 'reuniao', 'outro');
create type public.situacao_proposta   as enum ('rascunho', 'enviada', 'aceita', 'recusada');
create type public.situacao_contrato   as enum ('rascunho', 'enviado', 'assinado', 'cancelado');
create type public.situacao_cobranca   as enum ('aberta', 'paga', 'cancelada');

-- Código secreto dos links de proposta e de contrato (64 caracteres aleatórios).
create function public.novo_token() returns text
language sql volatile set search_path = public as
$$ select replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '') $$;


-- ---------------------------------------------------------------------
-- 2. Tabelas
-- ---------------------------------------------------------------------

-- Conta: quem paga. Guarda o plano e a assinatura.
create table public.contas (
  id                    uuid primary key default gen_random_uuid(),
  nome                  text not null check (char_length(nome) between 1 and 120),
  plano                 public.plano not null default 'comeco',
  situacao              public.situacao_assinatura not null default 'gratis',
  teste_ate             timestamptz,
  renova_em             timestamptz,
  criadores_extras      smallint not null default 0 check (criadores_extras >= 0),
  gateway               text,             -- ex.: 'asaas', 'mercadopago'
  gateway_cliente_id    text,
  gateway_assinatura_id text,
  criado_em             timestamptz not null default now()
);

-- Quem entra em cada conta (no plano Agência, a equipe).
create table public.membros (
  conta_id  uuid not null references public.contas on delete cascade,
  user_id   uuid not null references auth.users on delete cascade,
  papel     public.papel_membro not null default 'dono',
  criado_em timestamptz not null default now(),
  primary key (conta_id, user_id)
);
create index membros_user_idx on public.membros (user_id);

-- Criador: o perfil, as respostas do questionário inicial e o mídia kit.
create table public.criadores (
  id                 uuid primary key default gen_random_uuid(),
  conta_id           uuid not null references public.contas on delete cascade,
  nome               text not null check (char_length(nome) between 1 and 120),
  email              text,
  instagram          text check (instagram ~ '^[A-Za-z0-9._]{1,30}$'),   -- sem o @
  cidade             text,
  alcance            text,                -- bairro, cidade, região...
  nichos             text[] not null default '{}',
  tons               text[] not null default '{}',
  posicionamento     text,
  bio                text check (char_length(bio) <= 300),
  seguidores         integer check (seguidores >= 0),
  alcance_medio      integer check (alcance_medio >= 0),
  engajamento        numeric(5,2) check (engajamento between 0 and 100),
  numeros_em         date,
  formatos           text[] not null default '{}',
  recebe             text check (recebe in ('dinheiro', 'permuta', 'ambos')),
  respostas          jsonb not null default '{}',   -- respostas do questionário, como vieram
  whatsapp           text,
  lembretes_whatsapp boolean not null default false,
  fuso               text not null default 'America/Sao_Paulo',
  kit_slug           text unique check (kit_slug ~ '^[a-z0-9][a-z0-9._-]{2,39}$'),
  kit_publico        boolean not null default true,
  kit_mostra_precos  boolean not null default true,
  foto_url           text,
  criado_em          timestamptz not null default now(),
  atualizado_em      timestamptz not null default now()
);
create index criadores_conta_idx on public.criadores (conta_id);

-- Marcas com que o criador fala.
create table public.marcas (
  id               uuid primary key default gen_random_uuid(),
  criador_id       uuid not null references public.criadores on delete cascade,
  nome             text not null check (char_length(nome) between 1 and 120),
  segmento         text,
  cidade           text,
  instagram        text,
  contato_nome     text,
  contato_whatsapp text,
  contato_email    text,
  observacoes      text,
  criado_em        timestamptz not null default now(),
  atualizado_em    timestamptz not null default now(),
  unique (id, criador_id)
);
create unique index marcas_nome_unico on public.marcas (criador_id, lower(nome));

-- Tabela de preços (aparece no mídia kit quando no_kit = true).
create table public.precos (
  id             uuid primary key default gen_random_uuid(),
  criador_id     uuid not null references public.criadores on delete cascade,
  item           text not null check (char_length(item) between 1 and 80),
  descricao      text,
  valor_centavos integer not null check (valor_centavos >= 0),
  ordem          smallint not null default 0,
  no_kit         boolean not null default true,
  criado_em      timestamptz not null default now()
);
create index precos_criador_idx on public.precos (criador_id, ordem);

-- Publi: um trabalho com uma marca, que anda pelas 5 etapas.
create table public.publis (
  id                uuid primary key default gen_random_uuid(),
  criador_id        uuid not null references public.criadores on delete cascade,
  marca_id          uuid not null,
  titulo            text,
  etapa             public.etapa_publi not null default 'contato',
  etapa_desde       timestamptz not null default now(),
  valor_centavos    integer not null default 0 check (valor_centavos >= 0),
  permuta           boolean not null default false,
  permuta_descricao text,
  prazo             date,
  origem            public.origem_publi not null default 'manual',
  observacoes       text,
  criado_em         timestamptz not null default now(),
  atualizado_em     timestamptz not null default now(),
  unique (id, criador_id),
  -- a marca precisa ser do mesmo criador
  foreign key (marca_id, criador_id) references public.marcas (id, criador_id)
);
create index publis_criador_idx on public.publis (criador_id, etapa);
create index publis_marca_idx on public.publis (marca_id, criador_id);

-- Agenda: cada postagem (ligada a uma publi) ou compromisso solto.
create table public.agenda (
  id          uuid primary key default gen_random_uuid(),
  criador_id  uuid not null references public.criadores on delete cascade,
  publi_id    uuid,
  tipo        public.tipo_agenda not null default 'reels',
  titulo      text,
  quantidade  smallint not null default 1 check (quantidade between 1 and 99),
  quando      timestamptz,
  feito_em    timestamptz,
  link        text,
  observacoes text,
  criado_em   timestamptz not null default now(),
  foreign key (publi_id, criador_id) references public.publis (id, criador_id) on delete cascade,
  check (publi_id is not null or titulo is not null)
);
create index agenda_criador_idx on public.agenda (criador_id, quando);
create index agenda_publi_idx on public.agenda (publi_id, criador_id);

-- Proposta enviada por link para a marca.
create table public.propostas (
  id             uuid primary key default gen_random_uuid(),
  criador_id     uuid not null references public.criadores on delete cascade,
  publi_id       uuid not null,
  itens          jsonb not null default '[]' check (jsonb_typeof(itens) = 'array'),
  total_centavos integer not null default 0 check (total_centavos >= 0),
  validade       date,
  mensagem       text,
  situacao       public.situacao_proposta not null default 'rascunho',
  token          text not null unique default public.novo_token(),
  enviada_em     timestamptz,
  respondida_em  timestamptz,
  criado_em      timestamptz not null default now(),
  foreign key (publi_id, criador_id) references public.publis (id, criador_id) on delete cascade
);
create index propostas_publi_idx on public.propostas (publi_id, criador_id);

-- Contrato assinado por link pela marca.
create table public.contratos (
  id                  uuid primary key default gen_random_uuid(),
  criador_id          uuid not null references public.criadores on delete cascade,
  publi_id            uuid not null,
  texto               text not null,
  situacao            public.situacao_contrato not null default 'rascunho',
  token               text not null unique default public.novo_token(),
  enviado_em          timestamptz,
  assinado_em         timestamptz,
  assinante_nome      text,
  assinante_documento text,               -- CPF ou CNPJ, só números
  assinante_ip        text,
  criado_em           timestamptz not null default now(),
  foreign key (publi_id, criador_id) references public.publis (id, criador_id) on delete cascade
);
create index contratos_publi_idx on public.contratos (publi_id, criador_id);

-- Cobrança: o dinheiro de cada publi (a tela Dinheiro sai daqui).
create table public.cobrancas (
  id             uuid primary key default gen_random_uuid(),
  criador_id     uuid not null references public.criadores on delete cascade,
  publi_id       uuid not null,
  descricao      text,
  valor_centavos integer not null check (valor_centavos > 0),
  vencimento     date,
  situacao       public.situacao_cobranca not null default 'aberta',
  pago_em        timestamptz,
  forma          text check (forma in ('pix', 'transferencia', 'boleto', 'dinheiro', 'outro')),
  lembrete_em    timestamptz,
  criado_em      timestamptz not null default now(),
  foreign key (publi_id, criador_id) references public.publis (id, criador_id) on delete cascade,
  check ((situacao = 'paga') = (pago_em is not null))
);
create index cobrancas_criador_idx on public.cobrancas (criador_id, situacao);
create index cobrancas_publi_idx on public.cobrancas (publi_id, criador_id);

-- Pedido de orçamento que a marca manda pelo mídia kit.
create table public.pedidos (
  id                 uuid primary key default gen_random_uuid(),
  criador_id         uuid not null references public.criadores on delete cascade,
  marca              text not null check (char_length(marca) between 1 and 120),
  contato_nome       text check (char_length(contato_nome) <= 120),
  contato_whatsapp   text check (char_length(contato_whatsapp) <= 30),
  contato_email      text check (char_length(contato_email) <= 160),
  mensagem           text check (char_length(mensagem) <= 2000),
  orcamento_centavos integer check (orcamento_centavos >= 0),
  lido_em            timestamptz,
  publi_id           uuid,
  criado_em          timestamptz not null default now(),
  foreign key (publi_id, criador_id) references public.publis (id, criador_id) on delete set null (publi_id),
  check (contato_whatsapp is not null or contato_email is not null)
);
create index pedidos_criador_idx on public.pedidos (criador_id, criado_em desc);

-- Visitas ao mídia kit, somadas por dia.
create table public.kit_visitas (
  criador_id uuid not null references public.criadores on delete cascade,
  dia        date not null,
  visitas    integer not null default 0,
  primary key (criador_id, dia)
);


-- ---------------------------------------------------------------------
-- 3. Plano em uso e acesso
-- ---------------------------------------------------------------------

-- Plano que vale agora: teste vencido ou assinatura cancelada volta para o Começo.
create function public.plano_efetivo(p_conta uuid) returns public.plano
language sql stable set search_path = public as $$
  select case
    when c.plano = 'comeco' then 'comeco'::public.plano
    when c.situacao = 'teste' and c.teste_ate > now() then c.plano
    when c.situacao in ('ativa', 'atrasada') then c.plano
    else 'comeco'::public.plano
  end
  from public.contas c where c.id = p_conta
$$;

create function public.minhas_contas() returns setof uuid
language sql stable security definer set search_path = public as
$$ select conta_id from public.membros where user_id = auth.uid() $$;

create function public.meus_criadores() returns setof uuid
language sql stable security definer set search_path = public as $$
  select cr.id from public.criadores cr
  join public.membros m on m.conta_id = cr.conta_id
  where m.user_id = auth.uid()
$$;


-- ---------------------------------------------------------------------
-- 4. Regras automáticas (gatilhos)
-- ---------------------------------------------------------------------

create function public.tocar_atualizado_em() returns trigger
language plpgsql set search_path = public as
$$ begin new.atualizado_em := now(); return new; end $$;

create trigger criadores_atualizado before update on public.criadores for each row execute function public.tocar_atualizado_em();
create trigger marcas_atualizado    before update on public.marcas    for each row execute function public.tocar_atualizado_em();
create trigger publis_atualizado    before update on public.publis    for each row execute function public.tocar_atualizado_em();

-- Guarda desde quando a publi está na etapa (para "proposta sem resposta há 3 dias").
create function public.marcar_etapa() returns trigger
language plpgsql set search_path = public as $$
begin
  if new.etapa is distinct from old.etapa then new.etapa_desde := now(); end if;
  return new;
end $$;
create trigger publis_etapa before update of etapa on public.publis for each row execute function public.marcar_etapa();

-- Plano Começo: até 3 publis em andamento (tudo que não está "pago").
create function public.limite_publis() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_conta uuid; v_ativas int;
begin
  if new.etapa = 'pago' then return new; end if;
  if tg_op = 'UPDATE' and old.etapa <> 'pago' then return new; end if;
  select conta_id into v_conta from public.criadores where id = new.criador_id;
  if public.plano_efetivo(v_conta) <> 'comeco' then return new; end if;
  perform 1 from public.contas where id = v_conta for update;
  select count(*) into v_ativas
    from public.publis p join public.criadores cr on cr.id = p.criador_id
   where cr.conta_id = v_conta and p.etapa <> 'pago' and p.id <> new.id;
  if v_ativas >= 3 then
    raise exception 'O plano Começo permite até 3 publis em andamento.'
      using hint = 'Conclua uma publi ou passe para o plano Criador.';
  end if;
  return new;
end $$;
create trigger publis_limite before insert or update of etapa on public.publis
  for each row execute function public.limite_publis();

-- Propostas e contratos por link: só no Criador (ou Agência).
create function public.exige_plano_criador() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_conta uuid;
begin
  select conta_id into v_conta from public.criadores where id = new.criador_id;
  if public.plano_efetivo(v_conta) = 'comeco' then
    raise exception 'Propostas e contratos por link fazem parte do plano Criador.';
  end if;
  return new;
end $$;
create trigger propostas_plano before insert on public.propostas for each row execute function public.exige_plano_criador();
create trigger contratos_plano before insert on public.contratos for each row execute function public.exige_plano_criador();

-- Criadores por conta: 1 (Começo e Criador) ou 5 + extras (Agência).
create function public.limite_criadores() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_plano public.plano; v_extras int; v_total int; v_max int;
begin
  perform 1 from public.contas where id = new.conta_id for update;
  select public.plano_efetivo(id), criadores_extras into v_plano, v_extras from public.contas where id = new.conta_id;
  v_max := case when v_plano = 'agencia' then 5 + v_extras else 1 end;
  select count(*) into v_total from public.criadores where conta_id = new.conta_id;
  if v_total >= v_max then
    raise exception 'Seu plano permite % criador(es) nesta conta.', v_max;
  end if;
  return new;
end $$;
create trigger criadores_limite before insert on public.criadores for each row execute function public.limite_criadores();

-- Pessoas por conta: só a dona (Começo e Criador) ou dona + 3 da equipe (Agência).
create function public.limite_membros() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_max int; v_total int;
begin
  v_max := case when public.plano_efetivo(new.conta_id) = 'agencia' then 4 else 1 end;
  select count(*) into v_total from public.membros where conta_id = new.conta_id;
  if v_total >= v_max then
    raise exception 'Seu plano permite % pessoa(s) nesta conta.', v_max;
  end if;
  return new;
end $$;
create trigger membros_limite before insert on public.membros for each row execute function public.limite_membros();

-- Publi fechada com valor vira cobrança; publi marcada como paga quita as cobranças.
create function public.cobranca_automatica() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.etapa in ('fechado', 'entregue', 'pago') and new.valor_centavos > 0
     and (tg_op = 'INSERT' or old.etapa in ('contato', 'proposta'))
     and not exists (select 1 from public.cobrancas where publi_id = new.id) then
    insert into public.cobrancas (criador_id, publi_id, descricao, valor_centavos, vencimento)
    values (new.criador_id, new.id, coalesce(new.titulo, 'Publi'), new.valor_centavos, new.prazo);
  end if;
  if new.etapa = 'pago' and (tg_op = 'INSERT' or old.etapa <> 'pago') then
    update public.cobrancas set situacao = 'paga'
     where publi_id = new.id and situacao = 'aberta';
  end if;
  return null;
end $$;
create trigger publis_cobranca after insert or update of etapa on public.publis
  for each row execute function public.cobranca_automatica();

-- Data do pagamento acompanha a situação da cobrança.
create function public.ajustar_pagamento() returns trigger
language plpgsql set search_path = public as $$
begin
  if new.situacao = 'paga' and new.pago_em is null then new.pago_em := now(); end if;
  if new.situacao <> 'paga' then new.pago_em := null; end if;
  return new;
end $$;
create trigger cobrancas_pagamento before insert or update on public.cobrancas
  for each row execute function public.ajustar_pagamento();

-- Última cobrança paga leva a publi para "pago".
create function public.cobranca_paga() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.situacao = 'paga' and old.situacao <> 'paga'
     and not exists (select 1 from public.cobrancas where publi_id = new.publi_id and situacao = 'aberta') then
    update public.publis set etapa = 'pago' where id = new.publi_id and etapa <> 'pago';
  end if;
  return null;
end $$;
create trigger cobrancas_paga after update of situacao on public.cobrancas
  for each row execute function public.cobranca_paga();

-- Proposta enviada: marca a data e leva a publi de "contato" para "proposta".
create function public.proposta_enviada() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.situacao = 'enviada' and (tg_op = 'INSERT' or old.situacao <> 'enviada') then
    new.enviada_em := now();
    update public.publis set etapa = 'proposta' where id = new.publi_id and etapa = 'contato';
  end if;
  return new;
end $$;
create trigger propostas_enviada before insert or update on public.propostas
  for each row execute function public.proposta_enviada();

-- Contrato: só fica "assinado" pelo link da marca e, depois disso, não muda (só pode ser cancelado).
create function public.proteger_contrato() returns trigger
language plpgsql set search_path = public as $$
declare v_link boolean := coalesce(current_setting('elo.assinando', true), '') = 'sim';
begin
  if tg_op = 'UPDATE' and old.situacao = 'assinado' and not v_link then
    if new.situacao = 'cancelado' and new.texto = old.texto then return new; end if;
    raise exception 'Contrato assinado não pode ser alterado.';
  end if;
  if new.situacao = 'assinado' and (tg_op = 'INSERT' or old.situacao <> 'assinado') and not v_link then
    raise exception 'O contrato só fica assinado quando a marca assina pelo link.';
  end if;
  if new.situacao = 'enviado' and (tg_op = 'INSERT' or old.situacao <> 'enviado') then
    new.enviado_em := now();
  end if;
  return new;
end $$;
create trigger contratos_protecao before insert or update on public.contratos
  for each row execute function public.proteger_contrato();

-- Cadastro novo (Supabase Auth): cria a conta, a pessoa como dona e o perfil de criador.
-- No cadastro, o app manda { nome, plano } em options.data do signUp.
create function public.nova_conta() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_conta uuid; v_plano public.plano := 'comeco'; v_nome text;
begin
  v_nome := left(coalesce(nullif(trim(new.raw_user_meta_data ->> 'nome'), ''), split_part(new.email, '@', 1), 'Criador'), 120);
  if new.raw_user_meta_data ->> 'plano' = 'criador' then v_plano := 'criador'; end if;
  insert into public.contas (nome, plano, situacao, teste_ate)
  values (v_nome, v_plano,
          case when v_plano = 'criador' then 'teste' else 'gratis' end::public.situacao_assinatura,
          case when v_plano = 'criador' then now() + interval '14 days' end)
  returning id into v_conta;
  insert into public.membros (conta_id, user_id, papel) values (v_conta, new.id, 'dono');
  insert into public.criadores (conta_id, nome, email) values (v_conta, v_nome, new.email);
  return new;
end $$;
create trigger elo_nova_conta after insert on auth.users for each row execute function public.nova_conta();


-- ---------------------------------------------------------------------
-- 5. Segurança: cada pessoa só vê o que é seu
-- ---------------------------------------------------------------------
alter table public.contas      enable row level security;
alter table public.membros     enable row level security;
alter table public.criadores   enable row level security;
alter table public.marcas      enable row level security;
alter table public.precos      enable row level security;
alter table public.publis      enable row level security;
alter table public.agenda      enable row level security;
alter table public.propostas   enable row level security;
alter table public.contratos   enable row level security;
alter table public.cobrancas   enable row level security;
alter table public.pedidos     enable row level security;
alter table public.kit_visitas enable row level security;

create policy "ver minha conta"      on public.contas  for select to authenticated using (id in (select public.minhas_contas()));
create policy "renomear minha conta" on public.contas  for update to authenticated using (id in (select public.minhas_contas())) with check (id in (select public.minhas_contas()));
create policy "ver a equipe"         on public.membros for select to authenticated using (conta_id in (select public.minhas_contas()));

create policy "ver criadores"    on public.criadores for select to authenticated using (conta_id in (select public.minhas_contas()));
create policy "criar criador"    on public.criadores for insert to authenticated with check (conta_id in (select public.minhas_contas()));
create policy "editar criador"   on public.criadores for update to authenticated using (conta_id in (select public.minhas_contas())) with check (conta_id in (select public.minhas_contas()));

create policy "meus dados" on public.marcas    for all to authenticated using (criador_id in (select public.meus_criadores())) with check (criador_id in (select public.meus_criadores()));
create policy "meus dados" on public.precos    for all to authenticated using (criador_id in (select public.meus_criadores())) with check (criador_id in (select public.meus_criadores()));
create policy "meus dados" on public.publis    for all to authenticated using (criador_id in (select public.meus_criadores())) with check (criador_id in (select public.meus_criadores()));
create policy "meus dados" on public.agenda    for all to authenticated using (criador_id in (select public.meus_criadores())) with check (criador_id in (select public.meus_criadores()));
create policy "meus dados" on public.propostas for all to authenticated using (criador_id in (select public.meus_criadores())) with check (criador_id in (select public.meus_criadores()));
create policy "meus dados" on public.contratos for all to authenticated using (criador_id in (select public.meus_criadores())) with check (criador_id in (select public.meus_criadores()));
create policy "meus dados" on public.cobrancas for all to authenticated using (criador_id in (select public.meus_criadores())) with check (criador_id in (select public.meus_criadores()));

create policy "ver pedidos"    on public.pedidos for select to authenticated using (criador_id in (select public.meus_criadores()));
create policy "marcar pedido"  on public.pedidos for update to authenticated using (criador_id in (select public.meus_criadores())) with check (criador_id in (select public.meus_criadores()));
create policy "apagar pedido"  on public.pedidos for delete to authenticated using (criador_id in (select public.meus_criadores()));
create policy "ver visitas"    on public.kit_visitas for select to authenticated using (criador_id in (select public.meus_criadores()));

-- Colunas que o app não pode mexer (plano, dono, assinatura do contrato, códigos dos links).
revoke insert, update, delete on public.contas from authenticated;
grant  update (nome) on public.contas to authenticated;
revoke insert, update, delete on public.membros from authenticated;
revoke update, delete on public.criadores from authenticated;
grant  update (nome, email, instagram, cidade, alcance, nichos, tons, posicionamento, bio, seguidores,
               alcance_medio, engajamento, numeros_em, formatos, recebe, respostas, whatsapp,
               lembretes_whatsapp, fuso, kit_slug, kit_publico, kit_mostra_precos, foto_url)
  on public.criadores to authenticated;
revoke insert, update on public.propostas from authenticated;
grant  insert (id, criador_id, publi_id, itens, total_centavos, validade, mensagem, situacao) on public.propostas to authenticated;
grant  update (itens, total_centavos, validade, mensagem, situacao) on public.propostas to authenticated;
revoke insert, update on public.contratos from authenticated;
grant  insert (id, criador_id, publi_id, texto, situacao) on public.contratos to authenticated;
grant  update (texto, situacao) on public.contratos to authenticated;
revoke insert, update on public.pedidos from authenticated;
grant  update (lido_em, publi_id) on public.pedidos to authenticated;
revoke insert, update, delete on public.kit_visitas from authenticated;


-- ---------------------------------------------------------------------
-- 6. Resumos prontos para as telas (respeitam o RLS de quem consulta)
-- ---------------------------------------------------------------------

-- Plano em uso e dias de teste restantes.
create view public.minha_conta with (security_invoker = true) as
select c.id, c.nome, c.plano, c.situacao, c.teste_ate, c.renova_em,
       public.plano_efetivo(c.id) as plano_em_uso,
       case when c.situacao = 'teste' and c.teste_ate > now()
            then ceil(extract(epoch from c.teste_ate - now()) / 86400)::int else 0 end as dias_de_teste
  from public.contas c;

-- Números do topo da tela Hoje.
create view public.painel_resumo with (security_invoker = true) as
select cr.id as criador_id,
  (select coalesce(sum(c.valor_centavos), 0) from public.cobrancas c
    where c.criador_id = cr.id and c.situacao = 'aberta')::bigint as a_receber_centavos,
  (select coalesce(sum(c.valor_centavos), 0) from public.cobrancas c
    where c.criador_id = cr.id and c.situacao = 'aberta'
      and c.vencimento < (now() at time zone cr.fuso)::date)::bigint as atrasado_centavos,
  (select coalesce(sum(c.valor_centavos), 0) from public.cobrancas c
    where c.criador_id = cr.id and c.situacao = 'paga' and c.pago_em >= now() - interval '30 days')::bigint as recebido_30d_centavos,
  (select count(*) from public.publis p where p.criador_id = cr.id and p.etapa <> 'pago')::int as publis_ativas,
  (select count(*) from public.agenda a
    where a.criador_id = cr.id and a.publi_id is not null and a.feito_em is null
      and a.quando >= (date_trunc('day', now() at time zone cr.fuso) at time zone cr.fuso)
      and a.quando <  (date_trunc('day', now() at time zone cr.fuso) + interval '7 days') at time zone cr.fuso)::int as entregas_7_dias,
  (select coalesce(sum(v.visitas), 0) from public.kit_visitas v
    where v.criador_id = cr.id and v.dia > (now() at time zone cr.fuso)::date - 7)::int as visitas_kit_7_dias,
  (select count(*) from public.pedidos pd where pd.criador_id = cr.id and pd.lido_em is null)::int as pedidos_novos
from public.criadores cr;

-- "Hoje você tem N coisas para resolver".
create view public.tarefas_hoje with (security_invoker = true) as
with h as (select id, fuso, (now() at time zone fuso)::date as dia from public.criadores)
select a.criador_id, 'postar'::text as tipo, a.id as ref_id, a.publi_id, m.nome as marca,
       coalesce(a.titulo, a.tipo::text) as detalhe, null::integer as valor_centavos, a.quando
  from public.agenda a join h on h.id = a.criador_id
  left join public.publis p on p.id = a.publi_id left join public.marcas m on m.id = p.marca_id
 where a.feito_em is null and (a.quando at time zone h.fuso)::date = h.dia
union all
select c.criador_id, 'cobrar', c.id, c.publi_id, m.nome, c.descricao, c.valor_centavos,
       c.vencimento::timestamp at time zone h.fuso
  from public.cobrancas c join h on h.id = c.criador_id
  join public.publis p on p.id = c.publi_id join public.marcas m on m.id = p.marca_id
 where c.situacao = 'aberta' and c.vencimento < h.dia
union all
select p.criador_id, 'responder', p.id, p.id, m.nome, p.titulo, p.valor_centavos, p.etapa_desde
  from public.publis p join public.marcas m on m.id = p.marca_id
 where p.etapa = 'proposta' and p.etapa_desde < now() - interval '2 days'
union all
select pd.criador_id, 'pedido', pd.id, null, pd.marca, pd.mensagem, pd.orcamento_centavos, pd.criado_em
  from public.pedidos pd where pd.lido_em is null;

-- Quantas publis e quanto dinheiro em cada etapa.
create view public.funil with (security_invoker = true) as
select criador_id, etapa, count(*)::int as publis, sum(valor_centavos)::bigint as valor_centavos
  from public.publis group by criador_id, etapa;

-- Recebido por mês (gráfico da tela Dinheiro e resumo para o contador).
create view public.recebido_por_mes with (security_invoker = true) as
select c.criador_id, date_trunc('month', c.pago_em at time zone cr.fuso)::date as mes,
       sum(c.valor_centavos)::bigint as valor_centavos, count(*)::int as cobrancas
  from public.cobrancas c join public.criadores cr on cr.id = c.criador_id
 where c.situacao = 'paga'
 group by c.criador_id, 2;


-- ---------------------------------------------------------------------
-- 7. Funções que as páginas públicas chamam (mídia kit, proposta, contrato)
-- ---------------------------------------------------------------------

-- Abre o mídia kit pelo link (elo.app/<slug>) e conta a visita.
create function public.abrir_kit(p_slug text) returns jsonb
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
    'formatos', cr.formatos, 'selo_elo', public.plano_efetivo(cr.conta_id) = 'comeco',
    'precos', case when cr.kit_mostra_precos then coalesce((
        select jsonb_agg(jsonb_build_object('item', item, 'descricao', descricao, 'valor_centavos', valor_centavos) order by ordem, item)
          from public.precos where criador_id = cr.id and no_kit), '[]'::jsonb) end);
end $$;

-- A marca pede orçamento pelo mídia kit; cai como pedido novo no painel.
create function public.pedir_orcamento(p_slug text, p_marca text, p_contato_nome text, p_whatsapp text,
                                       p_email text, p_mensagem text, p_orcamento_centavos integer default null)
returns void language plpgsql security definer set search_path = public as $$
declare v_criador uuid;
begin
  select id into v_criador from public.criadores where kit_slug = lower(p_slug) and kit_publico;
  if v_criador is null then raise exception 'Mídia kit não encontrado.'; end if;
  if (select count(*) from public.pedidos where criador_id = v_criador and criado_em > now() - interval '1 hour') >= 20 then
    raise exception 'Muitos pedidos agora. Tente de novo mais tarde.';
  end if;
  insert into public.pedidos (criador_id, marca, contato_nome, contato_whatsapp, contato_email, mensagem, orcamento_centavos)
  values (v_criador, trim(p_marca), nullif(trim(p_contato_nome), ''), nullif(trim(p_whatsapp), ''),
          nullif(trim(p_email), ''), nullif(trim(p_mensagem), ''), p_orcamento_centavos);
end $$;

create function public.ver_proposta(p_token text) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('criador', cr.nome, 'instagram', cr.instagram, 'marca', m.nome, 'titulo', p.titulo,
                            'itens', pr.itens, 'total_centavos', pr.total_centavos, 'validade', pr.validade,
                            'mensagem', pr.mensagem, 'situacao', pr.situacao)
    from public.propostas pr
    join public.publis p on p.id = pr.publi_id
    join public.marcas m on m.id = p.marca_id
    join public.criadores cr on cr.id = pr.criador_id
   where pr.token = p_token and pr.situacao in ('enviada', 'aceita', 'recusada')
$$;

-- A marca aceita (a publi vai para "fechado" e vira cobrança) ou recusa.
create function public.responder_proposta(p_token text, p_aceita boolean) returns void
language plpgsql security definer set search_path = public as $$
declare v_publi uuid; v_total int; v_validade date; v_fuso text;
begin
  select pr.publi_id, pr.total_centavos, pr.validade, cr.fuso into v_publi, v_total, v_validade, v_fuso
    from public.propostas pr join public.criadores cr on cr.id = pr.criador_id
   where pr.token = p_token and pr.situacao = 'enviada' for update of pr;
  if v_publi is null then raise exception 'Proposta não encontrada ou já respondida.'; end if;
  if p_aceita and v_validade < (now() at time zone v_fuso)::date then
    raise exception 'Esta proposta venceu. Peça uma nova ao criador.';
  end if;
  update public.propostas
     set situacao = case when p_aceita then 'aceita' else 'recusada' end::public.situacao_proposta,
         respondida_em = now()
   where token = p_token;
  if p_aceita then
    update public.publis
       set valor_centavos = case when valor_centavos = 0 then v_total else valor_centavos end,
           etapa = 'fechado'
     where id = v_publi and etapa in ('contato', 'proposta');
  end if;
end $$;

create function public.ver_contrato(p_token text) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('criador', cr.nome, 'marca', m.nome, 'texto', ct.texto, 'situacao', ct.situacao,
                            'assinado_em', ct.assinado_em, 'assinante_nome', ct.assinante_nome)
    from public.contratos ct
    join public.publis p on p.id = ct.publi_id
    join public.marcas m on m.id = p.marca_id
    join public.criadores cr on cr.id = ct.criador_id
   where ct.token = p_token and ct.situacao in ('enviado', 'assinado')
$$;

-- A marca assina pelo link: guarda nome, CPF/CNPJ, data e IP.
create function public.assinar_contrato(p_token text, p_nome text, p_documento text) returns void
language plpgsql security definer set search_path = public as $$
declare v_doc text := regexp_replace(coalesce(p_documento, ''), '\D', '', 'g');
begin
  if char_length(trim(coalesce(p_nome, ''))) < 3 then raise exception 'Escreva o nome completo de quem assina.'; end if;
  if char_length(v_doc) not in (11, 14) then raise exception 'Informe um CPF ou CNPJ válido.'; end if;
  perform set_config('elo.assinando', 'sim', true);
  update public.contratos
     set situacao = 'assinado', assinado_em = now(), assinante_nome = trim(p_nome), assinante_documento = v_doc,
         assinante_ip = nullif(split_part(coalesce(current_setting('request.headers', true)::json ->> 'x-forwarded-for', ''), ',', 1), '')
   where token = p_token and situacao = 'enviado';
  if not found then raise exception 'Contrato não encontrado ou já assinado.'; end if;
  perform set_config('elo.assinando', '', true);
end $$;

-- Apagar a conta e todos os dados (direito de exclusão da LGPD).
create function public.excluir_minha_conta() returns void
language plpgsql security definer set search_path = public as $$
declare v_user uuid := auth.uid();
begin
  if v_user is null then raise exception 'Entre na sua conta primeiro.'; end if;
  delete from public.contas where id in (select conta_id from public.membros where user_id = v_user and papel = 'dono');
  delete from auth.users where id = v_user;
end $$;


-- ---------------------------------------------------------------------
-- 8. Quem pode chamar o quê
-- ---------------------------------------------------------------------
-- Visitante sem login não lê tabela nenhuma: só as funções públicas acima.
revoke all on all tables in schema public from anon;
revoke execute on all functions in schema public from public, anon, authenticated;
revoke insert, update, delete on public.minha_conta, public.painel_resumo, public.tarefas_hoje,
  public.funil, public.recebido_por_mes from authenticated;

grant execute on function public.abrir_kit(text),
                          public.pedir_orcamento(text, text, text, text, text, text, integer),
                          public.ver_proposta(text),
                          public.responder_proposta(text, boolean),
                          public.ver_contrato(text),
                          public.assinar_contrato(text, text, text)
  to anon, authenticated;

grant execute on function public.novo_token(),
                          public.plano_efetivo(uuid),
                          public.minhas_contas(),
                          public.meus_criadores(),
                          public.excluir_minha_conta()
  to authenticated;
