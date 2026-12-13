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
  assert (select plano = 'comeco' and situacao = 'gratis' and teste_ate is null from contas where nome = 'Bia Souza'), 'bia comeco';
  assert (select plano = 'criador' and situacao = 'teste' and teste_ate between now() + interval '13 days' and now() + interval '15 days' from contas where nome = 'Ana Lima'), 'ana teste';
  assert (select plano = 'comeco' from contas c join criadores cr on cr.conta_id = c.id where cr.email = 'eva@exemplo.com'), 'agencia nao vem pelo cadastro';
  assert (select nome = 'eva' from criadores where email = 'eva@exemplo.com'), 'nome padrao';
end $$;
\echo '1 cadastro ok'

-- ---------- Bia (Começo) ----------
reset role; set role authenticated; select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', false) \g /dev/null
do $$
declare c uuid; m1 uuid; m2 uuid; m3 uuid; m4 uuid; m5 uuid; p1 uuid; p2 uuid; p3 uuid; p4 uuid; p5 uuid;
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

  begin insert into publis (criador_id, marca_id) values (c, m4); raise exception 'X quarta publi passou';
  exception when raise_exception then if sqlerrm not like 'O plano Começo%' then raise; end if; end;

  insert into publis (criador_id, marca_id, etapa, valor_centavos) values (c, m5, 'pago', 80000) returning id into p5;
  assert (select situacao = 'paga' and pago_em is not null from cobrancas where publi_id = p5), 'publi paga direto';

  update cobrancas set situacao = 'paga' where publi_id = p3;
  assert (select etapa from publis where id = p3) = 'pago', 'cobranca paga leva publi para pago';
  assert (select pago_em is not null from cobrancas where publi_id = p3), 'pago_em';

  insert into publis (criador_id, marca_id, titulo, etapa, valor_centavos) values (c, m4, 'Verão', 'fechado', 320000) returning id into p4;
  begin update publis set etapa = 'contato' where id = p3; raise exception 'X voltou de pago';
  exception when raise_exception then if sqlerrm not like 'O plano Começo%' then raise; end if; end;

  begin insert into propostas (criador_id, publi_id, total_centavos) values (c, p2, 150000); raise exception 'X proposta no comeco';
  exception when raise_exception then if sqlerrm not like '%plano Criador%' then raise; end if; end;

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
  assert (select plano_em_uso = 'comeco' and dias_de_teste = 0 from minha_conta), 'minha_conta bia';
  perform set_config('teste.marca_bia', m3::text, false);
  perform set_config('teste.publi_bia', p4::text, false);
  perform set_config('teste.criador_bia', c::text, false);
end $$;
\echo '2 Bia (Começo): limites, cobranças automáticas e resumos ok'

-- ---------- Ana (Criador em teste) ----------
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
  assert (select plano_em_uso = 'criador' and dias_de_teste = 14 from minha_conta), 'minha_conta ana';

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
\echo '3 Ana (Criador): isolamento entre contas, propostas e contratos ok'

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
  assert (k ->> 'selo_elo')::boolean, 'selo no comeco';
  assert jsonb_array_length(k -> 'precos') = 3, 'precos visiveis no kit';
  assert k -> 'precos' -> 0 ->> 'item' = '1 Reels', 'ordem dos precos';
  perform abrir_kit('bia.souza');
  k := abrir_kit('ana.lima');
  assert not (k ->> 'selo_elo')::boolean, 'sem selo no criador';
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
update contas set teste_ate = now() - interval '1 day' where nome = 'Ana Lima';
set role authenticated; select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000b', false) \g /dev/null
do $$ declare c uuid; m uuid; begin
  select id into c from criadores; select id into m from marcas limit 1;
  assert (select plano_em_uso = 'comeco' and dias_de_teste = 0 from minha_conta), 'teste vencido';
  update publis set titulo = 'Ainda edita' where titulo = 'Publi 2';
  begin insert into publis (criador_id, marca_id) values (c, m); raise exception 'X criou depois do teste';
  exception when raise_exception then if sqlerrm not like 'O plano Começo%' then raise; end if; end;
  assert (abrir_kit('ana.lima') ->> 'selo_elo')::boolean, 'selo volta';
end $$;
\echo '7 fim do teste grátis volta para o Começo sem apagar nada ok'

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

-- ---------- Instagram ----------
reset role;
insert into instagram_conexoes (criador_id, ig_user_id, username, token, token_expira)
  select id, '178400000001', 'ana.lima', 'IGAA-segredo', now() + interval '60 days' from criadores where email = 'ana@exemplo.com';
insert into instagram_analises (criador_id, username, resumo)
  select id, 'ana.lima', '{"seguidores": 12000}' from criadores where email = 'ana@exemplo.com';
set role authenticated; select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000b', false) \g /dev/null
do $$ begin
  begin perform 1 from instagram_conexoes; raise exception 'X leu a chave do instagram';
  exception when insufficient_privilege then null; end;
  begin perform 1 from instagram_estados; raise exception 'X leu os estados';
  exception when insufficient_privilege then null; end;
  begin insert into instagram_analises (criador_id, resumo) select id, '{}' from criadores; raise exception 'X criou analise';
  exception when insufficient_privilege then null; end;
  assert (select count(*) from instagram_analises) = 1, 'ana ve a propria analise';
  assert (select instagram_situacao() ->> 'username') = 'ana.lima', 'situacao ana';
  assert not (select instagram_situacao() ? 'token'), 'situacao sem a chave';
end $$;
set role authenticated; select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000d', false) \g /dev/null
do $$ begin
  assert (select count(*) from instagram_analises) = 0, 'demo nao ve analise da ana';
  assert (select (instagram_situacao() ->> 'conectado')::boolean) = false, 'demo sem conexao';
  perform instagram_desconectar();
end $$;
reset role;
do $$ begin assert (select count(*) from instagram_conexoes) = 1, 'desconectar de outro nao apaga a da ana'; end $$;
set role anon; select set_config('request.jwt.claim.sub', '', false) \g /dev/null
do $$ begin
  begin perform instagram_situacao(); raise exception 'X visitante viu situacao';
  exception when insufficient_privilege then null; end;
end $$;
set role authenticated; select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000b', false) \g /dev/null
select instagram_desconectar() \g /dev/null
do $$ begin assert (select (instagram_situacao() ->> 'conectado')::boolean) = false, 'ana desconectou'; end $$;
reset role;
do $$ begin assert (select count(*) from instagram_analises) = 1, 'analise fica depois de desconectar'; end $$;
set role authenticated; select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000b', false) \g /dev/null
select excluir_minha_conta() \g /dev/null
reset role;
do $$ begin assert (select count(*) from instagram_analises) = 0, 'excluir conta apaga as analises'; end $$;
\echo '10 instagram: chave escondida, análises só do dono, desconectar e excluir ok'
