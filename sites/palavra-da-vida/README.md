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

## Seções da página inicial
1. Cabeçalho: Início, Pastores, **Ministérios** (menu ao passar o mouse ou tocar: Elas, H3,
   Circuito Vida e "todos"), **MPV Business** | logo | Contato, redes, **Visitas**.
   Ao rolar para baixo, ele se recolhe dos lados para o centro; quando a rolagem para, fica
   só o ícone da igreja. Tocar no ícone abre o cabeçalho de novo.
2. Carrossel de ministérios no topo (passa sozinho)
3. Nós cremos que… · 4. Pastores · faixa de versículos
5. Ministérios (resumo): destaques Elas, H3 e Circuito Vida + lista simples dos outros
6. Chamada do MPV Business (fundo claro)
7. Visitas (Thaty Oliveira) · Venha como você está · Instagram · Contato

## Páginas dentro do site
Funcionam pelo endereço com `#` (ex.: `index.html#elas`), sem precisar de outros arquivos HTML:
- `#elas` — Ministério Elas: título, vídeo no centro e os 4 encontros (células):
  Florescer, Elas, Restauração e Filhas do Rei. Identidade preta e dourada.
- `#h3` — Ministério H3: título, vídeo no centro e os pilares Governo, Provisão e Proteção.
  Identidade preta e branca.
- `#discipulado` — Circuito Vida de Discipulado, com o Pr. Sebastião Neto.
- `#business` — MPV Business: catálogo com busca e categorias, "Confirme sua presença",
  cadastro de negócio e barra "Você tem um negócio na nossa igreja?". Fundo claro e letras
  maiores.

## Para preencher
- **Instagram e WhatsApp**: atributos `data-instagram="usuario"` e
  `data-whatsapp="5564999999999"` em cada slide do carrossel, no bloco `page__cta` de cada
  página de ministério, na seção `#business` (coordenação) e na `#visitas` (Thaty).
  Vazios, o Instagram leva ao perfil da igreja e o WhatsApp leva a um formulário do site.
- **Negócios do catálogo**: em `js/negocios.js`. Os 8 que estão lá são **exemplos** (aparecem
  com a etiqueta "Exemplo"); troque pelos cadastros reais.
- **Formulários**: com o WhatsApp preenchido, o de Visitas e o de cadastro abrem o WhatsApp
  com a mensagem pronta. Para receber por e-mail, use `data-endpoint` (Formspree).
- **Facebook**: troque `https://www.facebook.com/` pelo link da página da igreja.

## Para revisar
- Textos dos encontros do Elas, dos pilares do H3, do Circuito Vida e do MPV Business são
  sugestões; ajuste com a descrição real de cada um.
- Fotos dos ministérios na lista e no carrossel são do culto (Drive) e ilustram.

## Estrutura
```
index.html
css/style.css      cores e fontes no topo (:root)
js/main.js         cabeçalho, menu, páginas, carrosséis, vídeos, catálogo e formulários
js/negocios.js     lista de negócios do MPV Business
img/               fotos, logos (igreja, Elas, H3), favicon
video/             vídeos do Elas e do H3 (fora do git por serem grandes; ficam no zip)
```
