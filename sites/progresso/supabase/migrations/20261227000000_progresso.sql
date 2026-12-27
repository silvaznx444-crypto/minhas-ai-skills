-- PROGRESSO: tabelas, segurança por usuário e regras.
-- Cada linha pertence a uma pessoa (usuario_id) e só ela lê ou grava.

-- ---------- utilidades ----------
create or replace function public.marcar_atualizacao() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.atualizado_em := now();
  return new;
end $$;

create or replace function public.fuso_valido(f text) returns boolean
language sql stable set search_path = '' as $$
  select exists (select 1 from pg_catalog.pg_timezone_names where name = f)
$$;

-- ---------- usuários ----------
create table public.perfis (
  id uuid primary key references auth.users (id) on delete cascade,
  nome text not null default '' check (char_length(nome) <= 80),
  fuso text not null default 'America/Sao_Paulo',
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

create or replace function public.conferir_fuso() returns trigger
language plpgsql set search_path = '' as $$
begin
  if not public.fuso_valido(new.fuso) then
    raise exception 'fuso inválido: %', new.fuso using errcode = '22023';
  end if;
  return new;
end $$;

-- ---------- configurações dos lembretes ----------
create table public.configuracoes (
  usuario_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  push_ativo boolean not null default true,
  manha_ativo boolean not null default true,
  manha_hora time not null default '07:30',
  noite_ativo boolean not null default true,
  noite_hora time not null default '21:30',
  reforco_ativo boolean not null default true,
  reforco_hora time not null default '22:15',
  noite_so_pendente boolean not null default false,
  atualizado_em timestamptz not null default now()
);

-- ---------- check-ins ----------
create table public.checkins (
  id uuid primary key default gen_random_uuid(),
  usuario_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  data date not null,
  pensei_antes text check (pensei_antes in ('sim', 'parcial', 'nao')),
  brincadeiras text check (brincadeiras in ('sim', 'parcial', 'nao')),
  obrigacoes text check (obrigacoes in ('sim', 'parcial', 'nao')),
  carinho text check (carinho in ('sim', 'parcial', 'nao')),
  atencao text check (atencao in ('sim', 'parcial', 'nao')),
  promessas text check (promessas in ('sim', 'parcial', 'nao')),
  espiritual text check (espiritual in ('sim', 'parcial', 'nao')),
  percebi text not null default '',
  fiz_bem text not null default '',
  melhorar text not null default '',
  concluido_em timestamptz,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  unique (usuario_id, data),
  constraint concluido_tem_respostas check (
    concluido_em is null or (
      pensei_antes is not null and brincadeiras is not null and obrigacoes is not null and carinho is not null
      and atencao is not null and promessas is not null and espiritual is not null
    )
  )
);

-- ---------- hábitos ----------
create table public.habitos (
  id uuid primary key default gen_random_uuid(),
  usuario_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  pilar text not null check (pilar in ('autocontrole', 'atencao', 'relacionamento', 'espiritual')),
  titulo text not null check (char_length(btrim(titulo)) between 1 and 140),
  ordem int not null default 0,
  ativo boolean not null default true,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  unique (id, usuario_id)
);
create index habitos_usuario on public.habitos (usuario_id, pilar, ordem);

create table public.habito_registros (
  usuario_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  habito_id uuid not null,
  data date not null,
  criado_em timestamptz not null default now(),
  primary key (habito_id, data),
  -- o hábito precisa ser da mesma pessoa
  foreign key (habito_id, usuario_id) references public.habitos (id, usuario_id) on delete cascade
);
create index habito_registros_usuario on public.habito_registros (usuario_id, data);

-- ---------- reflexão diária de cada pilar ----------
create table public.reflexoes (
  id uuid primary key default gen_random_uuid(),
  usuario_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  pilar text not null check (pilar in ('autocontrole', 'atencao', 'relacionamento', 'espiritual')),
  data date not null,
  texto text not null default '',
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  unique (usuario_id, pilar, data)
);

-- ---------- ouvir, entender e executar ----------
create table public.instrucoes (
  id uuid primary key default gen_random_uuid(),
  usuario_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  informacao text not null check (char_length(btrim(informacao)) > 0),
  o_que_fazer text not null default '',
  confirmacao text not null default '',
  prazo date,
  etapa int not null default 2 check (etapa between 1 and 5),
  concluido_em timestamptz,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  constraint etapa_e_conclusao check ((etapa = 5) = (concluido_em is not null))
);
create index instrucoes_usuario on public.instrucoes (usuario_id, criado_em desc);

-- ---------- relacionamento e vida espiritual ----------
create table public.registros (
  id uuid primary key default gen_random_uuid(),
  usuario_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  area text not null check (area in ('relacionamento', 'espiritual')),
  tipo text not null,
  titulo text not null default '' check (char_length(titulo) <= 200),
  texto text not null default '',
  data date not null,
  prazo date,
  concluido_em timestamptz,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  constraint tipo_da_area check (
    (area = 'relacionamento' and tipo in ('momento', 'encontro', 'carinho', 'conversa', 'compromisso'))
    or (area = 'espiritual' and tipo in ('diario', 'oracao', 'leitura', 'reflexao', 'gratidao'))
  )
);
create index registros_usuario on public.registros (usuario_id, area, data desc);

-- ---------- desafio de 7 dias ----------
create table public.desafios (
  id uuid primary key default gen_random_uuid(),
  usuario_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  inicio date not null,
  encerrado_em timestamptz,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  unique (id, usuario_id)
);
create unique index um_desafio_aberto on public.desafios (usuario_id) where encerrado_em is null;

create table public.desafio_dias (
  desafio_id uuid not null,
  usuario_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  dia int not null check (dia between 1 and 7),
  atividades int[] not null default '{}',
  reflexao text not null default '',
  concluido_em timestamptz,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  primary key (desafio_id, dia),
  foreign key (desafio_id, usuario_id) references public.desafios (id, usuario_id) on delete cascade
);
create index desafio_dias_usuario on public.desafio_dias (usuario_id);

-- ---------- diário ----------
create table public.diario (
  id uuid primary key default gen_random_uuid(),
  usuario_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  data date not null,
  categoria text not null default 'geral'
    check (categoria in ('geral', 'trabalho', 'relacionamento', 'familia', 'espiritual', 'saude')),
  humor int check (humor between 1 and 5),
  energia int check (energia between 1 and 5),
  concentracao int check (concentracao between 1 and 5),
  acontecimentos text not null default '',
  erros text not null default '',
  aprendizados text not null default '',
  positivas text not null default '',
  proximos text not null default '',
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
create index diario_usuario on public.diario (usuario_id, data desc);

-- ---------- notificações ----------
create table public.inscricoes_push (
  id uuid primary key default gen_random_uuid(),
  usuario_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  endpoint text not null unique check (endpoint ~ '^https://' and char_length(endpoint) <= 1000),
  p256dh text not null check (char_length(p256dh) <= 200),
  auth text not null check (char_length(auth) <= 100),
  aparelho text not null default '' check (char_length(aparelho) <= 80),
  criado_em timestamptz not null default now()
);
create index inscricoes_usuario on public.inscricoes_push (usuario_id);

-- Um lembrete de cada tipo por dia: a chave impede envio repetido.
create table public.notificacoes (
  usuario_id uuid not null references auth.users (id) on delete cascade,
  tipo text not null check (tipo in ('manha', 'noite', 'reforco')),
  data date not null,
  situacao text not null default 'reservada' check (situacao in ('reservada', 'enviada', 'falhou')),
  tentativas int not null default 1,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  primary key (usuario_id, tipo, data)
);

-- ---------- gatilhos ----------
do $$
declare t text;
begin
  foreach t in array array['perfis','configuracoes','checkins','habitos','reflexoes','instrucoes','registros',
                           'desafios','desafio_dias','diario','notificacoes'] loop
    execute format('create trigger atualizacao before update on public.%I
      for each row execute function public.marcar_atualizacao()', t);
  end loop;
end $$;
create trigger fuso before insert or update of fuso on public.perfis
  for each row execute function public.conferir_fuso();

-- Conta nova: perfil, lembretes no horário padrão e os hábitos dos quatro pilares.
create or replace function public.preparar_conta() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.perfis (id, nome)
    values (new.id, left(coalesce(new.raw_user_meta_data ->> 'nome', ''), 80));
  insert into public.configuracoes (usuario_id) values (new.id);
  insert into public.habitos (usuario_id, pilar, titulo, ordem)
  select new.id, h.pilar, h.titulo, h.ordem from (values
    ('autocontrole', 'Pensar antes de falar', 1),
    ('autocontrole', 'Evitar comentários inadequados', 2),
    ('autocontrole', 'Não fazer piadas às custas de outras pessoas', 3),
    ('autocontrole', 'Identificar os momentos sérios', 4),
    ('autocontrole', 'Não precisar ser o centro das atenções', 5),
    ('autocontrole', 'Não transformar toda situação em brincadeira', 6),
    ('autocontrole', 'Ficar em silêncio quando necessário', 7),
    ('atencao', 'Praticar escuta ativa', 1),
    ('atencao', 'Confirmar informações importantes', 2),
    ('atencao', 'Evitar distrações durante conversas', 3),
    ('atencao', 'Repetir mentalmente as instruções recebidas', 4),
    ('atencao', 'Concluir uma tarefa antes de iniciar outra', 5),
    ('atencao', 'Registrar compromissos e informações importantes', 6),
    ('relacionamento', 'Demonstrar carinho espontaneamente', 1),
    ('relacionamento', 'Fazer um elogio sincero', 2),
    ('relacionamento', 'Planejar um momento especial', 3),
    ('relacionamento', 'Escutar sem interromper', 4),
    ('relacionamento', 'Não transformar conversas sérias em brincadeiras', 5),
    ('relacionamento', 'Reconhecer erros sem justificativas imediatas', 6),
    ('relacionamento', 'Não prometer o que não consigo cumprir', 7),
    ('relacionamento', 'Respeitar limites', 8),
    ('relacionamento', 'Não exigir reconhecimento por pequenas atitudes', 9),
    ('relacionamento', 'Manter a consistência', 10),
    ('espiritual', 'Reservar tempo para oração', 1),
    ('espiritual', 'Ler a Bíblia', 2),
    ('espiritual', 'Fazer uma reflexão', 3),
    ('espiritual', 'Praticar gratidão', 4),
    ('espiritual', 'Refletir sobre minhas atitudes', 5),
    ('espiritual', 'Trabalhar paciência e domínio próprio', 6)
  ) as h (pilar, titulo, ordem);
  return new;
end $$;
create trigger preparar_conta after insert on auth.users
  for each row execute function public.preparar_conta();

-- ---------- segurança por linha ----------
do $$
declare t text;
begin
  foreach t in array array['configuracoes','checkins','habitos','habito_registros','reflexoes','instrucoes',
                           'registros','desafios','desafio_dias','diario','inscricoes_push'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy dono on public.%I for all to authenticated
      using (usuario_id = (select auth.uid())) with check (usuario_id = (select auth.uid()))', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('grant all on public.%I to service_role', t);
  end loop;
end $$;

alter table public.perfis enable row level security;
create policy dono_le on public.perfis for select to authenticated using (id = (select auth.uid()));
create policy dono_edita on public.perfis for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));
revoke all on public.perfis from anon, authenticated;
grant select on public.perfis to authenticated;
grant update (nome, fuso) on public.perfis to authenticated;
grant all on public.perfis to service_role;

-- O histórico de envios é escrito só pelo servidor.
alter table public.notificacoes enable row level security;
create policy dono_le on public.notificacoes for select to authenticated using (usuario_id = (select auth.uid()));
revoke all on public.notificacoes from anon, authenticated;
grant select on public.notificacoes to authenticated;
grant all on public.notificacoes to service_role;

-- ---------- ações ----------
-- O mesmo aparelho pode trocar de conta: a inscrição passa para quem está usando agora.
create or replace function public.inscrever_push(p_endpoint text, p_p256dh text, p_auth text, p_aparelho text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'sem sessão' using errcode = '42501'; end if;
  insert into public.inscricoes_push (usuario_id, endpoint, p256dh, auth, aparelho)
    values (auth.uid(), p_endpoint, p_p256dh, p_auth, left(coalesce(p_aparelho, ''), 80))
  on conflict (endpoint) do update
    set usuario_id = excluded.usuario_id, p256dh = excluded.p256dh,
        auth = excluded.auth, aparelho = excluded.aparelho;
end $$;

create or replace function public.excluir_minha_conta() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'sem sessão' using errcode = '42501'; end if;
  delete from auth.users where id = auth.uid();
end $$;

-- Lembretes que vencem agora, no horário local de cada pessoa. Reserva antes de enviar, para nunca repetir.
-- Se o servidor atrasar, o lembrete ainda sai em até 60 minutos. Um envio que falhou é tentado até 3 vezes.
create or replace function public.reservar_lembretes(p_agora timestamptz default now())
returns table (usuario_id uuid, tipo text, data date)
language sql security definer set search_path = '' as $$
  with pessoas as (
    select c.*, (p_agora at time zone p.fuso) as local_agora
    from public.configuracoes c
    join public.perfis p on p.id = c.usuario_id
    where c.push_ativo
      and exists (select 1 from public.inscricoes_push i where i.usuario_id = c.usuario_id)
  ), situacao as (
    select pe.*, pe.local_agora::date as hoje,
      exists (select 1 from public.checkins k
              where k.usuario_id = pe.usuario_id and k.data = pe.local_agora::date
                and k.concluido_em is not null) as feito
    from pessoas pe
  ), vencidos as (
    select s.usuario_id, v.tipo, s.hoje
    from situacao s
    cross join lateral (values
      ('manha', s.manha_ativo, s.manha_hora),
      ('noite', s.noite_ativo and not (s.noite_so_pendente and s.feito), s.noite_hora),
      ('reforco', s.reforco_ativo and not s.feito, s.reforco_hora)
    ) as v (tipo, ligado, hora)
    where v.ligado
      and s.local_agora >= s.hoje + v.hora
      and s.local_agora < s.hoje + v.hora + interval '60 minutes'
  )
  insert into public.notificacoes as n (usuario_id, tipo, data)
  select v.usuario_id, v.tipo, v.hoje from vencidos v
  on conflict on constraint notificacoes_pkey do update
    set situacao = 'reservada', tentativas = n.tentativas + 1
    where n.tentativas < 3 and (
      n.situacao = 'falhou'
      -- a função caiu entre reservar e enviar
      or (n.situacao = 'reservada' and n.atualizado_em < p_agora - interval '5 minutes')
    )
  returning n.usuario_id, n.tipo, n.data
$$;

revoke all on function public.reservar_lembretes(timestamptz) from public, anon, authenticated;
grant execute on function public.reservar_lembretes(timestamptz) to service_role;
revoke all on function public.inscrever_push(text, text, text, text) from public, anon;
grant execute on function public.inscrever_push(text, text, text, text) to authenticated;
revoke all on function public.excluir_minha_conta() from public, anon;
grant execute on function public.excluir_minha_conta() to authenticated;
revoke all on function public.preparar_conta() from public, anon, authenticated;
