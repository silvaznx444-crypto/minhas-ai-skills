/* Lista telefônica (#telefones): telefones úteis de Santa Helena de Goiás.
   Os contatos vêm de guia/contatos.csv (separado por ponto e vírgula, primeira linha com os títulos).
   Caminho na página, sempre com o botão "Voltar" (e o voltar do celular também funciona):
     #telefones                  → as áreas (Saúde, Alimentação...)
     #telefones/saude            → os tipos da área (Farmácias, Dentistas...)
     #telefones/saude/farmacias  → os contatos daquele tipo
   A busca mostra os contatos na hora, enquanto a pessoa digita.
   Nomes, ícones, cores e a descrição de cada área ficam em AREAS, logo abaixo. */
(function () {
  'use strict';
  var page = document.getElementById('telefones');
  if (!page) return;
  var corpo = page.querySelector('[data-guia-body]');
  var campo = page.querySelector('[data-guia-q]');
  var limpar = page.querySelector('[data-guia-clear]');
  var form = page.querySelector('[data-guia-form]');
  var ARQUIVO = 'guia/contatos.csv';
  var POR_VEZ = 20;

  // a chave é a coluna "grupo" do CSV; "nome" é como aparece na tela
  var AREAS = {
    'Emergência e segurança': { nome: 'Emergência e polícia', ico: 'siren', bg: '#ffe3de', fg: '#a3261e', desc: 'SAMU, bombeiros, polícia e delegacia' },
    'Saúde': { nome: 'Saúde', ico: 'heart-pulse', bg: '#fde4e6', fg: '#a8323f', desc: 'Farmácias, postos de saúde, hospitais, médicos e dentistas' },
    'Serviços ao cidadão': { nome: 'Serviços públicos', ico: 'landmark', bg: '#ddf0f4', fg: '#16687a', desc: 'Água, luz, prefeitura, cartórios, Detran e funerárias' },
    'Alimentação': { nome: 'Alimentação', ico: 'utensils', bg: '#fde3d6', fg: '#a4461d', desc: 'Mercados, padarias, açougues, lanches e pizzarias' },
    'Casa e manutenção': { nome: 'Casa e consertos', ico: 'house', bg: '#dcf0e7', fg: '#0f6249', desc: 'Eletricista, encanador, chaveiro, pedreiro e materiais' },
    'Transporte e veículos': { nome: 'Transporte e carros', ico: 'car-front', bg: '#e0ebfd', fg: '#2c5797', desc: 'Táxi, mototáxi, rodoviária, oficinas e borracharias' },
    'Comércio e serviços': { nome: 'Lojas e serviços', ico: 'store', bg: '#fdecd0', fg: '#8a4b08', desc: 'Gás, roupas, óticas, celulares, salões e advogados' },
    'Apoio social': { nome: 'Apoio social', ico: 'hand-heart', bg: '#fbe2ef', fg: '#a02f65', desc: 'CRAS, Conselho Tutelar, lar dos idosos e cuidadores' },
    'Educação': { nome: 'Escolas e cursos', ico: 'graduation-cap', bg: '#ece4fd', fg: '#62449e', desc: 'Escolas, creches, faculdades e autoescolas' },
    'Animais': { nome: 'Animais', ico: 'paw-print', bg: '#f1e8d8', fg: '#765222', desc: 'Veterinários e pet shops' }
  };
  var ORDEM = ['Emergência e segurança', 'Saúde', 'Serviços ao cidadão', 'Alimentação', 'Casa e manutenção',
    'Transporte e veículos', 'Comércio e serviços', 'Apoio social', 'Educação', 'Animais'];
  // palavras que as pessoas usam para procurar cada tipo
  var SINONIMOS = {
    'Farmácias': 'farmacia drogaria remedio remedios',
    'Unidades básicas de saúde': 'posto de saude postinho ubs psf usf',
    'Hospitais': 'hospital internacao',
    'Pronto atendimento': 'upa pronto socorro urgencia',
    'Clínicas médicas': 'medico medica clinica consulta',
    'Cardiologia': 'cardiologista coracao medico',
    'Oftalmologia': 'oftalmologista olhos vista oculista medico',
    'Dermatologia': 'dermatologista pele medico',
    'Psiquiatria': 'psiquiatra medico',
    'Ortopedia': 'ortopedista ossos medico',
    'Psicologia': 'psicologo psicologa terapia',
    'Psicoterapia': 'psicologo terapia',
    'Nutrição': 'nutricionista dieta',
    'Fisioterapia': 'fisioterapeuta pilates',
    'Dentistas': 'dentista odontologia dente',
    'Laboratórios': 'exame exames sangue',
    'Vacinação': 'vacina',
    'Emergências': 'socorro ambulancia',
    'Segurança pública': 'policia delegacia bombeiro',
    'Limpeza residencial': 'faxineira diarista faxina',
    'Encanadores': 'encanador vazamento cano',
    'Eletricistas': 'eletricista luz energia',
    'Chaveiros': 'chaveiro chave',
    'Gás e bebidas': 'gas botijao agua',
    'Supermercados': 'mercado supermercado compras',
    'Táxi e transporte de passageiros': 'taxi mototaxi moto taxi corrida',
    'Rodoviária e viagens': 'onibus rodoviaria viagem passagem',
    'Oficinas mecânicas': 'mecanico oficina carro',
    'Guinchos e socorro': 'guincho reboque',
    'Funerárias e velórios': 'funeraria velorio',
    'Serviços públicos': 'agua luz energia esgoto prefeitura',
    'Pet shops e veterinários': 'veterinario cachorro gato racao',
    'Veterinários': 'veterinario cachorro gato',
    'Assistência social': 'cras ajuda beneficio',
    'Óticas': 'oculos otica',
    'Cabeleireiros e salões': 'cabelo salao cabeleireira',
    'Barbearias': 'barbeiro cabelo',
    'Celulares e assistência técnica': 'celular conserto telefone'
  };
  // nomes mais fáceis para alguns tipos, e os tipos mais procurados, que aparecem primeiro na área
  var NOME_TIPO = {
    'Unidades básicas de saúde': 'Postos de saúde (UBS)',
    'Pronto atendimento': 'Pronto atendimento (UPA)',
    'Táxi e transporte de passageiros': 'Táxi e mototáxi',
    'Gás e bebidas': 'Gás de cozinha e bebidas'
  };
  var PRIMEIRO = ['Farmácias', 'Unidades básicas de saúde', 'Hospitais', 'Pronto atendimento', 'Gás e bebidas',
    'Supermercados', 'Táxi e transporte de passageiros', 'Serviços públicos', 'Assistência social'];
  // ordem dos números de emergência (o mais pedido primeiro)
  var EMERG = ['samu', 'corpo de bombeiros', 'policia militar', 'defesa civil', 'policia rodoviaria', 'ciatox'];

  function norm(s) { return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); }
  function slug(s) { return norm(s).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, ''); }
  function el(tag, cls, txt) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (txt != null) n.textContent = txt;
    return n;
  }
  function icone(nome) {
    var ns = 'http://www.w3.org/2000/svg', s = document.createElementNS(ns, 'svg'), u = document.createElementNS(ns, 'use');
    s.setAttribute('aria-hidden', 'true');
    u.setAttribute('href', '#g-' + nome);
    s.appendChild(u);
    return s;
  }
  function plural(n, um, varios) { return n + ' ' + (n === 1 ? um : varios); }

  // CSV separado por ";" (aceita campos entre aspas)
  function lerCSV(texto) {
    texto = texto.replace(/^\uFEFF/, '');
    var linhas = [], campo = '', linha = [], aspas = false;
    for (var i = 0; i < texto.length; i++) {
      var c = texto[i];
      if (aspas) {
        if (c === '"') { if (texto[i + 1] === '"') { campo += '"'; i++; } else aspas = false; }
        else campo += c;
      } else if (c === '"') aspas = true;
      else if (c === ';') { linha.push(campo); campo = ''; }
      else if (c === '\n' || c === '\r') {
        if (c === '\r' && texto[i + 1] === '\n') i++;
        linha.push(campo); campo = '';
        if (linha.join('').trim()) linhas.push(linha);
        linha = [];
      } else campo += c;
    }
    linha.push(campo);
    if (linha.join('').trim()) linhas.push(linha);
    var cab = (linhas.shift() || []).map(function (h) { return h.trim(); });
    return linhas.map(function (l) {
      var o = {};
      cab.forEach(function (h, j) { o[h] = (l[j] || '').trim(); });
      return o;
    });
  }

  var FONE = /\(\d{2}\)\s?\d{4,5}-\d{4}/g;
  function ligarPara(numero) {
    var d = numero.replace(/\D/g, '');
    return 'tel:' + ((d.length === 10 || d.length === 11) && d.indexOf('0800') !== 0 ? '+55' : '') + d;
  }
  // tira do texto as notas internas de quem montou a lista e separa os outros números
  function arrumar(x) {
    var det = x.detalhes || '', extras = [];
    var wa = (x.whatsapp || '').replace(/\D/g, '');
    (det.match(FONE) || []).forEach(function (f) {
      var d = f.replace(/\D/g, '');
      if (wa.slice(-d.length) !== d && extras.indexOf(f) < 0) extras.push(f);
    });
    var partes = det.replace(FONE, '').split(/\.\s+/).map(function (p) { return p.replace(/[\s•.]+$/, '').replace(/^[\s•]+/, '').trim(); })
      .filter(function (p) {
        var n = norm(p);
        return p && n.indexOf('antes de divulgar') < 0 && n.indexOf('diretorio comercial') < 0 && n.indexOf('telefone alternativo') < 0 &&
          n.indexOf('outro telefone') < 0 && n !== 'relacao municipal de 2020' && n.indexOf('whatsapp') !== 0;
      });
    var info = partes.join('. ');
    if (info && !/[.!?]$/.test(info) && partes.length > 1) info += '.';
    if (/^Unidades básicas/.test(x.categoria) && info && info.indexOf(' ') < 0) info = 'Bairro ' + info;
    var nota = '';
    var loc = x.localidade || '';
    if (loc && loc.indexOf('Santa Helena') !== 0) {
      nota = /nacional/i.test(loc) ? 'Número nacional, vale para todo o Brasil.' : /estadual/i.test(loc) ? 'Central do estado de Goiás.' : loc.replace(/ • /g, ', ') + '.';
    }
    return { info: info, nota: nota, extras: extras };
  }

  var dados = [], areas = [], porSlug = {}, carregado = false, carregando = false, brutas = null;

  function preparar(linhas) {
    brutas = linhas;
    // telefones mudados, tirados ou incluídos pelo painel dos pastores (js/conteudo.js)
    if (window.SITE && window.SITE.guia) linhas = window.SITE.guia(linhas).filter(function (x) { return !x._fora; });
    dados = linhas.filter(function (x) { return x.nome && x.telefone && x.grupo; }).map(function (x) {
      var a = AREAS[x.grupo] || {};
      var ar = arrumar(x);
      return {
        nome: x.nome, cat: x.categoria || 'Outros', grupo: x.grupo, fone: x.telefone,
        wa: /^https:\/\/wa\.me\/\d+$/.test(x.whatsapp || '') ? x.whatsapp : '',
        info: ar.info, nota: ar.nota, extras: ar.extras,
        chave: norm([x.nome, x.categoria, NOME_TIPO[x.categoria], x.grupo, a.nome, SINONIMOS[x.categoria], x.telefone, x.telefone.replace(/\D/g, ''), x.detalhes].join(' '))
      };
    });
    var grupos = {};
    dados.forEach(function (x) { (grupos[x.grupo] = grupos[x.grupo] || []).push(x); });
    var nomes = ORDEM.filter(function (g) { return grupos[g]; })
      .concat(Object.keys(grupos).filter(function (g) { return ORDEM.indexOf(g) < 0; }).sort());
    areas = nomes.map(function (g) {
      var a = AREAS[g] || { nome: g, ico: 'store', bg: '#ece6da', fg: '#4b453d', desc: '' };
      var itens = grupos[g].sort(ordenar);
      var cats = {};
      itens.forEach(function (x) { (cats[x.cat] = cats[x.cat] || []).push(x); });
      var fixo = function (c) { var i = PRIMEIRO.indexOf(c); return i < 0 ? 99 : i; };
      var area = {
        grupo: g, nome: a.nome, ico: a.ico, bg: a.bg, fg: a.fg, desc: a.desc, slug: slug(g), itens: itens,
        cats: Object.keys(cats).sort(function (p, q) { return fixo(p) - fixo(q) || (NOME_TIPO[p] || p).localeCompare(NOME_TIPO[q] || q, 'pt-BR'); })
          .map(function (c) { return { nome: NOME_TIPO[c] || c, slug: slug(c), itens: cats[c] }; })
      };
      porSlug[area.slug] = area;
      return area;
    });
  }
  function ordenar(p, q) {
    var ep = EMERG.findIndex(function (e) { return norm(p.nome).indexOf(e) === 0; });
    var eq = EMERG.findIndex(function (e) { return norm(q.nome).indexOf(e) === 0; });
    if (ep < 0) ep = 99; if (eq < 0) eq = 99;
    return ep - eq || p.nome.localeCompare(q.nome, 'pt-BR');
  }

  /* ---------- desenho ---------- */
  function cartao(x, comTipo) {
    var li = el('li'), c = el('article', 'guia__card');
    if (comTipo) c.appendChild(el('p', 'guia__tag', NOME_TIPO[x.cat] || x.cat));
    c.appendChild(el('h3', 'guia__name', x.nome));
    if (x.info) c.appendChild(el('p', 'guia__info', x.info));
    if (x.nota) c.appendChild(el('p', 'guia__info', x.nota));
    c.appendChild(linhaFone(x.fone, x.nome, x.wa));
    x.extras.forEach(function (f) {
      var alt = el('div', 'guia__alt');
      alt.appendChild(el('span', 'guia__alt-l', 'Outro número'));
      alt.appendChild(linhaFone(f, x.nome, ''));
      c.appendChild(alt);
    });
    li.appendChild(c);
    return li;
  }
  function linhaFone(fone, nome, wa) {
    var row = el('div', 'guia__row');
    row.appendChild(el('p', 'guia__num', fone));
    var acts = el('div', 'guia__acts');
    var a = el('a', 'guia__call');
    a.href = ligarPara(fone);
    a.setAttribute('aria-label', 'Ligar para ' + nome + ', ' + fone);
    a.appendChild(icone('phone'));
    a.appendChild(document.createTextNode('Ligar'));
    acts.appendChild(a);
    if (wa) {
      var w = el('a', 'guia__wa');
      w.href = wa; w.target = '_blank'; w.rel = 'noopener noreferrer';
      w.setAttribute('aria-label', 'Abrir o WhatsApp de ' + nome);
      w.appendChild(icone('whatsapp'));
      w.appendChild(document.createTextNode('WhatsApp'));
      acts.appendChild(w);
    }
    row.appendChild(acts);
    return row;
  }
  function voltar(href, texto) {
    var a = el('a', 'guia__back');
    a.href = href;
    a.appendChild(icone('arrow-left'));
    a.appendChild(document.createTextNode(texto));
    return a;
  }
  function titulo(texto, area) {
    var h = el('h2', 'guia__h' + (area ? ' guia__where' : ''));
    h.tabIndex = -1;
    if (area) h.appendChild(bolinha(area));
    h.appendChild(document.createTextNode(texto));
    return h;
  }
  function bolinha(area) {
    var s = el('span', 'guia__ico');
    s.style.setProperty('--a-bg', area.bg);
    s.style.setProperty('--a-fg', area.fg);
    s.appendChild(icone(area.ico));
    return s;
  }
  function listaContatos(itens, comTipo, limite) {
    var ul = el('ul', 'guia__list');
    itens.slice(0, limite || itens.length).forEach(function (x) { ul.appendChild(cartao(x, comTipo)); });
    return ul;
  }
  function listaAreas() {
    var ul = el('ul', 'guia__areas');
    areas.forEach(function (a) {
      var li = el('li'), b = el('a', 'guia__area');
      b.href = '#telefones/' + a.slug;
      b.appendChild(bolinha(a));
      var t = el('span');
      t.appendChild(el('b', '', a.nome));
      t.appendChild(el('small', '', (a.desc ? a.desc + ' · ' : '') + plural(a.itens.length, 'contato', 'contatos')));
      b.appendChild(t);
      var go = el('span', 'guia__go'); go.appendChild(icone('chevron')); b.appendChild(go);
      li.appendChild(b); ul.appendChild(li);
    });
    return ul;
  }

  function mostrar(nos, foco) {
    corpo.replaceChildren.apply(corpo, nos);
    if (foco) {
      var h = corpo.querySelector('.guia__h');
      var y = corpo.getBoundingClientRect().top + window.scrollY - 96;
      if (Math.abs(window.scrollY - y) > 4) window.scrollTo(0, Math.max(0, y));
      if (h) h.focus({ preventScroll: true });
    }
  }

  function telaInicio(foco) {
    mostrar([titulo('Escolha uma área'), el('p', 'guia__sub', 'Toque na área do que você precisa.'), listaAreas()], foco);
  }
  function telaArea(area, foco) {
    var nav = el('div', 'guia__nav');
    nav.appendChild(voltar('#telefones', 'Voltar para todas as áreas'));
    var nos = [nav, titulo(area.nome, area)];
    // área pequena: mostra os contatos direto, separados por tipo
    if (area.itens.length <= 12 || area.cats.length === 1) {
      nos.push(el('p', 'guia__sub', plural(area.itens.length, 'contato', 'contatos') + '. Toque no botão verde para ligar.'));
      area.cats.forEach(function (c) {
        var g = el('section', 'guia__group');
        if (area.cats.length > 1) g.appendChild(el('h3', 'guia__group-t', c.nome));
        g.appendChild(listaContatos(c.itens, false));
        nos.push(g);
      });
    } else {
      nos.push(el('p', 'guia__sub', 'O que você procura em ' + area.nome.toLowerCase() + '?'));
      var ul = el('ul', 'guia__cats');
      area.cats.forEach(function (c) {
        var li = el('li'), b = el('a', 'guia__cat');
        b.href = '#telefones/' + area.slug + '/' + c.slug;
        b.appendChild(el('b', '', c.nome));
        var n = el('span', 'guia__n', String(c.itens.length));
        n.setAttribute('aria-label', plural(c.itens.length, 'contato', 'contatos'));
        b.appendChild(n);
        var go = el('span', 'guia__go'); go.appendChild(icone('chevron')); b.appendChild(go);
        li.appendChild(b); ul.appendChild(li);
      });
      nos.push(ul);
    }
    var fim = el('div', 'guia__bottom');
    fim.appendChild(voltar('#telefones', 'Voltar para todas as áreas'));
    nos.push(fim);
    mostrar(nos, foco);
  }
  function telaTipo(area, cat, foco) {
    var nav = el('div', 'guia__nav');
    nav.appendChild(voltar('#telefones/' + area.slug, 'Voltar para ' + area.nome));
    var fim = el('div', 'guia__bottom');
    fim.appendChild(voltar('#telefones/' + area.slug, 'Voltar para ' + area.nome));
    mostrar([nav, titulo(cat.nome, area), el('p', 'guia__sub', plural(cat.itens.length, 'contato', 'contatos') + '. Toque no botão verde para ligar.'),
      listaContatos(cat.itens, false), fim], foco);
  }

  /* ---------- busca ---------- */
  var mostrados = POR_VEZ;
  function buscar(foco) {
    var termo = campo.value.trim();
    limpar.hidden = !termo;
    if (!carregado) return;
    if (!termo) { rota(false); return; }
    var tokens = norm(termo).split(/\s+/).filter(function (t) { return t.length > 2 || /\d/.test(t); });
    if (!tokens.length) tokens = [norm(termo)];
    var inteiro = norm(termo);
    var achados = dados.filter(function (x) {
      return tokens.every(function (t) { return x.chave.indexOf(t) >= 0; });
    }).map(function (x) {
      // primeiro quem tem a palavra no nome, depois no tipo, depois o resto
      var sin = norm(SINONIMOS[x.cat]);
      var nota = norm(x.nome).indexOf(inteiro) >= 0 ? 4 : norm(x.cat + ' ' + (NOME_TIPO[x.cat] || '')).indexOf(inteiro) >= 0 ? 3
        : sin.indexOf(inteiro) === 0 ? 2.5 : sin.indexOf(inteiro) > 0 ? 2 : 1;
      return { x: x, nota: nota };
    }).sort(function (p, q) { return q.nota - p.nota || ordenar(p.x, q.x); }).map(function (r) { return r.x; });

    var nav = el('div', 'guia__nav');
    var b = el('button', 'guia__back');
    b.type = 'button';
    b.appendChild(icone('x'));
    b.appendChild(document.createTextNode('Limpar a busca'));
    b.addEventListener('click', function () { campo.value = ''; buscar(true); campo.focus(); });
    nav.appendChild(b);
    var nos = [nav, titulo('Resultado da busca')];
    if (!achados.length) {
      var vazio = el('div', 'guia__empty');
      vazio.appendChild(el('p', 'guia__count', 'Não encontramos nada para “' + termo + '”.'));
      vazio.appendChild(el('p', '', 'Confira se a palavra está escrita certo, tente outra palavra ou escolha uma área abaixo.'));
      nos.push(vazio, listaAreas());
    } else {
      nos.push(el('p', 'guia__count', 'Encontramos ' + plural(achados.length, 'contato', 'contatos') + ' para “' + termo + '”.'));
      nos.push(listaContatos(achados, true, mostrados));
      if (achados.length > mostrados) {
        var mais = el('button', 'guia__more', 'Mostrar mais contatos (faltam ' + (achados.length - mostrados) + ')');
        mais.type = 'button';
        mais.addEventListener('click', function () {
          var antes = mostrados;
          mostrados += POR_VEZ;
          buscar(false);
          var novo = corpo.querySelectorAll('.guia__card')[antes];
          if (novo) { var l = novo.querySelector('a'); if (l) l.focus({ preventScroll: true }); }
        });
        nos.push(mais);
      }
    }
    mostrar(nos, foco);
  }
  var espera = 0;
  campo.addEventListener('input', function () {
    mostrados = POR_VEZ;
    limpar.hidden = !campo.value.trim();
    clearTimeout(espera);
    espera = setTimeout(function () { buscar(false); }, 150);
  });
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    mostrados = POR_VEZ;
    campo.blur();
    buscar(true);
  });
  limpar.addEventListener('click', function () { campo.value = ''; buscar(false); campo.focus(); });
  Array.prototype.forEach.call(page.querySelectorAll('[data-guia-try]'), function (b) {
    b.addEventListener('click', function () { campo.value = b.textContent; mostrados = POR_VEZ; buscar(true); });
  });

  /* ---------- caminho (#telefones/area/tipo) ---------- */
  function rota(foco) {
    if (!carregado) return;
    var h = decodeURIComponent(location.hash.slice(1)).split('/');
    if (h[0] !== 'telefones') return;
    var area = porSlug[h[1]];
    var cat = area && h[2] ? area.cats.filter(function (c) { return c.slug === h[2]; })[0] : null;
    if (cat) telaTipo(area, cat, foco);
    else if (area) telaArea(area, foco);
    else telaInicio(foco && !!h[1]);
  }
  window.addEventListener('hashchange', function () {
    if (location.hash.indexOf('#telefones') !== 0) return;
    if (campo.value.trim()) campo.value = '';
    limpar.hidden = true;
    rota(true);
  });

  /* ---------- tamanho da letra (fica guardado no aparelho) ---------- */
  var botoes = Array.prototype.slice.call(page.querySelectorAll('[data-letra-btn]'));
  function letra(n) {
    page.setAttribute('data-letra', n);
    botoes.forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-letra-btn') === n)); });
    try { localStorage.setItem('guia-letra', n); } catch (e) { /* sem armazenamento */ }
  }
  botoes.forEach(function (b) { b.addEventListener('click', function () { letra(b.getAttribute('data-letra-btn')); }); });
  try { var salvo = localStorage.getItem('guia-letra'); if (salvo === '2' || salvo === '3') letra(salvo); } catch (e) { /* sem armazenamento */ }

  /* ---------- carregar a lista (só quando a página abre) ---------- */
  function carregar() {
    if (carregado || carregando) return;
    carregando = true;
    var embutido = document.getElementById('guia-csv');
    var pedido = embutido ? Promise.resolve(embutido.textContent)
      : fetch(ARQUIVO, { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.text(); });
    pedido.then(function (texto) {
      preparar(lerCSV(texto));
      if (!dados.length) throw new Error('lista vazia');
      carregado = true;
      if (campo.value.trim()) buscar(false); else rota(location.hash.split('/').length > 1);
    }).catch(function (err) {
      if (window.console) console.error('Lista telefônica:', err);
      var p = el('p', 'guia__error', 'Não foi possível abrir a lista agora. Confira a internet e tente de novo. Os números de emergência acima funcionam sempre.');
      var b = el('button', 'guia__more', 'Tentar de novo');
      b.type = 'button';
      b.addEventListener('click', function () { corpo.replaceChildren(el('p', 'guia__loading', 'Carregando a lista…')); carregar(); });
      corpo.replaceChildren(p, b);
    }).then(function () { carregando = false; });
  }
  // usado pelo painel dos pastores (js/painel.js)
  window.GUIA = {
    lerCSV: lerCSV, areas: AREAS,
    refazer: function () { if (!carregado) return; porSlug = {}; preparar(brutas); if (campo.value.trim()) buscar(false); else rota(false); }
  };
  function visivel() { return !page.hidden; }
  if ('MutationObserver' in window) {
    new MutationObserver(function () { if (visivel()) carregar(); }).observe(page, { attributes: true, attributeFilter: ['hidden'] });
  }
  if (visivel()) carregar();
  else if (location.hash.indexOf('#telefones') === 0) setTimeout(carregar, 0);
})();
