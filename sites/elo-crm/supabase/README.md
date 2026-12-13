# Banco de dados do VOX

O banco guarda as contas, os criadores e tudo o que eles fazem no painel. Ele roda no **Supabase**, que é um
Postgres (o banco mais usado para sistemas assim) com login de usuários, API e painel de administração prontos.

## Por que Supabase
- **Postgres de verdade:** dinheiro, datas e relatórios ("quanto recebi por mês") são fáceis e confiáveis.
- **Login pronto:** cadastro com e-mail e senha, recuperação de senha e, depois, entrar com Google.
- **Servidor em São Paulo:** os dados ficam no Brasil, o que ajuda com a LGPD e deixa o painel rápido.
- **Segurança dentro do banco:** cada pessoa só enxerga o que é dela, mesmo que tente pela API.
- **Custo:** o plano Free serve para montar e testar (500 MB e o projeto pausa depois de 1 semana sem uso).
  Antes do primeiro cliente pagante, passe para o Pro (US$ 25/mês): não pausa e tem backup diário.
  Confira os valores atuais em supabase.com/pricing.

## Como criar (uns 10 minutos)
1. Crie uma conta em supabase.com e clique em **New project**.
2. Nome `vox-crm`, uma senha forte para o banco (guarde num gerenciador de senhas) e a região
   **South America (São Paulo)**.
3. Quando o projeto abrir, vá em **SQL Editor**, cole todo o arquivo
   `migrations/20261213000000_elo_inicial.sql` e clique em **Run**. Depois, numa consulta nova, faça o mesmo
   com `migrations/20261213120000_permissoes_api.sql` (libera as tabelas para quem entrou na conta: projetos
   novos do Supabase não fazem isso sozinhos). Por último, `migrations/20261214000000_dois_planos.sql`
   (os planos Essencial e Pro).
4. (Opcional) Para ver dados de teste: crie um usuário em **Authentication > Users**, rode o arquivo
   `dados_de_exemplo.sql` e depois `select public.preencher_exemplo('email-do-usuario');`.
5. Em **Project Settings > API** ficam a **Project URL** e duas chaves:
   - a **publishable key** (antes chamada *anon*) pode ir no site, ela é pública;
   - a **secret key** (antes *service_role*) passa por cima de toda a segurança: **nunca** coloque no site
     nem mande por mensagem.

## O que fica guardado
| Tabela | O que é |
|---|---|
| `contas` | Quem paga: plano (Essencial, Pro e, no futuro, Agência), teste de 14 dias e dados da assinatura. |
| `membros` | Quem entra em cada conta (no plano Agência, a equipe). |
| `criadores` | Perfil, respostas do questionário inicial, WhatsApp e o mídia kit (link, bio, números). |
| `marcas` | Marcas e o contato de cada uma. |
| `precos` | Tabela de preços; os itens marcados aparecem no mídia kit. |
| `publis` | Cada trabalho com uma marca, nas 5 etapas: contato, proposta, fechado, entregue, pago. |
| `agenda` | Cada postagem marcada (ligada à publi) ou compromisso solto, como uma gravação. |
| `propostas` | Proposta com itens e total, enviada por link para a marca aceitar. |
| `contratos` | Contrato enviado por link; guarda quem assinou, CPF/CNPJ, data e IP. |
| `cobrancas` | O dinheiro de cada publi: valor, vencimento, se já foi pago e quando. |
| `pedidos` | Pedidos de orçamento que as marcas mandam pelo mídia kit. |
| `kit_visitas` | Visitas ao mídia kit por dia. |

Resumos prontos para as telas: `painel_resumo` (números do topo da tela Hoje), `tarefas_hoje`
("Hoje você tem N coisas para resolver"), `funil` (publis por etapa), `recebido_por_mes` (gráfico e
resumo para o contador) e `minha_conta` (plano em uso e dias de teste restantes).

Dinheiro fica em **centavos** (R$ 29,90 = 2990), para nunca dar erro de arredondamento.

## Regras que o próprio banco cuida
- **Planos:** Essencial (R$ 89,90/mês ou R$ 74,90 no anual) e Pro (R$ 119,90/mês ou R$ 99,90 no anual).
  O Essencial existe para o Pro parecer o óbvio: "só R$ 30 a mais, com tudo liberado".
- **Cadastro:** quem cria conta ganha a conta, o perfil de criador e 14 dias do Pro, sem cartão.
- **Plano Essencial:** no máximo 5 publis em andamento; propostas e contratos por link só no Pro; o mídia kit
  mostra o selo do VOX.
- **Fim do teste:** por enquanto, cai sozinho no Essencial, sem apagar nada. Dá para editar o que já existe,
  mas não abrir uma sexta publi. Quando o pagamento estiver ligado, quem não assinar deve passar a só consultar.
- **Publi fechada com valor** vira uma cobrança, com o prazo da publi como vencimento.
- **Cobrança paga** leva a publi para "pago"; marcar a publi como paga quita a cobrança.
- **Proposta enviada** leva a publi para "proposta"; **proposta aceita** leva para "fechado".
- **Contrato** só fica assinado pelo link da marca e, depois de assinado, não muda (só pode ser cancelado).
- **Agência:** até 5 criadores (mais os extras contratados) e a dona + 3 pessoas da equipe.
- **Excluir conta:** `excluir_minha_conta()` apaga a conta e todos os dados (direito de exclusão da LGPD).
  Se o Supabase recusar apagar o usuário por SQL, use `auth.admin.deleteUser` numa Edge Function.

## Segurança
- Toda tabela tem RLS ligado: cada pessoa só lê e altera os dados das contas de que é membro.
- O plano, a assinatura, o dono da conta, a assinatura do contrato e os códigos dos links não podem ser
  alterados pelo app; só pelo servidor (com a secret key), por exemplo no aviso de pagamento do Asaas
  ou do Mercado Pago.
- Quem não está logado não lê tabela nenhuma. As páginas públicas usam só estas funções:
  `abrir_kit`, `pedir_orcamento`, `ver_proposta`, `responder_proposta`, `ver_contrato` e `assinar_contrato`.
- Toda tabela nova precisa de `grant` explícito para `authenticated` (como em `permissoes_api.sql`):
  projetos novos do Supabase não liberam tabelas novas para a API.
- Toda função nova criada depois precisa de `revoke execute ... from public, anon` e de um `grant` só para
  quem deve chamá-la, porque o Supabase libera funções novas para todo mundo por padrão.

## Testes
`testes/` tem uma imitação mínima do Supabase e 9 blocos de testes (cadastro, limites dos planos, isolamento
entre contas, mídia kit, proposta e contrato por link, tarefas do dia, fim do teste grátis, exclusão de conta
e dados de exemplo). Com um Postgres 15+ local: `sh supabase/testes/rodar.sh`. Roda duas vezes: como os
projetos antigos do Supabase (tabelas novas já liberadas) e como os novos (só vale o que as migrações liberam).
