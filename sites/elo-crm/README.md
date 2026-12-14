# VOX — site

Landing page estática (HTML + CSS + JS, sem build). Abra `index.html` por um servidor local:

```bash
python3 -m http.server 8000 --directory sites/elo-crm
```

## Estrutura
- `index.html` — conteúdo de todas as seções (herói, manifesto, multidão com zoom que abre os planos (preços de referência + alternância mensal/anual), recursos, como funciona com o caminhante, "adeus, planilha" com o jornal, bastidores, dúvidas, chamada final para criar a conta, rodapé).
- `assets/css/style.css` — cores no topo (`--bordo #3c0012`, `--bg #f3eadf`, `--cream #f5e9dd`) e fontes.
- `assets/js/main.js` — rolagem suave (Lenis), animações (GSAP + ScrollTrigger + SplitText), cartões orbitando no herói, telas do app.
- `assets/vendor/` — GSAP 3.13, Lenis 1.3 e supabase-js 2.119.2 (locais, sem CDN). `assets/fonts/` — Geist (títulos e texto), Bodoni Moda itálico (acentos), Mrs Saint Delafield (assinatura). O logotipo "VOX" é um SVG próprio, vetorizado a partir do logo enviado (símbolo `#wm` no topo do `index.html`); o símbolo redondo usa o "V" do mesmo desenho (`#mark` e `assets/img/logo.svg`).
- `assets/img/` — logo vetorizada (`logo.svg`) e fotos de estúdio geradas com IA (Gemini, via Vertex).

## Painel do criador
Os botões "Testar grátis", "Quero o Pro" e os dos planos abrem o painel por cima do site (também abre pelo endereço
`#painel`; "Entrar" e `#entrar` abrem no login).
`assets/js/painel.js` e `assets/css/painel.css` fazem o fluxo: criar conta → 5 perguntas → sugestões (bio,
posicionamento, tabela de preços, marcas) → lembretes no WhatsApp → tela "Hoje" do painel. O mídia kit se monta ao vivo na coluna bordô.

Depois do cadastro entra o painel em si (`assets/js/app.js` e `assets/css/app.css`), montado nos lugares onde o olho
já procura: menu à esquerda (no celular, abas embaixo e um botão + ao alcance do polegar), busca no topo (Ctrl/⌘K),
avisos, "Nova publi" e perfil no canto superior direito, ajustes e saída no canto inferior esquerdo, e a tela "Hoje"
primeiro, com o que precisa ser resolvido. Telas: Hoje, Publis (quadro de etapas), Agenda, Dinheiro e Mídia kit,
também pelos endereços `#painel-publis`, `#painel-agenda`, `#painel-dinheiro` e `#painel-kit`.

As sugestões de bio e de preços vêm de modelos de texto, não de uma IA.

## Banco de dados (conta de verdade)
A pasta `supabase/` tem o banco do VOX para o Supabase (Postgres): tabelas, regras dos planos, segurança por
conta e funções das páginas públicas (mídia kit, proposta e contrato por link), com testes. O passo a passo para
criar está em `supabase/README.md`.

- `assets/js/config.js` — endereço do projeto e a chave **publicável** (`sb_publishable_…`). Ela pode ficar no site:
  quem protege os dados são as regras de segurança do banco. A chave secreta (`sb_secret_…`) nunca entra aqui.
- `assets/js/vox-db.js` — conversa com o banco (`window.VOXDB`): cadastro, login, senha nova, perfil, publis,
  agenda, cobranças, avisos e excluir a conta. As mensagens de erro saem em português.
- `painel.js` faz o cadastro e o login e grava as respostas do passo a passo (assim a conta abre igual em qualquer
  aparelho); `app.js` lê e grava as telas do painel.

O site escolhe o modo sozinho:
- **Conta de verdade** quando é aberto direto pelo endereço do site (por exemplo, na Vercel).
- **Modo de exemplo** quando roda dentro de outra página (como o link de prévia do Claude, que bloqueia conexões
  externas) ou com `?demo` no endereço. Nesse modo nada vai para servidor: os dados de exemplo ficam no
  `localStorage` (`elo-painel-v1` e `elo-app-v1`) e podem ser restaurados pelo menu do perfil.

A senha nunca é guardada pelo site; a sessão fica com o Supabase (`vox-auth` no `localStorage`).

### Plano e pagamento (checkout próprio)
`assets/js/checkout.js` (`window.VOXPay`) é a tela **Plano e pagamento** do painel: abre pelo botão do plano na
barra lateral, pelo menu do perfil e pelos avisos de "teste acabando" ou "pagamento pendente".
- Escolha do plano (Essencial ou Pro, mensal ou anual) com os mesmos preços do site.
- **Mensal:** assinatura no cartão, cobrada sozinha todo mês; quem assina no teste só paga quando ele acaba.
- **Anual:** Pix (QR Code e copia e cola, confirma sozinho) ou cartão em até 12x.
- Depois de assinar: resumo do plano, histórico de pagamentos, trocar de plano, trocar o cartão, passar para o
  anual e cancelar.

O número do cartão é digitado em campos do próprio Mercado Pago (Secure Fields): o VOX nunca vê nem guarda o
cartão. A chave pública do Mercado Pago vai no `config.js` (campo `mercadoPago`); o resto fica no servidor
(`supabase/functions/pagamento`). O passo a passo para ligar está em `supabase/README.md`.

No modo de exemplo não aparece campo de cartão de verdade: o botão "Simular pagamento" só muda o plano de
exemplo (guardado em `elo-app-v1`) e nada é enviado ao Mercado Pago.

### Configurar o Supabase para o site
1. **Authentication > URL Configuration**: em *Site URL*, o endereço do site (ex.: `https://vox.vercel.app`);
   em *Redirect URLs*, o mesmo endereço. É para onde voltam os links de confirmação e de senha nova.
2. **Authentication > Sign In / Providers > Email**: com *Confirm email* desligado, a conta abre na hora.
   Para ligar a confirmação, configure antes um SMTP próprio (Authentication > Emails > SMTP Settings): o envio
   padrão do Supabase só manda e-mail para quem é da equipe do projeto. O mesmo vale para "Esqueci minha senha".

## Animações
Quem usa "reduzir movimento" no sistema vê o site sem loader, sem rolagem suave e sem animações.
