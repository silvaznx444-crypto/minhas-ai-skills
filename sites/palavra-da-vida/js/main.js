(function () {
  var root = document.documentElement;
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var IG_IGREJA = 'https://www.instagram.com/palavradavidaonline/';

  /* ---------- Aviso do topo ---------- */
  var topbar = document.querySelector('[data-topbar]');
  var closeTop = document.querySelector('[data-topbar-close]');
  if (topbar && closeTop) closeTop.addEventListener('click', function () { topbar.hidden = true; });

  /* ---------- Cabeçalho: some enquanto rola, volta quando a rolagem para ---------- */
  var header = document.querySelector('[data-header]');
  var idle = null, lastY = window.scrollY;
  function showHeader() { if (header) header.classList.remove('is-hidden'); }
  function onScroll() {
    if (!header) return;
    var y = window.scrollY;
    header.classList.toggle('is-scrolled', y > 40);
    if (root.classList.contains('menu-open')) return;
    if (y < 140) { showHeader(); }
    else if (Math.abs(y - lastY) > 3) { header.classList.add('is-hidden'); }
    lastY = y;
    clearTimeout(idle);
    idle = setTimeout(showHeader, 280);
  }
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('mousemove', function (e) { if (e.clientY < 80) showHeader(); }, { passive: true });

  /* ---------- Menu do celular ---------- */
  var burger = document.querySelector('[data-burger]');
  function setMenu(open) {
    root.classList.toggle('menu-open', open);
    burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    burger.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
  }
  if (burger) {
    burger.addEventListener('click', function () { setMenu(!root.classList.contains('menu-open')); });
    document.querySelectorAll('.mobile-menu a').forEach(function (a) {
      a.addEventListener('click', function () { setMenu(false); });
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setMenu(false); });
  }

  /* ---------- Botões de Instagram e WhatsApp ----------
     Cada bloco tem data-instagram (usuário) e data-whatsapp (55 + DDD + número).
     Enquanto não forem preenchidos: Instagram leva ao perfil da igreja e
     WhatsApp leva ao formulário de Visitas. */
  function digits(v) { return (v || '').replace(/\D/g, ''); }
  function waLink(number, msg) { return 'https://wa.me/' + number + (msg ? '?text=' + encodeURIComponent(msg) : ''); }
  document.querySelectorAll('[data-ig]').forEach(function (a) {
    var box = a.closest('[data-instagram]');
    var user = box ? box.getAttribute('data-instagram').replace('@', '').trim() : '';
    a.href = user ? 'https://www.instagram.com/' + user + '/' : IG_IGREJA;
  });
  document.querySelectorAll('[data-wa]').forEach(function (a) {
    var box = a.closest('[data-whatsapp]');
    var num = box ? digits(box.getAttribute('data-whatsapp')) : '';
    if (num) {
      a.href = waLink(num, box.getAttribute('data-wa-msg'));
    } else {
      a.href = box && box.id === 'visitas' ? '#v-nome' : '#visitas';
      a.removeAttribute('target');
    }
  });

  /* ---------- Carrossel de ministérios (topo) ---------- */
  var mc = document.querySelector('[data-mc]');
  if (mc) {
    var mSlides = mc.querySelectorAll('.mc__slide');
    var segs = mc.querySelectorAll('.mc__seg');
    var pauseBtn = mc.querySelector('[data-mc-pause]');
    var mIndex = 0, userPaused = reduceMotion, hoverPaused = false, inView = true;
    var TIME = 7; // segundos por slide
    mc.style.setProperty('--mc-time', TIME + 's');

    function syncPause() {
      var paused = userPaused || hoverPaused || !inView;
      mc.classList.toggle('is-paused', paused);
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
      // reinicia a barra de progresso do slide atual
      var seg = segs[mIndex]; void seg.offsetWidth; seg.classList.add('is-active');
    }
    segs.forEach(function (b, n) {
      b.addEventListener('click', function () { mGo(n); });
      b.querySelector('i').addEventListener('animationend', function () {
        if (n === mIndex && !userPaused) mGo(mIndex + 1);
      });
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
  var pc = document.querySelector('[data-pc]');
  if (pc) {
    var slides = pc.querySelectorAll('.pc-slide');
    var thumbs = pc.querySelectorAll('.pc-thumb');
    var current = document.querySelector('[data-pc-current]');
    var index = 0;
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
      if (current) current.textContent = String(index + 1).padStart(2, '0');
    }
    document.querySelector('[data-pc-next]').addEventListener('click', function () { go(index + 1); });
    document.querySelector('[data-pc-prev]').addEventListener('click', function () { go(index - 1); });
    thumbs.forEach(function (t) { t.addEventListener('click', function () { go(+t.getAttribute('data-pc-go')); }); });
    pc.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { go(index + 1); e.preventDefault(); }
      if (e.key === 'ArrowLeft') { go(index - 1); e.preventDefault(); }
    });
    var track = pc.querySelector('.pc-track'), x0 = null, y0 = null;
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

  /* ---------- Ano ---------- */
  var ano = document.querySelector('[data-ano]');
  if (ano) ano.textContent = new Date().getFullYear();

  /* ---------- Formulários ----------
     data-endpoint (ex.: https://formspree.io/f/SEU_ID) envia por e-mail.
     Sem endpoint, o formulário de Visitas abre o WhatsApp da Thaty com a mensagem pronta
     (quando o número dela estiver preenchido). */
  document.querySelectorAll('form.form').forEach(function (form) {
    var status = form.querySelector('.form__status');
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      if (!form.checkValidity()) {
        status.textContent = 'Preencha os campos marcados para enviar.';
        var first = form.querySelector(':invalid'); if (first) first.focus();
        return;
      }
      var endpoint = form.getAttribute('data-endpoint');
      var box = form.closest('[data-whatsapp]');
      var num = box ? digits(box.getAttribute('data-whatsapp')) : '';
      if (!endpoint && form.hasAttribute('data-send-whatsapp') && num) {
        var data = new FormData(form);
        var msg = 'Olá, Thaty! Vim pelo site da Palavra da Vida.\n' +
          'Nome: ' + data.get('nome') + '\nContato: ' + data.get('numero') +
          (data.get('mensagem') ? '\n' + data.get('mensagem') : '');
        var link = document.createElement('a');
        link.href = waLink(num, msg); link.target = '_blank'; link.rel = 'noopener';
        document.body.appendChild(link); link.click(); link.remove();
        status.textContent = 'Abrimos o WhatsApp com a sua mensagem. É só tocar em enviar.';
        return;
      }
      if (!endpoint) {
        status.innerHTML = 'O envio por aqui ainda está sendo configurado. Chame a gente no ' +
          '<a href="https://ig.me/m/palavradavidaonline" target="_blank" rel="noopener">Direct do Instagram</a>.';
        return;
      }
      var btn = form.querySelector('button[type="submit"]');
      btn.disabled = true; status.textContent = 'Enviando…';
      fetch(endpoint, { method: 'POST', headers: { 'Accept': 'application/json' }, body: new FormData(form) })
        .then(function (r) {
          if (!r.ok) throw new Error(r.status);
          form.reset(); status.textContent = 'Mensagem enviada. Logo a gente fala com você!';
        })
        .catch(function () { status.textContent = 'Não foi possível enviar agora. Tente de novo em instantes.'; })
        .finally(function () { btn.disabled = false; });
    });
  });
})();
