(function () {
  var root = document.documentElement;
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var IG_IGREJA = 'https://www.instagram.com/palavradavidaonline/';
  function $(s, c) { return (c || document).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); }
  function digits(v) { return (v || '').replace(/\D/g, ''); }
  function waLink(number, msg) { return 'https://wa.me/' + number + (msg ? '?text=' + encodeURIComponent(msg) : ''); }
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  /* ---------- Tela de abertura ----------
     O logo da igreja é desenhado traço por traço e pintado (CSS), e "PALAVRA DA VIDA"
     entra letra por letra. Ela fica pelo menos até o desenho terminar (~3,6 s) e, quando
     a página termina de carregar (ou no máximo ~4,5 s), o logo e as letras sobem, a
     cortina preta sobe e o topo do site entra. */
  var readyFns = [], isReady = false;
  function onReady(fn) { if (isReady) fn(); else readyFns.push(fn); }
  function setReady() {
    if (isReady) return;
    isReady = true;
    readyFns.forEach(function (fn) { try { fn(); } catch (e) {} });
    readyFns = [];
  }
  var loader = $('[data-loader]');
  if (loader && root.classList.contains('is-loading')) {
    var lWord = $('[data-loader-word]', loader), lCount = 0;
    (function split(el) {
      Array.prototype.slice.call(el.childNodes).forEach(function (nd) {
        if (nd.nodeType === 1) { split(nd); return; }
        if (nd.nodeType !== 3) return;
        var frag = document.createDocumentFragment();
        nd.textContent.split('').forEach(function (ch) {
          if (ch === ' ') { frag.appendChild(document.createTextNode(' ')); return; }
          var c = document.createElement('span');
          c.className = 'loader__c'; c.style.setProperty('--i', lCount++); c.textContent = ch;
          frag.appendChild(c);
        });
        el.replaceChild(frag, nd);
      });
    })(lWord);
    $$('.topbar, .header, .ihero__cena').forEach(function (el) { el.classList.add('is-waiting'); });
    // enquanto a abertura está na tela, a página de trás não rola
    ['wheel', 'touchmove'].forEach(function (ev) { loader.addEventListener(ev, function (e) { e.preventDefault(); }, { passive: false }); });

    var t0 = Date.now(), goAt = 0, loaded = document.readyState === 'complete', left = false;
    var fontReady = document.fonts && document.fonts.load ? document.fonts.load('800 64px Poppins') : Promise.resolve();
    var go = function () {
      if (goAt) return;
      goAt = Date.now();
      loader.classList.add('is-go');
      check();
    };
    Promise.race([fontReady, new Promise(function (r) { setTimeout(r, 900); })]).then(go, go);
    window.addEventListener('load', function () { loaded = true; check(); });
    setTimeout(function () { loaded = true; check(); }, 4500);
    function check() {
      if (left || !goAt || !loaded) return;
      var wait = Math.max(0, (reduceMotion ? 900 : 3700) - (Date.now() - goAt));
      left = true;
      setTimeout(leave, wait);
    }
    function leave() {
      if (reduceMotion) {
        loader.classList.add('is-lift');
        setReady();
        setTimeout(done, 450);
        return;
      }
      loader.classList.add('is-out');
      setTimeout(function () { loader.classList.add('is-lift'); }, 450);
      setTimeout(setReady, 690);
      setTimeout(done, 1600);
    }
    function done() {
      root.classList.remove('is-loading');
      if (loader.parentNode) loader.parentNode.removeChild(loader);
    }
  } else {
    if (loader && loader.parentNode) loader.parentNode.removeChild(loader);
    isReady = true;
  }
  onReady(function () { $$('.topbar, .header, .ihero__cena').forEach(function (el) { el.classList.remove('is-waiting'); }); });
  // abertura leve, em fila: 1º o que aparece na tela, 2º os outros slides do carrossel, 3º os logos do menu e
  // as fotos das outras páginas ([data-depois]). Quem abre o menu ou troca o slide antes disso não espera a fila.
  function soltaSlides() { root.classList.remove('guarda-slides'); }
  function soltaResto() {
    root.classList.remove('guarda-menu');
    $$('img[data-depois]').forEach(function (i) { i.loading = 'eager'; });
  }
  function fila() {
    soltaSlides();
    var foi = false, resto = function () { if (!foi) { foi = true; soltaResto(); } };
    var ims = $$('.mc__scene img').filter(function (i) { return i.offsetParent && !i.complete; }), faltam = ims.length;
    if (!faltam) { setTimeout(resto, 300); return; }
    ims.forEach(function (i) { ['load', 'error'].forEach(function (e) { i.addEventListener(e, function () { if (!--faltam) resto(); }, { once: true }); }); });
    setTimeout(resto, 8000);
  }
  if (document.readyState === 'complete') fila(); else window.addEventListener('load', fila);
  $$('.drop, [data-burger], [data-orb]').forEach(function (el) {
    ['pointerenter', 'pointerdown', 'focusin', 'click'].forEach(function (e) { el.addEventListener(e, function () { root.classList.remove('guarda-menu'); }, { passive: true }); });
  });
  $$('.mc').forEach(function (el) { el.addEventListener('pointerdown', soltaSlides, { passive: true }); el.addEventListener('focusin', soltaSlides); });

  /* ---------- Informações entrando com fluidez ----------
     Títulos sobem palavra por palavra, textos e cartões entram em cascata e
     fotos abrem de baixo para cima, conforme cada parte aparece na tela.
     Ao abrir uma página (Elas, H3...), a entrada acontece de novo. */
  var RV = {
    words: [
      '.cremos .manifesto', '.visite .manifesto', '.title', '.pastores__head h2', '.biz-title', '.about__title',
      '.encs__title', '.page__cta-title', '.page--h3 .page__title',
      '.dhero__title', '.dhero__script', '.dwhat__big', '.dorigin__title', '.dverse__title', '.dsteps__title',
      '.dstep__name', '.dside h3', '.team__title', '.iwhat__big', '.iband__title', '.ihow__title', '.ivoltz__title', '.ipillars__list h3',
      '.ktitle', '.kband__quote', '.aabout__title', '.aband__text', '.aend__text'
    ],
    img: [
      '.trio img', '.visitas__photo', '.dorigin__pic img', '.cine__screen', '.page__media .vbox', '.aphoto'
    ],
    up: [
      '.cremos .note', '.trio > article', '.pastores__head .kicker', '.pastores__lead', '.pc-arrows', '.pc',
      '.sec-head .kicker', '.sec-head__lead',
      '.biz-teaser .biz-brand', '.biz-teaser__txt', '.biz-teaser .row-l',
      '.visitas__text > .kicker', '.visitas__name', '.visitas__bio', '.visitas__text > .row-l', '.visitas__form .field', '.visitas__form > .pill',
      '.visite__info', '.visite__card > p:not(.visite__info)', '.visite__card .row',
      '.insta__head .pill', '.photo-marquee',
      '.contato__text', '.contato .text-link', '.contato .form .field', '.contato .form > .pill',
      '.footer__top > *',
      '.page__back', '.page__logo', '.page__kicker', '.page--elas .page__title', '.h3-pillars-line', '.page__lead', '.page__media-note',
      '.about__text > *', '.encs__lead', '.enc', '.page__verse p', '.page__verse cite', '.pillars > *',
      '.page__cta p', '.page__cta .row',
      '.ohero__cta',
      '.aabout .alabel', '.aabout__lead', '.aabout__text > p:not(.aabout__lead)', '.aend .row',
      '.dhero__kicker', '.dwhat .dlabel', '.dwhat__small', '.dorigin .dlabel', '.dorigin__lead', '.dorigin__pic figcaption',
      '.dweight__title', '.dweight__list > li', '.dverse__kicker', '.dverse__text', '.dhow .dlabel', '.dside li',
      '.dsteps .dlabel', '.dstep__n', '.dstep__tag', '.dstep__body > :not(ul)', '.dstep__items > li', '.dstep__gifts > li',
      '.team__sub', '.cover',
      '.iwhat .ilabel', '.iwhat__small', '.iband__text', '.ihow .ilabel', '.ilid__abas', '.ivoltz__perg', '.ivoltz__agora', '.ivoltz__lead', '.ivoltz__passos > li', '.ipillars .ilabel', '.ipillars__lead', '.ipillars__list p',
      '.khead .klabel', '.ksub', '.ktv__frame', '.kband__cite', '.kcard', '.kpic', '.kverse', '.kcta__logo',
      '.kst', '.kteam__art', '.kteam .klabel', '.kchips > li', '.kage', '.kday',
      '.biz-top', '.biz-head > *', '.biz-search', '.biz-cats', '[data-biz-grid]', '.biz-form__intro > *', '.wizard',
      '.mural__head > *', '.mural__rules > li', '.mural__note', '.mural__filters', '[data-mural-grid]'
    ]
  };
  var rvItems = new Map(), rvIO = null, rvTimers = new Map();
  var ATOMIC = '.hand-underline, .gold-text, svg, img';
  // separa um título em palavras, mantendo itálicos, negritos e o sublinhado à mão
  function splitWords(el) {
    var wi = 0;
    function wrap(content) {
      var w = document.createElement('span'), inner = document.createElement('span');
      w.className = 'rv-w'; inner.className = 'rv-wi'; inner.style.setProperty('--wi', Math.min(wi++, 18));
      inner.appendChild(content); w.appendChild(inner);
      return w;
    }
    (function walk(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (nd) {
        if (nd.nodeType === 1) {
          if (nd.matches(ATOMIC)) { node.replaceChild(wrap(nd.cloneNode(true)), nd); return; }
          if (nd.tagName === 'BR') return;
          walk(nd); return;
        }
        if (nd.nodeType !== 3 || !nd.textContent.trim()) return;
        var frag = document.createDocumentFragment();
        nd.textContent.split(/(\s+)/).forEach(function (part) {
          if (!part) return;
          if (/^\s+$/.test(part)) frag.appendChild(document.createTextNode(part));
          else frag.appendChild(wrap(document.createTextNode(part)));
        });
        node.replaceChild(frag, nd);
      });
    })(el);
  }
  function rvCanSplit(el) {
    // só títulos simples (texto, itálico, negrito); o resto entra de uma vez
    return !el.querySelector('*:not(em):not(b):not(i):not(strong):not(span):not(br):not(svg):not(path)') &&
      !Array.prototype.some.call(el.querySelectorAll('span'), function (sp) { return getComputedStyle(sp).display === 'block'; });
  }
  function rvHide(el, type) {
    el.classList.remove('is-in');
    el.style.removeProperty('--rv-d');
    el.classList.add('rv', 'rv--' + type);
  }
  function rvCleanup(el) {
    var type = rvItems.get(el);
    el.classList.remove('rv', 'rv--' + type, 'is-in');
    el.style.removeProperty('--rv-d');
  }
  function rvShow(el, delay) {
    var type = rvItems.get(el);
    el.style.setProperty('--rv-d', (delay / 1000) + 's');
    el.classList.add('is-in');
    var n = type === 'words' ? $$('.rv-wi', el).length : 0;
    var dur = type === 'words' ? 1250 + Math.min(n, 18) * 48 : type === 'img' ? 1950 : 1300;
    clearTimeout(rvTimers.get(el));
    rvTimers.set(el, setTimeout(function () { rvCleanup(el); }, delay + dur + 80));
  }
  function rvRegister(el, type) {
    if (rvItems.has(el)) return;
    if (type === 'words' && !rvCanSplit(el)) type = 'up';
    if (type === 'words') splitWords(el);
    if (type === 'img') el.style.setProperty('--rv-r', getComputedStyle(el).borderTopLeftRadius || '0px');
    rvItems.set(el, type);
    rvHide(el, type);
    if (rvIO) rvIO.observe(el);
  }
  function rvReplay(scope) {
    rvItems.forEach(function (type, el) {
      if (!scope.contains(el)) return;
      clearTimeout(rvTimers.get(el));
      rvHide(el, type);
      if (rvIO) { rvIO.unobserve(el); rvIO.observe(el); }
    });
  }
  if (!reduceMotion && 'IntersectionObserver' in window) {
    ['words', 'img', 'up'].forEach(function (type) {
      RV[type].forEach(function (sel) { $$(sel).forEach(function (el) { if (!el.closest('[data-loader], .cinema, .mc, .ehc')) rvRegister(el, type); }); });
    });
    onReady(function () {
      rvIO = new IntersectionObserver(function (entries) {
        // o que aparece junto entra em cascata, de cima para baixo
        var vis = entries.filter(function (e) { return e.isIntersecting; }).map(function (e) { return e.target; });
        vis.sort(function (a, b) { return a.compareDocumentPosition(b) & 4 ? -1 : 1; });
        vis.forEach(function (el, k) { rvIO.unobserve(el); rvShow(el, Math.min(k, 8) * 70); });
      }, { rootMargin: '0px 0px -8% 0px', threshold: 0 });
      rvItems.forEach(function (type, el) { if (el.classList.contains('rv')) rvIO.observe(el); });
      // rede de segurança: quando a rolagem para, o que já passou pela tela aparece
      // (rolagem muito rápida, pulo por link ou elemento colado no fim da página)
      var sweepT = 0;
      function rvSweep() {
        var vh = window.innerHeight, late = [];
        rvItems.forEach(function (type, el) {
          if (!el.classList.contains('rv') || el.classList.contains('is-in')) return;
          var r = el.getBoundingClientRect();
          if ((r.width || r.height) && r.top < vh) late.push(el);
        });
        late.forEach(function (el, k) { rvIO.unobserve(el); rvShow(el, Math.min(k, 8) * 70); });
      }
      window.addEventListener('scroll', function () { clearTimeout(sweepT); sweepT = setTimeout(rvSweep, 240); }, { passive: true });
    });
  }

  /* ---------- Aviso do topo ---------- */
  var topbar = $('[data-topbar]');
  var closeTop = $('[data-topbar-close]');
  if (topbar && closeTop) closeTop.addEventListener('click', function () { topbar.hidden = true; });

  /* ---------- Menu suspenso de ministérios ---------- */
  var drop = $('[data-drop]');
  var dropBtn = drop ? $('.drop__btn', drop) : null;
  function setDrop(open) {
    if (!drop) return;
    drop.classList.toggle('is-open', open);
    dropBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
  }
  if (drop) {
    dropBtn.addEventListener('click', function (e) { e.stopPropagation(); setDrop(!drop.classList.contains('is-open')); });
    $$('a', drop).forEach(function (a) {
      a.addEventListener('click', function () { setDrop(false); drop.classList.add('is-suppressed'); });
    });
    drop.addEventListener('mouseleave', function () { drop.classList.remove('is-suppressed'); });
    document.addEventListener('click', function (e) { if (!drop.contains(e.target)) setDrop(false); });
  }

  /* ---------- Menu do celular ---------- */
  var burger = $('[data-burger]');
  function setMenu(open) {
    if (!burger) return;
    root.classList.toggle('menu-open', open);
    burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    burger.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
  }
  if (burger) {
    burger.addEventListener('click', function () { setMenu(!root.classList.contains('menu-open')); });
    $$('.mobile-menu a').forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
  }
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { setMenu(false); setDrop(false); } });

  /* ---------- Cabeçalho
     No topo de cada página (a primeira foto) ele fica no lugar dele: descendo, sai junto com a
     página e não cobre a foto; voltando para cima, entra o cabeçalho inteiro, em vidro escuro.
     Depois do topo: some enquanto a página rola e, quando para, fica só o ícone da igreja.
     Tocar no ícone abre o cabeçalho de novo. ---------- */
  var header = $('[data-header]');
  var shell = header ? $('.header__shell', header) : null;
  var orb = $('[data-orb]');
  var collapsed = false, lastY = window.scrollY, anchorY = window.scrollY, idle = null, settle = null;
  // solto: no lugar dele, rola com a página | sobre: inteiro por cima da foto | fora: escondido
  // em cima da tela | aberto: aberto pelo ícone, depois do topo
  var modo = 'solto';
  var TOPOS = '.mc, .ehc, .dhero, .ahero, .ihero, .khero, .biz-head, .guia__head, .page__head';
  // até onde vai o topo da página aberta (em pixels da página): o ícone só aparece quando
  // o topo já saiu inteiro da tela
  function fimDoTopo() {
    var aberta = $$('[data-view]').filter(function (v) { return !v.hidden; })[0];
    var topo = aberta ? $(TOPOS, aberta) : null;
    if (!topo || !topo.offsetHeight) return 60;
    return Math.max(60, topo.getBoundingClientRect().bottom + window.scrollY);
  }
  function setCollapsed(c) {
    collapsed = c;
    header.classList.toggle('is-collapsed', c);
    clearTimeout(settle);
    if (c) {
      shell.setAttribute('inert', ''); setDrop(false);
      settle = setTimeout(function () { header.classList.add('is-settled'); }, 900);
    } else { shell.removeAttribute('inert'); header.classList.remove('is-tucked', 'is-settled'); }
    orb.tabIndex = c ? 0 : -1;
    orb.setAttribute('aria-hidden', c ? 'false' : 'true');
  }
  function poe(m) {
    modo = m;
    ['solto', 'sobre', 'fora'].forEach(function (k) { header.classList.toggle('is-' + k, k === m); });
    if (m === 'fora') setDrop(false);
  }
  // esconde em cima da tela de uma vez, sem mostrar a barra passando
  function guarda() {
    header.classList.add('is-ja'); poe('fora'); if (collapsed) setCollapsed(false);
    void shell.offsetWidth; header.classList.remove('is-ja');
  }
  function entra() { if (modo !== 'fora') guarda(); poe('sobre'); }
  function noTopo(y) {
    var lugar = topbar && !topbar.hidden ? topbar.offsetHeight : 0, anda = y - anchorY;
    header.classList.add('is-topo');
    if (collapsed) guarda();
    if (y <= lugar) { if (modo !== 'solto') poe('solto'); }
    else if (modo === 'aberto') poe('sobre');
    else if (modo === 'sobre') { if (anda > 8) poe('fora'); }
    else if (anda < -8 && !(modo === 'solto' && y < lugar + header.offsetHeight)) entra();
  }
  function onScroll() {
    var y = window.scrollY;
    if (root.classList.contains('menu-open')) { lastY = anchorY = y; return; }
    if ((y - lastY) * (lastY - anchorY) < 0) anchorY = lastY; // mudou de direção
    if (y < fimDoTopo()) { noTopo(y); lastY = y; return; }
    if (header.classList.contains('is-topo')) { // acabou de passar do topo
      header.classList.remove('is-topo'); poe('fora'); setCollapsed(true);
    } else if (!collapsed && y - anchorY > 40) setCollapsed(true);
    if (collapsed) {
      header.classList.add('is-tucked');
      clearTimeout(idle);
      idle = setTimeout(function () { header.classList.remove('is-tucked'); }, 280);
    }
    lastY = y;
  }
  if (header && shell && orb) {
    if (window.scrollY >= fimDoTopo()) { poe('fora'); setCollapsed(true); }
    else { header.classList.add('is-topo'); poe('solto'); setCollapsed(false); }
    window.addEventListener('scroll', onScroll, { passive: true });
    // pelo teclado (Tab), o cabeçalho escondido aparece
    shell.addEventListener('focusin', function () { if (modo === 'fora' && !collapsed) poe('sobre'); });
    orb.addEventListener('click', function (e) {
      anchorY = window.scrollY; poe('aberto'); setCollapsed(false);
      if (e.detail === 0) { var first = $('.header__nav a, .brand', header); if (first) first.focus({ preventScroll: true }); }
    });
  }

  /* ---------- Páginas dentro do site (Elas, H3, Discipulado, MPV Business) ---------- */
  var views = $$('[data-view]');
  var current = null;
  function show(name) {
    if (name === current) return false;
    views.forEach(function (v) { v.hidden = v.getAttribute('data-view') !== name; });
    current = name;
    root.setAttribute('data-page', name);
    var shown = views.filter(function (v) { return !v.hidden; })[0];
    if (shown) rvReplay(shown);
    $$('[data-vbox] video').forEach(function (v) {
      if (v.closest('[data-view]').hidden) { v.pause(); }
      else if (!reduceMotion) { v.muted = true; v.currentTime = 0; v.play().catch(function () {}); }
    });
    return true;
  }
  function route() {
    var id = decodeURIComponent(location.hash.slice(1));
    // caminhos dentro de uma página (ex.: #telefones/saude): a página é o que vem antes da "/"
    if (id.indexOf('/') > 0) id = id.slice(0, id.indexOf('/'));
    var target = id ? document.getElementById(id) : null;
    var view = target ? target.closest('[data-view]') : null;
    var name = view ? view.getAttribute('data-view') : 'home';
    setMenu(false); setDrop(false);
    if (name === current) return;
    var first = current === null;
    function place(how) {
      if (target && target !== view) target.scrollIntoView({ behavior: how });
      else window.scrollTo({ top: 0, behavior: how });
    }
    // troca de página com uma transição suave (navegadores que suportam)
    if (!first && !reduceMotion && document.startViewTransition) {
      root.classList.add('trocando-pagina');
      var fimTroca = function () { root.classList.remove('trocando-pagina'); };
      document.startViewTransition(function () { show(name); place('instant'); }).finished.then(fimTroca, fimTroca);
      return;
    }
    show(name);
    requestAnimationFrame(function () { place('auto'); });
  }
  window.addEventListener('hashchange', route);
  route();

  /* ---------- Botões de Instagram e WhatsApp ----------
     Cada bloco tem data-instagram (usuário) e data-whatsapp (55 + DDD + número).
     Enquanto não forem preenchidos: Instagram usa o do bloco de fora (ex.: a líder
     sem Instagram leva ao do ministério) ou o perfil da igreja, e WhatsApp abre uma mensagem
     no Instagram da igreja (ou o data-wa-fallback do bloco; nas Visitas, o formulário delas).
     data-wa-texto no próprio botão troca a mensagem pronta; data-wa-tel mostra o número do
     bloco e liga para ele. O painel dos pastores chama tudo de novo quando muda um contato. */
  function fone(num) {
    var n = num.replace(/^55(?=\d{10,11}$)/, ''), l = n.slice(2);
    return n.length >= 10 ? '(' + n.slice(0, 2) + ') ' + l.slice(0, l.length - 4) + '-' + l.slice(-4) : num;
  }
  function ligarContatos() {
  $$('[data-ig]').forEach(function (a) {
    var box = a.closest('[data-instagram]'), user = '';
    while (box) {
      user = box.getAttribute('data-instagram').replace('@', '').trim();
      if (user) break;
      box = box.parentElement ? box.parentElement.closest('[data-instagram]') : null;
    }
    a.href = user ? 'https://www.instagram.com/' + user + '/' : IG_IGREJA;
  });
  $$('[data-wa]').forEach(function (a) {
    var box = a.closest('[data-whatsapp]');
    var num = box ? digits(box.getAttribute('data-whatsapp')) : '';
    if (num) {
      a.href = waLink(num, a.getAttribute('data-wa-texto') || box.getAttribute('data-wa-msg'));
      a.target = '_blank';
    } else if (box && box.getAttribute('data-wa-sobe') && box.parentElement.closest('[data-whatsapp]')) {
      // pessoa ainda sem número: vai para o WhatsApp de quem responde pela página, com o recado
      a.href = waLink(digits(box.parentElement.closest('[data-whatsapp]').getAttribute('data-whatsapp')), box.getAttribute('data-wa-sobe'));
      a.target = '_blank';
    } else {
      var fb = (box && box.getAttribute('data-wa-fallback')) || (box && box.id === 'visitas' ? '#v-nome' : '');
      if (fb) { a.href = fb; a.removeAttribute('target'); }
      else a.href = 'https://ig.me/m/palavradavidaonline'; // sem WhatsApp: mensagem no Instagram da igreja
    }
  });
  $$('[data-wa-tel]').forEach(function (a) {
    var box = a.closest('[data-whatsapp]'), num = box ? digits(box.getAttribute('data-whatsapp')) : '';
    a.hidden = !num;
    if (num) { a.href = 'tel:+' + num; a.textContent = fone(num); }
  });
  }
  ligarContatos();
  if (window.SITE) window.SITE.refazerContatos = ligarContatos;

  /* ---------- Vídeos das páginas de ministério ---------- */
  $$('[data-vbox]').forEach(function (box) {
    var v = $('video', box), snd = $('[data-sound]', box), lab = $('span', snd);
    // vídeo opcional (Intense): se o arquivo ainda não existir, esconde o espaço do vídeo
    if (box.hasAttribute('data-optional')) {
      var useFallback = function () {
        box.hidden = true;
        var fb = box.parentNode.querySelector('[data-vfallback]');
        if (fb) fb.hidden = false; else box.parentNode.hidden = true;
      };
      if (v.error || v.networkState === 3) useFallback();
      v.addEventListener('error', useFallback);
    }
    function sync() {
      box.classList.toggle('is-playing', !v.paused);
      box.classList.toggle('is-sound', !v.muted);
      lab.textContent = v.muted ? 'Ativar som' : 'Desligar som';
    }
    ['play', 'pause', 'volumechange'].forEach(function (ev) { v.addEventListener(ev, sync); });
    snd.addEventListener('click', function (e) {
      e.stopPropagation();
      v.muted = !v.muted;
      if (!v.muted && v.paused) v.play().catch(function () {});
    });
    box.addEventListener('click', function (e) {
      if (e.target.closest('[data-sound]')) return;
      if (v.paused) v.play().catch(function () {}); else v.pause();
    });
    sync();
  });

  /* ---------- Modo cinema (vídeo do Intense) ----------
     Ao clicar em "Assistir", a página escurece, as bordas ganham vinheta e o
     vídeo sai da tela pequena para o centro. Esc, "Fechar", o botão voltar do
     celular ou o fim do vídeo devolvem tudo ao lugar. */
  var cinema = $('[data-cinema]');
  if (cinema) (function () {
    var stage = $('[data-cinema-stage]', cinema), video = $('video', stage),
        glow = $('.cinema__glow', cinema), glowCtx = glow.getContext ? glow.getContext('2d') : null,
        btnPlay = $('[data-cinema-play]', cinema), btnSound = $('[data-cinema-sound]', cinema),
        btnFs = $('[data-cinema-fs]', cinema), btnClose = $('.cinema__close', cinema),
        track = $('[data-cinema-track]', cinema), fill = $('[data-cinema-fill]', cinema),
        tNow = $('[data-cinema-time]', cinema), tDur = $('[data-cinema-dur]', cinema),
        msg = $('[data-cinema-msg]', cinema), cover = document.createElement('img');
    var state = 'closed', from = null, src = null, timer = 0, idle = 0, raf = 0, frame = 0, lastSec = -1;
    var scrubbing = false, pushed = false, restoreMode = '', down = { idle: false, type: 'mouse' };
    var EASE_IN = 'transform .95s cubic-bezier(.16, 1, .3, 1), border-radius .95s cubic-bezier(.16, 1, .3, 1)';
    var EASE_OUT = 'transform .8s cubic-bezier(.65, 0, .25, 1), border-radius .8s cubic-bezier(.65, 0, .25, 1)';
    var noop = function () {};
    cover.className = 'cinema__cover'; cover.alt = ''; cover.setAttribute('aria-hidden', 'true');
    stage.insertBefore(cover, video.nextSibling);

    function fmt(t) { t = Math.max(0, Math.floor(t || 0)); return Math.floor(t / 60) + ':' + ('0' + t % 60).slice(-2); }
    function screenOf(box) { return $('[data-cine-open]', box); }

    // onde o vídeo fica no modo cinema: centralizado, o maior possível
    function layout() {
      var vw = window.innerWidth, vh = window.innerHeight;
      var ratio = video.videoWidth ? video.videoWidth / video.videoHeight : 16 / 9;
      var padX = vw < 700 ? 0 : Math.round(vw * .06);
      var padY = vh < 520 ? 0 : Math.round(Math.min(110, Math.max(56, vh * .1)));
      var w = Math.min(vw - padX * 2, (vh - padY * 2) * ratio), h = w / ratio;
      var r = { x: Math.round((vw - w) / 2), y: Math.round((vh - h) / 2), w: Math.round(w), h: Math.round(h) };
      cinema.style.setProperty('--c-x', r.x + 'px');
      cinema.style.setProperty('--c-y', r.y + 'px');
      cinema.style.setProperty('--c-w', r.w + 'px');
      cinema.style.setProperty('--c-h', r.h + 'px');
      cinema.style.setProperty('--c-bar', r.y + 'px');
      return r;
    }
    // transforma o palco (já no centro) para que pareça estar sobre a tela pequena
    function placeOver(r, el) {
      var b = el.getBoundingClientRect(), k = b.width / r.w;
      var radius = parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0;
      stage.style.transform = 'translate(' + (b.left - r.x) + 'px,' + (b.top - r.y) + 'px) scale(' + k + ',' + (b.height / r.h) + ')';
      stage.style.borderRadius = (radius / k) + 'px';
    }

    function sync() {
      cinema.classList.toggle('is-paused', video.paused);
      cinema.classList.toggle('is-muted', video.muted);
      btnPlay.setAttribute('aria-label', video.paused ? 'Reproduzir' : 'Pausar');
      btnSound.setAttribute('aria-label', video.muted ? 'Ativar som' : 'Desligar som');
      if (video.paused) { clearTimeout(idle); cinema.classList.remove('is-idle'); }
      else wake();
    }
    function wake() {
      cinema.classList.remove('is-idle');
      clearTimeout(idle);
      if (state === 'open' && !video.paused) {
        idle = setTimeout(function () { if (!video.paused && !scrubbing) cinema.classList.add('is-idle'); }, 2600);
      }
    }
    function drawGlow() { if (glowCtx && video.readyState >= 2) { try { glowCtx.drawImage(video, 0, 0, glow.width, glow.height); } catch (e) {} } }
    function tick() {
      raf = requestAnimationFrame(tick);
      var d = video.duration || 0, t = video.currentTime || 0;
      if (!scrubbing) fill.style.transform = 'scaleX(' + (d ? Math.min(1, t / d) : 0) + ')';
      var sec = Math.floor(t);
      if (sec !== lastSec) {
        lastSec = sec; tNow.textContent = fmt(t);
        track.setAttribute('aria-valuenow', sec);
        track.setAttribute('aria-valuetext', fmt(t) + ' de ' + fmt(d));
      }
      if (++frame % 5 === 0 && !video.paused) drawGlow();
    }
    function play(withSound) {
      video.muted = !withSound;
      var p = video.play();
      if (p && p.catch) p.catch(function (e) {
        // sem permissão para tocar com som: toca sem som e mostra o botão de som
        if (e && e.name === 'NotAllowedError' && !video.muted) { video.muted = true; video.play().catch(noop); }
      });
    }

    function open(box) {
      if (state !== 'closed') return;
      var el = screenOf(box);
      from = box;
      clearTimeout(timer);
      cinema.style.setProperty('--c-accent', getComputedStyle(box).getPropertyValue('--p-accent').trim() || '#3ef7cd');
      cinema.setAttribute('aria-label', (box.getAttribute('data-label') || 'Vídeo') + ' em modo cinema');
      cinema.classList.remove('is-error');
      msg.hidden = true;
      cover.src = box.getAttribute('data-poster') || '';
      video.poster = cover.src;
      if (src !== box.getAttribute('data-src')) { src = box.getAttribute('data-src'); video.src = src; }
      var d = video.duration || 0;
      if (!d || video.currentTime < 2 || video.currentTime > d - 2) { try { video.currentTime = 0; } catch (e) {} }
      play(true);

      cinema.classList.add('is-covered');
      cinema.classList.toggle('is-hint', window.matchMedia('(max-width: 760px) and (orientation: portrait)').matches);
      cinema.hidden = false;
      root.classList.add('is-cinema');
      var r = layout();
      stage.style.transition = 'none';
      if (!reduceMotion) placeOver(r, el);
      box.classList.add('is-out');
      void stage.offsetWidth;
      state = 'opening';
      lastSec = -1;
      cancelAnimationFrame(raf); tick();
      requestAnimationFrame(function () {
        if (state !== 'opening') return;
        cinema.classList.add('is-open');
        stage.style.transition = reduceMotion ? 'none' : EASE_IN;
        stage.style.transform = '';
        stage.style.borderRadius = '';
      });
      setTimeout(function () { if (state === 'opening') cinema.classList.remove('is-covered'); }, reduceMotion ? 0 : 420);
      timer = setTimeout(function () {
        state = 'open';
        stage.style.transition = '';
        cinema.classList.add('is-ready');
        drawGlow(); wake();
      }, reduceMotion ? 200 : 950);
      btnClose.focus({ preventScroll: true });
      // o botão voltar do celular fecha o cinema (sem mexer na rolagem da página)
      try {
        restoreMode = history.scrollRestoration;
        if (restoreMode) history.scrollRestoration = 'manual';
        history.pushState({ mpvCinema: 1 }, ''); pushed = true;
      } catch (e) { pushed = false; }
    }

    function close(fromHistory) {
      if (state === 'closed' || state === 'closing') return;
      clearTimeout(timer); clearTimeout(idle);
      state = 'closing';
      if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(noop);
      video.pause();
      var r = { x: stage.offsetLeft, y: stage.offsetTop, w: stage.offsetWidth, h: stage.offsetHeight };
      cinema.classList.remove('is-ready', 'is-idle', 'is-open');
      cinema.classList.add('is-closing', 'is-covered');
      stage.style.transition = reduceMotion ? 'none' : EASE_OUT;
      if (!reduceMotion) placeOver(r, screenOf(from));
      timer = setTimeout(function () {
        cinema.hidden = true;
        cinema.classList.remove('is-closing', 'is-covered', 'is-hint');
        stage.style.transition = 'none'; stage.style.transform = ''; stage.style.borderRadius = '';
        from.classList.remove('is-out');
        root.classList.remove('is-cinema');
        cancelAnimationFrame(raf);
        state = 'closed';
        if (restoreMode) { try { history.scrollRestoration = restoreMode; } catch (e) {} }
        screenOf(from).focus({ preventScroll: true });
      }, reduceMotion ? 220 : 820);
      if (!fromHistory && pushed) { pushed = false; try { history.back(); } catch (e) {} }
    }
    window.addEventListener('popstate', function () { if (pushed && state !== 'closed') { pushed = false; close(true); } });

    $$('[data-cine]').forEach(function (box) {
      var el = screenOf(box), poster = $('[data-cine-poster]', box);
      // sem a capa (arquivos do vídeo ainda não enviados), o espaço do vídeo some
      if (poster) poster.addEventListener('error', function () { box.parentNode.hidden = true; });
      el.addEventListener('click', function () { open(box); });
    });

    // vídeo
    ['play', 'pause', 'volumechange'].forEach(function (ev) { video.addEventListener(ev, sync); });
    video.addEventListener('loadedmetadata', function () {
      var d = video.duration || 0;
      tDur.textContent = fmt(Math.round(d));
      track.setAttribute('aria-valuemax', Math.floor(d));
      if (from) $$('[data-cine-dur]', from).forEach(function (n) { n.textContent = fmt(Math.round(d)); });
      if (state === 'open') layout();
    });
    video.addEventListener('loadeddata', drawGlow);
    video.addEventListener('seeked', drawGlow);
    video.addEventListener('ended', function () {
      setTimeout(function () { if (state === 'open' && video.ended) close(); }, 700);
    });
    video.addEventListener('error', function () {
      if (!video.getAttribute('src')) return;
      cinema.classList.add('is-error');
      msg.hidden = false;
    });

    // cliques: no filme pausa/continua; fora dele fecha.
    // No celular, com os controles escondidos, o primeiro toque só mostra os controles.
    cinema.addEventListener('pointerdown', function (e) {
      down = { idle: cinema.classList.contains('is-idle'), type: e.pointerType || 'mouse' };
      wake();
    }, true);
    cinema.addEventListener('pointermove', function (e) { if (e.pointerType === 'mouse' && state === 'open') wake(); });
    function quietTap() { return down.idle && down.type !== 'mouse'; }
    stage.addEventListener('click', function (e) {
      if (state !== 'open' || e.target.closest('.cinema__ui') || quietTap()) return;
      if (video.paused) play(!video.muted); else video.pause();
    });
    $$('[data-cinema-close]', cinema).forEach(function (b) {
      b.addEventListener('click', function () { if (b === btnClose || !quietTap()) close(); });
    });
    btnPlay.addEventListener('click', function () { if (video.paused) play(!video.muted); else video.pause(); });
    btnSound.addEventListener('click', function () { video.muted = !video.muted; });

    // linha do tempo: arrastar ou clicar para ir a outro ponto
    function seekAt(x) {
      var b = track.getBoundingClientRect(), k = Math.min(1, Math.max(0, (x - b.left) / b.width));
      fill.style.transform = 'scaleX(' + k + ')';
      if (video.duration) video.currentTime = k * video.duration;
    }
    track.addEventListener('pointerdown', function (e) {
      scrubbing = true;
      try { track.setPointerCapture(e.pointerId); } catch (err) {}
      seekAt(e.clientX);
    });
    track.addEventListener('pointermove', function (e) { if (scrubbing) seekAt(e.clientX); });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (ev) {
      track.addEventListener(ev, function () { if (scrubbing) { scrubbing = false; wake(); } });
    });

    // tela cheia de verdade (onde o navegador permite)
    if (cinema.requestFullscreen && document.fullscreenEnabled) {
      btnFs.hidden = false;
      btnFs.addEventListener('click', function () {
        if (document.fullscreenElement) { document.exitFullscreen().catch(noop); return; }
        cinema.requestFullscreen().then(function () {
          try { screen.orientation.lock('landscape').catch(noop); } catch (e) {}
        }).catch(noop);
      });
      document.addEventListener('fullscreenchange', function () {
        btnFs.setAttribute('aria-label', document.fullscreenElement ? 'Sair da tela cheia' : 'Tela cheia');
        if (!document.fullscreenElement) { try { screen.orientation.unlock(); } catch (e) {} }
      });
    }

    window.addEventListener('resize', function () { if (state === 'open') layout(); });
    // a página de trás não rola enquanto o cinema está aberto
    cinema.addEventListener('wheel', function (e) { e.preventDefault(); }, { passive: false });
    cinema.addEventListener('touchmove', function (e) { e.preventDefault(); }, { passive: false });

    document.addEventListener('keydown', function (e) {
      if (state === 'closed') return;
      var k = e.key, onBtn = e.target.closest && e.target.closest('button');
      if (k === 'Escape') { e.preventDefault(); close(); return; }
      if (state !== 'open') return;
      wake();
      if (k === 'Tab') {
        var f = [btnPlay, track, btnSound, btnFs, btnClose].filter(function (n) { return !n.hidden; });
        var i = f.indexOf(document.activeElement);
        if (i === -1 || (e.shiftKey && i === 0) || (!e.shiftKey && i === f.length - 1)) {
          e.preventDefault();
          f[e.shiftKey ? f.length - 1 : 0].focus();
        }
        return;
      }
      if ((k === ' ' || k === 'Enter') && onBtn) return;
      if (k === ' ' || k === 'k' || k === 'K') { e.preventDefault(); if (video.paused) play(!video.muted); else video.pause(); }
      else if (k === 'm' || k === 'M') { video.muted = !video.muted; }
      else if (k === 'f' || k === 'F') { if (!btnFs.hidden) btnFs.click(); }
      else if (k === 'ArrowRight' || k === 'ArrowLeft') {
        e.preventDefault();
        if (video.duration) video.currentTime = Math.min(video.duration, Math.max(0, video.currentTime + (k === 'ArrowRight' ? 5 : -5)));
      }
      else if (k === 'Home' || k === 'End' || k === 'PageUp' || k === 'PageDown' || k === 'ArrowUp' || k === 'ArrowDown') e.preventDefault();
    });
  })();

  /* ---------- Elas: topo em carrossel ----------
     Primeiro a Pra. Luciana, depois os 4 encontros (cartaz, líder e WhatsApp dela).
     Passa sozinho (a barrinha dourada marca o tempo), para com o mouse em cima ou com
     o foco do teclado dentro, e troca arrastando para o lado. Toda vez que a página do
     Elas abre, começa de novo pela pastora. */
  var ehc = $('[data-ehc]');
  if (ehc) {
    var hSlides = $$('[data-ehc-slide]', ehc), hSegs = $$('[data-ehc-go]', ehc);
    var hN = hSlides.length, hI = 0, hHover = false, hSeen = false;
    ehc.style.setProperty('--ehc-time', '7s');
    if (reduceMotion) ehc.classList.add('is-static');
    function hSync() { ehc.classList.toggle('is-paused', hHover || !hSeen); }
    function hGo(i) {
      hI = (i + hN) % hN;
      hSlides.forEach(function (sl, k) {
        var on = k === hI;
        sl.classList.toggle('is-active', on);
        sl.setAttribute('aria-hidden', on ? 'false' : 'true');
        if (on) sl.removeAttribute('inert'); else sl.setAttribute('inert', '');
      });
      hSegs.forEach(function (b, k) {
        b.classList.remove('is-active');
        b.classList.toggle('is-done', k < hI);
        b.setAttribute('aria-selected', k === hI ? 'true' : 'false');
      });
      var seg = hSegs[hI];
      if (seg) { void seg.offsetWidth; seg.classList.add('is-active'); }
    }
    hSegs.forEach(function (b, k) {
      b.addEventListener('click', function () { hGo(k); });
      if (!reduceMotion) $('i', b).addEventListener('animationend', function () { if (k === hI) hGo(hI + 1); });
    });
    var hPrev = $('[data-ehc-prev]', ehc), hNext = $('[data-ehc-next]', ehc);
    if (hPrev) hPrev.addEventListener('click', function () { hGo(hI - 1); });
    if (hNext) hNext.addEventListener('click', function () { hGo(hI + 1); });
    ehc.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { hGo(hI + 1); e.preventDefault(); }
      else if (e.key === 'ArrowLeft') { hGo(hI - 1); e.preventDefault(); }
    });
    // arrastar para o lado (celular e mouse)
    var hArea = $('.ehc__slides', ehc), hx = null, hy = 0;
    hArea.addEventListener('pointerdown', function (e) { hx = e.clientX; hy = e.clientY; });
    hArea.addEventListener('pointercancel', function () { hx = null; });
    hArea.addEventListener('dragstart', function (e) { e.preventDefault(); });
    hArea.addEventListener('pointerup', function (e) {
      if (hx === null) return;
      var dx = e.clientX - hx, dy = e.clientY - hy; hx = null;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) hGo(hI + (dx < 0 ? 1 : -1));
    });
    var hMedia = window.matchMedia('(hover: hover)');
    ehc.addEventListener('mouseenter', function () { if (hMedia.matches) { hHover = true; hSync(); } });
    ehc.addEventListener('mouseleave', function () { hHover = false; hSync(); });
    // só o foco pelo teclado pausa; clicar nas setas não deixa o carrossel parado
    ehc.addEventListener('focusin', function (e) { if (e.target.matches(':focus-visible')) { hHover = true; hSync(); } });
    ehc.addEventListener('focusout', function (e) { if (!ehc.contains(e.relatedTarget)) { hHover = false; hSync(); } });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (en) { hSeen = en[0].isIntersecting; hSync(); }, { threshold: 0 }).observe(ehc);
    } else { hSeen = true; }
    var hPage = ehc.closest('[data-view]');
    if (hPage && 'MutationObserver' in window) {
      new MutationObserver(function () { if (!hPage.hidden) { hHover = false; hGo(0); hSync(); } })
        .observe(hPage, { attributes: true, attributeFilter: ['hidden'] });
    }
    hGo(0); hSync();
  }

  /* ---------- Carrossel de ministérios (topo) ---------- */
  /* "CIRCUITO VIDA": a letra é estreitada até caber na largura do slide (como na arte) */
  var mcFits = Array.prototype.slice.call(document.querySelectorAll('[data-mc-fit]'));
  function mcFit() {
    mcFits.forEach(function (p) {
      var inner = p.firstElementChild, slide = p.closest('.mc__slide');
      if (!inner || !slide || !inner.offsetWidth) return;
      var alvo = slide.clientWidth * (slide.clientWidth < 761 ? 0.9 : 0.94);
      inner.style.setProperty('--sx', (alvo / inner.offsetWidth).toFixed(4));
    });
  }
  if (mcFits.length) {
    mcFit();
    window.addEventListener('resize', mcFit);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(mcFit);
    window.addEventListener('load', mcFit);
  }

  /* ---------- Encontros do Intense: o palco fica parado e só os elementos mudam ---------- */
  var ilid = $('[data-ilid]');
  if (ilid) (function () {
    var palco = $('[data-ilid-palco]', ilid), sl = $$('.ilid__slide', palco), infos = $$('.ilid__info', ilid), abas = $$('[data-ilid-go]', ilid), lids = $$('.ilid__lid', ilid), atual = 0;
    // a faixa da frente repete o nome do encontro
    sl.forEach(function (s) {
      var f = document.createElement('div'), d = document.createElement('div'), nome = $('h3', s).textContent.trim(), pedaco = '';
      f.className = 'ilid__faixa'; f.setAttribute('aria-hidden', 'true');
      for (var i = 0; i < 12; i++) pedaco += '<span><b></b><svg viewBox="0 0 120 120"><path d="M82 2 42 58h19L33 116l45-66H59L82 2z"/></svg></span>';
      d.innerHTML = pedaco; $$('b', d).forEach(function (b) { b.textContent = nome.toLowerCase(); });
      f.appendChild(d); s.appendChild(f);
      var n = $('.ilid__nome', s), eco = n.cloneNode(true); eco.classList.add('ilid__eco'); s.insertBefore(eco, n);
    });
    function vai(n, lado) {
      n = (n + sl.length) % sl.length;
      if (n === atual) return;
      lado = lado || (n > atual ? 1 : -1);
      var sai = sl[atual], entra = sl[n], mexe = $$('.ilid__gente, .ilid__faixa', entra);
      // quem entra espera do lado certo, sem animar até lá
      mexe.forEach(function (e) { e.style.transition = 'none'; });
      entra.style.setProperty('--lado', lado); void entra.offsetWidth;
      mexe.forEach(function (e) { e.style.transition = ''; });
      sai.style.setProperty('--lado', -lado);
      atual = n; marca();
      palco.classList.remove('is-raio'); void palco.offsetWidth; palco.classList.add('is-raio');
    }
    function marca() {
      palco.setAttribute('data-cor', sl[atual].getAttribute('data-cor'));
      sl.forEach(function (s, i) { s.classList.toggle('is-active', i === atual); s.setAttribute('aria-hidden', i === atual ? 'false' : 'true'); s.setAttribute('aria-label', (i + 1) + ' de ' + sl.length); });
      infos.forEach(function (s, i) { s.classList.toggle('is-active', i === atual); });
      lids.forEach(function (l, i) { l.classList.toggle('is-active', i === atual); }); abreLider(null);
      abas.forEach(function (b, i) { b.classList.toggle('is-active', i === atual); b.setAttribute('aria-pressed', i === atual ? 'true' : 'false'); });
    }
    // pílula "Líderes": abre e fecha os contatos do encontro que está na tela
    function abreLider(l) {
      lids.forEach(function (x) { var on = x === l; x.classList.toggle('is-aberta', on); $('.ilid__pilula', x).setAttribute('aria-expanded', on ? 'true' : 'false'); });
    }
    lids.forEach(function (l) { $('.ilid__pilula', l).addEventListener('click', function () { abreLider(l.classList.contains('is-aberta') ? null : l); }); });
    document.addEventListener('click', function (e) { if (!e.target.closest('.ilid__lid')) abreLider(null); });
    ilid.addEventListener('keydown', function (e) { var a = $('.ilid__lid.is-aberta', ilid); if (e.key === 'Escape' && a) { abreLider(null); $('.ilid__pilula', a).focus(); } });
    $('[data-ilid-prev]', ilid).addEventListener('click', function () { vai(atual - 1, -1); });
    $('[data-ilid-next]', ilid).addEventListener('click', function () { vai(atual + 1, 1); });
    abas.forEach(function (b, i) { b.addEventListener('click', function () { vai(i); }); });
    ilid.addEventListener('keydown', function (e) { if (e.key === 'ArrowRight') vai(atual + 1, 1); if (e.key === 'ArrowLeft') vai(atual - 1, -1); });
    // arrastar com o dedo (ou o mouse): os líderes acompanham e o nome vai para o outro lado
    var x0 = null, y0 = 0;
    function solta(e) {
      if (x0 === null) return;
      var dx = e.clientX - x0, dy = e.clientY - y0; x0 = null;
      palco.classList.remove('is-drag'); palco.style.setProperty('--arr', '0px');
      if (e.type === 'pointerup' && Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) vai(atual + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
    }
    palco.addEventListener('pointerdown', function (e) { if (e.target.closest('button')) return; x0 = e.clientX; y0 = e.clientY; });
    window.addEventListener('pointermove', function (e) {
      if (x0 !== null) { palco.classList.add('is-drag'); palco.style.setProperty('--arr', Math.max(-160, Math.min(160, e.clientX - x0)) + 'px'); }
      else if (e.pointerType === 'mouse' && !reduceMotion && palco.contains(e.target)) palco.style.setProperty('--mx', ((e.clientX / window.innerWidth - .5) * 2).toFixed(3));
    }, { passive: true });
    window.addEventListener('pointerup', solta); window.addEventListener('pointercancel', solta);
    marca();
    if ('IntersectionObserver' in window && !reduceMotion) {
      ilid.classList.add('is-espera');
      new IntersectionObserver(function (en, io) { if (en[0].isIntersecting) { ilid.classList.remove('is-espera'); io.disconnect(); } }, { threshold: 0.35 }).observe(palco);
    }
  })();

  /* varal de fotos do Voltz: no computador, arrasta com o mouse (no celular é a rolagem do próprio dedo) */
  var varal = $('[data-ivaral]');
  if (varal) (function () {
    var x0 = null, s0 = 0;
    varal.addEventListener('pointerdown', function (e) { if (e.pointerType === 'mouse' && e.button === 0) { x0 = e.clientX; s0 = varal.scrollLeft; } });
    window.addEventListener('pointermove', function (e) { if (x0 === null) return; varal.classList.add('is-drag'); varal.scrollLeft = s0 - (e.clientX - x0); });
    ['pointerup', 'pointercancel', 'blur'].forEach(function (n) { window.addEventListener(n, function () { x0 = null; varal.classList.remove('is-drag'); }); });
  })();

  var mc = $('[data-mc]');
  if (mc) {
    var mSlides = $$('.mc__slide', mc);
    var segs = $$('.mc__seg', mc);
    var pauseBtn = $('[data-mc-pause]', mc);
    var mIndex = 0, userPaused = reduceMotion, hoverPaused = false, inView = true;
    mc.style.setProperty('--mc-time', '7s');
    if (!isReady) mc.classList.add('is-waiting');
    function syncPause() {
      mc.classList.toggle('is-paused', userPaused || hoverPaused || !inView || mc.classList.contains('is-waiting'));
      pauseBtn.setAttribute('aria-label', userPaused ? 'Continuar carrossel' : 'Pausar carrossel');
    }
    function mGo(i) {
      mIndex = (i + mSlides.length) % mSlides.length;
      mSlides.forEach(function (s, n) {
        var on = n === mIndex;
        s.classList.toggle('is-active', on);
        s.setAttribute('aria-hidden', on ? 'false' : 'true');
        if (on) s.removeAttribute('inert'); else s.setAttribute('inert', '');
      });
      segs.forEach(function (b, n) {
        b.classList.remove('is-active');
        b.classList.toggle('is-done', n < mIndex);
        b.setAttribute('aria-selected', n === mIndex ? 'true' : 'false');
      });
      var seg = segs[mIndex]; void seg.offsetWidth; seg.classList.add('is-active');
    }
    segs.forEach(function (b, n) {
      b.addEventListener('click', function () { mGo(n); });
      $('i', b).addEventListener('animationend', function () { if (n === mIndex && !userPaused) mGo(mIndex + 1); });
    });
    pauseBtn.addEventListener('click', function () { userPaused = !userPaused; syncPause(); });
    /* setinhas dos lados: foto anterior e próxima */
    var mPrev = $('[data-mc-prev]', mc), mNext = $('[data-mc-next]', mc);
    if (mPrev) mPrev.addEventListener('click', function () { mGo(mIndex - 1); });
    if (mNext) mNext.addEventListener('click', function () { mGo(mIndex + 1); });
    mc.addEventListener('mouseenter', function () { hoverPaused = true; syncPause(); });
    mc.addEventListener('mouseleave', function () { hoverPaused = false; syncPause(); });
    mc.addEventListener('focusin', function () { hoverPaused = true; syncPause(); });
    mc.addEventListener('focusout', function () { hoverPaused = false; syncPause(); });
    var mx0 = null, my0 = null;
    mc.addEventListener('pointerdown', function (e) { if (e.target.closest('.mc__arrow, .mc__bar')) { mx0 = null; return; } mx0 = e.clientX; my0 = e.clientY; });
    mc.addEventListener('pointercancel', function () { mx0 = null; });
    mc.addEventListener('pointerup', function (e) {
      if (mx0 === null) return;
      var dx = e.clientX - mx0, dy = e.clientY - my0;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) mGo(mIndex + (dx < 0 ? 1 : -1));
      mx0 = null;
    });
    document.addEventListener('keydown', function (e) {
      if (!mc.contains(document.activeElement)) return;
      if (e.key === 'ArrowRight') mGo(mIndex + 1);
      if (e.key === 'ArrowLeft') mGo(mIndex - 1);
    });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (en) { inView = en[0].isIntersecting; syncPause(); }, { threshold: 0.2 }).observe(mc);
    }
    mGo(0); syncPause();
    onReady(function () { mc.classList.remove('is-waiting'); mGo(mIndex); syncPause(); });

    /* o topo rola junto com a página (sem efeito de profundidade: as fotos não somem
       atrás da seção de baixo); só a colagem do "Visite" ainda se move devagar */
    var visite = $('.visite'), collage = visite ? $('.visite__collage', visite) : null, parTick = false;
    function parallax() {
      parTick = false;
      if (current !== 'home') return;
      var vh = window.innerHeight;
      if (collage) {
        var r = visite.getBoundingClientRect();
        if (r.bottom > 0 && r.top < vh) {
          var p = (r.top + r.height / 2 - vh / 2) / (vh / 2 + r.height / 2);
          collage.style.transform = 'translate3d(0,' + (p * 48).toFixed(1) + 'px,0)';
        }
      }
    }
    if (!reduceMotion) {
      window.addEventListener('scroll', function () { if (!parTick) { parTick = true; requestAnimationFrame(parallax); } }, { passive: true });
      window.addEventListener('resize', parallax);
      parallax();
    }
  }

  /* ---------- Carrossel de pastores ---------- */
  var pc = $('[data-pc]');
  if (pc) {
    var slides = $$('.pc-slide', pc), thumbs = $$('.pc-thumb', pc);
    var counter = $('[data-pc-current]'), index = 0;
    function go(i) {
      index = (i + slides.length) % slides.length;
      slides.forEach(function (s, n) {
        var on = n === index;
        s.classList.toggle('is-active', on);
        s.setAttribute('aria-hidden', on ? 'false' : 'true');
        if (on) s.removeAttribute('inert'); else s.setAttribute('inert', '');
      });
      thumbs.forEach(function (t, n) {
        t.classList.toggle('is-active', n === index);
        t.setAttribute('aria-selected', n === index ? 'true' : 'false');
      });
      if (counter) counter.textContent = String(index + 1).padStart(2, '0');
    }
    $('[data-pc-next]').addEventListener('click', function () { go(index + 1); });
    $('[data-pc-prev]').addEventListener('click', function () { go(index - 1); });
    thumbs.forEach(function (t) { t.addEventListener('click', function () { go(+t.getAttribute('data-pc-go')); }); });
    pc.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { go(index + 1); e.preventDefault(); }
      if (e.key === 'ArrowLeft') { go(index - 1); e.preventDefault(); }
    });
    var track = $('.pc-track', pc), x0 = null, y0 = null;
    track.addEventListener('pointerdown', function (e) { x0 = e.clientX; y0 = e.clientY; });
    track.addEventListener('pointercancel', function () { x0 = null; });
    track.addEventListener('pointerup', function (e) {
      if (x0 === null) return;
      var dx = e.clientX - x0, dy = e.clientY - y0;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) go(index + (dx < 0 ? 1 : -1));
      x0 = null;
    });
    go(0);
  }

  /* ---------- Carrossel de discipuladores: cartão do centro em destaque, vizinhos menores atrás ---------- */
  var cover = $('[data-cover]');
  if (cover) {
    var cCards = $$('[data-cover-card]', cover), cIndex = 0, cNow = $('[data-cover-current]', cover), L = cCards.length;
    function cLayout() {
      var narrow = window.innerWidth < 760;
      cCards.forEach(function (c, n) {
        var o = ((n - cIndex) % L + L) % L; if (o > L / 2) o -= L;
        var a = Math.abs(o), dir = o < 0 ? -1 : 1;
        var x = a === 0 ? 0 : dir * (narrow ? (a === 1 ? 60 : 108) : (a === 1 ? 72 : 132));
        var sc = a === 0 ? 1 : a === 1 ? .82 : .66;
        var op = a === 0 || a === 1 || !narrow ? 1 : 0;
        var dim = a === 0 ? 1 : a === 1 ? .5 : .28;
        var prev = c._o;
        // quando um cartão "dá a volta", ele troca de lado sem atravessar o centro
        if (prev !== undefined && Math.abs(o - prev) > 2) { c.style.transition = 'none'; c.offsetWidth; }
        c.style.transform = 'translateX(' + x + '%) scale(' + sc + ')';
        c.style.opacity = op;
        c.style.filter = dim === 1 ? '' : 'brightness(' + dim + ') saturate(.7)';
        c.style.zIndex = 10 - a;
        c.style.pointerEvents = op ? '' : 'none';
        if (c.style.transition === 'none') { c.offsetWidth; c.style.transition = ''; }
        c._o = o;
        c.classList.toggle('is-active', a === 0);
        c.setAttribute('aria-hidden', a === 0 ? 'false' : 'true');
      });
      if (cNow) cNow.textContent = String(cIndex + 1).padStart(2, '0');
    }
    function cGo(i) { cIndex = ((i % L) + L) % L; cLayout(); }
    $('[data-cover-prev]', cover).addEventListener('click', function () { cGo(cIndex - 1); });
    $('[data-cover-next]', cover).addEventListener('click', function () { cGo(cIndex + 1); });
    cCards.forEach(function (c, n) { c.addEventListener('click', function () { if (n !== cIndex) cGo(n); }); });
    cover.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { cGo(cIndex + 1); e.preventDefault(); }
      if (e.key === 'ArrowLeft') { cGo(cIndex - 1); e.preventDefault(); }
    });
    var cx0 = null, cy0 = null, stage = $('.cover__stage', cover);
    stage.addEventListener('pointerdown', function (e) { cx0 = e.clientX; cy0 = e.clientY; });
    stage.addEventListener('pointercancel', function () { cx0 = null; });
    stage.addEventListener('pointerup', function (e) {
      if (cx0 === null) return;
      var dx = e.clientX - cx0, dy = e.clientY - cy0;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) cGo(cIndex + (dx < 0 ? 1 : -1));
      cx0 = null;
    });
    window.addEventListener('resize', cLayout);
    cLayout();
  }

  /* ---------- MPV Business: catálogo com busca e categorias ---------- */
  var grid = $('[data-biz-grid]');
  if (grid) {
    var data = (window.MPV_NEGOCIOS || []).slice();
    var ORDER = ['Alimentação', 'Beleza', 'Carros', 'Casa', 'Moda', 'Saúde', 'Serviços', 'Tecnologia'];
    var catsBox = $('[data-biz-cats]'), count = $('[data-biz-count]'), empty = $('[data-biz-empty]');
    var qOut = $('[data-biz-q]'), demo = $('[data-biz-demo]'), input = $('#biz-q');
    var state = { cat: 'Todos', q: '' };
    var PIN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.4"/></svg>';
    var WA_I = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 19.5l1.1-3.9A8 8 0 1 1 8.6 18.6z"/><path d="M9.2 8.6c.2-.5.5-.5.8-.5h.5c.2 0 .4.1.5.4l.6 1.5c.1.2 0 .4-.1.6l-.5.6c.6 1.1 1.5 2 2.6 2.6l.6-.5c.2-.1.4-.2.6-.1l1.5.6c.3.1.4.3.4.5v.5c0 .3 0 .6-.5.8-.6.3-1.6.4-2.9-.2a9 9 0 0 1-4.4-4.4c-.6-1.3-.5-2.3-.2-2.9z" class="dot"/></svg>';
    var IG_I = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.3" cy="6.7" r=".8" class="dot"/></svg>';
    function norm(s) { return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(); }
    function initials(n) { return String(n || '').split(/\s+/).filter(Boolean).slice(0, 2).map(function (w) { return w[0]; }).join('').toUpperCase(); }
    function montarCats() {
      var cats = ['Todos'].concat(ORDER.filter(function (c) { return data.some(function (d) { return d.categoria === c; }); }));
      data.forEach(function (d) { if (d.categoria && cats.indexOf(d.categoria) < 0) cats.push(d.categoria); });
      if (cats.indexOf(state.cat) < 0) state.cat = 'Todos';
      catsBox.innerHTML = cats.map(function (c) {
        var n = c === 'Todos' ? data.length : data.filter(function (d) { return d.categoria === c; }).length;
        return '<button type="button" class="biz-cat" data-cat="' + esc(c) + '" aria-pressed="false">' + esc(c) + ' <small>' + n + '</small></button>';
      }).join('');
    }
    montarCats();
    // negócios liberados pelos pastores no painel (js/mpv-business.js): entram no
    // catálogo junto com os de js/negocios.js; havendo negócios de verdade, os exemplos saem
    window.MPV_CATALOGO_JUNTAR = function (novos) {
      if (!novos || !novos.length) return;
      data = data.filter(function (d) { return !d.exemplo; }).concat(novos);
      montarCats(); render();
    };
    catsBox.addEventListener('click', function (e) {
      var b = e.target.closest('[data-cat]'); if (!b) return;
      state.cat = b.getAttribute('data-cat'); render();
    });
    function card(d) {
      var demoCard = !!d.exemplo, num = digits(d.whatsapp), ig = (d.instagram || '').replace('@', '').trim();
      var msg = 'Olá' + (d.dono ? ', ' + d.dono : '') + '! Vi ' + (d.nome || 'o seu negócio') + ' no MPV Business da Palavra da Vida.';
      var wa = demoCard || !num
        ? '<span class="biz-btn biz-btn--wa is-demo">' + WA_I + 'WhatsApp</span>'
        : '<a class="biz-btn biz-btn--wa" href="' + esc(waLink(num, msg)) + '" target="_blank" rel="noopener">' + WA_I + 'WhatsApp</a>';
      var igB = ig && !demoCard
        ? '<a class="biz-btn biz-btn--ig" href="https://www.instagram.com/' + esc(ig) + '/" target="_blank" rel="noopener">' + IG_I + 'Instagram</a>'
        : (demoCard ? '<span class="biz-btn biz-btn--ig is-demo">' + IG_I + 'Instagram</span>' : '');
      return '<li class="biz-card">' +
        (demoCard ? '<span class="biz-card__demo">Exemplo</span>' : '') +
        '<p class="biz-card__type">' + esc(d.tipo || d.categoria) + '</p>' +
        '<h3>' + esc(d.nome) + '</h3>' +
        (d.dono ? '<p class="biz-card__owner"><span class="biz-card__avatar">' + esc(initials(d.dono)) + '</span>' + esc(d.dono) + '</p>' : '') +
        (d.descricao ? '<p class="biz-card__desc">' + esc(d.descricao) + '</p>' : '') +
        (d.local ? '<p class="biz-card__place">' + PIN + esc(d.local) + '</p>' : '') +
        (d.tags && d.tags.length ? '<div class="biz-card__tags">' + d.tags.map(function (t) { return '<span>' + esc(t) + '</span>'; }).join('') + '</div>' : '') +
        '<div class="biz-card__btns">' + wa + igB + '</div></li>';
    }
    function render() {
      var words = norm(state.q).split(/\s+/).filter(Boolean);
      var list = data.filter(function (d) {
        if (state.cat !== 'Todos' && d.categoria !== state.cat) return false;
        var hay = norm([d.nome, d.tipo, d.dono, d.categoria, d.descricao, d.local, (d.tags || []).join(' ')].join(' '));
        return words.every(function (w) { return hay.indexOf(w) >= 0; });
      });
      $$('[data-cat]', catsBox).forEach(function (b) {
        var on = b.getAttribute('data-cat') === state.cat;
        b.classList.toggle('is-active', on); b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      grid.innerHTML = list.map(card).join('');
      var txt = list.length + (list.length === 1 ? ' resultado' : ' resultados');
      if (state.q) txt += ' para “' + state.q + '”';
      if (state.cat !== 'Todos') txt += ' em ' + state.cat;
      count.textContent = txt;
      empty.hidden = list.length > 0;
      qOut.textContent = state.q || state.cat;
      demo.hidden = !data.some(function (d) { return d.exemplo; }) || !list.length;
    }
    var t = null;
    input.addEventListener('input', function () { clearTimeout(t); t = setTimeout(function () { state.q = input.value.trim(); render(); }, 120); });
    $('[data-biz-search]').addEventListener('submit', function (e) { e.preventDefault(); state.q = input.value.trim(); render(); });
    render();

    // a barra "Você tem um negócio?" só aparece enquanto a pessoa olha o catálogo
    var bar = $('[data-biz-bar]');
    if (bar && 'IntersectionObserver' in window) {
      bar.classList.add('is-off');
      new IntersectionObserver(function (en) { bar.classList.toggle('is-off', !en[0].isIntersecting); }, { threshold: 0.05 }).observe(grid);
    }
  }

  /* ---------- Formulários em etapas (cadastro de negócio e anúncio do mural) ----------
     Bibliotecas externas: Tom Select (listas), IMask (máscaras) e Just-validate (validação).
     As regras ficam nos próprios campos: data-req (obrigatório, com a mensagem),
     data-min/data-min-msg, data-mask="phone|instagram|money" e data-ts (lista; "create"
     permite digitar uma opção nova). Se alguma biblioteca não carregar, o formulário
     continua funcionando com a validação do navegador. */
  function initWizard(wiz) {
    var wsteps = $$('[data-wstep]', wiz), wi = 0, wtotal = wsteps.length - 1;
    var wbar = $('[data-wizard-bar]', wiz), wcount = $('[data-wizard-count]', wiz);
    var wback = $('[data-wizard-back]', wiz), wnext = $('[data-wizard-next]', wiz), wsend = $('[data-wizard-send]', wiz);
    var wdone = $('[data-wdone]', wiz), wdoneMsg = $('[data-wdone-msg]', wiz), wreview = $('[data-wreview]', wiz);
    var selects = {}, validator = null, rules = {};
    var DM = 'https://ig.me/m/palavradavidaonline';

    $$('[data-req], [data-mask="phone"]', wiz).forEach(function (f) {
      var r = [];
      if (f.hasAttribute('data-req')) r.push({ rule: 'required', errorMessage: f.getAttribute('data-req') });
      if (f.hasAttribute('data-min')) r.push({ rule: 'minLength', value: +f.getAttribute('data-min'), errorMessage: f.getAttribute('data-min-msg') || 'Escreva um pouco mais.' });
      if (f.getAttribute('data-mask') === 'phone') r.push({ validator: function (v) { return !v || digits(v).length >= 10; }, errorMessage: 'Confira o número com o DDD.' });
      rules['#' + f.id] = r;
    });
    $$('select[data-ts]', wiz).forEach(function (sel) {
      if (!window.TomSelect) return;
      var create = sel.getAttribute('data-ts') === 'create';
      selects[sel.id] = new TomSelect(sel, {
        create: create, createOnBlur: create, persist: false, maxItems: 1, openOnFocus: false, closeAfterSelect: true, refreshThrottle: 0,
        placeholder: sel.options[0] ? sel.options[0].text : '',
        onItemAdd: function () {
          var self = this;
          setTimeout(function () { self.close(); self.blur(); }, 0);
          if (validator && rules['#' + sel.id]) validator.revalidateField('#' + sel.id);
        },
        render: {
          option_create: function (d, escape) { return '<div class="create">Usar <strong>' + escape(d.input) + '</strong></div>'; },
          no_results: function () { return '<div class="no-results">' + (create ? 'Digite para criar uma opção' : 'Nenhuma opção') + '</div>'; }
        }
      });
      // um clique na caixa já mostra as opções (sem precisar digitar)
      var ts = selects[sel.id];
      ts.control.addEventListener('click', function () { if (!ts.isOpen) ts.open(); });
    });
    if (window.IMask) {
      $$('[data-mask]', wiz).forEach(function (f) {
        var m = f.getAttribute('data-mask');
        if (m === 'phone') IMask(f, { mask: '(00) 0 0000-0000' });
        if (m === 'instagram') IMask(f, { mask: /^@?[A-Za-z0-9._]{0,30}$/ });
        if (m === 'money') IMask(f, { mask: 'R$ num', blocks: { num: { mask: Number, thousandsSeparator: '.', radix: ',', mapToRadix: ['.'], scale: 2, min: 0, max: 9999999 } } });
      });
    }
    if (window.JustValidate) {
      validator = new JustValidate(wiz, { errorFieldCssClass: 'is-invalid', errorLabelCssClass: 'wfield__error', focusInvalidField: false, lockForm: false, validateBeforeSubmitting: false });
      Object.keys(rules).forEach(function (sel) { validator.addField(sel, rules[sel], { errorsContainer: $(sel, wiz).closest('.wfield') }); });
    } else {
      $$('[data-req]', wiz).forEach(function (f) { f.required = true; });
    }
    function fieldOf(step) { return $('input, select, textarea', step); }
    function valueOf(f) { return f.tagName === 'SELECT' && selects[f.id] ? String(selects[f.id].getValue()) : f.value.trim(); }
    function validStep(k) {
      var f = fieldOf(wsteps[k]);
      if (!f || !rules['#' + f.id]) return Promise.resolve(true);
      if (validator) return validator.revalidateField('#' + f.id);
      return Promise.resolve(f.reportValidity());
    }
    function fillReview() {
      wreview.innerHTML = wsteps.slice(0, wtotal).map(function (st, n) {
        var f = fieldOf(st), v = valueOf(f);
        return '<div><dt>' + esc(f.name) + '</dt><dd' + (v ? '' : ' class="is-empty"') + '>' + esc(v || 'Não informado') + '</dd>' +
          '<button type="button" class="wlink" data-goto="' + n + '">Editar</button></div>';
      }).join('');
    }
    function wShow(k, backward, focus) {
      wi = k;
      wsteps.forEach(function (st, n) { st.classList.toggle('is-active', n === k); st.classList.toggle('is-back', n === k && !!backward); });
      var review = wsteps[k].hasAttribute('data-review');
      wiz.classList.toggle('is-review', review);
      wbar.style.width = ((k + 1) / wsteps.length * 100) + '%';
      wcount.textContent = review ? 'Revise antes de enviar' : 'Pergunta ' + (k + 1) + ' de ' + wtotal;
      wback.hidden = k === 0; wnext.hidden = review; wsend.hidden = !review;
      if (review) fillReview();
      if (focus !== false) {
        var f = fieldOf(wsteps[k]);
        if (f && f.tagName === 'SELECT' && selects[f.id]) selects[f.id].focus(); else if (f) f.focus({ preventScroll: true });
      }
    }
    function wNext() { validStep(wi).then(function (ok) { if (ok) wShow(wi + 1); }); }
    wnext.addEventListener('click', wNext);
    wback.addEventListener('click', function () { wShow(Math.max(0, wi - 1), true); });
    wreview.addEventListener('click', function (e) { var b = e.target.closest('[data-goto]'); if (b) wShow(+b.getAttribute('data-goto'), true); });
    // Enter avança uma pergunta (nunca envia o formulário antes da revisão)
    wiz.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' || e.shiftKey || wsteps[wi].hasAttribute('data-review')) return;
      if (e.target.tagName === 'TEXTAREA' && !(e.ctrlKey || e.metaKey)) return;
      if (e.defaultPrevented) return; // a lista (Tom Select) já usou o Enter para escolher uma opção
      e.preventDefault(); wNext();
    });
    function wFinish(html) {
      wiz.classList.add('is-done');
      wsteps.forEach(function (st) { st.classList.remove('is-active'); });
      wdone.hidden = false; wdone.classList.add('is-active');
      wdoneMsg.innerHTML = html;
    }
    $('[data-wizard-restart]', wiz).addEventListener('click', function () {
      wiz.reset(); Object.keys(selects).forEach(function (k) { selects[k].clear(true); });
      wdone.hidden = true; wdone.classList.remove('is-active'); wiz.classList.remove('is-done');
      wShow(0);
    });
    wiz.addEventListener('submit', function (e) {
      e.preventDefault();
      (validator ? validator.revalidate() : Promise.resolve(wiz.checkValidity())).then(function (ok) {
        if (!ok) {
          var bad = wsteps.findIndex(function (st) { var f = fieldOf(st); return f && f.classList.contains('is-invalid'); });
          wShow(bad >= 0 ? bad : 0, true);
          return;
        }
        var lines = [wiz.getAttribute('data-wa-intro') || 'Olá! Vim pelo site da Palavra da Vida.'];
        wsteps.slice(0, wtotal).forEach(function (st) { var f = fieldOf(st), v = valueOf(f); if (v) lines.push(f.name + ': ' + v); });
        var endpoint = wiz.getAttribute('data-endpoint');
        var box = wiz.closest('[data-whatsapp]'), num = box ? digits(box.getAttribute('data-whatsapp')) : '';
        function abrirWa() {
          var link = document.createElement('a');
          link.href = waLink(num, lines.join('\n')); link.target = '_blank'; link.rel = 'noopener';
          document.body.appendChild(link); link.click(); link.remove();
        }
        // com o banco do MPV Business pronto (js/mpv-business.js), o pedido entra como "aguardando
        // liberação"; se o banco falhar, a pessoa manda pelo WhatsApp para não se perder
        var tabela = wiz.getAttribute('data-tabela'), banco = window.MPV_BUSINESS;
        if (tabela && banco && banco.pronto) {
          var campos = {};
          wsteps.slice(0, wtotal).forEach(function (st) { var f = fieldOf(st); campos[f.name] = valueOf(f); });
          wsend.disabled = true;
          banco.enviar(tabela, campos)
            .then(function () { wFinish(esc(wiz.getAttribute('data-done-db') || 'Recebemos! Agora é só aguardar a liberação.')); })
            .catch(function (err) {
              if (err === 'limite') { wFinish(esc(wiz.getAttribute('data-limite') || 'Você já tem pedidos aguardando liberação.')); return; }
              // o WhatsApp abre pelo toque da pessoa (abrir sozinho depois da espera seria bloqueado)
              if (num) wFinish('Não deu para enviar pelo site agora, mas você pode mandar pelo WhatsApp do Sebastião: ' +
                '<a class="pill pill--gold" href="' + esc(waLink(num, lines.join('\n'))) + '" target="_blank" rel="noopener">Enviar pelo WhatsApp</a>');
              else wFinish('Não foi possível enviar agora. Tente de novo em instantes ou fale com a gente no <a href="' + DM + '" target="_blank" rel="noopener">Direct do Instagram</a>.');
            })
            .then(function () { wsend.disabled = false; });
          return;
        }
        if (endpoint) {
          wsend.disabled = true;
          fetch(endpoint, { method: 'POST', headers: { 'Accept': 'application/json' }, body: new FormData(wiz) })
            .then(function (r) { if (!r.ok) throw new Error(r.status); wFinish(esc(wiz.getAttribute('data-done-ok') || 'Recebemos! Logo a gente fala com você.')); })
            .catch(function () { wFinish('Não foi possível enviar agora. Tente de novo em instantes ou fale com a gente no <a href="' + DM + '" target="_blank" rel="noopener">Direct do Instagram</a>.'); })
            .finally(function () { wsend.disabled = false; });
        } else if (num) {
          abrirWa();
          wFinish(esc(wiz.getAttribute('data-done-wa') || 'Abrimos o WhatsApp com a sua mensagem. É só tocar em enviar.'));
        } else {
          wFinish('O envio automático ainda está sendo configurado. Por enquanto, mande os seus dados para a coordenação pelo <a href="' + DM + '" target="_blank" rel="noopener">Direct do Instagram</a>.');
        }
      });
    });
    wShow(0, false, false);
  }
  $$('[data-wizard]').forEach(initWizard);

  /* ---------- Mural de anúncios: 30 dias no ar, sai sozinho depois ---------- */
  var mGrid = $('[data-mural-grid]');
  if (mGrid) {
    var DIA = 864e5, LIMITE = window.MPV_ANUNCIOS_DIAS || 30;
    var hoje = new Date(); hoje.setHours(0, 0, 0, 0);
    var coordBox = mGrid.closest('[data-whatsapp]'), coord = coordBox ? digits(coordBox.getAttribute('data-whatsapp')) : '';
    function dataDe(v) { var p = String(v || '').split('-'); return p.length === 3 ? new Date(+p[0], +p[1] - 1, +p[2]) : null; }
    function prepAds(lista) {
      return lista.map(function (d) {
        var ini = d.diasAtras != null ? new Date(hoje - d.diasAtras * DIA) : dataDe(d.renovado) || dataDe(d.publicado);
        var resta = ini ? Math.ceil((ini.getTime() + LIMITE * DIA - hoje) / DIA) : LIMITE;
        return Object.assign({}, d, { _ini: ini, _resta: resta });
      }).filter(function (d) { return d._resta > 0; })
        .sort(function (a, b) { return (b._ini || 0) - (a._ini || 0); });
    }
    var ads = prepAds(window.MPV_ANUNCIOS || []);
    // anúncios liberados no banco (js/mpv-business.js); havendo anúncios de verdade, os exemplos saem
    window.MPV_MURAL_JUNTAR = function (novos) {
      if (!novos || !novos.length) return;
      ads = prepAds(ads.filter(function (d) { return !d.exemplo; }).concat(novos));
      if (mState !== 'Todos' && !ads.some(function (d) { return d.tipo === mState; })) mState = 'Todos';
      mRender();
    };
    var TIPOS = ['Vendo', 'Doo', 'Troco', 'Alugo', 'Procuro'];
    var mState = 'Todos', tiposBox = $('[data-mural-tipos]');
    var I = {
      wa: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 19.5l1.1-3.9A8 8 0 1 1 8.6 18.6z"/><path d="M9.2 8.6c.2-.5.5-.5.8-.5h.5c.2 0 .4.1.5.4l.6 1.5c.1.2 0 .4-.1.6l-.5.6c.6 1.1 1.5 2 2.6 2.6l.6-.5c.2-.1.4-.2.6-.1l1.5.6c.3.1.4.3.4.5v.5c0 .3 0 .6-.5.8-.6.3-1.6.4-2.9-.2a9 9 0 0 1-4.4-4.4c-.6-1.3-.5-2.3-.2-2.9z" class="dot"/></svg>',
      Vendo: '<path d="M3.5 12.5l8-8h7v7l-8 8z"/><circle cx="15" cy="8" r="1.3"/>',
      Doo: '<path d="M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.4 4.3 4.3 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z"/>',
      Troco: '<path d="M4 8h13l-3.5-3.5M20 16H7l3.5 3.5"/>',
      Alugo: '<circle cx="8" cy="15" r="3.5"/><path d="M10.5 12.5L18 5m-2 2l2.5 2.5M14 9l2 2"/>',
      Procuro: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>'
    };
    function tipoLabel(t) { return { Vendo: 'Venda', Doo: 'Doação', Troco: 'Troca', Alugo: 'Aluguel', Procuro: 'Procura' }[t] || t; }
    function adCard(d) {
      var demo = !!d.exemplo, num = digits(d.whatsapp);
      var ico = '<svg viewBox="0 0 24 24" aria-hidden="true">' + (I[d.tipo] || I.Vendo) + '</svg>';
      var pic = d.foto ? '<img src="' + esc(d.foto) + '" alt="" loading="lazy">' : '<span class="ad__ph">' + ico + '</span>';
      var preco = d.preco || (d.tipo === 'Doo' ? 'Doação' : d.tipo === 'Procuro' || d.tipo === 'Troco' ? '' : 'A combinar');
      var msgInteresse = 'Olá' + (d.anunciante ? ', ' + d.anunciante : '') + '! Vi o seu anúncio "' + d.titulo + '" (' + d.codigo + ') no mural da Palavra da Vida.';
      var msgRemover = 'Olá! Quero tirar do mural o anúncio ' + d.codigo + ' ("' + d.titulo + '"). Já vendi ou não preciso mais.';
      var falar = demo || !num
        ? '<span class="biz-btn biz-btn--wa is-demo">' + I.wa + 'Tenho interesse</span>'
        : '<a class="biz-btn biz-btn--wa" href="' + esc(waLink(num, msgInteresse)) + '" target="_blank" rel="noopener">' + I.wa + 'Tenho interesse</a>';
      var remover = demo
        ? '<span class="ad__remove is-demo">Já vendi · tirar do mural</span>'
        : '<a class="ad__remove" href="' + esc(coord ? waLink(coord, msgRemover) : 'https://ig.me/m/palavradavidaonline') + '" target="_blank" rel="noopener">Já vendi · tirar do mural</a>';
      var pct = Math.max(4, Math.min(100, d._resta / LIMITE * 100));
      return '<li class="ad ad--' + esc(String(d.tipo).toLowerCase()) + '">' +
        '<div class="ad__pic">' + pic + '<span class="ad__tipo">' + esc(tipoLabel(d.tipo)) + '</span>' + (demo ? '<span class="biz-card__demo">Exemplo</span>' : '') + '</div>' +
        '<div class="ad__body">' +
          '<h3>' + esc(d.titulo) + '</h3>' +
          (preco ? '<p class="ad__price">' + esc(preco) + '</p>' : '') +
          '<p class="ad__desc">' + esc(d.descricao) + '</p>' +
          '<p class="ad__who">' + esc(d.anunciante) + ' <i>·</i> <span>' + esc(d.codigo) + '</span></p>' +
          '<div class="ad__time"><span><i style="width:' + pct + '%"></i></span><small>' + (d._resta === 1 ? 'Sai do mural amanhã' : 'Sai do mural em ' + d._resta + ' dias') + '</small></div>' +
          '<div class="ad__btns">' + falar + remover + '</div>' +
        '</div></li>';
    }
    function mRender() {
      var list = ads.filter(function (d) { return mState === 'Todos' || d.tipo === mState; });
      var tipos = ['Todos'].concat(TIPOS.filter(function (t) { return ads.some(function (d) { return d.tipo === t; }); }));
      tiposBox.innerHTML = ads.length ? tipos.map(function (t) {
        var n = t === 'Todos' ? ads.length : ads.filter(function (d) { return d.tipo === t; }).length;
        return '<button type="button" class="biz-cat' + (t === mState ? ' is-active' : '') + '" data-mtipo="' + esc(t) + '" aria-pressed="' + (t === mState) + '">' + esc(t === 'Todos' ? 'Todos' : tipoLabel(t)) + ' <small>' + n + '</small></button>';
      }).join('') : '';
      mGrid.innerHTML = list.map(adCard).join('');
      $('[data-mural-empty]').hidden = ads.length > 0;
      $('[data-mural-demo]').hidden = !list.some(function (d) { return d.exemplo; });
    }
    tiposBox.addEventListener('click', function (e) { var b = e.target.closest('[data-mtipo]'); if (b) { mState = b.getAttribute('data-mtipo'); mRender(); } });
    mRender();
  }

  /* ---------- Ano ---------- */
  var ano = $('[data-ano]');
  if (ano) ano.textContent = new Date().getFullYear();

  /* ---------- Formulários ----------
     data-endpoint (ex.: https://formspree.io/f/SEU_ID) envia por e-mail.
     Com data-send-whatsapp e o número preenchido no bloco, abre o WhatsApp com a mensagem pronta. */
  $$('form.form').forEach(function (form) {
    var status = $('.form__status', form);
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      if (!form.checkValidity()) {
        status.textContent = 'Preencha os campos marcados com * para enviar.';
        var first = $(':invalid', form); if (first) first.focus();
        return;
      }
      var endpoint = form.getAttribute('data-endpoint');
      var box = form.closest('[data-whatsapp]');
      var num = box ? digits(box.getAttribute('data-whatsapp')) : '';
      if (!endpoint && form.hasAttribute('data-send-whatsapp') && num) {
        var lines = [form.getAttribute('data-wa-intro') || (box && box.getAttribute('data-wa-msg')) || 'Olá! Vim pelo site da Palavra da Vida.'];
        $$('label', form).forEach(function (l) {
          var f = $('input, select, textarea', l), name = $('span', l);
          if (f && f.value.trim()) lines.push(name.textContent.replace('*', '').trim() + ': ' + f.value.trim());
        });
        var link = document.createElement('a');
        link.href = waLink(num, lines.join('\n')); link.target = '_blank'; link.rel = 'noopener';
        document.body.appendChild(link); link.click(); link.remove();
        status.textContent = 'Abrimos o WhatsApp com a sua mensagem. É só tocar em enviar.';
        return;
      }
      if (!endpoint) {
        status.innerHTML = 'O envio por aqui ainda está sendo configurado. Por enquanto, chame a gente no ' +
          '<a href="https://ig.me/m/palavradavidaonline" target="_blank" rel="noopener">Direct do Instagram</a>.';
        return;
      }
      var btn = $('button[type="submit"]', form);
      btn.disabled = true; status.textContent = 'Enviando…';
      fetch(endpoint, { method: 'POST', headers: { 'Accept': 'application/json' }, body: new FormData(form) })
        .then(function (r) {
          if (!r.ok) throw new Error(r.status);
          form.reset(); status.textContent = 'Recebemos! Logo a gente fala com você.';
        })
        .catch(function () { status.textContent = 'Não foi possível enviar agora. Tente de novo em instantes.'; })
        .finally(function () { btn.disabled = false; });
    });
  });
})();
