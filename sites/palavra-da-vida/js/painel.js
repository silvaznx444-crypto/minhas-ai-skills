/* =========================================================
   Painel dos pastores (site/#painel)
   ---------------------------------------------------------
   Os pastores entram com e-mail e senha e mexem no site inteiro:
   - Editar o site: abre as páginas do site em "modo edição"; é só tocar num
     texto, foto, botão ou contato para mudar, esconder ou repetir;
   - Negócios: libera ou recusa cadastros e anúncios do MPV Business;
   - Contatos, Fotos do Instagram, Telefones da cidade;
   - Últimas mudanças (com desfazer) e Quem tem acesso (convites).
   Tudo é gravado no banco (supabase/painel.sql) e o site mostra na hora
   (js/conteudo.js). Este arquivo só carrega para quem abre o painel.
   ========================================================= */
(function () {
  'use strict';
  var SITE = window.SITE, CFG = window.SITE_BANCO || {};
  var BASE = String(CFG.url || '').replace(/\/+$/, ''), KEY = CFG.chave || '';
  var LS = 'painel-sessao', DIA = 864e5;
  var raiz = document.querySelector('[data-painel]'), html = document.documentElement;
  var ENDERECO = location.protocol === 'https:' ? location.origin + location.pathname.replace(/index\.html$/, '') : 'https://palavra-da-vida.netlify.app/';

  /* ---------- pecinhas ---------- */
  function h(tag, o, filhos) {
    var e = document.createElement(tag);
    Object.keys(o || {}).forEach(function (k) {
      var v = o[k];
      if (v === undefined || v === null || v === false) return;
      if (k === 'txt') e.textContent = v;
      else if (k === 'cls') e.className = v;
      else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), v);
      else if (k in e && /^(value|checked|disabled|type|multiple|hidden)$/.test(k)) e[k] = v;
      else e.setAttribute(k, v === true ? '' : v);
    });
    [].concat(filhos || []).forEach(function (f) { if (f !== null && f !== undefined && f !== false) e.appendChild(typeof f === 'string' ? document.createTextNode(f) : f); });
    return e;
  }
  var ICO = {
    casa: 'M3.5 11 12 4l8.5 7M6 9.5V20h12V9.5M10 20v-5.5h4V20', lapis: 'M4 20l1-4.5L16.5 4l3.5 3.5L8.5 19zM14 6.5l3.5 3.5', loja: 'M4 9.5 5.5 4h13L20 9.5M4 9.5a2.7 2.7 0 0 0 5.3 0 2.7 2.7 0 0 0 5.4 0 2.7 2.7 0 0 0 5.3 0M5.5 12v8h13v-8M10 20v-4.5h4V20',
    fone: 'M6 3.5h3l1.5 4.5-2 1.5a12 12 0 0 0 6 6l1.5-2 4.5 1.5v3a2 2 0 0 1-2.2 2A16.5 16.5 0 0 1 4 5.7 2 2 0 0 1 6 3.5z', foto: 'M4 6.5h4L9.5 4h5L16 6.5h4V19H4zM12 9a3.6 3.6 0 1 1 0 7.2A3.6 3.6 0 0 1 12 9z',
    lista: 'M8.5 6H20M8.5 12H20M8.5 18H20M4 6h.5M4 12h.5M4 18h.5', relogio: 'M12 4a8 8 0 1 1 0 16 8 8 0 0 1 0-16zM12 8v4.5l3 2', gente: 'M9 11.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM3 20c0-3.5 2.7-5.5 6-5.5s6 2 6 5.5M16 5a3.3 3.3 0 0 1 0 6.3M17.5 14.7c2.2.6 3.5 2.4 3.5 5.3',
    chave: 'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3M12 14.5v2', sair: 'M14 4h5v16h-5M10 8l-4 4 4 4M6 12h9', volta: 'M15 5l-7 7 7 7', x: 'M6 6l12 12M18 6L6 18', mais: 'M12 5v14M5 12h14', olho: 'M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12zM12 9a3 3 0 1 1 0 6 3 3 0 0 1 0-6z'
  };
  function ico(n) {
    var s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); s.setAttribute('class', 'pn-ico');
    p.setAttribute('d', ICO[n]); s.appendChild(p); return s;
  }
  function botao(txt, cls, fn, icone) { return h('button', { type: 'button', cls: 'pn-btn ' + (cls || ''), onclick: fn }, [icone && ico(icone), h('span', { txt: txt })]); }
  function campo(rotulo, entrada, ajuda) { return h('label', { cls: 'pn-campo' }, [h('span', { cls: 'pn-rot', txt: rotulo }), entrada, ajuda && h('small', { txt: ajuda })]); }
  function digitos(v) { return String(v || '').replace(/\D/g, ''); }
  function zap(v) { var n = digitos(v); return n.length === 10 || n.length === 11 ? '55' + n : n; }
  function zapBom(n) { return n === '' || /^55\d{10,11}$/.test(n); }
  function fone(v) {
    var n = digitos(v).replace(/^55(?=\d{10,11}$)/, ''), l = n.slice(2);
    return n.length >= 10 ? '(' + n.slice(0, 2) + ') ' + l.slice(0, l.length - 4) + '-' + l.slice(-4) : n;
  }
  function wa(num, txt) { return 'https://wa.me/' + num + (txt ? '?text=' + encodeURIComponent(txt) : ''); }
  function curto(s, n) { s = String(s || '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1).trim() + '…' : s; }
  function limpo(s) { return String(s || '').replace(/[*_~^[\]]/g, '').replace(/\n/g, ' '); }
  function norm(s) { return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); }
  function quando(iso) {
    var d = new Date(iso), hj = new Date(), ontem = new Date(hj - DIA), hora = d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    if (d.toDateString() === hj.toDateString()) return 'hoje às ' + hora;
    if (d.toDateString() === ontem.toDateString()) return 'ontem às ' + hora;
    return d.toLocaleDateString('pt-BR') + ' às ' + hora;
  }
  var avisoEl, avisoT;
  function aviso(txt, erro) {
    if (!avisoEl) { avisoEl = h('div', { cls: 'pn-aviso', role: 'status', 'aria-live': 'polite' }); document.body.appendChild(avisoEl); }
    avisoEl.textContent = txt; avisoEl.classList.toggle('is-erro', !!erro); avisoEl.classList.add('is-on');
    clearTimeout(avisoT); avisoT = setTimeout(function () { avisoEl.classList.remove('is-on'); }, erro ? 6000 : 3200);
  }
  // botão que pede dois toques, para não apagar sem querer
  function doisToques(txt, confirma, cls, fn) {
    var t, b = botao(txt, cls || 'is-perigo', function () {
      if (!b.classList.contains('is-armado')) {
        b.classList.add('is-armado'); b.lastChild.textContent = confirma;
        t = setTimeout(function () { b.classList.remove('is-armado'); b.lastChild.textContent = txt; }, 4500); return;
      }
      clearTimeout(t); b.classList.remove('is-armado'); b.lastChild.textContent = txt; fn(b);
    });
    return b;
  }

  var PAGINAS = [
    ['home', 'inicio', 'Página inicial', 'img/fachada.jpg'], ['elas', 'elas', 'Ministério Elas', 'img/hero-elas.jpg'], ['h3', 'h3', 'Ministério H3', 'img/logo-h3-grande.jpg'],
    ['discipulado', 'discipulado', 'Circuito Vida', 'img/disc-hero.jpg'], ['intercessao', 'intercessao', 'Intercessão', 'img/int-hero.jpg'], ['agape', 'agape', 'Ágape', 'img/agape-hero.jpg'],
    ['intense', 'intense', 'Intense', 'img/car-topo-intense.jpg'], ['kids', 'kids', 'MPV Kids', 'img/kids-hero.jpg'], ['business', 'business', 'MPV Business', 'img/logo-cor.webp'], ['telefones', 'telefones', 'Telefones da cidade', 'img/logo-cor.webp']
  ];
  function nomePagina(p) { if (p === 'geral') return 'Menu e rodapé'; var x = PAGINAS.filter(function (q) { return q[0] === p; })[0]; return x ? x[2] : p || ''; }

  /* ---------- banco ---------- */
  function req(path, o) {
    o = o || {};
    var H = Object.assign({ apikey: KEY }, o.headers || {});
    if (o.token) H.Authorization = 'Bearer ' + o.token;
    if (o.body !== undefined) H['Content-Type'] = 'application/json';
    if (o.prefer) H.Prefer = o.prefer;
    return fetch(BASE + path, { method: o.method || 'GET', headers: H, body: o.raw || (o.body !== undefined ? JSON.stringify(o.body) : undefined) })
      .catch(function () { throw 'rede'; });
  }
  function lerSessao() { try { return JSON.parse(localStorage.getItem(LS)) || null; } catch (e) { return null; } }
  function guardarSessao(s) { try { if (s) localStorage.setItem(LS, JSON.stringify(s)); else localStorage.removeItem(LS); } catch (e) {} }
  function nova(d, nome) {
    var s = { token: d.access_token, refresh: d.refresh_token, ate: Date.now() + ((d.expires_in || 3600) - 60) * 1000, nome: nome || '' };
    guardarSessao(s); return s;
  }
  var renovando = null; // duas telas pedindo ao mesmo tempo usam a mesma renovação
  function renovar(s) {
    if (renovando) return renovando;
    renovando = req('/auth/v1/token?grant_type=refresh_token', { method: 'POST', body: { refresh_token: s.refresh } })
      .then(function (r) { if (r.status >= 400 && r.status < 500 && r.status !== 429) throw 'sem'; if (!r.ok) throw 'rede'; return r.json(); })
      .then(function (d) { return nova(d, s.nome); });
    renovando.catch(function (e) { if (e === 'sem') guardarSessao(null); }).then(function () { renovando = null; });
    return renovando;
  }
  function sessao() {
    var s = lerSessao();
    if (!s || !s.token) return Promise.reject('sem');
    return Date.now() < s.ate ? Promise.resolve(s) : renovar(s);
  }
  // pedido com a conta do pastor; devolve o JSON
  function pede(path, o) {
    o = o || {};
    return sessao().then(function (s) {
      o.token = s.token;
      return req(path, o).then(function (r) { return r.status !== 401 ? r : renovar(s).then(function (s2) { o.token = s2.token; return req(path, o); }); });
    }).then(function (r) {
      return r.text().then(function (t) {
        var j = null; try { j = t ? JSON.parse(t) : null; } catch (e) {}
        if (r.ok) return j;
        if (r.status === 401) { guardarSessao(null); throw 'sem'; }
        throw (j && (j.message || j.error || j.msg)) || 'banco';
      });
    });
  }
  function rpc(fn, b) { return pede('/rest/v1/rpc/' + fn, { method: 'POST', body: b || {} }); }
  function falhou(e) {
    if (e === 'sem') { sairDaEdicao(true); telaLogin('Sua sessão terminou. Entre de novo.'); return; }
    aviso(e === 'rede' ? 'Sem internet agora. Confira e tente de novo.' : 'Não deu para salvar. Tente de novo.', true);
    if (window.console) console.error('painel', e);
  }

  // grava (ou apaga, com null) uma ou mais mudanças: [{chave, valor, pagina, rotulo}]
  function salvar(lista) {
    var poe = lista.filter(function (x) { return x.valor !== null; }), tira = lista.filter(function (x) { return x.valor === null && SITE.dados[x.chave] !== undefined; });
    var p = Promise.resolve();
    if (poe.length) p = pede('/rest/v1/site_conteudo?on_conflict=chave', {
      method: 'POST', prefer: 'resolution=merge-duplicates,return=minimal',
      body: poe.map(function (x) { return { chave: x.chave, valor: x.valor, pagina: x.pagina || null, rotulo: curto(x.rotulo, 190) || null }; })
    });
    tira.forEach(function (x) { p = p.then(function () { return pede('/rest/v1/site_conteudo?chave=eq.' + encodeURIComponent(x.chave), { method: 'DELETE', prefer: 'return=minimal' }); }); });
    return p.then(function () {
      poe.forEach(function (x) { SITE.dados[x.chave] = x.valor; });
      tira.forEach(function (x) { delete SITE.dados[x.chave]; });
      SITE.guardarCopia();
    });
  }

  /* ---------- fotos: diminui no aparelho e envia ---------- */
  function abrirImagem(arq) {
    return new Promise(function (ok, ruim) {
      var u = URL.createObjectURL(arq), i = new Image();
      i.onload = function () { ok({ img: i, url: u }); }; i.onerror = function () { ruim('foto'); }; i.src = u;
    });
  }
  function prepararFoto(arq) {
    return abrirImagem(arq).then(function (x) {
      var i = x.img, max = 2000, e = Math.min(1, max / Math.max(i.naturalWidth, i.naturalHeight));
      var c = document.createElement('canvas'); c.width = Math.round(i.naturalWidth * e); c.height = Math.round(i.naturalHeight * e);
      var g = c.getContext('2d', { willReadFrequently: true }), transp = false;
      g.drawImage(i, 0, 0, c.width, c.height);
      if (/png|webp/.test(arq.type)) { // logo com fundo transparente continua transparente
        var m = document.createElement('canvas'); m.width = m.height = 48; var mg = m.getContext('2d'); mg.drawImage(c, 0, 0, 48, 48);
        var px = mg.getImageData(0, 0, 48, 48).data; for (var k = 3; k < px.length; k += 4) if (px[k] < 250) { transp = true; break; }
      }
      URL.revokeObjectURL(x.url);
      return new Promise(function (ok, ruim) { c.toBlob(function (b) { b ? ok(b) : ruim('foto'); }, transp ? 'image/webp' : 'image/jpeg', transp ? 0.9 : 0.86); });
    });
  }
  function enviar(blob) {
    var ext = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'video/mp4': 'mp4' }[blob.type];
    if (!ext) return Promise.reject('tipo');
    var nome = (ext === 'mp4' ? 'videos/' : 'fotos/') + new Date().getFullYear() + '/' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8) + '.' + ext;
    return pede('/storage/v1/object/site/' + nome, { method: 'POST', raw: blob, headers: { 'Content-Type': blob.type, 'cache-control': 'max-age=31536000' } })
      .then(function () { return BASE + '/storage/v1/object/public/site/' + nome; });
  }
  var ACEITA = 'image/jpeg,image/png,image/webp';
  function escolher(aceita, varios) {
    return new Promise(function (ok) {
      var i = h('input', { type: 'file', accept: aceita, multiple: !!varios, cls: 'pn-arquivo' });
      i.addEventListener('change', function () { ok(Array.prototype.slice.call(i.files || [])); i.remove(); });
      document.body.appendChild(i); i.click();
    });
  }

  /* =========================================================
     Entrada: login, convite e senha nova
     ========================================================= */
  function cartaoEntrada(titulo, sub, conteudo) {
    html.classList.remove('pn-dentro');
    raiz.replaceChildren(h('div', { cls: 'pn-entrada' }, [
      h('div', { cls: 'pn-entrada__card' }, [
        h('img', { src: 'img/logo-cor.webp', alt: '', width: 84, height: 77 }),
        h('h1', { txt: titulo }), sub && h('p', { cls: 'pn-entrada__sub', txt: sub })
      ].concat(conteudo)),
      h('a', { cls: 'pn-entrada__site', href: '#inicio', txt: 'Voltar para o site' })
    ]));
  }
  function formEntrada(campos, texto, fn) {
    var msg = h('p', { cls: 'pn-msg', role: 'alert' }), b = h('button', { type: 'submit', cls: 'pn-btn is-forte is-larga' }, [h('span', { txt: texto })]);
    return h('form', { cls: 'pn-form', novalidate: true, onsubmit: function (e) {
      e.preventDefault(); msg.textContent = '';
      var p = fn(); if (typeof p === 'string') { msg.textContent = p; return; }
      b.disabled = true; b.lastChild.textContent = 'Aguarde…';
      p.catch(function (er) { msg.textContent = typeof er === 'object' && er.txt ? er.txt : 'Não deu agora. Confira a internet e tente de novo.'; })
        .then(function () { b.disabled = false; b.lastChild.textContent = texto; });
    } }, campos.concat([msg, b]));
  }
  function entrar(email, senha) {
    return req('/auth/v1/token?grant_type=password', { method: 'POST', body: { email: email, password: senha } })
      .then(function (r) {
        if (r.status === 400 || r.status === 401) throw { txt: 'E-mail ou senha incorretos.' };
        if (r.status === 429) throw { txt: 'Muitas tentativas seguidas. Espere um minuto e tente de novo.' };
        if (!r.ok) throw 'rede'; return r.json();
      })
      .then(function (d) { nova(d); return rpc('painel_eu'); })
      .then(function (e) {
        if (!e) { guardarSessao(null); throw { txt: 'Este e-mail não tem acesso ao painel.' }; }
        eu = e; var s = lerSessao(); s.nome = e.nome; guardarSessao(s);
      });
  }
  function olhoSenha(i) {
    return h('span', { cls: 'pn-senha' }, [i, h('button', { type: 'button', 'aria-label': 'Mostrar a senha', onclick: function () { i.type = i.type === 'password' ? 'text' : 'password'; } }, [ico('olho')])]);
  }
  function telaLogin(avisoTxt) {
    var e = h('input', { type: 'email', autocomplete: 'username', inputmode: 'email', name: 'email' }), s = h('input', { type: 'password', autocomplete: 'current-password', name: 'senha' });
    cartaoEntrada('Painel dos pastores', avisoTxt || 'Entre com o seu e-mail e a sua senha.', [
      formEntrada([campo('E-mail', e), campo('Senha', olhoSenha(s))], 'Entrar', function () {
        if (!e.value.trim() || !s.value) return 'Preencha o e-mail e a senha.';
        return entrar(e.value.trim(), s.value).then(function () { ir(''); });
      }),
      h('p', { cls: 'pn-entrada__nota', txt: 'Esqueceu a senha? Peça a outro pastor para abrir "Quem tem acesso" no painel e mandar um link novo para você.' })
    ]);
  }
  function camposSenha() {
    var a = h('input', { type: 'password', autocomplete: 'new-password' }), b = h('input', { type: 'password', autocomplete: 'new-password' });
    return { a: a, b: b, nos: [campo('Crie uma senha', olhoSenha(a), 'Pelo menos 8 letras ou números.'), campo('Repita a senha', olhoSenha(b))],
      erro: function () { return a.value.length < 8 ? 'A senha precisa ter pelo menos 8 letras ou números.' : a.value !== b.value ? 'As duas senhas não estão iguais.' : ''; } };
  }
  function telaConvite(cod) {
    cartaoEntrada('Só um instante…', '', []);
    req('/rest/v1/rpc/painel_convite', { method: 'POST', body: { p_codigo: cod } }).then(function (r) { if (!r.ok) throw 'rede'; return r.json(); }).then(function (c) {
      if (!c) { cartaoEntrada('Este link não vale mais', 'Ele já foi usado ou passou de 7 dias. Peça um link novo a um pastor que já entra no painel.', [h('a', { cls: 'pn-btn is-forte is-larga', href: '#painel' }, [h('span', { txt: 'Já tenho senha: entrar' })])]); return; }
      var e = h('input', { type: 'email', autocomplete: 'username', inputmode: 'email', value: c.email || '' }), s = camposSenha();
      if (c.email) e.disabled = true;
      cartaoEntrada('Olá, ' + c.nome + '!', c.novo ? 'Crie o seu acesso ao painel do site da Palavra da Vida.' : 'Crie uma senha nova para entrar no painel.', [
        formEntrada([campo('Seu e-mail', e)].concat(s.nos), c.novo ? 'Criar meu acesso' : 'Salvar a senha', function () {
          if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e.value.trim())) return 'Confira o e-mail.';
          if (s.erro()) return s.erro();
          return req('/rest/v1/rpc/painel_aceitar', { method: 'POST', body: { p_codigo: cod, p_email: e.value.trim(), p_senha: s.a.value } }).then(function (r) {
            return r.json().then(function (j) {
              if (r.ok) return j;
              throw { txt: /email_em_uso/.test(j.message) ? 'Este e-mail já é de outra conta. Use outro e-mail.' : /convite/.test(j.message) ? 'Este link não vale mais. Peça um novo.' : /email_invalido/.test(j.message) ? 'Confira o e-mail.' : 'Não deu para criar agora. Tente de novo.' };
            });
          }).then(function (j) { return entrar(j.email, s.a.value); }).then(function () { ir(''); });
        })
      ]);
    }).catch(function () { cartaoEntrada('Sem conexão', 'Não deu para abrir o convite. Confira a internet.', [botao('Tentar de novo', 'is-forte is-larga', function () { telaConvite(cod); })]); });
  }
  function telaSenhaEmail() { // veio do link de "esqueci a senha" mandado pelo Supabase
    var tk = SITE.tokenSenha, s = camposSenha();
    if (!tk) { ir(''); return; }
    cartaoEntrada('Crie uma senha nova', 'É com ela que você entra no painel.', [formEntrada(s.nos, 'Salvar a senha', function () {
      if (s.erro()) return s.erro();
      return req('/auth/v1/user', { method: 'PUT', token: tk, body: { password: s.a.value } }).then(function (r) {
        if (r.status === 401 || r.status === 403) throw { txt: 'Este link já venceu. Peça um novo.' };
        if (r.status === 422) throw { txt: 'Essa senha é muito fácil ou igual à antiga. Escolha outra.' };
        if (!r.ok) throw 'rede';
        SITE.tokenSenha = ''; guardarSessao(null); location.hash = 'painel'; telaLogin('Pronto! Entre com a senha nova.');
      });
    })]);
  }

  /* =========================================================
     Painel: menu do lado e telas
     ========================================================= */
  var eu = null, miolo = null, pendentes = 0;
  var MENU = [
    ['', 'Início', 'casa', '', telaInicio],
    ['editar', 'Editar o site', 'lapis', 'Textos, fotos e botões de todas as páginas', telaEditar],
    ['negocios', 'Negócios', 'loja', 'Liberar cadastros e anúncios do MPV Business', telaNegocios],
    ['contatos', 'Contatos', 'fone', 'WhatsApp e Instagram de cada ministério', telaContatos],
    ['fotos', 'Fotos do Instagram', 'foto', 'O carrossel de fotos da página inicial', telaFotos],
    ['telefones', 'Telefones da cidade', 'lista', 'Incluir, corrigir e tirar números', telaTelefones],
    ['mudancas', 'Últimas mudanças', 'relogio', 'Quem mudou o quê, com botão de desfazer', telaMudancas],
    ['acessos', 'Quem tem acesso', 'gente', 'Convidar pastores e mandar senha nova', telaAcessos],
    ['conta', 'Minha senha', 'chave', 'Trocar a senha ou sair', telaConta]
  ];
  function ir(sub) { var n = 'painel' + (sub ? '/' + sub : ''); if (location.hash === '#' + n) abrir(); else location.hash = n; }
  function subAtual() { return location.hash.replace(/^#painel\/?/, ''); }

  function moldura(id) {
    if (!html.classList.contains('pn-dentro') || !raiz.querySelector('.pn')) {
      html.classList.add('pn-dentro');
      miolo = h('main', { cls: 'pn-miolo', tabindex: -1 });
      raiz.replaceChildren(h('div', { cls: 'pn' }, [
        h('aside', { cls: 'pn-lado' }, [
          h('a', { cls: 'pn-marca', href: '#painel' }, [h('img', { src: 'img/logo-cor.webp', alt: '', width: 44, height: 40 }), h('span', {}, [h('b', { txt: 'Painel' }), h('small', { txt: eu.nome })])]),
          h('nav', { 'aria-label': 'Partes do painel' }, MENU.map(function (m) {
            return h('a', { href: '#painel' + (m[0] ? '/' + m[0] : ''), 'data-pn': m[0] }, [ico(m[2]), h('span', { txt: m[1] }), m[0] === 'negocios' && h('i', { cls: 'pn-num', 'data-pend': true, hidden: true })]);
          })),
          h('a', { cls: 'pn-ver', href: ENDERECO, target: '_blank', rel: 'noopener' }, [ico('olho'), h('span', { txt: 'Ver o site' })])
        ]),
        miolo
      ]));
    }
    Array.prototype.forEach.call(raiz.querySelectorAll('[data-pn]'), function (a) { if (a.getAttribute('data-pn') === id) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    pinta();
  }
  function pinta() { Array.prototype.forEach.call(document.querySelectorAll('[data-pend]'), function (i) { i.hidden = !pendentes; i.textContent = pendentes; }); }
  function tela(titulo, sub, nos, id) {
    miolo.replaceChildren.apply(miolo, [
      id !== '' && h('a', { cls: 'pn-voltar', href: '#painel' }, [ico('volta'), h('span', { txt: 'Voltar ao início do painel' })]),
      h('header', { cls: 'pn-topo' }, [h('h1', { txt: titulo }), sub && h('p', { txt: sub })])
    ].filter(Boolean).concat(nos));
    window.scrollTo(0, 0);
  }
  function espera(alvo) { alvo.replaceChildren(h('p', { cls: 'pn-vazio', txt: 'Carregando…' })); }

  function abrir() {
    if (!/^#painel(\/|$)/.test(location.hash)) return;
    fecharFolha(true); modo(false);
    var sub = subAtual(), cv = sub.match(/^convite\/([0-9a-f]{20,80})$/);
    if (cv) { telaConvite(cv[1]); return; }
    if (sub === 'senha') { telaSenhaEmail(); return; }
    if (!lerSessao()) { telaLogin(); return; }
    (eu ? Promise.resolve(eu) : rpc('painel_eu')).then(function (e) {
      if (!e) { guardarSessao(null); telaLogin('Este acesso foi retirado. Fale com outro pastor.'); return; }
      eu = e;
      var m = MENU.filter(function (x) { return x[0] === sub.split('/')[0]; })[0] || MENU[0];
      moldura(m[0]); m[4](m);
      contarPendentes();
    }).catch(function (e) {
      if (e === 'sem') { telaLogin(); return; }
      cartaoEntrada('Sem conexão', 'Não deu para abrir o painel agora. Confira a internet.', [botao('Tentar de novo', 'is-forte is-larga', abrir)]);
    });
  }
  function contarPendentes() {
    Promise.all(['mpv_negocios', 'mpv_anuncios'].map(function (t) { return pede('/rest/v1/' + t + '?select=id&status=eq.pendente'); }))
      .then(function (r) { pendentes = r[0].length + r[1].length; pinta(); }).catch(function () {});
  }

  /* ---------- Início ---------- */
  function achaTexto(sel) { var e = document.querySelector(sel); while (e && !SITE.porEl.get(e)) e = e.parentElement; return e && SITE.porEl.get(e); }
  function telaInicio() {
    var rapido = [
      ['Aviso no alto do site', '.topbar p'], ['Dias dos cultos', '.visite__time b'], ['Horário dos cultos', '.visite__time span'],
      ['Endereço da igreja', '.visite__info'], ['Dias e horários no rodapé', '#contato .footer__col p'], ['Frase de quem somos', '.cremos .manifesto']
    ].map(function (r) { return [r[0], achaTexto(r[1])]; }).filter(function (r) { return r[1]; });
    var ult = h('div', { cls: 'pn-lista' });
    tela('Olá, ' + eu.nome + '!', 'O que você quer fazer hoje?', [
      h('div', { cls: 'pn-grade' }, MENU.slice(1).map(function (m) {
        return h('a', { cls: 'pn-cartao' + (m[0] === 'editar' ? ' is-forte' : ''), href: '#painel/' + m[0] }, [ico(m[2]), h('b', { txt: m[1] }), h('small', { txt: m[3] }), m[0] === 'negocios' && h('i', { cls: 'pn-num', 'data-pend': true, hidden: true })]);
      })),
      h('h2', { txt: 'Mudar rápido' }),
      h('div', { cls: 'pn-lista' }, rapido.map(function (r) { return linhaTexto(r[1], r[0]); })),
      h('h2', { txt: 'Últimas mudanças' }), ult
    ], '');
    pinta(); espera(ult);
    pede('/rest/v1/site_historico?select=*&order=id.desc&limit=4').then(function (l) {
      if (!l.length) { ult.replaceChildren(h('p', { cls: 'pn-vazio', txt: 'Nada foi mudado ainda.' })); return; }
      ult.replaceChildren.apply(ult, l.map(function (x) { return linhaMudanca(x, false); }));
    }).catch(function () { ult.replaceChildren(); });
  }
  function valorTexto(u) { var v = SITE.dados[u.chave]; return v ? (typeof v.m === 'string' ? v.m : (v.p || []).join(' ')) : u.orig; }
  function linhaTexto(u, nome) {
    var p = h('span', { txt: curto(limpo(valorTexto(u)), 110) || '(vazio)' });
    return h('button', { type: 'button', cls: 'pn-linha', onclick: function () { abrirFolha({ texto: u }, function () { p.textContent = curto(limpo(valorTexto(u)), 110) || '(vazio)'; }); } },
      [h('b', { txt: nome }), p, ico('lapis')]);
  }

  /* ---------- Editar o site: escolher a página ou procurar um texto ---------- */
  function telaEditar() {
    var busca = h('input', { type: 'search', placeholder: 'Ex.: Cida, 19h30, discipulado', autocomplete: 'off' }), achados = h('div', { cls: 'pn-lista' });
    busca.addEventListener('input', function () {
      var t = norm(busca.value.trim()); achados.replaceChildren();
      if (t.length < 2) return;
      var l = SITE.textos.filter(function (u) { return norm(limpo(valorTexto(u))).indexOf(t) >= 0; });
      if (!l.length) { achados.appendChild(h('p', { cls: 'pn-vazio', txt: 'Não achei esse texto. Tente só uma palavra.' })); return; }
      l.slice(0, 30).forEach(function (u) { achados.appendChild(linhaTexto(u, nomePagina(u.pag))); });
      if (l.length > 30) achados.appendChild(h('p', { cls: 'pn-vazio', txt: 'E mais ' + (l.length - 30) + '. Escreva mais um pedaço do texto.' }));
    });
    tela('Editar o site', 'Escolha a página. Ela abre do jeito que todo mundo vê, e é só tocar no que você quer mudar.', [
      h('div', { cls: 'pn-paginas' }, PAGINAS.map(function (p) {
        var f = SITE.fotos['f|' + p[3]], v = f && SITE.dados[f.chave];
        return h('button', { type: 'button', cls: 'pn-pagina', onclick: function () { editarPagina(p[1]); } }, [h('img', { src: (v && v.u) || p[3], alt: '', loading: 'lazy', cls: /logo/.test(p[3]) ? 'is-logo' : '' }), h('b', { txt: p[2] })]);
      })),
      h('h2', { txt: 'Ou procure um texto' }), campo('Escreva uma palavra que aparece no site', busca), achados
    ]);
  }

  /* ---------- Negócios e anúncios ---------- */
  var itens = [], aba = 'pendente';
  function resta(it) { return Math.ceil((new Date(it.renovado_em || it.decidido_em).getTime() + 30 * DIA - Date.now()) / DIA); }
  function grupo(it) { return it.status === 'pendente' ? 'pendente' : it.status === 'liberado' && (it.neg || resta(it) > 0) ? 'site' : 'fora'; }
  function telaNegocios() {
    var abas = h('div', { cls: 'pn-abas', role: 'group', 'aria-label': 'Situação' }), lista = h('div', { cls: 'pn-lista' });
    tela('Negócios do MPV Business', 'Confira cada pedido. Só aparece no site o que um pastor liberar.', [abas, lista]);
    espera(lista);
    Promise.all([pede('/rest/v1/mpv_negocios?select=*&order=criado_em.desc'), pede('/rest/v1/mpv_anuncios?select=*&order=criado_em.desc')]).then(function (r) {
      itens = r[0].map(function (x) { x.neg = true; return x; }).concat(r[1]).sort(function (a, b) { return new Date(b.criado_em) - new Date(a.criado_em); });
      desenha();
    }).catch(function (e) { if (e === 'sem') falhou(e); else lista.replaceChildren(h('p', { cls: 'pn-vazio', txt: 'Não deu para carregar.' }), botao('Tentar de novo', '', telaNegocios)); });
    function desenha() {
      var n = { pendente: 0, site: 0, fora: 0 }; itens.forEach(function (i) { n[grupo(i)]++; });
      pendentes = n.pendente; pinta();
      abas.replaceChildren.apply(abas, [['pendente', 'Aguardando'], ['site', 'No site'], ['fora', 'Recusados e vencidos']].map(function (a) {
        return h('button', { type: 'button', 'aria-pressed': String(aba === a[0]), onclick: function () { aba = a[0]; desenha(); } }, [a[1] + ' ', h('small', { txt: n[a[0]] })]);
      }));
      var v = itens.filter(function (i) { return grupo(i) === aba; });
      lista.replaceChildren.apply(lista, v.length ? v.map(cartao) : [h('p', { cls: 'pn-vazio', txt: { pendente: 'Nenhum pedido aguardando. Quando alguém se cadastrar pelo site, aparece aqui.', site: 'Nada liberado ainda.', fora: 'Nada por aqui.' }[aba] })]);
    }
    function tabela(it) { return it.neg ? 'mpv_negocios' : 'mpv_anuncios'; }
    function muda(it, corpo, txt) {
      pede('/rest/v1/' + tabela(it) + '?id=eq.' + it.id, { method: 'PATCH', prefer: 'return=representation', body: corpo })
        .then(function (d) { if (!d || !d[0]) throw 'banco'; Object.assign(it, d[0]); desenha(); aviso(txt); }).catch(falhou);
    }
    function cartao(it) {
      var g = grupo(it), num = digitos(it.whatsapp), neg = it.neg, acts = h('div', { cls: 'pn-acoes' });
      if (it.status !== 'liberado') acts.appendChild(botao(it.status === 'recusado' ? 'Liberar mesmo assim' : 'Liberar', 'is-forte', function () { muda(it, { status: 'liberado' }, it.teste ? 'Liberado (é um teste, não vai para o site).' : 'Liberado! Já está no site.'); }));
      if (it.status === 'pendente') acts.appendChild(doisToques('Recusar', 'Toque de novo para recusar', '', function () { muda(it, { status: 'recusado' }, 'Recusado.'); }));
      if (g === 'site') acts.appendChild(doisToques('Tirar do site', 'Toque de novo para tirar', '', function () { muda(it, { status: 'recusado' }, 'Saiu do site.'); }));
      if (!neg && it.status === 'liberado' && !it.renovado_em) acts.appendChild(botao('Renovar por mais 30 dias', '', function () { muda(it, { renovado_em: new Date().toISOString() }, 'Renovado por mais 30 dias.'); }));
      if (g === 'fora') acts.appendChild(doisToques('Apagar de vez', 'Toque de novo para apagar', '', function () {
        pede('/rest/v1/' + tabela(it) + '?id=eq.' + it.id, { method: 'DELETE' }).then(function () { itens.splice(itens.indexOf(it), 1); desenha(); aviso('Apagado.'); }).catch(falhou);
      }));
      var ola = g === 'site' ? (neg ? 'Olá, ' + it.nome + '! O seu negócio "' + it.negocio + '" já está no catálogo do MPV Business da Palavra da Vida: ' + ENDERECO + '#business'
        : 'Olá, ' + it.nome + '! O seu anúncio "' + it.titulo + '" já está no Mural do MPV Business da Palavra da Vida: ' + ENDERECO + '#anuncios')
        : 'Olá, ' + it.nome + '! Aqui é do MPV Business da Palavra da Vida, sobre o seu ' + (neg ? 'cadastro "' + it.negocio : 'anúncio "' + it.titulo) + '".';
      acts.appendChild(h('a', { cls: 'pn-btn', href: wa(num, ola), target: '_blank', rel: 'noopener' }, [ico('fone'), h('span', { txt: g === 'site' ? 'Avisar no WhatsApp' : 'Falar no WhatsApp' })]));
      return h('article', { cls: 'pn-item' + (g === 'fora' ? ' is-fraco' : '') }, [
        h('p', { cls: 'pn-item__tipo', txt: (it.teste ? 'TESTE · ' : '') + (neg ? 'Negócio · ' + it.categoria : 'Anúncio · ' + it.tipo + ' · ' + it.codigo) + ' · pedido ' + quando(it.criado_em) }),
        h('h3', { txt: neg ? it.negocio : it.titulo }), h('p', { cls: 'pn-item__txt', txt: it.descricao }),
        h('p', { cls: 'pn-item__info', txt: [(neg ? 'Dono(a): ' : 'Anunciante: ') + it.nome, 'WhatsApp: ' + fone(num), neg ? it.instagram && 'Instagram: @' + it.instagram : it.preco && 'Valor: ' + it.preco].filter(Boolean).join('  ·  ') }),
        it.decidido_em && h('p', { cls: 'pn-item__info', txt: (it.status === 'recusado' ? 'Recusado' : g === 'site' ? (neg ? 'Liberado' : 'No mural, sai em ' + resta(it) + ' dias') : 'Saiu do mural') + (it.decidido_por ? ' por ' + it.decidido_por : '') + ', ' + quando(it.decidido_em) }),
        acts
      ]);
    }
  }

  /* ---------- Contatos: junta por número, para trocar uma vez só ---------- */
  var NOME_CONTATO = { visitas: 'Visitas em casa (Taty)', 'anjos-da-guarda': 'Anjos da Guarda (Cida)', 'pedido-de-oracao': 'Intercessão' };
  function atualContato(u) { var v = SITE.dados[u.chave] || {}; return { w: typeof v.w === 'string' ? v.w : u.orig.w, i: typeof v.i === 'string' ? v.i : u.orig.i, m: typeof v.m === 'string' ? v.m : u.orig.m }; }
  function nomeNaMsg(m) { var r = /^Olá, ([^!]{2,40})!/.exec(m || ''); return r ? r[1] : ''; }
  function gruposContato() {
    var g = {}, ordem = [];
    SITE.contatos.forEach(function (u) {
      if (u.orig.w === null && !u.orig.i) return;
      var k = digitos(u.orig.w) || u.chave;
      if (!g[k]) { g[k] = []; ordem.push(k); }
      g[k].push(u);
    });
    return ordem.map(function (k) { return g[k]; });
  }
  function telaContatos() {
    var gs = gruposContato(), falta = [], ok = [];
    gs.forEach(function (us) { (us[0].orig.w !== null && !digitos(atualContato(us[0]).w) ? falta : ok).push(us); });
    tela('Contatos', 'O número novo passa a valer em todos os botões daquela pessoa, no site inteiro.', [
      falta.length && h('h2', { txt: 'Falta o WhatsApp' }), falta.length && h('div', { cls: 'pn-lista' }, falta.map(cartao)),
      h('h2', { txt: 'Já no site' }), h('div', { cls: 'pn-lista' }, ok.map(cartao))
    ].filter(Boolean));
    function cartao(us) {
      var at = us.map(atualContato), nm = '', ig = us.filter(function (u) { return u.orig.i !== null; });
      at.forEach(function (a) { nm = nm || nomeNaMsg(a.m); });
      var pags = us.map(function (u) { return nomePagina(u.pag); }).filter(function (p, i, l) { return l.indexOf(p) === i; });
      var idd = us[0].chave.split('|')[2], titulo = NOME_CONTATO[idd] && us.length === 1 ? NOME_CONTATO[idd] : nm || pags.join(', ');
      var w = us[0].orig.w !== null && h('input', { type: 'tel', inputmode: 'tel', value: fone(at[0].w), placeholder: '(64) 9 0000-0000' });
      var n = nm && h('input', { type: 'text', value: nm, maxlength: 40 });
      var ins = ig.length && h('input', { type: 'text', value: atualContato(ig[0]).i || '', placeholder: 'usuario', autocapitalize: 'none' });
      return h('form', { cls: 'pn-item pn-contato', onsubmit: function (e) {
        e.preventDefault();
        var num = w ? zap(w.value) : '', arr = ins ? ins.value.trim().replace(/^.*instagram\.com\//, '').replace(/^@/, '').replace(/[/?].*$/, '') : '';
        if (w && !zapBom(num)) { aviso('Confira o número: precisa do DDD, como (64) 9 9999-9999.', true); w.focus(); return; }
        if (arr && !/^[A-Za-z0-9._]{1,30}$/.test(arr)) { aviso('Confira o Instagram: só o nome do usuário.', true); return; }
        var l = us.map(function (u) {
          var v = Object.assign({}, SITE.dados[u.chave]);
          if (u.orig.w !== null) v.w = num;
          if (u.orig.i !== null && ins) v.i = arr;
          if (n && n.value.trim() && nomeNaMsg(atualContato(u).m)) v.m = atualContato(u).m.replace(/^Olá, [^!]+!/, 'Olá, ' + n.value.trim() + '!');
          return { chave: u.chave, valor: arrumaContato(u, v), pagina: u.pag, rotulo: 'Contato: ' + ((n && n.value.trim()) || titulo) };
        });
        salvar(l).then(function () { us.forEach(function (u) { SITE.por(u, SITE.dados[u.chave]); }); aviso('Salvo! Já está no site.'); }).catch(falhou);
      } }, [
        h('h3', { txt: titulo }), h('p', { cls: 'pn-item__info', txt: 'Aparece em: ' + pags.join(', ') }),
        h('div', { cls: 'pn-duas' }, [w && campo('WhatsApp', w), n && campo('Nome da pessoa', n, 'Usado na mensagem pronta: "Olá, ' + nm + '!"'), ins && campo('Instagram', ins)].filter(Boolean)),
        h('div', { cls: 'pn-acoes' }, [h('button', { type: 'submit', cls: 'pn-btn is-forte' }, [h('span', { txt: 'Salvar' })])])
      ]);
    }
  }
  function arrumaContato(u, v) { // só guarda o que é diferente do original
    var s = {}; ['w', 'i', 'm'].forEach(function (k) { if (typeof v[k] === 'string' && v[k] !== (u.orig[k] === null ? undefined : digitosSe(k, u.orig[k]))) s[k] = v[k]; });
    return Object.keys(s).length ? s : null;
  }
  function digitosSe(k, s) { return k === 'w' ? digitos(s) : s; }

  /* ---------- Fotos do carrossel do Instagram ---------- */
  function telaFotos() {
    var v = SITE.dados['galeria|insta'], l = ((v && v.l) || (SITE.galeria ? SITE.galeria.orig : [])).slice(), grade = h('div', { cls: 'pn-fotos' }), mudou = false;
    var salvaB = botao('Salvar as fotos', 'is-forte', function () {
      if (!l.length) { aviso('Deixe pelo menos uma foto.', true); return; }
      salvaB.disabled = true;
      salvar([{ chave: 'galeria|insta', valor: { l: l }, pagina: 'home', rotulo: 'Fotos do carrossel do Instagram' }]).then(function () { SITE.refazerGaleria(); mudou = false; pinta2(); aviso('Salvo! Já está no site.'); }).catch(falhou).then(function () { salvaB.disabled = false; });
    });
    function pinta2() {
      salvaB.hidden = !mudou;
      grade.replaceChildren.apply(grade, l.map(function (x, i) {
        function anda(d) { var t = l[i]; l[i] = l[i + d]; l[i + d] = t; mudou = true; pinta2(); }
        return h('figure', {}, [h('img', { src: x.u, alt: x.a || '', loading: 'lazy' }), h('figcaption', {}, [
          h('button', { type: 'button', 'aria-label': 'Passar a foto para antes', disabled: i === 0, onclick: function () { anda(-1); } }, ['←']),
          h('button', { type: 'button', 'aria-label': 'Passar a foto para depois', disabled: i === l.length - 1, onclick: function () { anda(1); } }, ['→']),
          h('button', { type: 'button', cls: 'is-tira', 'aria-label': 'Tirar esta foto', onclick: function () { l.splice(i, 1); mudou = true; pinta2(); } }, ['Tirar'])
        ])]);
      }));
    }
    var mais = botao('Colocar fotos', 'is-forte', function () {
      escolher(ACEITA, true).then(function (fs) {
        if (!fs.length) return;
        mais.disabled = true; var n = 0, p = Promise.resolve();
        fs.slice(0, 20).forEach(function (f) { p = p.then(function () { aviso('Enviando foto ' + (++n) + ' de ' + fs.length + '…'); return prepararFoto(f).then(enviar).then(function (u) { l.unshift({ u: u, a: 'Foto da igreja' }); mudou = true; pinta2(); }); }); });
        p.then(function () { aviso('Fotos prontas. Agora toque em "Salvar as fotos".'); }).catch(function (e) { if (e === 'foto') aviso('Não consegui abrir uma das fotos. Use JPG ou PNG.', true); else falhou(e); }).then(function () { mais.disabled = false; });
      });
    }, 'mais');
    tela('Fotos do Instagram', 'As fotos que passam no fim da página inicial. As setas mudam a ordem.', [h('div', { cls: 'pn-acoes pn-fixas' }, [mais, salvaB]), grade]);
    pinta2();
  }

  /* ---------- Telefones da cidade ---------- */
  var fones = null;
  function telaTelefones() {
    var busca = h('input', { type: 'search', placeholder: 'Ex.: farmácia, prefeitura', autocomplete: 'off' }), lista = h('div', { cls: 'pn-lista' });
    tela('Telefones da cidade', 'Procure o contato para corrigir ou tirar da lista.', [
      h('div', { cls: 'pn-acoes' }, [botao('Incluir um telefone', 'is-forte', function () { editarFone(null); }, 'mais')]), campo('Procurar', busca), lista]);
    espera(lista);
    (fones ? Promise.resolve() : fetch('guia/contatos.csv', { cache: 'no-cache' }).then(function (r) { return r.text(); }).then(function (t) { fones = window.GUIA.lerCSV(t); }))
      .then(desenha).catch(function () { lista.replaceChildren(h('p', { cls: 'pn-vazio', txt: 'Não deu para abrir a lista agora.' })); });
    busca.addEventListener('input', desenha);
    function desenha() {
      var t = norm(busca.value.trim()), todos = SITE.guia(fones);
      var v = todos.filter(function (x) { return t ? norm([x.nome, x.categoria, x.telefone, x.grupo].join(' ')).indexOf(t) >= 0 : x._novo || x._mudou || x._fora; });
      var nos = v.slice(0, 40).map(function (x) {
        return h('button', { type: 'button', cls: 'pn-linha' + (x._fora ? ' is-fraco' : ''), onclick: function () { editarFone(x); } }, [h('b', { txt: x.nome }), h('span', { txt: [x.telefone, x.categoria, x._fora && 'fora da lista', x._novo && 'incluído por vocês', x._mudou && 'corrigido'].filter(Boolean).join(' · ') }), ico('lapis')]);
      });
      if (!t) nos.unshift(h('p', { cls: 'pn-vazio', txt: todos.filter(function (x) { return !x._fora; }).length + ' contatos na lista. Escreva acima para procurar.' + (v.length ? ' Abaixo, os que vocês mudaram.' : '') }));
      else if (!v.length) nos.push(h('p', { cls: 'pn-vazio', txt: 'Não achei ninguém com esse nome.' }));
      else if (v.length > 40) nos.push(h('p', { cls: 'pn-vazio', txt: 'Mostrando 40 de ' + v.length + '. Escreva mais um pedaço do nome.' }));
      lista.replaceChildren.apply(lista, nos);
    }
    function editarFone(x) {
      var novo = !x || x._novo, o = x || { grupo: 'Alimentação' }, areas = window.GUIA.areas;
      var tipos = {}; fones.forEach(function (f) { (tipos[f.grupo] = tipos[f.grupo] || {})[f.categoria] = 1; });
      var nome = h('input', { type: 'text', value: o.nome || '', maxlength: 80 }), tel = h('input', { type: 'tel', inputmode: 'tel', value: o.telefone || '', maxlength: 40 }),
        zp = h('input', { type: 'tel', inputmode: 'tel', value: o.whatsapp ? fone(o.whatsapp) : '' }), det = h('input', { type: 'text', value: o.detalhes || '', maxlength: 200 }),
        gr = h('select', {}, Object.keys(areas).map(function (g) { return h('option', { value: g, txt: areas[g].nome }); })), ct = h('select');
      function cats() { var l = Object.keys(tipos[gr.value] || {}).sort(); ct.replaceChildren.apply(ct, l.map(function (c) { return h('option', { value: c, txt: c }); })); if (l.indexOf(o.categoria) >= 0) ct.value = o.categoria; }
      gr.value = o.grupo; if (!gr.value) gr.selectedIndex = 0; gr.addEventListener('change', cats); cats();
      function grava(valor, txt) {
        var id = x ? x._id : 'novo-' + Date.now().toString(36);
        salvar([{ chave: 'g|' + id, valor: valor, pagina: 'telefones', rotulo: 'Telefone: ' + (nome.value.trim() || o.nome) }]).then(function () { fecharFolha(true); if (window.GUIA.refazer) window.GUIA.refazer(); desenha(); aviso(txt); }).catch(falhou);
      }
      folha(x ? 'Corrigir telefone' : 'Incluir telefone', 'Telefones da cidade', [
        campo('Nome', nome), campo('Telefone', tel, 'Com DDD. Ex.: (64) 3641-0000'), campo('WhatsApp (se tiver)', zp), campo('Área', gr), campo('Tipo', ct), campo('Observação (opcional)', det),
        x && !x._fora && doisToques('Tirar da lista', 'Toque de novo para tirar', '', function () { grava(novo ? null : { x: 1 }, 'Saiu da lista.'); }),
        x && (x._fora || x._mudou) && botao('Voltar ao original', '', function () { grava(null, 'Voltou ao original.'); })
      ], function () {
        var z = zap(zp.value);
        if (nome.value.trim().length < 2 || digitos(tel.value).length < 3) { aviso('Preencha o nome e o telefone.', true); return; }
        if (!zapBom(z)) { aviso('Confira o WhatsApp, com DDD.', true); return; }
        grava({ nome: nome.value.trim(), telefone: digitos(tel.value).length >= 10 && digitos(tel.value).indexOf('0800') ? fone(tel.value) : tel.value.trim(), whatsapp: z ? 'https://wa.me/' + z : '', grupo: gr.value, categoria: ct.value, detalhes: det.value.trim() }, 'Salvo! Já está na lista.');
      });
    }
  }

  /* ---------- Últimas mudanças ---------- */
  function resumo(ch, v) {
    if (v === null || v === undefined) return 'original';
    if (ch[0] === 't') return '“' + curto(limpo(typeof v.m === 'string' ? v.m : (v.p || []).join(' ')), 120) + '”';
    if (ch[0] === 'f') return v.u ? 'foto nova' : 'ajuste na foto';
    if (ch.indexOf('galeria') === 0) return (v.l || []).length + ' fotos';
    if (ch[0] === 'b') return 'escondido';
    if (ch[0] === 'd') return (v.c || []).length + ' cópia(s)';
    if (ch[0] === 'c') return [v.w !== undefined && (fone(v.w) || 'sem número'), v.i !== undefined && '@' + v.i, v.m !== undefined && 'mensagem nova'].filter(Boolean).join(', ');
    if (ch[0] === 'l') return curto(v.h || v.x, 90);
    if (ch[0] === 'g') return v.x ? 'fora da lista' : [v.nome, v.telefone].join(', ');
    return 'mudança';
  }
  function linhaMudanca(x, comDesfazer) {
    var agora = JSON.stringify(SITE.dados[x.chave] === undefined ? null : SITE.dados[x.chave]) === JSON.stringify(x.depois === undefined ? null : x.depois);
    return h('article', { cls: 'pn-item' }, [
      h('p', { cls: 'pn-item__tipo', txt: (x.quem || 'Alguém') + ' · ' + quando(x.quando) + (x.pagina ? ' · ' + nomePagina(x.pagina) : '') }),
      h('h3', { txt: x.rotulo || 'Mudança' }), h('p', { cls: 'pn-item__txt', txt: 'De ' + resumo(x.chave, x.antes) + ' para ' + resumo(x.chave, x.depois) }),
      comDesfazer && h('div', { cls: 'pn-acoes' }, [agora ? doisToques('Desfazer', 'Toque de novo para desfazer', 'is-neutro', function () {
        salvar([{ chave: x.chave, valor: x.antes === undefined ? null : x.antes, pagina: x.pagina, rotulo: x.rotulo }]).then(function () {
          if (/^[bd]\|/.test(x.chave)) { location.reload(); return; }
          SITE.repor(); if (SITE.refazerContatos) SITE.refazerContatos(); if (window.GUIA && window.GUIA.refazer) window.GUIA.refazer();
          aviso('Desfeito.'); telaMudancas();
        }).catch(falhou);
      }) : h('small', { cls: 'pn-item__info', txt: 'Isso já foi mudado de novo depois.' })])
    ].filter(Boolean));
  }
  function telaMudancas() {
    var l = h('div', { cls: 'pn-lista' });
    tela('Últimas mudanças', 'Mudou algo sem querer? É só desfazer.', [l]); espera(l);
    pede('/rest/v1/site_historico?select=*&order=id.desc&limit=80').then(function (d) {
      l.replaceChildren.apply(l, d.length ? d.map(function (x) { return linhaMudanca(x, true); }) : [h('p', { cls: 'pn-vazio', txt: 'Nada foi mudado ainda.' })]);
    }).catch(falhou);
  }

  /* ---------- Quem tem acesso ---------- */
  function telaAcessos() {
    var l = h('div', { cls: 'pn-lista' }), nome = h('input', { type: 'text', maxlength: 60, placeholder: 'Ex.: Pr. Carlos' }), link = h('div');
    tela('Quem tem acesso', 'Todos daqui podem mudar o site inteiro. Convide só quem é de confiança.', [
      h('form', { cls: 'pn-item', onsubmit: function (e) {
        e.preventDefault(); var n = nome.value.trim();
        if (n.length < 2) { aviso('Escreva o nome do pastor.', true); return; }
        rpc('painel_convidar', { p_nome: n }).then(function (c) { nome.value = ''; mostraLink(n, c, true); carrega(); }).catch(falhou);
      } }, [h('h3', { txt: 'Convidar um pastor' }), campo('Nome', nome), h('div', { cls: 'pn-acoes' }, [h('button', { type: 'submit', cls: 'pn-btn is-forte' }, [ico('mais'), h('span', { txt: 'Criar o convite' })])]), link]),
      h('h2', { txt: 'Com acesso' }), l
    ]);
    function mostraLink(n, c, novo) {
      var url = ENDERECO + '#painel/convite/' + c;
      var msg = 'Olá, ' + n + '! ' + (novo ? 'Este é o seu convite para o painel do site da Palavra da Vida.' : 'Este é o link para criar uma senha nova no painel do site da Palavra da Vida.') + ' Abra, crie a sua senha e pronto:\n' + url + '\n\nO link é só seu, funciona uma vez e vale por 7 dias. Não repasse.';
      link.replaceChildren(h('div', { cls: 'pn-link' }, [
        h('p', {}, [h('b', { txt: 'Link de ' + n + ' pronto. ' }), 'Mande só para essa pessoa: quem abrir primeiro entra no painel. Vale 7 dias.']),
        h('div', { cls: 'pn-acoes' }, [
          h('a', { cls: 'pn-btn is-forte', href: 'https://wa.me/?text=' + encodeURIComponent(msg), target: '_blank', rel: 'noopener' }, [ico('fone'), h('span', { txt: 'Mandar pelo WhatsApp' })]),
          botao('Copiar o link', '', function () { (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(function () { aviso('Link copiado.'); }, function () { window.prompt('Copie o link:', url); }); })
        ])
      ]));
      link.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }
    function carrega() {
      rpc('painel_equipe').then(function (d) {
        l.replaceChildren.apply(l, d.map(function (p) {
          return h('article', { cls: 'pn-item' }, [
            h('h3', { txt: p.nome + (p.eu ? ' (você)' : '') }),
            h('p', { cls: 'pn-item__info', txt: p.tem_conta ? p.email + (p.ultimo_acesso ? ' · entrou ' + quando(p.ultimo_acesso) : '') : p.convite_ate ? 'Ainda não abriu o convite (vale até ' + new Date(p.convite_ate).toLocaleDateString('pt-BR') + ')' : 'O convite venceu' }),
            !p.eu && h('div', { cls: 'pn-acoes' }, [
              botao(p.tem_conta ? 'Mandar link de senha nova' : 'Criar outro link', '', function () { rpc('painel_link', { p_id: p.id }).then(function (c) { mostraLink(p.nome, c, !p.tem_conta); carrega(); }).catch(falhou); }),
              doisToques('Tirar o acesso', 'Toque de novo para tirar', '', function () { rpc('painel_remover', { p_id: p.id }).then(function () { aviso('Acesso retirado.'); carrega(); }).catch(falhou); })
            ])
          ].filter(Boolean));
        }));
      }).catch(falhou);
    }
    espera(l); carrega();
  }

  /* ---------- Minha senha ---------- */
  function telaConta() {
    var s = camposSenha();
    tela('Minha senha', eu.email, [
      h('div', { cls: 'pn-item' }, [h('h3', { txt: 'Trocar a senha' }), formEntrada(s.nos, 'Salvar a senha nova', function () {
        if (s.erro()) return s.erro();
        return pede('/auth/v1/user', { method: 'PUT', body: { password: s.a.value } }).then(function () { s.a.value = s.b.value = ''; aviso('Senha trocada.'); }, function (e) {
          if (e === 'sem' || e === 'rede') throw e; throw { txt: 'Essa senha é muito fácil ou igual à antiga. Escolha outra.' };
        });
      })]),
      h('div', { cls: 'pn-acoes' }, [botao('Sair do painel', '', function () {
        var x = lerSessao(); guardarSessao(null); eu = null;
        if (x) req('/auth/v1/logout?scope=local', { method: 'POST', token: x.token }).catch(function () {});
        location.hash = 'painel'; telaLogin('Você saiu do painel.');
      }, 'sair')])
    ]);
  }

  /* =========================================================
     Modo edição: as páginas do site, tocando no que quer mudar
     ========================================================= */
  var barra = null;
  function editarPagina(id) {
    try { sessionStorage.setItem('painel-editar', '1'); } catch (e) {}
    SITE.editando = true; location.hash = id; modo(true); window.scrollTo(0, 0);
  }
  function sairDaEdicao(quieto) {
    try { sessionStorage.removeItem('painel-editar'); } catch (e) {}
    SITE.editando = false; fecharFolha(); modo(false);
    if (!quieto || !/^#painel/.test(location.hash)) location.hash = 'painel';
  }
  function modo(on) {
    html.classList.toggle('ed-on', on);
    if (on && !barra) {
      var sel = h('select', { 'aria-label': 'Página', 'data-ed-pag': true, onchange: function () { fecharFolha(); location.hash = sel.value; window.scrollTo(0, 0); } }, PAGINAS.map(function (p) { return h('option', { value: p[1], txt: p[2] }); }));
      barra = h('div', { cls: 'ed-barra', role: 'region', 'aria-label': 'Modo edição' }, [
        botao('Painel', 'is-forte', function () { sairDaEdicao(); }, 'volta'), sel, h('p', { txt: 'Toque no que você quer mudar' })]);
      document.body.appendChild(barra);
      SITE.textos.forEach(function (u) { u.el.classList.add('ed-t'); });
      Object.keys(SITE.fotos).forEach(function (k) { SITE.fotos[k].usos.forEach(function (x) { x.el.classList.add('ed-f'); }); });
    }
    if (barra) { barra.hidden = !on; if (on) marcaPagina(); }
  }
  function marcaPagina() {
    var p = html.getAttribute('data-page'), x = PAGINAS.filter(function (q) { return q[0] === p; })[0];
    if (barra && x) barra.querySelector('select').value = x[1];
  }

  function visivel(e) { return !e.closest('[inert]') && !(e.closest('.mc__slide, .ehc__slide, .pc-slide, .ilid__slide') || e).matches('[aria-hidden="true"].ilid__slide, [aria-hidden="true"].mc__slide, [aria-hidden="true"].ehc__slide, [aria-hidden="true"].pc-slide'); }
  // tudo o que dá para mudar naquele ponto da tela
  function alvos(x, y) {
    var r = { fotos: [] };
    document.elementsFromPoint(x, y).forEach(function (e) {
      if (!e.closest('.header, .topbar, #conteudo, .footer') || e.closest('#painel') || !visivel(e)) return;
      if (e.closest('.photo-marquee')) r.galeria = true;
      if (!r.el) r.el = e;
      var u = SITE.porEl.get(e); if (u && !r.texto) r.texto = u;
      (SITE.fotoDe.get(e) || []).forEach(function (f) { if (r.fotos.indexOf(f) < 0) r.fotos.push(f); });
      if (e.tagName === 'IMG' && e.parentNode.tagName === 'PICTURE') Array.prototype.forEach.call(e.parentNode.querySelectorAll('source'), function (s) { (SITE.fotoDe.get(s) || []).forEach(function (f) { if (r.fotos.indexOf(f) < 0) r.fotos.push(f); }); });
      if (e.matches('.vbox, .cine__screen, [data-cine]')) Array.prototype.forEach.call(e.querySelectorAll('video, img'), function (v) { (SITE.fotoDe.get(v) || []).forEach(function (f) { if (r.fotos.indexOf(f) < 0) r.fotos.push(f); }); });
      if (e.tagName === 'A' && !r.a) r.a = e;
    });
    if (!r.a && r.texto) r.a = r.texto.el.closest('a');
    return r;
  }
  function contatoDe(a) { var b = a && a.closest('[data-whatsapp], [data-instagram]'); return b && SITE.contatoDe.get(b); }

  var toque = null; // arrastar um carrossel não é tocar
  document.addEventListener('pointerdown', function (e) { toque = [e.clientX, e.clientY]; }, true);
  document.addEventListener('click', function (e) {
    if (!html.classList.contains('ed-on') ) return;
    if (e.target.closest('.ed-barra, .ed-folha, .pn-aviso, .pn-arquivo')) return;
    if (toque && e.detail && Math.abs(e.clientX - toque[0]) + Math.abs(e.clientY - toque[1]) > 14) { parar(e); return; }
    var b = e.target.closest('button, summary');
    if (b && (b.matches('.drop__btn, .burger, .header__orb, summary') || !(SITE.porEl.get(b) || b.querySelector('.ed-t')))) return; // setas, menu e abas funcionam normal
    if (e.target.closest('[data-biz-grid], [data-mural-grid]')) { parar(e); aviso('Os negócios são liberados no painel, em "Negócios".'); return; }
    if (e.target.closest('[data-guia-body]')) { if (e.target.closest('a[href^="tel:"], a[target]')) { parar(e); aviso('Os números são mudados no painel, em "Telefones da cidade".'); } return; }
    var r = alvos(e.clientX, e.clientY);
    if (r.galeria) { parar(e); fecharFolha(); location.hash = 'painel/fotos'; return; }
    if (!r.texto && !r.fotos.length && !r.a && !(r.el && r.el.closest('.ed-sumiu'))) { if (e.target.closest('a, form')) parar(e); fecharFolha(); return; }
    parar(e); abrirFolha(r);
  }, true);
  function parar(e) { e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation(); }
  document.addEventListener('submit', function (e) { if (html.classList.contains('ed-on') && !e.target.closest('.ed-folha')) parar(e); }, true);

  /* ---------- a folha que abre embaixo (no computador, do lado) ---------- */
  var folhaEl = null, desfazerPrevia = null;
  function fecharFolha(quieto) {
    if (desfazerPrevia) { var f = desfazerPrevia; desfazerPrevia = null; f(); }
    if (folhaEl) { folhaEl.remove(); folhaEl = null; }
    Array.prototype.forEach.call(document.querySelectorAll('.ed-sel'), function (x) { x.classList.remove('ed-sel'); });
    html.classList.remove('ed-aberta');
  }
  function folha(titulo, sub, nos, gravar) {
    fecharFolha();
    folhaEl = h('form', { cls: 'ed-folha', novalidate: true, role: 'dialog', 'aria-label': titulo, onsubmit: function (e) { e.preventDefault(); gravar(); }, onkeydown: function (e) { if (e.key === 'Escape') fecharFolha(); } }, [
      h('header', {}, [h('div', {}, [h('h2', { txt: titulo }), sub && h('p', { txt: sub })]), h('button', { type: 'button', cls: 'ed-x', 'aria-label': 'Fechar', onclick: function () { fecharFolha(); } }, [ico('x')])]),
      h('div', { cls: 'ed-corpo' }, nos.filter(Boolean)),
      gravar && h('footer', {}, [botao('Cancelar', '', function () { fecharFolha(); }), h('button', { type: 'submit', cls: 'pn-btn is-forte' }, [h('span', { txt: 'Salvar' })])])
    ]);
    document.body.appendChild(folhaEl); html.classList.add('ed-aberta');
    return folhaEl;
  }
  function travar(on) { if (folhaEl) { var b = folhaEl.querySelector('[type="submit"]'); if (b) { b.disabled = on; b.lastChild.textContent = on ? 'Salvando…' : 'Salvar'; } } }

  // o recorte da pessoa (que fica na frente das letras) não se troca sozinho: vale a foto do fundo
  var RECORTE = '.mc__fg, .aposter__fg', FUNDO = '.mc__bg, .aposter__bg';
  // foto com versão de celular é <picture>: procura a partir de fora dela
  function irma(e, qual) { return (e.closest('picture') || e).parentNode.querySelector(qual); }
  function ehTipo(e, qual) { return (e.tagName === 'SOURCE' ? e.parentNode.querySelector('img') : e).matches(qual); }
  function semRecorte(l) {
    var r = [];
    l.forEach(function (u) {
      var e = u.usos[0].el, f = ehTipo(e, RECORTE) && irma(e, FUNDO);
      if (f && e.tagName === 'SOURCE') f = f.parentNode.querySelector('source') || f;
      var v = f ? (SITE.fotoDe.get(f) || [])[0] : u;
      if (v && r.indexOf(v) < 0) r.push(v);
    });
    return r;
  }
  // abre a folha com o que foi tocado: texto (e para onde o botão leva) ou foto
  function abrirFolha(r, depois) {
    var fotos = semRecorte(r.fotos || []), t = r.texto, partes = [], previas = [], gravadores = [];
    if (r.so === 'foto') t = null; if (r.so === 'texto') fotos = [];
    var pg = nomePagina(t ? t.pag : fotos[0] ? fotos[0].pag : html.getAttribute('data-page')), naPagina = html.classList.contains('ed-on');

    // tocou num lugar com texto e foto atrás: mostra o texto e oferece a foto
    if (t && fotos.length) partes.push(h('div', { cls: 'pn-abas ed-troca' }, [h('button', { type: 'button', 'aria-pressed': 'true', txt: 'Texto' }), h('button', { type: 'button', 'aria-pressed': 'false', txt: fotos[0].video ? 'Vídeo' : 'Foto', onclick: function () { abrirFolha(Object.assign({}, r, { so: 'foto' }), depois); } })]));
    else if (r.so === 'foto' && r.texto) partes.push(h('div', { cls: 'pn-abas ed-troca' }, [h('button', { type: 'button', 'aria-pressed': 'false', txt: 'Texto', onclick: function () { abrirFolha(Object.assign({}, r, { so: undefined }), depois); } }), h('button', { type: 'button', 'aria-pressed': 'true', txt: fotos[0].video ? 'Vídeo' : 'Foto' })]));

    if (t) { var pt = parteTexto(t); partes.push(pt.no); previas.push(pt.volta); gravadores.push(pt.grava); }
    if (t || !fotos.length) { var pl = parteLink(r.a || (t && t.el.closest('a')), t); if (pl) { partes.push(pl.no); gravadores.push(pl.grava); } }
    if (!t && fotos.length) { var pf = parteFoto(fotos); partes.push(pf.no); previas.push(pf.volta); gravadores.push(pf.grava); }
    if (naPagina && r.el) { var pb = parteBloco(r, t); if (pb) partes.push(pb); }
    if (!partes.length) return;

    folha(t ? 'Mudar o texto' : fotos.length ? (fotos[0].video ? 'Mudar o vídeo' : 'Mudar a foto') : 'Mudar', pg, partes, gravadores.length ? function () {
      var l = [], erro = '';
      travar(true);
      gravadores.reduce(function (p, g) { return p.then(function () { return g(); }).then(function (x) { l = l.concat(x || []); }); }, Promise.resolve()).then(function () {
        if (!l.length) { fecharFolha(); return; }
        return salvar(l).then(function () {
          desfazerPrevia = null;
          SITE.repor(); if (SITE.refazerContatos) SITE.refazerContatos();
          l.forEach(function (x) { var c = SITE.contatos.filter(function (u) { return u.chave === x.chave; })[0]; if (c) SITE.por(c, SITE.dados[x.chave]); });
          fecharFolha(); aviso('Salvo! Já está no site.'); if (depois) depois();
        });
      }).catch(function (e) { if (e && e.txt) erro = e.txt; if (erro) aviso(erro, true); else if (e === 'foto') aviso('Não consegui abrir essa foto. Use JPG ou PNG.', true); else falhou(e); }).then(function () { travar(false); });
    } : null);
    desfazerPrevia = function () { previas.forEach(function (f) { f(); }); };
    if (naPagina) {
      var alvo = t ? t.el : fotos.length ? fotos[0].usos.map(function (x) { return x.el; }).filter(function (x) { return x.offsetHeight; })[0] : r.a;
      if (alvo) { alvo.classList.add('ed-sel'); var q = alvo.getBoundingClientRect(); if (q.left > window.innerWidth * .42) folhaEl.classList.add('is-esq'); if (window.innerWidth < 900 && q.top > window.innerHeight * .3) window.scrollBy({ top: q.top - window.innerHeight * .16, behavior: 'smooth' }); }
    }
    var i = folhaEl.querySelector('textarea'); if (i && window.innerWidth >= 900) i.focus();
  }

  function parteTexto(u) {
    var v = SITE.dados[u.chave], box, ler;
    if (u.mod || u.letreiro) {
      var ta = u.letreiro ? h('input', { type: 'text', maxlength: 18, value: valorTexto(u) }) : h('textarea', { rows: 2, maxlength: 3000 });
      if (!u.letreiro) { ta.value = valorTexto(u); }
      var aj = function () { if (!u.letreiro) { ta.style.height = 'auto'; ta.style.height = Math.min(320, ta.scrollHeight + 4) + 'px'; } };
      ta.addEventListener('input', function () { aj(); SITE.por(u, { m: ta.value }); }); setTimeout(aj, 0);
      var dica = u.letreiro ? 'As letras entram uma a uma. Palavra curta fica melhor.' : [
        u.mod.marcas.length && 'O que fica entre ' + u.mod.marcas.map(function (m) { return { '*': '*asteriscos*', '_': '_traços_', '~': '~tis~', '^': '^acentos^' }[m]; }).join(' ou ') + ' aparece em destaque.',
        u.mod.ctx.links.length && 'O que fica entre [colchetes] é um link.'].filter(Boolean).join(' ');
      box = campo('Texto', ta, dica || null);
      ler = function () { var s = ta.value.replace(/[ \t]+/g, ' ').replace(/ *\n */g, '\n').trim(); return s === u.orig ? null : { m: s }; };
    } else {
      var at = (v && v.p) || u.origP, cs = at.map(function (s) { var x = h('textarea', { rows: s.length > 60 ? 3 : 1 }); x.value = s; x.addEventListener('input', function () { SITE.por(u, { p: cs.map(function (c) { return c.value; }) }); }); return x; });
      box = h('div', { cls: 'pn-partes' }, [h('span', { cls: 'pn-rot', txt: 'Texto, em pedaços' })].concat(cs));
      ler = function () { var p = cs.map(function (c) { return c.value.replace(/\s+/g, ' ').trim(); }); return JSON.stringify(p) === JSON.stringify(u.origP) ? null : { p: p }; };
    }
    var no = h('div', {}, [box, v && botao('Voltar ao texto original', 'is-link', function () {
      if (u.mod || u.letreiro) { ta.value = u.orig; aj(); } else cs.forEach(function (c, i) { c.value = u.origP[i]; });
      SITE.por(u, undefined);
    })].filter(Boolean));
    return { no: no, volta: function () { SITE.por(u, SITE.dados[u.chave]); }, grava: function () {
      var n = ler(); if (JSON.stringify(n) === JSON.stringify(SITE.dados[u.chave] || null)) return [];
      return [{ chave: u.chave, valor: n, pagina: u.pag, rotulo: 'Texto “' + curto(limpo(u.orig), 60) + '”' }];
    } };
  }

  /* para onde o botão leva */
  var DESTINOS = [['#inicio', 'Início do site'], ['#pastores', 'Pastores'], ['#elas', 'Ministério Elas'], ['#h3', 'Ministério H3'], ['#discipulado', 'Circuito Vida'], ['#intercessao', 'Intercessão'], ['#pedido-de-oracao', 'Pedido de oração'], ['#agape', 'Ágape'], ['#intense', 'Intense'], ['#anjos-da-guarda', 'Anjos da Guarda'], ['#kids', 'MPV Kids'], ['#business', 'MPV Business'], ['#cadastro', 'Cadastrar negócio'], ['#anuncios', 'Mural de anúncios'], ['#anunciar', 'Fazer um anúncio'], ['#telefones', 'Telefones da cidade'], ['#visitas', 'Visitas em casa'], ['#visite', 'Como chegar'], ['#contato', 'Contato']];
  function parteLink(a, t) {
    if (!a) return null;
    var c = a.matches('[data-wa], [data-ig], [data-wa-tel]') ? contatoDe(a) : null, l = SITE.linkDe.get(a), nos = [], g;
    if (a.matches('[data-ig]')) {
      if (!c || c.orig.i === null) return null;
      var ig = h('input', { type: 'text', autocapitalize: 'none', value: atualContato(c).i || '', placeholder: 'usuario' });
      nos.push(campo('Instagram que abre', ig, 'Só o nome do usuário, sem @.'));
      g = function () {
        var n = ig.value.trim().replace(/^.*instagram\.com\//, '').replace(/^@/, '').replace(/[/?].*$/, '');
        if (n && !/^[A-Za-z0-9._]{1,30}$/.test(n)) throw { txt: 'Confira o Instagram: só o nome do usuário.' };
        return mudaContatos([c], { i: n });
      };
    } else if (c && c.orig.w !== null) {
      var at = atualContato(c), num = h('input', { type: 'tel', inputmode: 'tel', value: fone(at.w), placeholder: '(64) 9 0000-0000' });
      var mt = h('textarea', { rows: 3, maxlength: 600 }); mt.value = l && l.orig.x !== undefined ? ((SITE.dados[l.chave] || {}).x || l.orig.x) : at.m || '';
      nos.push(campo('WhatsApp', num, 'Vale em todos os botões com este mesmo número.'));
      if (!a.matches('[data-wa-tel]')) nos.push(campo('Mensagem que já vai escrita', mt));
      g = function () {
        var n = zap(num.value), s = mt.value.trim(), r = [];
        if (!zapBom(n)) throw { txt: 'Confira o número: precisa do DDD, como (64) 9 9999-9999.' };
        if (n !== digitos(at.w)) r = mudaContatos(at.w ? SITE.contatos.filter(function (u) { return u.orig.w !== null && digitos(atualContato(u).w) === digitos(at.w); }) : [c], { w: n });
        if (a.matches('[data-wa-tel]')) return r;
        if (l && l.orig.x !== undefined) { if (s !== ((SITE.dados[l.chave] || {}).x || l.orig.x)) r.push({ chave: l.chave, valor: s === l.orig.x || !s ? null : { x: s }, pagina: l.pag, rotulo: 'Mensagem do WhatsApp' }); }
        else if (s !== (at.m || '')) {
          var ja = r.filter(function (x) { return x.chave === c.chave; })[0], v = Object.assign({}, ja ? ja.valor : SITE.dados[c.chave], { m: s });
          if (ja) ja.valor = arrumaContato(c, v); else r.push({ chave: c.chave, valor: arrumaContato(c, v), pagina: c.pag, rotulo: 'Mensagem do WhatsApp' });
        }
        return r;
      };
    } else if (l && l.orig.h) {
      var h0 = (SITE.dados[l.chave] || {}).h || l.orig.h, tipo = h0[0] === '#' ? 'pag' : /^https:\/\/wa\.me\//.test(h0) ? 'wa' : /^tel:/.test(h0) ? 'tel' : 'url';
      var sel = h('select', {}, [['pag', 'Abre uma parte do site'], ['wa', 'Abre o WhatsApp'], ['tel', 'Liga para um número'], ['url', 'Abre outro site ou link']].map(function (x) { return h('option', { value: x[0], txt: x[1] }); })); sel.value = tipo;
      var dst = h('select', {}, DESTINOS.concat(tipo === 'pag' && !DESTINOS.some(function (d) { return d[0] === h0; }) ? [[h0, 'Como está (' + h0 + ')']] : []).map(function (d) { return h('option', { value: d[0], txt: d[1] }); })); if (tipo === 'pag') dst.value = h0;
      var q = tipo === 'wa' ? h0.match(/wa\.me\/(\d+)(?:\?text=(.*))?/) : null;
      var n2 = h('input', { type: 'tel', inputmode: 'tel', placeholder: '(64) 9 0000-0000', value: q ? fone(q[1]) : tipo === 'tel' ? fone(h0.slice(4)) : '' }), m2 = h('textarea', { rows: 2 }); if (q && q[2]) try { m2.value = decodeURIComponent(q[2]); } catch (e) {}
      var url = h('input', { type: 'url', inputmode: 'url', autocapitalize: 'none', placeholder: 'https://', value: tipo === 'url' ? h0 : '' });
      var cx = { pag: campo('Qual parte', dst), num: campo('Número', n2), msg: campo('Mensagem que já vai escrita', m2), url: campo('Endereço do link', url) };
      var ve = function () { cx.pag.hidden = sel.value !== 'pag'; cx.num.hidden = sel.value !== 'wa' && sel.value !== 'tel'; cx.msg.hidden = sel.value !== 'wa'; cx.url.hidden = sel.value !== 'url'; };
      sel.addEventListener('change', ve); ve();
      nos.push(campo('Ao tocar no botão', sel), cx.pag, cx.num, cx.msg, cx.url);
      g = function () {
        var n = digitos(n2.value), r;
        if (sel.value === 'pag') r = dst.value;
        else if (sel.value === 'wa') { if (!zap(n) || !zapBom(zap(n))) throw { txt: 'Confira o número: precisa do DDD.' }; r = wa(zap(n), m2.value.trim()); }
        else if (sel.value === 'tel') { if (n.length < 3) throw { txt: 'Escreva o número.' }; r = 'tel:' + (n.length === 10 || n.length === 11 ? '+55' + n : n); if (tipo === 'tel' && digitos(h0) === n) r = h0; }
        else { r = url.value.trim(); if (r && !/^[a-z]+:/i.test(r)) r = 'https://' + r; if (!/^https?:\/\/[^\s.]+\.[^\s]+$/i.test(r)) throw { txt: 'Confira o endereço do link.' }; }
        if (r === h0) return [];
        return [{ chave: l.chave, valor: r === l.orig.h ? null : { h: r }, pagina: l.pag, rotulo: 'Botão “' + curto(limpo(t ? valorTexto(t) : a.textContent || a.getAttribute('aria-label')), 50) + '”' }];
      };
    } else return null;
    var abre = a.getAttribute('href');
    if (abre && abre[0] === '#' && !a.matches('[data-wa]') && html.classList.contains('ed-on')) nos.push(botao('Ir para essa página agora', 'is-link', function () { fecharFolha(); location.hash = abre; }));
    return { no: h('div', { cls: 'ed-link' }, nos), grava: g };
  }
  function mudaContatos(us, m) {
    return us.map(function (u) { return { chave: u.chave, valor: arrumaContato(u, Object.assign({}, SITE.dados[u.chave], m)), pagina: u.pag, rotulo: 'Contato: ' + (nomeNaMsg(atualContato(u).m) || nomePagina(u.pag)) }; })
      .filter(function (x) { return JSON.stringify(x.valor) !== JSON.stringify(SITE.dados[x.chave] || null); });
  }

  /* foto: trocar, escolher o ponto principal e descrever */
  function nomeFoto(u) {
    var x = u.usos[0];
    if (u.video) return 'Vídeo';
    if (x.attr === 'poster' || x.attr === 'data-poster') return 'Capa do vídeo';
    if (x.el.tagName === 'SOURCE') return 'Foto do celular';
    if (x.el.parentNode && x.el.parentNode.tagName === 'PICTURE') return 'Foto do computador';
    return x.alt ? curto(x.alt, 40) : 'Foto';
  }
  function parteFoto(fotos) {
    var no = h('div', { cls: 'ed-foto' }), atual = 0, est = fotos.map(function (u) { return { u: u, v: Object.assign({}, SITE.dados[u.chave]), blob: null, local: '' }; });
    // no celular a foto de pé vem primeiro
    if (window.innerWidth <= 760) est.sort(function (a, b) { return (b.u.usos[0].el.tagName === 'SOURCE') - (a.u.usos[0].el.tagName === 'SOURCE'); });
    var junto = true;
    function mostra(s) { var v = Object.assign({}, s.v); if (s.local) v.u = s.local; SITE.por(s.u, Object.keys(v).length ? v : undefined); }
    function desenha() {
      var s = est[atual], u = s.u, url = s.local || (s.v.u) || u.orig, x = u.usos[0], par = est.filter(function (o) { return o !== s && /^Foto do/.test(nomeFoto(o.u)) && /^Foto do/.test(nomeFoto(u)); })[0];
      var corta = !u.video && u.usos.some(function (q) { return q.el.tagName === 'IMG' && getComputedStyle(q.el).objectFit === 'cover'; }) || nomeFoto(u) === 'Foto do celular';
      var ponto = h('i', { cls: 'ed-ponto', hidden: !s.v.p }), alt = h('input', { type: 'text', maxlength: 160, value: s.v.a || (s.blob ? '' : x.alt) || '', placeholder: 'Ex.: A equipe do louvor no palco' });
      if (s.v.p) { var q = s.v.p.split(' '); ponto.style.left = q[0]; ponto.style.top = q[1]; }
      var im = u.video ? h('video', { src: url, muted: true, playsinline: true, controls: true }) : h('img', { src: url, alt: '' });
      if (corta) im.addEventListener('click', function (e) {
        var b = im.getBoundingClientRect(), px = Math.round((e.clientX - b.left) / b.width * 100), py = Math.round((e.clientY - b.top) / b.height * 100);
        s.v.p = px + '% ' + py + '%'; ponto.hidden = false; ponto.style.left = px + '%'; ponto.style.top = py + '%'; mostra(s);
      });
      alt.addEventListener('input', function () { if (alt.value.trim() && alt.value !== x.alt) s.v.a = alt.value.trim(); else delete s.v.a; });
      var marca = h('input', { type: 'checkbox', checked: junto, onchange: function () { junto = marca.checked; } });
      no.replaceChildren.apply(no, [
        est.length > 1 && h('div', { cls: 'pn-abas' }, est.map(function (o, i) { return h('button', { type: 'button', 'aria-pressed': String(i === atual), txt: nomeFoto(o.u), onclick: function () { atual = i; desenha(); } }); })),
        h('div', { cls: 'ed-previa' + (corta ? ' is-corta' : '') }, [h('div', {}, [im, ponto])]),
        corta && h('p', { cls: 'ed-dica', txt: 'Toque na foto em cima do que não pode ficar cortado (o rosto, por exemplo).' }),
        ehTipo(x.el, FUNDO) && irma(x.el, RECORTE) ? h('p', { cls: 'ed-dica', txt: 'Aqui as letras grandes passam por trás da pessoa. Com uma foto nova, as letras ficam na frente dela.' }) : null,
        botao(u.video ? 'Escolher outro vídeo' : 'Escolher outra foto', 'is-forte is-larga', function () {
          escolher(u.video ? 'video/mp4' : ACEITA).then(function (fs) {
            var f = fs[0]; if (!f) return;
            if (u.video) {
              if (f.type !== 'video/mp4') { aviso('O vídeo precisa ser MP4.', true); return; }
              if (f.size > 20 * 1048576) { aviso('O vídeo passa de 20 MB. Diminua o tamanho e tente de novo.', true); return; }
              s.blob = f; s.local = URL.createObjectURL(f); mostra(s); desenha(); return;
            }
            return prepararFoto(f).then(function (b) {
              [s].concat(par && junto ? [par] : []).forEach(function (o) { o.blob = b; o.local = URL.createObjectURL(b); o.v.p = '50% 35%'; delete o.v.a; mostra(o); });
              if (!corta) delete s.v.p;
              desenha();
            });
          }).catch(function () { aviso('Não consegui abrir essa foto. Use JPG ou PNG.', true); });
        }, 'foto'),
        par && h('label', { cls: 'ed-marca' }, [marca, h('span', { txt: 'Usar a mesma foto no computador e no celular' })]),
        !u.video && x.alt && campo('O que aparece na foto', alt, 'Lido em voz alta para quem não enxerga.'),
        (SITE.dados[u.chave] || s.blob) && botao(u.video ? 'Voltar ao vídeo original' : 'Voltar à foto original', 'is-link', function () { s.v = {}; s.blob = null; s.local = ''; mostra(s); desenha(); })
      ].filter(Boolean));
    }
    desenha();
    return { no: no, volta: function () { est.forEach(function (s) { SITE.por(s.u, SITE.dados[s.u.chave]); }); }, grava: function () {
      var feitos = []; // a mesma foto em dois lugares é enviada uma vez só
      return est.reduce(function (p, s) {
        return p.then(function (l) {
          var ja = s.blob && feitos.filter(function (f) { return f[0] === s.blob; })[0];
          return (s.blob ? (ja ? Promise.resolve(ja[1]) : enviar(s.blob)) : Promise.resolve(null)).then(function (u) {
            if (u) { s.v.u = u; feitos.push([s.blob, u]); if (s.u.usos[0].alt && !s.v.a) s.v.a = 'Foto da igreja Palavra da Vida'; }
            var v = Object.keys(s.v).length ? s.v : null;
            if (JSON.stringify(v) !== JSON.stringify(SITE.dados[s.u.chave] || null)) l.push({ chave: s.u.chave, valor: v, pagina: s.u.pag, rotulo: nomeFoto(s.u) === 'Foto' ? 'Foto (' + nomePagina(s.u.pag) + ')' : nomeFoto(s.u) });
            return l;
          });
        });
      }, Promise.resolve([]));
    } };
  }

  /* esconder, mostrar de novo e repetir */
  var SEM_COPIA = '.mc__slide, .ehc__slide, .mc *, .ehc *, .header *, .topbar *';
  function titulo(e) { var x = e.querySelector('h1, h2, h3, h4, b, .title, p'); return curto((x || e).textContent, 40); }
  function parteBloco(r, t) {
    var el = r.el, ops = [], sumiu = el.closest('.ed-sumiu'), copia = null, x = el;
    while (x && x !== document.body) { if (x._copia) { copia = x; break; } x = x.parentElement; }
    function volta() { try { sessionStorage.setItem('painel-rola', String(window.scrollY)); } catch (e) {} location.reload(); }
    if (sumiu) {
      ops.push(botao('Mostrar de novo no site', 'is-forte', function () {
        var k = SITE.blocoDe.get(sumiu); salvar([{ chave: k, valor: null }]).then(function () { sumiu.classList.remove('ed-sumiu'); fecharFolha(); aviso('Voltou a aparecer no site.'); }).catch(falhou);
      }));
      return h('div', { cls: 'ed-mais' }, [h('p', { cls: 'ed-dica', txt: 'Esta parte está escondida: só vocês veem.' })].concat(ops));
    }
    if (copia) {
      ops.push(doisToques('Apagar esta cópia', 'Toque de novo para apagar', '', function () {
        var c = copia._copia, l = ((SITE.dados[c.chave] || {}).c || []).filter(function (i) { return i !== c.id; });
        var lixo = Object.keys(SITE.dados).filter(function (k) { return k.indexOf('~' + c.id + '|') === 1; }).map(function (k) { return { chave: k, valor: null }; });
        salvar([{ chave: c.chave, valor: l.length ? { c: l } : null, pagina: html.getAttribute('data-page'), rotulo: 'Cópia de cartão' }].concat(lixo)).then(volta).catch(falhou);
      }));
      return h('div', { cls: 'ed-mais' }, ops);
    }
    function esconde(e, rot) {
      var k = SITE.blocoDe.get(e); if (!k) return;
      ops.push(doisToques(rot, 'Toque de novo para esconder', 'is-neutro', function () {
        salvar([{ chave: k, valor: { x: 1 }, pagina: k.split('|')[1], rotulo: 'Escondeu “' + titulo(e) + '”' }]).then(function () { fecharFolha(); e.classList.add('ed-sumiu'); aviso('Escondido. Só vocês veem, meio apagado.'); }).catch(falhou);
      }));
    }
    var base = t ? (t.el.closest('a, button') || t.el) : el, cartao = null, secao = el.closest('.topbar') || el.closest('.mc, .ehc') ;
    esconde(base, t ? (base.matches('a, button') ? 'Esconder este botão' : 'Esconder este texto') : 'Esconder esta foto');
    for (x = el; x && x.parentElement && !x.matches('section, .view, main, .footer, .header'); x = x.parentElement) {
      if (!x.matches('li, article, figure, div') || x === base) continue;
      var nome = x.classList[0], irm = Array.prototype.filter.call(x.parentElement.children, function (y) { return y.tagName === x.tagName && y.classList[0] === nome; });
      if (irm.length > 1 && (nome || x.tagName !== 'DIV')) { cartao = x; break; }
    }
    if (cartao) {
      esconde(cartao, cartao.matches('.mc__slide, .ehc__slide') ? 'Esconder esta foto do carrossel' : 'Esconder este cartão inteiro');
      if (!cartao.matches(SEM_COPIA) && SITE.blocoDe.get(cartao)) ops.push(botao('Repetir este cartão (para incluir mais um)', '', function () {
        var k = 'd' + SITE.blocoDe.get(cartao).slice(1), l = ((SITE.dados[k] || {}).c || []).concat(Date.now().toString(36).slice(-6) + Math.random().toString(36).slice(2, 4));
        salvar([{ chave: k, valor: { c: l }, pagina: html.getAttribute('data-page'), rotulo: 'Repetiu “' + titulo(cartao) + '”' }]).then(volta).catch(falhou);
      }, 'mais'));
    }
    if (!secao) { secao = el.closest('section, header.dhero, header.ahero'); while (secao && secao.parentElement && secao.parentElement.closest('section') && !secao.parentElement.closest('section').matches('[data-view]')) secao = secao.parentElement.closest('section'); }
    if (secao && !secao.matches('[data-view], .mc')) esconde(secao, secao.matches('.topbar') ? 'Esconder o aviso do alto' : 'Esconder esta parte inteira da página');
    return ops.length ? h('details', { cls: 'ed-mais' }, [h('summary', { txt: 'Esconder ou repetir' })].concat(ops)) : null;
  }

  /* ---------- começo ---------- */
  new MutationObserver(marcaPagina).observe(html, { attributes: true, attributeFilter: ['data-page'] });
  window.addEventListener('hashchange', function () {
    if (/^#painel(\/|$)/.test(location.hash)) { try { sessionStorage.removeItem('painel-editar'); } catch (e) {} SITE.editando = false; abrir(); return; }
    if (SITE.editando) { fecharFolha(); return; }
    modo(false);
    if (document.querySelector('.ed-sumiu')) location.reload(); // no painel as partes escondidas ainda estão na página
  });
  if (/^#painel(\/|$)/.test(location.hash)) abrir();
  else if (SITE.editando) {
    rpc('painel_eu').then(function (e) {
      if (!e) throw 'sem';
      eu = e; modo(true);
      try { var y = sessionStorage.getItem('painel-rola'); sessionStorage.removeItem('painel-rola'); if (y) setTimeout(function () { window.scrollTo({ top: +y, behavior: 'instant' }); }, 350); } catch (er) {}
    }).catch(function (e) { if (e === 'rede') { aviso('Sem internet: não dá para editar agora.', true); return; } sairDaEdicao(); });
  }
})();
