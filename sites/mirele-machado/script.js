/* ==========================================================================
   Mirele Machado — Cabelo e Pele
   Interações: rolagem suave (Lenis), animações (GSAP + ScrollTrigger),
   cabeçalho inteligente, menu mobile, modal de serviços e WhatsApp.
   ========================================================================== */
(() => {
  'use strict';

  const WHATSAPP = '5564992285094';
  const root = document.documentElement;
  const $ = (s, ctx = document) => ctx.querySelector(s);
  const $$ = (s, ctx = document) => Array.from(ctx.querySelectorAll(s));
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hasGsap = Boolean(window.gsap && window.ScrollTrigger);
  const motion = hasGsap && !reduceMotion;

  root.classList.add('ready');
  if (!motion) root.classList.add('no-motion');

  const waLink = (msg) => `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(msg)}`;

  /* ---------- Links do WhatsApp com mensagem pronta ---------- */
  $$('[data-wa]').forEach((a) => { a.href = waLink(a.dataset.wa); });

  const year = $('#year');
  if (year) year.textContent = String(new Date().getFullYear());

  /* ---------- Rolagem suave ---------- */
  let lenis = null;
  if (!reduceMotion && window.Lenis) {
    lenis = new window.Lenis({
      duration: 1.15,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    });
    if (hasGsap) {
      lenis.on('scroll', window.ScrollTrigger.update);
      window.gsap.ticker.add((time) => lenis.raf(time * 1000));
      window.gsap.ticker.lagSmoothing(0);
    } else {
      const raf = (time) => { lenis.raf(time); requestAnimationFrame(raf); };
      requestAnimationFrame(raf);
    }
  }

  const header = $('#siteHeader');
  const headerOffset = () => (header ? header.offsetHeight : 0);
  const lockScroll = (locked) => {
    if (lenis) locked ? lenis.stop() : lenis.start();
    document.body.style.overflow = locked ? 'hidden' : '';
  };

  /* ---------- Menu mobile ---------- */
  const menuBtn = $('#menuBtn');
  const menu = $('#mobileMenu');
  let menuOpen = false;
  let pinHeader = false; // mantém o cabeçalho visível durante a navegação pelo menu

  function setMenu(open) {
    if (!menu || !menuBtn || open === menuOpen) return;
    menuOpen = open;
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
    if (open) {
      menu.hidden = false;
      requestAnimationFrame(() => menu.classList.add('is-open'));
      header?.classList.remove('is-hidden');
      lockScroll(true);
    } else {
      menu.classList.remove('is-open');
      lockScroll(false);
      setTimeout(() => { if (!menuOpen) menu.hidden = true; }, 420);
    }
  }
  menuBtn?.addEventListener('click', () => setMenu(!menuOpen));

  /* ---------- Âncoras internas ---------- */
  $$('a[href^="#"]').forEach((a) => {
    a.addEventListener('click', (e) => {
      const id = a.getAttribute('href');
      if (!id || id.length < 2) return;
      const target = $(id);
      if (!target) return;
      e.preventDefault();
      const wasOpen = menuOpen;
      setMenu(false);
      pinHeader = true;
      header?.classList.remove('is-hidden');
      const release = () => { pinHeader = false; };
      const go = () => {
        if (lenis) {
          lenis.scrollTo(id === '#inicio' ? 0 : target, {
            offset: id === '#inicio' ? 0 : -headerOffset() + 1,
            onComplete: release,
          });
        } else {
          target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
          setTimeout(release, 900);
        }
      };
      wasOpen ? setTimeout(go, 60) : go();
      if (id !== '#conteudo') {
        try { history.replaceState(null, '', id === '#inicio' ? location.pathname + location.search : id); } catch (_) { /* ambiente restrito */ }
      }
      if (id === '#conteudo') target.setAttribute('tabindex', '-1'), target.focus({ preventScroll: true });
    });
  });

  /* ---------- Cabeçalho: fundo ao rolar, esconde ao descer ---------- */
  const waFloat = $('#waFloat');
  const hero = $('#inicio');
  let lastY = window.scrollY;
  let ticking = false;

  function onScroll() {
    const y = window.scrollY;
    const heroH = hero ? hero.offsetHeight : 600;
    header?.classList.toggle('is-scrolled', y > 12);
    if (!menuOpen && !pinHeader) {
      const goingDown = y > lastY + 4;
      const goingUp = y < lastY - 4;
      if (goingDown && y > heroH * 0.6) header?.classList.add('is-hidden');
      else if (goingUp || y < heroH * 0.6) header?.classList.remove('is-hidden');
    }
    waFloat?.classList.toggle('is-visible', y > heroH * 0.55);
    lastY = y;
    ticking = false;
  }
  window.addEventListener('scroll', () => {
    if (!ticking) { ticking = true; requestAnimationFrame(onScroll); }
  }, { passive: true });
  onScroll();

  /* ---------- Link ativo no menu ---------- */
  const navLinks = $$('[data-nav]');
  if ('IntersectionObserver' in window && navLinks.length) {
    const map = new Map(navLinks.map((l) => [l.getAttribute('href').slice(1), l]));
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        navLinks.forEach((l) => l.classList.remove('is-active'));
        map.get(entry.target.id)?.classList.add('is-active');
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    ['inicio', 'historia', 'servicos', 'contato'].forEach((id) => { const s = $(`#${id}`); if (s) io.observe(s); });
  }

  /* ---------- Modal de serviços ---------- */
  const SERVICES = {
    cortes: {
      tag: 'Design & movimento',
      title: 'Cortes personalizados',
      description: 'Análise de visagismo, textura dos fios e rotina diária para criar cortes modernos, leves e com caimento natural.',
      benefits: [
        'Consultoria personalizada conforme o formato do rosto',
        'Acabamento preciso para facilitar a finalização em casa',
        'Higienização completa e finalização profissional inclusas',
      ],
      message: 'Olá, Mirele! Gostaria de agendar um horário para Corte no salão Mirele Machado — Cabelo e Pele.',
    },
    tratamentos: {
      tag: 'Saúde capilar',
      title: 'Tratamentos & cronograma',
      description: 'Protocolos de hidratação profunda, nutrição e reconstrução da fibra capilar para devolver brilho, maciez e resistência aos fios.',
      benefits: [
        'Diagnóstico da necessidade real do fio antes da aplicação',
        'Reposição lipídica, hídrica e de massa capilar',
        'Ideal para cabelos com química, ressecamento ou pós-coloração',
      ],
      message: 'Olá, Mirele! Gostaria de agendar um horário para Tratamento Capilar no salão Mirele Machado — Cabelo e Pele.',
    },
    penteados: {
      tag: 'Ocasiões especiais',
      title: 'Penteados & escovas',
      description: 'Produções sofisticadas e duradouras para eventos, formaturas, casamentos ou para o dia a dia, valorizando a elegância natural.',
      benefits: [
        'Escovas modeladas com brilho e movimento',
        'Penteados presos, semipresos e ondas clássicas',
        'Fixação confortável e acabamento impecável',
      ],
      message: 'Olá, Mirele! Gostaria de agendar um horário para Penteado / Escova no salão Mirele Machado — Cabelo e Pele.',
    },
    coloracao: {
      tag: 'Luz & harmonia',
      title: 'Coloração & mechas',
      description: 'Técnicas atuais de iluminação, retoque de raiz e tonalização com proteção da saúde e integridade da fibra capilar.',
      benefits: [
        'Avaliação prévia e teste de mecha para segurança total',
        'Transições suaves e tons personalizados para sua pele',
        'Tratamento pós-química para selagem e luminosidade',
      ],
      message: 'Olá, Mirele! Gostaria de agendar uma avaliação para Coloração / Mechas no salão Mirele Machado — Cabelo e Pele.',
    },
  };

  const modal = $('#serviceModal');
  const modalDialog = modal ? $('.modal-dialog', modal) : null;
  let lastTrigger = null;

  function openModal(key, trigger) {
    const data = SERVICES[key];
    if (!data || !modal) return;
    $('#modalTag').textContent = data.tag;
    $('#modalTitle').textContent = data.title;
    $('#modalDesc').textContent = data.description;
    const list = $('#modalList');
    list.replaceChildren(...data.benefits.map((b) => {
      const li = document.createElement('li');
      li.textContent = b;
      return li;
    }));
    $('#modalCta').href = waLink(data.message);
    lastTrigger = trigger || null;
    modal.hidden = false;
    modalDialog?.setAttribute('data-lenis-prevent', '');
    requestAnimationFrame(() => modal.classList.add('is-open'));
    lockScroll(true);
    $('.modal-close', modal)?.focus({ preventScroll: true });
  }

  function closeModal() {
    if (!modal || modal.hidden) return;
    modal.classList.remove('is-open');
    lockScroll(false);
    setTimeout(() => { modal.hidden = true; }, 380);
    lastTrigger?.focus({ preventScroll: true });
  }

  $$('[data-service]').forEach((card) => {
    card.addEventListener('click', () => openModal(card.dataset.service, card));
  });
  $$('[data-close]', modal || document).forEach((el) => el.addEventListener('click', closeModal));

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (modal && !modal.hidden) closeModal();
      else if (menuOpen) { setMenu(false); menuBtn?.focus(); }
    }
    // Mantém o foco dentro do modal
    if (e.key === 'Tab' && modal && !modal.hidden) {
      const focusables = $$('a[href], button:not([disabled])', modal);
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  /* ---------- Minha história em etapas ---------- */
  const steps = $('#storySteps');
  if (steps) {
    const track = $('.steps-track', steps);
    const panels = $$('.step-panel', steps);
    const tabs = $$('[role="tab"]', steps);
    const prevBtn = $('[data-step-prev]', steps);
    const nextBtn = $('[data-step-next]', steps);
    const counter = $('.step-current', steps);
    const total = panels.length;
    let current = -1;
    let lockUntil = 0; // ignora eventos de rolagem enquanto a troca programada acontece

    steps.style.setProperty('--steps', String(total));

    const setActive = (i) => {
      if (i === current || i < 0 || i >= total) return;
      const hadFocus = document.activeElement;
      current = i;
      tabs.forEach((t, k) => {
        const on = k === i;
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
        t.classList.toggle('is-done', k < i);
      });
      panels.forEach((panel, k) => {
        panel.classList.toggle('is-active', k === i);
        panel.setAttribute('aria-hidden', String(k !== i));
      });
      steps.style.setProperty('--step-progress', total > 1 ? (i / (total - 1)).toFixed(4) : '1');
      if (counter) counter.textContent = String(i + 1).padStart(2, '0');
      if (prevBtn) prevBtn.disabled = i === 0;
      if (nextBtn) nextBtn.disabled = i === total - 1;
      // Se o botão focado foi desativado (início/fim), passa o foco para o outro
      if (hadFocus === nextBtn && nextBtn.disabled) prevBtn?.focus({ preventScroll: true });
      if (hadFocus === prevBtn && prevBtn.disabled) nextBtn?.focus({ preventScroll: true });
    };

    const goTo = (i, focusTab = false) => {
      const idx = Math.max(0, Math.min(total - 1, i));
      lockUntil = performance.now() + 650;
      setActive(idx);
      track.scrollTo({ left: idx * track.clientWidth, behavior: reduceMotion ? 'auto' : 'smooth' });
      if (focusTab) tabs[idx]?.focus({ preventScroll: true });
    };

    let rafId = 0;
    track.addEventListener('scroll', () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        if (performance.now() < lockUntil) return;
        setActive(Math.round(track.scrollLeft / Math.max(1, track.clientWidth)));
      });
    }, { passive: true });

    tabs.forEach((tab, k) => {
      tab.addEventListener('click', () => goTo(k));
      tab.addEventListener('keydown', (e) => {
        const keys = { ArrowRight: k + 1, ArrowLeft: k - 1, Home: 0, End: total - 1 };
        if (e.key in keys) { e.preventDefault(); goTo(keys[e.key], true); }
      });
    });
    prevBtn?.addEventListener('click', () => goTo(current - 1));
    nextBtn?.addEventListener('click', () => goTo(current + 1));
    track.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') { e.preventDefault(); goTo(current + 1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); goTo(current - 1); }
    });

    // Mantém a etapa atual alinhada quando a largura da tela muda
    let resizeTimer = 0;
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        lockUntil = performance.now() + 100;
        track.scrollTo({ left: current * track.clientWidth, behavior: 'auto' });
      }, 120);
    });

    setActive(0);
  }

  /* ---------- Animações ---------- */
  if (!motion) return;

  const { gsap, ScrollTrigger } = window;
  gsap.registerPlugin(ScrollTrigger);
  const mm = gsap.matchMedia();

  // Entrada do hero
  const intro = gsap.timeline({ defaults: { ease: 'expo.out' } });
  intro
    .from('.header-inner', { y: -24, opacity: 0, duration: 1.1, clearProps: 'transform,opacity' }, 0.1)
    .from('.hero-ring', { scale: 0.86, opacity: 0, duration: 2.2 }, 0)
    .from('.hero-word--1', { yPercent: 55, opacity: 0, duration: 1.5 }, 0.15)
    .from('.hero-word--2', { yPercent: 55, opacity: 0, duration: 1.5 }, 0.27)
    .from('.hero-figure', { y: 70, opacity: 0, duration: 1.7 }, 0.35)
    .from('.eyebrow', { y: 12, opacity: 0, duration: 1 }, 0.6)
    .from(['.hero-lead', '.hero-aside'], { y: 22, opacity: 0, duration: 1.1, stagger: 0.1 }, 0.75);

  // Parallax suave do hero ao rolar (apenas no layout desktop)
  mm.add('(min-width: 901px) and (min-aspect-ratio: 5/6)', () => {
    const tl = gsap.timeline({
      scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true },
    });
    tl.to('.hero-name', { yPercent: -18, ease: 'none' }, 0)
      .to('.hero-figure', { y: -40, scale: 1.03, transformOrigin: '50% 0%', ease: 'none' }, 0)
      .to(['.hero-bottom', '.hero-top'], { y: -60, opacity: 0, ease: 'none' }, 0)
      .to('.hero-ring', { scale: 1.12, opacity: 0.4, ease: 'none' }, 0);
  });

  // Revelação de conteúdo ao entrar na tela
  gsap.utils.toArray('[data-reveal]').forEach((el) => {
    gsap.from(el, {
      y: 32,
      opacity: 0,
      duration: 1.2,
      ease: 'expo.out',
      scrollTrigger: { trigger: el, start: 'top 90%', once: true },
    });
  });

  // Foto da história: leve parallax dentro da moldura
  gsap.fromTo('.story-photo img', { yPercent: -6 }, {
    yPercent: 0,
    ease: 'none',
    scrollTrigger: { trigger: '.story', start: 'top bottom', end: 'bottom top', scrub: true },
  });

  // Marca d'água da citação
  gsap.fromTo('.quote-watermark', { rotate: -12 }, {
    rotate: 8,
    ease: 'none',
    scrollTrigger: { trigger: '.quote-band', start: 'top bottom', end: 'bottom top', scrub: true },
  });

  // Recalcula posições quando fontes e imagens terminarem de carregar
  window.addEventListener('load', () => ScrollTrigger.refresh());
  document.fonts?.ready.then(() => ScrollTrigger.refresh());
})();
