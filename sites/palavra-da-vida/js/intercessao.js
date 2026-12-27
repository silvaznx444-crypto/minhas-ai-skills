/* =========================================================
   Ministério de Intercessão · pedidos de oração
   ---------------------------------------------------------
   Os pedidos NÃO ficam no site: vão para um banco de dados no Supabase
   (gratuito). Qualquer pessoa só consegue ENVIAR um pedido; só a Ariadna,
   depois de entrar com e-mail e senha na página particular #area-ariadna
   (não tem botão nem link no site), consegue LER os pedidos da semana.
   Toda segunda-feira à 0h a lista recomeça (veja supabase/intercessao.sql).

   Já está ligado ao projeto "Palavra da vida" do Supabase. Para dar acesso
   (passo a passo no README): coloque o e-mail da líder na tabela
   intercessao_lideres e crie a conta dela em Authentication → Users.
   NUNCA cole aqui a chave service_role / secret.
   Enquanto url e chave estiverem vazias, o formulário manda o pedido
   direto para o WhatsApp da Ariadna (só ela recebe).
   ========================================================= */
window.MPV_INTERCESSAO = {
  url: 'https://eihnnqvsrnywntddsjkm.supabase.co',
  chave: 'sb_publishable_EjZi6-j6qaHOTSVYxC1F2A_ggEOKtkG',   // chave pública (publishable)
  whatsappLider: '556492190050'
};

(function () {
  'use strict';
  var page = document.getElementById('intercessao');
  var area = document.getElementById('area-ariadna');
  if (!page || !area) return;

  var cfg = window.MPV_INTERCESSAO || {};
  var BASE = String(cfg.url || '').trim().replace(/\/+$/, '');
  var KEY = String(cfg.chave || '').trim();
  var LIGADO = /^https?:\/\/[^/]+/.test(BASE) && KEY.length > 20;
  var TABELA = '/rest/v1/pedidos_oracao';
  var LS = 'mpv-intercessao-sessao';
  var MAX = 1500;

  function $(sel) { return page.querySelector(sel) || area.querySelector(sel); }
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

  // banco ainda não ligado: o pedido vai direto para o WhatsApp da Ariadna (só ela recebe)
  function semBanco(nome, contato, pedido) {
    var url = waLink(cfg.whatsappLider || '556492190050',
      'Olá, Ariadna! Tenho um pedido de oração' + (nome ? ' (' + nome + ')' : '') + ':\n\n' + pedido +
      (contato ? '\n\nMeu WhatsApp: ' + contato : ''));
    var w = window.open(url, '_blank', 'noopener');
    setMsg(msg, 'Abrimos o WhatsApp da Ariadna com o seu pedido. É só tocar em enviar: só ela recebe.');
    var a = el('a', 'pill pill--red', w ? 'Abrir o WhatsApp de novo' : 'Abrir o WhatsApp');
    a.href = url; a.target = '_blank'; a.rel = 'noopener';
    msg.appendChild(el('br')); msg.appendChild(a);
  }
  // enquanto a Ariadna não tiver acesso ao banco (o e-mail dela na lista intercessao_lideres),
  // os pedidos continuam indo para o WhatsApp dela; quando tiver, passam a ir para o banco sozinhos
  var PRONTA = false;
  var textoBotao = send.textContent;
  var nota = el('p', 'oform__nota', 'O seu pedido vai direto para o WhatsApp da Ariadna. Só ela lê.');
  send.parentNode.insertBefore(nota, send.nextSibling);
  send.textContent = 'Enviar para a Ariadna';
  if (LIGADO) {
    req('/rest/v1/rpc/intercessao_pronta', { method: 'POST', body: {} })
      .then(function (r) { return r.ok ? r.json() : false; })
      .then(function (v) {
        if (v !== true) return;
        PRONTA = true; nota.remove(); send.textContent = textoBotao;
      })
      .catch(function () {});
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var nome = form.elements.nome.value.trim().slice(0, 80);
    var contato = form.elements.contato.value.trim().slice(0, 20);
    var pedido = txt.value.trim().slice(0, MAX);
    if (form.elements.site.value) { form.reset(); mostrarOk(); return; } // robô preencheu o campo escondido
    if (pedido.length < 3) { setMsg(msg, 'Escreva o seu pedido de oração.', true); txt.focus(); return; }
    if (!PRONTA) { semBanco(nome, contato, pedido); return; }
    send.disabled = true; setMsg(msg, 'Enviando…');
    req(TABELA, { method: 'POST', prefer: 'return=minimal', body: { nome: nome || null, contato: contato || null, pedido: pedido } })
      .then(function (r) { if (!r.ok) throw r.status; form.reset(); count.textContent = '0 / ' + MAX; mostrarOk(); })
      .catch(function () { setMsg(msg, 'Não deu para enviar agora. Confira a internet e tente de novo.', true); })
      .then(function () { send.disabled = false; });
  });

  /* ---------- área da Ariadna (página particular #area-ariadna) ---------- */
  var hint = $('[data-ore-hint]');
  var login = $('[data-ore-login]');
  var loginMsg = $('[data-ore-login-msg]');
  var panel = $('[data-ore-panel]');
  var list = $('[data-ore-list]');
  var meta = $('[data-ore-meta]');
  var status = $('[data-ore-status]');

  var NAO_LIGADO = 'A área ainda não foi ligada. Enquanto isso, os pedidos de oração chegam direto no seu WhatsApp.';
  function mostrar(qual, aviso) {
    login.hidden = qual !== 'login';
    panel.hidden = qual !== 'lista';
    hint.hidden = qual === 'lista';
    if (qual === 'login') setMsg(loginMsg, aviso || (LIGADO ? '' : NAO_LIGADO), !!aviso);
  }

  login.addEventListener('submit', function (e) {
    e.preventDefault();
    if (!LIGADO) { setMsg(loginMsg, NAO_LIGADO); return; }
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
    if (!quieto) mostrar('login');
  }
  $('[data-ore-logout]').addEventListener('click', function () { sair(false); login.elements.email.focus(); });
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

  /* ---------- trocar a senha (dentro da área) ---------- */
  var senhaForm = $('[data-ore-senha]');
  var senhaMsg = $('[data-ore-senha-msg]');
  if (senhaForm) senhaForm.addEventListener('submit', function (e) {
    e.preventDefault();
    var s1 = senhaForm.elements.senha.value, s2 = senhaForm.elements.senha2.value;
    if (s1.length < 8) { setMsg(senhaMsg, 'A senha precisa ter pelo menos 8 letras ou números.', true); return; }
    if (s1 !== s2) { setMsg(senhaMsg, 'As duas senhas não estão iguais. Digite de novo.', true); return; }
    var btn = senhaForm.querySelector('[type="submit"]');
    btn.disabled = true; setMsg(senhaMsg, 'Salvando…');
    comLider('/auth/v1/user', { method: 'PUT', body: { password: s1 } })
      .then(function (r) {
        if (r.status === 422) throw 'fraca';
        if (!r.ok) throw 'rede';
        senhaForm.reset(); setMsg(senhaMsg, 'Pronto! A sua senha nova já vale na próxima vez que entrar.');
      })
      .catch(function (err) {
        if (err === 'sem' || err === 'expirou') { mostrar('login', 'Sua sessão terminou. Entre de novo.'); return; }
        setMsg(senhaMsg, err === 'fraca' ? 'Essa senha é muito fácil ou igual à antiga. Escolha outra.' : 'Não deu para salvar agora. Tente de novo.', true);
      })
      .then(function () { btn.disabled = false; });
  });

  // já entrou antes neste aparelho: a página particular abre direto na lista
  if (LIGADO && lerSessao()) { mostrar('lista'); if (location.hash === '#area-ariadna') carregar(); }
  else mostrar('login');
  // ao abrir a página particular, atualiza a lista
  window.addEventListener('hashchange', function () {
    if (location.hash === '#area-ariadna' && !panel.hidden) carregar();
  });
})();
