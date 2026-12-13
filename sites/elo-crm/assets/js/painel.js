/* VOX — painel do criador
   Cadastro → como começar (Instagram ou questionário) → sugestões do assistente → WhatsApp → painel "Hoje".
   Com o banco ligado (VOXDB.online), conta, login e respostas vão para o Supabase, e a análise
   do Instagram é de verdade (quando VOX_CONFIG.instagram estiver ligado).
   Sem ele (link do Claude, ?demo), é o protótipo: as respostas ficam só neste navegador.
   A senha nunca é guardada no navegador. */
{
  const root = document.documentElement;
  const box = document.getElementById('painel');
  if (box) {
    const RM = root.classList.contains('rm') || matchMedia('(prefers-reduced-motion: reduce)').matches;
    const body = box.querySelector('.onb-body'), prog = box.querySelector('.onb-prog');
    const scroller = box.querySelector('.onb-main'), slot = box.querySelector('.kit-slot');
    const KEY = 'elo-painel-v1';
    const DB = window.VOXDB;
    const AUTH = ['conta', 'entrar', 'confirme', 'novasenha'];
    let online = false, logged = false, booted = !DB, busy = false;

    const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const cap = s => s ? s[0].toUpperCase() + s.slice(1) : s;
    const list = a => a.length < 2 ? (a[0] || '') : a.slice(0, -1).join(', ') + ' e ' + a[a.length - 1];
    const brl = n => 'R$ ' + Number(n || 0).toLocaleString('pt-BR');
    const gente = n => n >= 1e6 ? (n / 1e6).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' mi'
      : n >= 1e4 ? Math.round(n / 1e3).toLocaleString('pt-BR') + ' mil'
      : n >= 1e3 ? (n / 1e3).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' mil' : Math.round(n || 0).toLocaleString('pt-BR');
    const pct = n => Number(n).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + '%';
    const dia = t => new Date(t).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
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
    const fresh = () => ({ v: 1, plan: 'criador', step: 'conta', path: '', nome: '', email: '', senha: '', ig: '', cidade: '', alcance: 'cidade', nichos: [], tons: [], frase: '', seg: '', formatos: [], fase: '', recebe: '', bio: 0, bioTxt: '', precos: null, igA: null, igPrecos: null, igVolta: '', wpp: '', wppOn: true, wppDone: false });
    const load = () => {
      try { const d = JSON.parse(localStorage.getItem(KEY)); return d && d.v === 1 ? Object.assign(fresh(), d, { senha: '' }) : null; } catch (e) { return null; }
    };
    let pushT = null;
    const save = () => {
      try { localStorage.setItem(KEY, JSON.stringify(Object.assign({}, S, { senha: '' }))); } catch (e) { /* sem armazenamento: segue sem salvar */ }
      if (online && logged && !AUTH.includes(S.step)) { clearTimeout(pushT); pushT = setTimeout(push, 700); }
    };
    let S = load() || fresh();
    if (S.step === 'analise') S.step = 'sugestoes';
    if (!AUTH.includes(S.step) && !S.nome) S.step = 'conta';

    const seq = () => SEQ[S.path || 'quiz'];
    const first = () => (S.nome.trim().split(/\s+/)[0] || 'tudo bem');
    const handle = () => {
      if (online && DB.slug()) return DB.slug();
      const raw = (S.ig || S.nome || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/^@/, '').replace(/[^a-z0-9._]/g, '');
      return raw || 'seunome';
    };
    const segIdx = () => Math.max(0, SEGS.indexOf(S.seg));
    const prices = () => S.precos || (S.igPrecos || PRICE[segIdx()]).slice();
    // Instagram de verdade: só com o banco ligado e o app da Meta pronto (VOX_CONFIG.instagram).
    const igOn = () => online && !!DB.igLigado();
    const igOff = () => online && !DB.igLigado();
    const igReal = () => online && S.path === 'ig';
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
    const posNow = () => { const { n, t, c } = ctx(); return `${cap(t)} para falar de ${n} em ${c}.`; };
    const emailOk = () => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(S.email.trim());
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

    // Números do Instagram no mídia kit (só depois de uma análise de verdade).
    const numsHTML = () => {
      const a = S.igA;
      if (!a) return '';
      const n = [[gente(a.seg), 'seguidores'], a.alc != null && [gente(a.alc), 'alcance por post'], a.eng != null && [pct(a.eng), 'engajamento']].filter(Boolean);
      return `<div class="kit-nums">${n.map(([v, l]) => `<div><b>${v}</b><span>${l}</span></div>`).join('')}</div>`;
    };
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
        ${numsHTML()}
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
          ${online ? '<p class="onb-alt">Já tem conta? <button type="button" class="linkish" data-go="entrar">Entrar</button></p>' : ''}
          ${actions('Criar conta', false)}`,
        valid: () => S.nome.trim().length > 1 && emailOk() && S.senha.length >= 8,
        remote: async () => {
          const r = await DB.signUp({ nome: S.nome.trim(), email: S.email.trim(), senha: S.senha, plano: S.plan });
          S.senha = '';
          if (r.needsConfirm) return 'confirme';
          await syncSession();
          return S.step;
        }
      },
      entrar: {
        html: () => `<h1 id="onb-title" tabindex="-1">Que bom te ver. <em>Entre na sua conta.</em></h1>
          <div class="onb-fields">
            ${field('email', 'E-mail', 'email', 'email', 'voce@email.com', 'inputmode="email" autocapitalize="none"')}
            <label class="fld"><span class="lb">Senha</span><span class="pw"><input name="senha" type="password" autocomplete="current-password" placeholder="Sua senha" value="${esc(S.senha)}"><button type="button" data-pw aria-label="Mostrar senha">Mostrar</button></span></label>
          </div>
          <p class="onb-alt"><button type="button" class="linkish" data-forgot>Esqueci minha senha</button></p>
          <p class="onb-alt">Ainda não tem conta? <button type="button" class="linkish" data-go="conta">Criar conta</button></p>
          ${actions('Entrar', false)}`,
        valid: () => emailOk() && S.senha.length > 0,
        remote: async () => {
          await DB.signIn(S.email.trim(), S.senha);
          S.senha = '';
          await syncSession();
          return S.step;
        }
      },
      confirme: {
        html: () => `<span class="scan-e">${ICO.e}</span>
          <h1 id="onb-title" tabindex="-1">Falta só <em>confirmar seu e-mail.</em></h1>
          <p class="onb-sub">Mandamos um link para <b>${esc(S.email.trim())}</b>. Abra o e-mail e toque no link: sua conta abre direto aqui.</p>
          <p class="note">Não chegou em alguns minutos? Olhe a caixa de spam ou de promoções.</p>
          ${actions('Já confirmei, quero entrar')}`,
        valid: () => true,
        remote: async () => 'entrar'
      },
      novasenha: {
        html: () => `<h1 id="onb-title" tabindex="-1">Crie uma <em>senha nova.</em></h1>
          <p class="onb-sub">Depois disso, você entra com ela em qualquer aparelho.</p>
          <div class="onb-fields"><label class="fld"><span class="lb">Senha nova</span><span class="pw"><input name="senha" type="password" autocomplete="new-password" placeholder="Pelo menos 8 caracteres" value="${esc(S.senha)}"><button type="button" data-pw aria-label="Mostrar senha">Mostrar</button></span></label></div>
          ${actions('Salvar senha', false)}`,
        valid: () => S.senha.length >= 8,
        remote: async () => {
          await DB.novaSenha(S.senha);
          S.senha = '';
          await syncSession();
          toast('Senha nova salva.');
          return S.step;
        }
      },
      inicio: {
        html: () => `<h1 id="onb-title" tabindex="-1">Oi, ${esc(first())}. <em>Vamos montar seu VOX?</em></h1>
          <p class="onb-sub">Escolha como prefere começar. Tudo pode ser ajustado depois.</p>
          <div class="opts">
            ${igOff()
              ? `<button type="button" class="opt" disabled aria-disabled="true"><span class="oi">${ICO.spark}</span><b>Analisar meu Instagram <span class="tag">Em breve</span></b><span>Logo o assistente vai ler seu perfil e seus números. Por enquanto, comece pelas perguntas: dá para conectar depois.</span></button>`
              : `<button type="button" class="opt" data-path="ig" aria-pressed="${S.path === 'ig'}"><span class="oi">${ICO.spark}</span><b>Analisar meu Instagram <span class="tag">Mais rápido</span></b><span>O assistente lê seu perfil e sugere bio, temas, tabela de preços e marcas que combinam com você.</span></button>`}
            <button type="button" class="opt" data-path="quiz" aria-pressed="${S.path === 'quiz'}"><span class="oi">${ICO.pen}</span><b>Contar do meu jeito</b><span>Cinco perguntas rápidas sobre o que você cria e a ideia que quer transmitir.</span></button>
          </div>
          ${actions()}`,
        valid: () => !!S.path && !(S.path === 'ig' && igOff())
      },
      instagram: {
        html: () => online ? `<h1 id="onb-title" tabindex="-1">Conecte seu <em>Instagram.</em></h1>
          <p class="onb-sub">Você entra pelo próprio Instagram e autoriza o VOX a ler seus números. O assistente olha seus posts dos últimos 90 dias e de onde é o seu público.</p>
          <div class="onb-fields">${cityField()}</div>
          <p class="onb-alt ig-sit" hidden></p>
          <ul class="safe">
            <li>${ICO.check}O VOX só lê. Nunca posta nem manda mensagem por você.</li>
            <li>${ICO.check}Precisa ser conta profissional (Criador ou Comercial), que você ativa em um minuto no próprio Instagram.</li>
            <li>${ICO.check}Dá para desconectar quando quiser, no seu mídia kit.</li>
          </ul>
          ${actions('Conectar com o Instagram')}` : `<h1 id="onb-title" tabindex="-1">Conecte seu <em>Instagram.</em></h1>
          <p class="onb-sub">O assistente olha seu perfil, seus posts e seus números para sugerir o melhor ponto de partida.</p>
          <div class="onb-fields">${igField()}${cityField()}</div>
          <ul class="safe">
            <li>${ICO.check}O VOX só lê. Nunca posta nem manda mensagem por você.</li>
            <li>${ICO.check}Precisa ser conta profissional (Criador ou Comercial), que você ativa em um minuto no próprio Instagram.</li>
            <li>${ICO.check}Dá para desconectar quando quiser.</li>
          </ul>
          ${actions('Conectar e analisar')}`,
        valid: () => (online || S.ig.replace(/^@/, '').trim().length > 1) && S.cidade.trim().length > 1,
        // Já conectado (voltou para cá ou entrou de outro aparelho): o botão só refaz a análise.
        bind: () => {
          if (!igOn()) return;
          const my = ++igRun;
          igSit = null;
          DB.igSituacao().then(sit => {
            igSit = sit;
            if (my !== igRun || S.step !== 'instagram' || !sit.conectado) return;
            const p = body.querySelector('.ig-sit'), btn = body.querySelector('[data-next]');
            if (p) { p.hidden = false; p.innerHTML = `Seu Instagram${sit.username ? ` <b>@${esc(sit.username)}</b>` : ''} já está conectado.`; }
            if (btn && !busy) btn.innerHTML = 'Analisar meu perfil' + ICO.arr;
          }, () => { /* sem resposta: segue para conectar */ });
        },
        remote: async () => {
          if (!igOn()) throw Object.assign(new Error('nao_configurado'), { code: 'ig_nao_configurado' });
          if (igSit && igSit.conectado) { igModo = 'novo'; return 'analise'; }
          return igConectar('');
        },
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
          if (!igReal()) {
            lis.forEach((li, i) => {
              timers.push(setTimeout(() => { li.classList.add('run'); }, i * d));
              timers.push(setTimeout(() => { li.classList.remove('run'); li.classList.add('ok'); }, i * d + d * 0.85));
            });
            timers.push(setTimeout(() => go('sugestoes'), lis.length * d + 300));
            return;
          }
          // Instagram de verdade: a lista anda enquanto o servidor lê o perfil; a última linha espera a resposta.
          const my = ++igRun;
          lis.forEach((li, i) => {
            timers.push(setTimeout(() => { li.classList.add('run'); }, i * d));
            if (i < lis.length - 1) timers.push(setTimeout(() => { li.classList.remove('run'); li.classList.add('ok'); }, i * d + d * 0.85));
          });
          const anim = new Promise(res => timers.push(setTimeout(res, lis.length * d)));
          const job = (igModo === 'novo' ? DB.igReanalisar() : DB.igAnalise().then(a => a || DB.igReanalisar()));
          Promise.all([job, anim]).then(([a]) => {
            if (my !== igRun || S.step !== 'analise') return;
            if (!a || !a.resumo) throw Object.assign(new Error('sem análise'), { code: 'ig_sem_conexao' });
            igModo = '';
            aplicarIG(a.resumo, a.feita_em, true);
            const last = lis[lis.length - 1]; if (last) { last.classList.remove('run'); last.classList.add('ok'); }
            timers.push(setTimeout(() => go('sugestoes'), RM ? 0 : 350));
          }).catch(err => { if (my === igRun && S.step === 'analise') igFalhou(err); });
        }
      },
      sugestoes: {
        html: () => {
          const { n, t, c } = ctx(), b = bios(), pr = prices(), ig = S.path === 'ig', a = online ? S.igA : null;
          return `<h1 id="onb-title" tabindex="-1">Suas sugestões <em>estão prontas.</em></h1>
            <p class="onb-sub">Escolha, edite o que quiser e siga. Tudo continua editável no painel.</p>
            <div class="sg">
              ${ig && a ? `<section class="card"><h2>O que o assistente viu <span class="sg-badge real">Do seu perfil</span></h2>
                <div class="ig-nums">
                  <div><b>${gente(a.seg)}</b><span>seguidores</span></div>
                  <div><b>${a.alc != null ? gente(a.alc) : '—'}</b><span>alcance médio por post</span></div>
                  <div><b>${a.eng != null ? pct(a.eng) : '—'}</b><span>engajamento</span></div>
                </div>
                ${a.vistos.length ? `<ul class="seen">${a.vistos.map(v => `<li>${ICO.check}<span>${esc(v)}</span></li>`).join('')}</ul>` : ''}
                <p class="note">${a.n ? `Com base nos seus últimos ${a.n} posts${a.u ? ` em @${esc(a.u)}` : ''}.` : 'Ainda não há posts para analisar.'} Dá para atualizar quando quiser, no seu mídia kit.</p></section>
              <section class="card"><h2>Sobre o que você fala</h2><p>${a.achou ? 'O assistente achou estes temas nas suas legendas. Ajuste se quiser (até três).' : 'Escolha até três temas. É assim que o VOX entende com quais marcas você combina.'}</p>
                <div class="chips" data-multi="nichos" data-max="3" data-live>${NICHOS.map(x => chip(x, S.nichos.includes(x))).join('')}</div>
                <p class="lb2">E o seu jeito? Até três palavras para a sua bio.</p>
                <div class="chips" data-multi="tons" data-max="3" data-live>${TONS.map(x => chip(x, S.tons.includes(x))).join('')}</div>
              </section>` : ''}
              ${ig && !online ? `<section class="card"><h2>O que o assistente viu <span class="sg-badge">Exemplo</span></h2>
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
              <section class="card"><h2>Tabela de preços inicial</h2><p>${a && a.alc ? `Calculada pelo alcance dos seus posts (cerca de ${gente(a.alc)} pessoas por post), a R$ 50 por mil pessoas alcançadas.` : `Ponto de partida pela sua faixa de seguidores (${esc(S.seg || SEGS[0])}).`}</p>
                <div class="prices">${ROWS.map((r, i) => `<label><span>${r}</span><span class="money">R$ <input type="text" inputmode="numeric" data-price="${i}" value="${pr[i]}" aria-label="Preço de ${esc(r)}"></span></label>`).join('')}</div>
                <p class="note">${online ? 'É um ponto de partida. Você muda quando quiser.' : 'Valores de partida do protótipo. Você muda quando quiser.'}</p>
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
      prog.style.visibility = S.step === 'hoje' || (AUTH.includes(S.step) && S.step !== 'conta') ? 'hidden' : '';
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
      redo: () => { S.step = 'inicio'; save(); render(); },
      online: () => online && logged,
      ig: () => igOn() && logged, igConectar: () => igConectar('kit').catch(err => toast(DB.human(err))),
      igAtualizar: () => igAtualizar(), igDesligar: () => igDesligar(),
      logout: () => leave(DB.signOut(), 'entrar', 'Você saiu da sua conta.'),
      apagar: () => leave(DB.excluirConta(), 'conta', 'Sua conta e seus dados foram apagados.')
    };
    const render = () => {
      clearTimers();
      if (!booted) {
        box.classList.remove('is-app');
        body.innerHTML = `<div class="onb-wait" role="status"><span class="scan-e">${ICO.e}</span><p>Abrindo sua conta…</p></div>`;
        return;
      }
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
    const next = async () => {
      const st = STEPS[S.step];
      if (busy || (st.valid && !st.valid())) return;
      if (online && st.remote) {
        const btn = body.querySelector('[data-next]'), label = btn ? btn.innerHTML : '';
        busy = true; oops('');
        if (btn) { btn.disabled = true; btn.setAttribute('aria-busy', 'true'); btn.textContent = 'Um instante…'; }
        try { const to = await st.remote(); busy = false; go(to); }
        catch (err) {
          busy = false;
          if (btn && btn.isConnected) { btn.innerHTML = label; btn.removeAttribute('aria-busy'); validate(); }
          oops(DB.human(err));
        }
        return;
      }
      if (st.done) st.done();
      const s = seq(), i = s.indexOf(S.step);
      go(s[Math.min(i + 1, s.length - 1)]);
    };
    const back = () => {
      if (AUTH.includes(S.step)) { go('conta'); return; }
      const s = seq(), i = s.indexOf(S.step);
      let j = i - 1;
      if (s[j] === 'analise') j--;
      if (j >= 0) go(s[j]);
    };

    /* ---------- banco ---------- */
    // Mensagem de erro no próprio passo, logo acima dos botões.
    const oops = msg => {
      let p = body.querySelector('.onb-err');
      if (!msg) { if (p) p.remove(); return; }
      if (!p) {
        p = document.createElement('p'); p.className = 'onb-err'; p.setAttribute('role', 'alert');
        const a = body.querySelector('.onb-actions'); if (a) a.before(p); else body.querySelector('form').append(p);
      }
      p.textContent = msg;
    };
    // Respostas do banco viram o estado do passo a passo (assim a conta abre igual em qualquer aparelho).
    const fromDB = pf => {
      const cr = pf.criador || {}, r = cr.respostas || {};
      const st = r.v === 1 ? Object.assign(fresh(), r) : fresh();
      st.senha = '';
      st.nome = st.nome || cr.nome || '';
      st.email = cr.email || st.email;
      st.plan = pf.conta && pf.conta.plano === 'comeco' ? 'comeco' : 'criador';
      if (st.step === 'analise') st.step = st.path === 'ig' && !st.igA ? 'instagram' : 'sugestoes';
      if (r.v !== 1 || AUTH.includes(st.step) || !STEPS[st.step]) st.step = 'inicio';
      if (!DB.igLigado() && st.path === 'ig' && st.step === 'instagram') { st.path = ''; st.step = 'inicio'; }
      return st;
    };
    const syncSession = async () => {
      const u = await DB.user();
      logged = !!u;
      if (!u) {
        if (!AUTH.includes(S.step)) { const plan = S.plan; S = fresh(); S.plan = plan; }
        return;
      }
      S = fromDB(await DB.perfil());
      try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* segue */ }
    };
    let pushing = null;
    const push = () => {
      clearTimeout(pushT); pushT = null;
      if (!online || !logged || AUTH.includes(S.step)) return Promise.resolve();
      const chosen = !!S.precos;
      const x = { handle: handle(), pronto: chosen };
      if (chosen) { x.bio = bioNow(); x.posicionamento = posNow(); x.precos = prices().map((v, i) => ({ item: ROWS[i], valor: v })); }
      pushing = (pushing || Promise.resolve()).then(() => DB.salvarPerfil(S, x)).catch(err => toast(DB.human(err)));
      return pushing;
    };
    /* ---------- Instagram de verdade ---------- */
    let igRun = 0, igModo = '', igSit = null;
    const IGMSG = {
      negado: 'Você não autorizou o VOX no Instagram. Quando quiser, é só tentar de novo.',
      expirou: 'A conexão demorou demais e expirou. Tente de novo.',
      erro: 'Não deu para conectar com o Instagram. Confira se a sua conta é profissional (Criador ou Comercial) e tente de novo.'
    };
    // Resumo da análise → estado. Na primeira vez (passo a passo), também sugere temas, formatos e preços.
    const aplicarIG = (r, em, sugerir) => {
      S.igA = {
        u: r.username || '', seg: r.seguidores || 0, alc: r.alcance_medio, eng: r.engajamento,
        n: r.posts_analisados || 0, vistos: (r.vistos || []).slice(0, 4), em: em || new Date().toISOString(),
        achou: (r.temas || []).length > 0
      };
      if (r.username) S.ig = r.username;
      if (!sugerir) return;
      if (SEGS.includes(r.faixa)) S.seg = r.faixa;
      const f = (r.usa || []).filter(x => FORMATOS.includes(x)); if (f.length) S.formatos = f;
      const t = (r.temas || []).filter(x => NICHOS.includes(x)).slice(0, 3); if (t.length) S.nichos = t;
      if (Array.isArray(r.precos) && r.precos.length === ROWS.length) S.igPrecos = r.precos.map(Number);
      S.precos = null; S.bioTxt = '';
    };
    // Sai para o login do Instagram. A volta cai em ?ig=… (veja boot).
    const igConectar = async volta => {
      S.igVolta = volta; save();
      await push();
      const url = await DB.igInicio();
      location.assign(url);
      return new Promise(() => { /* a página vai trocar */ });
    };
    // Erro na análise: explica e oferece o caminho.
    const igFalhou = err => {
      const reconn = err && (err.code === 'ig_reconectar' || err.code === 'ig_sem_conexao');
      const form = body.querySelector('.onb-step');
      if (!form) return;
      form.innerHTML = `<h1 id="onb-title" tabindex="-1">Não deu para <em>ler seu Instagram.</em></h1>
        <p class="onb-sub">${esc(DB.human(err))}</p>
        <div class="onb-actions"><button type="button" class="obtn obtn-g" data-ig-quiz>Responder as perguntas</button><button type="button" class="obtn obtn-p" ${reconn ? 'data-go="instagram"' : 'data-ig-retry'}>${reconn ? 'Conectar de novo' : 'Tentar de novo'}${ICO.arr}</button></div>`;
      const h = form.querySelector('h1'); if (h) h.focus({ preventScroll: true });
    };
    // Painel (mídia kit): atualizar, conectar e desconectar.
    const igAtualizar = async () => {
      try { const a = await DB.igReanalisar(); aplicarIG(a.resumo, a.feita_em, false); save(); return true; }
      catch (err) {
        if (err.code === 'ig_reconectar' || err.code === 'ig_sem_conexao') { if (S.igA) S.igA.off = true; save(); }
        toast(DB.human(err)); return false;
      }
    };
    const igDesligar = async () => {
      try { await DB.igDesconectar(); if (S.igA) S.igA.off = true; save(); toast('Instagram desconectado. O VOX não lê mais seus números.'); return true; }
      catch (err) { toast(DB.human(err)); return false; }
    };
    // Volta do Instagram: ?ig=ok|conectado|negado|expirou|erro
    const igChegou = code => {
      const kit = S.igVolta === 'kit';
      if (logged) { S.igVolta = ''; }
      if (!logged) {
        S.step = 'entrar';
        if (code === 'ok' || code === 'conectado') toast('Instagram conectado. Entre na sua conta para ver a análise.');
        return;
      }
      if (code === 'ok' || code === 'conectado') {
        if (kit) {
          S.step = 'hoje'; history.replaceState(null, '', location.pathname + '#painel-kit');
          const job = code === 'ok' ? DB.igAnalise() : DB.igReanalisar();
          job.then(a => { if (a) { aplicarIG(a.resumo, a.feita_em, false); save(); toast('Instagram conectado. Os números do seu mídia kit foram atualizados.'); if (window.ELOApp && window.ELOApp.repaint) window.ELOApp.repaint(); } })
            .catch(err => toast(DB.human(err)));
          return;
        }
        S.path = 'ig'; S.step = 'analise'; igModo = code === 'ok' ? 'ultima' : 'novo';
        return;
      }
      const msg = IGMSG[code] || IGMSG.erro;
      if (kit) { S.step = 'hoje'; history.replaceState(null, '', location.pathname + '#painel-kit'); toast(msg); return; }
      S.path = 'ig'; S.step = 'instagram';
      return msg;
    };

    const leave = async (job, step, msg) => {
      try { clearTimeout(pushT); pushT = null; await job; }
      catch (err) { toast(DB.human(err)); return; }
      logged = false;
      const plan = S.plan; S = fresh(); S.plan = plan; S.step = step;
      try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* segue */ }
      if (window.ELOApp && window.ELOApp.forget) window.ELOApp.forget();
      render(); toast(msg);
    };
    const forgot = async () => {
      if (!emailOk()) { oops('Escreva seu e-mail acima e toque de novo em "Esqueci minha senha".'); return; }
      try { await DB.esqueci(S.email.trim()); oops(''); toast('Pronto. Mandamos um link para criar uma senha nova.'); }
      catch (err) { oops(DB.human(err)); }
    };

    /* ---------- eventos ---------- */
    const toast = (() => {
      let el, t;
      return msg => {
        if (!el) { el = document.createElement('div'); el.className = 'toast'; el.setAttribute('role', 'status'); box.append(el); }
        el.textContent = msg; el.classList.add('on');
        clearTimeout(t); t = setTimeout(() => el.classList.remove('on'), Math.max(2200, msg.length * 55));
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
      if (t.name === 'email' || t.name === 'senha' || t.name === 'nome') oops('');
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
        save(); validate(); kit();
        if (multi.hasAttribute('data-live')) {   // sugestões: refaz bio, posicionamento e marcas sem perder o lugar
          const y = scroller.scrollTop; render(); scroller.scrollTop = y;
          const back = body.querySelector(`[data-multi="${key}"] [data-v="${CSS.escape(v)}"]`); if (back) back.focus({ preventScroll: true });
        }
        return;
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
      if (t.hasAttribute('data-reset')) { if (online) { API.redo(); return; } const plan = S.plan; S = fresh(); S.plan = plan; save(); render(); return; }
      if (t.hasAttribute('data-forgot')) { forgot(); return; }
      if (t.hasAttribute('data-ig-retry')) { render(); return; }
      if (t.hasAttribute('data-ig-quiz')) { S.path = 'quiz'; go('nicho'); return; }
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
      if (a.dataset.plan && !logged) { S.plan = a.dataset.plan; save(); }
      if (location.hash !== '#painel') location.hash = 'painel'; else open();
    }));
    // #entrar abre direto no login (ou no painel, para quem já entrou).
    const wantLogin = () => {
      if (online && !logged && S.step === 'conta') S.step = 'entrar';
      history.replaceState(null, '', location.pathname + location.search + '#painel');
      open();
    };
    addEventListener('hashchange', () => {
      if (location.hash === '#entrar') wantLogin();
      else if (location.hash.startsWith('#painel')) open(); else close();
    });
    addEventListener('pagehide', () => { if (pushT) push(); });
    addEventListener('pageshow', e => { if (e.persisted && busy) { busy = false; render(); } });

    const boot = async () => {
      // Volta do Instagram: ?ig=… no endereço (tira na hora, para não repetir ao recarregar).
      const q = new URLSearchParams(location.search), igCode = q.get('ig');
      if (igCode) { q.delete('ig'); history.replaceState(null, '', location.pathname + (q.toString() ? '?' + q : '') + (location.hash || '#painel')); }
      let igMsg = '';
      if (DB) {
        try { online = await DB.ready; } catch (e) { online = false; }
        if (online) { try { await syncSession(); } catch (e) { /* sem conexão: tenta de novo ao entrar */ } }
        if (online && igCode) { igMsg = igChegou(igCode) || ''; save(); }
      }
      if (!online && AUTH.includes(S.step) && S.step !== 'conta') S.step = 'conta';
      booted = true;
      const proto = box.querySelector('.onb-proto');
      if (proto && online) proto.textContent = DB.igLigado() ? 'Sua conta e suas respostas ficam salvas com segurança.' : 'Sua conta e suas respostas ficam salvas com segurança. A conexão com o Instagram chega em breve.';
      // Volta de um link do e-mail (confirmação, senha nova ou link vencido).
      const via = online && DB.landing;
      if (via === 'recovery' && logged) { S.step = 'novasenha'; history.replaceState(null, '', location.pathname + '#painel'); }
      else if (via === 'erro') { if (!logged) S.step = 'entrar'; history.replaceState(null, '', location.pathname + '#painel'); }
      else if (via && logged) history.replaceState(null, '', location.pathname + '#painel');
      if (location.hash === '#entrar') { wantLogin(); return; }
      if (location.hash.startsWith('#painel')) { if (box.hidden) open(); else render(); }
      if (via === 'erro') toast(DB.landingError);
      if (igMsg) oops(igMsg);
    };
    if (location.hash.startsWith('#painel') || location.hash === '#entrar') open();
    boot();
  }
}
