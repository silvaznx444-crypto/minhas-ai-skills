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
     A seção fica presa na tela e a rolagem passa por três trechos. Em cada um a dançarina fica
     parada numa pose (img/agape-pose-1..3.webp) e a palavra de trás é outra: Celebração,
     Entrega e Adoração. Ao passar de um trecho para o outro, ela troca de pose e para de novo. */
  var dance = page.querySelector('[data-adance]');
  var danca = function () {};
  var ajustarPalavras = function () {};
  if (dance) (function () {
    var words = Array.prototype.slice.call(dance.querySelectorAll('.adance__word'));
    var caps = Array.prototype.slice.call(dance.querySelectorAll('.adance__cap'));
    var bars = Array.prototype.slice.call(dance.querySelectorAll('.adance__bar span'));
    var poses = Array.prototype.slice.call(dance.querySelectorAll('.adance__pose'));
    var passo = 0;
    if (reduce) dance.classList.add('adance--static');

    function etapa(k) {
      if (k === passo) return;
      var antes = passo; passo = k;
      dance.setAttribute('data-step', k);
      [words, poses].forEach(function (lista) {
        lista.forEach(function (el, j) { el.classList.toggle('is-on', j === k); el.classList.toggle('is-out', j === antes); });
      });
      caps.forEach(function (c, j) { c.classList.toggle('is-on', j === k); });
      bars.forEach(function (b, j) { b.classList.toggle('is-on', j === k); });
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
      if (reduce || !visivel()) return;
      var r = dance.getBoundingClientRect(), vh = window.innerHeight;
      var total = Math.max(1, r.height - vh);
      var p = Math.min(1, Math.max(0, -r.top / total));
      dance.classList.toggle('is-moving', p > 0.02);
      etapa(Math.min(poses.length - 1, Math.floor(p * poses.length)));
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
