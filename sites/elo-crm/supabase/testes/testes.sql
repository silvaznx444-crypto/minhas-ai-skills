\set ON_ERROR_STOP on
\set QUIET on
set client_min_messages = warning;

-- ---------- cadastro ----------
insert into auth.users (id, email, raw_user_meta_data) values
 ('00000000-0000-0000-0000-00000000000a', 'bia@exemplo.com', '{"nome":"Bia Souza","plano":"comeco"}'),
 ('00000000-0000-0000-0000-00000000000b', 'ana@exemplo.com', '{"nome":"Ana Lima","plano":"criador"}'),
 ('00000000-0000-0000-0000-00000000000c', 'eva@exemplo.com', '{"nome":"","plano":"agencia"}');
do $$ begin
  assert (select count(*) from contas) = 3, 'contas';
  assert (select count(*) from membros) = 3, 'membros';
  assert (select count(*) from criadores) = 3, 'criadores';
  assert (select count(*) from contas where plano = 'pro' and situacao = 'teste'
                 and teste_ate between now() + interval '13 days' and now() + interval '15 days') = 3, 'todo mundo comeca com 14 dias do pro';
  assert (select plano = 'pro' from contas c join criadores cr on cr.conta_id = c.id where cr.email = 'eva@exemplo.com'), 'agencia nao vem pelo cadastro';
  assert (select nome = 'eva' from criadores where email = 'eva@exemplo.com'), 'nome padrao';
end $$;
\echo '1 cadastro ok'

-- Bia assinou o Essencial (o pagamento, quando existir, faz isso pelo servidor).
update contas set plano = 'essencial', situacao = 'ativa', teste_ate = null where nome = 'Bia Souza';

-- ---------- Bia (Essencial) ----------
reset role; set role authenticated; select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', false) \g /dev/null
do $$
declare c uuid; m1 uuid; m2 uuid; m3 uuid; m4 uuid; m5 uuid; p1 uuid; p2 uuid; p3 uuid; p4 uuid; p5 uuid; f1 uuid; f2 uuid;
begin
  assert (select count(*) from criadores) = 1, 'bia ve 1 criador';
  assert (select count(*) from contas) = 1, 'bia ve 1 conta';
  select id into c from criadores;
  update criadores set kit_slug = 'bia.souza', instagram = 'bia.souza', bio = 'Treino e comida boa em Londrina', seguidores = 18400 where id = c;
  insert into precos (criador_id, item, valor_centavos, ordem) values (c, '1 Reels', 60000, 1), (c, '3 Stories', 35000, 2), (c, 'Combo', 85000, 3);
  insert into precos (criador_id, item, valor_centavos, ordem, no_kit) values (c, 'Escondido', 1, 9, false);
  insert into marcas (criador_id, nome) values (c, 'Ritmo Fitness') returning id into m1;
  insert into marcas (criador_id, nome) values (c, 'Ótica Vista') returning id into m2;
  insert into marcas (criador_id, nome) values (c, 'Café Aurora') returning id into m3;
  insert into marcas (criador_id, nome) values (c, 'Studio Bloom') returning id into m4;
  insert into marcas (criador_id, nome) values (c, 'Forno da Vila') returning id into m5;
  begin insert into marcas (criador_id, nome) values (c, 'café aurora'); raise exception 'X marca repetida';
  exception when unique_violation then null; end;

  insert into publis (criador_id, marca_id, etapa) values (c, m1, 'contato') returning id into p1;
  insert into publis (criador_id, marca_id, etapa, valor_centavos) values (c, m2, 'proposta', 150000) returning id into p2;
  insert into publis (criador_id, marca_id, titulo, etapa, valor_centavos, prazo) values (c, m3, 'Café gelado', 'fechado', 240000, current_date - 1) returning id into p3;
  assert (select count(*) from cobrancas where publi_id = p3 and situacao = 'aberta' and valor_centavos = 240000 and descricao = 'Café gelado') = 1, 'cobranca automatica';

  insert into publis (criador_id, marca_id, titulo) values (c, m1, 'Extra 1') returning id into f1;
  insert into publis (criador_id, marca_id, titulo) values (c, m2, 'Extra 2') returning id into f2;
  begin insert into publis (criador_id, marca_id) values (c, m4); raise exception 'X sexta publi passou';
  exception when raise_exception then if sqlerrm not like 'O plano Essencial permite até 5%' then raise; end if; end;

  insert into publis (criador_id, marca_id, etapa, valor_centavos) values (c, m5, 'pago', 80000) returning id into p5;
  assert (select situacao = 'paga' and pago_em is not null from cobrancas where publi_id = p5), 'publi paga direto';

  update cobrancas set situacao = 'paga' where publi_id = p3;
  assert (select etapa from publis where id = p3) = 'pago', 'cobranca paga leva publi para pago';
  assert (select pago_em is not null from cobrancas where publi_id = p3), 'pago_em';

  insert into publis (criador_id, marca_id, titulo, etapa, valor_centavos) values (c, m4, 'Verão', 'fechado', 320000) returning id into p4;
  begin update publis set etapa = 'contato' where id = p3; raise exception 'X voltou de pago';
  exception when raise_exception then if sqlerrm not like 'O plano Essencial%' then raise; end if; end;
  delete from publis where id in (f1, f2);

  begin insert into propostas (criador_id, publi_id, total_centavos) values (c, p2, 150000); raise exception 'X proposta no comeco';
  exception when raise_exception then if sqlerrm not like '%plano Pro%' then raise; end if; end;

  begin update contas set plano = 'agencia'; raise exception 'X mudou plano';
  exception when insufficient_privilege then null; end;
  update contas set nome = 'Bia Conteúdo';
  begin update criadores set conta_id = gen_random_uuid(); raise exception 'X mudou conta do criador';
  exception when insufficient_privilege then null; end;
  begin insert into criadores (conta_id, nome) select id, 'Outro' from contas; raise exception 'X segundo criador';
  exception when raise_exception then if sqlerrm not like 'Seu plano permite 1%' then raise; end if; end;

  insert into agenda (criador_id, publi_id, tipo, quando) values (c, p4, 'reels', now());
  insert into agenda (criador_id, tipo, titulo, quando) values (c, 'gravacao', 'Gravar unboxing', now() + interval '1 day');
  begin insert into agenda (criador_id, tipo) values (c, 'outro'); raise exception 'X agenda sem titulo';
  exception when check_violation then null; end;

  assert (select a_receber_centavos = 320000 and atrasado_centavos = 0 and recebido_30d_centavos = 320000
                 and publis_ativas = 3 and entregas_7_dias = 1 from painel_resumo), 'painel_resumo bia';
  assert (select publis = 2 and valor_centavos = 320000 from funil where etapa = 'pago'), 'funil';
  assert (select sum(valor_centavos) = 320000 from recebido_por_mes), 'recebido por mes';
  assert (select plano_em_uso = 'essencial' and dias_de_teste = 0 from minha_conta), 'minha_conta bia';
  perform set_config('teste.marca_bia', m3::text, false);
  perform set_config('teste.publi_bia', p4::text, false);
  perform set_config('teste.criador_bia', c::text, false);
end $$;
\echo '2 Bia (Essencial): limites, cobranças automáticas e resumos ok'

-- ---------- Ana (Pro em teste) ----------
reset role; set role authenticated; select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000b', false) \g /dev/null
do $$
declare c uuid; m uuid; p uuid; i int; pr uuid; ct uuid; n int;
begin
  assert (select count(*) from marcas) = 0, 'ana nao ve marcas da bia';
  assert (select count(*) from publis) = 0, 'ana nao ve publis da bia';
  assert (select count(*) from cobrancas) = 0, 'ana nao ve cobrancas da bia';
  assert (select count(*) from criadores) = 1, 'ana ve so ela';
  assert (select count(*) from painel_resumo) = 1, 'painel so dela';
  select id into c from criadores;
  update criadores set kit_slug = 'ana.lima', kit_mostra_precos = false where id = c;
  assert (select plano_em_uso = 'pro' and dias_de_teste = 14 from minha_conta), 'minha_conta ana';

  begin insert into marcas (criador_id, nome) values (current_setting('teste.criador_bia')::uuid, 'Invasora'); raise exception 'X escreveu na bia';
  exception when insufficient_privilege then null; end;
  update publis set valor_centavos = 1 where id = current_setting('teste.publi_bia')::uuid;
  get diagnostics n = row_count; assert n = 0, 'nao altera publi da bia';
  delete from publis where id = current_setting('teste.publi_bia')::uuid;
  get diagnostics n = row_count; assert n = 0, 'nao apaga publi da bia';

  begin insert into publis (criador_id, marca_id) values (c, current_setting('teste.marca_bia')::uuid); raise exception 'X marca de outro';
  exception when foreign_key_violation then null; end;

  insert into marcas (criador_id, nome) values (c, 'Doceria Mel') returning id into m;
  for i in 1..5 loop insert into publis (criador_id, marca_id, titulo) values (c, m, 'Publi ' || i); end loop;
  select id into p from publis where titulo = 'Publi 1';

  insert into propostas (criador_id, publi_id, itens, total_centavos, validade, situacao)
  values (c, p, '[{"item":"1 Reels","valor_centavos":90000}]', 90000, current_date + 7, 'enviada') returning id into pr;
  assert (select etapa from publis where id = p) = 'proposta', 'proposta enviada move publi';
  assert (select enviada_em is not null and char_length(token) = 64 from propostas where id = pr), 'token e data';
  begin insert into propostas (criador_id, publi_id, token) values (c, p, 'fraco'); raise exception 'X token escolhido';
  exception when insufficient_privilege then null; end;

  insert into contratos (criador_id, publi_id, texto, situacao) values (c, p, 'Contrato de 1 Reels.', 'enviado') returning id into ct;
  assert (select enviado_em is not null from contratos where id = ct), 'contrato enviado_em';
  begin update contratos set situacao = 'assinado' where id = ct; raise exception 'X assinou sozinha';
  exception when raise_exception then if sqlerrm not like 'O contrato só fica assinado%' then raise; end if; end;
  begin insert into contratos (criador_id, publi_id, texto, situacao) values (c, p, 'x', 'assinado'); raise exception 'X inseriu assinado';
  exception when raise_exception then if sqlerrm not like 'O contrato só fica assinado%' then raise; end if; end;
  begin update contratos set assinante_nome = 'Fake' where id = ct; raise exception 'X mexeu no assinante';
  exception when insufficient_privilege then null; end;

  perform set_config('teste.token_proposta', (select token from propostas where id = pr), false);
  perform set_config('teste.token_contrato', (select token from contratos where id = ct), false);
  perform set_config('teste.publi_ana', p::text, false);
end $$;
\echo '3 Ana (Pro): isolamento entre contas, propostas e contratos ok'

-- ---------- visitante sem login ----------
reset role; set role anon; select set_config('request.jwt.claim.sub', '', false) \g /dev/null
do $$
declare k jsonb;
begin
  begin perform 1 from criadores; raise exception 'X anon leu tabela'; exception when insufficient_privilege then null; end;
  begin perform 1 from painel_resumo; raise exception 'X anon leu view'; exception when insufficient_privilege then null; end;
  begin perform excluir_minha_conta(); raise exception 'X anon excluiu'; exception when insufficient_privilege then null; end;
  begin perform plano_efetivo(gen_random_uuid()); raise exception 'X anon plano'; exception when insufficient_privilege then null; end;

  k := abrir_kit('Bia.Souza');
  assert k ->> 'nome' = 'Bia Souza', 'kit nome';
  assert (k ->> 'selo_elo')::boolean, 'selo no essencial';
  assert jsonb_array_length(k -> 'precos') = 3, 'precos visiveis no kit';
  assert k -> 'precos' -> 0 ->> 'item' = '1 Reels', 'ordem dos precos';
  perform abrir_kit('bia.souza');
  k := abrir_kit('ana.lima');
  assert not (k ->> 'selo_elo')::boolean, 'sem selo no pro';
  assert k -> 'precos' = 'null'::jsonb or k ->> 'precos' is null, 'precos escondidos';
  assert abrir_kit('nao-existe') is null, 'kit inexistente';

  perform pedir_orcamento('bia.souza', 'Doceria Mel', 'Carla', '43 99999-0000', null, 'Queremos 2 reels', 120000);
  begin perform pedir_orcamento('bia.souza', 'Sem contato', null, null, null, null); raise exception 'X pedido sem contato';
  exception when check_violation then null; end;
  begin perform pedir_orcamento('nao-existe', 'X', null, '1', null, null); raise exception 'X kit inexistente';
  exception when raise_exception then if sqlerrm not like 'Mídia kit não encontrado%' then raise; end if; end;

  assert (ver_proposta(current_setting('teste.token_proposta')) ->> 'marca') = 'Doceria Mel', 'ver proposta';
  assert ver_proposta('token-errado') is null, 'proposta token errado';
  perform responder_proposta(current_setting('teste.token_proposta'), true);
  begin perform responder_proposta(current_setting('teste.token_proposta'), false); raise exception 'X respondeu duas vezes';
  exception when raise_exception then if sqlerrm not like 'Proposta não encontrada%' then raise; end if; end;

  assert (ver_contrato(current_setting('teste.token_contrato')) ->> 'situacao') = 'enviado', 'ver contrato';
  begin perform assinar_contrato(current_setting('teste.token_contrato'), 'Mar', '123'); raise exception 'X doc invalido';
  exception when raise_exception then if sqlerrm not like 'Informe um CPF%' then raise; end if; end;
  perform assinar_contrato(current_setting('teste.token_contrato'), 'Marina Costa', '123.456.789-09');
  begin perform assinar_contrato(current_setting('teste.token_contrato'), 'Marina Costa', '12345678909'); raise exception 'X assinou duas vezes';
  exception when raise_exception then if sqlerrm not like 'Contrato não encontrado%' then raise; end if; end;
end $$;
\echo '4 visitante: mídia kit, pedido de orçamento, proposta e contrato por link ok'

-- ---------- Ana de novo ----------
reset role; set role authenticated; select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000b', false) \g /dev/null
do $$
declare p uuid := current_setting('teste.publi_ana')::uuid;
begin
  assert (select etapa = 'fechado' and valor_centavos = 90000 from publis where id = p), 'aceite fecha a publi';
  assert (select count(*) = 1 from cobrancas where publi_id = p and valor_centavos = 90000), 'aceite gera cobranca';
  assert (select situacao = 'assinado' and assinante_documento = '12345678909' and assinado_em is not null from contratos), 'assinado';
  begin update contratos set texto = 'outro'; raise exception 'X alterou assinado';
  exception when raise_exception then if sqlerrm not like 'Contrato assinado%' then raise; end if; end;
  update contratos set situacao = 'cancelado';
  assert (select situacao = 'cancelado' from contratos), 'cancelar assinado';
  assert (select count(*) from pedidos) = 0, 'ana nao ve pedido da bia';
end $$;
\echo '5 aceite e assinatura chegaram no painel ok'

-- ---------- Bia: tarefas de hoje ----------
reset role;
update cobrancas set vencimento = current_date - 2 where publi_id = current_setting('teste.publi_bia')::uuid;
update publis set etapa_desde = now() - interval '3 days' where etapa = 'proposta' and criador_id = current_setting('teste.criador_bia')::uuid;
set role authenticated; select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', false) \g /dev/null
do $$ begin
  assert (select count(*) from pedidos) = 1, 'bia ve o pedido';
  assert (select string_agg(tipo, ',' order by tipo) from tarefas_hoje) = 'cobrar,pedido,postar,responder', 'tarefas: ' || (select string_agg(tipo, ',' order by tipo) from tarefas_hoje);
  assert (select atrasado_centavos = 320000 and visitas_kit_7_dias = 2 and pedidos_novos = 1 from painel_resumo), 'painel com atraso e visitas';
  update pedidos set lido_em = now();
  begin update pedidos set marca = 'outra'; raise exception 'X editou pedido'; exception when insufficient_privilege then null; end;
  assert (select pedidos_novos = 0 from painel_resumo), 'pedido lido';
end $$;
\echo '6 tarefas de hoje e painel ok'

-- ---------- fim do teste grátis ----------
reset role;
-- proposta enviada ainda no teste (a marca responde depois)
select set_config('request.jwt.claim.sub', '', false) \g /dev/null
insert into propostas (criador_id, publi_id, itens, total_centavos, validade, situacao)
select cr.id, p.id, '[{"item":"1 Reels","valor_centavos":50000}]', 50000, current_date + 7, 'enviada'
  from criadores cr join publis p on p.criador_id = cr.id where cr.email = 'ana@exemplo.com' and p.titulo = 'Publi 2';
select set_config('teste.token_depois', (select token from propostas where total_centavos = 50000), false) \g /dev/null
update contas set teste_ate = now() - interval '1 day' where nome = 'Ana Lima';
set role authenticated; select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000b', false) \g /dev/null
do $$ declare c uuid; m uuid; begin
  select id into c from criadores; select id into m from marcas limit 1;
  assert (select plano_em_uso = 'essencial' and dias_de_teste = 0 and not acesso from minha_conta), 'teste vencido';
  assert (select count(*) from publis) = 5, 'continua vendo tudo';
  begin update publis set titulo = 'Não edita' where titulo = 'Publi 2'; raise exception 'X editou depois do teste';
  exception when raise_exception then if sqlerrm not like 'Seu teste grátis acabou%' then raise; end if; end;
  begin insert into publis (criador_id, marca_id) values (c, m); raise exception 'X criou depois do teste';
  exception when raise_exception then if sqlerrm not like 'Seu teste grátis acabou%' then raise; end if; end;
  begin insert into marcas (criador_id, nome) values (c, 'Nova'); raise exception 'X marca depois do teste';
  exception when raise_exception then if sqlerrm not like 'Seu teste grátis acabou%' then raise; end if; end;
  begin update criadores set bio = 'outra'; raise exception 'X perfil depois do teste';
  exception when raise_exception then if sqlerrm not like 'Seu teste grátis acabou%' then raise; end if; end;
  update pedidos set lido_em = now();
  assert (abrir_kit('ana.lima') ->> 'selo_elo')::boolean, 'selo volta';
end $$;
-- a marca ainda aceita a proposta pelo link, mesmo logada em outra conta
set role authenticated; select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000c', false) \g /dev/null
select responder_proposta(current_setting('teste.token_depois'), true) \g /dev/null
reset role;
do $$ begin
  assert (select etapa = 'fechado' from publis where titulo = 'Publi 2'), 'aceite depois do teste';
  assert (select count(*) = 1 from cobrancas c join publis p on p.id = c.publi_id where p.titulo = 'Publi 2'), 'cobranca do aceite';
end $$;
\echo '7 fim do teste grátis: só consulta, sem apagar nada ok'

-- ---------- excluir conta ----------
reset role; set role authenticated; select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', false) \g /dev/null
select excluir_minha_conta() \g /dev/null
reset role;
do $$ begin
  assert (select count(*) from auth.users where email = 'bia@exemplo.com') = 0, 'usuario apagado';
  assert (select count(*) from contas where nome like 'Bia%') = 0, 'conta apagada';
  assert (select count(*) from marcas m join criadores cr on cr.id = m.criador_id where cr.email = 'bia@exemplo.com') = 0, 'marcas apagadas';
  assert (select count(*) from pedidos) = 0 and (select count(*) from kit_visitas where criador_id = current_setting('teste.criador_bia')::uuid) = 0, 'pedidos e visitas apagados';
  assert (select count(*) from publis) = 5, 'dados da ana intactos';
end $$;
\echo '8 excluir conta (LGPD) ok'

-- ---------- dados de exemplo ----------
\i :exemplo
insert into auth.users (id, email, raw_user_meta_data) values ('00000000-0000-0000-0000-00000000000d', 'demo@exemplo.com', '{"nome":"Demo","plano":"comeco"}');
select preencher_exemplo('demo@exemplo.com') \g /dev/null
set role authenticated; select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000d', false) \g /dev/null
do $$ begin
  begin perform preencher_exemplo('demo@exemplo.com'); raise exception 'X app chamou exemplo'; exception when insufficient_privilege then null; end;
  assert (select publis_ativas = 3 and a_receber_centavos = 560000 and atrasado_centavos = 320000 and recebido_30d_centavos = 80000 from painel_resumo), 'painel demo';
  assert (select count(*) from tarefas_hoje) >= 4, 'tarefas demo';
end $$;
reset role;
\echo '9 dados de exemplo ok'
select tipo, marca, detalhe, valor_centavos from tarefas_hoje where criador_id = (select id from criadores where email = 'demo@exemplo.com') order by tipo;
select * from painel_resumo where criador_id = (select id from criadores where email = 'demo@exemplo.com');

-- ---------- pagamentos (o servidor registra o que o Mercado Pago avisa) ----------
reset role; set role authenticated; select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000b', false) \g /dev/null
do $$ declare c uuid := (select id from contas); begin
  begin insert into pagamentos (conta_id, tipo, mp_id, plano, periodo, metodo, valor_centavos, situacao)
        values (c, 'avulso', 'x', 'pro', 'anual', 'pix', 1, 'approved'); raise exception 'X app gravou pagamento';
  exception when insufficient_privilege then null; end;
  begin perform mp_avulso(c, 'x', 'pro', 'pix', 'approved', 1); raise exception 'X app chamou mp_avulso';
  exception when insufficient_privilege then null; end;
  begin perform mp_assinatura(c, 'x', 'pro', 'authorized', now(), 1, null, true); raise exception 'X app chamou mp_assinatura';
  exception when insufficient_privilege then null; end;
  begin update contas set situacao = 'ativa'; raise exception 'X app ativou a conta';
  exception when insufficient_privilege then null; end;
  perform set_config('teste.conta_ana', c::text, false);
end $$;
reset role; select set_config('request.jwt.claim.sub', '', false) \g /dev/null
do $$
declare c uuid := current_setting('teste.conta_ana')::uuid; r timestamptz; v text;
begin
  -- assina o mensal no cartão
  perform mp_assinatura(c, 'pre1', 'pro', 'authorized', now() + interval '1 minute', 11990, '4242', true);
  assert (select situacao = 'ativa' and periodo = 'mensal' and gateway_assinatura_id = 'pre1' and acesso_ativo(id) from contas where id = c), 'assinou mensal';
  -- cobrança do mês aprovada (duas vezes: o aviso pode chegar repetido)
  perform mp_cobranca(c, 'ap1', 'pre1', 'pro', 'approved', 11990, now() + interval '1 month');
  perform mp_cobranca(c, 'ap1', 'pre1', 'pro', 'approved', 11990, now() + interval '1 month');
  assert (select count(*) = 1 from pagamentos where tipo = 'cobranca' and conta_id = c), 'cobranca sem repetir';
  assert (select renova_em > now() + interval '27 days' from contas where id = c), 'renova em um mes';
  -- cartão recusado no mês seguinte: atrasada, mas com acesso até 5 dias depois da data
  perform mp_cobranca(c, 'ap2', 'pre1', 'pro', 'rejected', 11990, null, 'cc_rejected_insufficient_amount');
  assert (select situacao = 'atrasada' and acesso_ativo(id) from contas where id = c), 'atrasada com acesso';
  update contas set renova_em = now() - interval '6 days' where id = c;
  assert not acesso_ativo(c) and plano_efetivo(c) = 'essencial', 'atrasada demais';
  perform set_config('teste.passo', 'atrasada', false);
end $$;
set role authenticated; select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000b', false) \g /dev/null
do $$ begin
  begin update publis set titulo = 'Não edita' where titulo = 'Publi 3'; raise exception 'X editou atrasada';
  exception when raise_exception then if sqlerrm not like 'Sua assinatura não está ativa%' then raise; end if; end;
  assert (select count(*) = 3 and bool_and(situacao in ('authorized', 'approved', 'rejected')) from pagamentos), 'ana ve os pagamentos dela';
  assert (select assinatura_mensal and periodo = 'mensal' from minha_conta), 'minha_conta mostra a assinatura';
end $$;
reset role; set role authenticated; select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000c', false) \g /dev/null
do $$ begin assert (select count(*) from pagamentos) = 0, 'eva nao ve pagamentos da ana'; end $$;
reset role; select set_config('request.jwt.claim.sub', '', false) \g /dev/null
do $$
declare c uuid := current_setting('teste.conta_ana')::uuid; r timestamptz; v text;
begin
  -- o Mercado Pago tentou de novo e passou
  perform mp_cobranca(c, 'ap2', 'pre1', 'pro', 'approved', 11990, now() + interval '1 month');
  assert (select situacao = 'ativa' and acesso_ativo(id) and renova_em > now() + interval '27 days' from contas where id = c), 'voltou a ativa';
  -- cobrança de outra assinatura não mexe na conta
  perform mp_cobranca(c, 'apx', 'preX', 'pro', 'rejected', 11990, null);
  assert (select situacao = 'ativa' from contas where id = c), 'outra assinatura ignorada';
  -- cancelou: continua usando até o fim do mês pago
  perform mp_assinatura(c, 'pre1', 'pro', 'cancelled', null, 11990);
  assert (select situacao = 'cancelada' and gateway_assinatura_id is null and acesso_ativo(id) and plano_efetivo(id) = 'pro' from contas where id = c), 'cancelada com acesso';
  select renova_em into r from contas where id = c;
  assert abs(extract(epoch from mp_inicio(c) - r)) < 1, 'novo plano comeca no fim do que foi pago';
  -- anual no Pix: pendente não muda nada; aprovado vale um ano a partir do fim do que já foi pago
  perform mp_avulso(c, 'pay1', 'essencial', 'pix', 'pending', 89880, null, null, '000201pix', 'iVBORw0', now() + interval '30 minutes');
  assert (select situacao = 'cancelada' from contas where id = c), 'pix pendente';
  v := mp_avulso(c, 'pay1', 'essencial', 'pix', 'approved', 89880, 'accredited');
  assert v is null, 'sem assinatura para cancelar';
  assert (select situacao = 'ativa' and periodo = 'anual' and plano = 'essencial' and renova_em = r + interval '1 year' from contas where id = c), 'anual aprovado';
  assert (select pix_copia_cola = '000201pix' and aplicado_em is not null from pagamentos where mp_id = 'pay1'), 'pix guardado';
  perform mp_avulso(c, 'pay1', 'essencial', 'pix', 'approved', 89880, 'accredited');
  assert (select renova_em = r + interval '1 year' from contas where id = c), 'aviso repetido nao soma outro ano';
  perform mp_avulso(c, 'pay1', 'essencial', 'pix', 'refunded', 89880);
  assert (select renova_em = r from contas where id = c), 'devolvido tira o ano';
  -- assinatura mensal nova não toma o lugar do anual em dia por um aviso solto
  perform mp_avulso(c, 'pay1', 'essencial', 'pix', 'approved', 89880);
  perform mp_assinatura(c, 'pre3', 'pro', 'authorized', now(), 11990);
  assert (select gateway_assinatura_id is null and periodo = 'anual' from contas where id = c), 'aviso solto ignorado';
  -- quem tinha o mensal e paga o anual: o servidor cancela o mensal
  perform mp_assinatura(c, 'pre2', 'pro', 'authorized', r + interval '1 year', 11990, '1111', true);
  assert (select gateway_assinatura_id = 'pre2' and periodo = 'mensal' and plano = 'pro' from contas where id = c), 'mensal depois do anual';
  v := mp_avulso(c, 'pay2', 'pro', 'cartao', 'approved', 119880, 'accredited', '1111');
  assert v = 'pre2', 'devolve o mensal para cancelar';
  assert (select gateway_assinatura_id is null and periodo = 'anual' and plano = 'pro' and renova_em = r + interval '2 years' from contas where id = c), 'anual depois do mensal';
end $$;
set role authenticated; select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000b', false) \g /dev/null
do $$ declare c uuid; m uuid; begin
  select id into c from criadores; select id into m from marcas limit 1;
  assert (select acesso and plano_em_uso = 'pro' and periodo = 'anual' from minha_conta), 'acesso de volta';
  update publis set titulo = 'Edita de novo' where titulo = 'Publi 3';
  insert into publis (criador_id, marca_id, titulo) values (c, m, 'Depois de pagar');
  assert not (abrir_kit('ana.lima') ->> 'selo_elo')::boolean, 'selo sai';
end $$;
select excluir_minha_conta() \g /dev/null
reset role;
do $$ begin
  assert (select count(*) from pagamentos where conta_id = current_setting('teste.conta_ana')::uuid) = 0, 'pagamentos apagados com a conta';
end $$;
\echo '10 pagamentos: mensal, atraso, cancelamento, anual, devolução e acesso ok'

-- ---------- perfil: foto, capa e descrição ----------
insert into auth.users (id, email, raw_user_meta_data) values ('00000000-0000-0000-0000-00000000000f', 'lia@exemplo.com', '{"nome":"Lia Reis"}');
update criadores set kit_slug = 'lia.reis' where email = 'lia@exemplo.com';
set role authenticated; select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000f', false) \g /dev/null
do $$ begin
  update criadores set foto_url = 'https://x/perfis/00000000-0000-0000-0000-00000000000f/foto.jpg?v=1',
    banner_url = 'https://x/perfis/00000000-0000-0000-0000-00000000000f/capa.jpg?v=1', bio = 'Descrição nova';
  assert (select banner_url like '%capa.jpg%' and foto_url like '%foto.jpg%' from criadores), 'salva foto e capa';
  -- imagens: só na própria pasta
  insert into storage.objects (bucket_id, name) values ('perfis', '00000000-0000-0000-0000-00000000000f/foto.jpg');
  update storage.objects set name = '00000000-0000-0000-0000-00000000000f/foto.jpg' where bucket_id = 'perfis';
  begin
    insert into storage.objects (bucket_id, name) values ('perfis', '00000000-0000-0000-0000-00000000000b/foto.jpg');
    raise exception 'X enviou na pasta de outra pessoa';
  exception when insufficient_privilege then null; end;
  begin
    insert into storage.objects (bucket_id, name) values ('perfis', 'foto.jpg');
    raise exception 'X enviou fora de uma pasta';
  exception when insufficient_privilege then null; end;
  assert (select count(*) from storage.objects) = 1, 've so a propria pasta';
end $$;
reset role;
insert into storage.objects (bucket_id, name) values ('perfis', '00000000-0000-0000-0000-00000000000b/foto.jpg');
set role authenticated; select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000f', false) \g /dev/null
do $$ begin
  assert (select count(*) from storage.objects) = 1, 'nao ve a pasta de outra pessoa';
  delete from storage.objects where name like '00000000-0000-0000-0000-00000000000b/%';
end $$;
reset role;
do $$ begin
  assert (select count(*) from storage.objects where name like '00000000-0000-0000-0000-00000000000b/%') = 1, 'nao apaga a pasta de outra pessoa';
  assert (select public from storage.buckets where id = 'perfis'), 'pasta publica';
end $$;
set role anon; select set_config('request.jwt.claim.sub', '', false) \g /dev/null
do $$ declare k jsonb; begin
  k := abrir_kit('lia.reis');
  assert k ->> 'banner_url' like '%capa.jpg%' and k ->> 'foto_url' like '%foto.jpg%' and k ->> 'bio' = 'Descrição nova', 'kit com foto, capa e descricao';
  begin
    insert into storage.objects (bucket_id, name) values ('perfis', 'x/foto.jpg');
    raise exception 'X visitante enviou imagem';
  exception when insufficient_privilege then null; end;
end $$;
reset role;
\echo '11 perfil: foto, capa e descrição ok'
