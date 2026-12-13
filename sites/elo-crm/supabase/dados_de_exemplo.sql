-- =====================================================================
-- ELO CRM · dados de exemplo (opcional)
--
-- Para ver o painel com dados de teste:
--   1. Crie um usuário em Authentication > Users (ou pelo cadastro do site).
--   2. Rode este arquivo no SQL Editor.
--   3. Rode: select public.preencher_exemplo('email-do-usuario@exemplo.com');
-- Cabe no plano Essencial (até 5 publis em andamento). Rode uma vez por usuário.
-- =====================================================================
create or replace function public.preencher_exemplo(p_email text) returns void
language plpgsql security definer set search_path = public as $$
declare
  c uuid; hoje date; agora timestamptz := now(); fuso text;
  m1 uuid; m2 uuid; m3 uuid; m4 uuid; m5 uuid;
  p1 uuid; p2 uuid; p3 uuid; p4 uuid; p5 uuid;
begin
  select cr.id, cr.fuso, (now() at time zone cr.fuso)::date into c, fuso, hoje
    from public.criadores cr where lower(cr.email) = lower(p_email) order by cr.criado_em limit 1;
  if c is null then raise exception 'Nenhum criador com o e-mail %.', p_email; end if;

  insert into public.precos (criador_id, item, descricao, valor_centavos, ordem) values
    (c, '1 Reels', 'Roteiro, gravação e edição', 60000, 1),
    (c, '3 Stories', 'Sequência com link', 35000, 2),
    (c, 'Reels + 3 Stories', 'O mais pedido', 85000, 3);

  insert into public.marcas (criador_id, nome, segmento, contato_nome, contato_whatsapp)
    values (c, 'Café Aurora', 'Cafeteria', 'Júlia', '+55 43 99999-0001') returning id into m1;
  insert into public.marcas (criador_id, nome, segmento, contato_nome, contato_whatsapp)
    values (c, 'Studio Bloom', 'Estética', 'Marina', '+55 43 99999-0002') returning id into m2;
  insert into public.marcas (criador_id, nome, segmento, contato_nome, contato_email)
    values (c, 'Ótica Vista', 'Ótica', 'Rafael', 'rafael@oticavista.com.br') returning id into m3;
  insert into public.marcas (criador_id, nome, segmento, contato_nome, contato_whatsapp)
    values (c, 'Forno da Vila', 'Padaria', 'Seu Antônio', '+55 43 99999-0004') returning id into m4;
  insert into public.marcas (criador_id, nome, segmento, contato_nome, contato_email)
    values (c, 'Livraria Prosa', 'Livraria', 'Clara', 'clara@livrariaprosa.com.br') returning id into m5;

  insert into public.publis (criador_id, marca_id, titulo, etapa, valor_centavos, prazo)
    values (c, m1, '3 Reels + 5 stories', 'fechado', 240000, hoje + 4) returning id into p1;
  insert into public.publis (criador_id, marca_id, titulo, etapa, valor_centavos, prazo)
    values (c, m2, 'Campanha de verão', 'entregue', 320000, hoje - 1) returning id into p2;
  insert into public.publis (criador_id, marca_id, titulo, etapa, valor_centavos)
    values (c, m3, '1 Reels + 3 stories', 'proposta', 150000) returning id into p3;
  insert into public.publis (criador_id, marca_id, titulo, etapa, valor_centavos)
    values (c, m4, 'Stories do pão de fermentação natural', 'pago', 80000) returning id into p4;
  insert into public.publis (criador_id, marca_id, titulo, etapa, valor_centavos)
    values (c, m5, 'Reels do clube do livro', 'pago', 70000) returning id into p5;

  -- datas que contam a história: uma cobrança vencida e dois Pix recebidos no mês passado
  update public.publis set etapa_desde = agora - interval '3 days' where id = p3;
  update public.cobrancas set pago_em = agora - interval '12 days' where publi_id = p4;
  update public.cobrancas set pago_em = agora - interval '40 days' where publi_id = p5;

  insert into public.agenda (criador_id, publi_id, tipo, quantidade, quando) values
    (c, p1, 'reels',   1, (hoje + time '18:00') at time zone fuso),
    (c, p1, 'stories', 2, (hoje + 1 + time '12:00') at time zone fuso),
    (c, p1, 'reels',   1, (hoje + 3 + time '18:00') at time zone fuso);
  insert into public.agenda (criador_id, tipo, titulo, quando)
    values (c, 'gravacao', 'Gravar o Reels da Café Aurora', (hoje + time '10:00') at time zone fuso);

  insert into public.pedidos (criador_id, marca, contato_nome, contato_whatsapp, mensagem)
    values (c, 'Ritmo Fitness', 'Bruno', '+55 43 99999-0006', 'Queremos 2 stories para a aula experimental.');
end $$;

revoke execute on function public.preencher_exemplo(text) from public, anon, authenticated;
