-- =====================================================================
-- VOX — permissões das tabelas para quem entrou na conta
-- Projetos novos do Supabase não liberam mais as tabelas novas para a API sozinhos.
-- Aqui cada permissão é dada uma a uma, igual ao que a primeira migração pressupunha.
-- O RLS continua decidindo quais linhas cada pessoa vê: só as da própria conta.
-- Pode rodar mais de uma vez sem problema.
-- =====================================================================

grant usage on schema public to anon, authenticated;

-- Ler: tabelas e resumos das telas.
grant select on public.contas, public.membros, public.criadores, public.marcas, public.precos,
                public.publis, public.agenda, public.propostas, public.contratos, public.cobrancas,
                public.pedidos, public.kit_visitas,
                public.minha_conta, public.painel_resumo, public.tarefas_hoje, public.funil,
                public.recebido_por_mes
  to authenticated;

-- Dia a dia: marcas, preços, publis, agenda e cobranças.
grant insert, update, delete on public.marcas, public.precos, public.publis, public.agenda, public.cobrancas
  to authenticated;

-- Conta: pelo app, só o nome muda (plano e assinatura, nunca).
grant update (nome) on public.contas to authenticated;

-- Criadores: cria e edita o perfil; não troca de conta nem apaga por aqui.
grant insert on public.criadores to authenticated;
grant update (nome, email, instagram, cidade, alcance, nichos, tons, posicionamento, bio, seguidores,
              alcance_medio, engajamento, numeros_em, formatos, recebe, respostas, whatsapp,
              lembretes_whatsapp, fuso, kit_slug, kit_publico, kit_mostra_precos, foto_url)
  on public.criadores to authenticated;

-- Propostas e contratos: sem mexer no código do link nem na assinatura.
grant insert (id, criador_id, publi_id, itens, total_centavos, validade, mensagem, situacao) on public.propostas to authenticated;
grant update (itens, total_centavos, validade, mensagem, situacao) on public.propostas to authenticated;
grant delete on public.propostas to authenticated;
grant insert (id, criador_id, publi_id, texto, situacao) on public.contratos to authenticated;
grant update (texto, situacao) on public.contratos to authenticated;
grant delete on public.contratos to authenticated;

-- Pedidos de orçamento: chegam pelo mídia kit; no app, marcar como lido, ligar a uma publi ou apagar.
grant update (lido_em, publi_id) on public.pedidos to authenticated;
grant delete on public.pedidos to authenticated;

-- Visitante sem login continua sem ler tabela nenhuma (só as funções públicas da primeira migração).
