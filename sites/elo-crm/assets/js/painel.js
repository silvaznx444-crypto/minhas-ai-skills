/* VOX — painel do criador
   Cadastro → duas perguntas (o que cria; cidade e Instagram) → painel "Hoje".
   Bio e preços do mídia kit a pessoa escreve depois, no painel (Mídia kit).
   Com o banco ligado (VOXDB.online), conta, login e respostas vão para o Supabase.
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
    const ICO = {
      arr: '<svg class="ico" aria-hidden="true"><use href="#arr-r"/></svg>',
      back: '<svg class="ico flip" aria-hidden="true"><use href="#arr-r"/></svg>',
      check: '<svg class="ico" aria-hidden="true"><use href="#i-check"/></svg>',
      e: '<svg viewBox="0 0 100 100" aria-hidden="true"><use href="#mark"/></svg>'
    };

    /* ---------- conteúdo ---------- */
    const NICHOS = ['Gastronomia', 'Moda', 'Beleza', 'Fitness', 'Lifestyle', 'Viagem', 'Humor', 'Maternidade', 'Pets', 'Casa e decoração', 'Tecnologia', 'Música'];
    const ROWS = ['Stories (3 telas)', 'Reels', 'Combo: 1 Reels + 3 stories', 'TikTok'];
    const QUIZ = ['nicho', 'cidade'];
    const SEQ = ['conta', ...QUIZ, 'hoje'];
    // passos que saíram do cadastro (contas antigas que pararam no meio seguem pelas perguntas novas)
    const SAIU = ['inicio', 'instagram', 'ideia', 'numeros', 'marcas', 'analise', 'sugestoes', 'whatsapp'];

    /* ---------- estado ---------- */
    const fresh = () => ({ v: 1, plan: 'pro', step: 'conta', path: '', nome: '', email: '', senha: '', ig: '', cidade: '', alcance: 'cidade', nichos: [], tons: [], frase: '', seg: '', formatos: [], fase: '', recebe: '', bio: 0, bioTxt: '', foto: '', capa: '', precos: null, wpp: '', wppOn: true, wppDone: false });
    const load = () => {
      try { const d = JSON.parse(localStorage.getItem(KEY)); return d && d.v === 1 ? Object.assign(fresh(), d, { senha: '' }) : null; } catch (e) { return null; }
    };
    let pushT = null;
    const save = () => {
      try { localStorage.setItem(KEY, JSON.stringify(Object.assign({}, S, { senha: '' }))); } catch (e) { /* sem armazenamento: segue sem salvar */ }
      if (online && logged && !AUTH.includes(S.step)) { clearTimeout(pushT); pushT = setTimeout(push, 700); }
    };
    // Quem parou num passo que saiu continua pela primeira pergunta que falta.
    const migra = st => { st.path = 'quiz'; if (SAIU.includes(st.step)) st.step = st.nichos.length ? 'cidade' : 'nicho'; return st; };
    let S = migra(load() || fresh());
    if (!AUTH.includes(S.step) && !S.nome) S.step = 'conta';

    const seq = () => SEQ;
    const first = () => (S.nome.trim().split(/\s+/)[0] || 'tudo bem');
    const handle = () => {
      if (online && DB.slug()) return DB.slug();
      const raw = (S.ig || S.nome || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/^@/, '').replace(/[^a-z0-9._]/g, '');
      return raw || 'seunome';
    };
    // preços do mídia kit: a pessoa coloca no painel (nada é sugerido)
    const prices = () => S.precos || ROWS.map(() => 0);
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
    // A bio é a que a pessoa escreveu. Contas antigas que aceitaram uma bio sugerida continuam com ela.
    const bioNow = () => S.bioTxt || (S.precos && S.tons.length ? bios()[S.bio] || '' : '');
    const posNow = () => { const { n, t, c } = ctx(); return `${cap(t)} para falar de ${n} em ${c}.`; };
    const emailOk = () => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(S.email.trim());
    // Todo mundo começa com 14 dias do Pro; depois escolhe Essencial ou Pro.
    const planLabel = () => '14 dias grátis do plano Pro · sem cartão';

    /* ---------- pedaços de HTML ---------- */
    const chip = (label, on, v) => `<button type="button" class="chip" data-v="${esc(v || label)}" aria-pressed="${on}">${esc(label)}</button>`;
    const field = (name, label, type, ac, ph, extra = '') => `<label class="fld"><span class="lb">${label}</span><input name="${name}" type="${type}" autocomplete="${ac}" placeholder="${esc(ph)}" value="${esc(S[name])}" ${extra}></label>`;
    const igField = () => `<label class="fld"><span class="lb">Seu @ no Instagram <small>(opcional)</small></span><span class="prefix"><b>@</b><input name="ig" type="text" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="seuperfil" value="${esc(S.ig)}"></span></label>`;
    const cityField = () => field('cidade', 'Sua cidade', 'text', 'address-level2', 'Cidade onde você cria');
    const actions = (label = 'Continuar', back = true, extra = '') =>
      `<div class="onb-actions">${back ? `<button type="button" class="obtn obtn-g obtn-sq" data-back aria-label="Voltar">${ICO.back}</button>` : ''}${extra}<button type="submit" class="obtn obtn-p" data-next>${label}${ICO.arr}</button></div>`;
    const kick = txt => `<p class="onb-kick">${txt}</p>`;
    const stepNo = () => { const i = QUIZ.indexOf(S.step); return i < 0 ? '' : `Pergunta ${i + 1} de ${QUIZ.length}`; };

    const kitHTML = (showPrices = true) => {
      const name = S.nome.trim();
      const ini = name ? name.split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase() : '';
      const tags = [...S.nichos, ...S.formatos.slice(0, 2)];
      const ready = S.nichos.length && S.cidade.trim(), bio = bioNow();
      const pr = showPrices && S.precos && S.precos.some(v => v > 0) ? S.precos : null;
      // Como um perfil de rede social: capa em cima, foto redonda sobre ela, nome, @ e cidade, descrição.
      const img = u => `<img src="${esc(u)}" alt="" decoding="async">`;
      return `<div class="kit">
        <div class="kit-capa">${S.capa ? img(S.capa) : ''}</div>
        <span class="kit-av">${S.foto ? img(S.foto) : ini ? esc(ini) : ICO.e}</span>
        <p class="kit-name">${name ? esc(name) : '<i class="sk"></i>'}</p><p class="kit-meta">${[(S.ig || '').trim() ? '@' + esc((S.ig || '').trim().replace(/^@/, '')) : '', esc((S.cidade || '').trim())].filter(Boolean).join(' · ')}</p>
        <p class="kit-bio">${bio ? esc(bio) : ready ? '<span class="ph">Sua bio aparece aqui</span>' : '<i class="sk"></i><i class="sk" style="width:72%"></i>'}</p>
        <div class="kit-tags">${tags.length ? tags.map(t => `<span>${esc(t)}</span>`).join('') : '<span class="ph">Seus temas aparecem aqui</span>'}</div>
        ${pr ? `<div class="kit-rows">${ROWS.map((r, i) => pr[i] > 0 ? `<div><span>${r}</span><b>${brl(pr[i])}</b></div>` : '').join('')}</div>` : ''}
        <p class="kit-cta">Pedir orçamento</p>
      </div>`;
    };

    /* ---------- passos ---------- */
    const STEPS = {
      conta: {
        html: () => `${kick(`<b>${planLabel()}</b>`)}
          <h1 id="onb-title" tabindex="-1">Crie sua conta <em>em um minuto.</em></h1>
          <p class="onb-sub">Depois, só duas perguntas e você já entra no painel.</p>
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
      nicho: {
        html: () => `${kick(stepNo())}<h1 id="onb-title" tabindex="-1">O que você cria?</h1>
          <p class="onb-sub">Escolha até três temas.</p>
          <div class="chips" data-multi="nichos" data-max="3">${NICHOS.map(n => chip(n, S.nichos.includes(n))).join('')}</div>
          ${actions('Continuar', !online)}`,
        valid: () => S.nichos.length > 0
      },
      cidade: {
        html: () => `${kick(stepNo())}<h1 id="onb-title" tabindex="-1">Onde as marcas te encontram?</h1>
          <div class="onb-fields">${cityField()}${igField()}</div>
          ${actions('Entrar no painel')}`,
        valid: () => S.cidade.trim().length > 1
      },
      hoje: {
        html: () => {
          const h = new Date().getHours(), oi = h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite';
          return `<span class="pill">${planLabel()}</span>
            <h1 id="onb-title" tabindex="-1">${oi}, ${esc(first())}. Seu VOX está pronto.</h1>
            <p class="onb-sub">Este é o seu painel. Comece pelos próximos passos.</p>
            <div class="sg">
              <section class="card"><h2>Primeiros passos</h2>
                <ul class="todo">
                  <li class="ok"><i>${ICO.check}</i><span>Conta criada</span></li>
                  <li class="ok"><i>${ICO.check}</i><span>Mídia kit pronto<small>Veja e edite no painel, em Mídia kit</small></span></li>
                  <li class="${bioNow() ? 'ok' : ''}"><i>${ICO.check}</i><span>Bio e preços do mídia kit<small>${bioNow() ? 'Prontos' : 'Escreva no painel, em Mídia kit'}</small></span></li>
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
            <div class="onb-actions end"><button type="button" class="obtn obtn-g" data-reset>Responder de novo</button><button type="button" class="obtn obtn-p" data-close>Voltar ao site</button></div>`;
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
      state: () => S, kitHTML: x => kitHTML(x), handle: () => handle(), bioNow: () => bioNow(), prices: () => prices(), rows: () => ROWS.slice(),
      toast: m => toast(m), set: o => { Object.assign(S, o); save(); }, close: () => close(),
      redo: () => { S.step = QUIZ[0]; save(); render(); },
      online: () => online && logged,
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
      if (i > 0) go(s[i - 1]);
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
      st.plan = pf.conta && pf.conta.plano === 'essencial' ? 'essencial' : 'pro';
      if (!st.bioTxt && cr.bio && !(st.precos && st.tons.length)) st.bioTxt = cr.bio; // a bio salva vale mais que o estado antigo
      st.foto = cr.foto_url || ''; st.capa = cr.banner_url || '';   // as imagens moram nas colunas do perfil
      migra(st);
      if (r.v !== 1 || AUTH.includes(st.step) || !STEPS[st.step]) st.step = QUIZ[0];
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
      const pronto = S.step === 'hoje' || !!S.precos;
      const x = { handle: handle(), pronto };
      if (pronto) {
        x.bio = bioNow();
        if (S.tons.length) x.posicionamento = posNow(); // só contas antigas, que escolheram o jeito de falar
        if (S.precos) x.precos = S.precos.map((v, i) => ({ item: ROWS[i], valor: v }));
      }
      pushing = (pushing || Promise.resolve()).then(() => DB.salvarPerfil(S, x)).catch(err => toast(DB.human(err)));
      return pushing;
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

    body.addEventListener('submit', e => { e.preventDefault(); next(); });
    body.addEventListener('input', e => {
      const t = e.target;
      if (t.name === 'email' || t.name === 'senha' || t.name === 'nome') oops('');
      if (t.name in S) S[t.name] = t.value;
      else return;
      if (t.name !== 'senha') save();
      validate(); kit();
    });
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
        save(); validate(); kit(); return;
      }
      if (t.classList.contains('chip') && one) {
        S[one.dataset.one] = t.dataset.v;
        one.querySelectorAll('.chip').forEach(c => c.setAttribute('aria-pressed', String(c === t)));
        save(); validate(); kit(); return;
      }
      if (t.hasAttribute('data-pw')) {
        const inp = t.parentElement.querySelector('input'), show = inp.type === 'password';
        inp.type = show ? 'text' : 'password';
        t.textContent = show ? 'Ocultar' : 'Mostrar';
        t.setAttribute('aria-label', show ? 'Ocultar senha' : 'Mostrar senha');
        return;
      }
      if (t.hasAttribute('data-back')) { back(); return; }
      if (t.dataset.go) { go(t.dataset.go); return; }
      if (t.hasAttribute('data-reset')) { if (online) { API.redo(); return; } const plan = S.plan; S = fresh(); S.plan = plan; save(); render(); return; }
      if (t.hasAttribute('data-forgot')) { forgot(); return; }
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

    const boot = async () => {
      if (DB) {
        try { online = await DB.ready; } catch (e) { online = false; }
        if (online) { try { await syncSession(); } catch (e) { /* sem conexão: tenta de novo ao entrar */ } }
      }
      if (!online && AUTH.includes(S.step) && S.step !== 'conta') S.step = 'conta';
      booted = true;
      const proto = box.querySelector('.onb-proto');
      if (proto && online) proto.textContent = 'Sua conta e suas respostas ficam salvas com segurança.';
      // Volta de um link do e-mail (confirmação, senha nova ou link vencido).
      const via = online && DB.landing;
      if (via === 'recovery' && logged) { S.step = 'novasenha'; history.replaceState(null, '', location.pathname + '#painel'); }
      else if (via === 'erro') { if (!logged) S.step = 'entrar'; history.replaceState(null, '', location.pathname + '#painel'); }
      else if (via && logged) history.replaceState(null, '', location.pathname + '#painel');
      if (location.hash === '#entrar') { wantLogin(); return; }
      if (location.hash.startsWith('#painel')) { if (box.hidden) open(); else render(); }
      if (via === 'erro') toast(DB.landingError);
    };
    if (location.hash.startsWith('#painel') || location.hash === '#entrar') open();
    boot();
  }
}
