-- O agendador guarda uma linha por minuto; uma semana basta para investigar problemas.
select cron.schedule('progresso-limpeza', '20 6 * * *',
  $$delete from cron.job_run_details where end_time < now() - interval '7 days'$$);
