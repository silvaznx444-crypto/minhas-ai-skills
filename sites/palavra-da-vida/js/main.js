(function () {
  var root = document.documentElement;
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var IG_IGREJA = 'https://www.instagram.com/palavradavidaonline/';
  function $(s, c) { return (c || document).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); }
  function digits(v) { return (v || '').replace(/\D/g, ''); }
  function waLink(number, msg) { return 'https://wa.me/' + number + (msg ? '?text=' + encodeURIComponent(msg) : ''); }
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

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

  /* ---------- Cabeçalho: ao rolar para baixo recolhe dos lados para o centro.
     Enquanto rola, até o ícone se esconde; quando para, fica só o ícone.
     Tocar no ícone abre o cabeçalho de novo. ---------- */
  var header = $('[data-header]');
  var shell = header ? $('.header__shell', header) : null;
  var orb = $('[data-orb]');
  var collapsed = false, lastY = window.scrollY, anchorY = window.scrollY, idle = null;
  function setCollapsed(c) {
    collapsed = c;
    header.classList.toggle('is-collapsed', c);
    if (c) { shell.setAttribute('inert', ''); setDrop(false); }
    else { shell.removeAttribute('inert'); header.classList.remove('is-tucked'); }
    orb.tabIndex = c ? 0 : -1;
    orb.setAttribute('aria-hidden', c ? 'false' : 'true');
  }
  function onScroll() {
    var y = window.scrollY;
    if (root.classList.contains('menu-open')) { lastY = y; return; }
    if (y < 60) { if (collapsed) setCollapsed(false); anchorY = y; lastY = y; return; }
    if (!collapsed) {
      if (y > lastY && y - anchorY > 40) setCollapsed(true);
      else if (y < lastY) anchorY = y;
    }
    if (collapsed) {
      header.classList.add('is-tucked');
      clearTimeout(idle);
      idle = setTimeout(function () { header.classList.remove('is-tucked'); }, 280);
    }
    lastY = y;
  }
  if (header && shell && orb) {
    setCollapsed(window.scrollY >= 60);
    window.addEventListener('scroll', onScroll, { passive: true });
    orb.addEventListener('click', function () {
      anchorY = window.scrollY; setCollapsed(false);
      var first = $('.header__nav a, .brand', header); if (first) first.focus({ preventScroll: true });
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
    $$('[data-vbox] video').forEach(function (v) {
      if (v.closest('[data-view]').hidden) { v.pause(); }
      else if (!reduceMotion) { v.muted = true; v.currentTime = 0; v.play().catch(function () {}); }
    });
    return true;
  }
  function route() {
    var id = decodeURIComponent(location.hash.slice(1));
    var target = id ? document.getElementById(id) : null;
    var view = target ? target.closest('[data-view]') : null;
    var changed = show(view ? view.getAttribute('data-view') : 'home');
    setMenu(false); setDrop(false);
    if (!changed) return;
    requestAnimationFrame(function () {
      if (target && target !== view) target.scrollIntoView({ behavior: 'auto' });
      else window.scrollTo({ top: 0, behavior: 'auto' });
    });
  }
  window.addEventListener('hashchange', route);
  route();

  /* ---------- Botões de Instagram e WhatsApp ----------
     Cada bloco tem data-instagram (usuário) e data-whatsapp (55 + DDD + número).
     Enquanto não forem preenchidos: Instagram leva ao perfil da igreja e
     WhatsApp leva ao formulário de Visitas (ou ao data-wa-fallback do bloco). */
  $$('[data-ig]').forEach(function (a) {
    var box = a.closest('[data-instagram]');
    var user = box ? box.getAttribute('data-instagram').replace('@', '').trim() : '';
    a.href = user ? 'https://www.instagram.com/' + user + '/' : IG_IGREJA;
  });
  $$('[data-wa]').forEach(function (a) {
    var box = a.closest('[data-whatsapp]');
    var num = box ? digits(box.getAttribute('data-whatsapp')) : '';
    if (num) {
      a.href = waLink(num, box.getAttribute('data-wa-msg'));
    } else {
      a.href = (box && box.getAttribute('data-wa-fallback')) || (box && box.id === 'visitas' ? '#v-nome' : '#visitas');
      a.removeAttribute('target');
    }
  });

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

  /* ---------- Banner do Intense no celular ----------
     Se existir img/intense-banner-vertical.jpg (formato vertical, ex.: 1080x1920),
     o celular usa essa versão preenchendo a tela inteira, como os outros slides. */
  var bSlide = $('.mc__slide--banner');
  if (bSlide) {
    var vtest = new Image();
    vtest.onload = function () {
      var img = $('.mc__banner', bSlide), pic = document.createElement('picture'), src = document.createElement('source');
      src.media = '(max-width: 760px)'; src.srcset = vtest.src;
      img.parentNode.insertBefore(pic, img); pic.appendChild(src); pic.appendChild(img);
      bSlide.classList.add('has-vertical');
    };
    vtest.src = 'img/intense-banner-vertical.jpg';
  }

  /* ---------- Carrossel de ministérios (topo) ---------- */
  var mc = $('[data-mc]');
  if (mc) {
    var mSlides = $$('.mc__slide', mc);
    var segs = $$('.mc__seg', mc);
    var pauseBtn = $('[data-mc-pause]', mc);
    var mIndex = 0, userPaused = reduceMotion, hoverPaused = false, inView = true;
    mc.style.setProperty('--mc-time', '7s');
    function syncPause() {
      mc.classList.toggle('is-paused', userPaused || hoverPaused || !inView);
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
    mc.addEventListener('mouseenter', function () { hoverPaused = true; syncPause(); });
    mc.addEventListener('mouseleave', function () { hoverPaused = false; syncPause(); });
    mc.addEventListener('focusin', function () { hoverPaused = true; syncPause(); });
    mc.addEventListener('focusout', function () { hoverPaused = false; syncPause(); });
    var mx0 = null, my0 = null;
    mc.addEventListener('pointerdown', function (e) { mx0 = e.clientX; my0 = e.clientY; });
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
    var cats = ['Todos'].concat(ORDER.filter(function (c) { return data.some(function (d) { return d.categoria === c; }); }));
    data.forEach(function (d) { if (d.categoria && cats.indexOf(d.categoria) < 0) cats.push(d.categoria); });
    catsBox.innerHTML = cats.map(function (c) {
      var n = c === 'Todos' ? data.length : data.filter(function (d) { return d.categoria === c; }).length;
      return '<button type="button" class="biz-cat" data-cat="' + esc(c) + '" aria-pressed="false">' + esc(c) + ' <small>' + n + '</small></button>';
    }).join('');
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

    // barra "Você tem um negócio?" some quando o formulário de cadastro aparece
    var bar = $('[data-biz-bar]'), cad = $('#cadastro');
    if (bar && cad && 'IntersectionObserver' in window) {
      new IntersectionObserver(function (en) { bar.classList.toggle('is-off', en[0].isIntersecting); }, { threshold: 0.05 }).observe(cad);
    }
  }

  /* ---------- Cadastro de profissionais (MPV Business) em etapas ----------
     Bibliotecas externas: Tom Select (categorias), IMask (máscara do WhatsApp)
     e Just-validate (validação). Se alguma não carregar, o formulário continua funcionando. */
  var wiz = $('[data-wizard]');
  if (wiz) {
    var wsteps = $$('[data-wstep]', wiz), wi = 0, wtotal = wsteps.length - 1;
    var wbar = $('[data-wizard-bar]', wiz), wcount = $('[data-wizard-count]', wiz);
    var wback = $('[data-wizard-back]', wiz), wnext = $('[data-wizard-next]', wiz), wsend = $('[data-wizard-send]', wiz);
    var wdone = $('[data-wdone]', wiz), wdoneMsg = $('[data-wdone-msg]', wiz), wreview = $('[data-wreview]', wiz);
    var ts = null, zap = $('#w-whatsapp'), validator = null;
    var rules = {
      '#w-nome': [{ rule: 'required', errorMessage: 'Escreva o seu nome.' }, { rule: 'minLength', value: 3, errorMessage: 'Escreva o seu nome completo.' }],
      '#w-negocio': [{ rule: 'required', errorMessage: 'Escreva o nome do negócio.' }],
      '#w-categoria': [{ rule: 'required', errorMessage: 'Escolha uma categoria ou digite outra.' }],
      '#w-descricao': [{ rule: 'required', errorMessage: 'Conte o que você oferece.' }, { rule: 'minLength', value: 10, errorMessage: 'Escreva um pouco mais.' }],
      '#w-whatsapp': [{ rule: 'required', errorMessage: 'Informe o seu WhatsApp.' }, { validator: function (v) { return digits(v).length >= 10; }, errorMessage: 'Confira o número com o DDD.' }]
    };
    if (window.TomSelect) {
      ts = new TomSelect('#w-categoria', {
        create: true, createOnBlur: true, persist: false, maxItems: 1, openOnFocus: false, closeAfterSelect: true, placeholder: 'Escolha ou digite',
        onItemAdd: function () { this.close(); if (validator) validator.revalidateField('#w-categoria'); },
        render: {
          option_create: function (d, escape) { return '<div class="create">Usar <strong>' + escape(d.input) + '</strong></div>'; },
          no_results: function () { return '<div class="no-results">Digite para criar uma categoria</div>'; }
        }
      });
    }
    if (window.IMask) {
      IMask(zap, { mask: '(00) 0 0000-0000' });
      IMask($('#w-instagram'), { mask: /^@?[A-Za-z0-9._]{0,30}$/ });
    }
    if (window.JustValidate) {
      validator = new JustValidate(wiz, { errorFieldCssClass: 'is-invalid', errorLabelCssClass: 'wfield__error', focusInvalidField: false, lockForm: false, validateBeforeSubmitting: false });
      Object.keys(rules).forEach(function (sel) { validator.addField(sel, rules[sel], { errorsContainer: $(sel).closest('.wfield') }); });
    } else {
      Object.keys(rules).forEach(function (sel) { $(sel).required = true; });
    }
    function fieldOf(step) { return $('input, select, textarea', step); }
    function valueOf(f) { return f.tagName === 'SELECT' && ts ? ts.getValue() : f.value.trim(); }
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
        if (f && f.tagName === 'SELECT' && ts) ts.focus(); else if (f) f.focus({ preventScroll: true });
      }
    }
    function wNext() { validStep(wi).then(function (ok) { if (ok) wShow(wi + 1); }); }
    wnext.addEventListener('click', wNext);
    wback.addEventListener('click', function () { wShow(Math.max(0, wi - 1), true); });
    wreview.addEventListener('click', function (e) { var b = e.target.closest('[data-goto]'); if (b) wShow(+b.getAttribute('data-goto'), true); });
    wiz.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' || e.shiftKey || wsteps[wi].hasAttribute('data-review')) return;
      if (e.target.closest('.ts-wrapper')) return;
      if (e.target.tagName === 'TEXTAREA' && !(e.ctrlKey || e.metaKey)) return;
      e.preventDefault(); wNext();
    });
    function wFinish(html) {
      wiz.classList.add('is-done');
      wsteps.forEach(function (st) { st.classList.remove('is-active'); });
      wdone.hidden = false; wdone.classList.add('is-active');
      wdoneMsg.innerHTML = html;
    }
    $('[data-wizard-restart]', wiz).addEventListener('click', function () {
      wiz.reset(); if (ts) ts.clear(true);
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
        var lines = ['Olá! Quero cadastrar meu negócio no MPV Business.'];
        wsteps.slice(0, wtotal).forEach(function (st) { var f = fieldOf(st), v = valueOf(f); if (v) lines.push(f.name + ': ' + v); });
        var endpoint = wiz.getAttribute('data-endpoint');
        var box = wiz.closest('[data-whatsapp]'), num = box ? digits(box.getAttribute('data-whatsapp')) : '';
        if (endpoint) {
          wsend.disabled = true;
          fetch(endpoint, { method: 'POST', headers: { 'Accept': 'application/json' }, body: new FormData(wiz) })
            .then(function (r) { if (!r.ok) throw new Error(r.status); wFinish('Recebemos o seu cadastro. A coordenação confere os dados e coloca o seu negócio no catálogo.'); })
            .catch(function () { wFinish('Não foi possível enviar agora. Tente de novo em instantes ou fale com a gente no <a href="https://ig.me/m/palavradavidaonline" target="_blank" rel="noopener">Direct do Instagram</a>.'); })
            .finally(function () { wsend.disabled = false; });
        } else if (num) {
          var link = document.createElement('a');
          link.href = waLink(num, lines.join('\n')); link.target = '_blank'; link.rel = 'noopener';
          document.body.appendChild(link); link.click(); link.remove();
          wFinish('Abrimos o WhatsApp da coordenação com os seus dados. É só tocar em enviar.');
        } else {
          wFinish('O envio automático ainda está sendo configurado. Por enquanto, mande os seus dados para a coordenação pelo <a href="https://ig.me/m/palavradavidaonline" target="_blank" rel="noopener">Direct do Instagram</a>.');
        }
      });
    });
    wShow(0, false, false);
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
        var lines = [form.getAttribute('data-wa-intro') || 'Olá! Vim pelo site da Palavra da Vida.'];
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
