-- =====================================================================
-- VOX — conexão com o Instagram e análises do perfil
-- A chave de acesso do Instagram fica numa tabela que o site não lê (nem o próprio dono):
-- só o programa "instagram" do Supabase (Edge Function) usa, pela conexão direta com o banco.
-- Pode rodar uma vez, depois das outras duas migrações.
-- =====================================================================

-- Uma conexão por criador. "token" é a chave do Instagram: nunca sai do servidor.
create table public.instagram_conexoes (
  criador_id   uuid primary key references public.criadores on delete cascade,
  ig_user_id   text not null,
  username     text,
  token        text not null,
  token_expira timestamptz,
  permissoes   text[] not null default '{}',
  conectado_em timestamptz not null default now(),
  renovado_em  timestamptz not null default now()
);

-- Login em andamento: o código "estado" liga a volta do Instagram a quem clicou em conectar.
create table public.instagram_estados (
  estado     text primary key,
  criador_id uuid not null references public.criadores on delete cascade,
  user_id    uuid not null references auth.users on delete cascade,
  criado_em  timestamptz not null default now()
);

-- Cada análise feita, com os números e o que o assistente concluiu.
create table public.instagram_analises (
  id         uuid primary key default gen_random_uuid(),
  criador_id uuid not null references public.criadores on delete cascade,
  feita_em   timestamptz not null default now(),
  username   text,
  resumo     jsonb not null
);
create index instagram_analises_criador_idx on public.instagram_analises (criador_id, feita_em desc);

alter table public.instagram_conexoes enable row level security;
alter table public.instagram_estados  enable row level security;
alter table public.instagram_analises enable row level security;
create policy "ver minhas analises" on public.instagram_analises for select to authenticated
  using (criador_id in (select public.meus_criadores()));

revoke all on public.instagram_conexoes, public.instagram_estados, public.instagram_analises from anon, authenticated;
grant select on public.instagram_analises to authenticated;

-- Situação da conexão, sem a chave.
create function public.instagram_situacao() returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(
    (select jsonb_build_object('conectado', true, 'username', c.username,
                               'conectado_em', c.conectado_em, 'expira', c.token_expira)
       from public.instagram_conexoes c
      where c.criador_id in (select public.meus_criadores())
      order by c.conectado_em desc limit 1),
    jsonb_build_object('conectado', false));
$$;

-- Desconectar: apaga a chave. As análises já feitas continuam até a pessoa excluir a conta.
create function public.instagram_desconectar() returns void
language sql security definer set search_path = public as $$
  delete from public.instagram_conexoes where criador_id in (select public.meus_criadores());
$$;

revoke execute on function public.instagram_situacao(), public.instagram_desconectar() from public, anon;
grant execute on function public.instagram_situacao(), public.instagram_desconectar() to authenticated;
