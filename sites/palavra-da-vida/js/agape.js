/* Ministério de Dança Ágape: movimentos da página (#agape)
   - "ÁGAPE" fica por trás das dançarinas: as letras são colocadas na altura do pescoço das
     mulheres de trás, em qualquer tamanho de tela (a foto é cortada pelo "cover")
   - ao rolar: as letras sobem devagar, a fita se desenha e as fotos andam em velocidades diferentes
   Quem pede menos movimento no celular vê tudo parado. */
(function () {
  'use strict';
  var page = document.getElementById('agape');
  if (!page) return;
  var hero = page.querySelector('[data-ahero]');
  var big = page.querySelector('[data-ahero-big]');
  var ribbon = page.querySelector('[data-aribbon]');
  var flow = page.querySelector('.agape__flow');
  var photos = Array.prototype.slice.call(page.querySelectorAll('[data-aphoto]'));
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // medidas da foto do topo (img/agape-hero.jpg): tamanho, linha do pescoço das mulheres
  // de trás e altura das letras, em pixels da foto original
  var FOTO_L = 1280, FOTO_A = 960, PESCOCO = 398, LETRA = 250;
  var CAP = 0.7, ESTICA = 1.18; // altura da maiúscula da fonte e o "esticar" do CSS (scaleY)

  // a fita tem um desenho para o computador e outro para o celular
  var caminhos = ribbon ? Array.prototype.slice.call(ribbon.querySelectorAll('path[data-d-mob]')) : [];
  caminhos.forEach(function (c) { c.setAttribute('data-d', c.getAttribute('d')); });
  var celular = window.matchMedia ? window.matchMedia('(max-width: 860px)') : null;
  function fita() {
    var mob = celular && celular.matches;
    caminhos.forEach(function (c) { c.setAttribute('d', c.getAttribute(mob ? 'data-d-mob' : 'data-d')); });
  }
  fita();

  function visivel() { return !page.hidden && page.offsetParent !== null; }

  function layout() {
    if (!visivel() || !hero || !big) return;
    var W = hero.clientWidth, H = hero.clientHeight;
    if (!W || !H) return;
    var s = Math.max(W / FOTO_L, H / FOTO_A);
    var posY = parseFloat(getComputedStyle(hero).getPropertyValue('--ah-y')) / 100;
    if (isNaN(posY)) posY = 0.3;
    var topo = (H - FOTO_A * s) * posY;
    var fs = LETRA * s / (CAP * ESTICA);
    big.style.fontSize = fs + 'px';
    var ls = big.querySelectorAll('.ahero__l');
    var a = ls[0], b = ls[ls.length - 1];
    var largura = b.offsetLeft + b.offsetWidth - a.offsetLeft;
    if (largura > W * 0.94) { fs *= W * 0.94 / largura; big.style.fontSize = fs + 'px'; }
    hero.style.setProperty('--ah-base', Math.round(topo + PESCOCO * s) + 'px');
  }

  var pedido = 0;
  function rolar() {
    pedido = 0;
    if (!visivel()) return;
    var vh = window.innerHeight;
    if (ribbon && flow) {
      var r = flow.getBoundingClientRect();
      var p = reduce ? 1 : Math.min(1, Math.max(0, (vh * 0.9 - r.top) / (r.height * 0.92)));
      ribbon.style.setProperty('--rb', (1 - p).toFixed(4));
    }
    if (reduce) return;
    if (hero && big) {
      var h = hero.getBoundingClientRect();
      var q = Math.min(1, Math.max(0, -h.top / h.height));
      big.style.translate = '0 ' + (-q * 26).toFixed(1) + '%';
    }
    photos.forEach(function (f) {
      var k = parseFloat(f.getAttribute('data-aphoto')) || 0;
      var fr = f.getBoundingClientRect();
      var meio = fr.top + fr.height / 2 - vh / 2;
      f.style.setProperty('--ap-y', (meio * k).toFixed(1) + 'px');
    });
  }
  /* ---------- a dança ao rolar ----------
     A seção fica presa na tela; a rolagem escolhe o quadro da dançarina (img/agape-danca-quadros.webp,
     uma folha com todos os quadros) e a etapa: Celebração, Entrega e Adoração. A dança vai para a
     frente na 1ª etapa, volta na 2ª e vai de novo na 3ª. */
  var dance = page.querySelector('[data-adance]');
  var danca = function () {};
  var ajustarPalavras = function () {};
  if (dance) (function () {
    var cv = dance.querySelector('[data-adance-canvas]');
    var ctx = cv.getContext('2d');
    var words = Array.prototype.slice.call(dance.querySelectorAll('.adance__word'));
    var caps = Array.prototype.slice.call(dance.querySelectorAll('.adance__cap'));
    var bars = Array.prototype.slice.call(dance.querySelectorAll('.adance__bar span'));
    var FW = +cv.getAttribute('data-fw'), FH = +cv.getAttribute('data-fh');
    var COLS = +cv.getAttribute('data-cols'), N = +cv.getAttribute('data-n');
    var PARADO = +cv.getAttribute('data-still') || 0;   // quadro usado com "reduzir movimento"
    cv.width = FW; cv.height = FH;
    var folha = null, alvo = 0, atual = 0, passo = -1, desenhado = -1, anim = 0;
    if (reduce) dance.classList.add('adance--static');

    function carregar() {
      if (folha) return;
      folha = new Image();
      folha.onload = function () { desenhado = -1; desenhar(reduce ? PARADO : Math.round(atual)); };
      folha.src = cv.getAttribute('data-src');
    }
    function desenhar(i) {
      if (!folha || !folha.naturalWidth || i === desenhado) return;
      desenhado = i;
      ctx.clearRect(0, 0, FW, FH);
      ctx.drawImage(folha, (i % COLS) * FW, Math.floor(i / COLS) * FH, FW, FH, 0, 0, FW, FH);
    }
    function etapa(k) {
      if (k === passo) return;
      var antes = passo; passo = k;
      dance.setAttribute('data-step', k);
      words.forEach(function (w, j) { w.classList.toggle('is-on', j === k); w.classList.toggle('is-out', j === antes); });
      caps.forEach(function (c, j) { c.classList.toggle('is-on', j === k); });
      bars.forEach(function (b, j) { b.classList.toggle('is-on', j === k); });
    }
    function suave() {
      anim = 0;
      atual += (alvo - atual) * 0.2;
      if (Math.abs(alvo - atual) < 0.05) atual = alvo; else anim = requestAnimationFrame(suave);
      desenhar(Math.round(atual));
      // um balanço leve do corpo junto com os braços (vai e volta com a dança)
      var f = atual / Math.max(1, N - 1);
      cv.style.transform = 'rotate(' + (Math.sin(f * Math.PI * 2) * 1.6).toFixed(2) + 'deg) translateX(' + (Math.sin(f * Math.PI) * 10 * (passo === 1 ? -1 : 1)).toFixed(1) + 'px)';
    }
    ajustarPalavras = function () {
      // todas as palavras no mesmo tamanho: o da mais comprida que cabe na tela
      var palco = dance.querySelector('.adance__stage');
      var W = palco.clientWidth, H = palco.clientHeight;
      if (!W) return;
      var maior = 0;
      words.forEach(function (w) { w.style.setProperty('--fs', '100px'); maior = Math.max(maior, w.scrollWidth); });
      var fs = Math.min(100 * W * 0.9 / maior, H * 0.3);
      words.forEach(function (w) { w.style.setProperty('--fs', fs.toFixed(1) + 'px'); });
    };
    danca = function () {
      if (!visivel()) return;
      var r = dance.getBoundingClientRect(), vh = window.innerHeight;
      if (r.bottom < -vh || r.top > vh * 2.5) return;
      carregar();
      if (reduce) { desenhar(PARADO); return; }
      var total = Math.max(1, r.height - vh);
      var p = Math.min(1, Math.max(0, -r.top / total));
      var t = p * 3, k = Math.min(2, Math.floor(t)), local = Math.min(1, t - k);
      etapa(k);
      dance.classList.toggle('is-moving', p > 0.02);
      alvo = (k % 2 === 0 ? local : 1 - local) * (N - 1);
      if (!anim) anim = requestAnimationFrame(suave);
    };
  })();

  function agendar() { if (!pedido) pedido = requestAnimationFrame(function () { rolar(); danca(); }); }
  function tudo() { fita(); layout(); ajustarPalavras(); rolar(); danca(); }

  window.addEventListener('scroll', agendar, { passive: true });
  window.addEventListener('resize', tudo);
  window.addEventListener('hashchange', function () { setTimeout(tudo, 30); });
  // a página aparece quando o menu tira o "hidden"
  if ('MutationObserver' in window) {
    new MutationObserver(function () { if (visivel()) setTimeout(tudo, 0); })
      .observe(page, { attributes: true, attributeFilter: ['hidden'] });
  }
  var bg = hero && hero.querySelector('.ahero__bg');
  if (bg && !bg.complete) bg.addEventListener('load', tudo);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(tudo);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', tudo); else tudo();
})();
