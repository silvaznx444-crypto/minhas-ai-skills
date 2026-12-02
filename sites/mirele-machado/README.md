# Site — Mirele Machado · Cabelo e Pele

Site estático (HTML + CSS + JS), pronto para o Cloudflare Pages.

## Publicar
Cloudflare → Workers & Pages → Create → Pages → **Upload assets** → arraste o zip
(ou esta pasta). Não precisa de build.

Depois de publicar, troque o `og:image` no `<head>` do `index.html` pelo endereço
completo (ex.: `https://SEU-SITE.pages.dev/assets/img/og-image.jpg`), senão a prévia
do link no WhatsApp/Instagram não mostra a imagem.

## Estrutura
| Arquivo | O que é |
|---|---|
| `index.html` | Página. O nome "Mirele Machado" e o emblema estão como SVG no topo do `<body>` (vetorizados do logo oficial — mesma letra do logo). |
| `styles.css` | Visual. Cores no `:root` (azul-marinho do emblema `#011A3B`, marfim do logo `#F2EBE5`, grafite da fachada). |
| `script.js` | Rolagem suave, animações, menu, modal dos serviços, links do WhatsApp. Textos dos serviços no objeto `SERVICES`. |
| `assets/img/` | Fotos em WebP (hero, história, fachada) e imagem de compartilhamento. |
| `assets/vendor/` | GSAP 3.12.5 + ScrollTrigger e Lenis 1.1.13 (hospedados no próprio site, sem CDN). |
| `assets/logo-nome.svg`, `assets/logo-emblema.svg` | Logo vetorizado, para reutilizar em outros materiais. |

## Trocar fotos
Substitua os arquivos em `assets/img/` mantendo o nome (ou atualize `src`/`srcset`).
A foto do hero precisa ter **fundo transparente** (recorte), proporção ~4:5.

## Acessibilidade e desempenho
- Respeita "reduzir movimento" do sistema (desliga animações e rolagem suave).
- Se as bibliotecas de animação não carregarem, todo o conteúdo continua visível.
- Hero: 138 KB (era 1,9 MB em PNG).
