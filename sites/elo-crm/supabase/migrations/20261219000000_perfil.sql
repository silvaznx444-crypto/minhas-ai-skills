-- Perfil do criador como num perfil de rede social: foto, capa (banner) e descrição.
-- A descrição já existe (bio) e a foto também (foto_url); falta a capa e um lugar para guardar as imagens.

alter table public.criadores add column if not exists banner_url text;
grant update (banner_url) on public.criadores to authenticated;

-- Pasta das imagens do perfil (foto e capa). Qualquer um vê (o mídia kit é público);
-- cada pessoa só envia, troca e apaga dentro da própria pasta: perfis/<id do usuário>/...
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('perfis', 'perfis', true, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = true, file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "perfis: ve a propria pasta" on storage.objects;
drop policy if exists "perfis: envia na propria pasta" on storage.objects;
drop policy if exists "perfis: troca na propria pasta" on storage.objects;
drop policy if exists "perfis: apaga na propria pasta" on storage.objects;
create policy "perfis: ve a propria pasta" on storage.objects for select to authenticated
  using (bucket_id = 'perfis' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "perfis: envia na propria pasta" on storage.objects for insert to authenticated
  with check (bucket_id = 'perfis' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "perfis: troca na propria pasta" on storage.objects for update to authenticated
  using (bucket_id = 'perfis' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'perfis' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "perfis: apaga na propria pasta" on storage.objects for delete to authenticated
  using (bucket_id = 'perfis' and (storage.foldername(name))[1] = auth.uid()::text);

-- Mídia kit: agora também com a capa.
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
    'bio', cr.bio, 'posicionamento', cr.posicionamento, 'foto_url', cr.foto_url, 'banner_url', cr.banner_url,
    'seguidores', cr.seguidores, 'alcance_medio', cr.alcance_medio, 'engajamento', cr.engajamento,
    'formatos', cr.formatos, 'selo_elo', public.plano_efetivo(cr.conta_id) = 'essencial',
    'precos', case when cr.kit_mostra_precos then coalesce((
        select jsonb_agg(jsonb_build_object('item', item, 'descricao', descricao, 'valor_centavos', valor_centavos) order by ordem, item)
          from public.precos where criador_id = cr.id and no_kit), '[]'::jsonb) end);
end $$;
