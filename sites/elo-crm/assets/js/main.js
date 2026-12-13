/* ELO CRM — interações e animações */
{
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement;
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const FINE = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const GS = typeof gsap !== 'undefined' && typeof ScrollTrigger !== 'undefined';
  const ANIM = GS && !RM;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  /* ---------- laço de quadros (orbita, cursor, marquee) ---------- */
  const tickers = [];
  let lastT = performance.now();
  const loop = t => {
    const dt = Math.min(64, t - lastT);
    lastT = t;
    for (const f of tickers) f(dt);
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);

  /* ---------- rolagem suave ---------- */
  let lenis = null;
  if (GS) {
    gsap.registerPlugin(ScrollTrigger);
    if (typeof SplitText !== 'undefined') gsap.registerPlugin(SplitText);
    ScrollTrigger.config({ ignoreMobileResize: true });
    root.classList.add('gs');
  }
  if (ANIM && typeof Lenis !== 'undefined') {
    lenis = new Lenis({ lerp: 0.08, smoothWheel: true, wheelMultiplier: 0.95 });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(t => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }
  const scrollTo = target => {
    if (lenis) lenis.scrollTo(target, { duration: 1.7, easing: t => 1 - Math.pow(1 - t, 4) });
    else if (target === 0) window.scrollTo({ top: 0, behavior: RM ? 'auto' : 'smooth' });
    else target.scrollIntoView({ behavior: RM ? 'auto' : 'smooth' });
  };

  /* ---------- menu (celular) ---------- */
  const menuBtn = $('.menu-btn'), menu = $('#menu');
  const setMenu = open => {
    root.classList.toggle('menu-open', open);
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
    menu.setAttribute('aria-hidden', String(!open));
    if (lenis) open ? lenis.stop() : lenis.start();
  };
  const closeMenu = () => { if (root.classList.contains('menu-open')) setMenu(false); };
  menuBtn.addEventListener('click', () => setMenu(!root.classList.contains('menu-open')));
  addEventListener('keydown', e => { if (e.key === 'Escape') closeMenu(); });
  /* o painel do criador (painel.js) pede para travar a rolagem do site enquanto está aberto */
  addEventListener('elo:lock', e => { if (lenis) e.detail ? lenis.stop() : lenis.start(); });

  $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
    const h = a.getAttribute('href');
    if (h.length < 2 || h === '#painel') return;
    const el = h === '#topo' ? 0 : $(h);
    if (el === null) return;
    e.preventDefault();
    closeMenu();
    scrollTo(el);
  }));

  /* ---------- nav: destaque deslizante, esconder ao rolar, modo escuro ---------- */
  const nav = $('.nav'), links = $('.nav-links'), hl = $('.nav-hl');
  let hovering = false;
  const moveHl = a => {
    if (!a) { hl.style.opacity = 0; return; }
    hl.style.width = a.offsetWidth + 'px';
    hl.style.transform = `translateX(${a.offsetLeft}px)`;
    hl.style.opacity = 1;
  };
  $$('a', links).forEach(a => {
    a.addEventListener('mouseenter', () => { hovering = true; moveHl(a); });
    a.addEventListener('focus', () => moveHl(a));
  });
  links.addEventListener('mouseleave', () => { hovering = false; moveHl($('a.act', links)); });

  const secLinks = $$('a', links);
  const secIO = new IntersectionObserver(entries => {
    for (const en of entries) {
      if (!en.isIntersecting) continue;
      const id = '#' + en.target.id;
      secLinks.forEach(a => a.classList.toggle('act', a.getAttribute('href') === id));
      if (!hovering) moveHl($('a.act', links));
    }
  }, { rootMargin: '-48% 0px -48% 0px' });
  ['planos', 'recursos', 'como-funciona', 'bastidores', 'duvidas'].forEach(id => secIO.observe(document.getElementById(id)));
  const topIO = new IntersectionObserver(([en]) => {
    if (en.isIntersecting) { secLinks.forEach(a => a.classList.remove('act')); if (!hovering) moveHl(null); }
  }, { rootMargin: '-48% 0px -48% 0px' });
  topIO.observe($('.hero'));

  const darks = $$('.dark');
  const darkOn = new Set();
  const darkIO = new IntersectionObserver(entries => {
    for (const en of entries) en.isIntersecting ? darkOn.add(en.target) : darkOn.delete(en.target);
    nav.classList.toggle('on-dark', darkOn.size > 0);
  }, { rootMargin: '-30px 0px -94% 0px' });
  darks.forEach(d => darkIO.observe(d));

  let lastY = scrollY;
  const onScroll = y => {
    const d = y - lastY;
    if (y > 240 && d > 3) nav.classList.add('hide');
    else if (d < -3 || y < 240) nav.classList.remove('hide');
    lastY = y;
  };
  if (lenis) lenis.on('scroll', e => onScroll(e.scroll));
  else addEventListener('scroll', () => onScroll(scrollY), { passive: true });

  /* ---------- cursor ---------- */
  if (FINE && !RM) {
    root.classList.add('has-cursor');
    const cur = $('.cursor'), dot = $('.cursor-dot'), ring = $('.cursor-ring'), lab = $('.cursor-label');
    let mx = -100, my = -100, rx = -100, ry = -100, frame = 0;
    addEventListener('pointermove', e => { mx = e.clientX; my = e.clientY; cur.style.opacity = 1; }, { passive: true });
    document.addEventListener('mouseleave', () => { cur.style.opacity = 0; });
    /* sobre fundo bordô o cursor fica creme; a checagem roda também durante a rolagem */
    const tone = () => {
      const el = mx > -50 && document.elementFromPoint(mx, my);
      cur.classList.toggle('dk', !!(el && el.closest('.dark, .menu, .loader')));
    };
    tickers.push(dt => {
      const k = 1 - Math.pow(1 - 0.2, dt / 16.67);
      rx += (mx - rx) * k; ry += (my - ry) * k;
      dot.style.transform = `translate3d(${mx}px,${my}px,0)`;
      ring.style.transform = `translate3d(${rx}px,${ry}px,0)`;
      if (++frame % 6 === 0) tone();
    });
    document.addEventListener('pointerover', e => {
      const t = e.target.closest('[data-cursor], a, button, .field');
      const label = t && t.dataset.cursor;
      cur.classList.toggle('big', !!label);
      cur.classList.toggle('link', !!t && !label);
      lab.textContent = label || '';
    });
  }

  /* ---------- botões magnéticos ---------- */
  if (FINE && ANIM) {
    $$('[data-magnetic]').forEach(el => {
      const xTo = gsap.quickTo(el, 'x', { duration: 0.9, ease: 'elastic.out(1, .45)' });
      const yTo = gsap.quickTo(el, 'y', { duration: 0.9, ease: 'elastic.out(1, .45)' });
      el.addEventListener('pointermove', e => {
        const r = el.getBoundingClientRect();
        xTo((e.clientX - r.left - r.width / 2) * 0.22);
        yTo((e.clientY - r.top - r.height / 2) * 0.32);
      });
      el.addEventListener('pointerleave', () => { xTo(0); yTo(0); });
    });
  }

  /* ---------- herói: cartões orbitando a cabeça ---------- */
  const hero = $('.hero'), stage = $('.stage'), himg = $('.hero-img');
  const orbs = $$('.orb'), backP = $('.orbit-back path'), frontP = $('.orbit-front path');
  const O = { a: 0.35, k: ANIM ? 0.4 : 1, fade: ANIM ? 0 : 1, exit: 0, boost: 0, px: 0, py: 0, tx: 0, ty: 0, live: true };
  let geo = null, sizes = [];
  const pt = (t, k) => {
    const s = Math.sin(t), c = Math.cos(t);
    return {
      x: geo.cx + O.px * 26 + geo.rx * k * s,
      y: geo.cy + O.py * 14 + geo.ry * k * c + geo.tilt * k * s,
      z: c
    };
  };
  const arc = (from, to, k) => {
    let d = '';
    const N = 48;
    for (let i = 0; i <= N; i++) {
      const p = pt(from + (to - from) * i / N, k);
      d += (i ? 'L' : 'M') + p.x.toFixed(1) + ' ' + p.y.toFixed(1);
    }
    return d;
  };
  const measure = () => {
    const sw = stage.clientWidth, sh = stage.clientHeight;
    const ih = himg.clientHeight || sh;
    const iw = himg.clientWidth || ih * 702 / 924;
    const top = sh - ih;
    geo = {
      cx: sw / 2,
      cy: top + ih * 0.33,
      rx: Math.min(iw * 0.8, sw / 2 - (sw < 760 ? 60 : 70)),
      ry: ih * 0.17,
      tilt: -iw * 0.06
    };
    sizes = orbs.map(o => [o.offsetWidth, o.offsetHeight]);
    drawLines();
  };
  const renderOrbit = dt => {
    if (!geo || !O.live) return;
    if (ANIM) {
      O.a += dt * (0.00011 + O.boost);
      O.boost *= Math.pow(0.9, dt / 16.67);
      O.px += (O.tx - O.px) * 0.05;
      O.py += (O.ty - O.py) * 0.05;
    }
    const k = O.k * (1 + O.exit * 1.1);
    const vis = O.fade * (1 - O.exit);
    const n = orbs.length;
    orbs.forEach((el, i) => {
      const t = O.a + i * (Math.PI * 2 / n);
      const p = pt(t, k);
      const depth = (p.z + 1) / 2;
      const sc = 0.7 + 0.3 * depth;
      const [w, h] = sizes[i];
      el.style.transform = `translate3d(${(p.x - w / 2).toFixed(1)}px,${(p.y - h / 2).toFixed(1)}px,0) perspective(800px) rotateY(${(Math.sin(t) * -34).toFixed(1)}deg) scale(${sc.toFixed(3)})`;
      el.style.zIndex = p.z > 0 ? 4 : 1;
      el.style.opacity = (vis * (0.35 + 0.65 * depth)).toFixed(3);
    });
    backP.setAttribute('d', arc(Math.PI / 2, Math.PI * 1.5, k));
    frontP.setAttribute('d', arc(-Math.PI / 2, Math.PI / 2, k));
    backP.style.opacity = frontP.style.opacity = vis;
  };
  tickers.push(renderOrbit);

  const drawLines = () => {
    const fl = $('.fc-left'), fr = $('.fc-right');
    if (!fl || getComputedStyle(fl).display === 'none') return;
    const ox = stage.offsetLeft, oy = stage.offsetTop;
    const L = pt(-Math.PI / 2, 1), R = pt(Math.PI / 2, 1);
    const ax = fl.offsetLeft + fl.offsetWidth * 0.42, ay = fl.offsetTop + fl.offsetHeight - 24;
    const bx = fr.offsetLeft + 24, by = fr.offsetTop + fr.offsetHeight * 0.72;
    const lx = ox + L.x, ly = oy + L.y, rx = ox + R.x, ry = oy + R.y;
    $('.hl-l').setAttribute('d', `M${ax} ${ay}C${ax} ${Math.max(ly, ay + 60)} ${lx - 140} ${ly} ${lx} ${ly}`);
    $('.hl-r').setAttribute('d', `M${bx} ${by}C${bx - 110} ${by} ${rx + 120} ${ry} ${rx} ${ry}`);
  };

  const heroReady = () => { measure(); renderOrbit(0); };
  if (himg.complete) heroReady(); else himg.addEventListener('load', heroReady);
  let rT;
  addEventListener('resize', () => { clearTimeout(rT); rT = setTimeout(heroReady, 120); });
  document.fonts && document.fonts.ready.then(heroReady);

  new IntersectionObserver(([en]) => { O.live = en.isIntersecting; }).observe(hero);

  if (FINE && ANIM) {
    const fxL = gsap.quickTo('.fc-left', 'x', { duration: 1.2, ease: 'power3.out' });
    const fxR = gsap.quickTo('.fc-right', 'x', { duration: 1.2, ease: 'power3.out' });
    const bx = gsap.quickTo('.badge', 'x', { duration: 1.2, ease: 'power3.out' });
    hero.addEventListener('pointermove', e => {
      O.tx = e.clientX / innerWidth - 0.5;
      O.ty = e.clientY / innerHeight - 0.5;
      fxL(O.tx * -30); fxR(O.tx * -22); bx(O.tx * 16);
    });
  }
  if (lenis) lenis.on('scroll', e => { O.boost = Math.max(O.boost, Math.min(0.004, Math.abs(e.velocity) * 0.00012)); });

  /* ---------- marquee guiado pela rolagem ---------- */
  const mq = $('.mq-track');
  let mqX = 0, mqDir = 1, mqSkew = 0, mqOn = false, half = mq.scrollWidth / 2;
  addEventListener('resize', () => { half = mq.scrollWidth / 2; });
  document.fonts && document.fonts.ready.then(() => { half = mq.scrollWidth / 2; });
  new IntersectionObserver(([en]) => { mqOn = en.isIntersecting; }).observe(mq);
  if (!RM) {
    tickers.push(dt => {
      if (!mqOn) return;
      const v = lenis ? lenis.velocity : 0;
      if (v > 0.5) mqDir = 1; else if (v < -0.5) mqDir = -1;
      mqX -= (0.55 + Math.min(Math.abs(v) * 0.4, 14)) * mqDir * (dt / 16.67);
      if (mqX <= -half) mqX += half;
      if (mqX > 0) mqX -= half;
      mqSkew += (clamp(v * -0.25, -9, 9) - mqSkew) * 0.12;
      mq.style.transform = `translate3d(${mqX.toFixed(2)}px,0,0) skewX(${mqSkew.toFixed(2)}deg)`;
    });
  }

  /* ---------- recursos: trocar a tela do app ---------- */
  const fts = $$('.ft'), scrs = $$('.scr'), icons = $$('.app-side i'), ind = $('.app-ind'), appTitle = $('.app-title');
  const names = ['Marcas', 'Propostas', 'Contratos', 'Entregas', 'Financeiro'];
  const ftDots = $$('.ft-dots i');
  const kc = $('.kc-move'), colNeg = $('[data-col="neg"]'), colDone = $('[data-col="fechado"]');
  const fmt = v => 'R$ ' + Math.round(v).toLocaleString('pt-BR');
  let curScr = 0, resetT = null;
  const placeInd = () => {
    const ic = icons[curScr];
    ind.style.top = icons[0].offsetTop + 'px';
    ind.style.left = ic.offsetLeft + 'px';
    ind.style.transform = `translateY(${ic.offsetTop - icons[0].offsetTop}px)`;
  };
  placeInd();
  addEventListener('resize', placeInd);

  const setCount = (col, n) => { $('h4 i', col).textContent = n; };
  const resetBoard = () => {
    if (kc.parentElement === colNeg) return;
    colNeg.appendChild(kc);
    kc.classList.remove('kc-done');
    setCount(colNeg, 1); setCount(colDone, 2);
    if (GS) gsap.set(kc, { clearProps: 'transform' });
  };
  const playScr = i => {
    if (!ANIM) return;
    const E = 'expo.out';
    if (i === 0) gsap.from('.scr-brands .row', { y: 18, opacity: 0, stagger: 0.06, duration: 0.9, ease: E, delay: 0.1 });
    if (i === 1) {
      gsap.from('.scr-board .col', { y: 20, opacity: 0, stagger: 0.06, duration: 0.9, ease: E });
      gsap.delayedCall(0.9, () => {
        if (curScr !== 1 || kc.parentElement !== colNeg) return;
        const a = kc.getBoundingClientRect();
        colDone.insertBefore(kc, $('.kc', colDone));
        kc.classList.add('kc-done');
        setCount(colNeg, 0); setCount(colDone, 3);
        const b = kc.getBoundingClientRect();
        gsap.fromTo(kc, { x: a.left - b.left, y: a.top - b.top, rotate: -5, scale: 1.04 },
          { x: 0, y: 0, rotate: 0, scale: 1, duration: 1.2, ease: 'expo.inOut' });
      });
    }
    if (i === 2) {
      gsap.timeline()
        .from('.doc-f > div, .doc-lines i', { y: 12, opacity: 0, stagger: 0.05, duration: 0.8, ease: E })
        .fromTo('.sig-a', { clipPath: 'inset(0% 100% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.1, ease: 'power2.inOut' }, 0.3)
        .fromTo('.sig-b', { clipPath: 'inset(0% 100% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1, ease: 'power2.inOut' }, 1.1)
        .from('.doc-ok', { scale: 0.6, opacity: 0, duration: 0.8, ease: 'back.out(2)' }, 1.9);
    }
    if (i === 3) {
      gsap.from('.week > div', { y: 22, opacity: 0, stagger: 0.05, duration: 0.9, ease: E });
      gsap.from('.toast', { y: 50, opacity: 0, duration: 1, ease: 'back.out(1.4)', delay: 0.8 });
    }
    if (i === 4) {
      gsap.fromTo('.bars i', { scaleY: 0 }, { scaleY: 1, stagger: 0.07, duration: 1.2, ease: E });
      $$('.count').forEach(el => {
        const o = { v: 0 };
        gsap.to(o, { v: +el.dataset.v, duration: 1.6, ease: 'power3.out', onUpdate: () => { el.textContent = fmt(o.v); } });
      });
      gsap.from('.pay', { x: 30, opacity: 0, duration: 1, ease: E, delay: 0.5 });
    }
  };
  const setScr = i => {
    if (i === curScr) return;
    const prev = curScr;
    curScr = i;
    fts.forEach((f, j) => { f.classList.toggle('on', j === i); f.classList.toggle('past', j < i); });
    ftDots.forEach((d, j) => d.classList.toggle('on', j <= i));
    scrs.forEach((s, j) => s.classList.toggle('on', j === i));
    icons.forEach((c, j) => c.classList.toggle('on', j === i));
    placeInd();
    if (ANIM) {
      gsap.killTweensOf(appTitle);
      gsap.to(appTitle, { yPercent: -60, opacity: 0, duration: 0.25, ease: 'power2.in', onComplete: () => {
        appTitle.textContent = names[i];
        gsap.fromTo(appTitle, { yPercent: 60, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.6, ease: 'expo.out' });
      } });
    } else appTitle.textContent = names[i];
    if (prev === 1) { clearTimeout(resetT); resetT = setTimeout(() => { if (curScr !== 1) resetBoard(); }, 800); }
    playScr(i);
  };
  /* computador: o texto que cruza o meio da tela define a tela do app */
  const ftNarrow = matchMedia('(max-width: 980px)');
  const ftIO = new IntersectionObserver(entries => {
    if (ftNarrow.matches) return;
    for (const en of entries) if (en.isIntersecting) setScr(fts.indexOf(en.target));
  }, { rootMargin: '-50% 0px -50% 0px' });
  fts.forEach(f => ftIO.observe(f));
  /* celular: app e texto presos juntos; o progresso no trilho escolhe o recurso */
  const ftTrack = $('.ft-track');
  let ftQueued = false;
  const ftScroll = () => {
    ftQueued = false;
    if (!ftNarrow.matches) return;
    const r = ftTrack.getBoundingClientRect();
    const run = r.height - innerHeight;
    if (run <= 0) return;
    const p = clamp(-r.top / run, 0, 0.9999);
    setScr(Math.floor(p * fts.length));
  };
  addEventListener('scroll', () => { if (!ftQueued) { ftQueued = true; requestAnimationFrame(ftScroll); } }, { passive: true });
  ftScroll();

  /* ---------- como funciona: passos acendem quando o caminhante passa ---------- */
  const jrSteps = $$('.jr-steps li');
  const jrXs = jrSteps.map(li => parseFloat(li.style.getPropertyValue('--x')) / 100);
  const JR0 = 0.06, JR1 = 0.91;
  const setStep = feet => {
    let cur = 0;
    jrSteps.forEach((li, i) => {
      const on = feet >= jrXs[i] - 0.004;
      li.classList.toggle('on', on);
      if (on) cur = i;
    });
    jrSteps.forEach((li, i) => li.classList.toggle('cur', i === cur));
  };
  setStep(ANIM ? JR0 : JR1);
  if (!ANIM) root.classList.add('rm');

  /* ---------- bastidores: botões do carrossel (celular) ---------- */
  const gt = $('.gal-track'), galIntro = $('.gal-intro'), galPin = $('.gal-pin');
  const mqMobile = matchMedia('(max-width: 760px)');
  const placeIntro = () => {
    if (mqMobile.matches) { if (galIntro.parentElement !== galPin) galPin.insertBefore(galIntro, gt); }
    else if (galIntro.parentElement !== gt) gt.insertBefore(galIntro, gt.firstChild);
  };
  placeIntro();
  mqMobile.addEventListener('change', placeIntro);
  const galStep = dir => gt.scrollBy({ left: dir * gt.clientWidth * 0.8, behavior: RM ? 'auto' : 'smooth' });
  $('.gal-next').addEventListener('click', () => galStep(1));
  $('.gal-prev').addEventListener('click', () => galStep(-1));
  gt.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight') { e.preventDefault(); galStep(1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); galStep(-1); }
  });

  /* ---------- dúvidas ---------- */
  $$('.qa button').forEach(b => b.addEventListener('click', () => {
    const qa = b.closest('.qa');
    const open = !qa.classList.contains('open');
    $$('.qa.open').forEach(o => { if (o !== qa) { o.classList.remove('open'); $('button', o).setAttribute('aria-expanded', 'false'); } });
    qa.classList.toggle('open', open);
    b.setAttribute('aria-expanded', String(open));
    if (GS) setTimeout(() => ScrollTrigger.refresh(), 850);
  }));

  /* ---------- planos: mensal / anual ---------- */
  const prBtns = $$('.pr-toggle button'), prHl = $('.pr-hl');
  const placePrHl = () => {
    const b = prBtns.find(x => x.getAttribute('aria-pressed') === 'true');
    prHl.style.width = b.offsetWidth + 'px';
    prHl.style.transform = `translateX(${b.offsetLeft}px)`;
  };
  const setPeriod = per => {
    prBtns.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.period === per)));
    placePrHl();
    $$('.plan').forEach(pl => {
      const num = $('.price b', pl), bill = $('.bill', pl);
      const v = num.dataset[per], t = bill.dataset[per];
      if (num.textContent === v && bill.textContent === t) return;
      const put = () => {
        const [int, cts] = v.split(',');
        num.textContent = int;
        if (cts) { const s = document.createElement('span'); s.className = 'cts'; s.textContent = ',' + cts; num.append(s); }
        bill.textContent = t;
      };
      if (!ANIM) { put(); return; }
      gsap.killTweensOf([num, bill]);
      gsap.timeline()
        .to([num, bill], { yPercent: -45, opacity: 0, duration: 0.2, ease: 'power2.in', onComplete: put })
        .fromTo([num, bill], { yPercent: 45, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.7, ease: 'expo.out', stagger: 0.05 });
    });
  };
  prBtns.forEach(b => b.addEventListener('click', () => setPeriod(b.dataset.period)));
  placePrHl();
  addEventListener('resize', placePrHl);
  document.fonts && document.fonts.ready.then(placePrHl);

  /* ---------- lista de espera ---------- */
  const form = $('.form'), msg = $('.form-msg');
  form.addEventListener('submit', async e => {
    e.preventDefault();
    if (form.classList.contains('done')) return;
    let bad = null;
    $$('.field', form).forEach(f => {
      const inp = $('input', f);
      const ok = inp.value.trim() !== '' && inp.checkValidity();
      f.classList.toggle('err', !ok);
      if (!ok && !bad) bad = inp;
    });
    if (bad) { msg.textContent = 'Confere os campos destacados, por favor.'; bad.focus(); return; }
    const data = Object.fromEntries(new FormData(form));
    data.instagram = '@' + data.instagram.trim().replace(/^@+/, '');
    const nome = data.nome.trim().split(/\s+/)[0];
    const ep = form.dataset.endpoint;
    if (ep) {
      msg.textContent = 'Enviando…';
      try {
        const r = await fetch(ep, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
        if (!r.ok) throw new Error(r.status);
        form.classList.add('done');
        msg.textContent = `Pronto, ${nome}! Você está na lista. A gente te chama em breve.`;
      } catch (err) {
        msg.textContent = 'Não deu para enviar agora. Tenta de novo em instantes?';
      }
    } else {
      form.classList.add('done');
      msg.textContent = `Obrigado, ${nome}! Este formulário ainda está em modo de prévia — o envio será ativado no lançamento.`;
    }
  });
  $$('.field input', form).forEach(i => i.addEventListener('input', () => i.closest('.field').classList.remove('err')));

  /* =========================================================
     Animações (só com GSAP e sem "reduzir movimento")
     ========================================================= */
  const loader = $('.loader');
  if (!ANIM) {
    if (loader) loader.remove();
  } else {
    const E = 'expo.out';

    /* --- entrada do herói (pausada até o loader) --- */
    const hi = gsap.timeline({ paused: true, defaults: { ease: E } });
    hi.from('.nav-links, .nav-end', { y: -24, opacity: 0, duration: 1.3, stagger: 0.08 }, 0.15)
      .from('.hero-title .mk > *', { yPercent: 118, duration: 1.6, stagger: 0.14 }, 0)
      .fromTo('.hero .sig', { clipPath: 'inset(0% 100% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 2, ease: 'power2.inOut' }, 0.45)
      .from('.hero-sub, .hero-ctas', { y: 26, opacity: 0, duration: 1.4, stagger: 0.1 }, 0.55)
      .from('.hero-img', mqMobile.matches ? { yPercent: 10, opacity: 0, scale: 0.97, duration: 1.8 } : { yPercent: 12, opacity: 0, scale: 0.96, filter: 'blur(16px)', duration: 2, clearProps: 'filter' }, 0.25)
      .to(O, { k: 1, fade: 1, duration: 2.4, ease: 'expo.out' }, 0.7)
      .from('.float-card', { y: 50, opacity: 0, duration: 1.6, stagger: 0.15 }, 1)
      .fromTo('.hl', { strokeDasharray: 1, strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 1.8, ease: 'power2.inOut' }, 1.3)
      .from('.badge', { scale: 0.5, opacity: 0, rotate: -120, duration: 1.8 }, 1)
      .from('.hero-foot', { y: 24, opacity: 0, duration: 1.3, stagger: 0.1 }, 1.2)
      .add(() => {
        gsap.to('.fc-left', { y: -12, duration: 3.2, yoyo: true, repeat: -1, ease: 'sine.inOut' });
        gsap.to('.fc-right', { y: 10, duration: 3.6, yoyo: true, repeat: -1, ease: 'sine.inOut' });
      });
    gsap.to('.badge > svg:first-child', { rotate: 360, duration: 24, repeat: -1, ease: 'none', transformOrigin: '50% 50%' });

    /* --- loader: o "e" se desenha e a tela vira o logo do menu --- */
    if (loader) {
      loader.style.animation = 'none';
      if (lenis) lenis.stop();
      if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
      window.scrollTo(0, 0);
      const le = $('.loader-e');
      const W = innerWidth, H = innerHeight;
      gsap.set(loader, { clipPath: `circle(${Math.hypot(W, H)}px at ${W / 2}px ${H / 2}px)` });
      const tl = gsap.timeline({ delay: 0.15, onComplete: () => { loader.remove(); if (lenis && !root.classList.contains('onb-open')) lenis.start(); } });
      tl.to('.le-stroke', { strokeDashoffset: 0, duration: 1.15, ease: 'power2.inOut' })
        .to('.le-fill', { opacity: 1, duration: 0.45, ease: 'power1.out' }, '-=.3')
        .to('.le-stroke', { opacity: 0, duration: 0.3 }, '<')
        .add(() => {
          const m = $('.brand-mark').getBoundingClientRect();
          const r = le.getBoundingClientRect();
          const cx = m.left + m.width / 2, cy = m.top + m.height / 2;
          gsap.timeline()
            .to(loader, { clipPath: `circle(${m.width / 2}px at ${cx}px ${cy}px)`, duration: 1.25, ease: 'expo.inOut' }, 0)
            .to(le, { x: m.left - r.left, y: m.top - r.top, scale: m.width / r.width, transformOrigin: '0 0', duration: 1.25, ease: 'expo.inOut' }, 0)
            .add(() => hi.play(), 0.55);
        }, '+=0.12');
      tl.to({}, { duration: 1.3 });
    } else hi.play();

    /* --- saída do herói ao rolar --- */
    gsap.timeline({ scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } })
      .to(O, { exit: 1, ease: 'none' }, 0)
      .to('.hero-copy', { yPercent: -22, opacity: 0.15, ease: 'none' }, 0)
      .to('.stage', { yPercent: 10, ease: 'none' }, 0)
      .to('.fc-left', { yPercent: -90, ease: 'none' }, 0)
      .to('.fc-right', { yPercent: -60, ease: 'none' }, 0)
      .to('.badge', { yPercent: -120, ease: 'none' }, 0);

    const afterFonts = cb => {
      let done = false;
      const go = () => { if (!done) { done = true; cb(); } };
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(go);
      setTimeout(go, 1500);
    };

    afterFonts(() => {
      /* --- títulos em linhas mascaradas --- */
      if (typeof SplitText !== 'undefined') {
        $$('.split').forEach(el => {
          const sp = SplitText.create(el, { type: 'lines', mask: 'lines', linesClass: 'ln' });
          gsap.from(sp.lines, { yPercent: 110, duration: 1.4, ease: E, stagger: 0.1, scrollTrigger: { trigger: el, start: 'top 86%', once: true } });
        });

        /* --- manifesto: palavras acendem com a rolagem --- */
        const mf = $('.mf-text');
        const ws = SplitText.create(mf, { type: 'words', wordsClass: 'w' });
        gsap.fromTo(ws.words, { opacity: 0.14 }, { opacity: 1, stagger: 0.1, ease: 'none', scrollTrigger: { trigger: mf, start: 'top 78%', end: 'bottom 42%', scrub: 0.6 } });
      }

      /* --- multidão: a foto se abre, o texto aparece, a câmera dá zoom no rapaz
             e a tela escurece até o bordô; os planos sobem por cima --- */
      const side = innerWidth < 760 ? 9 : 32, vert = innerWidth < 760 ? 20 : 14;
      gsap.timeline({ scrollTrigger: { trigger: '.crowd', start: 'top top', end: 'bottom bottom', scrub: 1 } })
        .fromTo('.crowd-media', { clipPath: `inset(${vert}% ${side}% ${vert}% ${side}% round 28px)` }, { clipPath: 'inset(0% 0% 0% 0% round 0px)', ease: 'power2.inOut', duration: 1 }, 0)
        .fromTo('.crowd-media img', { scale: 1.35 }, { scale: 1, ease: 'power2.inOut', duration: 1 }, 0)
        .from('.crowd-copy .cc-1', { yPercent: 70, opacity: 0, duration: 0.35, ease: 'power3.out' }, 0.62)
        .fromTo('.crowd-copy .cc-2', { clipPath: 'inset(0% 100% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.45, ease: 'power1.inOut' }, 0.75)
        .from('.crowd-copy p', { y: 30, opacity: 0, duration: 0.3 }, 0.9)
        .to('.crowd-copy', { y: -60, opacity: 0, duration: 0.25, ease: 'power1.in' }, 1.4)
        .to('.crowd-media img', { scale: 3.1, ease: 'power1.in', duration: 1.2 }, 1.4)
        .to('.crowd-fill', { opacity: 1, ease: 'power1.in', duration: 0.5 }, 2.1);

      /* --- como funciona: o homem caminha pelo plano branco, com a sombra atrás --- */
      const scene = $('.jr-scene'), walker = $('.walker');
      /* o fim do trajeto respeita a largura da tela: o corpo não pode sair pela direita */
      const jrEnd = () => Math.min(JR1, 1 - (walker.offsetWidth * 0.2 + 14) / scene.clientWidth);
      const walkDist = () => scene.clientWidth * (jrEnd() - JR0);
      gsap.timeline({ scrollTrigger: { trigger: '.journey', start: 'top top', end: 'bottom bottom', scrub: 1, invalidateOnRefresh: true } })
        .fromTo('.walker', { x: 0, scale: 1 }, { x: walkDist, scale: 0.9, transformOrigin: '81.5% 91.8%', ease: 'none', duration: 1,
          onUpdate() { setStep(JR0 + (jrEnd() - JR0) * this.progress()); } }, 0)
        .fromTo('.jr-trail', { scaleX: JR0 }, { scaleX: jrEnd, ease: 'none', duration: 1 }, 0)
        .to({}, { duration: 0.14 });
      gsap.from('.walker', { opacity: 0, xPercent: -14, duration: 1.6, ease: E, scrollTrigger: { trigger: '.journey', start: 'top 60%', once: true } });
      gsap.from('.jr-dot', { scale: 0, duration: 1, ease: 'back.out(2.4)', stagger: 0.12, scrollTrigger: { trigger: '.journey', start: 'top 55%', once: true } });

      /* --- adeus, planilha: a palavra desliza, é riscada e vira manchete --- */
      gsap.fromTo('.paper-word', { x: '16vw' }, { x: '-16vw', ease: 'none', scrollTrigger: { trigger: '.paper', start: 'top bottom', end: 'bottom top', scrub: true } });
      gsap.fromTo('.strike', { scaleX: 0 }, { scaleX: 1, ease: 'none', scrollTrigger: { trigger: '.paper-stage', start: 'top 45%', end: 'center 30%', scrub: 1 } });
      gsap.fromTo('.np', { yPercent: 6 }, { yPercent: -2, ease: 'none', scrollTrigger: { trigger: '.paper', start: 'top bottom', end: 'bottom top', scrub: true } });
      const npTl = gsap.timeline({ scrollTrigger: { trigger: '.np', start: 'top 62%', once: true } });
      if (typeof SplitText !== 'undefined') {
        const hd = SplitText.create('.np-head span', { type: 'chars' });
        npTl.from(hd.chars, { opacity: 0, duration: 0.5, ease: 'power1.out', stagger: { each: 0.05, from: 'random' } }, 0.2);
      }
      npTl.fromTo('.np-cols i', { clipPath: 'inset(0% 0% 100% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.4, ease: 'power2.inOut', stagger: 0.09 }, 0.5);

      /* --- bastidores: trilho horizontal preso --- */
      const mm = gsap.matchMedia();
      mm.add('(min-width: 761px)', () => {
        const dist = () => Math.max(0, gt.scrollWidth - innerWidth);
        const prog = $('.gal-progress span');
        const tw = gsap.to(gt, {
          x: () => -dist(), ease: 'none',
          scrollTrigger: { trigger: '.gal-pin', start: 'top top', end: () => '+=' + dist(), scrub: 1, pin: true, anticipatePin: 1, invalidateOnRefresh: true,
            onUpdate: s => { prog.style.transform = `scaleX(${s.progress})`; } }
        });
        $$('.gal-media img').forEach(im => {
          gsap.fromTo(im, { xPercent: -7 }, { xPercent: 7, ease: 'none', scrollTrigger: { trigger: im.closest('.gal-item'), containerAnimation: tw, start: 'left right', end: 'right left', scrub: true } });
        });
        gsap.from('.gal-intro h2, .gal-intro p', { y: 40, opacity: 0, duration: 1.3, ease: E, stagger: 0.1, scrollTrigger: { trigger: '.gallery', start: 'top 70%', once: true } });
      });

      /* --- revelações simples --- */
      $$('.sec-head .label, .jr-head .label, .faq-note, .gal-intro .label, .cta-inner .label, .cta-inner > p, .form, .foot-nav, .mf-top, .mf-foot, .paper-foot h2, .paper-foot p').forEach(el => {
        gsap.from(el, { y: 26, opacity: 0, duration: 1.3, ease: E, scrollTrigger: { trigger: el, start: 'top 92%', once: true } });
      });
      ScrollTrigger.batch('.plan', { start: 'top 90%', once: true, onEnter: b => gsap.from(b, { y: 70, opacity: 0, duration: 1.4, ease: E, stagger: 0.1 }) });
      gsap.from('.pr-bar', { y: 26, opacity: 0, duration: 1.3, ease: E, scrollTrigger: { trigger: '.pr-bar', start: 'top 92%', once: true } });
      ScrollTrigger.batch('.qa', { start: 'top 92%', once: true, onEnter: b => gsap.from(b, { y: 30, opacity: 0, duration: 1.2, ease: E, stagger: 0.08 }) });
      gsap.from('.app', { y: 60, opacity: 0, scale: 0.97, duration: 1.6, ease: E, scrollTrigger: { trigger: '.ft-track', start: 'top 80%', once: true } });

      /* --- chamada final --- */
      gsap.fromTo('.cta-media img', { yPercent: -5 }, { yPercent: 5, ease: 'none', scrollTrigger: { trigger: '.cta', start: 'top bottom', end: 'bottom top', scrub: true } });
      gsap.timeline({ scrollTrigger: { trigger: '.cta h2', start: 'top 80%', once: true } })
        .from('.cta .ct-1', { yPercent: 60, opacity: 0, duration: 1.3, ease: E })
        .fromTo('.cta h2 .script', { clipPath: 'inset(0% 100% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.6, ease: 'power2.inOut' }, 0.35);

      /* --- rodapé --- */
      gsap.fromTo('.foot-word svg', { yPercent: 72 }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: '.foot-word', start: 'top bottom', end: 'bottom bottom', scrub: 1 } });
      gsap.fromTo('.foot-sig', { clipPath: 'inset(0% 100% 0% 0%)' }, { clipPath: 'inset(-20% -5% -20% 0%)', duration: 1.8, ease: 'power2.inOut', scrollTrigger: { trigger: '.foot-sig', start: 'top 92%', once: true } });

      ScrollTrigger.refresh();
    });
  }
}
