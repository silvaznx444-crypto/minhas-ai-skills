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
   (os planos Essencial e Pro) e, por último, `migrations/20261215000000_pagamentos.sql` (pagamentos pelo
   Mercado Pago e a regra de "só consulta" para quem não assinar).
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
| `pagamentos` | Histórico do Mercado Pago: a assinatura mensal, cada cobrança dela e cada pagamento anual. |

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
- **Assinatura mensal:** quem assina durante o teste só paga quando ele acaba. Cartão recusado no mês: a conta
  fica "atrasada" e continua funcionando por 5 dias, enquanto o Mercado Pago tenta de novo.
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
  alterados pelo app. O plano só muda pelo programa `pagamento` (funções `mp_assinatura`, `mp_cobranca` e
  `mp_avulso`, que o app não consegue chamar), depois de confirmar com o próprio Mercado Pago.
- Quem não está logado não lê tabela nenhuma. As páginas públicas usam só estas funções:
  `abrir_kit`, `pedir_orcamento`, `ver_proposta`, `responder_proposta`, `ver_contrato` e `assinar_contrato`.
- Toda tabela nova precisa de `grant` explícito para `authenticated` (como em `permissoes_api.sql`):
  projetos novos do Supabase não liberam tabelas novas para a API.
- Toda função nova criada depois precisa de `revoke execute ... from public, anon` e de um `grant` só para
  quem deve chamá-la, porque o Supabase libera funções novas para todo mundo por padrão.

## Pagamento pelo Mercado Pago (checkout próprio)
A pessoa paga sem sair do VOX, na tela **Plano e pagamento** do painel:
- **Mensal:** assinatura no cartão de crédito, cobrada sozinha todo mês. Dá para trocar de plano, trocar o
  cartão e cancelar ali mesmo.
- **Anual:** pagamento único no **Pix** (QR Code e copia e cola, confirmação na hora) ou no **cartão**
  (até 12x; os juros do parcelamento aparecem antes de pagar).

O número do cartão é digitado em campos do próprio Mercado Pago, dentro da página: ele nunca passa pelo VOX
nem fica guardado aqui. O site manda ao servidor só um código de uso único (o "token"). Os preços são
decididos pelo servidor (`functions/pagamento/regras.ts`), não pelo site.

O programa `functions/pagamento` (Supabase Edge Function) cria a assinatura ou o pagamento, confere os
avisos do Mercado Pago (com a assinatura secreta de cada aviso) e muda o plano da conta. O mensal usa a API
de assinaturas (`/preapproval`); o anual usa a **API de Orders** (`/v1/orders`), a que o Mercado Pago
recomenda no lugar da antiga API de Payments.

### Como ligar (uns 30 minutos)
1. **Conta no Mercado Pago:** crie uma conta de vendedor em mercadopago.com.br (pode ser como pessoa física
   no começo; para receber como empresa, use o CNPJ).
2. **Aplicação:** entre em mercadopago.com.br/developers, vá em **Suas integrações > Criar aplicação >
   Criar no painel de integração**, escolha **Checkout Transparente** (o checkout fica dentro do VOX, sem
   levar a pessoa para outro site) e, em **Tipo de API**, **API de Orders**. As assinaturas usam as mesmas
   credenciais.
3. **Credenciais de teste:** em **Credenciais de teste** ficam a **Public Key** e o **Access Token**.
   - A **Public Key** é pública: vai no `assets/js/config.js`, no campo `mercadoPago`.
   - O **Access Token** é secreto (movimenta dinheiro): **nunca** coloque no site nem mande por mensagem.
4. **Instalar o programa no Supabase:** em **Edge Functions > Deploy a new function > Via Editor**, dê o nome
   `pagamento`, crie os arquivos `index.ts` e `regras.ts` com o conteúdo de `functions/pagamento/` e clique
   em **Deploy**. Depois, nos ajustes da função, **desligue "Verify JWT"** (o próprio programa confere quem
   está logado, e os avisos do Mercado Pago chegam sem login). Pelo terminal, o mesmo é
   `supabase functions deploy pagamento --no-verify-jwt`.
5. **Avisos (webhook):** no Mercado Pago, na sua aplicação, abra **Webhooks > Configurar notificações**:
   - URL: `https://SEU-PROJETO.supabase.co/functions/v1/pagamento?aviso=mp`
   - Eventos: **Order (Mercado Pago)** (o anual) e **Planos e assinaturas** (o mensal: assinaturas e
     pagamentos de assinaturas).
   - Salve e copie a **assinatura secreta** que aparece.
6. **Segredos no Supabase:** em **Edge Functions > Secrets**, crie:
   - `MP_ACCESS_TOKEN` = o Access Token;
   - `MP_WEBHOOK_SECRET` = a assinatura secreta dos avisos;
   - `SITE_URL` = o endereço do site (ex.: `https://vox.app`).
7. **Testar:** com as credenciais de teste, use os cartões de teste e os usuários de teste do Mercado Pago
   (ficam em Suas integrações). Nada é cobrado de verdade.
   - Crie em **Contas de teste** um usuário **comprador** e cadastre no VOX uma conta com o **e-mail dele**:
     com credenciais de teste, o Mercado Pago só aceita pagamento de um comprador de teste. Com o seu
     próprio e-mail ele recusa (não dá para pagar a si mesmo).
   - Cartão aprovado (Brasil): Visa `4235 6477 2802 5682`, código `123`, validade `11/30`, nome `APRO`,
     CPF `12345678909`. Com o nome `OTHE` o pagamento é recusado, para ver a mensagem de recusa.
8. **Valer de verdade:** ative as credenciais de produção no Mercado Pago (pede os dados do negócio), troque
   a Public Key no `config.js` e o `MP_ACCESS_TOKEN` no Supabase pelos de produção, e configure o webhook de
   produção do mesmo jeito.

O Mercado Pago cobra uma taxa por venda, que muda com a forma de pagamento e o prazo para receber: confira
os valores atuais em mercadopago.com.br/custos.

## Testes
`testes/` tem uma imitação mínima do Supabase e 10 blocos de testes (cadastro, limites dos planos, isolamento
entre contas, mídia kit, proposta e contrato por link, tarefas do dia, fim do teste grátis, exclusão de conta,
dados de exemplo e pagamentos). Com um Postgres 15+ local: `sh supabase/testes/rodar.sh`. Roda duas vezes: como os
projetos antigos do Supabase (tabelas novas já liberadas) e como os novos (só vale o que as migrações liberam).
As regras do pagamento têm testes próprios: `deno test supabase/functions/pagamento/`.
