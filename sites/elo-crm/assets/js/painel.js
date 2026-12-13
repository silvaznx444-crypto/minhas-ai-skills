/* VOX — painel do criador (protótipo)
   Cadastro → como começar (Instagram ou questionário) → sugestões do assistente → WhatsApp → painel "Hoje".
   Nada vai para servidor: as respostas ficam só neste navegador (exceto a senha, que nunca é guardada). */
{
  const root = document.documentElement;
  const box = document.getElementById('painel');
  if (box) {
    const RM = root.classList.contains('rm') || matchMedia('(prefers-reduced-motion: reduce)').matches;
    const body = box.querySelector('.onb-body'), prog = box.querySelector('.onb-prog');
    const scroller = box.querySelector('.onb-main'), slot = box.querySelector('.kit-slot');
    const KEY = 'elo-painel-v1';

    const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const cap = s => s ? s[0].toUpperCase() + s.slice(1) : s;
    const list = a => a.length < 2 ? (a[0] || '') : a.slice(0, -1).join(', ') + ' e ' + a[a.length - 1];
    const brl = n => 'R$ ' + Number(n || 0).toLocaleString('pt-BR');
    const ICO = {
      arr: '<svg class="ico" aria-hidden="true"><use href="#arr-r"/></svg>',
      back: '<svg class="ico flip" aria-hidden="true"><use href="#arr-r"/></svg>',
      check: '<svg class="ico" aria-hidden="true"><use href="#i-check"/></svg>',
      e: '<svg viewBox="0 0 100 100" aria-hidden="true"><use href="#mark"/></svg>',
      spark: '<svg viewBox="0 0 24 24" aria-hidden="true"><use href="#star"/></svg>',
      pen: '<svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-pen"/></svg>'
    };

    /* ---------- conteúdo ---------- */
    const NICHOS = ['Gastronomia', 'Moda', 'Beleza', 'Fitness', 'Lifestyle', 'Viagem', 'Humor', 'Maternidade', 'Pets', 'Casa e decoração', 'Tecnologia', 'Música'];
    const TONS = ['Humor', 'Sinceridade', 'Leveza', 'Elegância', 'Acolhimento', 'Inspiração', 'Didática', 'Ousadia'];
    const SEGS = ['Até 5 mil', '5 a 20 mil', '20 a 50 mil', '50 a 100 mil', 'Mais de 100 mil'];
    const FORMATOS = ['Reels', 'Stories', 'Fotos', 'TikTok', 'YouTube'];
    const FASES = [['nunca', 'Ainda não fiz'], ['algumas', 'Já fiz algumas'], ['sempre', 'Faço todo mês']];
    const RECEBE = [['dinheiro', 'Dinheiro'], ['permuta', 'Permuta'], ['ambos', 'Os dois']];
    const ALC = [['cidade', 'Minha cidade'], ['regiao', 'Minha região'], ['brasil', 'Todo o Brasil']];
    const ROWS = ['Stories (3 telas)', 'Reels', 'Combo: 1 Reels + 3 stories', 'TikTok'];
    /* ponto de partida do protótipo, por faixa de seguidores; o criador ajusta */
    const PRICE = [[40, 120, 180, 100], [80, 250, 380, 200], [150, 500, 750, 400], [300, 900, 1400, 700], [500, 1600, 2400, 1200]];
    const MARCAS = {
      'Gastronomia': ['Cafeterias', 'Hamburguerias', 'Padarias artesanais', 'Restaurantes novos'],
      'Moda': ['Lojas de roupa', 'Brechós', 'Calçados', 'Óticas'],
      'Beleza': ['Salões', 'Clínicas de estética', 'Barbearias', 'Lojas de cosméticos'],
      'Fitness': ['Academias', 'Studios de pilates', 'Lojas de suplemento', 'Roupas esportivas'],
      'Lifestyle': ['Cafés', 'Lojas de presente', 'Eventos da cidade', 'Floriculturas'],
      'Viagem': ['Pousadas', 'Hotéis', 'Agências de turismo', 'Passeios'],
      'Humor': ['Bares', 'Eventos', 'Lojas de rua', 'Delivery'],
      'Maternidade': ['Lojas infantis', 'Buffets infantis', 'Escolas', 'Clínicas pediátricas'],
      'Pets': ['Pet shops', 'Clínicas veterinárias', 'Banho e tosa', 'Hotéis para pets'],
      'Casa e decoração': ['Lojas de móveis', 'Decoração', 'Imobiliárias', 'Floriculturas'],
      'Tecnologia': ['Lojas de eletrônicos', 'Assistências técnicas', 'Cursos', 'Provedores de internet'],
      'Música': ['Casas de show', 'Bares com música ao vivo', 'Escolas de música', 'Lojas de instrumentos']
    };
    const SEQ = {
      quiz: ['conta', 'inicio', 'nicho', 'cidade', 'ideia', 'numeros', 'marcas', 'analise', 'sugestoes', 'whatsapp', 'hoje'],
      ig: ['conta', 'inicio', 'instagram', 'analise', 'sugestoes', 'whatsapp', 'hoje']
    };

    /* ---------- estado ---------- */
    const fresh = () => ({ v: 1, plan: 'criador', step: 'conta', path: '', nome: '', email: '', senha: '', ig: '', cidade: '', alcance: 'cidade', nichos: [], tons: [], frase: '', seg: '', formatos: [], fase: '', recebe: '', bio: 0, bioTxt: '', precos: null, wpp: '', wppOn: true, wppDone: false });
    const load = () => {
      try { const d = JSON.parse(localStorage.getItem(KEY)); return d && d.v === 1 ? Object.assign(fresh(), d, { senha: '' }) : null; } catch (e) { return null; }
    };
    const save = () => { try { localStorage.setItem(KEY, JSON.stringify(Object.assign({}, S, { senha: '' }))); } catch (e) { /* sem armazenamento: segue sem salvar */ } };
    let S = load() || fresh();
    if (S.step === 'analise') S.step = 'sugestoes';
    if (S.step !== 'conta' && !S.nome) S.step = 'conta';

    const seq = () => SEQ[S.path || 'quiz'];
    const first = () => (S.nome.trim().split(/\s+/)[0] || 'tudo bem');
    const handle = () => {
      const raw = (S.ig || S.nome || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/^@/, '').replace(/[^a-z0-9._]/g, '');
      return raw || 'seunome';
    };
    const segIdx = () => Math.max(0, SEGS.indexOf(S.seg));
    const prices = () => S.precos || PRICE[segIdx()].slice();
    const words = a => list(a.map(x => x.toLowerCase()));
    const ctx = () => {
      const n = words(S.nichos) || 'conteúdo', t = words(S.tons) || 'verdade', c = S.cidade.trim() || 'sua cidade';
      const from = S.alcance === 'brasil' ? 'marcas de todo o Brasil' : S.alcance === 'regiao' ? `marcas da região de ${c}` : `marcas de ${c}`;
      return { n, t, c, from };
    };
    const bios = () => {
      const { n, t, c, from } = ctx();
      return [
        `${cap(n)} em ${c}, com ${t}. Mostro o que vale a pena conhecer, do meu jeito.`,
        `Conteúdo de ${n} feito em ${c}: ${t}, sem enrolação.`,
        `Conecto ${from} a quem confia nas minhas indicações. ${cap(n)}, com ${t}.`
      ];
    };
    const bioNow = () => S.bioTxt || bios()[S.bio] || '';
    const brands = () => [...new Set(S.nichos.flatMap(x => MARCAS[x] || []))].slice(0, 7);
    const planLabel = () => S.plan === 'comeco' ? 'Plano Começo · grátis para sempre' : 'Plano Criador · 14 dias grátis, sem cartão';

    /* ---------- pedaços de HTML ---------- */
    const chip = (label, on, v) => `<button type="button" class="chip" data-v="${esc(v || label)}" aria-pressed="${on}">${esc(label)}</button>`;
    const field = (name, label, type, ac, ph, extra = '') => `<label class="fld"><span class="lb">${label}</span><input name="${name}" type="${type}" autocomplete="${ac}" placeholder="${esc(ph)}" value="${esc(S[name])}" ${extra}></label>`;
    const igField = () => `<label class="fld"><span class="lb">Seu @ no Instagram</span><span class="prefix"><b>@</b><input name="ig" type="text" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="seuperfil" value="${esc(S.ig)}"></span></label>`;
    const cityField = () => field('cidade', 'Sua cidade', 'text', 'address-level2', 'Ex.: Ribeirão Preto');
    const actions = (label = 'Continuar', back = true, extra = '') =>
      `<div class="onb-actions">${back ? `<button type="button" class="obtn obtn-g obtn-sq" data-back aria-label="Voltar">${ICO.back}</button>` : ''}${extra}<button type="submit" class="obtn obtn-p" data-next>${label}${ICO.arr}</button></div>`;
    const kick = txt => `<p class="onb-kick">${txt}</p>`;
    const QUIZ = ['nicho', 'cidade', 'ideia', 'numeros', 'marcas'];
    const stepNo = () => { const i = QUIZ.indexOf(S.step); return i < 0 ? '' : `Pergunta ${i + 1} de ${QUIZ.length}`; };

    const kitHTML = (showPrices = true) => {
      const name = S.nome.trim();
      const ini = name ? name.split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase() : '';
      const tags = [...S.nichos, ...S.formatos.slice(0, 2)];
      const ready = S.nichos.length && S.cidade.trim();
      const pr = S.seg && showPrices ? prices() : null;
      return `<div class="kit">
        <div class="kit-top"><span class="kit-av">${ini ? esc(ini) : ICO.e}</span><div><p class="kit-name">${name ? esc(name) : '<i class="sk"></i>'}</p><p class="kit-meta">@${esc(handle())}${S.cidade.trim() ? ' · ' + esc(S.cidade.trim()) : ''}</p></div></div>
        <p class="kit-bio">${ready ? esc(bioNow()) : '<i class="sk"></i><i class="sk" style="width:72%"></i>'}</p>
        <div class="kit-tags">${tags.length ? tags.map(t => `<span>${esc(t)}</span>`).join('') : '<span class="ph">Seus temas aparecem aqui</span>'}</div>
        ${pr ? `<div class="kit-rows">${ROWS.slice(0, 3).map((r, i) => `<div><span>${r}</span><b>${brl(pr[i])}</b></div>`).join('')}</div>` : ''}
        <p class="kit-cta">Pedir orçamento</p>
        <p class="kit-link">vox.app/${esc(handle())}</p>
      </div>`;
    };

    /* ---------- passos ---------- */
    const STEPS = {
      conta: {
        html: () => `${kick(`<b>${planLabel()}</b> · <button type="button" class="linkish" data-swap>trocar</button>`)}
          <h1 id="onb-title" tabindex="-1">Crie sua conta <em>em um minuto.</em></h1>
          <p class="onb-sub">Depois, um passo a passo rápido monta seu mídia kit, sua bio e sua tabela de preços.</p>
          <div class="onb-fields">
            ${field('nome', 'Seu nome', 'text', 'name', 'Como as marcas te chamam')}
            ${field('email', 'E-mail', 'email', 'email', 'voce@email.com', 'inputmode="email" autocapitalize="none"')}
            <label class="fld"><span class="lb">Senha</span><span class="pw"><input name="senha" type="password" autocomplete="new-password" placeholder="Pelo menos 8 caracteres" value="${esc(S.senha)}"><button type="button" data-pw aria-label="Mostrar senha">Mostrar</button></span></label>
          </div>
          ${actions('Criar conta', false)}`,
        valid: () => S.nome.trim().length > 1 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(S.email.trim()) && S.senha.length >= 8
      },
      inicio: {
        html: () => `<h1 id="onb-title" tabindex="-1">Oi, ${esc(first())}. <em>Vamos montar seu VOX?</em></h1>
          <p class="onb-sub">Escolha como prefere começar. Tudo pode ser ajustado depois.</p>
          <div class="opts">
            <button type="button" class="opt" data-path="ig" aria-pressed="${S.path === 'ig'}"><span class="oi">${ICO.spark}</span><b>Analisar meu Instagram <span class="tag">Mais rápido</span></b><span>O assistente lê seu perfil e sugere bio, temas, tabela de preços e marcas que combinam com você.</span></button>
            <button type="button" class="opt" data-path="quiz" aria-pressed="${S.path === 'quiz'}"><span class="oi">${ICO.pen}</span><b>Contar do meu jeito</b><span>Cinco perguntas rápidas sobre o que você cria e a ideia que quer transmitir.</span></button>
          </div>
          ${actions()}`,
        valid: () => !!S.path
      },
      instagram: {
        html: () => `<h1 id="onb-title" tabindex="-1">Conecte seu <em>Instagram.</em></h1>
          <p class="onb-sub">O assistente olha seu perfil, seus posts e seus números para sugerir o melhor ponto de partida.</p>
          <div class="onb-fields">${igField()}${cityField()}</div>
          <ul class="safe">
            <li>${ICO.check}O VOX só lê. Nunca posta nem manda mensagem por você.</li>
            <li>${ICO.check}Precisa ser conta profissional (Criador ou Comercial), que você ativa em um minuto no próprio Instagram.</li>
            <li>${ICO.check}Dá para desconectar quando quiser.</li>
          </ul>
          ${actions('Conectar e analisar')}`,
        valid: () => S.ig.replace(/^@/, '').trim().length > 1 && S.cidade.trim().length > 1,
        done: () => { /* protótipo: o perfil "lido" vira dados de exemplo */
          if (!S.nichos.length) S.nichos = ['Gastronomia', 'Lifestyle'];
          if (!S.tons.length) S.tons = ['Humor', 'Leveza'];
          if (!S.seg) S.seg = '5 a 20 mil';
          if (!S.formatos.length) S.formatos = ['Reels', 'Stories'];
          if (!S.fase) S.fase = 'algumas';
          if (!S.recebe) S.recebe = 'ambos';
        }
      },
      nicho: {
        html: () => `${kick(stepNo())}<h1 id="onb-title" tabindex="-1">O que você <em>cria?</em></h1>
          <p class="onb-sub">Escolha até três temas. É assim que o VOX entende com quais marcas você combina.</p>
          <div class="chips" data-multi="nichos" data-max="3">${NICHOS.map(n => chip(n, S.nichos.includes(n))).join('')}</div>
          ${actions()}`,
        valid: () => S.nichos.length > 0
      },
      cidade: {
        html: () => `${kick(stepNo())}<h1 id="onb-title" tabindex="-1">De onde você <em>fala?</em></h1>
          <p class="onb-sub">O VOX foi feito para quem trabalha com as marcas da própria cidade.</p>
          <div class="onb-fields">${cityField()}</div>
          <div class="group"><p>Você faz publi para marcas de:</p><div class="chips" data-one="alcance">${ALC.map(([v, l]) => chip(l, S.alcance === v, v)).join('')}</div></div>
          ${actions()}`,
        valid: () => S.cidade.trim().length > 1
      },
      ideia: {
        html: () => `${kick(stepNo())}<h1 id="onb-title" tabindex="-1">Qual ideia você quer <em>transmitir?</em></h1>
          <p class="onb-sub">Escolha até três palavras que descrevem seu jeito. O assistente usa isso para escrever sua bio.</p>
          <div class="chips" data-multi="tons" data-max="3">${TONS.map(n => chip(n, S.tons.includes(n))).join('')}</div>
          <div class="onb-fields"><label class="fld"><span class="lb">Em uma frase: o que você quer que as pessoas sintam? <small>(opcional)</small></span><textarea name="frase" maxlength="160" placeholder="Ex.: Quero que dê vontade de sair de casa e conhecer os lugares da cidade.">${esc(S.frase)}</textarea></label></div>
          ${actions()}`,
        valid: () => S.tons.length > 0
      },
      numeros: {
        html: () => `${kick(stepNo())}<h1 id="onb-title" tabindex="-1">Seus <em>números.</em></h1>
          <p class="onb-sub">Uma estimativa já basta. Isso ajuda a sugerir sua tabela de preços.</p>
          <div class="onb-fields">${igField()}</div>
          <div class="group"><p>Quantos seguidores, mais ou menos?</p><div class="chips" data-one="seg">${SEGS.map(s => chip(s, S.seg === s)).join('')}</div></div>
          <div class="group"><p>O que você costuma postar?</p><div class="chips" data-multi="formatos">${FORMATOS.map(s => chip(s, S.formatos.includes(s))).join('')}</div></div>
          ${actions()}`,
        valid: () => !!S.seg && S.formatos.length > 0
      },
      marcas: {
        html: () => `${kick(stepNo())}<h1 id="onb-title" tabindex="-1">E com marcas, <em>como está hoje?</em></h1>
          <div class="group"><p>Você já faz publi?</p><div class="chips" data-one="fase">${FASES.map(([v, l]) => chip(l, S.fase === v, v)).join('')}</div></div>
          <div class="group"><p>Como você recebe, ou quer receber?</p><div class="chips" data-one="recebe">${RECEBE.map(([v, l]) => chip(l, S.recebe === v, v)).join('')}</div></div>
          ${actions('Ver minhas sugestões')}`,
        valid: () => !!S.fase && !!S.recebe
      },
      analise: {
        html: () => {
          const items = S.path === 'ig'
            ? ['Lendo seu perfil e seus últimos posts', 'Entendendo sobre o que você fala', 'Vendo de onde é o seu público', 'Montando bio, preços e sugestões']
            : ['Lendo suas respostas', 'Escrevendo opções de bio', 'Calculando sua tabela inicial', 'Separando marcas que combinam com você'];
          return `<span class="scan-e">${ICO.e}</span>
            <h1 id="onb-title" tabindex="-1">O assistente está <em>montando seu VOX.</em></h1>
            <ul class="scan">${items.map(t => `<li><i>${ICO.check}</i>${t}</li>`).join('')}</ul>`;
        },
        bind: () => {
          const lis = [...body.querySelectorAll('.scan li')], d = RM ? 260 : 950;
          lis.forEach((li, i) => {
            timers.push(setTimeout(() => { li.classList.add('run'); }, i * d));
            timers.push(setTimeout(() => { li.classList.remove('run'); li.classList.add('ok'); }, i * d + d * 0.85));
          });
          timers.push(setTimeout(() => go('sugestoes'), lis.length * d + 300));
        }
      },
      sugestoes: {
        html: () => {
          const { n, t, c } = ctx(), b = bios(), pr = prices(), ig = S.path === 'ig';
          return `<h1 id="onb-title" tabindex="-1">Suas sugestões <em>estão prontas.</em></h1>
            <p class="onb-sub">Escolha, edite o que quiser e siga. Tudo continua editável no painel.</p>
            <div class="sg">
              ${ig ? `<section class="card"><h2>O que o assistente viu <span class="badge">Exemplo</span></h2>
                <ul class="seen">
                  <li>${ICO.check}<span>Seus Reels sobre lugares da cidade alcançam mais gente que o resto dos seus posts.</span></li>
                  <li>${ICO.check}<span>A maior parte do seu público é de ${esc(c)} e tem entre 18 e 34 anos.</span></li>
                  <li>${ICO.check}<span>Posts de quinta e sexta à noite têm mais interação.</span></li>
                </ul>
                <p class="note">No app, isso sai dos números do seu perfil. Aqui no protótipo são dados de exemplo.</p></section>` : ''}
              <section class="card"><h2>Sua bio</h2><p>Para o mídia kit e para o Instagram.</p>
                <div class="bios">${b.map((x, i) => `<button type="button" class="bio" data-bio="${i}" aria-pressed="${!S.bioTxt && S.bio === i}">${esc(x)}</button>`).join('')}</div>
                <label class="fld"><span class="lb">Ou ajuste do seu jeito</span><textarea name="bioTxt" maxlength="200">${esc(bioNow())}</textarea></label>
              </section>
              <section class="card"><h2>Seu posicionamento</h2>
                <p class="pos">${esc(cap(t))} para falar de ${esc(n)} em ${esc(c)}.</p>
                ${S.frase.trim() ? `<p class="quote">A ideia que você quer passar: “${esc(S.frase.trim())}”</p>` : ''}
              </section>
              <section class="card"><h2>Tabela de preços inicial</h2><p>Ponto de partida pela sua faixa de seguidores (${esc(S.seg || SEGS[0])}).</p>
                <div class="prices">${ROWS.map((r, i) => `<label><span>${r}</span><span class="money">R$ <input type="text" inputmode="numeric" data-price="${i}" value="${pr[i]}" aria-label="Preço de ${esc(r)}"></span></label>`).join('')}</div>
                <p class="note">Valores de partida do protótipo. Você muda quando quiser.</p>
              </section>
              <section class="card"><h2>Marcas que combinam com você</h2><p>${S.alcance === 'brasil' ? 'Tipos de marca para procurar.' : `Tipos de marca para procurar em ${esc(c)}.`}</p>
                <div class="brands">${brands().map(x => `<span>${esc(x)}</span>`).join('')}</div>
              </section>
              ${S.recebe === 'permuta' || S.recebe === 'ambos' ? `<section class="card"><h2>Uma dica sobre permutas</h2><p>Registre cada permuta com um valor estimado. Assim você sabe quanto cada parceria vale de verdade e negocia melhor a próxima.</p></section>` : ''}
            </div>
            <div class="kit-inline">${kitHTML()}</div>
            ${actions('Usar estas sugestões')}`;
        },
        valid: () => true,
        done: () => { S.precos = prices(); }
      },
      whatsapp: {
        html: () => `<h1 id="onb-title" tabindex="-1">Quer o VOX no seu <em>WhatsApp?</em></h1>
          <p class="onb-sub">Você recebe os lembretes de entrega e anota uma publi só mandando mensagem, sem abrir o app.</p>
          <div class="chat" role="img" aria-label="Exemplo de conversa com o VOX no WhatsApp">
            <p class="msg elo">Amanhã, 18h: Reels do Café Aurora. Quando postar, me manda o link que eu marco como entregue.<small>VOX · 17:02</small></p>
            <p class="msg me">anota: Ótica Vista, 1 reels + 3 stories, R$ 1.500, posta dia 20<small>17:05</small></p>
            <p class="msg elo">Pronto! Criei a publi da Ótica Vista (R$ 1.500) com entrega no dia 20. Quer que eu prepare o contrato?<small>VOX · 17:05</small></p>
          </div>
          <p class="chat-note">Conversa de exemplo.</p>
          <div class="onb-fields"><label class="fld"><span class="lb">Seu WhatsApp</span><span class="prefix wide"><b>+55</b><input name="wpp" type="tel" inputmode="tel" autocomplete="tel-national" placeholder="(16) 99999-9999" value="${esc(S.wpp)}"></span></label></div>
          <label class="check"><input type="checkbox" name="wppOn" ${S.wppOn ? 'checked' : ''}><span>Quero receber lembretes e o resumo da semana pelo WhatsApp. Dá para desligar quando quiser.</span></label>
          ${actions('Ativar', true, '<button type="button" class="obtn obtn-g" data-skip>Agora não</button>')}`,
        valid: () => S.wpp.replace(/\D/g, '').length >= 10 && S.wppOn,
        done: () => { S.wppDone = true; }
      },
      hoje: {
        html: () => {
          const h = new Date().getHours(), oi = h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite';
          return `<span class="pill">${planLabel()}</span>
            <h1 id="onb-title" tabindex="-1">${oi}, ${esc(first())}. <em>Seu VOX está pronto.</em></h1>
            <p class="onb-sub">Este é o seu painel. Comece pelos próximos passos.</p>
            <div class="sg">
              <section class="card"><h2>Primeiros passos</h2>
                <ul class="todo">
                  <li class="ok"><i>${ICO.check}</i><span>Conta criada</span></li>
                  <li class="ok"><i>${ICO.check}</i><span>Mídia kit pronto<small>vox.app/${esc(handle())}</small></span><button type="button" class="mini" data-copy>Copiar link</button></li>
                  <li class="ok"><i>${ICO.check}</i><span>Bio e tabela de preços definidas</span><button type="button" class="mini" data-go="sugestoes">Editar</button></li>
                  <li class="${S.wppDone ? 'ok' : ''}"><i>${ICO.check}</i><span>${S.wppDone ? 'Lembretes no WhatsApp ativos' : 'Lembretes no WhatsApp'}${S.wppDone ? `<small>+55 ${esc(S.wpp)}</small>` : '<small>Desligados</small>'}</span>${S.wppDone ? '' : '<button type="button" class="mini" data-go="whatsapp">Ativar</button>'}</li>
                  <li><i>${ICO.check}</i><span>Cadastrar a primeira marca<small>Próximo passo</small></span></li>
                </ul>
              </section>
              <div class="stats">
                <div class="stat"><span>Entregas da semana</span><b>0</b></div>
                <div class="stat"><span>A receber</span><b>R$ 0</b></div>
                <div class="stat"><span>Propostas abertas</span><b>0</b></div>
              </div>
            </div>
            <div class="kit-inline">${kitHTML()}</div>
            <div class="onb-actions end"><button type="button" class="obtn obtn-g" data-reset>Refazer o passo a passo</button><button type="button" class="obtn obtn-p" data-close>Voltar ao site</button></div>`;
        }
      }
    };

    /* ---------- render ---------- */
    let timers = [];
    const clearTimers = () => { timers.forEach(clearTimeout); timers = []; };
    const validate = () => {
      const st = STEPS[S.step], btn = body.querySelector('[data-next]');
      if (btn && st.valid) btn.disabled = !st.valid();
    };
    const progress = () => {
      const s = seq().filter(x => x !== 'hoje'), i = s.indexOf(S.step);
      prog.style.visibility = S.step === 'hoje' ? 'hidden' : '';
      if (prog.children.length !== s.length) prog.innerHTML = s.map(() => '<i></i>').join('');
      [...prog.children].forEach((el, k) => el.classList.toggle('on', k <= i));
    };
    const side = box.querySelector('.onb-side-txt');
    const SIDE = {
      monta: '<h2>Seu mídia kit se monta <em>enquanto você responde.</em></h2><p>No fim, ele ganha um link próprio para colocar na bio e mandar para as marcas.</p>',
      pronto: '<h2>Seu mídia kit <em>está no ar.</em></h2><p>Coloque o link na bio do Instagram. Quando uma marca pede orçamento por ele, o pedido cai direto no seu painel.</p>'
    };
    const kit = () => {
      if (slot) slot.innerHTML = kitHTML();
      body.querySelectorAll('.kit-inline').forEach(k => { k.innerHTML = kitHTML(); });
    };
    const viewFromHash = () => location.hash.replace(/^#painel-?/, '') || 'hoje';
    const API = {
      state: () => S, kitHTML: x => kitHTML(x), handle: () => handle(), bioNow: () => bioNow(), prices: () => prices(),
      toast: m => toast(m), set: o => { Object.assign(S, o); save(); }, close: () => close(),
      redo: () => { S.step = 'inicio'; save(); render(); }
    };
    const render = () => {
      clearTimers();
      if (S.step === 'hoje' && window.ELOApp) {
        body.innerHTML = '';
        box.classList.add('is-app');
        window.ELOApp.show(viewFromHash(), API);
        return;
      }
      box.classList.remove('is-app');
      if (window.ELOApp) window.ELOApp.hide();
      const st = STEPS[S.step] || STEPS.conta;
      body.innerHTML = `<form class="onb-step" novalidate>${st.html()}</form>`;
      if (side) side.innerHTML = SIDE[S.step === 'hoje' ? 'pronto' : 'monta'];
      progress(); kit(); validate();
      if (st.bind) st.bind();
      scroller.scrollTop = 0;
      const h = body.querySelector('h1');
      if (h) h.focus({ preventScroll: true });
    };
    const go = step => { S.step = step; save(); render(); };
    const next = () => {
      const st = STEPS[S.step];
      if (st.valid && !st.valid()) return;
      if (st.done) st.done();
      const s = seq(), i = s.indexOf(S.step);
      go(s[Math.min(i + 1, s.length - 1)]);
    };
    const back = () => {
      const s = seq(), i = s.indexOf(S.step);
      let j = i - 1;
      if (s[j] === 'analise') j--;
      if (j >= 0) go(s[j]);
    };

    /* ---------- eventos ---------- */
    const toast = (() => {
      let el, t;
      return msg => {
        if (!el) { el = document.createElement('div'); el.className = 'toast'; el.setAttribute('role', 'status'); box.append(el); }
        el.textContent = msg; el.classList.add('on');
        clearTimeout(t); t = setTimeout(() => el.classList.remove('on'), 2200);
      };
    })();
    const maskPhone = v => {
      const d = v.replace(/\D/g, '').slice(0, 11);
      if (d.length <= 2) return d.length ? `(${d}` : '';
      if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
      if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
      return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
    };

    body.addEventListener('submit', e => { e.preventDefault(); next(); });
    body.addEventListener('input', e => {
      const t = e.target;
      if (t.dataset.price !== undefined) {
        const p = prices(); p[+t.dataset.price] = +(t.value.replace(/\D/g, '') || 0); S.precos = p;
        t.value = t.value.replace(/\D/g, '');
      } else if (t.name === 'wppOn') S.wppOn = t.checked;
      else if (t.name === 'wpp') { t.value = maskPhone(t.value); S.wpp = t.value; }
      else if (t.name === 'bioTxt') {
        S.bioTxt = t.value;
        body.querySelectorAll('.bio').forEach(b => b.setAttribute('aria-pressed', 'false'));
      } else if (t.name in S) S[t.name] = t.value;
      else return;
      if (t.name !== 'senha') save();
      validate(); kit();
    });
    body.addEventListener('change', e => { if (e.target.name === 'wppOn') { S.wppOn = e.target.checked; save(); validate(); } });
    body.addEventListener('click', e => {
      const t = e.target.closest('button');
      if (!t) return;
      const multi = t.closest('[data-multi]'), one = t.closest('[data-one]');
      if (t.classList.contains('chip') && multi) {
        const key = multi.dataset.multi, max = +multi.dataset.max || 99, v = t.dataset.v, a = S[key];
        const i = a.indexOf(v);
        if (i >= 0) a.splice(i, 1);
        else if (a.length < max) a.push(v);
        else { toast(`Escolha até ${max}.`); return; }
        t.setAttribute('aria-pressed', String(a.includes(v)));
        if (key === 'nichos' || key === 'tons') { S.bioTxt = ''; }
        save(); validate(); kit(); return;
      }
      if (t.classList.contains('chip') && one) {
        S[one.dataset.one] = t.dataset.v;
        one.querySelectorAll('.chip').forEach(c => c.setAttribute('aria-pressed', String(c === t)));
        if (one.dataset.one === 'seg') S.precos = null;
        save(); validate(); kit(); return;
      }
      if (t.dataset.path) {
        if (S.path !== t.dataset.path) { S.path = t.dataset.path; }
        body.querySelectorAll('.opt').forEach(o => o.setAttribute('aria-pressed', String(o === t)));
        save(); validate(); return;
      }
      if (t.dataset.bio !== undefined) {
        S.bio = +t.dataset.bio; S.bioTxt = '';
        body.querySelectorAll('.bio').forEach(b => b.setAttribute('aria-pressed', String(b === t)));
        const ta = body.querySelector('textarea[name="bioTxt"]'); if (ta) ta.value = bioNow();
        save(); kit(); return;
      }
      if (t.hasAttribute('data-pw')) {
        const inp = t.parentElement.querySelector('input'), show = inp.type === 'password';
        inp.type = show ? 'text' : 'password';
        t.textContent = show ? 'Ocultar' : 'Mostrar';
        t.setAttribute('aria-label', show ? 'Ocultar senha' : 'Mostrar senha');
        return;
      }
      if (t.hasAttribute('data-swap')) { S.plan = S.plan === 'comeco' ? 'criador' : 'comeco'; save(); render(); return; }
      if (t.hasAttribute('data-back')) { back(); return; }
      if (t.hasAttribute('data-skip')) { S.wppDone = false; go('hoje'); return; }
      if (t.dataset.go) { go(t.dataset.go); return; }
      if (t.hasAttribute('data-copy')) {
        const link = `vox.app/${handle()}`;
        const ok = () => toast('Link copiado.'), fail = () => toast(`Seu link: ${link}`);
        try { navigator.clipboard.writeText(link).then(ok, fail); } catch (err) { fail(); }
        return;
      }
      if (t.hasAttribute('data-reset')) { const plan = S.plan; S = fresh(); S.plan = plan; save(); render(); return; }
    });

    /* ---------- abrir e fechar ---------- */
    let lastFocus = null;
    const others = () => [...document.body.children].filter(el => el !== box && el.tagName !== 'SCRIPT');
    const open = plan => {
      if (plan) { S.plan = plan; save(); }
      if (!box.hidden) { render(); return; }
      lastFocus = document.activeElement;
      box.hidden = false;
      root.classList.add('onb-open');
      others().forEach(el => { el.inert = true; });
      dispatchEvent(new CustomEvent('elo:lock', { detail: true }));
      render();
    };
    const close = () => {
      if (box.hidden) return;
      clearTimers();
      root.classList.remove('onb-open');
      others().forEach(el => { el.inert = false; });
      dispatchEvent(new CustomEvent('elo:lock', { detail: false }));
      if (location.hash.startsWith('#painel')) history.replaceState(null, '', location.pathname + location.search);
      const done = () => { box.hidden = true; box.classList.remove('out'); };
      if (RM) done(); else { box.classList.add('out'); setTimeout(done, 400); }
      if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
    };
    box.addEventListener('click', e => { if (e.target.closest('[data-close]')) close(); });
    addEventListener('keydown', e => { if (e.key === 'Escape' && !box.hidden) close(); });
    document.querySelectorAll('a[href="#painel"]').forEach(a => a.addEventListener('click', e => {
      e.preventDefault();
      if (a.dataset.plan) { S.plan = a.dataset.plan; save(); }
      if (location.hash !== '#painel') location.hash = 'painel'; else open();
    }));
    addEventListener('hashchange', () => { if (location.hash.startsWith('#painel')) open(); else close(); });
    if (location.hash.startsWith('#painel')) open();
  }
}
