# VOX — site

Landing page estática (HTML + CSS + JS, sem build). Abra `index.html` por um servidor local:

```bash
python3 -m http.server 8000 --directory sites/elo-crm
```

## Estrutura
- `index.html` — conteúdo de todas as seções (herói, manifesto, multidão com zoom que abre os planos (preços de referência + alternância mensal/anual), recursos, como funciona com o caminhante, "adeus, planilha" com o jornal, bastidores, dúvidas, lista, rodapé).
- `assets/css/style.css` — cores no topo (`--bordo #3c0012`, `--bg #f3eadf`, `--cream #f5e9dd`) e fontes.
- `assets/js/main.js` — rolagem suave (Lenis), animações (GSAP + ScrollTrigger + SplitText), cartões orbitando no herói, telas do app.
- `assets/vendor/` — GSAP 3.13 e Lenis 1.3 (locais, sem CDN). `assets/fonts/` — Geist (títulos e texto), Bodoni Moda itálico (acentos), Mrs Saint Delafield (assinatura). O logotipo "VOX" é um SVG próprio, vetorizado a partir do logo enviado (símbolo `#wm` no topo do `index.html`); o símbolo redondo usa o "V" do mesmo desenho (`#mark` e `assets/img/logo.svg`).
- `assets/img/` — logo vetorizada (`logo.svg`) e fotos de estúdio geradas com IA (Gemini, via Vertex).

## Painel do criador (protótipo)
Os botões "Começar grátis" e "Quero o Criador" abrem o painel por cima do site (também abre pelo endereço `#painel`).
`assets/js/painel.js` e `assets/css/painel.css` fazem o fluxo: criar conta → escolher como começar (analisar o Instagram
ou responder 5 perguntas) → sugestões do assistente (bio, posicionamento, tabela de preços, marcas) → lembretes no
WhatsApp → tela "Hoje" do painel. O mídia kit se monta ao vivo na coluna bordô.

Depois do cadastro entra o painel em si (`assets/js/app.js` e `assets/css/app.css`), montado nos lugares onde o olho
já procura: menu à esquerda (no celular, abas embaixo e um botão + ao alcance do polegar), busca no topo (Ctrl/⌘K),
avisos, "Nova publi" e perfil no canto superior direito, ajustes e saída no canto inferior esquerdo, e a tela "Hoje"
primeiro, com o que precisa ser resolvido. Telas: Hoje, Publis (quadro de etapas), Agenda, Dinheiro e Mídia kit,
também pelos endereços `#painel-publis`, `#painel-agenda`, `#painel-dinheiro` e `#painel-kit`. Os dados de exemplo
ficam em `localStorage` (`elo-app-v1`) e podem ser restaurados pelo menu do perfil.

É só a interface: nada vai para servidor, as respostas ficam no `localStorage` do navegador (a senha nunca é guardada),
a análise do Instagram usa dados de exemplo e as sugestões vêm de modelos de texto, não de uma IA de verdade.

## Banco de dados
A pasta `supabase/` tem o banco do VOX pronto para o Supabase (Postgres): tabelas, regras dos planos,
segurança por conta e funções das páginas públicas (mídia kit, proposta e contrato por link), com testes.
O passo a passo para criar está em `supabase/README.md`. O painel ainda usa dados de exemplo no navegador;
o próximo passo é ligá-lo a esse banco.

## Lista de espera
O formulário está em modo de prévia. Para gravar os cadastros, coloque a URL de um endpoint que aceite
`POST` com JSON (`nome`, `instagram`, `email`) no atributo `data-endpoint` do `<form class="form">`.

## Animações
Quem usa "reduzir movimento" no sistema vê o site sem loader, sem rolagem suave e sem animações.
