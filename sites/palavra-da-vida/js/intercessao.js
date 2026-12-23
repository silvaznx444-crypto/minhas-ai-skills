/* =========================================================
   Ministério de Intercessão · pedidos de oração
   ---------------------------------------------------------
   Os pedidos NÃO ficam no site: vão para um banco de dados no Supabase
   (gratuito). Qualquer pessoa só consegue ENVIAR um pedido; só a líder,
   depois de entrar com e-mail e senha na "Área da líder" (fim da página
   ou o link #lider-intercessao), consegue LER os pedidos da semana.
   Toda segunda-feira à 0h a lista recomeça (veja supabase/intercessao.sql).

   Para ligar (passo a passo no README):
   1. crie um projeto em supabase.com e rode supabase/intercessao.sql no
      SQL Editor, com o e-mail da líder no lugar indicado;
   2. em Authentication → Users, crie o usuário da líder (e-mail e senha);
   3. em Project Settings → API, copie a Project URL e a chave pública
      (anon / publishable) e cole abaixo.
      NUNCA cole aqui a chave service_role / secret.
   Enquanto url e chave estiverem vazias, o formulário oferece mandar o
   pedido direto para o WhatsApp da líder.
   ========================================================= */
window.MPV_INTERCESSAO = {
  url: '',     // ex.: 'https://abcdefghijkl.supabase.co'
  chave: '',   // chave pública anon / publishable
  whatsappLider: '556492190050'
};

(function () {
  'use strict';
  var page = document.getElementById('intercessao');
  if (!page) return;

  var cfg = window.MPV_INTERCESSAO || {};
  var BASE = String(cfg.url || '').trim().replace(/\/+$/, '');
  var KEY = String(cfg.chave || '').trim();
  var LIGADO = /^https?:\/\/[^/]+/.test(BASE) && KEY.length > 20;
  var TABELA = '/rest/v1/pedidos_oracao';
  var LS = 'mpv-intercessao-sessao';
  var MAX = 1500;

  function $(sel) { return page.querySelector(sel); }
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function waLink(numero, texto) {
    return 'https://wa.me/' + numero + (texto ? '?text=' + encodeURIComponent(texto) : '');
  }

  /* ---------- conversa com o Supabase (sem biblioteca, só fetch) ---------- */
  function req(path, o) {
    o = o || {};
    var h = { apikey: KEY };
    if (o.token) h.Authorization = 'Bearer ' + o.token;
    if (o.body !== undefined) h['Content-Type'] = 'application/json';
    if (o.prefer) h.Prefer = o.prefer;
    return fetch(BASE + path, {
      method: o.method || 'GET', headers: h,
      body: o.body !== undefined ? JSON.stringify(o.body) : undefined
    });
  }

  // sessão da líder guardada só neste aparelho
  function lerSessao() { try { return JSON.parse(localStorage.getItem(LS)) || null; } catch (e) { return null; } }
  function salvarSessao(s) {
    try { if (s) localStorage.setItem(LS, JSON.stringify(s)); else localStorage.removeItem(LS); } catch (e) {}
  }
  function guardar(d) {
    var s = {
      token: d.access_token, refresh: d.refresh_token,
      ate: Date.now() + ((d.expires_in || 3600) - 60) * 1000,
      email: (d.user && d.user.email) || ''
    };
    salvarSessao(s);
    return s;
  }
  function renovar(s) {
    return req('/auth/v1/token?grant_type=refresh_token', { method: 'POST', body: { refresh_token: s.refresh } })
      .then(function (r) { if (!r.ok) throw 'expirou'; return r.json(); })
      .then(guardar)
      .catch(function (e) { salvarSessao(null); throw e === 'expirou' ? e : 'rede'; });
  }
  function sessaoValida() {
    var s = lerSessao();
    if (!s || !s.token) return Promise.reject('sem');
    return Date.now() < s.ate ? Promise.resolve(s) : renovar(s);
  }
  // pedido autenticado; se o acesso venceu no meio do caminho, renova e tenta de novo
  function comLider(path, o) {
    o = o || {};
    return sessaoValida().then(function (s) {
      o.token = s.token;
      return req(path, o).then(function (r) {
        if (r.status !== 401) return r;
        return renovar(s).then(function (s2) { o.token = s2.token; return req(path, o); });
      });
    });
  }

  /* ---------- formulário público ---------- */
  var form = $('[data-ore-form]');
  var ok = $('[data-ore-ok]');
  var msg = $('[data-ore-msg]');
  var txt = form.elements.pedido;
  var count = $('[data-ore-count]');
  var send = form.querySelector('[type="submit"]');

  function setMsg(box, text, erro) {
    box.textContent = text || '';
    box.classList.toggle('is-error', !!erro);
  }
  txt.addEventListener('input', function () { count.textContent = txt.value.length + ' / ' + MAX; });

  function mostrarOk() {
    form.hidden = true; ok.hidden = false; setMsg(msg, '');
    ok.focus({ preventScroll: true });
  }
  $('[data-ore-again]').addEventListener('click', function () {
    ok.hidden = true; form.hidden = false; form.reset(); count.textContent = '0 / ' + MAX;
    txt.focus();
  });

  // banco ainda não ligado: oferece mandar direto para a líder
  function semBanco(nome, pedido) {
    setMsg(msg, 'O envio pelo site ainda está sendo ligado. Por enquanto, você pode mandar o seu pedido direto para a líder pelo WhatsApp.');
    var a = el('a', 'pill pill--red', 'Mandar pelo WhatsApp');
    a.href = waLink(cfg.whatsappLider || '556492190050',
      'Olá, Ariadna! Tenho um pedido de oração' + (nome ? ' (' + nome + ')' : '') + ':\n\n' + pedido);
    a.target = '_blank'; a.rel = 'noopener';
    msg.appendChild(el('br')); msg.appendChild(a);
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var nome = form.elements.nome.value.trim().slice(0, 80);
    var contato = form.elements.contato.value.trim().slice(0, 20);
    var pedido = txt.value.trim().slice(0, MAX);
    if (form.elements.site.value) { form.reset(); mostrarOk(); return; } // robô preencheu o campo escondido
    if (pedido.length < 3) { setMsg(msg, 'Escreva o seu pedido de oração.', true); txt.focus(); return; }
    if (!LIGADO) { semBanco(nome, pedido); return; }
    send.disabled = true; setMsg(msg, 'Enviando…');
    req(TABELA, { method: 'POST', prefer: 'return=minimal', body: { nome: nome || null, contato: contato || null, pedido: pedido } })
      .then(function (r) { if (!r.ok) throw r.status; form.reset(); count.textContent = '0 / ' + MAX; mostrarOk(); })
      .catch(function () { setMsg(msg, 'Não deu para enviar agora. Confira a internet e tente de novo.', true); })
      .then(function () { send.disabled = false; });
  });

  /* ---------- área da líder ---------- */
  var openBtn = $('[data-ore-open]');
  var login = $('[data-ore-login]');
  var loginMsg = $('[data-ore-login-msg]');
  var panel = $('[data-ore-panel]');
  var list = $('[data-ore-list]');
  var meta = $('[data-ore-meta]');
  var status = $('[data-ore-status]');

  function mostrar(qual, aviso) {
    login.hidden = qual !== 'login';
    panel.hidden = qual !== 'lista';
    openBtn.hidden = qual === 'lista';
    openBtn.setAttribute('aria-expanded', String(qual === 'login'));
    if (qual === 'login') setMsg(loginMsg, aviso || '', !!aviso);
  }

  openBtn.addEventListener('click', function () {
    if (!login.hidden) { mostrar('nada'); return; }
    mostrar('login');
    if (!LIGADO) setMsg(loginMsg, 'A área da líder ainda está sendo configurada.');
    login.elements.email.focus();
  });

  login.addEventListener('submit', function (e) {
    e.preventDefault();
    if (!LIGADO) { setMsg(loginMsg, 'A área da líder ainda está sendo configurada.'); return; }
    var email = login.elements.email.value.trim(), senha = login.elements.senha.value;
    if (!email || !senha) { setMsg(loginMsg, 'Preencha o e-mail e a senha.', true); return; }
    var btn = login.querySelector('[type="submit"]');
    btn.disabled = true; setMsg(loginMsg, 'Entrando…');
    req('/auth/v1/token?grant_type=password', { method: 'POST', body: { email: email, password: senha } })
      .then(function (r) {
        if (r.status === 400 || r.status === 401) throw 'senha';
        if (!r.ok) throw 'rede';
        return r.json();
      })
      .then(guardar)
      .then(function () { return comLider('/rest/v1/rpc/eh_lider_intercessao', { method: 'POST', body: {} }); })
      .then(function (r) { if (!r.ok) throw 'rede'; return r.json(); })
      .then(function (eLider) {
        if (eLider !== true) { sair(true); throw 'acesso'; }
        login.reset(); setMsg(loginMsg, '');
        mostrar('lista'); carregar();
        panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
      })
      .catch(function (err) {
        setMsg(loginMsg,
          err === 'senha' ? 'E-mail ou senha incorretos.' :
          err === 'acesso' ? 'Este e-mail não tem acesso aos pedidos de oração.' :
          'Não deu para entrar agora. Confira a internet e tente de novo.', true);
      })
      .then(function () { btn.disabled = false; });
  });

  function sair(quieto) {
    var s = lerSessao();
    salvarSessao(null);
    list.textContent = '';
    if (s && s.token && LIGADO) req('/auth/v1/logout', { method: 'POST', token: s.token }).catch(function () {});
    if (!quieto) mostrar('nada');
  }
  $('[data-ore-logout]').addEventListener('click', function () { sair(false); openBtn.focus(); });
  $('[data-ore-refresh]').addEventListener('click', function () { carregar(); });

  // segunda-feira desta semana, à 0h no horário do aparelho
  function inicioSemana() {
    var d = new Date(); d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - (d.getDay() + 6) % 7);
    return d;
  }
  var fmtData = { weekday: 'short', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' };

  function carregar() {
    var desde = inicioSemana();
    status.textContent = 'Carregando os pedidos…';
    comLider(TABELA + '?select=id,criado_em,nome,contato,pedido,orado&criado_em=gte.' +
             encodeURIComponent(desde.toISOString()) + '&order=criado_em.desc')
      .then(function (r) { if (!r.ok) throw 'rede'; return r.json(); })
      .then(function (itens) { desenhar(itens, desde); })
      .catch(function (err) {
        if (err === 'sem' || err === 'expirou') { mostrar('login', 'Sua sessão terminou. Entre de novo.'); return; }
        status.textContent = 'Não deu para carregar os pedidos. Toque em Atualizar para tentar de novo.';
      });
  }

  function contar(itens, desde) {
    var orados = itens.filter(function (i) { return i.orado; }).length;
    var dia = desde.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
    meta.textContent = (itens.length === 1 ? '1 pedido' : itens.length + ' pedidos') +
      ' desde segunda, ' + dia + (itens.length ? ' · ' + orados + ' com oração feita' : '');
  }

  function desenhar(itens, desde) {
    list.textContent = '';
    status.textContent = itens.length ? '' : 'Nenhum pedido de oração nesta semana ainda.';
    contar(itens, desde);
    itens.forEach(function (it) {
      var li = el('li', 'oitem' + (it.orado ? ' is-orado' : ''));
      var top = el('div', 'oitem__top');
      top.appendChild(el('span', 'oitem__who', it.nome || 'Sem nome'));
      top.appendChild(el('span', 'oitem__when', new Date(it.criado_em).toLocaleString('pt-BR', fmtData)));
      li.appendChild(top);
      li.appendChild(el('p', 'oitem__txt', it.pedido));

      var acts = el('div', 'oitem__acts');
      var orei = el('button', 'oitem__btn', it.orado ? 'Oração feita' : 'Marcar oração feita');
      orei.type = 'button'; orei.setAttribute('aria-pressed', String(!!it.orado));
      orei.addEventListener('click', function () {
        var novo = !it.orado; orei.disabled = true;
        comLider(TABELA + '?id=eq.' + encodeURIComponent(it.id), { method: 'PATCH', prefer: 'return=minimal', body: { orado: novo } })
          .then(function (r) {
            if (!r.ok) throw 'rede';
            it.orado = novo; li.classList.toggle('is-orado', novo);
            orei.textContent = novo ? 'Oração feita' : 'Marcar oração feita';
            orei.setAttribute('aria-pressed', String(novo));
            contar(itens, desde);
          })
          .catch(function () { status.textContent = 'Não deu para salvar. Tente de novo.'; })
          .then(function () { orei.disabled = false; });
      });
      acts.appendChild(orei);

      // apagar em dois toques, para não apagar sem querer
      var del = el('button', 'oitem__btn oitem__btn--del', 'Apagar');
      var timer = null;
      del.type = 'button';
      del.addEventListener('click', function () {
        if (!del.classList.contains('is-armed')) {
          del.classList.add('is-armed'); del.textContent = 'Toque de novo para apagar';
          timer = setTimeout(function () { del.classList.remove('is-armed'); del.textContent = 'Apagar'; }, 4000);
          return;
        }
        clearTimeout(timer); del.disabled = true;
        comLider(TABELA + '?id=eq.' + encodeURIComponent(it.id), { method: 'DELETE' })
          .then(function (r) {
            if (!r.ok) throw 'rede';
            itens.splice(itens.indexOf(it), 1); li.remove(); contar(itens, desde);
            if (!itens.length) status.textContent = 'Nenhum pedido de oração nesta semana ainda.';
          })
          .catch(function () { del.disabled = false; status.textContent = 'Não deu para apagar. Tente de novo.'; });
      });
      acts.appendChild(del);

      // quem deixou o WhatsApp pode ser chamado direto
      var num = String(it.contato || '').replace(/\D/g, '');
      if (num.length >= 10) {
        if (num.length <= 11) num = '55' + num;
        var wa = el('a', 'oitem__wa', 'Chamar no WhatsApp');
        wa.href = waLink(num, 'Olá' + (it.nome ? ', ' + it.nome : '') + '! Aqui é a Ariadna, do Ministério de Intercessão da Palavra da Vida.');
        wa.target = '_blank'; wa.rel = 'noopener';
        acts.appendChild(wa);
      } else if (it.contato) {
        acts.appendChild(el('span', 'oitem__when', 'Contato: ' + it.contato));
      }
      li.appendChild(acts);
      list.appendChild(li);
    });
  }

  // já entrou antes neste aparelho: mostra a lista direto
  if (LIGADO && lerSessao()) { mostrar('lista'); carregar(); }
  else mostrar('nada');

  // link direto para a líder: ...#lider-intercessao abre o login
  function pelaHash() {
    if (location.hash === '#lider-intercessao' && panel.hidden && login.hidden) {
      mostrar('login');
      if (!LIGADO) setMsg(loginMsg, 'A área da líder ainda está sendo configurada.');
    }
  }
  window.addEventListener('hashchange', pelaHash);
  pelaHash();
})();
