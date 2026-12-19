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
   novos do Supabase não fazem isso sozinhos). Depois, `migrations/20261214000000_dois_planos.sql`
   (os planos Essencial e Pro), `migrations/20261215000000_pagamentos.sql` (o histórico de pagamentos e a
   regra de "só consulta" para quem não assinar), `migrations/20261218000000_asaas.sql`
   (pagamentos pelo Asaas) e, por último, `migrations/20261219000000_perfil.sql` (capa do perfil e a pasta
   `perfis` do Storage, onde ficam a foto e a capa; cada pessoa só mexe na própria pasta).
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
| `pagamentos` | Histórico de pagamentos (Asaas): a assinatura mensal, cada cobrança dela e cada pagamento anual. |
| `checkouts` | Cada ida à página de pagamento do Asaas, para ligar o pagamento à conta certa. Só o servidor lê. |
| `avisos` | Avisos do Asaas já recebidos, para não contar o mesmo aviso duas vezes. Só o servidor lê. |

Resumos prontos para as telas: `painel_resumo` (números do topo da tela Hoje), `tarefas_hoje`
("Hoje você tem N coisas para resolver"), `funil` (publis por etapa), `recebido_por_mes` (gráfico e
resumo para o contador) e `minha_conta` (plano em uso, dias de teste restantes, se a conta pode editar,
mensal ou anual).

Dinheiro fica em **centavos** (R$ 29,90 = 2990), para nunca dar erro de arredondamento.

## Regras que o próprio banco cuida
- **Planos:** Essencial (R$ 89,90/mês ou R$ 74,90 no anual) e Pro (R$ 119,90/mês ou R$ 99,90 no anual).
  O Essencial existe para o Pro parecer o óbvio: "só R$ 30 a mais, com tudo liberado".
- **Cadastro:** quem cria conta ganha a conta, o perfil de criador e 14 dias do Pro, sem cartão.
- **Plano Essencial:** no máximo 5 publis em andamento; propostas e contratos por link só no Pro; o mídia kit
  mostra o selo do VOX.
- **Fim do teste sem assinar:** a conta passa a só consultar. Vê tudo e pode apagar, mas não cria nem edita
  até assinar. Nada é apagado. O mídia kit continua no ar (com o selo do VOX) e as marcas ainda conseguem
  pedir orçamento, aceitar proposta e assinar contrato pelos links.
- **Assinatura mensal:** quem assina durante o teste só paga quando ele acaba. Cartão recusado no mês, ou Pix
  do mês vencido sem pagar: a conta fica "atrasada" e continua funcionando por 5 dias, para dar tempo de
  trocar o cartão ou pagar o Pix.
- **Cancelar:** continua usando até o fim do mês já pago; depois, só consulta.
- **Anual:** pagamento único (Pix ou cartão). Vale um ano a partir do fim do teste ou do que já foi pago;
  quem tinha o mensal tem a assinatura mensal cancelada sozinha. Pagamento devolvido tira o ano.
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
  alterados pelo app. O plano só muda pelo programa `pagamento` (funções `pag_assinatura`, `pag_cobranca` e
  `pag_avulso`, que o app não consegue chamar), depois de confirmar com o próprio Asaas.
- Quem não está logado não lê tabela nenhuma. As páginas públicas usam só estas funções:
  `abrir_kit`, `pedir_orcamento`, `ver_proposta`, `responder_proposta`, `ver_contrato` e `assinar_contrato`.
- Toda tabela nova precisa de `grant` explícito para `authenticated` (como em `permissoes_api.sql`):
  projetos novos do Supabase não liberam tabelas novas para a API.
- Toda função nova criada depois precisa de `revoke execute ... from public, anon` e de um `grant` só para
  quem deve chamá-la, porque o Supabase libera funções novas para todo mundo por padrão.

## Pagamento pelo Asaas
A pessoa escolhe o plano na tela **Plano e pagamento** do painel:
- **Mensal no cartão:** assinatura no cartão de crédito, cobrada sozinha todo mês. Dá para trocar de plano,
  trocar o cartão e cancelar ali mesmo.
- **Mensal no Pix:** o Asaas gera um Pix por mês (uns 40 dias antes de vencer) e a pessoa paga pelo VOX, em
  **Pagar o Pix do mês** (o VOX avisa no topo do painel 3 dias antes). Nada é cobrado sozinho. Dá para
  passar para o cartão quando quiser.
- **Anual:** pagamento único no **Pix** (o QR Code e o copia e cola aparecem dentro do VOX, com confirmação
  na hora) ou no **cartão** (até 12x).

O cartão é digitado na **página de pagamento do próprio Asaas**: o VOX leva a pessoa até lá e ela volta
sozinha quando termina. O número do cartão nunca passa pelo VOX nem fica guardado aqui. Os preços são
decididos pelo servidor (`functions/pagamento/regras.ts`), não pelo site.

O programa `functions/pagamento` (Supabase Edge Function) cria a assinatura, o Pix ou a página de pagamento,
confere os avisos do Asaas (com um código secreto que só os dois conhecem), busca de novo no Asaas cada
pagamento avisado e só então muda o plano da conta. A chave do Asaas fica só nos segredos do Supabase.

### Como ligar
1. **Conta de testes:** crie uma conta em **sandbox.asaas.com** (é o ambiente de testes do Asaas; nada é
   cobrado de verdade).
2. **Chave da API:** no Asaas, em **Integrações > Chaves de API**, gere uma chave e copie. Ela é secreta
   (movimenta dinheiro): **nunca** coloque no site nem mande por mensagem.
3. **Segredos no Supabase:** em **Edge Functions > Secrets**, crie:
   - `ASAAS_API_KEY` = a chave da API;
   - `ASAAS_WEBHOOK_TOKEN` = um código inventado por você, com 32 letras e números ou mais (anote, ele vai
     de novo no passo 5);
   - `SITE_URL` = o endereço do site (ex.: `https://vox.app`), para onde a pessoa volta depois de pagar.
   O programa descobre sozinho se a chave é de testes (`_hmlg_`) ou de produção (`_prod_`).
4. **Banco:** rode `migrations/20261218000000_asaas.sql` no **SQL Editor** (se ainda não rodou).
5. **Avisos (webhook):** no Asaas, em **Integrações > Webhooks > Adicionar**:
   - URL: `https://SEU-PROJETO.supabase.co/functions/v1/pagamento?aviso=asaas`
   - Versão da API: **v3**; Token de autenticação: o mesmo `ASAAS_WEBHOOK_TOKEN`;
   - Tipo de envio: **sequencial**; e-mail: o seu, para o Asaas avisar se os avisos pararem;
   - Eventos: **Cobranças**, **Assinaturas** e **Checkout** (todos de cada grupo).
6. **Instalar o programa:** em **Edge Functions**, a função `pagamento` com os arquivos `index.ts` e
   `regras.ts` de `functions/pagamento/`, com **"Verify JWT" desligado** (o próprio programa confere quem está
   logado, e os avisos do Asaas chegam sem login). Pelo terminal: `supabase functions deploy pagamento
   --no-verify-jwt`.
7. **Testar:** cartão aprovado Visa `4539 6560 4839 2220` ou Mastercard `5263 8372 5327 8275`, com qualquer
   validade futura e qualquer código. Para fingir que um Pix de teste foi pago, abra a cobrança no Asaas de
   testes (**Cobranças**) e use **Confirmar recebimento em dinheiro**. O CPF pedido no VOX precisa ser um CPF
   válido (só o Pix pede no VOX; no cartão, a página do Asaas pede os dados da pessoa).
8. **Valer de verdade:** crie a conta de produção em asaas.com (pede os dados do negócio), gere a chave de
   produção, troque o `ASAAS_API_KEY` no Supabase e crie o webhook de produção do mesmo jeito. Para o Pix,
   cadastre uma chave Pix na conta do Asaas.

O Asaas cobra uma taxa por pagamento recebido, que muda com a forma de pagamento: confira os valores atuais em
asaas.com/precos-e-taxas.

Os pagamentos antigos feitos pelo Mercado Pago continuam no histórico (coluna `gateway`).

## Testes
`testes/` tem uma imitação mínima do Supabase e 10 blocos de testes (cadastro, limites dos planos, isolamento
entre contas, mídia kit, proposta e contrato por link, tarefas do dia, fim do teste grátis, exclusão de conta,
dados de exemplo e pagamentos). Com um Postgres 15+ local: `sh supabase/testes/rodar.sh`. Roda duas vezes: como os
projetos antigos do Supabase (tabelas novas já liberadas) e como os novos (só vale o que as migrações liberam).
As regras do pagamento têm testes próprios: `deno test supabase/functions/pagamento/`.
