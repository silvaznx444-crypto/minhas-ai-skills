/* =========================================================
   MPV Business · cadastros e anúncios com liberação
   ---------------------------------------------------------
   Os cadastros de negócios e os anúncios do mural vão para o banco do
   Supabase (supabase/mpv-business.sql) e entram como "aguardando". Nada
   aparece no site sozinho: os pastores veem os pedidos no painel (#painel,
   Negócios) e tocam em Liberar ou Recusar. O que eles liberam aparece no
   catálogo e no mural, junto com o que estiver em js/negocios.js e
   js/anuncios.js.

   O endereço e a chave do banco ficam no <head> do index.html (SITE_BANCO).
   São públicos: a chave "publishable" só deixa fazer o que as regras do banco
   permitem. NUNCA coloque lá a chave secret / service_role. Sem eles, os
   formulários mandam os pedidos pelo WhatsApp da Pra. Luciana.
   ========================================================= */
(function () {
  'use strict';
  var cfg = window.SITE_BANCO || {};
  var BASE = String(cfg.url || '').trim().replace(/\/+$/, '');
  var KEY = String(cfg.chave || '').trim();
  var LIGADO = /^https?:\/\/[^/]+/.test(BASE) && KEY.length > 20;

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
  // os formulários só usam o banco quando já existe um pastor com conta no painel;
  // antes disso, os pedidos continuam indo para o WhatsApp da Pra. Luciana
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
})();
