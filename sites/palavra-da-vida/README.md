# Site — Palavra da Vida

Site de página única da igreja Palavra da Vida (Santa Helena de Goiás – GO).
HTML, CSS e JS puros: abra `index.html` no navegador ou publique a pasta em qualquer
hospedagem estática (GitHub Pages, Netlify, Vercel, Hostinger…).

## Visual
- **Fundo preto**, como as paredes da igreja, texto creme, e o **dourado e o roxo do logo** como acentos.
- Logo colorido original no cabeçalho e no rodapé (`img/logo-cor.webp`).
- **Tipografia padronizada** no site inteiro:
  - **Poppins** nos títulos (a mesma do nome da igreja e dos slides do discipulado);
  - **Ms Madi**, uma letra de assinatura minimalista, de traço fino e poucas voltas (sem
    floreios exagerados), nas palavras de destaque misturadas aos títulos ("da nossa *igreja*",
    "transferência de vida", os nomes das líderes nos encontros do Elas). Para trocar, mude
    `--script` no começo do `css/style.css`;
  - **Archivo pesada e um pouco estreita** (letra de cartaz) no "ÁGAPE" grande do topo e no
    cartaz do Ágape;
  - **Inter** em todo o texto, botões e rótulos.
  - Exceção de identidade: o H3 usa Inter pesada em maiúsculas.
- Detalhes: aviso roxo no topo, sublinhado feito à mão, faixa de versículos rolando,
  colagem em preto e branco com cartão creme.
- **Tela de abertura**: fundo preto e o **logo da igreja sendo desenhado à mão**, traço por
  traço em dourado e roxo: primeiro os dois arcos, depois as folhas do trigo de baixo para
  cima, a cruz, a pomba e o livro. Em seguida as cores são "pintadas" por cima, da esquerda
  para a direita, **PALAVRA DA VIDA** entra letra por letra (VIDA em dourado) com "Uma
  família para pertencer", e a tela sobe revelando o site. Dura cerca de 4 s (se a internet
  estiver lenta, o site aparece mesmo assim, no máximo uns 5 s). Os traços são os contornos
  do próprio `img/logo-cor.webp`, guardados no `index.html` (no `<svg class="loader__draw">`);
  se o logo mudar, os contornos precisam ser refeitos. Com "reduzir movimento" o logo já
  aparece pronto.
- Movimento: as informações entram ao aparecer na tela: **títulos palavra por
  palavra** (cada palavra sobe de trás de uma máscara), **fotos abrindo** de dentro para
  fora com um leve zoom, textos e cartões subindo em sequência. Ao trocar de página
  (Elas, H3, Discipulado…) a tela faz uma transição suave e as animações recomeçam. O
  a colagem de Visitas tem parallax; troca dos pastores com foto e texto
  deslizando. Tudo respeita a opção "reduzir movimento" do celular (aí o site aparece
  parado, só com um fade curto na abertura), e navegadores antigos mostram o site parado.

## Seções da página inicial
1. Cabeçalho: Início, Pastores, **Ministérios** (menu ao passar o mouse ou tocar: Elas, H3,
   Circuito Vida, Intercessão, Ágape, Intense, Anjos da Guarda e MPV Kids), **MPV Business** | logo |
   Contato, redes, **Visitas**. A barra roxa do topo avisa: cultos às quintas e aos
   domingos, às 19h30.
   Os botões ficam com uma folga larga dos dois lados do logo (o cabeçalho usa uma largura
   maior que o resto da página); em notebooks pequenos (1081 a 1259 px) o centro mostra só
   o símbolo da igreja, para os botões caberem sem apertar.
   **Na primeira foto de cada página** (o topo), ele não gruda na tela: ao descer, sai junto com
   a página e a foto fica limpa; ao voltar para cima, entra o cabeçalho inteiro, em vidro escuro
   no lugar da tarja preta. **Depois do topo**, some enquanto a página rola e, quando para, fica só
   o ícone da igreja; tocar no ícone abre o cabeçalho de novo.
2. Carrossel no topo (passa sozinho), em forma de **cartaz**, como o topo do Ágape: as fotos
   são as dos cartazes **sem os textos**, e as palavras de cada arte voltam por cima, escritas
   no site com a **mesma letra da arte original**, mais algumas informações pequenas no meio.
   Ao aparecer, as letras sobem uma a uma e os textos pequenos entram depois.
   - **Intense** (`img/car-topo-intense.jpg`): "Intense" em Montserrat preta em itálico, como no
     banner, com "Adorar · Conectar · Pertencer", "É uma família pra pertencer!" e "Ministério
     de adolescentes e jovens". A **logo do canto direito é animada**: as três barras entram uma
     a uma, o raio cai piscando e, de tempos em tempos, pisca de novo com um brilho roxo.
   - **Circuito Vida** (`img/car-topo-disc.jpg`): "CIRCUITO VIDA" alto e fino (Bodoni Moda,
     estreitada até ocupar a largura) **atrás do Sebastião**, com "transferência de vida" escrito
     à mão. No celular a palavra fica numa linha só por cima, e a cabeça dele passa por trás.
   - **H3**: o Pr. Rodrigo de preto, com as mãos juntas, e "homens" em branco **em camadas**,
     no mesmo estilo do Elas: `img/car-h3-fundo.jpg` (a foto sem as letras; no pastor não há
     retoque nenhum), as letras da própria arte em **vetor** (SVG dentro do `index.html`, uma
     por letra, para subirem uma a uma por trás dele como nos outros slides) e
     `img/car-h3-frente.webp` (só o pastor recortado, na frente). "Ministério H3 de homens" e
     "1 Timóteo 6:11" ficam em cima, um de cada lado, como no Elas. No celular o pastor ocupa a
     largura e a palavra fica acima das setas.
   - **Elas**: a **mesma foto de fundo escuro da Pra. Luciana do topo do Elas**, também **em
     camadas**: `img/car-elas-fundo.jpg` (a foto sem as letras; no rosto dela não há retoque
     nenhum), `car-elas-e` e `car-elas-l` atrás dela, `car-elas-frente` (só ela recortada) e
     `car-elas-a` e `car-elas-s` na frente do vestido, como na arte. As letras são as da própria
     arte e sobem uma a uma. Cada arquivo tem o par com `-m`, da foto em pé, para o celular.
     Com "Ministério de mulheres" e "4 encontros com a Pra. Luciana". As artes originais, com as
     letras na foto, continuam em `img/hero-elas.jpg` e `img/hero-elas-m.jpg`.
   No Circuito Vida, no H3 e no Elas a pessoa fica na frente das letras porque a foto tem uma cópia só
   com a pessoa recortada (`img/car-topo-disc-frente.webp`, `img/car-h3-frente.webp` e `img/car-elas-frente.webp`), que
   precisa ser da mesma foto. Cada foto tem, **no centro, um botão em pílula** na cor do ministério
   ("Conhecer o Intense", "Conhecer o Circuito Vida", "Conhecer o H3", "Conhecer o Elas") que
   leva à página dele, e há **setinhas no meio dos lados** (esquerda e direita) para trocar de
   foto; no celular também dá para arrastar. Tocar no cartaz também abre a página do ministério. O topo tem o formato das fotos
   no computador (largo) e fica em pé (4:5) no celular, com as palavras reorganizadas; ele
   rola junto com a página, sem faixa preta e sem parallax.
3. Quem somos: "Palavra da Vida não é uma igreja para se frequentar, mas uma família para
   pertencer." Abaixo, três fotos: Palavra (`img/cremos-palavra.jpg`), **Presença** (a mulher
   dançando de vestido azul: `img/cremos-danca.jpg`) e **Família** (a igreja toda de mãos dadas
   em oração: `img/cremos-igreja.jpg`). No celular as três fotos ficam lado a lado
   e passam com o dedo, em vez de uma embaixo da outra.
4. **Nossos pastores** (Pr. Rodrigo, Pra. Luciana e Pr. Carlos), com setas e as fotos
   pequenas embaixo para trocar, e o botão do Instagram de cada um (@rodrigogoveia_,
   @pra.lucianagoveia e @carlos.goncalves01).
5. **MPV Business**: chamada para o catálogo e o cadastro de negócios (fundo claro).
6. **Lista telefônica**: "Precisa de um telefone?", com o botão que abre a lista e os atalhos
   Farmácias, Saúde e Emergência.
7. **Anjos da Guarda** (ação social, `#anjos-da-guarda`): não tem página própria, só esta
   seção. A foto da equipe orando pelas cestas (`img/anjos-guarda.jpg`) cobre a seção, com o
   selo do projeto, "Anjos da Guarda" grande e "A fome não é só no Natal. É o ano todo." no
   meio, e dois botões que abrem o WhatsApp da líder **Cida** ((64) 99223-5084) com a mensagem
   pronta: "Preciso de uma cesta básica" e "Quero doar alimentos". O número também liga direto.
8. **Visitas em casa** (`#visitas`, Thaty Oliveira): só para quem quer receber uma visita em
   casa. O formulário pede nome, telefone, bairro e endereço e o melhor dia, e abre o WhatsApp
   da Thaty com tudo pronto ((64) 99280-1643; também muda no painel, em **Contatos**). Pedido de
   oração não é aqui: é na Intercessão, com a Ariadna.
9. **Venha como você está** (endereço, cultos e "Como chegar").
10. **Acompanhe no Instagram** (faixa de fotos que passa sozinha): as 11 fotos do culto
    enviadas pela igreja, `img/mom-7.jpg` a `img/mom-17.jpg` (4:5, 600x750). Para pôr mais, acrescente a
    foto nas duas listas do `photo-marquee__track` (a segunda, com `aria-hidden`, faz o giro sem fim).

Só essas seções ficam na página inicial. Os ministérios ficam no topo (cartazes) e no menu
"Ministérios"; cada página de ministério tem "← Voltar ao início". "Contato" (no menu) leva
ao rodapé, onde fica "Fale com a gente" (mensagem no Instagram, Instagram e Facebook).
Um botão de WhatsApp sem número abre uma mensagem no Instagram da igreja (hoje todos têm).
**Nenhum pastor tem o WhatsApp no site**; quem atende é a liderança:
H3, Leandro (vice-líder), (64) 98109-4924; Circuito Vida, Sebastião Neto, (64) 99271-8825;
Ágape, Cíntia, (64) 99272-1225; MPV Kids, Andrea, (64) 99255-8742. Os cadastros
do MPV Business vão para o Sebastião.

## Páginas dentro do site
Funcionam pelo endereço com `#` (ex.: `index.html#elas`), sem precisar de outros arquivos HTML:
- `#elas` — Ministério Elas, preto e dourado. O topo é um **carrossel de ponta a ponta**:
  primeiro a Pra. Luciana (a mesma foto em camadas do carrossel da página inicial, com as letras de
  "elas" subindo uma a uma: `img/car-elas-*`; os botões chamam a secretária do Elas,
  Aryane, e o Instagram @elasonline_), depois os **4 encontros**, nesta ordem: Florescer, Restauração, Elas e Filhas do Rei,
  cada um com o próprio cartaz no topo (`img/enc-*.jpg`), a **foto da líder** e as pílulas de
  WhatsApp e Instagram dela (o Instagram de cada líder vai em `data-instagram` do slide;
  vazio, a pílula leva ao @elasonline_). **Sem textos de descrição por cima das fotos**: na
  pastora fica só "Ministério Elas" e os botões; nos encontros, só a líder e os botões (o nome
  do encontro já está no cartaz e continua no código só para leitores de tela). No celular
  cada cartaz aparece inteiro na largura da tela, sem cortar os lados. O cartaz do
  Restauração é quase quadrado: no computador ele aparece inteiro à direita, sobre um fundo
  creme e pêssego nas cores dele. "Ministério Elas" fica todo na mesma letra. Passa
  sozinho, troca pela barrinha, pelas setas ou arrastando, e recomeça pela pastora sempre
  que a página abre. Depois, o vídeo de depoimentos, a explicação do ministério e os
  encontros com a **foto da líder** no topo de cada um (como no Discipulado), um depoimento
  e a líder com telefone e botão de WhatsApp (fotos em `img/lider-*.jpg`). A chamada final
  ("Venha para um encontro") leva ao WhatsApp da secretária do Elas, Aryane
  (64) 9325-5704, para saber que dia tem encontro, e ao Instagram do ministério.
  Líderes: Florescer · Cláudia, Restauração · Ariadna, Elas · Adiliane,
  Filhas do Rei · Micheli. O encontro da Ariadna é o **Encontro Restauração**, com o cartaz
  oficial `img/enc-restauracao.jpg` (título, vaso restaurado com ouro e a frase), recortado
  logo acima dos quadros de data e endereço do cartaz, para não mostrar uma data que já passou.
- `#h3` — Ministério H3: a **logo nova** (letras prateadas com luz vermelha, `img/logo-h3-grande.jpg`)
  é o título da página, e a página usa preto, prata e o vermelho da logo; `img/logo-h3.jpg`
  (quadrada) é o ícone do menu. Vídeo no centro; embaixo, o que é o H3 e os pilares
  Governo, Provisão e Proteção.
- `#discipulado` — Circuito Vida de Discipulado em estilo editorial, nas cores da igreja
  (preto, creme, dourado e roxo do logo). Junta os textos dos dois conjuntos de slides, sem
  deixar nada de fora: no topo, a foto da pregação no Circuito Vida (`img/disc-hero.jpg`)
  de ponta a ponta, escurecida, com o título grande "discipulado" e "transferência de vida" no
  centro. O logo do Circuito Vida (`img/logo-circuito.webp`) fica na chamada final, no menu
  e no cartão da home; depois "O que é?",
  "Qual a origem do discipulado? Onde tudo começou..." (o Pastor Rodrigo orou quase 4 anos;
  Deus mostrou a ele em oração), "Valorize o peso do discipulado em sua vida" (Pastor
  Rodrigo escreveu o discipulado, +1000 livros lidos, 22 anos de caminhada com Deus), faixa
  roxa com Mateus 28:19-20 e o grande mandamento (Mateus 22:37-39), Relacional e
  Educacional, as etapas do circuito (1ª Conexão, 2ª Comunhão e Membresia com o Pastor
  Carlos, 3ª Maturidade Cristã e Descoberta Ministerial: apóstolo, profeta, evangelista,
  pastor e mestre) e o carrossel de discipuladores: Sebastião Neto (líder da Base do
  Discipulado), Adiliaine Carneiro, Aryane, Carol Sales e Marcos Paulo.
- `#intercessao` — Ministério de Intercessão, no mesmo formato das outras páginas, com as
  cores do cartaz (o vermelho dos coletes e o off-white). O topo é igual ao do Discipulado:
  o cartaz da equipe escurecido (`img/int-hero.jpg`, também no celular) com "intercessão" e
  "orai uns pelos outros" no centro. Depois vem a líder **Ariadna** (foto
  `img/lider-ariadna-int.jpg`, (64) 9219-0050, botão de WhatsApp) junto do **formulário de
  pedido de oração**, no formato da seção Visitas da página inicial (o nome é opcional), e o
  versículo de Tiago 5:16. O botão "Enviar para a Ariadna" abre o **WhatsApp dela** com o
  pedido já escrito: nada fica guardado no site e só ela recebe.
- `#telefones` — **Lista telefônica da cidade** (o "Guia da cidade"), para evitar pedidos de
  números no grupo da igreja. Feita para quem tem mais idade: fundo claro, letra grande, botão
  verde **Ligar** em cada contato (e WhatsApp quando existe), os números de emergência (192, 193,
  190) sempre no topo, busca que entende palavras do dia a dia ("remédio", "posto", "gás") e
  botões "A A A" para aumentar a letra. O caminho é sempre o mesmo: área → tipo → contatos, com
  "Voltar" grande (o voltar do celular também funciona). Dá para mandar o link direto de uma
  área, por exemplo `#telefones/saude/farmacias`. Também está no menu ("Telefones"), no rodapé
  e numa chamada na página inicial.
  - **Para atualizar a lista**: pelo painel, em **Telefones da cidade** (corrigir, incluir e
    tirar números). Para mudar muitos de uma vez, abra `guia/contatos.csv` no Excel ou no Google Planilhas
    (separado por ponto e vírgula, em UTF-8), edite e salve no mesmo formato. Cada linha é um
    contato; a coluna `grupo` é a área (copie a grafia de uma que já existe) e `categoria` é o
    tipo. `whatsapp` fica vazio ou com o link `https://wa.me/55DDDNUMERO`.
  - Os contatos vieram de fontes públicas (perfis no mapa, prefeitura, órgãos do governo) em
    dezembro de 2026 e não foram testados um a um. Notas internas como "confirme antes de
    divulgar" não aparecem na página.
- `#agape` — Ministério de Dança Ágape, nas cores da logo (o magenta do fundo, o rosa da
  dançarina e o vinho do canto escuro, com o dourado dos figurinos) e com mais movimento.
  No topo, **só a foto do grupo** (`img/agape-hero.jpg`), inteira e sem letras por cima, para
  não cortar a cabeça de ninguém. Ao rolar, uma fita rosa e dourada se desenha em volta
  da dançarina da logo (`img/agape-danca.webp`). Depois vêm o texto "Quem somos" completo, duas
  fotos que balançam, **o cartaz com a foto dela dançando na igreja** (uma frase só, "Cada passo
  é adoração", em letra de cartaz rosa; os braços dela passam na frente das letras: `img/agape-cartaz.jpg`
  é a foto e `img/agape-cartaz-frente.webp` é só ela recortada; no celular a frase fica acima das mãos), a faixa "Não
  buscamos aplausos…" e o fechamento com a logo (`img/logo-agape.jpg`). Os movimentos ficam em
  `js/agape.js`; quem pede menos movimento no celular vê tudo parado. Instagram:
  @agapeonline__. Líder: **Cíntia**, (64) 99272-1225 (`data-whatsapp` no começo da página).
- `#intense` — Intense (adolescentes e jovens), na pegada do Discipulado mas com as cores do
  Intense (preto, roxo, creme e verde-menta do raio): a arte do slide na abertura, vídeo
  horizontal (16:9) logo abaixo, "O que é o Intense?", faixa roxa "a força e a voz do presente",
  os três encontros, o Voltz na Calçada e os cinco pilares. Instagram: @intenseonline_.
  Líder: **Brener**, (64) 99281-7974: o botão "Falar com o Brener" no fim da página abre o
  WhatsApp dele com a mensagem pronta, e o número embaixo liga direto.
  **Modo cinema:** ao tocar em "Assistir", a página escurece, as bordas ganham vinheta e o
  vídeo sai da tela pequena para o centro, já com som. Controles discretos (pausar, linha do
  tempo, som, tela cheia) somem sozinhos depois de alguns segundos. Fecha com "Fechar", Esc,
  toque fora do vídeo, o botão voltar do celular ou quando o vídeo termina.
  **Vídeo:** `video/intense.mp4` (MP4 H.264, 1920x1080, ~12 MB) com a capa
  `img/poster-intense.jpg`. Para trocar, mantenha os dois nomes. Sem a capa, o espaço do
  vídeo fica escondido.
- `#kids` — MPV Kids (ministério infantil), fundo creme com as cores da logo (roxo, laranja,
  verde, azul, vermelho e amarelo) e letras arredondadas (Baloo 2 e Nunito). Abertura com o
  "MPV KIDS" colorido (as letras pulam ao abrir a página), o lema "Recebendo crianças como se
  estivéssemos recebendo Jesus!" num balão, duas polaroides em leque com a logo; duas fitas
  coloridas cruzadas correndo em sentidos opostos ("cantar, dançar, brincar…" e o lema);
  "Pequenos adoradores": seis fotos do palco como adesivos, cada uma com a sua palavra
  (adorar, cantar, dançar, tocar, louvar, falar de Jesus); vídeo do Dia das Crianças numa "TV"
  com o mesmo **modo cinema** do Intense; faixa azul com uma frase do vídeo; "vista, amada e
  importante"; turmas e horários (Primário 3 e 4 anos, Kids 5 a 7, Juvenil 8 a 10; quinta
  19h30–21h15 devocional com o Juvenil e domingo 19h30–21h15 culto infantil para as três
  turmas); a equipe ("Tios e tias que cuidam com amor") com balões flutuando; varal de
  fotos balançando (no celular, desliza para o lado); Mateus 18:5 e chamada final.
  Instagram: @mpvkidsonline.
  **Vídeo:** `video/kids.mp4` (1280x720, ~12 MB) com a capa `img/poster-kids.jpg`.
  **Fotos:** `img/kids-hero.jpg` e `img/kids-1.jpg` a `kids-6.jpg` (tiradas do vídeo), as do
  palco `img/kids-palco-*.jpg` e a da equipe `img/kids-equipe.jpg` (ficam fora do git, como
  as fotos do culto). Logo: `img/logo-kids.webp`.
  Líder: **Andrea**, (64) 99255-8742 (`data-whatsapp` no topo da seção).
- `#business` — MPV Business com a identidade da igreja, fundo claro e letras maiores:
  catálogo com busca e categorias e o **cadastro de profissionais em etapas** (uma pergunta
  por vez, barra de progresso, revisão antes de enviar). O cadastro usa três bibliotecas
  externas, carregadas do jsDelivr em versões fixas:
  - **Tom Select 2.4.3** — caixa de categorias (escolher da lista ou digitar uma nova);
  - **IMask 7.6.1** — máscara do WhatsApp `(64) 9 0000-0000`;
  - **Just-validate 4.3.0** — mensagens de erro em português em cada pergunta.
  Se alguma não carregar, o formulário continua funcionando com a validação do navegador.
  Logo abaixo fica o **Mural de anúncios** (`#anuncios`) e o formulário para anunciar
  (`#anunciar`). Veja a seção "Mural de anúncios" abaixo.
  **Ninguém publica sozinho:** os pastores liberam no painel (veja "Painel dos pastores").

## Site leve
- **Abertura em fila** (`js/main.js`): primeiro chega o que aparece na tela; depois os outros
  slides do carrossel; por último os logos do menu e as fotos das outras páginas, marcadas com
  `data-depois`. Quem abre o menu ou troca o slide antes disso não espera a fila.
- **Logos em WebP sem perda** (`img/logo-*.webp`, `img/agape-danca.webp`): os mesmos pixels dos
  PNG, que continuam no projeto como originais.
- **Pacote para publicar:** `ferramentas/empacotar.py` junta o site completo (inclusive as fotos
  e os vídeos que não ficam no git), deixa de fora o que nenhuma página usa, comprime JPG e PNG
  **sem perda** (só troca se cada pixel ficar idêntico), tira comentários e espaços do CSS, do JS
  e do HTML e gera o zip. Os vídeos vão byte a byte iguais.

## Página do Intense (pedidos do Brener, dezembro de 2026)
- **Lema:** "Jovens ao extremo!", no slide da página inicial e no topo da página. O topo agora é a
  mesma arte do slide com texto escrito no `index.html` (antes a frase fazia parte da imagem).
- **Encontros:** um palco com Encontro Intense, Ativação e Intense Teens (11 a 14 anos); veja "Palco dos encontros" abaixo.
- **Voltz na Calçada** (`.ivoltz`): a cada 15 dias, aos sábados, às 18h30, na calçada da igreja. Nome gigante atrás e,
  na frente, o varal com nove fotos do culto (`img/lid-varal-1..9.webp`, `.ivaral`).
- **O que nos move:** adoração, comunhão, evangelismo, serviço e discipulado.
- **Falta receber:** dia e lugar do Ativação e do Teens, e a logo nova. Não há vídeo dos encontros, só foto.

### Palco dos encontros (líderes no meio)

Em "conheça os nossos encontros" há um palco só (`.ilid`, `data-ilid`). O palco não se mexe: ao tocar na seta, na aba ou
arrastar, mudam a cor, o nome gigante (atrás), os líderes (no meio) e a faixa (na frente).

- Cada encontro é um `article.ilid__slide` com `data-cor` (`roxo`, `creme` ou `menta`) e, embaixo, um `.ilid__info` na mesma ordem.
- A faixa é escrita sozinha com o nome que está no `h3` do slide.
- **Fotos dos líderes:** `img/lid-intense.webp` (camiseta preta do Intense), `img/lid-ativacao.webp` (camiseta roxa) e
  `img/lid-teens.webp` (camiseta marrom), cada uma com a versão `-m` para celular. O Teens tem também o selo "de 11 a 14 anos".
- **Pílula "Líderes" (`.ilid__lid`):** abre os contatos de cada encontro. Intense: Brener e Cíntia; Ativação: Elias e
  Yamwni; Teens: Ricardo e Iane. Quem ainda não tem número (`data-whatsapp` vazio) cai no WhatsApp do Brener com o recado do
  `data-wa-sobe` e aparece no painel, em Contatos, na lista "Falta o WhatsApp"; é só preencher lá ou no `index.html`.
- **Turma de cada encontro:** `img/lid-turma-intense|ativacao|teens.webp`, ao lado do texto. Na do Intense, a placa com o
  endereço da casa foi coberta.
- As fotos `img/lid-*` não vão para o repositório, que é público.
- O rosto das pessoas não foi alterado: só o fundo saiu e o risco da coroa mudou de amarelo para creme.

## Foto do link no WhatsApp
`img/link-whatsapp.jpg` (1200 x 630, uns 90 KB, fora do git porque tem gente do culto na foto) e as
etiquetas `og:` no começo do `index.html`. O endereço da imagem precisa ser completo; se o site mudar
de endereço, troque também ali. O que importa fica no quadrado do meio, porque o WhatsApp às vezes
corta a foto em quadrado. Ele guarda a foto antiga de cada link por um tempo.

## Publicar
- **Cloudflare Pages: o site no ar é https://palavra-da-vida.pages.dev** (projeto `palavra-da-vida`, já
  liberado no login do painel): no projeto, **Create deployment** → Production → arrastar a **pasta** já descompactada (o zip inteiro passa do limite de 25 MB por arquivo).
- **Netlify** (site "palavra-da-vida", https://palavra-da-vida.netlify.app): dá para arrastar o
  zip em **Deploys** ou publicar pela API. No plano grátis cada publicação gasta 15 dos 300
  créditos do mês, então vale juntar as mudanças antes de publicar.

## Painel dos pastores (`#painel`)
Endereço: **https://palavra-da-vida.pages.dev/#painel** (sem botão nem link no site). Um
painel só, para o Sebastião, a Pra. Luciana, o Pr. Rodrigo, o Pr. Carlos e quem mais for
convidado. Cada um entra com o próprio e-mail e senha, e **todos mexem no site inteiro**:
- **Editar o site:** escolhe a página, ela abre do jeito que todo mundo vê, e é só tocar no
  que quer mudar: texto, foto, vídeo (MP4 até 20 MB), para onde o botão leva, WhatsApp,
  Instagram e a mensagem pronta. Também dá para esconder um texto, um cartão, uma foto do
  carrossel ou uma parte inteira, e **repetir um cartão** para incluir mais um (líder,
  encontro, horário). Há uma busca por palavra, que alcança inclusive as perguntas dos
  formulários em etapas.
- **Negócios:** libera, recusa, renova e tira do site os cadastros e anúncios do MPV Business.
- **Contatos:** WhatsApp e Instagram de cada ministério; o número novo vale em todos os
  botões daquela pessoa. O que falta preencher aparece primeiro.
- **Fotos do Instagram:** põe, tira e muda a ordem das fotos do carrossel do fim da página.
- **Telefones da cidade:** corrige, inclui e tira números da lista telefônica.
- **Últimas mudanças:** quem mudou o quê e quando, com **Desfazer** (guardado por 1 ano).
- **Quem tem acesso:** convida um pastor pelo nome e manda o link pelo WhatsApp (funciona uma
  vez e vale 7 dias); a pessoa cria a própria senha. O mesmo lugar gera link de senha nova
  para quem esqueceu e tira o acesso de alguém na hora.

Tudo o que é salvo **aparece no site na hora**, sem publicar de novo.

**Como funciona:** o `index.html` é o original. O que os pastores mudam fica no banco do
Supabase (tabela `site_conteudo`; fotos e vídeos no espaço `site` do Storage), e o
`js/conteudo.js` coloca por cima do original quando a página abre. Se o banco não responder,
o site abre com a última cópia guardada no aparelho ou com o original.
**Atenção ao mexer direto no `index.html`:** a chave de cada texto sai do próprio texto
original. Se você mudar no arquivo um texto que um pastor já tinha mudado no painel, a
mudança dele deixa de valer. Trocar o arquivo de uma foto com o mesmo nome não tem esse
problema. Colocar ou tirar blocos com a mesma classe pode deslocar o que foi escondido ou
repetido naquela página: confira depois.

**Proteções:** ninguém cria conta sem convite; só quem está em `painel_pastores` grava, e o
banco confere isso em cada pedido (não é só a tela); o site do visitante só lê o que já é
público; nada do banco entra como HTML, só como texto; a chave que está no site é a pública.

**Montar num projeto novo do Supabase:** no SQL Editor, rode `supabase/painel.sql` e depois
`supabase/mpv-business.sql`; desligue "Allow new users to sign up" em Authentication; troque
`url` e `chave` no começo do `index.html` (`window.SITE_BANCO`, e o endereço do
`preconnect`), sempre com a chave **publishable**, nunca a **secret**; e crie o primeiro
convite como está explicado no fim do `painel.sql`.

## MPV Business: como o pedido vira anúncio
O cadastro de negócio e o anúncio do mural vão para o banco e entram como **aguardando**: só
aparecem no site quando um pastor libera no painel, em **Negócios**. O que é liberado aparece
no catálogo e no mural na hora, junto com o que estiver em `js/negocios.js` e
`js/anuncios.js` (os exemplos somem assim que entrar o primeiro de verdade). Os anúncios saem
sozinhos depois de 30 dias. Todo dia 1 o banco apaga os recusados com mais de 30 dias e os
anúncios vencidos há mais de 30 dias. Cada WhatsApp pode ter até 2 cadastros aguardando e até
3 anúncios no ar ou aguardando.
**Enquanto nenhum pastor tiver criado a conta**, os formulários abrem o WhatsApp do
Sebastião; quando o primeiro entra, passam a usar o banco sozinhos (contas de teste não contam).
Se o banco falhar, a pessoa recebe um botão para mandar pelo WhatsApp.
Anúncios pelo banco ainda não têm foto (aparece o ícone do tipo de anúncio).

## Mural de anúncios
Espaço para os membros anunciarem produtos e objetos: venda, doação, troca, aluguel ou
"procuro". Serviços e negócios continuam no catálogo.
- **Regras (aparecem na página):** a Pra. Luciana ou o Sebastião liberam antes de entrar; cada anúncio fica
  **30 dias** no mural e sai sozinho; pode ser renovado por mais 30 dias uma vez; até 3
  anúncios por pessoa; cada anúncio tem um código (A-001, A-002…).
- **Como entra:** o membro preenche o formulário em etapas e o anúncio vai para o
  painel dos pastores, em **Negócios**. Anúncio com foto ainda é feito à mão em
  `js/anuncios.js` (com a foto em `img/anuncios/`).
- **Como sai:** sozinho depois de 30 dias (o site compara a data com o dia de hoje), ou
  antes, quando o membro toca em **"Já vendi · tirar do mural"**: isso abre o WhatsApp do
  Sebastião (`data-whatsapp` da seção `#business`) com o código do anúncio, e um pastor toca em
  **Tirar do site** no painel (ou apaga o bloco em `js/anuncios.js`, se o anúncio foi feito à mão).
- O prazo fica em `window.MPV_ANUNCIOS_DIAS` no começo de `js/anuncios.js`.
- Os 5 anúncios de lá são **exemplos** (etiqueta "Exemplo"); apague quando entrarem os reais.

## Para preencher
O jeito mais fácil é pelo painel, em **Contatos** (os que faltam aparecem primeiro). No arquivo:
- **Instagram e WhatsApp**: atributos `data-instagram="usuario"` e
  `data-whatsapp="5564999999999"` no bloco `page__cta` de cada
  página de ministério, na seção `#business` (coordenação) e na `#visitas` (Thaty).
  Vazios, o Instagram leva ao perfil da igreja e o WhatsApp leva a um formulário do site.
- **WhatsApp do MPV Business** (`data-whatsapp` da seção `#business`): é o do Sebastião, que
  confere os pedidos, e vale para os cadastros, os anúncios e o "Já vendi".
- **Negócios do catálogo**: em `js/negocios.js`. Os 8 que estão lá são **exemplos** (aparecem
  com a etiqueta "Exemplo"); troque pelos cadastros reais.
- **Formulários**: com o WhatsApp preenchido (`data-whatsapp` da seção `#business` e da
  `#visitas`), o cadastro e o de Visitas em casa abrem o WhatsApp com a mensagem pronta. Para receber
  por e-mail, preencha `data-endpoint` no `<form>` (Formspree).
- **Facebook**: troque `https://www.facebook.com/` pelo link da página da igreja.

## Para revisar
- Textos dos encontros do Elas, dos pilares do H3, do Circuito Vida e do MPV Business são
  sugestões; ajuste com a descrição real de cada um.
- Fotos dos ministérios no carrossel são do culto (Drive) e ilustram.

## Estrutura
```
index.html
css/style.css      cores e fontes no topo (:root)
js/main.js         cabeçalho, menu, páginas, carrosséis, vídeos, catálogo e formulários
js/negocios.js     lista de negócios do MPV Business
js/anuncios.js     anúncios do mural (30 dias cada)
js/agape.js        movimentos da página do Ágape (letras, fita e fotos)
js/guia.js         lista telefônica (#telefones): áreas, busca, botão Ligar, tamanho da letra
guia/contatos.csv  os contatos da lista telefônica (abra no Excel ou Google Planilhas)
js/conteudo.js     lê o que os pastores mudaram e coloca por cima do original, antes das animações
js/painel.js       painel dos pastores (#painel) e a edição em cima do site; só carrega para eles
css/painel.css     visual do painel
js/intercessao.js  pedido de oração: abre o WhatsApp da Ariadna com o texto pronto
js/mpv-business.js envio de cadastros e anúncios para o banco e leitura dos liberados
supabase/          painel.sql e mpv-business.sql: tabelas e regras do banco (não vão no zip)
img/               fotos, logos (igreja, Elas, H3, Intense, MPV Kids), favicon
video/             vídeos do Elas, do H3, do Intense e do MPV Kids (fora do git por serem grandes; ficam no zip)
```
