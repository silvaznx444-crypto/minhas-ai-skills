# PROGRESSO

Acompanhamento pessoal e privado: check-in diário, quatro pilares, desafio de 7 dias, diário e histórico.
É um PWA (React, TypeScript e Vite) com Supabase para login, banco e lembretes por notificação.

## Rodar no computador, sem Supabase
Precisa do Node 22.18 ou mais novo.

```bash
npm install
npm run local   # http://localhost:5180
```
Os registros ficam em `.dados-locais/` (fora do Git), num Postgres local com as mesmas regras de segurança da
produção. Serve para experimentar neste computador; para o celular, publique.

`npm test` confere banco, isolamento entre contas, horários dos lembretes e contas do histórico.

## Publicar
### 1. Banco
Crie um projeto **só para o PROGRESSO** no Supabase (região São Paulo). Depois, com a CLI do Supabase:
```bash
npx supabase link --project-ref SEU-PROJETO
npx supabase db push
```
Sem a CLI: rode os arquivos de `supabase/migrations/`, em ordem, no SQL Editor.

### 2. Chaves das notificações
```bash
npm run chaves            # gera a VAPID pública e a privada
openssl rand -hex 32      # gera o CRON_SEGREDO
npx supabase secrets set VAPID_PUBLICA=... VAPID_PRIVADA=... VAPID_ASSUNTO=https://ENDERECO-DO-APP \
  CRON_SEGREDO=... SITE_URL=https://ENDERECO-DO-APP
npx supabase functions deploy lembretes --no-verify-jwt
```
`SITE_URL` vai sem barra no final. No SQL Editor, guarde os dois valores que o agendador usa:
```sql
select vault.create_secret('https://SEU-PROJETO.supabase.co', 'progresso_url');
select vault.create_secret('O-MESMO-CRON_SEGREDO', 'progresso_cron_segredo');
```
A privada e o segredo nunca entram no site nem no Git. Se trocar as chaves VAPID, é preciso ligar as
notificações de novo em cada aparelho.

### 3. Site (Vercel)
Pasta raiz `sites/progresso` e as três variáveis de `.env.example` (todas públicas).

### 4. Login
Em Authentication > URL Configuration, coloque o endereço do app em *Site URL*. O envio de e-mail padrão do
Supabase é limitado; para recuperar senha com segurança, configure um SMTP. Depois de criar a sua conta, você
pode fechar o cadastro em Authentication > Sign In / Providers.

### 5. No celular
- **iPhone (iOS 16.4+):** abra no Safari, Compartilhar > Adicionar à Tela de Início, abra pelo ícone e ligue as
  notificações em Configurações. A Apple só permite notificações no app instalado.
- **Android:** Configurações > Adicionar à tela inicial e Ligar notificações.

Use "Enviar teste" para confirmar que chegou.

## Como os lembretes funcionam
O `pg_cron` chama a função `lembretes` a cada minuto. O banco (`reservar_lembretes`) decide quem deve receber,
no fuso de cada pessoa, e reserva cada envio, para não repetir. Atraso do servidor de até 60 minutos ainda
entrega; falha é tentada até 3 vezes.

| Lembrete | Horário padrão | Quando |
|---|---|---|
| Manhã | 07:30 | todo dia |
| Noite | 21:30 | todo dia (opção: só se o check-in estiver pendente) |
| Adicional | 22:15 | só se o check-in do dia não foi concluído |

Se algo não chegar: `select * from cron.job_run_details order by start_time desc limit 5;`,
`select * from net._http_response order by created desc limit 5;` e os logs da função. No plano gratuito, o
Supabase pausa projetos sem uso, e pausado não envia lembretes.

## Widget do iPhone
Um app da web não pode criar widgets no iPhone, então o widget roda no app Scripting, que aceita botões que
funcionam na própria Tela de Início. Em Configurações > Widget no iPhone, o app importa o widget e o conecta com
uma chave própria: ela lê só métricas e hábitos, marca hábito e registra check-in, e pode ser cancelada a qualquer
momento. O check-in em andamento fica no aparelho e só é enviado depois da sétima resposta.

- `widget/` é o widget (o build gera `widget/PROGRESSO.zip`, sem nenhuma chave dentro).
- `supabase/migrations/20261228000000_widget.sql` é o acesso.

## Organização
- `src/paginas` telas, `src/componentes` peças, `src/lib` dados, datas, salvamento automático, push e indicadores.
- `src/lib/conteudo.ts` perguntas, pilares e o roteiro dos 7 dias.
- `public/sw.js` notificações e abertura sem internet (guarda só arquivos do app, nunca registros).
- `local/` servidor e banco para desenvolvimento.

Privacidade: cada tabela tem Row Level Security. Os textos não são criptografados de ponta a ponta: quem
administra o projeto no Supabase consegue lê-los.
