import { derivar, cifrar, decifrar } from './cripto.js';
import { interpretar, marcar, textoDoArquivo } from './ler.js';

const $ = id => document.getElementById(id);
const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const ic = n => `<svg aria-hidden="true"><use href="#i-${n}"/></svg>`;
const semAcento = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const largo = matchMedia('(min-width:820px)');
const ONLINE = !$('d-conversa');
const ARTEFATO = 'artefato' in document.documentElement.dataset;

/* ---------- guardar no aparelho ---------- */
const mem = {};
const guarda = {
  le(k) { try { return localStorage.getItem('nc:' + k) ?? mem[k] ?? null; } catch { return mem[k] ?? null; } },
  poe(k, v) { mem[k] = v; try { localStorage.setItem('nc:' + k, v); } catch { /* sem armazenamento: fica na memória */ } },
  limpa() {
    for (const k in mem) delete mem[k];
    try { Object.keys(localStorage).filter(k => k.startsWith('nc:')).forEach(k => localStorage.removeItem(k)); } catch { /* idem */ }
  },
};
// A chave fica no IndexedDB como objeto não exportável, para não pedir a senha toda vez.
function cofre(modo, fn) {
  return new Promise((ok, erro) => {
    const r = indexedDB.open('nossa-conversa', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('c');
    r.onerror = () => erro(r.error);
    r.onsuccess = () => {
      const q = fn(r.result.transaction('c', modo).objectStore('c'));
      q.onsuccess = () => { ok(q.result); r.result.close(); };
      q.onerror = () => { erro(q.error); r.result.close(); };
    };
  });
}

/* ---------- dados ---------- */
let D, N, T, ID, porId, eu, segredo, editadas, umAno, normal;
let favs = [{}, {}];           // por pessoa: id -> { t: quando mudou, n: anotação, x: 1 se removida }
const achadas = new Map();     // índice -> { quem, frase, duvida }

const abrirGz = async gz => JSON.parse(await new Response(new Blob([gz]).stream().pipeThrough(new DecompressionStream('gzip'))).text());
function usarDados(dados) {
  D = dados; normal = undefined; achadas.clear();
  N = D.k.length; T = new Float64Array(N); ID = new Array(N); porId = new Map(); editadas = new Set(D.e);
  let t = 0;
  for (let i = 0; i < N; i++) {
    T[i] = t += D.t[i];
    const base = t.toString(36) + D.a[i];
    let id = base, n = 1;
    while (porId.has(id)) id = base + '_' + n++;
    ID[i] = id; porId.set(id, i);
  }
  umAno = dt(0).getUTCFullYear() === dt(N - 1).getUTCFullYear();
  for (const p of [0, 1]) favs[p] = JSON.parse(guarda.le('fav' + p) || '{}');
  // Mensagens que vocês disseram na época que favoritaram; t:1 perde para qualquer mudança feita no app.
  for (const [alvo, quem, frase, duvida] of D.s) {
    achadas.set(alvo, { quem, frase, duvida });
    favs[quem][ID[alvo]] ??= { t: 1, n: '' };
  }
}
const fav = (p, i) => { const f = favs[p][ID[i]]; return f && !f.x ? f : null; };

const DIAS = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];
const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const dt = i => new Date(T[i] * 1000);
const dia = i => Math.floor(T[i] / 86400);
const hora = i => dt(i).toISOString().slice(11, 16);
const dataLonga = i => { const d = dt(i); return `${DIAS[d.getUTCDay()]}, ${d.getUTCDate()} de ${MESES[d.getUTCMonth()]}${umAno ? '' : ' de ' + d.getUTCFullYear()}`; };
const dataCurta = i => { const d = dt(i); return `${String(d.getUTCDate()).padStart(2, '0')}/${String(d.getUTCMonth() + 1).padStart(2, '0')}/${d.getUTCFullYear()}`; };
const num = n => n.toLocaleString('pt-BR');
const autor = i => +D.a[i];
const sistema = i => D.k[i] === 'y' || D.k[i] === 'p';

/* ---------- desenho das mensagens ---------- */
const URLS = /https?:\/\/[^\s<]+[^\s<.,;:!?)\]"'”]/g;
function formatar(s) {
  const links = [];
  let h = s.replace(URLS, u => `\u0001${links.push(u) - 1}\u0002`);
  h = esc(h)
    .replace(/```([^`]+)```/g, '<code>$1</code>')
    .replace(/(^|[\s(])\*(\S(?:[^*\n]*\S)?)\*(?=$|[\s).,!?])/g, '$1<strong>$2</strong>')
    .replace(/(^|[\s(])_(\S(?:[^_\n]*\S)?)_(?=$|[\s).,!?])/g, '$1<em>$2</em>')
    .replace(/(^|[\s(])~(\S(?:[^~\n]*\S)?)~(?=$|[\s).,!?])/g, '$1<s>$2</s>');
  return h.replace(/\u0001(\d+)\u0002/g, (_, n) => `<a href="${esc(links[n])}" target="_blank" rel="noopener noreferrer">${esc(links[n])}</a>`);
}
const SO_EMOJI = /^(?:\p{Extended_Pictographic}[\p{Emoji_Modifier}\ufe0f]*(?:\u200d\p{Extended_Pictographic}[\p{Emoji_Modifier}\ufe0f]*)*\s?){1,3}$/u;

const ROTULO = { s: 'Figurinha', a: 'Mensagem de voz', f: 'Foto', v: 'Vídeo', r: 'Recado de vídeo', g: 'GIF', o: 'Imagem ocultada', O: 'Áudio ocultado', c: 'Contato', m: 'Localização', q: 'Arquivo', d: 'Mensagem apagada' };
const ICONE = { s: 'fig', a: 'mic', f: 'foto', v: 'video', r: 'video', g: 'foto', o: 'uma', O: 'uma', c: 'pessoa', m: 'lugar', q: 'nota' };

function ligacao(i) {
  let [titulo, estado = ''] = D.x[i].split(/\. ?/);
  // O arquivo foi exportado por um dos dois; para a outra pessoa, perdida e não atendida se invertem.
  const minha = autor(i) === eu, video = titulo.includes('vídeo');
  const naoFoi = /perdida|silenciada/.test(titulo) || /Não atendida/.test(estado);
  titulo = titulo.replace(/ (perdida|silenciada)$/, '');
  if (naoFoi) { if (minha) estado = 'Não atendida'; else { titulo += ' perdida'; estado = ''; } }
  if (/falhou/.test(titulo)) estado = '';
  return { titulo, estado, video, perdida: naoFoi && !minha };
}

function resumo(i) {
  const k = D.k[i], x = D.x[i];
  if (k === 't') return x;
  if (k === 'l') { const l = ligacao(i); return l.titulo + (l.estado ? ` (${l.estado})` : ''); }
  if (k === 'c' || k === 'q') return `${ROTULO[k]}: ${x}`;
  if (k === 'm') return ROTULO[k];
  return ROTULO[k] + (x ? `: ${x}` : '');
}

function miolo(i) {
  const k = D.k[i], x = D.x[i];
  const leg = () => x ? `<span class="tx">${formatar(x)}</span>` : '';
  const disco = (icone, t, sub = '', cls = '') => `<div class="md ${cls}"><span class="disco">${ic(icone)}</span><span class="t">${t}${sub ? `<small>${sub}</small>` : ''}</span></div>`;
  if (k === 't') return SO_EMOJI.test(x) ? `<span class="so">${esc(x)}</span>` : `<span class="tx">${formatar(x)}</span>`;
  if (k === 'd') return `<span class="apagada">${ic('proibido')}${autor(i) === eu ? 'Você apagou esta mensagem' : 'Esta mensagem foi apagada'}</span>`;
  if (k === 's') return `<div class="md">${ic('fig')}Figurinha</div>`;
  if (k === 'a') {
    let r = T[i], ondas = '';
    for (let j = 0; j < 26; j++) { r = (r * 16807 + j) % 2147483647; ondas += `<i style="height:${4 + r % 17}px"></i>`; }
    return `<div class="md"><span class="disco">${ic('mic')}</span><span class="t"><span class="onda" aria-hidden="true">${ondas}</span><small>Mensagem de voz</small></span></div>${leg() || '<div class="so-h"></div>'}`;
  }
  if ('fvrg'.includes(k)) return `<div class="md quadro">${ic(ICONE[k])}${ROTULO[k]}</div>${leg() || '<div class="so-h"></div>'}`;
  if (k === 'o' || k === 'O') return disco('uma', ROTULO[k]) + (leg() || '<div class="so-h"></div>');
  if (k === 'l') { const l = ligacao(i); return disco(l.video ? 'video' : 'fone', l.titulo, l.estado, l.perdida ? 'perdida' : '') + '<div class="so-h"></div>'; }
  if (k === 'm') return disco('lugar', `<a href="${esc(x)}" target="_blank" rel="noopener noreferrer">Localização</a>`) + '<div class="so-h"></div>';
  return disco(ICONE[k], esc(x), ROTULO[k]) + '<div class="so-h"></div>';
}

function reacao(i) {
  const quem = [0, 1].filter(p => fav(p, i));
  if (!quem.length) return '';
  const nota = quem.some(p => fav(p, i).n);
  const nomes = quem.map(p => p === eu ? 'você' : D.nomes[p]).join(' e ');
  return `<button class="reacao" data-abre aria-label="Favorita de ${esc(nomes)}${nota ? ', com anotação' : ''}">${ic('cor')}${quem.length > 1 ? '<span class="n">2</span>' : ''}${nota ? `<span class="n">${ic('nota')}</span>` : ''}</button>`;
}

function linha(i) {
  const novoDia = !i || dia(i) !== dia(i - 1);
  let h = novoDia ? `<div class="dia">${dataLonga(i)}</div>` : '';
  if (D.k[i] === 'y') return h + `<div class="sis" data-i="${i}">${esc(D.x[i].replace('{outra}', D.nomes[1 - eu]))}</div>`;
  if (D.k[i] === 'p') return h + `<div class="sis" data-i="${i}">${autor(i) === eu ? 'Você' : esc(D.nomes[autor(i)])} fixou uma mensagem.</div>`;
  const meu = autor(i) === eu;
  const primeira = novoDia || sistema(i - 1) || autor(i - 1) !== autor(i);
  const ultima = i === N - 1 || sistema(i + 1) || dia(i + 1) !== dia(i) || autor(i + 1) !== autor(i);
  const fig = D.k[i] === 's', re = reacao(i), ed = editadas.has(i);
  const temTexto = 'td'.includes(D.k[i]) || D.x[i] && 'fvrgaoO'.includes(D.k[i]);
  const larg = 38 + (meu ? 20 : 0) + (ed ? 46 : 0);
  return h + `<div class="l${meu ? ' eu' : ''}${primeira ? ' p' : ''}${ultima ? ' u' : ''}${re ? ' tem' : ''}" data-i="${i}"><div class="b${fig ? ' fig' : ''}">` +
    (primeira && !fig ? '<svg class="rabo" aria-hidden="true"><use href="#i-rabo"/></svg>' : '') +
    (ultima && !fig ? '<svg class="raboi" aria-hidden="true"><use href="#i-raboi"/></svg>' : '') +
    miolo(i) + (!temTexto ? '' : `<span class="esp" style="width:${larg}px"></span>`) +
    `<span class="h">${ed ? 'Editada ' : ''}${hora(i)}${meu ? ic('visto') : ''}</span>${re}</div>` +
    `<button class="fav" data-cor aria-label="${fav(eu, i) ? 'Ver favorita' : 'Favoritar mensagem'}">${ic(fav(eu, i) ? 'cor' : 'corv')}</button></div>`;
}

/* ---------- janela rolante: só uma parte das mensagens fica na página ---------- */
const LOTE = 120, MAXIMO = 720, FOLGA = 1800;
let ini = 0, fim = 0, vendo = 0;
const rolo = $('rolo'), lista = $('lista');
const trecho = (a, b) => { let h = ''; for (let i = a; i < b; i++) h += linha(i); return h; };
const noDe = i => lista.querySelector(`[data-i="${i}"]`);

function abrirEm(i, aoFim) {
  ini = Math.max(0, i - LOTE); fim = Math.min(N, i + LOTE);
  lista.innerHTML = trecho(ini, fim);
  if (aoFim) rolo.scrollTop = rolo.scrollHeight;
  else {
    const n = noDe(i), a = n.getBoundingClientRect(), r = rolo.getBoundingClientRect();
    rolo.scrollTop += a.top - r.top - Math.max(60, (r.height - a.height) / 2);
  }
  aoRolar();
}
function irPara(i) {
  abrirEm(i);
  const n = noDe(i);
  n.classList.add('alvo');
  setTimeout(() => n.classList.remove('alvo'), 2700);
}
// Remove do começo ou do fim até o índice dado, levando junto os separadores de dia.
function cortar(doComeco) {
  if (doComeco) {
    const novo = fim - MAXIMO, alvo = noDe(novo);
    const antes = alvo.getBoundingClientRect().top;
    const parar = novo && dia(novo) !== dia(novo - 1) ? alvo.previousElementSibling : alvo;
    while (lista.firstElementChild !== parar) lista.firstElementChild.remove();
    ini = novo;
    rolo.scrollTop += alvo.getBoundingClientRect().top - antes;
  } else {
    const alvo = noDe(ini + MAXIMO - 1);
    while (lista.lastElementChild !== alvo) lista.lastElementChild.remove();
    fim = ini + MAXIMO;
  }
}
function completar() {
  if (ini > 0 && rolo.scrollTop < FOLGA) {
    const a = Math.max(0, ini - LOTE), ref = lista.firstElementChild, antes = ref.getBoundingClientRect().top;
    lista.insertAdjacentHTML('afterbegin', trecho(a, ini));
    ini = a;
    rolo.scrollTop += ref.getBoundingClientRect().top - antes;
    if (fim - ini > MAXIMO) cortar(false);
  } else if (fim < N && rolo.scrollHeight - rolo.scrollTop - rolo.clientHeight < FOLGA) {
    const b = Math.min(N, fim + LOTE);
    lista.insertAdjacentHTML('beforeend', trecho(fim, b));
    fim = b;
    if (fim - ini > MAXIMO) cortar(true);
  }
}
let quadro = 0, somePill;
function aoRolar() {
  if (quadro) return;
  quadro = requestAnimationFrame(() => {
    quadro = 0;
    completar();
    $('b-fim').hidden = fim === N && rolo.scrollHeight - rolo.scrollTop - rolo.clientHeight < 400;
    // Data flutuante: a primeira mensagem visível no topo.
    const topo = $('flut').getBoundingClientRect().top + 2, f = lista.children;
    let a = 0, b = f.length - 1;
    while (a < b) { const m = (a + b) >> 1; if (f[m].getBoundingClientRect().bottom < topo) a = m + 1; else b = m; }
    while (a < f.length && !f[a].dataset.i) a++;
    if (f[a]) {
      vendo = +f[a].dataset.i;
      $('flut').textContent = dataLonga(vendo);
      $('flut').classList.add('ver');
      clearTimeout(somePill);
      somePill = setTimeout(() => $('flut').classList.remove('ver'), 1400);
    }
  });
}
function redesenhar(i, pulsa) {
  const n = noDe(i);
  if (!n) return;
  const m = document.createElement('div');
  m.innerHTML = linha(i);
  const novo = m.lastElementChild;
  if (pulsa) {
    novo.classList.add('pulsa');
    novo.querySelector('.b').insertAdjacentHTML('beforeend', `<span class="estouro">${ic('cor')}</span>`);
    setTimeout(() => novo.querySelector('.estouro')?.remove(), 900);
  }
  n.replaceWith(novo);
}

/* ---------- camadas que o botão voltar do Android fecha ---------- */
const camadas = [];
// No iPhone o gesto de voltar é do próprio app, então o histórico do navegador fica de fora.
let semHistorico = ARTEFATO || 'standalone' in navigator, aproveita = false;
function abrirCamada(fechar) {
  camadas.push(fechar);
  if (aproveita) { aproveita = false; return; }
  if (semHistorico) return;
  try { history.pushState({ n: camadas.length }, ''); } catch { semHistorico = true; }
}
function fecharCamada() {
  if (!camadas.length) return;
  if (semHistorico) camadas.pop()(); else history.back();
}
// Fecha a camada de cima e abre outra no lugar dela, sem passar pelo histórico.
function trocarCamada(abrir) { camadas.pop()(); aproveita = true; abrir(); aproveita = false; }
addEventListener('popstate', () => camadas.pop()?.());

/* ---------- aviso rápido com um botão ---------- */
let someAviso;
function avisar(texto, botao, fn, ms = 5000) {
  const a = $('aviso'), b = a.lastElementChild;
  a.firstElementChild.textContent = texto;
  b.hidden = !botao; b.textContent = botao || '';
  b.onclick = () => { a.hidden = true; fn(); };
  a.hidden = true; void a.offsetWidth; a.hidden = false;
  clearTimeout(someAviso);
  someAviso = setTimeout(() => { a.hidden = true; }, ms);
}

/* ---------- folha (favorita e calendário) ---------- */
const folha = $('folha'), calmo = matchMedia('(prefers-reduced-motion:reduce)');
let aoFechar = null, saindo = null, arrasto = 0;
function abrirFolha(titulo, html, { salvar = false, fechar = null } = {}) {
  if (saindo) { saindo.cancel(); saindo = null; folha.close(); }
  $('fo-titulo').textContent = titulo;
  $('fo-corpo').innerHTML = html;
  $('fo-ok').style.visibility = salvar ? '' : 'hidden';
  aoFechar = fechar;
  if (folha.open) return;
  folha.classList.remove('sai');
  folha.showModal();
  abrirCamada(fecharFolha);
}
function fecharFolha() {
  aoFechar?.(); aoFechar = null;
  guarda.poe('rascunho', '');
  if (largo.matches || calmo.matches) return folha.close();
  folha.classList.add('sai');
  saindo = folha.animate([{ transform: `translateY(${arrasto}px)` }, { transform: 'translateY(110%)' }], { duration: 230, easing: 'cubic-bezier(.4,0,1,1)', fill: 'forwards' });
  folha.style.transform = ''; arrasto = 0;
  saindo.onfinish = () => { folha.close(); saindo.cancel(); saindo = null; };
}
folha.addEventListener('cancel', e => { e.preventDefault(); fecharCamada(); });
folha.addEventListener('click', e => { if (e.target === folha || e.target.closest('[data-fecha]')) fecharCamada(); });
// Arrastar o topo da folha para baixo fecha, como no iPhone.
{
  const topo = folha.querySelector('header');
  let y0 = null;
  topo.addEventListener('pointerdown', e => { if (!largo.matches && !e.target.closest('button')) { y0 = e.clientY; topo.setPointerCapture(e.pointerId); } });
  topo.addEventListener('pointermove', e => { if (y0 !== null) { arrasto = Math.max(0, e.clientY - y0); folha.style.transform = `translateY(${arrasto}px)`; } });
  const solta = () => {
    if (y0 === null) return;
    y0 = null;
    if (arrasto > 90) return fecharCamada();
    folha.animate([{ transform: `translateY(${arrasto}px)` }, { transform: 'none' }], { duration: 220, easing: 'ease-out' });
    folha.style.transform = ''; arrasto = 0;
  };
  topo.addEventListener('pointerup', solta);
  topo.addEventListener('pointercancel', solta);
}
if (window.visualViewport) {
  const ajusta = () => document.documentElement.style.setProperty('--teclado', Math.max(0, innerHeight - visualViewport.height - visualViewport.offsetTop) + 'px');
  visualViewport.addEventListener('resize', ajusta);
  visualViewport.addEventListener('scroll', ajusta);
}

/* ---------- favoritar ---------- */
function mudar(i, valor) {
  const antes = favs[eu][ID[i]];
  favs[eu][ID[i]] = { n: '', ...antes, ...valor, t: Math.max(Date.now(), (antes?.t || 0) + 1) };
  if (!valor.x) delete favs[eu][ID[i]].x;
  guarda.poe('fav' + eu, JSON.stringify(favs[eu]));
  redesenhar(i, !valor.x && (!antes || antes.x));
  desenharPainel();
  sincronizar();
}
function epoca(i) {
  const a = achadas.get(i);
  if (!a || !fav(a.quem, i)) return '';
  return `<p class="epoca">${a.quem === eu ? 'Na época, você disse' : 'Na época, ' + esc(D.nomes[a.quem]) + ' disse'}: “${esc(D.x[a.frase])}”${a.duvida ? '. Pode ter sido sobre outra mensagem ali perto.' : ''}</p>`;
}
const notaHtml = (p, f) => `<div class="nota">${ic('cor')}<span><b>${p === eu ? 'Você' : esc(D.nomes[p])}</b>${f.n ? ': ' + esc(f.n) : ' favoritou'}</span></div>`;

function folhaFavorita(i) {
  const meu = autor(i) === eu, minha = fav(eu, i), outra = fav(1 - eu, i);
  const pergunta = meu ? 'O que você sentiu quando disse isso?' : `O que você sentiu quando ${D.nomes[1 - eu]} disse isso?`;
  const html = `<p class="de">${meu ? 'Você' : esc(D.nomes[1 - eu])}, ${dataCurta(i)} às ${hora(i)}</p>
    <div class="cita${meu ? ' eu' : ''}">${D.k[i] === 't' ? formatar(D.x[i]) : esc(resumo(i))}</div>
    ${epoca(i)}${outra ? notaHtml(1 - eu, outra) : ''}
    ${minha ? `<label>${esc(pergunta)}<textarea id="nota" maxlength="4000" placeholder="Escreva sua anotação">${esc(minha.n)}</textarea></label>
      <button class="tira" id="fo-tira">Remover dos favoritos</button>`
    : '<button class="cheio" id="fo-poe">Favoritar também</button>'}`;
  // Fechar de qualquer jeito salva o que foi escrito.
  abrirFolha('Mensagem favorita', html, { salvar: !!minha, fechar() {
    const n = $('nota')?.value.trim();
    if (n !== undefined && fav(eu, i) && n !== fav(eu, i).n) mudar(i, { n });
  } });
  $('nota')?.addEventListener('input', () => guarda.poe('rascunho', JSON.stringify({ id: ID[i], v: $('nota').value })));
  $('fo-tira')?.addEventListener('click', () => { const n = $('nota').value.trim(); aoFechar = null; fecharCamada(); tirar(i, n); });
  $('fo-poe')?.addEventListener('click', () => { mudar(i, {}); folhaFavorita(i); });
}
function favoritar(i) {
  if (!fav(eu, i)) mudar(i, {});
  folhaFavorita(i);
}
function tirar(i, n = fav(eu, i).n) {
  mudar(i, { x: 1, n: '' });
  avisar('Removida dos favoritos', 'Desfazer', () => mudar(i, { n }));
}
function favoritarRapido(i) {
  mudar(i, {});
  navigator.vibrate?.(12);
  avisar('Favoritada', 'Escrever anotação', () => folhaFavorita(i));
}
async function copiar(i) {
  try { await navigator.clipboard.writeText(D.x[i]); avisar('Mensagem copiada', '', null, 2000); }
  catch { avisar('Não deu para copiar neste navegador', '', null, 3000); }
}

/* ---------- segurar a mensagem: fundo desfocado e menu ---------- */
const ctx = $('ctx');
function abrirOpcoes(i) {
  const b = noDe(i)?.querySelector('.b');
  if (!b || ctx.open) return;
  const r = b.getBoundingClientRect(), minha = fav(eu, i), outra = fav(1 - eu, i), meu = autor(i) === eu;
  const op = [];
  if (!minha) op.push(['poe', 'corv', 'Favoritar']);
  op.push(['nota', 'nota', !minha ? 'Favoritar e anotar' : minha.n ? 'Editar anotação' : 'Escrever anotação']);
  if (outra && !minha) op.push(['ver', 'cor', `Ver favorita de ${D.nomes[1 - eu]}`]);
  if (D.x[i] && 'tfvrgaoOcm'.includes(D.k[i])) op.push(['copia', 'copia', 'Copiar']);
  if (minha) op.push(['tira', 'lixo', 'Remover dos favoritos']);
  const l = document.createElement('div');
  l.className = 'l u' + (meu ? ' eu' : '');
  const copia = b.cloneNode(true);
  copia.querySelectorAll('.reacao,.estouro').forEach(n => n.remove());
  copia.inert = true;
  copia.style.cssText = `width:${r.width}px;max-width:none`;
  l.append(copia);
  const corpo = $('ctx-corpo');
  corpo.className = meu ? 'eu' : '';
  corpo.style.cssText = meu ? `right:${innerWidth - r.right}px` : `left:${r.left}px`;
  corpo.replaceChildren(l);
  corpo.insertAdjacentHTML('beforeend', `<div class="opcoes vidro">${op.map(([k, icone, t]) => `<button data-o="${k}"${k === 'tira' ? ' class="perigo"' : ''}>${ic(icone)}${esc(t)}</button>`).join('')}</div>`);
  corpo.onclick = e => {
    const k = e.target.closest('[data-o]')?.dataset.o;
    if (!k) return;
    e.stopPropagation();
    if (k === 'nota') return trocarCamada(() => favoritar(i));
    if (k === 'ver') return trocarCamada(() => folhaFavorita(i));
    fecharCamada();
    if (k === 'poe') favoritarRapido(i);
    if (k === 'copia') copiar(i);
    if (k === 'tira') tirar(i);
  };
  ctx.showModal();
  abrirCamada(() => ctx.close());
  // Mantém o balão onde estava, subindo só o necessário para o menu caber.
  const menuAlt = corpo.lastElementChild.offsetHeight + 12, livre = innerHeight - menuAlt - 110;
  if (r.height > livre) { copia.style.maxHeight = livre + 'px'; copia.classList.add('longa'); }
  const alt = Math.min(r.height, livre), y = Math.max(60, Math.min(r.top, innerHeight - alt - menuAlt - 50));
  corpo.style.top = y + 'px';
  if (!calmo.matches) l.animate([{ transform: `translateY(${r.top - y}px) scale(.97)` }, { transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.2,1.2,.4,1)' });
}
ctx.addEventListener('cancel', e => { e.preventDefault(); fecharCamada(); });
let abriuCtx = 0;
ctx.addEventListener('click', () => { if (performance.now() - abriuCtx > 350) fecharCamada(); });

let espera = 0, segurou = false, px = 0, py = 0, ultimo = { i: -1, t: 0 };
const soltar = () => { clearTimeout(espera); lista.querySelector('.aperta')?.classList.remove('aperta'); };
lista.addEventListener('click', e => {
  if (segurou) { segurou = false; e.preventDefault(); return; }
  const l = e.target.closest('.l');
  if (!l || e.target.closest('a')) return;
  const i = +l.dataset.i;
  if (e.target.closest('[data-cor]')) return favoritar(i);
  if (e.target.closest('[data-abre]')) return folhaFavorita(i);
  // Dois toques na mensagem: coração.
  if (!matchMedia('(hover:none)').matches || !e.target.closest('.b')) return;
  if (ultimo.i === i && e.timeStamp - ultimo.t < 330) {
    ultimo.i = -1;
    if (fav(eu, i)) folhaFavorita(i); else favoritarRapido(i);
  } else ultimo = { i, t: e.timeStamp };
});
lista.addEventListener('touchstart', e => {
  const b = e.target.closest('.b');
  segurou = false; soltar();
  if (!b || e.touches.length !== 1 || e.target.closest('.reacao')) return;
  px = e.touches[0].clientX; py = e.touches[0].clientY;
  b.classList.add('aperta');
  espera = setTimeout(() => { segurou = true; soltar(); abriuCtx = performance.now(); abrirOpcoes(+b.parentElement.dataset.i); }, 420);
}, { passive: true });
lista.addEventListener('touchmove', e => { if (Math.hypot(e.touches[0].clientX - px, e.touches[0].clientY - py) > 9) soltar(); }, { passive: true });
for (const ev of ['touchend', 'touchcancel']) lista.addEventListener(ev, soltar, { passive: true });
lista.addEventListener('contextmenu', e => { if (matchMedia('(hover:none)').matches) e.preventDefault(); });

/* ---------- painel: favoritas e pesquisa ---------- */
let filtro = 'todas', achados = [], mostrar = 100;
const app = $('app'), painel = $('painel');
function abrirPainel(pesquisar) {
  if (!largo.matches && !app.classList.contains('raiz')) {
    app.classList.add('raiz');
    abrirCamada(() => app.classList.remove('raiz'));
  }
  if (pesquisar) $('q').focus({ preventScroll: true }); else cancelarBusca();
}
function fecharPainel() { if (app.classList.contains('raiz')) fecharCamada(); }
const pesquisando = () => $('q').value.trim() !== '';
function desenharPainel() {
  $('p-casa').hidden = pesquisando();
  if (pesquisando()) desenharBusca(); else desenharFavoritas();
}
function cancelarBusca() {
  $('q').value = ''; $('q').blur();
  $('q-cancela').hidden = true;
  desenharPainel();
}
$('q').addEventListener('focus', () => { $('q-cancela').hidden = false; });
$('q').addEventListener('blur', () => { $('q-cancela').hidden = !pesquisando(); });
$('q-cancela').addEventListener('pointerdown', e => e.preventDefault());
$('q-cancela').onclick = cancelarBusca;
function desenharFavoritas() {
  const FILTROS = {
    todas: ['Todas', () => true],
    eu: ['Minhas', i => fav(eu, i)],
    outra: ['De ' + D.nomes[1 - eu], i => fav(1 - eu, i)],
    nota: ['Com anotação', i => fav(0, i)?.n || fav(1, i)?.n],
    epoca: ['Achadas na conversa', i => achadas.has(i)],
  };
  $('p-filtros').innerHTML = Object.entries(FILTROS).map(([k, [n]]) => `<button data-f="${k}" aria-pressed="${k === filtro}">${esc(n)}</button>`).join('');
  const todas = [...new Set([0, 1].flatMap(p => Object.keys(favs[p]).filter(id => !favs[p][id].x).map(id => porId.get(id))))].filter(i => i !== undefined);
  const v = todas.filter(FILTROS[filtro][1]).sort((a, b) => b - a);
  $('p-lista').innerHTML = v.length ? v.map(i => `<div class="item" role="button" tabindex="0" data-ir="${i}">
      <div class="topo"><span>${autor(i) === eu ? 'Você' : esc(D.nomes[autor(i)])}</span><span>${dataCurta(i)}</span></div>
      <div class="cita curta${autor(i) === eu ? ' eu' : ''}">${esc(resumo(i))}</div>
      ${[0, 1].map(p => fav(p, i) ? notaHtml(p, fav(p, i)) : '').join('')}${epoca(i)}
      <button class="texto v" data-edita="${i}">${fav(eu, i) ? (fav(eu, i).n ? 'Editar anotação' : 'Escrever anotação') : 'Favoritar também'}</button>
    </div>`).join('')
    : `<div class="vazio">${ic('corv')}${todas.length ? 'Nenhuma favorita com esse filtro.' : 'Favorite uma mensagem na conversa para guardar aqui.'}</div>`;
}
let esperaBusca;
$('q').addEventListener('input', () => { clearTimeout(esperaBusca); esperaBusca = setTimeout(() => { mostrar = 100; buscar(); desenharPainel(); painel.scrollTop = 0; }, 140); });
function buscar() {
  const q = semAcento($('q').value.trim());
  achados = [];
  if (q.length < 2) return;
  normal ??= D.x.map((x, i) => D.k[i] === 't' || x && 'fvsacq'.includes(D.k[i]) ? semAcento(x) : '');
  for (let i = N - 1; i >= 0; i--) if (normal[i].includes(q)) achados.push(i);
}
function desenharBusca() {
  const q = semAcento($('q').value.trim());
  if (q.length < 2) { $('p-lista').innerHTML = '<div class="vazio">Escreva pelo menos duas letras.</div>'; return; }
  $('p-lista').innerHTML = `<p class="epoca" style="padding:6px 16px" role="status">${achados.length === 1 ? '1 mensagem' : num(achados.length) + ' mensagens'}</p>` +
    achados.slice(0, mostrar).map(i => {
      const x = D.x[i], p = normal[i].indexOf(q);
      let t = esc(x);
      if (normal[i].length === x.length) {
        const de = p > 50 ? p - 40 : 0;
        t = (de ? '…' : '') + esc(x.slice(de, p)) + `<mark>${esc(x.slice(p, p + q.length))}</mark>` + esc(x.slice(p + q.length, p + 160));
      }
      return `<button class="item" data-ir="${i}"><span class="topo"><span>${autor(i) === eu ? 'Você' : esc(D.nomes[autor(i)])}</span><span>${dataCurta(i)}, ${hora(i)}</span></span><span class="trecho">${t}</span></button>`;
    }).join('') + (achados.length > mostrar ? '<button class="mais" data-mais>Mostrar mais</button>' : '');
}
$('p-lista').addEventListener('click', e => {
  const ed = e.target.closest('[data-edita]'), ir = e.target.closest('[data-ir]');
  if (ed) return favoritar(+ed.dataset.edita);
  if (e.target.closest('[data-mais]')) { mostrar += 200; const y = painel.scrollTop; desenharBusca(); painel.scrollTop = y; return; }
  if (!ir) return;
  $('q').blur();
  fecharPainel();
  irPara(+ir.dataset.ir);
});
$('p-lista').addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('div.item')) { e.preventDefault(); e.target.click(); } });
$('p-filtros').addEventListener('click', e => { const f = e.target.closest('[data-f]'); if (f) { filtro = f.dataset.f; const x = $('p-filtros').scrollLeft; desenharFavoritas(); $('p-filtros').scrollLeft = x; } });
$('p-conversa').onclick = () => { fecharPainel(); if (largo.matches) abrirEm(N - 1, true); };
$('b-volta').onclick = () => abrirPainel();
$('b-busca').onclick = () => abrirPainel(true);
$('b-fav').onclick = () => { abrirPainel(); painel.scrollTop = 0; };
// Arrastar da beirada esquerda volta para as favoritas, acompanhando o dedo.
{
  const borda = $('borda'), conv = $('conversa');
  let x0 = null, dx = 0, t0 = 0;
  borda.addEventListener('pointerdown', e => { x0 = e.clientX; dx = 0; t0 = e.timeStamp; borda.setPointerCapture(e.pointerId); app.classList.add('puxa'); });
  borda.addEventListener('pointermove', e => {
    if (x0 === null) return;
    dx = Math.max(0, e.clientX - x0);
    conv.style.transform = `translateX(${dx}px)`;
    painel.style.transform = `translateX(${-28 * (1 - dx / innerWidth)}%)`;
  });
  const solta = e => {
    if (x0 === null) return;
    x0 = null;
    app.classList.remove('puxa');
    void conv.offsetWidth;
    conv.style.transform = painel.style.transform = '';
    if (dx > innerWidth * .33 || (dx > 40 && dx / (e.timeStamp - t0) > .45)) abrirPainel();
  };
  borda.addEventListener('pointerup', solta);
  borda.addEventListener('pointercancel', solta);
}
$('b-fim').onclick = () => abrirEm(N - 1, true);
rolo.addEventListener('scroll', aoRolar, { passive: true });

/* ---------- datas e menu ---------- */
$('b-data').onclick = () => {
  const dias = new Map(), comFav = new Set();
  for (let i = 0; i < N; i++) { const d = dia(i); if (dias.has(d)) dias.get(d).n++; else dias.set(d, { i, n: 1 }); }
  for (const p of [0, 1]) for (const id in favs[p]) if (!favs[p][id].x && porId.has(id)) comFav.add(dia(porId.get(id)));
  const hoje = dia(vendo), fimD = dt(N - 1);
  let h = '<div class="semana" aria-hidden="true"><i>D</i><i>S</i><i>T</i><i>Q</i><i>Q</i><i>S</i><i>S</i></div>';
  for (let a = dt(0).getUTCFullYear(), m = dt(0).getUTCMonth(); a * 12 + m <= fimD.getUTCFullYear() * 12 + fimD.getUTCMonth(); m === 11 ? (a++, m = 0) : m++) {
    const d1 = Date.UTC(a, m, 1) / 864e5, total = new Date(Date.UTC(a, m + 1, 0)).getUTCDate();
    h += `<h3>${MESES[m]}${umAno ? '' : ' ' + a}</h3><div class="mes">`;
    for (let k = 0; k < total; k++) {
      const x = dias.get(d1 + k), col = k ? '' : ` style="grid-column:${new Date(d1 * 864e5).getUTCDay() + 1}"`;
      h += x ? `<button data-dia="${x.i}"${col}${d1 + k === hoje ? ' class="aqui" aria-current="date"' : ''} aria-label="${k + 1} de ${MESES[m]}, ${num(x.n)} mensagens${comFav.has(d1 + k) ? ', com favorita' : ''}">${k + 1}${comFav.has(d1 + k) ? ic('cor') : ''}</button>` : `<span${col}>${k + 1}</span>`;
    }
    h += '</div>';
  }
  abrirFolha('Ir para uma data', `<div class="cal">${h}</div>`);
  $('fo-corpo').querySelector('.aqui')?.scrollIntoView({ block: 'center' });
};
$('fo-corpo').addEventListener('click', e => { const m = e.target.closest('[data-dia]'); if (m) { fecharCamada(); irPara(+m.dataset.dia); } });

const menu = $('menu');
const abreMenu = v => { menu.hidden = !v; $('b-menu').setAttribute('aria-expanded', v); if (v) menu.firstElementChild.focus(); };
$('b-menu').onclick = e => { e.stopPropagation(); abreMenu(menu.hidden); };
document.addEventListener('click', () => { if (!menu.hidden) abreMenu(false); });
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && !menu.hidden) { abreMenu(false); $('b-menu').focus(); }
  else if (e.key === 'Escape' && !folha.open && !ctx.open) { if (pesquisando()) cancelarBusca(); else fecharPainel(); }
  if (!menu.hidden && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
    e.preventDefault();
    const b = [...menu.querySelectorAll('button:not([hidden])')], p = b.indexOf(document.activeElement);
    b[(p + (e.key === 'ArrowDown' ? 1 : -1) + b.length) % b.length].focus();
  }
});
menu.addEventListener('click', async e => {
  const m = e.target.dataset.m;
  if (m === 'fav' || m === 'busca') abrirPainel(m === 'busca');
  if (m === 'inicio') abrirEm(0);
  if (m === 'quem') escolherPessoa();
  if (m === 'inteira') { if (inteira) fecharInteira(); else $('arquivo').click(); }
  if (m === 'sair') {
    if (!await sincronizar() && !confirm('Sem conexão agora. Se sair, as anotações que ainda não foram enviadas se perdem. Sair mesmo assim?')) return;
    guarda.limpa();
    await cofre('readwrite', s => s.clear()).catch(() => {});
    location.reload();
  }
});

/* ---------- sincronizar favoritos entre os dois ---------- */
const estado = t => { $('p-estado').textContent = t; };
let rodando = null, denovo = false;
function sincronizar() {
  if (ARTEFATO) return enviarNuvem();
  if (!ONLINE) return Promise.resolve(true);
  if (rodando) { denovo = true; return rodando; }
  rodando = (async () => {
    let ok;
    do { denovo = false; ok = await umaVez().catch(() => false); } while (denovo && ok);
    rodando = null;
    estado(ok ? 'Favoritos sincronizados entre vocês dois.' : 'Sem conexão. Seus favoritos estão neste aparelho e serão enviados depois.');
    return ok;
  })();
  return rodando;
}
// Junta o que veio de fora com o que está aqui: para cada mensagem vale a mudança mais recente.
function juntar(p, la) {
  let mudou = false;
  for (const id in la) {
    if (la[id].t > (favs[p][id]?.t || 0)) {
      favs[p][id] = la[id]; mudou = true;
      const i = porId.get(id);
      if (i !== undefined) redesenhar(i);
    }
  }
  guarda.poe('fav' + p, JSON.stringify(favs[p]));
  return mudou;
}
async function umaVez() {
  const cab = { authorization: 'Bearer ' + segredo.token };
  const r = await fetch('/api/favoritos', { headers: cab, cache: 'no-store' });
  if (!r.ok) return false;
  const remoto = await r.json();
  let mudou = false;
  for (const p of [0, 1]) {
    const la = remoto[p] ? JSON.parse(new TextDecoder().decode(await decifrar(segredo.chave, Uint8Array.from(atob(remoto[p]), c => c.charCodeAt(0))))) : {};
    mudou = juntar(p, la) || mudou;
    // Envia só o que nasceu aqui e o servidor ainda não tem.
    if (Object.keys(favs[p]).some(id => favs[p][id].t > 1 && favs[p][id].t > (la[id]?.t || 0))) {
      const c = await cifrar(segredo.chave, new TextEncoder().encode(JSON.stringify(favs[p])));
      let bin = '';
      for (let j = 0; j < c.length; j += 8192) bin += String.fromCharCode(...c.subarray(j, j + 8192));
      const w = await fetch('/api/favoritos?p=' + p, { method: 'PUT', headers: { ...cab, 'content-type': 'application/json' }, body: JSON.stringify({ dados: btoa(bin) }) });
      if (!w.ok) return false;
    }
  }
  if (mudou && !pesquisando()) desenharPainel();
  return true;
}

/* ---------- no artefato: favoritos guardados na conta do Claude ---------- */
let nuvem = null, nuvemLida = false, enviando = false;
const naNuvem = new Map();     // 'pessoa-id' -> t que já está lá
async function ligarNuvem() {
  estado('Seus favoritos ficam neste navegador.');
  try { nuvem = await globalThis.claude?.use?.('db') ?? null; } catch { nuvem = null; }
  if (!nuvem) return;
  nuvem.collection('favoritos').onSnapshot(s => {
    const la = [{}, {}];
    for (const d of s.docs) {
      const { p, id, t, n, x } = d.data();
      if ((p !== 0 && p !== 1) || typeof id !== 'string' || typeof t !== 'number') continue;
      naNuvem.set(p + '-' + id, t);
      la[p][id] = { t, n: String(n || ''), ...(x ? { x: 1 } : {}) };
    }
    const mudou = [0, 1].map(p => juntar(p, la[p])).some(Boolean);
    if (mudou && eu !== undefined && !pesquisando()) desenharPainel();
    if (!s.metadata?.fromCache) { nuvemLida = true; enviarNuvem(); }
  }, () => estado('Não deu para falar com a sua conta. Os favoritos ficam neste navegador.'));
}
async function enviarNuvem() {
  if (!nuvem || !nuvemLida || enviando) return;
  enviando = true;
  try {
    for (let achou = true; achou;) {
      achou = false;
      for (const p of [0, 1]) for (const [id, f] of Object.entries(favs[p])) {
        const k = p + '-' + id;
        if (f.t <= 1 || f.t <= (naNuvem.get(k) || 0)) continue;
        await nuvem.doc('favoritos/' + k).set({ p, id, t: f.t, n: f.n || '', x: f.x ? 1 : 0 });
        naNuvem.set(k, f.t); achou = true;
      }
    }
    estado('Favoritos salvos na sua conta do Claude.');
  } catch { estado('Não deu para salvar na sua conta agora. Os favoritos ficam neste navegador.'); }
  enviando = false;
}

/* ---------- no artefato: conversa inteira lida do arquivo da pessoa ---------- */
let inteira = false, trechoDados = null;
const sementes = () => JSON.parse($('d-sementes').textContent);
$('b-inteira').onclick = () => $('arquivo').click();
$('arquivo').onchange = async () => {
  const f = $('arquivo').files[0];
  $('arquivo').value = '';
  if (!f) return;
  const b = $('b-inteira');
  b.disabled = true; b.textContent = 'Abrindo…';
  try {
    const d = marcar(interpretar(await textoDoArquivo(f)), sementes());
    usarDados(d); inteira = true;
    fecharPainel(); iniciar(eu);
    const ok = await cofre('readwrite', s => s.put(d, 'conversa')).then(() => true, () => false);
    avisar(ok ? `Conversa inteira aberta: ${num(N)} mensagens` : 'Aberta, mas este navegador não guarda: será preciso escolher o arquivo de novo', '', null, 6000);
  } catch {
    $('p-explica').textContent = 'Não reconheci esse arquivo. Escolha o _chat.txt ou o .zip que o WhatsApp do iPhone gera em Exportar conversa.';
    if (!painel.checkVisibility()) avisar('Não reconheci esse arquivo', '', null, 4000);
  }
  b.disabled = false; b.textContent = 'Abrir a conversa inteira';
};
async function fecharInteira() {
  await cofre('readwrite', s => s.delete('conversa')).catch(() => {});
  inteira = false;
  usarDados(trechoDados); iniciar(eu);
}

/* ---------- entrada ---------- */
function tela(id) {
  $('app').hidden = id !== 'app';
  $('entrada').hidden = id === 'app';
  for (const f of ['f-senha', 'f-quem', 'carregando']) $(f).hidden = f !== id;
}
function escolherPessoa() {
  $('quem').innerHTML = D.nomes.map((n, p) => `<button class="cheio" data-p="${p}">${esc(n)}</button>`).join('');
  tela('f-quem');
}
$('quem').addEventListener('click', e => { const b = e.target.closest('[data-p]'); if (b) { guarda.poe('eu', b.dataset.p); iniciar(+b.dataset.p); } });

// Se a página recarregou no meio de uma anotação, volta com o texto que estava sendo escrito.
function retomarRascunho() {
  let r;
  try { r = JSON.parse(guarda.le('rascunho') || 'null'); } catch { r = null; }
  const i = r && porId.get(r.id);
  if (i === undefined || i === null || !fav(eu, i)) return;
  irPara(i); folhaFavorita(i);
  $('nota').value = r.v;
}
let relogio;
function iniciar(p) {
  eu = p;
  $('c-nome').textContent = D.nomes[1 - eu];
  $('c-sub').innerHTML = `${num(N)} mensagens<span id="c-desde"> desde ${dataCurta(0)}</span>`;
  $('p-nome').textContent = D.nomes[1 - eu];
  $('p-ultima').textContent = resumo(N - 1);
  $('p-hora').textContent = dataCurta(N - 1).slice(0, 5);
  $('m-sair').hidden = !ONLINE;
  tela('app');
  desenharPainel();
  abrirEm(N - 1, true);
  if (ARTEFATO) {
    $('p-trecho').hidden = inteira;
    $('p-explica').textContent = 'Você está vendo um trecho. Para ler tudo, escolha o arquivo _chat.txt ou o .zip que o WhatsApp exportou. Ele é aberto e guardado só neste navegador.';
    $('m-inteira').hidden = false;
    $('m-inteira').textContent = inteira ? 'Tirar conversa inteira daqui' : 'Abrir conversa inteira';
    if (!inteira) $('c-sub').textContent = `Trecho: ${num(N)} mensagens`;
  }
  retomarRascunho();
  if (ARTEFATO && !inteira) avisar('Este é um trecho', 'Abrir conversa inteira', () => $('arquivo').click(), 9000);
  else if (matchMedia('(hover:none)').matches && !guarda.le('dica')) {
    guarda.poe('dica', '1');
    avisar('Toque duas vezes para favoritar', '', null, 7000);
  }
  if (ARTEFATO) return enviarNuvem();
  if (!ONLINE) return estado('Nesta versão, os favoritos ficam só neste aparelho.');
  sincronizar();
  relogio ??= setInterval(() => { if (!document.hidden) sincronizar(); }, 20000);
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && relogio) sincronizar(); });
addEventListener('online', () => { if (relogio) sincronizar(); });

async function entrar(dados, foto) {
  usarDados(dados);
  document.documentElement.style.setProperty('--foto', `url(${URL.createObjectURL(new Blob([foto], { type: 'image/webp' }))})`);
  const p = guarda.le('eu');
  if (p === '0' || p === '1') iniciar(+p); else escolherPessoa();
}
const baixar = async u => { const r = await fetch(u); if (!r.ok) throw new Error('rede'); return r.arrayBuffer(); };

async function comecar() {
  tela('carregando');
  if (!ONLINE) {
    const b64 = id => Uint8Array.from(atob($(id).textContent), c => c.charCodeAt(0));
    let dados = await abrirGz(b64('d-conversa'));
    if (ARTEFATO) {
      trechoDados = dados;
      const d = await cofre('readonly', s => s.get('conversa')).catch(() => null);
      if (d) { dados = d; inteira = true; }
    }
    await entrar(dados, b64('d-foto'));
    if (ARTEFATO) ligarNuvem();
    return;
  }
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
  const abrir = async () => {
    const [c, f] = await Promise.all([baixar('conversa.bin'), baixar('foto.bin')]);
    const [gz, foto] = await Promise.all([decifrar(segredo.chave, c), decifrar(segredo.chave, f)]);
    await entrar(await abrirGz(gz), foto);
  };
  segredo = await cofre('readonly', s => s.get('segredo')).catch(() => null);
  if (segredo) {
    try { return await abrir(); } catch (e) { if (e.name !== 'OperationError') throw e; }  // senha trocada: pede de novo
  }
  tela('f-senha');
  $('f-senha').onsubmit = async e => {
    e.preventDefault();
    const b = e.submitter || $('f-senha').querySelector('button');
    b.disabled = true; b.textContent = 'Abrindo…'; $('erro').textContent = '';
    try {
      segredo = await derivar($('senha').value, (await (await fetch('config.json')).json()).sal);
      await abrir();
      await cofre('readwrite', s => s.put(segredo, 'segredo')).catch(() => {});
      navigator.storage?.persist?.().catch(() => {});
    } catch (x) {
      $('erro').textContent = x.name === 'OperationError' ? 'Senha errada. Confira e tente de novo.' : 'Não deu para abrir. Verifique a internet e tente de novo.';
    }
    b.disabled = false; b.textContent = 'Entrar';
  };
}
comecar().catch(() => { tela('carregando'); $('carregando').textContent = 'Não deu para abrir a conversa. Atualize o navegador ou verifique a internet.'; });
