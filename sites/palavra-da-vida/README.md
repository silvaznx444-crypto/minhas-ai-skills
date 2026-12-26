# Site — Palavra da Vida

Site de página única da igreja Palavra da Vida (Santa Helena de Goiás – GO).
HTML, CSS e JS puros: abra `index.html` no navegador ou publique a pasta em qualquer
hospedagem estática (GitHub Pages, Netlify, Vercel, Hostinger…).

## Visual
- **Fundo preto**, como as paredes da igreja, texto creme, e o **dourado e o roxo do logo** como acentos.
- Logo colorido original no cabeçalho e no rodapé (`img/logo-cor.png`).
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
  do próprio `img/logo-cor.png`, guardados no `index.html` (no `<svg class="loader__draw">`);
  se o logo mudar, os contornos precisam ser refeitos. Com "reduzir movimento" o logo já
  aparece pronto.
- Movimento: o cabeçalho some enquanto a página rola e volta quando para (ou ao encostar o
  mouse no topo). As informações entram ao aparecer na tela: **títulos palavra por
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
   Ao rolar para baixo, ele se recolhe dos lados para o centro; quando a rolagem para, fica
   só o ícone da igreja. Tocar no ícone abre o cabeçalho de novo.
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
   - **H3** (`img/car-topo-h3.jpg`, o Pr. Rodrigo pregando): **"HOMENS" atrás dele**, na letra de
     cartaz do Ágape (Archivo pesada), com "Ministério H3 de homens" e "Be a man".
   - **Elas** (`img/car-topo-elas.jpg`, a Pra. Luciana): "elas" em Bodoni Moda na frente dela,
     como na arte, com "Ministério de mulheres" e "4 encontros com a Pra. Luciana".
   As pessoas ficam na frente das letras porque cada foto tem uma cópia só com a pessoa
   recortada (`img/car-topo-disc-frente.webp` e `img/car-topo-h3-frente.webp`), que precisa ser
   da mesma foto. Cada foto tem, **no centro, um botão em pílula** na cor do ministério
   ("Conhecer o Intense", "Conhecer o Circuito Vida", "Conhecer o H3", "Conhecer o Elas") que
   leva à página dele, e há **setinhas no meio dos lados** (esquerda e direita) para trocar de
   foto; no celular também dá para arrastar. Tocar no cartaz também abre a página do ministério. O topo tem o formato das fotos
   no computador (largo) e fica em pé (4:5) no celular, com as palavras reorganizadas; ele
   rola junto com a página, sem faixa preta e sem parallax.
3. Quem somos: "Palavra da Vida não é uma igreja para se frequentar, mas uma família para
   pertencer." Abaixo, três fotos: Palavra, Presença e **Família** (a igreja toda em oração,
   de mãos levantadas: `img/cremos-familia.jpg`). No celular as três fotos ficam lado a lado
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
   da Thaty com tudo pronto. Pedido de oração não é aqui: é na Intercessão, com a Ariadna.
9. **Venha como você está** (endereço, cultos e "Como chegar").
10. **Acompanhe no Instagram** (faixa de fotos).

Só essas seções ficam na página inicial. Os ministérios ficam no topo (cartazes) e no menu
"Ministérios"; cada página de ministério tem "← Voltar ao início". "Contato" (no menu) leva
ao rodapé, onde fica "Fale com a gente" (mensagem no Instagram, Instagram e Facebook).
Os botões de WhatsApp de ministérios ainda sem número abrem uma mensagem no Instagram da igreja.

## Páginas dentro do site
Funcionam pelo endereço com `#` (ex.: `index.html#elas`), sem precisar de outros arquivos HTML:
- `#elas` — Ministério Elas, preto e dourado. O topo é um **carrossel de ponta a ponta**:
  primeiro a Pra. Luciana (foto de fundo escuro com "elas" atrás: `img/hero-elas.jpg` é a foto
  deitada, 16:9, para o computador, e `img/hero-elas-m.jpg` a foto em pé para o celular; WhatsApp da pastora e Instagram
  @elasonline_), depois os **4 encontros**, nesta ordem: Florescer, Restauração, Elas e Filhas do Rei,
  cada um com o próprio cartaz preenchendo o topo (`img/enc-*.jpg`), a descrição, a líder e
  as pílulas de WhatsApp e Instagram dela (o Instagram de cada líder vai em
  `data-instagram` do slide; vazio, a pílula leva ao @elasonline_). O texto da pastora é
  "O Ministério Elas é uma família de mulheres onde Deus cura feridas, liberta, restaura vidas
  e levanta mulheres para viverem o Seu propósito! Somos mulheres cuidando de mulheres! ❤️"
  (no celular ele começa sempre abaixo do rosto dela). "Ministério Elas" fica
  todo na mesma letra (sem a letra de assinatura) e o texto de descrição é claro, com sombra,
  para ler bem até sobre foto de fundo preto. Passa
  sozinho, troca pela barrinha, pelas setas ou arrastando, e recomeça pela pastora sempre
  que a página abre. Depois, o vídeo de depoimentos, a explicação do ministério e os
  encontros com a **foto da líder** no topo de cada um (como no Discipulado), um depoimento
  e a líder com telefone e botão de WhatsApp (fotos em `img/lider-*.jpg`). A chamada final
  ("Venha para um encontro") leva ao WhatsApp da secretária do Elas, Aryane
  (64) 9325-5704, para saber que dia tem encontro, e ao Instagram do ministério.
  Líderes: Florescer · Cláudia, Restauração · Ariadna, Elas · Adiliane,
  Filhas do Rei · Micheli. O encontro da Ariadna é o **Encontro Restauração**, com o cartaz
  oficial `img/enc-restauracao.jpg` (o vaso restaurado com ouro), recortado acima dos quadros de
  data e endereço do cartaz, para não mostrar uma data que já passou.
- `#h3` — Ministério H3: título e vídeo no centro; embaixo, o que é o H3 e os pilares
  Governo, Provisão e Proteção. Preto e branco.
- `#discipulado` — Circuito Vida de Discipulado em estilo editorial, nas cores da igreja
  (preto, creme, dourado e roxo do logo). Junta os textos dos dois conjuntos de slides, sem
  deixar nada de fora: no topo, a foto da pregação no Circuito Vida (`img/disc-hero.jpg`)
  de ponta a ponta, escurecida, com o título grande "discipulado" e "transferência de vida" no
  centro. O logo do Circuito Vida (`img/logo-circuito.png`) fica na chamada final, no menu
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
  pedido de oração**, no formato da seção Visitas da página inicial (nome e WhatsApp são
  opcionais), e o versículo de Tiago 5:16. Os pedidos **não aparecem no site para ninguém**:
  - **Agora (banco ainda não ligado):** o botão "Enviar para a Ariadna" abre o WhatsApp dela
    com o pedido já escrito (nome e WhatsApp da pessoa, se ela preencher). Só a Ariadna recebe.
  - **Com o banco ligado:** o pedido vai para o banco de dados e só a Ariadna lê, na
    **Área da Ariadna**, uma página particular sem botão nem link no site: o endereço é
    `.../#area-ariadna`, e só ela recebe. Mesmo quem descobrir o endereço não vê nada sem o
    e-mail e a senha dela, porque o banco só entrega os pedidos para a conta dela. Lá ela
    marca "Oração feita", apaga e chama no WhatsApp quem deixou o número; a lista recomeça
    toda segunda-feira. Veja "Pedidos de oração" abaixo para ligar.
- `#telefones` — **Lista telefônica da cidade** (o "Guia da cidade"), para evitar pedidos de
  números no grupo da igreja. Feita para quem tem mais idade: fundo claro, letra grande, botão
  verde **Ligar** em cada contato (e WhatsApp quando existe), os números de emergência (192, 193,
  190) sempre no topo, busca que entende palavras do dia a dia ("remédio", "posto", "gás") e
  botões "A A A" para aumentar a letra. O caminho é sempre o mesmo: área → tipo → contatos, com
  "Voltar" grande (o voltar do celular também funciona). Dá para mandar o link direto de uma
  área, por exemplo `#telefones/saude/farmacias`. Também está no menu ("Telefones"), no rodapé
  e numa chamada na página inicial.
  - **Para atualizar a lista**: abra `guia/contatos.csv` no Excel ou no Google Planilhas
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
  da dançarina da logo (`img/agape-danca.png`). Depois vêm o texto "Quem somos" completo, duas
  fotos que balançam, **o cartaz com a foto dela dançando na igreja** (uma frase só, "Cada passo
  é adoração", em letra de cartaz rosa; os braços dela passam na frente das letras: `img/agape-cartaz.jpg`
  é a foto e `img/agape-cartaz-frente.webp` é só ela recortada; no celular a frase fica acima das mãos), a faixa "Não
  buscamos aplausos…" e o fechamento com a logo (`img/logo-agape.jpg`). Os movimentos ficam em
  `js/agape.js`; quem pede menos movimento no celular vê tudo parado. Instagram:
  @agapeonline__. Falta o WhatsApp da liderança: preencha `data-whatsapp` no começo da página
  (até lá, "Fale com a gente" abre uma mensagem no Instagram da igreja).
- `#intense` — Intense (adolescentes e jovens), na pegada do Discipulado mas com as cores do
  Intense (preto, roxo, creme e verde-menta do raio): banner do Intense na abertura, vídeo
  horizontal (16:9) logo abaixo, "O que é?", faixa roxa "a força e a voz do presente",
  Encontro Intense e Culto Voltz, e "adorar / conectar / pertencer". Instagram: @intenseonline_.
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
  as fotos do culto). Logo: `img/logo-kids.png`.
  **Falta:** o WhatsApp da liderança do Kids (`data-whatsapp` no topo da seção; enquanto
  estiver vazio, o botão abre uma mensagem no Instagram da igreja).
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
  **Ninguém publica sozinho:** o cadastro de negócio e o anúncio do mural abrem o WhatsApp da
  **Pra. Luciana** (`data-whatsapp` de cada formulário) com o pedido pronto. Ela confere com o
  **Sebastião** e, quando os dois liberam, o negócio entra em `js/negocios.js` (e o anúncio em
  `js/anuncios.js`) e o site é publicado de novo.

## Pedidos de oração (Intercessão)
Os pedidos ficam num banco de dados gratuito do **Supabase**, nunca no código do site.
O site só consegue **enviar**; só o e-mail da líder consegue **ler**, marcar "oração feita"
e apagar. Toda segunda-feira à 0h (Brasília) os pedidos da semana anterior são apagados.
Enquanto não estiver ligado, o formulário oferece mandar o pedido pelo WhatsApp da líder.

Para ligar (uma vez só):
1. Crie uma conta e um projeto em supabase.com (plano gratuito).
2. Abra **SQL Editor → New query**, cole o arquivo `supabase/intercessao.sql`, troque
   `LIDER@EXEMPLO.COM` pelo e-mail da líder e clique em **Run**.
3. Em **Authentication → Users → Add user → Create new user**, crie a líder com esse
   e-mail e uma senha (marque "Auto Confirm User").
4. Em **Authentication → Sign In / Providers**, desligue "Allow new users to sign up"
   (mesmo ligado, quem não é líder não vê nada; é só mais uma proteção).
5. Em **Project Settings → API**, copie a **Project URL** e a chave pública
   (**anon** ou **publishable**) e cole no topo de `js/intercessao.js` (`url` e `chave`).
   Nunca use a chave **service_role** / **secret** no site.
6. Gere o zip de novo e suba no Cloudflare. Mande só para a Ariadna o link
   `https://SEU-SITE/#area-ariadna` (não existe botão para ele no site). Ela entra com o
   e-mail e a senha e fica conectada naquele aparelho até tocar em "Sair"; vale salvar o link
   na tela inicial do celular dela. Em computador de outra pessoa, ela deve tocar em "Sair".

Outra líder: no SQL Editor, rode
`insert into public.intercessao_lideres (email) values (lower('email@dela.com'));`
e crie o usuário dela no passo 3.

## Mural de anúncios
Espaço para os membros anunciarem produtos e objetos: venda, doação, troca, aluguel ou
"procuro". Serviços e negócios continuam no catálogo.
- **Regras (aparecem na página):** a Pra. Luciana ou o Sebastião liberam antes de entrar; cada anúncio fica
  **30 dias** no mural e sai sozinho; pode ser renovado por mais 30 dias uma vez; até 3
  anúncios por pessoa; cada anúncio tem um código (A-001, A-002…).
- **Como entra:** o membro preenche o formulário em etapas, que abre o WhatsApp da
  Pra. Luciana com o anúncio pronto; a foto vai junto pelo WhatsApp. Depois de liberado, ele é copiado
  anúncio para `js/anuncios.js` (e a foto para `img/anuncios/`) e publica o site de novo.
- **Como sai:** sozinho depois de 30 dias (o site compara a data com o dia de hoje), ou
  antes, quando o membro toca em **"Já vendi · tirar do mural"**: isso abre o WhatsApp da
  Pra. Luciana (`data-whatsapp` da seção `#anuncios`) com o código do anúncio, e o bloco dele é apagado.
- O prazo fica em `window.MPV_ANUNCIOS_DIAS` no começo de `js/anuncios.js`.
- Os 5 anúncios de lá são **exemplos** (etiqueta "Exemplo"); apague quando entrarem os reais.

## Para preencher
- **Instagram e WhatsApp**: atributos `data-instagram="usuario"` e
  `data-whatsapp="5564999999999"` no bloco `page__cta` de cada
  página de ministério, na seção `#business` (coordenação) e na `#visitas` (Thaty).
  Vazios, o Instagram leva ao perfil da igreja e o WhatsApp leva a um formulário do site.
- **WhatsApp da coordenação do MPV Business** (`data-whatsapp` da seção `#business`): é o do
  botão de participar do encontro do MPV Business. Os cadastros, os anúncios e o "Já vendi"
  vão para a Pra. Luciana (`data-whatsapp` dos dois formulários e da seção `#anuncios`).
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
js/intercessao.js  pedidos de oração (envio e Área da Ariadna) e onde colar a chave do Supabase
supabase/          intercessao.sql: tabela e regras do banco dos pedidos (não vai no zip)
img/               fotos, logos (igreja, Elas, H3, Intense, MPV Kids), favicon
video/             vídeos do Elas, do H3, do Intense e do MPV Kids (fora do git por serem grandes; ficam no zip)
```
