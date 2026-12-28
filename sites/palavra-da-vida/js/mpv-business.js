/* =========================================================
   MPV Business · cadastros e anúncios com liberação
   ---------------------------------------------------------
   Os cadastros de negócios e os anúncios do mural vão para o banco do
   Supabase (supabase/mpv-business.sql) e entram como "aguardando". Nada
   aparece no site sozinho: só a Pra. Luciana e o Sebastião, depois de
   entrar com e-mail e senha na página particular #area-mpv (não tem botão
   nem link no site), conseguem ver os pedidos e tocar em Liberar ou Recusar.
   O que eles liberam aparece no catálogo e no mural, junto com o que estiver
   em js/negocios.js e js/anuncios.js.

   Quem entra: os e-mails da tabela mpv_admins (no Supabase, Table Editor).
   A conta de cada um é criada em Authentication → Users → Add user.

   url e chave abaixo são públicas (a chave "publishable" só deixa fazer o
   que as regras do banco permitem). NUNCA coloque aqui a chave secret /
   service_role. Se url ou chave ficarem vazias, os formulários voltam a
   mandar os pedidos pelo WhatsApp da Pra. Luciana.
   ========================================================= */
window.MPV_BUSINESS_CFG = {
  url: 'https://eihnnqvsrnywntddsjkm.supabase.co',
  chave: 'sb_publishable_EjZi6-j6qaHOTSVYxC1F2A_ggEOKtkG',
  site: 'https://palavra-da-vida.netlify.app'
};

(function () {
  'use strict';
  var cfg = window.MPV_BUSINESS_CFG || {};
  var BASE = String(cfg.url || '').trim().replace(/\/+$/, '');
  var KEY = String(cfg.chave || '').trim();
  var SITE = String(cfg.site || '').trim().replace(/\/+$/, '');
  var LIGADO = /^https?:\/\/[^/]+/.test(BASE) && KEY.length > 20;
  var LS = 'mpv-business-sessao';
  var DIA = 864e5;

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function waLink(numero, texto) {
    return 'https://wa.me/' + numero + (texto ? '?text=' + encodeURIComponent(texto) : '');
  }
  function setMsg(box, text, erro) {
    if (!box) return;
    box.textContent = text || '';
    box.classList.toggle('is-error', !!erro);
  }
  function soDigitos(v) { return String(v || '').replace(/\D/g, ''); }
  function zap(v) {
    var n = soDigitos(v);
    if (n.length === 10 || n.length === 11) n = '55' + n;
    return n;
  }
  function corta(v, max) { v = String(v || '').trim(); return v.length > max ? v.slice(0, max) : v; }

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

  /* ---------- envio dos formulários (chamado por js/main.js) ---------- */
  var MAPA = {
    mpv_negocios: function (c) {
      var ig = String(c['Instagram'] || '').replace(/^@+/, '').replace(/[^A-Za-z0-9._]/g, '').slice(0, 30);
      return {
        nome: corta(c['Nome'], 80), negocio: corta(c['Negócio'], 80), categoria: corta(c['Categoria'], 40),
        descricao: corta(c['Descrição'], 500), whatsapp: zap(c['WhatsApp']), instagram: ig || null
      };
    },
    mpv_anuncios: function (c) {
      return {
        nome: corta(c['Nome'], 80), tipo: c['Tipo'], titulo: corta(c['Anúncio'], 60),
        descricao: corta(c['Detalhes'], 500), preco: corta(c['Valor'], 20) || null, whatsapp: zap(c['WhatsApp'])
      };
    }
  };
  function enviar(tabela, campos) {
    if (!LIGADO || !MAPA[tabela]) return Promise.reject('desligado');
    return req('/rest/v1/' + tabela, { method: 'POST', prefer: 'return=minimal', body: MAPA[tabela](campos) })
      .catch(function () { throw 'rede'; })
      .then(function (r) {
        if (r.ok) return true;
        return r.text().then(function (t) { throw /limite/.test(t) ? 'limite' : 'banco'; }, function () { throw 'banco'; });
      });
  }
  // os formulários só usam o banco quando já existe alguém que libera (e-mail na tabela
  // mpv_admins); antes disso, os pedidos continuam indo para o WhatsApp da Pra. Luciana
  window.MPV_BUSINESS = { ligado: LIGADO, pronto: false, enviar: enviar };
  if (LIGADO) {
    req('/rest/v1/rpc/mpv_pronto', { method: 'POST', body: {} })
      .then(function (r) { return r.ok ? r.json() : false; })
      .then(function (v) { window.MPV_BUSINESS.pronto = v === true; })
      .catch(function () {});
  }

  /* ---------- o que já foi liberado entra no catálogo e no mural ---------- */
  function dia(iso) {
    if (!iso) return '';
    var d = new Date(iso);
    return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
  }
  function carregarPublico() {
    if (!LIGADO) return;
    req('/rest/v1/mpv_negocios?select=id,nome,negocio,categoria,descricao,whatsapp,instagram,decidido_em&order=decidido_em.desc')
      .then(function (r) { if (!r.ok) throw r.status; return r.json(); })
      .then(function (lista) {
        if (!window.MPV_CATALOGO_JUNTAR) return;
        window.MPV_CATALOGO_JUNTAR(lista.map(function (d) {
          return { nome: d.negocio, dono: d.nome, categoria: d.categoria, tipo: d.categoria, descricao: d.descricao, whatsapp: d.whatsapp, instagram: d.instagram || '' };
        }));
      })
      .catch(function () {});
    req('/rest/v1/mpv_anuncios?select=id,codigo,nome,tipo,titulo,descricao,preco,whatsapp,decidido_em,renovado_em&order=decidido_em.desc')
      .then(function (r) { if (!r.ok) throw r.status; return r.json(); })
      .then(function (lista) {
        if (!window.MPV_MURAL_JUNTAR) return;
        window.MPV_MURAL_JUNTAR(lista.map(function (d) {
          return {
            codigo: d.codigo, tipo: d.tipo, titulo: d.titulo, preco: d.preco || '', descricao: d.descricao,
            anunciante: d.nome, whatsapp: d.whatsapp, foto: '', publicado: dia(d.decidido_em), renovado: dia(d.renovado_em)
          };
        }));
      })
      .catch(function () {});
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', carregarPublico);
  else carregarPublico();

  /* ---------- link de e-mail (convite ou "esqueci a senha"): criar a senha ---------- */
  var def = document.getElementById('definir-senha');
  var hashInicial = location.hash.slice(1);
  if (def && /(^|&)access_token=/.test(hashInicial) && /(^|&)type=(invite|recovery|signup|magiclink)/.test(hashInicial)) {
    var ps = {};
    hashInicial.split('&').forEach(function (p) { var i = p.indexOf('='); if (i > 0) ps[p.slice(0, i)] = decodeURIComponent(p.slice(i + 1)); });
    try { history.replaceState(null, '', location.pathname + location.search + '#definir-senha'); } catch (e) { location.hash = 'definir-senha'; }
    var defForm = def.querySelector('[data-def-form]');
    var defMsg = def.querySelector('[data-def-msg]');
    var defFim = def.querySelector('[data-def-fim]');
    if (ps.type === 'recovery') def.querySelector('[data-def-h]').innerHTML = 'Crie uma <em>senha nova</em>';
    def.querySelector('[data-def-sem]').hidden = true;
    defForm.hidden = false;
    defForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var s1 = defForm.elements.senha.value, s2 = defForm.elements.senha2.value;
      if (s1.length < 8) { setMsg(defMsg, 'A senha precisa ter pelo menos 8 letras ou números.', true); return; }
      if (s1 !== s2) { setMsg(defMsg, 'As duas senhas não estão iguais. Digite de novo.', true); return; }
      if (!LIGADO) { setMsg(defMsg, 'Não deu para salvar agora. Tente de novo mais tarde.', true); return; }
      var btn = defForm.querySelector('[type="submit"]');
      btn.disabled = true; setMsg(defMsg, 'Salvando…');
      req('/auth/v1/user', { method: 'PUT', token: ps.access_token, body: { password: s1 } })
        .then(function (r) {
          if (r.status === 401 || r.status === 403) throw 'link';
          if (r.status === 422) throw 'fraca';
          if (!r.ok) throw 'rede';
          // descobre para qual área a pessoa tem acesso, para mostrar o botão certo
          return Promise.all(['eh_admin_mpv', 'eh_lider_intercessao'].map(function (fn) {
            return req('/rest/v1/rpc/' + fn, { method: 'POST', token: ps.access_token, body: {} })
              .then(function (r2) { return r2.ok ? r2.json() : false; }).catch(function () { return false; });
          }));
        })
        .then(function (acessos) {
          defForm.hidden = true;
          defFim.hidden = false;
          def.querySelector('[data-def-mpv]').hidden = acessos[0] !== true;
          def.querySelector('[data-def-ore]').hidden = acessos[1] !== true;
          req('/auth/v1/logout', { method: 'POST', token: ps.access_token }).catch(function () {});
        })
        .catch(function (err) {
          setMsg(defMsg,
            err === 'link' ? 'Este link já venceu. Peça um link novo para quem cuida do site.' :
            err === 'fraca' ? 'Essa senha é muito fácil ou igual à antiga. Escolha outra.' :
            'Não deu para salvar agora. Confira a internet e tente de novo.', true);
        })
        .then(function () { btn.disabled = false; });
    });
  }

  /* ---------- área de liberação (página particular #area-mpv) ---------- */
  var area = document.getElementById('area-mpv');
  if (!area) return;
  function $(sel) { return area.querySelector(sel); }
  var hint = $('[data-adm-hint]');
  var login = $('[data-adm-login]');
  var loginMsg = $('[data-adm-login-msg]');
  var panel = $('[data-adm-panel]');
  var list = $('[data-adm-list]');
  var meta = $('[data-adm-meta]');
  var status = $('[data-adm-status]');
  var tabs = $('[data-adm-tabs]');
  var aba = 'pendente';
  var itens = [];

  function lerSessao() { try { return JSON.parse(localStorage.getItem(LS)) || null; } catch (e) { return null; } }
  function salvarSessao(s) {
    try { if (s) localStorage.setItem(LS, JSON.stringify(s)); else localStorage.removeItem(LS); } catch (e) {}
  }
  function guardar(d) {
    var s = { token: d.access_token, refresh: d.refresh_token, ate: Date.now() + ((d.expires_in || 3600) - 60) * 1000, email: (d.user && d.user.email) || '' };
    salvarSessao(s);
    return s;
  }
  function renovar(s) {
    return req('/auth/v1/token?grant_type=refresh_token', { method: 'POST', body: { refresh_token: s.refresh } })
      .then(function (r) { if (!r.ok) throw 'expirou'; return r.json(); })
      .then(function (d) { d.user = d.user || { email: s.email }; return guardar(d); })
      .catch(function (e) { salvarSessao(null); throw e === 'expirou' ? e : 'rede'; });
  }
  function sessaoValida() {
    var s = lerSessao();
    if (!s || !s.token) return Promise.reject('sem');
    return Date.now() < s.ate ? Promise.resolve(s) : renovar(s);
  }
  function comAdmin(path, o) {
    o = o || {};
    return sessaoValida().then(function (s) {
      o.token = s.token;
      return req(path, o).then(function (r) {
        if (r.status !== 401) return r;
        return renovar(s).then(function (s2) { o.token = s2.token; return req(path, o); });
      });
    });
  }

  var NAO_LIGADO = 'A área ainda não foi ligada. Enquanto isso, os pedidos chegam pelo WhatsApp da Pra. Luciana.';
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
      .then(function () { return comAdmin('/rest/v1/rpc/eh_admin_mpv', { method: 'POST', body: {} }); })
      .then(function (r) { if (!r.ok) throw 'rede'; return r.json(); })
      .then(function (eAdmin) {
        if (eAdmin !== true) { sair(true); throw 'acesso'; }
        login.reset(); setMsg(loginMsg, '');
        aba = 'pendente';
        mostrar('lista'); carregar();
        panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
      })
      .catch(function (err) {
        setMsg(loginMsg,
          err === 'senha' ? 'E-mail ou senha incorretos.' :
          err === 'acesso' ? 'Este e-mail não tem acesso à liberação do MPV Business.' :
          'Não deu para entrar agora. Confira a internet e tente de novo.', true);
      })
      .then(function () { btn.disabled = false; });
  });

  function sair(quieto) {
    var s = lerSessao();
    salvarSessao(null);
    itens = []; list.textContent = '';
    if (s && s.token && LIGADO) req('/auth/v1/logout', { method: 'POST', token: s.token }).catch(function () {});
    if (!quieto) mostrar('login');
  }
  $('[data-adm-logout]').addEventListener('click', function () { sair(false); login.elements.email.focus(); });
  $('[data-adm-refresh]').addEventListener('click', function () { carregar(); });
  tabs.addEventListener('click', function (e) {
    var b = e.target.closest('[data-adm-tab]');
    if (!b) return;
    aba = b.getAttribute('data-adm-tab'); desenhar();
  });

  // anúncio no ar: liberado e dentro dos 30 dias (contando da renovação, se tiver)
  function restaDias(it) {
    var ini = new Date(it.renovado_em || it.decidido_em).getTime();
    return Math.ceil((ini + 30 * DIA - Date.now()) / DIA);
  }
  function grupo(it) {
    if (it.status === 'pendente') return 'pendente';
    if (it.status === 'liberado' && (it.tipoItem === 'negocio' || restaDias(it) > 0)) return 'site';
    return 'fora';
  }

  function carregar() {
    status.textContent = 'Carregando…';
    var cols = '&order=criado_em.desc';
    Promise.all([
      comAdmin('/rest/v1/mpv_negocios?select=*' + cols),
      comAdmin('/rest/v1/mpv_anuncios?select=*' + cols)
    ])
      .then(function (rs) {
        if (!rs[0].ok || !rs[1].ok) throw 'rede';
        return Promise.all([rs[0].json(), rs[1].json()]);
      })
      .then(function (ds) {
        itens = ds[0].map(function (d) { d.tipoItem = 'negocio'; return d; })
          .concat(ds[1].map(function (d) { d.tipoItem = 'anuncio'; return d; }))
          .sort(function (a, b) { return new Date(b.criado_em) - new Date(a.criado_em); });
        desenhar();
      })
      .catch(function (err) {
        if (err === 'sem' || err === 'expirou') { mostrar('login', 'Sua sessão terminou. Entre de novo.'); return; }
        status.textContent = 'Não deu para carregar os pedidos. Toque em Atualizar para tentar de novo.';
      });
  }

  var VAZIO = {
    pendente: 'Nenhum pedido aguardando. Quando alguém se cadastrar ou anunciar pelo site, aparece aqui.',
    site: 'Nada liberado no site ainda.',
    fora: 'Nenhum pedido recusado ou anúncio vencido.'
  };
  var fmtData = { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' };

  function desenhar() {
    var conta = { pendente: 0, site: 0, fora: 0 };
    itens.forEach(function (it) { conta[grupo(it)]++; });
    Array.prototype.forEach.call(tabs.querySelectorAll('[data-adm-tab]'), function (b) {
      var k = b.getAttribute('data-adm-tab');
      b.setAttribute('aria-pressed', String(k === aba));
      b.querySelector('small').textContent = conta[k];
    });
    meta.textContent = conta.pendente === 0 ? 'Nenhum pedido aguardando liberação.' :
      conta.pendente === 1 ? '1 pedido aguardando a sua liberação.' : conta.pendente + ' pedidos aguardando a sua liberação.';
    var visiveis = itens.filter(function (it) { return grupo(it) === aba; });
    list.textContent = '';
    status.textContent = visiveis.length ? '' : VAZIO[aba];
    visiveis.forEach(function (it) { list.appendChild(cartao(it)); });
  }

  function mudar(it, corpo, btn, erroTxt) {
    var tabela = it.tipoItem === 'negocio' ? 'mpv_negocios' : 'mpv_anuncios';
    btn.disabled = true;
    return comAdmin('/rest/v1/' + tabela + '?id=eq.' + encodeURIComponent(it.id), { method: 'PATCH', prefer: 'return=representation', body: corpo })
      .then(function (r) { if (!r.ok) throw 'rede'; return r.json(); })
      .then(function (ds) {
        if (!ds || !ds[0]) throw 'rede';
        Object.keys(ds[0]).forEach(function (k) { it[k] = ds[0][k]; });
        desenhar();
      })
      .catch(function (err) {
        btn.disabled = false;
        if (err === 'sem' || err === 'expirou') { mostrar('login', 'Sua sessão terminou. Entre de novo.'); return; }
        status.textContent = erroTxt;
      });
  }
  function apagar(it, btn) {
    var tabela = it.tipoItem === 'negocio' ? 'mpv_negocios' : 'mpv_anuncios';
    btn.disabled = true;
    comAdmin('/rest/v1/' + tabela + '?id=eq.' + encodeURIComponent(it.id), { method: 'DELETE' })
      .then(function (r) { if (!r.ok) throw 'rede'; itens.splice(itens.indexOf(it), 1); desenhar(); })
      .catch(function () { btn.disabled = false; status.textContent = 'Não deu para apagar. Tente de novo.'; });
  }
  // botões que pedem dois toques (para não recusar ou apagar sem querer)
  function doisToques(texto, confirma, cls, acao) {
    var b = el('button', 'oitem__btn ' + (cls || 'oitem__btn--del'), texto);
    var timer = null;
    b.type = 'button';
    b.addEventListener('click', function () {
      if (!b.classList.contains('is-armed')) {
        b.classList.add('is-armed'); b.textContent = confirma;
        timer = setTimeout(function () { b.classList.remove('is-armed'); b.textContent = texto; }, 4000);
        return;
      }
      clearTimeout(timer); acao(b);
    });
    return b;
  }

  function cartao(it) {
    var neg = it.tipoItem === 'negocio';
    var g = grupo(it);
    var li = el('li', 'oitem aitem' + (g === 'fora' ? ' is-orado' : ''));
    var top = el('div', 'oitem__top');
    // pedidos de teste (coluna "teste" no banco) nunca aparecem no site, nem liberados
    top.appendChild(el('span', 'aitem__kind', (it.teste ? 'Teste (não vai para o site) · ' : '') +
      (neg ? 'Negócio · ' + it.categoria : 'Anúncio · ' + it.tipo + ' · ' + it.codigo)));
    top.appendChild(el('span', 'oitem__when', 'Pedido em ' + new Date(it.criado_em).toLocaleString('pt-BR', fmtData)));
    li.appendChild(top);
    li.appendChild(el('h3', 'aitem__title', neg ? it.negocio : it.titulo));
    var info = el('p', 'aitem__info');
    info.appendChild(el('span', '', (neg ? 'Dono(a): ' : 'Anunciante: ') + it.nome));
    if (!neg) info.appendChild(el('span', '', it.preco ? 'Valor: ' + it.preco : (it.tipo === 'Doo' ? 'Doação' : 'Valor a combinar')));
    var num = soDigitos(it.whatsapp);
    var loc = num.slice(4), fone = num.length >= 12 ? '(' + num.slice(2, 4) + ') ' + loc.slice(0, loc.length - 4) + '-' + loc.slice(-4) : num;
    info.appendChild(el('span', '', 'WhatsApp: ' + fone));
    if (neg && it.instagram) info.appendChild(el('span', '', 'Instagram: @' + it.instagram));
    li.appendChild(info);
    li.appendChild(el('p', 'oitem__txt', it.descricao));
    if (it.status !== 'pendente' && it.decidido_em) {
      var quem = it.decidido_por ? ' por ' + it.decidido_por : '';
      var sit = it.status === 'liberado'
        ? (neg ? 'Liberado' : (g === 'site' ? 'No mural · sai em ' + restaDias(it) + (restaDias(it) === 1 ? ' dia' : ' dias') : 'Saiu do mural (30 dias acabaram)'))
        : 'Recusado';
      li.appendChild(el('p', 'aitem__sit', sit + ' · ' + new Date(it.decidido_em).toLocaleDateString('pt-BR') + quem));
    }

    var acts = el('div', 'oitem__acts');
    var erro = 'Não deu para salvar. Confira a internet e tente de novo.';
    if (it.status !== 'liberado') {
      var lib = el('button', 'oitem__btn oitem__btn--ok', it.status === 'recusado' ? 'Liberar mesmo assim' : 'Liberar');
      lib.type = 'button';
      lib.addEventListener('click', function () { mudar(it, { status: 'liberado' }, lib, erro); });
      acts.appendChild(lib);
    }
    if (it.status === 'pendente') {
      acts.appendChild(doisToques('Recusar', 'Toque de novo para recusar', '', function (b) { mudar(it, { status: 'recusado' }, b, erro); }));
    }
    if (g === 'site') {
      acts.appendChild(doisToques('Tirar do site', 'Toque de novo para tirar', '', function (b) { mudar(it, { status: 'recusado' }, b, erro); }));
    }
    if (!neg && it.status === 'liberado' && !it.renovado_em) {
      var ren = el('button', 'oitem__btn', 'Renovar por mais 30 dias');
      ren.type = 'button';
      ren.addEventListener('click', function () { mudar(it, { renovado_em: new Date().toISOString() }, ren, erro); });
      acts.appendChild(ren);
    }
    if (it.status === 'recusado' || g === 'fora') {
      acts.appendChild(doisToques('Apagar de vez', 'Toque de novo para apagar', '', function (b) { apagar(it, b); }));
    }
    if (num.length >= 12) {
      var texto = it.status === 'liberado' && g === 'site'
        ? (neg
          ? 'Olá, ' + it.nome + '! O seu negócio "' + it.negocio + '" já está no catálogo do MPV Business da Palavra da Vida: ' + SITE + '/#business'
          : 'Olá, ' + it.nome + '! O seu anúncio "' + it.titulo + '" já está no Mural do MPV Business da Palavra da Vida por 30 dias: ' + SITE + '/#anuncios')
        : 'Olá, ' + it.nome + '! Aqui é do MPV Business da Palavra da Vida, sobre o seu ' + (neg ? 'cadastro "' + it.negocio + '"' : 'anúncio "' + it.titulo + '"') + '.';
      var wa = el('a', 'oitem__wa', it.status === 'liberado' && g === 'site' ? 'Avisar no WhatsApp' : 'Falar no WhatsApp');
      wa.href = waLink(num, texto); wa.target = '_blank'; wa.rel = 'noopener';
      acts.appendChild(wa);
    }
    li.appendChild(acts);
    return li;
  }

  /* ---------- trocar a senha (dentro da área) ---------- */
  var senhaForm = $('[data-senha-form]');
  var senhaMsg = $('[data-senha-msg]');
  senhaForm.addEventListener('submit', function (e) {
    e.preventDefault();
    var s1 = senhaForm.elements.senha.value, s2 = senhaForm.elements.senha2.value;
    if (s1.length < 8) { setMsg(senhaMsg, 'A senha precisa ter pelo menos 8 letras ou números.', true); return; }
    if (s1 !== s2) { setMsg(senhaMsg, 'As duas senhas não estão iguais. Digite de novo.', true); return; }
    var btn = senhaForm.querySelector('[type="submit"]');
    btn.disabled = true; setMsg(senhaMsg, 'Salvando…');
    comAdmin('/auth/v1/user', { method: 'PUT', body: { password: s1 } })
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
  if (LIGADO && lerSessao()) { mostrar('lista'); if (location.hash === '#area-mpv') carregar(); }
  else mostrar('login');
  window.addEventListener('hashchange', function () {
    if (location.hash === '#area-mpv' && !panel.hidden) carregar();
  });
})();
