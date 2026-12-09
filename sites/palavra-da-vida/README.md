# Site — Palavra da Vida

Site de página única da igreja Palavra da Vida (Santa Helena de Goiás – GO).
HTML, CSS e JS puros: abra `index.html` no navegador ou publique a pasta em qualquer
hospedagem estática (GitHub Pages, Netlify, Vercel, Hostinger…).

## Visual (v4)
- **Fundo preto**, como as paredes da igreja, texto creme, e o **dourado e o roxo do logo** como acentos.
- Logo colorido original no cabeçalho e no rodapé (`img/logo-cor.png`).
- Fontes: Fraunces (títulos, com itálico), DM Sans (texto) e Poppins só no nome da igreja,
  igual ao logo.
- Detalhes: aviso roxo no topo, sublinhado feito à mão, faixa de versículos rolando,
  colagem em preto e branco com cartão creme.
- Movimento: o cabeçalho some enquanto a página rola e volta quando para (ou ao encostar o
  mouse no topo); seções sobem suavemente ao aparecer; fotos dos ministérios e do topo com
  leve parallax; troca dos pastores com foto e texto deslizando. Tudo respeita a opção
  "reduzir movimento" do celular, e navegadores antigos mostram o site parado.

## Seções
1. Aviso + cabeçalho: Início, Pastores, Ministérios, **MPV Business** | logo | Contato, redes, **Visitas**
2. **Carrossel de ministérios** no topo (passa sozinho a cada 7 s, pausa ao passar o mouse,
   botão de pausa, arrastar no celular): H3, Circuito Vida de Discipulado (Pr. Sebastião
   Neto), Elas, Casais, MPV Kids e as bandas MPV Worship, Colossenses e Aviva Online.
   Cada slide tem botão de Instagram e de WhatsApp do líder.
3. Nós cremos que… (Palavra, Presença, Família)
4. Pastores — carrossel com foto grande e texto
5. Ministérios e bandas — uma foto grande para cada um
6. **MPV Business** — fundo claro e letras maiores, pensado para leitura confortável
7. **Visitas** — Thaty Oliveira, botões de Instagram/WhatsApp e formulário
   (nome e número obrigatórios, "o que você está passando" opcional)
8. Venha como você está, Instagram, Contato e rodapé

Fontes: Fraunces só nos títulos; **Inter** em todos os textos pequenos, botões e rótulos;
Poppins só no nome da igreja. Todas as fotos usam o mesmo arredondamento (`--radius`).

## Para preencher (links dos líderes)
Os botões de Instagram e WhatsApp leem dois atributos no `index.html`:
- `data-instagram="usuario"` (sem @)
- `data-whatsapp="5564999999999"` (55 + DDD + número, só dígitos)

Preencha em cada slide do carrossel (`<article class="mc__slide" …>`), na seção
`#business` e na seção `#visitas`. Enquanto estiverem vazios, o Instagram leva ao perfil da
igreja e o WhatsApp leva ao formulário de Visitas. Com o número da Thaty preenchido, o
formulário de Visitas abre o WhatsApp dela com a mensagem pronta.

**Foto da Thaty:** salve como `img/thaty-oliveira.jpg` (vertical, 4:5) e troque o bloco
`<div class="photo-placeholder" …>` por
`<img class="foto" src="img/thaty-oliveira.jpg" alt="Thaty Oliveira">`.

## Para revisar
- Textos dos ministérios, do MPV Business e da Thaty são sugestões; ajuste à vontade.
- Fotos dos ministérios são do culto do Drive e ilustram; troque pelas fotos de cada um.
- **Formulário de contato**: crie um formulário grátis no Formspree e cole o endereço em
  `data-endpoint` no `<form>`.
- **Facebook**: troque `https://www.facebook.com/` pelo link da página da igreja.

## Estrutura
```
index.html
css/style.css      cores e fontes no topo (:root)
js/main.js         aviso, cabeçalho, menu do celular, carrossel, formulário
img/               fotos, logo colorido, favicon (as fotos do culto vindas do Drive
                   ficam fora do git; veja .gitignore)
```
