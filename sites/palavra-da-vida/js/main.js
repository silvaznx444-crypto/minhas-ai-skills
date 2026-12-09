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

  /* ---------- Carrossel de discipuladores ---------- */
  var team = $('[data-team]');
  if (team) {
    var tTrack = $('[data-team-track]', team), tPrev = $('[data-team-prev]', team), tNext = $('[data-team-next]', team);
    function step() { var c = $('.tcard', tTrack); return c ? c.getBoundingClientRect().width + 18 : 280; }
    function syncTeam() {
      var max = tTrack.scrollWidth - tTrack.clientWidth - 2;
      tPrev.disabled = tTrack.scrollLeft <= 2;
      tNext.disabled = tTrack.scrollLeft >= max;
    }
    tPrev.addEventListener('click', function () { tTrack.scrollBy({ left: -step(), behavior: reduceMotion ? 'auto' : 'smooth' }); });
    tNext.addEventListener('click', function () { tTrack.scrollBy({ left: step(), behavior: reduceMotion ? 'auto' : 'smooth' }); });
    tTrack.addEventListener('scroll', syncTeam, { passive: true });
    window.addEventListener('resize', syncTeam);
    window.addEventListener('hashchange', function () { setTimeout(syncTeam, 60); });
    syncTeam();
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

  /* ---------- Ano ---------- */
  var ano = $('[data-ano]');
  if (ano) ano.textContent = new Date().getFullYear();

  /* ---------- Formulários ----------
     data-endpoint (ex.: https://formspree.io/f/SEU_ID) envia por e-mail.
     Com data-send-whatsapp e o número preenchido no bloco, abre o WhatsApp com a mensagem pronta. */
  $$('form.form, form.bform').forEach(function (form) {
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
