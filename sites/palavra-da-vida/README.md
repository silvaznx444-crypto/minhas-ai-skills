# Site — Palavra da Vida

Site de página única da igreja Palavra da Vida (Santa Helena de Goiás – GO).
HTML, CSS e JS puros: abra `index.html` no navegador ou publique a pasta em qualquer
hospedagem estática (GitHub Pages, Netlify, Vercel, Hostinger…).

## Visual
- **Fundo preto**, como as paredes da igreja, texto creme, e o **dourado e o roxo do logo** como acentos.
- Logo colorido original no cabeçalho e no rodapé (`img/logo-cor.png`).
- **Tipografia padronizada** no site inteiro:
  - **Poppins** nos títulos (a mesma do nome da igreja e dos slides do discipulado);
  - **Instrument Serif em itálico** só nas palavras de destaque ("da nossa *igreja*");
  - **Inter** em todo o texto, botões e rótulos.
  - Exceções de identidade: o Elas usa só a serifa (como o logo do ministério) e o H3 usa
    Inter pesada em maiúsculas.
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
2. Carrossel no topo (passa sozinho): **Intense** (com o banner), Circuito Vida, H3 e Elas
3. Quem somos: "Palavra da Vida não é uma igreja para se frequentar, mas uma família para
   pertencer." · 4. Pastores · faixa de versículos
5. Ministérios (resumo): destaques Elas, H3, Circuito Vida e Intense + lista simples dos outros
6. Chamada do MPV Business (fundo claro)
7. Visitas (Thaty Oliveira) · Venha como você está · Instagram · Contato

## Páginas dentro do site
Funcionam pelo endereço com `#` (ex.: `index.html#elas`), sem precisar de outros arquivos HTML:
- `#elas` — Ministério Elas: título e vídeo no centro; embaixo, a explicação do ministério
  (liderado pela Pra. Luciana) e os 4 encontros (células) Florescer, Elas, Restauração e
  Filhas do Rei, cada um com um depoimento tirado das legendas do vídeo. Preto e dourado.
- `#h3` — Ministério H3: título e vídeo no centro; embaixo, o que é o H3 e os pilares
  Governo, Provisão e Proteção. Preto e branco.
- `#discipulado` — Circuito Vida de Discipulado em estilo editorial, nas cores dos slides
  (azul-marinho, verde-água, dourado e terracota): título grande "discipulado" com
  "transferência de vida" em itálico, "O que é?", o grande mandamento (Mateus 22:37-39),
  Relacional e Educacional, e o carrossel de discipuladores com o cartão do centro em
  destaque e os vizinhos menores atrás: Pr. Sebastião Neto, Adiliaine Carneiro, Aryane,
  Carol Sales e Marcos Paulo. Para a foto da Aryane: salve `img/disc-aryane.jpg` e troque
  o bloco `ccard__ph` dela por `<img src="img/disc-aryane.jpg" alt="Aryane" loading="lazy">`.
- `#intense` — Intense (adolescentes e jovens), na pegada do Discipulado mas com as cores do
  Intense (preto, roxo, creme e verde-menta do raio): banner do Intense na abertura, vídeo no centro,
  "O que é?", faixa roxa "a força e a voz do presente", Encontro Intense e Culto Voltz, e
  "adorar / conectar / pertencer". Instagram: @intenseonline_.
  **Vídeo:** salve como `video/intense.mp4` (vertical, até ~20 MB). Enquanto o arquivo não
  existir, o espaço do vídeo fica escondido. A abertura da página é o banner do Intense.
- `#business` — MPV Business com a identidade da igreja, fundo claro e letras maiores:
  catálogo com busca e categorias e o **cadastro de profissionais em etapas** (uma pergunta
  por vez, barra de progresso, revisão antes de enviar). O cadastro usa três bibliotecas
  externas, carregadas do jsDelivr em versões fixas:
  - **Tom Select 2.4.3** — caixa de categorias (escolher da lista ou digitar uma nova);
  - **IMask 7.6.1** — máscara do WhatsApp `(64) 9 0000-0000`;
  - **Just-validate 4.3.0** — mensagens de erro em português em cada pergunta.
  Se alguma não carregar, o formulário continua funcionando com a validação do navegador.

## Banner vertical do Intense (celular)
O banner do Intense é horizontal; no celular ele aparece inteiro no meio do topo. Para ele
preencher a tela toda, como os outros slides, salve uma versão vertical do banner como
`img/intense-banner-vertical.jpg` (ideal 1080x1920, com o "Intense" na metade de cima, porque
os botões ficam embaixo). O site detecta o arquivo e passa a usá-lo só no celular.

## Para preencher
- **Instagram e WhatsApp**: atributos `data-instagram="usuario"` e
  `data-whatsapp="5564999999999"` em cada slide do carrossel, no bloco `page__cta` de cada
  página de ministério, na seção `#business` (coordenação) e na `#visitas` (Thaty).
  Vazios, o Instagram leva ao perfil da igreja e o WhatsApp leva a um formulário do site.
- **Negócios do catálogo**: em `js/negocios.js`. Os 8 que estão lá são **exemplos** (aparecem
  com a etiqueta "Exemplo"); troque pelos cadastros reais.
- **Formulários**: com o WhatsApp preenchido (`data-whatsapp` da seção `#business` e da
  `#visitas`), o cadastro e o de Visitas abrem o WhatsApp com a mensagem pronta. Para receber
  por e-mail, preencha `data-endpoint` no `<form>` (Formspree).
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
