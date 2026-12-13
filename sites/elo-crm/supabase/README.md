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
   novos do Supabase não fazem isso sozinhos). Para a análise do Instagram, rode também
   `migrations/20261214000000_instagram.sql`.
4. (Opcional) Para ver dados de teste: crie um usuário em **Authentication > Users**, rode o arquivo
   `dados_de_exemplo.sql` e depois `select public.preencher_exemplo('email-do-usuario');`.
5. Em **Project Settings > API** ficam a **Project URL** e duas chaves:
   - a **publishable key** (antes chamada *anon*) pode ir no site, ela é pública;
   - a **secret key** (antes *service_role*) passa por cima de toda a segurança: **nunca** coloque no site
     nem mande por mensagem.

## O que fica guardado
| Tabela | O que é |
|---|---|
| `contas` | Quem paga: plano (Começo, Criador, Agência), teste de 14 dias e dados da assinatura. |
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
| `instagram_conexoes` | A chave de acesso do Instagram de cada criador. Só o servidor lê; o site nunca vê. |
| `instagram_estados` | Logins no Instagram em andamento (valem 30 minutos). |
| `instagram_analises` | Cada análise feita: números, público, temas e preços sugeridos. |

Resumos prontos para as telas: `painel_resumo` (números do topo da tela Hoje), `tarefas_hoje`
("Hoje você tem N coisas para resolver"), `funil` (publis por etapa), `recebido_por_mes` (gráfico e
resumo para o contador) e `minha_conta` (plano em uso e dias de teste restantes).

Dinheiro fica em **centavos** (R$ 29,90 = 2990), para nunca dar erro de arredondamento.

## Regras que o próprio banco cuida
- **Cadastro:** quem cria conta ganha a conta, o perfil de criador e, se escolheu o Criador, 14 dias de teste.
- **Plano Começo:** no máximo 3 publis em andamento; propostas e contratos por link só no Criador.
- **Fim do teste:** volta sozinho para o Começo, sem apagar nada. Dá para editar o que já existe,
  mas não abrir uma quarta publi.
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

## Análise do Instagram
Usa a **API do Instagram com login pelo Instagram** (da Meta). A pessoa entra pelo próprio Instagram e autoriza o
VOX a ler o perfil e os números; o VOX nunca posta nem manda mensagem. Precisa ser conta profissional
(Criador ou Comercial).

Como funciona:
1. O site pede ao programa `instagram` (Edge Function, em `functions/instagram/`) o endereço de login.
2. A pessoa autoriza no Instagram, que devolve para o programa. Ele troca o código por uma chave de 60 dias,
   guarda em `instagram_conexoes` e faz a primeira análise.
3. A pessoa volta ao site (`/?ig=ok#painel`), que lê a análise e mostra as sugestões com os números de verdade.
4. No mídia kit dá para atualizar os números ou desconectar. A chave é renovada sozinha antes de vencer.

A análise (`functions/instagram/analise.ts`) olha os posts dos últimos 90 dias: alcance médio, engajamento,
melhor formato e melhor dia, de onde é o público (a partir de 100 seguidores), temas das legendas e uma
tabela de preços de partida (R$ 50 a cada mil pessoas alcançadas, dentro de uma faixa sensata para o tamanho
do perfil).

### Ligar (depois de criar o app na Meta)
1. Rode `migrations/20261214000000_instagram.sql` no SQL Editor.
2. Publique o programa `instagram` (a pasta `functions/instagram/`), com a verificação de JWT **desligada**: a
   volta do Instagram chega sem login do Supabase, e o próprio programa confere quem está chamando.
   Pela linha de comando: `npx supabase functions deploy instagram --no-verify-jwt --project-ref <ref do projeto>`.
3. Em **Edge Functions > Secrets**, crie:
   - `IG_APP_ID` e `IG_APP_SECRET`: o ID e a chave secreta do app do Instagram (no painel da Meta). Coloque só
     aqui, nunca no site nem em mensagem;
   - `SITE_URL`: o endereço do site, sem barra no fim (ex.: `https://vox.vercel.app`).
4. No app da Meta, em *Instagram > API setup with Instagram login > Business login settings*, coloque em
   **OAuth redirect URIs**: `https://<ref do projeto>.supabase.co/functions/v1/instagram`.
5. Enquanto o app estiver em desenvolvimento, só quem estiver em *App roles > Roles > Instagram testers* (e
   aceitar o convite no Instagram) consegue conectar. Para abrir para todo mundo: verificação da empresa e
   App Review das permissões `instagram_business_basic` e `instagram_business_manage_insights`, com página de
   política de privacidade e instruções de exclusão de dados.
6. No site, mude `instagram: false` para `instagram: true` em `assets/js/config.js`.

Os nomes dos menus da Meta mudam de vez em quando; o caminho geral continua o mesmo.

## Testes
`testes/` tem uma imitação mínima do Supabase e 10 blocos de testes (cadastro, limites dos planos, isolamento
entre contas, mídia kit, proposta e contrato por link, tarefas do dia, fim do teste grátis, exclusão de conta
dados de exemplo e Instagram). Com um Postgres 15+ local: `sh supabase/testes/rodar.sh`. A análise do Instagram
tem testes próprios: `deno test functions/instagram/analise.test.ts`. Roda duas vezes: como os
projetos antigos do Supabase (tabelas novas já liberadas) e como os novos (só vale o que as migrações liberam).
