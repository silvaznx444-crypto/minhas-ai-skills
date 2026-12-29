/* =========================================================
   Conteúdo do site mudado pelo painel dos pastores
   ---------------------------------------------------------
   O index.html é o "original". O que um pastor muda pelo painel (site/#painel)
   fica no banco (tabela site_conteudo, em supabase/painel.sql) e este arquivo
   coloca por cima do original antes de ligar as animações (js/main.js).
   Se o banco não responder, o site usa a última cópia guardada no aparelho ou
   o original: nunca fica sem abrir.

   Cada coisa que dá para mudar tem uma chave:
     t|página|código|n   texto (o código sai do próprio texto original)
     f|img/foto.jpg      foto ou vídeo (troca em todo lugar em que o arquivo aparece)
     l|página|código|n   para onde um botão leva
     c|página|nome|n     contato de um bloco (WhatsApp, Instagram e mensagem pronta)
     b|página|nome|n     parte escondida
     d|página|nome|n     cartão repetido (cópias)
     galeria|insta       fotos do carrossel do Instagram
     g|código            telefone da lista telefônica
   ATENÇÃO ao mudar um texto direto no index.html: se um pastor já tinha mudado
   aquele texto pelo painel, a mudança dele deixa de valer (a chave muda junto).

   Texto com destaque é guardado como no WhatsApp: "Quer receber uma *visita* em
   casa?". Nada do banco entra como HTML: só como texto.
   ========================================================= */
(function () {
  'use strict';
  var eu = document.currentScript;
  var DEPOIS = ((eu && eu.getAttribute('data-depois')) || '').split(/\s+/).filter(Boolean);
  var root = document.documentElement;
  var LS = 'site-conteudo';
  var PULAR = '[data-loader], .cinema, #painel, svg, script, style, noscript, template, select, textarea, input, video, ' +
    '[data-biz-grid], [data-biz-cats], [data-biz-count], [data-biz-q], [data-mural-grid], [data-mural-tipos], [data-guia-body], ' +
    '[data-wizard-count], [data-review], [data-wizard-done], .form__status, .pc-count, .pc-thumbs, .cover__count, [data-ore-count], ' +
    '[data-sound], [data-wa-tel], [data-ano], [data-cine-dur], .sr, .skip, .loader, .wstep__n, .photo-marquee';
  var INLINE = /^(EM|B|STRONG|I|SMALL|SPAN|U|MARK|SUP|A)$/;

  function $(s, c) { return (c || document).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); }
  function letras(s) { return /[0-9A-Za-z\u00C0-\u00D6\u00D8-\u00F6\u00F8-\u024F]/.test(s || ''); }
  // código curto e estável de um texto (cyrb53)
  function codigo(str) {
    var a = 0xdeadbeef, b = 0x41c6ce57, i, c;
    for (i = 0; i < str.length; i++) { c = str.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
    a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
    b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
    return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
  }
  function linkBom(h) { return /^(https?:\/\/|tel:|mailto:|#)/i.test(h || ''); }
  function midiaBoa(u) { return /^(https:\/\/|img\/|video\/|blob:)/.test(u || ''); }

  /* ---------- textos: do HTML para "texto com *destaque*" e de volta ---------- */
  function semTexto(el) { return !el.textContent.trim(); }
  function assinatura(el) {
    return el.tagName + ' ' + Array.prototype.map.call(el.attributes, function (a) { return a.name + '=' + a.value; }).sort().join(' ');
  }
  // lê uma lista de nós; devolve null quando o miolo é complicado demais para uma caixa só
  function lerNos(pai, ctx, dentro) {
    var out = '', r = { pre: [], pos: [], texto: '' }, meio = false;
    Array.prototype.forEach.call(pai.childNodes, function (n) {
      if (meio) return;
      if (n.nodeType === 3) {
        var s = n.textContent.replace(/\s+/g, ' ');
        if (s.trim() && r.pos.length) { meio = true; return; }
        if (r.pos.length && s === ' ') return;
        out += s; return;
      }
      if (n.nodeType !== 1) return;
      if (n.tagName === 'BR') { out += '\n'; return; }
      if (semTexto(n) || n.matches('.wstep__n')) { // enfeite (ícone, risco, número): fica antes ou depois do texto
        if (!out.trim()) r.pre.push(n); else r.pos.push(n);
        return;
      }
      if (r.pos.length) { meio = true; return; }
      if (!letras(n.textContent)) { var k = n.textContent.trim(); ctx.sim[k] = n; out += n.textContent; return; } // símbolo: ·  ✦  |
      if (dentro || !INLINE.test(n.tagName)) { meio = true; return; }
      var d = lerNos(n, ctx, true);
      if (!d) { meio = true; return; }
      if (n.tagName === 'A') { out += '\u0001' + ctx.links.length + '\u0002' + d.texto + '\u0003'; ctx.links.push({ el: n, d: d }); return; }
      var a = assinatura(n), i = ctx.sig.indexOf(a);
      if (i < 0) { i = ctx.sig.length; ctx.sig.push(a); ctx.mol.push({ el: n, d: d }); }
      out += '\u0004' + i + '\u0002' + d.texto + '\u0005' + i + '\u0002';
    });
    if (meio) return null;
    r.antes = /^\s/.test(out); r.fim = /\s$/.test(out);
    r.texto = out;
    return r;
  }
  function arruma(s) { return s.replace(/[ \t]+/g, ' ').replace(/ *\n */g, '\n').trim(); }
  function modelo(el) {
    var ctx = { sim: {}, sig: [], mol: [], links: [] };
    var r = lerNos(el, ctx, false);
    if (!r) return null;
    var limpo = r.texto.replace(/[\u0001-\u0005]\d*/g, '');
    if (/[[\]]/.test(limpo)) return null;
    var marcas = ['*', '_', '~', '^'].filter(function (m) { return limpo.indexOf(m) < 0; });
    if (ctx.sig.length > marcas.length) return null;
    var m = r.texto
      .replace(/\u0001\d+\u0002/g, '[').replace(/\u0003/g, ']')
      .replace(/[\u0004\u0005](\d+)\u0002/g, function (_, i) { return marcas[i]; });
    return { ctx: ctx, r: r, marcas: marcas.slice(0, ctx.sig.length), m: arruma(m) };
  }
  function porTexto(pai, s, sim) {
    var ks = Object.keys(sim);
    s.split('\n').forEach(function (linha, i) {
      if (i) pai.appendChild(document.createElement('br'));
      if (!linha) return;
      if (!ks.length) { pai.appendChild(document.createTextNode(linha)); return; }
      linha.split(new RegExp('(' + ks.map(function (k) { return k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }).join('|') + ')')).forEach(function (p) {
        if (!p) return;
        pai.appendChild(sim[p] ? sim[p].cloneNode(true) : document.createTextNode(p));
      });
    });
  }
  function casca(mol, s, sim) { // refaz o destaque (ou o link) com outro texto dentro
    var e = mol.el.cloneNode(false);
    mol.d.pre.forEach(function (n) { e.appendChild(n.cloneNode(true)); });
    if (mol.d.pre.length && mol.d.antes) e.appendChild(document.createTextNode(' '));
    porTexto(e, s, sim);
    if (mol.d.pos.length && mol.d.fim) e.appendChild(document.createTextNode(' '));
    mol.d.pos.forEach(function (n) { e.appendChild(n.cloneNode(true)); });
    return e;
  }
  function montar(mod, texto) {
    var f = document.createDocumentFragment(), ctx = mod.ctx;
    mod.r.pre.forEach(function (n) { f.appendChild(n.cloneNode(true)); });
    if (mod.r.pre.length && mod.r.antes) f.appendChild(document.createTextNode(' '));
    var buf = '', i = 0, nl = 0;
    function solta() { if (buf) porTexto(f, buf, ctx.sim); buf = ''; }
    while (i < texto.length) {
      var c = texto[i], k = mod.marcas.indexOf(c), fim;
      if (k >= 0 && (fim = texto.indexOf(c, i + 1)) > i + 1) {
        solta(); f.appendChild(casca(ctx.mol[k], texto.slice(i + 1, fim), ctx.sim)); i = fim + 1; continue;
      }
      if (c === '[' && ctx.links.length && (fim = texto.indexOf(']', i)) > i + 1) {
        solta(); f.appendChild(casca(ctx.links[Math.min(nl++, ctx.links.length - 1)], texto.slice(i + 1, fim), ctx.sim)); i = fim + 1; continue;
      }
      if (k < 0) buf += c; // um * sozinho (sem par) some
      i++;
    }
    solta();
    if (mod.r.pos.length && mod.r.fim) f.appendChild(document.createTextNode(' '));
    mod.r.pos.forEach(function (n) { f.appendChild(n.cloneNode(true)); });
    return f;
  }
  // textos soltos, um a um (quando o miolo não cabe numa caixa só)
  function pedacos(el) {
    var w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), l = [], n;
    while ((n = w.nextNode())) if (letras(n.textContent) && !(n.parentElement && n.parentElement.closest('svg'))) l.push(n);
    return l;
  }
  function limpaPedaco(s) { return s.replace(/\s+/g, ' ').trim(); }

  /* ---------- palavra grande animada (HOMENS, CIRCUITO VIDA...): letra por letra ---------- */
  function ehLetreiro(el) {
    var f = el.children;
    return f.length > 1 && Array.prototype.every.call(f, function (s) { return s.tagName === 'SPAN' && (s.style.getPropertyValue('--i') || s.classList.contains('mc__sp')); });
  }
  function largura(el, s) {
    var cs = getComputedStyle(el), x = document.createElement('canvas').getContext('2d');
    x.font = cs.fontWeight + ' 100px ' + cs.fontFamily;
    return x.measureText(cs.textTransform === 'uppercase' ? s.toUpperCase() : s).width || 1;
  }
  function porLetreiro(u, s) {
    var el = u.el, alvo = el, prop = 1;
    s = s.replace(/\s+/g, ' ').trim();
    el.textContent = '';
    if (s !== u.orig && !el.closest('[data-mc-fit]')) { // palavra maior que a original: a letra diminui para caber
      prop = Math.min(1, largura(el, u.orig) / largura(el, s));
      if (prop < 1) { alvo = document.createElement('span'); alvo.style.cssText = 'display:inline-block;animation:none;opacity:1;transform:none;filter:none;font-size:' + prop.toFixed(3) + 'em'; el.appendChild(alvo); }
    }
    s.split('').forEach(function (c, i) {
      var sp = document.createElement('span');
      if (c === ' ') sp.className = 'mc__sp'; else sp.style.setProperty('--i', i);
      sp.textContent = c; alvo.appendChild(sp);
    });
  }

  /* ---------- acha tudo o que dá para mudar ---------- */
  var SITE = window.SITE = {
    dados: {}, textos: [], fotos: {}, links: [], contatos: [], galeria: null, blocos: null,
    porEl: new WeakMap(), linkDe: new WeakMap(), fotoDe: new WeakMap(), contatoDe: new WeakMap(), blocoDe: new WeakMap(),
    editando: false, codigo: codigo, linkBom: linkBom, midiaBoa: midiaBoa
  };
  try { SITE.editando = sessionStorage.getItem('painel-editar') === '1' && !!localStorage.getItem('painel-sessao'); } catch (e) {}

  function paginaDe(el) { var v = el.closest('[data-view]'); return v ? v.getAttribute('data-view') : 'geral'; }
  var vezes = {};
  function vez(k) { var n = vezes[k] = (vezes[k] === undefined ? 0 : vezes[k] + 1); return k + '|' + n; }

  function guardaFoto(el, attr, ns) {
    var src = el.getAttribute(attr);
    if (!src || !/^(img|video)\//.test(src) || el.hasAttribute('data-letra')) return; // letra em imagem não é foto
    var k = 'f' + ns + '|' + src;
    var u = SITE.fotos[k] = SITE.fotos[k] || { tipo: 'f', chave: k, orig: src, video: /\.mp4$/.test(src), usos: [], pag: paginaDe(el) };
    u.usos.push({ el: el, attr: attr, pos: el.style.objectPosition, alt: el.getAttribute('alt') });
    var l = SITE.fotoDe.get(el) || []; l.push(u); SITE.fotoDe.set(el, l);
  }
  function colherTextos(raiz, ns) {
    (function anda(el) {
      if (el.matches(PULAR)) return;
      if (ehLetreiro(el)) {
        var s = el.textContent.replace(/\s+/g, ' ').trim(), pg = paginaDe(el);
        novoTexto({ tipo: 't', letreiro: true, el: el, pag: pg, orig: s, chave: vez('t' + ns + '|' + pg + '|' + codigo('L' + s)) });
        return;
      }
      var direto = Array.prototype.some.call(el.childNodes, function (n) { return n.nodeType === 3 && letras(n.textContent); });
      if (!direto) { Array.prototype.forEach.call(el.children, anda); return; }
      if (el.querySelector('[data-ano], [data-wa-tel], input, textarea, select, button, [data-biz-q]')) { Array.prototype.forEach.call(el.children, anda); return; }
      var p = paginaDe(el), mod = modelo(el);
      if (mod) novoTexto({ tipo: 't', el: el, pag: p, mod: mod, orig: mod.m, chave: vez('t' + ns + '|' + p + '|' + codigo(mod.m)) });
      else {
        var o = pedacos(el).map(function (n) { return limpaPedaco(n.textContent); });
        novoTexto({ tipo: 't', el: el, pag: p, molde: el.cloneNode(true), origP: o, orig: o.join(' / '), chave: vez('t' + ns + '|' + p + '|' + codigo('P' + o.join('\n'))) });
      }
    })(raiz);
  }
  function novoTexto(u) { SITE.textos.push(u); SITE.porEl.set(u.el, u); }

  function colher(raiz, ns) {
    colherTextos(raiz, ns);
    var dentro = function (s) { return (raiz.matches(s) ? [raiz] : []).concat($$(s, raiz)).filter(function (e) { return !e.closest('[data-loader], #painel, .cinema'); }); };
    dentro('img').forEach(function (e) { if (!e.closest('.photo-marquee, .pc-thumbs')) guardaFoto(e, 'src', ns); });
    dentro('picture source').forEach(function (e) { guardaFoto(e, 'srcset', ns); });
    dentro('video').forEach(function (e) { guardaFoto(e, 'src', ns); guardaFoto(e, 'poster', ns); });
    dentro('[data-src], [data-poster]').forEach(function (e) { guardaFoto(e, 'data-src', ns); guardaFoto(e, 'data-poster', ns); });
    dentro('[data-whatsapp], [data-instagram]').forEach(function (e) {
      var p = paginaDe(e), nome = e.id || e.classList[0] || e.tagName.toLowerCase();
      var u = { tipo: 'c', el: e, pag: p, chave: vez('c' + ns + '|' + p + '|' + nome),
        orig: { w: e.getAttribute('data-whatsapp'), i: e.getAttribute('data-instagram'), m: e.getAttribute('data-wa-msg') } };
      SITE.contatos.push(u); SITE.contatoDe.set(e, u);
    });
    dentro('a').forEach(function (e) {
      var h = e.getAttribute('href'), x = e.getAttribute('data-wa-texto');
      if (x === null && (!h || e.matches('[data-wa], [data-ig], [data-wa-tel], .mc__link, .skip, .page__back'))) return;
      var p = paginaDe(e);
      var u = { tipo: 'l', el: e, pag: p, orig: x === null ? { h: h } : { x: x }, chave: vez('l' + ns + '|' + p + '|' + codigo(x === null ? h : x)) };
      SITE.links.push(u); SITE.linkDe.set(e, u);
    });
  }
  // todo elemento com nome (id, classe ou etiqueta) ganha uma chave, para esconder ou repetir
  function nomearBlocos() {
    SITE.blocos = {};
    $$('.topbar, .header, main, .footer').forEach(function (r) {
      (function anda(e) {
        if (e.matches('svg, script, style, [data-loader], #painel, [data-biz-grid], [data-mural-grid], [data-guia-body], .cinema')) return;
        var k = vez('b|' + paginaDe(e) + '|' + (e.id || e.classList[0] || e.tagName.toLowerCase()));
        SITE.blocos[k] = e; SITE.blocoDe.set(e, k);
        Array.prototype.forEach.call(e.children, anda);
      })(r);
    });
  }

  /* ---------- coloca as mudanças ---------- */
  function porValorTexto(u, v) {
    var el = u.el;
    if (u.letreiro) { porLetreiro(u, v && typeof v.m === 'string' ? v.m : u.orig); return; }
    if (u.mod) {
      var f = montar(u.mod, v && typeof v.m === 'string' ? v.m : u.orig);
      el.textContent = ''; el.appendChild(f);
    } else {
      var c = u.molde.cloneNode(true), ps = pedacos(c), p = (v && v.p) || u.origP;
      ps.forEach(function (n, i) {
        if (typeof p[i] !== 'string') return;
        var s = n.textContent;
        n.textContent = (/^\s/.test(s) ? ' ' : '') + p[i] + (/\s$/.test(s) ? ' ' : '');
      });
      el.textContent = ''; while (c.firstChild) el.appendChild(c.firstChild);
    }
    // o nome lido em voz alta (aria-label) acompanha o texto novo
    var a = el.closest('a[aria-label], button[aria-label]');
    if (a) {
      if (a._rotulo === undefined) a._rotulo = a.getAttribute('aria-label');
      if (v && letras(a.textContent)) a.removeAttribute('aria-label'); else if (a._rotulo) a.setAttribute('aria-label', a._rotulo);
    }
  }
  function porValorFoto(u, v) {
    v = v || {};
    u.usos.forEach(function (x) {
      var url = midiaBoa(v.u) ? v.u : u.orig;
      if (x.el.getAttribute(x.attr) !== url) {
        x.el.setAttribute(x.attr, url);
        if (x.el.tagName === 'VIDEO' && x.attr === 'src') try { x.el.load(); } catch (e) {}
      }
      if (x.el.tagName === 'IMG') x.el.style.objectPosition = /^\d{1,3}% \d{1,3}%$/.test(v.p || '') ? v.p : x.pos;
      if (x.alt && x.attr === 'src') x.el.setAttribute('alt', typeof v.a === 'string' && v.a.trim() ? v.a : x.alt);
    });
  }
  function porValorLink(u, v) {
    if (u.orig.x !== undefined) { u.el.setAttribute('data-wa-texto', v && typeof v.x === 'string' ? v.x : u.orig.x); return; }
    var h = v && linkBom(v.h) ? v.h : u.orig.h;
    u.el.setAttribute('href', h);
    if (v) { if (/^http/.test(h)) { u.el.target = '_blank'; u.el.rel = 'noopener'; } else u.el.removeAttribute('target'); }
  }
  function porValorContato(u, v) {
    v = v || {};
    [['w', 'data-whatsapp'], ['i', 'data-instagram'], ['m', 'data-wa-msg']].forEach(function (p) {
      var n = typeof v[p[0]] === 'string' ? v[p[0]] : u.orig[p[0]];
      if (n === null || n === undefined) u.el.removeAttribute(p[1]); else u.el.setAttribute(p[1], n);
    });
  }
  // a foto do fundo mudou mas o recorte da pessoa (que fica na frente das letras) é da foto antiga: some
  function recortes() {
    $$('.mc__fg, .aposter__fg').forEach(function (fg) {
      var bg = $('.mc__bg, .aposter__bg', (fg.closest('picture') || fg).parentNode); if (!bg) return;
      // foto com versão de celular (<picture>): vale a que está aparecendo nesta tela
      var vale = function (e) { var s = e.parentNode.tagName === 'PICTURE' && $('source[media]', e.parentNode); return s && window.matchMedia(s.media).matches ? s : e; };
      var trocou = function (e) { return (SITE.fotoDe.get(vale(e)) || []).some(function (u) { return (SITE.dados[u.chave] || {}).u || u.previa; }); };
      fg.style.display = trocou(bg) && !trocou(fg) ? 'none' : '';
    });
  }
  var telaMq = window.matchMedia('(max-width: 760px)');
  if (telaMq.addEventListener) telaMq.addEventListener('change', recortes);
  function galeria() {
    var t = $('.photo-marquee__track'); if (!t) return;
    if (!SITE.galeria) SITE.galeria = { orig: $$('img:not([aria-hidden])', t).map(function (i) { return { u: i.getAttribute('src'), a: i.getAttribute('alt') }; }), atual: null };
    var v = SITE.dados['galeria|insta'], l = v && Array.isArray(v.l) ? v.l.filter(function (x) { return x && midiaBoa(x.u); }) : null;
    if (!l && !SITE.galeria.atual) return;
    l = l || SITE.galeria.orig; SITE.galeria.atual = l;
    t.textContent = '';
    var vezesL = Math.max(1, Math.ceil(8 / Math.max(1, l.length))), linha = [];
    for (var i = 0; i < vezesL; i++) linha = linha.concat(l);
    [0, 1].forEach(function (copia) {
      linha.forEach(function (x, n) {
        var im = document.createElement('img');
        im.src = x.u; im.loading = 'lazy';
        if (copia || n >= l.length) { im.alt = ''; im.setAttribute('aria-hidden', 'true'); } else im.alt = x.a || 'Foto da igreja';
        t.appendChild(im);
      });
    });
    t.style.animationDuration = Math.round(linha.length * 9) + 's';
    var sec = t.closest('.photo-marquee'); if (sec) sec.hidden = !l.length;
  }
  // as miniaturas dos pastores acompanham os cartões grandes
  function miniaturas() {
    var pc = $('[data-pc]'), box = pc && $('.pc-thumbs', pc), base = box && box.firstElementChild;
    if (!base) return;
    var sl = $$('.pc-slide', pc), th = $$('.pc-thumb', box);
    sl.forEach(function (s, i) {
      var b = th[i];
      if (!b) { b = base.cloneNode(true); b.classList.remove('is-active'); b.setAttribute('aria-selected', 'false'); box.appendChild(b); }
      b.setAttribute('data-pc-go', i);
      var im = $('.pc-photo img', s), t = $('img', b);
      if (im && t) { t.setAttribute('src', im.getAttribute('src')); t.style.objectPosition = im.style.objectPosition; }
      $('b', b).textContent = ($('h3', s) || {}).textContent || '';
      $('small', b).textContent = ($('.pc-role', s) || {}).textContent || '';
      s.setAttribute('aria-label', (i + 1) + ' de ' + sl.length);
    });
    th.slice(sl.length).forEach(function (b) { b.remove(); });
    var c = $('.pc-count'); if (c && c.lastChild && c.lastChild.nodeType === 3) c.lastChild.textContent = ' / ' + ('0' + sl.length).slice(-2);
  }
  var CARROSSEIS = [['.mc__slide', '[data-mc-go]', 'data-mc-go'], ['.ehc__slide', '[data-ehc-go]', 'data-ehc-go'], ['.pc-slide', null], ['.ccard', null]];
  function esconder(el) {
    for (var i = 0; i < CARROSSEIS.length; i++) {
      var c = CARROSSEIS[i];
      if (!el.matches(c[0])) continue;
      var irmaos = $$(c[0], el.parentNode), n = irmaos.indexOf(el);
      if (irmaos.length < 2) break;
      if (c[1]) { var bs = $$(c[1]); if (bs[n]) bs[n].remove(); $$(c[1]).forEach(function (b, k) { b.setAttribute(c[2], k); }); }
      el.remove();
      return;
    }
    el.hidden = true;
  }
  function contarDiscipuladores() {
    var c = $('[data-cover]'), n = c ? $$('[data-cover-card]', c).length : 0, b = c && $('[data-cover-current]', c);
    if (b && b.nextSibling && b.nextSibling.nodeType === 3) b.nextSibling.textContent = ' / ' + ('0' + n).slice(-2);
  }

  SITE.valor = function (k) { return SITE.dados[k]; };
  // aplica uma chave só (usado na edição ao vivo); v = undefined volta ao original
  SITE.por = function (u, v) {
    if (u.tipo === 't') porValorTexto(u, v);
    else if (u.tipo === 'f') { u.previa = !!(v && v.u && v !== SITE.dados[u.chave]); porValorFoto(u, v); recortes(); }
    else if (u.tipo === 'l') porValorLink(u, v);
    else if (u.tipo === 'c') porValorContato(u, v);
    miniaturas();
    if (SITE.refazerContatos) SITE.refazerContatos();
  };
  SITE.refazerGaleria = galeria;
  SITE.repor = function () { // tudo de novo, com SITE.dados
    var d = SITE.dados;
    SITE.textos.forEach(function (u) { if (d[u.chave] || u.mudou) { u.mudou = !!d[u.chave]; porValorTexto(u, d[u.chave]); } });
    Object.keys(SITE.fotos).forEach(function (k) { var u = SITE.fotos[k]; if (d[k] || u.mudou) { u.mudou = !!d[k]; porValorFoto(u, d[k]); } });
    SITE.links.forEach(function (u) { if (d[u.chave] || u.mudou) { u.mudou = !!d[u.chave]; porValorLink(u, d[u.chave]); } });
    SITE.contatos.forEach(function (u) { if (d[u.chave] || u.mudou) { u.mudou = !!d[u.chave]; porValorContato(u, d[u.chave]); } });
    recortes(); galeria(); miniaturas();
  };

  function aplicar(chegaDepois) {
    var d = SITE.dados, ks = Object.keys(d);
    if (!ks.length && !SITE.editando && !SITE.painel && !chegaDepois) return; // nada mudou: o original já está certo
    if (SITE.editando || SITE.painel || ks.some(function (k) { return /^[bd]\|/.test(k); })) nomearBlocos();
    $$('.topbar, .header, main, .footer').forEach(function (r) { colher(r, ''); });
    // cópias de cartões: entram logo depois do original, com chaves próprias
    ks.filter(function (k) { return k[0] === 'd'; }).forEach(function (k) {
      var el = SITE.blocos && SITE.blocos['b' + k.slice(1)];
      if (!el || !d[k] || !Array.isArray(d[k].c)) return;
      d[k].c.slice().reverse().forEach(function (id) {
        if (!/^[a-z0-9]{3,12}$/.test(id)) return;
        var c = el.cloneNode(true);
        c.classList.remove('is-active');
        $$('[id]', c).concat(c).forEach(function (x) { x.removeAttribute('id'); });
        el.parentNode.insertBefore(c, el.nextSibling);
        c._copia = { chave: k, id: id };
        colher(c, '~' + id);
      });
    });
    SITE.repor();
    ks.filter(function (k) { return k[0] === 'b'; }).forEach(function (k) {
      var el = SITE.blocos && SITE.blocos[k];
      if (!el || !d[k].x) return;
      if (SITE.editando || SITE.painel) el.classList.add('ed-sumiu'); else esconder(el);
    });
    miniaturas(); contarDiscipuladores();
  }

  /* ---------- lista telefônica: números mudados, tirados e novos (chamado por js/guia.js) ---------- */
  SITE.codigoFone = function (x) { return codigo([x.nome, x.categoria, x.telefone].join('|')); };
  SITE.guia = function (linhas) {
    var d = SITE.dados;
    var l = linhas.map(function (x) {
      var id = SITE.codigoFone(x), v = d['g|' + id];
      if (!v) return Object.assign({ _id: id }, x);
      if (v.x) return Object.assign({ _id: id, _fora: true }, x);
      return Object.assign({ _id: id, _mudou: true }, x, v);
    });
    Object.keys(d).forEach(function (k) {
      if (k.indexOf('g|novo-') === 0 && d[k] && d[k].nome) l.push(Object.assign({ _id: k.slice(2), _novo: true, whatsapp: '', detalhes: '', localidade: '' }, d[k]));
    });
    return l;
  };

  /* ---------- começo ---------- */
  function lerCopia() { try { return JSON.parse(localStorage.getItem(LS)) || null; } catch (e) { return null; } }
  function guardarCopia(d) { try { localStorage.setItem(LS, JSON.stringify(d)); } catch (e) {} }
  SITE.guardarCopia = function () { guardarCopia(SITE.dados); };

  // endereços antigos e o link de "esqueci a senha" do Supabase levam ao painel
  var h = location.hash.slice(1);
  function trocaHash(n) { try { history.replaceState(null, '', location.pathname + location.search + '#' + n); } catch (e) { location.hash = n; } }
  if (/(^|&)access_token=/.test(h) && /(^|&)type=(invite|recovery|signup|magiclink)/.test(h)) {
    SITE.tokenSenha = decodeURIComponent((h.match(/(?:^|&)access_token=([^&]+)/) || [])[1] || '');
    trocaHash('painel/senha');
  } else if (/^(area-mpv|area-ariadna|definir-senha)$/.test(h)) trocaHash('painel');
  SITE.painel = /^#painel(\/|$)/.test(location.hash);
  if (SITE.painel || SITE.editando) root.classList.remove('is-loading'); // sem a tela de abertura

  function carregar(src) { var s = document.createElement('script'); s.src = src; s.async = false; document.body.appendChild(s); return s; }
  var abriu = false;
  SITE.abrirPainel = function () {
    if (abriu) return; abriu = true;
    var c = document.createElement('link'); c.rel = 'stylesheet'; c.href = 'css/painel.css'; document.head.appendChild(c);
    carregar('js/painel.js');
  };
  window.addEventListener('hashchange', function () {
    if (!/^#painel(\/|$)/.test(location.hash)) return;
    // o painel precisa conhecer todos os textos do site antes das animações: recarrega já nele
    if (!abriu) location.reload();
  });

  var comecou = false;
  function comecar(d, chegaDepois) {
    if (comecou) return; comecou = true;
    SITE.dados = d && typeof d === 'object' ? d : {};
    try { aplicar(chegaDepois); } catch (e) { if (window.console) console.error('conteudo.js', e); }
    DEPOIS.forEach(carregar);
    if (SITE.painel || SITE.editando) SITE.abrirPainel();
  }
  var copia = lerCopia();
  var busca = window.SITE_BUSCA || Promise.reject('sem busca');
  busca.then(function (d) {
    d = d && typeof d === 'object' ? d : {};
    guardarCopia(d);
    if (!comecou) { comecar(d); return; }
    // chegou depois do prazo: ajusta o que mudou sem recarregar
    if (JSON.stringify(d) !== JSON.stringify(SITE.dados)) {
      SITE.dados = d;
      try { SITE.repor(); if (SITE.refazerContatos) SITE.refazerContatos(); } catch (e) {}
    }
  }, function () { comecar(copia); });
  if (!SITE.painel && !SITE.editando) setTimeout(function () { comecar(copia, true); }, copia ? 800 : 1500);
  else setTimeout(function () { comecar(copia, true); }, 8000);
})();
