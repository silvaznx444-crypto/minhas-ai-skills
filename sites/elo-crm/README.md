# ELO CRM — site

Landing page estática (HTML + CSS + JS, sem build). Abra `index.html` por um servidor local:

```bash
python3 -m http.server 8000 --directory sites/elo-crm
```

## Estrutura
- `index.html` — conteúdo de todas as seções (herói, manifesto, recursos, como funciona, bastidores, dúvidas, lista, rodapé).
- `assets/css/style.css` — cores no topo (`--bordo #3c0012`, `--bg #f3eadf`, `--cream #f5e9dd`) e fontes.
- `assets/js/main.js` — rolagem suave (Lenis), animações (GSAP + ScrollTrigger + SplitText), cartões orbitando no herói, telas do app.
- `assets/vendor/` — GSAP 3.13 e Lenis 1.3 (locais, sem CDN). `assets/fonts/` — Instrument Serif, Inter Tight, Mrs Saint Delafield.
- `assets/img/` — logo vetorizada (`logo.svg`) e fotos de estúdio geradas com IA (Gemini, via Vertex).

## Lista de espera
O formulário está em modo de prévia. Para gravar os cadastros, coloque a URL de um endpoint que aceite
`POST` com JSON (`nome`, `instagram`, `email`) no atributo `data-endpoint` do `<form class="form">`.

## Animações
Quem usa "reduzir movimento" no sistema vê o site sem loader, sem rolagem suave e sem animações.
