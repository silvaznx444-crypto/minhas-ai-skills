-- Chama a função "lembretes" a cada minuto. Precisa dos dois segredos no Vault (veja o README):
--   progresso_url           https://SEU-PROJETO.supabase.co
--   progresso_cron_segredo  o mesmo valor do segredo CRON_SEGREDO da função
create extension if not exists pg_cron;
create extension if not exists pg_net;

create or replace function public.chamar_lembretes() returns void
language plpgsql security definer set search_path = '' as $$
declare v_url text; v_segredo text;
begin
  select decrypted_secret into v_url from vault.decrypted_secrets where name = 'progresso_url';
  select decrypted_secret into v_segredo from vault.decrypted_secrets where name = 'progresso_cron_segredo';
  if v_url is null or v_segredo is null then
    raise exception 'faltam os segredos progresso_url e progresso_cron_segredo no Vault';
  end if;
  perform net.http_post(
    url := v_url || '/functions/v1/lembretes',
    headers := jsonb_build_object('content-type', 'application/json', 'x-cron-segredo', v_segredo),
    body := '{"acao":"enviar"}'::jsonb,
    timeout_milliseconds := 20000);
end $$;
revoke all on function public.chamar_lembretes() from public, anon, authenticated;

select cron.schedule('progresso-lembretes', '* * * * *', 'select public.chamar_lembretes()');
