/* VOX — painel do criador: Hoje, Publis, Agenda, Dinheiro e Mídia kit.
   O painel.js chama ELOApp.show(view, api) depois do cadastro. Com a conta ligada ao banco
   (api.online()), os dados vêm do Supabase pelo VOXDB; sem ela (protótipo), o painel começa vazio
   e o que a pessoa cadastra fica guardado só neste navegador. */
{
  const root = document.documentElement;
  const el = document.querySelector('#painel .pn');
  const RM = root.classList.contains('rm') || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const KEY = 'elo-app-v1', DAY = 864e5;
  // Volta da página de pagamento do Asaas (?pagamento=ok|cancelado|expirado): abre o painel e confere o pagamento.
  let volta = '';
  {
    const q = new URLSearchParams(location.search), v = q.get('pagamento');
    if (v) {
      q.delete('pagamento');
      if (/^(ok|cancelado|expirado)$/.test(v)) volta = v;
      const s = q.toString();
      history.replaceState(null, '', location.pathname + (s ? '?' + s : '') + '#painel');
    }
  }
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const brl = n => 'R$ ' + Math.round(n || 0).toLocaleString('pt-BR');
  const I = id => `<svg class="pi" aria-hidden="true"><use href="#${id}"/></svg>`;
  const STAGES = [['contato', 'Contato'], ['proposta', 'Proposta'], ['fechado', 'Fechado'], ['entregue', 'Entregue'], ['pago', 'Pago']];
  const VIEWS = [['hoje', 'Hoje', 'i-sun'], ['publis', 'Publis', 'i-reels'], ['agenda', 'Agenda', 'i-dia'], ['dinheiro', 'Dinheiro', 'i-nota'], ['kit', 'Mídia kit', 'i-kit']];
  /* ícone do menu: contorno; o da tela aberta fica cheio. Nome curto no trilho e nas abas */
  const navIc = (k, ic) => `<span class="ic">${I(view === k ? ic + '-f' : ic)}</span>`;
  const navNm = (k, l) => k === 'kit' ? `<span class="nm"><span class="lg">${l}</span><span class="sh">Kit</span></span>` : `<span class="nm">${l}</span>`;
  const hashOf = v => v === 'hoje' ? '#painel' : '#painel-' + v;

  /* ---------- protótipo: começa vazio (nada inventado) ---------- */
  const at = (d, h = 12, m = 0) => { const x = new Date(); x.setHours(h, m, 0, 0); x.setDate(x.getDate() + d); return x.getTime(); };
  const seed = () => ({ v: 2, next: 1, lidas: true, kitPrecos: true, publis: [], agenda: [] });
  const local = () => { try { const d = JSON.parse(localStorage.getItem(KEY)); return d && d.v === 2 ? d : seed(); } catch (e) { return seed(); } };
  let D = local();
  const save = () => { if (D.remote) return; try { localStorage.setItem(KEY, JSON.stringify(D)); } catch (e) { /* segue sem salvar */ } };

  /* ---------- banco (conta de verdade) ---------- */
  const DB = window.VOXDB;
  const on = () => !!(api && api.online && api.online());
  const blank = () => ({ v: 1, remote: true, loading: true, at: 0, publis: [], agenda: [], pedidos: [], base: [0, 0, 0, 0, 0, 0], lidas: true, kitPrecos: true });
  const idOf = v => D.remote ? v : +v;
  let loading = null;
  // Lê tudo de novo do banco e redesenha a tela.
  let conferido = false;
  const conferir = () => {
    const c = D.conta;
    if (conferido || !c || !DB.pagamento) return;
    const venceu = c.renova_em && Date.parse(c.renova_em) < Date.now();
    if (!(c.assinatura_mensal && venceu) && !(c.situacao === 'atrasada')) return;
    conferido = true;
    DB.pagamento({ acao: 'conferir' }).then(r => { if (r && r.conta && D.remote) { D.conta = r.conta; if (api && !el.hidden) refresh(); } }, () => {});
  };
  const abreVolta = () => {
    if (!volta || !D.remote || !api || el.hidden) return;
    const v = volta; volta = '';
    setTimeout(() => L.plano('volta:' + v), 0);
  };
  const load = () => loading || (loading = DB.carregar()
    .then(d => { D = d; conferir(); abreVolta(); })
    .catch(e => { if (D.loading) D = Object.assign(blank(), { loading: false, erro: DB.human(e) }); else if (api) api.toast(DB.human(e)); })
    .finally(() => { loading = null; if (api && !el.hidden && el.querySelector('.pn-view')) refresh(); }));
  // Grava no banco; a tela já mudou na hora, e depois confere com o que ficou salvo.
  const sync = job => job.then(() => load(), e => { api.toast(DB.human(e)); return load(); });

  /* ---------- contas e datas ---------- */
  const P = id => D.publis.find(p => p.id === id) || { marca: '—' };
  const day0 = (t = Date.now()) => new Date(t).setHours(0, 0, 0, 0);
  const dd = t => Math.round((day0(t) - day0()) / DAY);
  const hhmm = t => { const d = new Date(t), m = d.getMinutes(); return d.getHours() + 'h' + (m ? String(m).padStart(2, '0') : ''); };
  const dayName = t => { const n = dd(t); return n === 0 ? 'hoje' : n === 1 ? 'amanhã' : n === -1 ? 'ontem' : new Date(t).toLocaleDateString('pt-BR', { weekday: 'short', day: 'numeric', month: 'short' }).replace(/\./g, ''); };
  const shortDay = t => { const n = dd(t); return n === 0 ? 'hoje' : n === 1 ? 'amanhã' : n === -1 ? 'ontem' : new Date(t).toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '') + ' ' + new Date(t).getDate(); };
  const ago = t => { const n = -dd(t); return n <= 0 ? 'hoje' : n === 1 ? 'ontem' : `há ${n} dias`; };
  const late = p => p.etapa === 'entregue' && !p.permuta && p.vence && p.vence < day0();
  const status = p => p.etapa === 'pago' ? ['ok', 'Pago'] : p.permuta ? ['swap', 'Permuta'] : late(p) ? ['late', 'Atrasado'] : ['open', 'A receber'];
  const aReceber = () => D.publis.filter(p => (p.etapa === 'fechado' || p.etapa === 'entregue') && !p.permuta).reduce((s, p) => s + p.valor, 0);
  const atrasado = () => D.publis.filter(late).reduce((s, p) => s + p.valor, 0);
  const recebido = () => D.publis.filter(p => p.etapa === 'pago' && p.pagoEm > Date.now() - 30 * DAY).reduce((s, p) => s + p.valor, 0);
  const ativas = () => D.publis.filter(p => p.etapa !== 'pago').length;
  const semana = () => D.agenda.filter(a => !a.feito && a.quando >= day0() && a.quando < day0() + 7 * DAY).length;
  const tasks = () => {
    const out = [];
    D.agenda.filter(a => !a.feito && dd(a.quando) === 0).forEach(a => out.push({ k: 'post', id: a.id, ic: 'i-dia', t: `Postar ${tag(a)}`, s: `Hoje, ${hhmm(a.quando)}`, b: 'Feito' }));
    D.publis.filter(late).forEach(p => out.push({ k: 'cobrar', id: p.id, ic: 'i-nota', t: `Cobrar ${p.marca} · ${brl(p.valor)}`, s: `O pagamento venceu ${ago(p.vence)}`, b: 'Cobrar' }));
    D.publis.filter(p => (p.etapa === 'contato' || p.etapa === 'proposta') && dd(p.desde) <= -2).forEach(p => out.push({ k: 'ver', id: p.id, ic: 'i-wa', t: `Responder ${p.marca}`, s: p.etapa === 'contato' ? `Pediu orçamento ${ago(p.desde)}` : `Proposta enviada ${ago(p.desde)}, sem resposta`, b: 'Ver' }));
    return out;
  };
  const months = () => {
    const base = D.base || [0, 0, 0, 0, 0, 0], now = new Date();
    return base.map((b, i) => {
      const d = new Date(now.getFullYear(), now.getMonth() - 5 + i, 1);
      const v = b + D.publis.filter(p => p.etapa === 'pago' && p.pagoEm && new Date(p.pagoEm).getMonth() === d.getMonth() && new Date(p.pagoEm).getFullYear() === d.getFullYear()).reduce((s, p) => s + p.valor, 0);
      return { l: d.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', ''), v, cur: i === 5 };
    });
  };

  /* ---------- pedaços ---------- */
  let api = null, view = 'hoje', focusId = null, filt = 'todas';
  const tag = a => a.publi ? `${a.tipo} · ${P(a.publi).marca}` : a.tipo;
  const inis = s => String(s || '?').trim().split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase();
  const who = p => `<div class="who"><span class="who-i" aria-hidden="true">${esc(inis(p.marca))}</span><div><b>${esc(p.marca)}</b><small>${esc(p.contato || 'Sem contato')}</small></div></div>`;
  const kitN = () => D.remote ? [D.visitas || 0, (D.pedidos || []).filter(x => Date.parse(x.criado_em) > Date.now() - 7 * DAY).length] : [0, 0];
  // Conta e plano: do banco, ou (no protótipo) guardados só neste navegador.
  const demoConta = () => D.demoConta || { plano: 'pro', situacao: 'teste', teste_ate: new Date(at(14, 23, 59)).toISOString(), renova_em: null,
    dias_de_teste: 14, acesso: true, periodo: null, assinatura_mensal: false, plano_em_uso: 'pro' };
  const conta = () => D.remote ? D.conta : demoConta();
  const diaMes = t => { const d = new Date(t); return d.toLocaleDateString('pt-BR', { day: 'numeric', month: 'short', year: d.getFullYear() === new Date().getFullYear() ? undefined : 'numeric' }).replace('.', ''); };
  const planInfo = () => {
    const c = conta();
    if (!c) return ['Plano Pro', '14 dias grátis restantes', 100];
    const nome = c.plano === 'essencial' || c.plano === 'comeco' ? 'Plano Essencial' : c.plano === 'agencia' ? 'Plano Agência' : 'Plano Pro';
    const pixPend = !c.assinatura_mensal && !!c.pix_pendente;
    if (c.acesso === false) return [nome, pixPend ? 'Falta pagar o primeiro Pix' : c.situacao === 'teste' ? 'O teste grátis acabou' : 'Assinatura inativa', 0];
    if (c.situacao === 'teste') { const n = c.dias_de_teste; return ['Plano Pro', `${n} ${n === 1 ? 'dia grátis restante' : 'dias grátis restantes'}`, Math.max(4, Math.min(100, Math.round(n / 14 * 100)))]; }
    if (c.situacao === 'atrasada') return [nome, 'Pagamento pendente', 100];
    if (c.situacao === 'cancelada' && c.renova_em) return [nome, `Cancelado · usa até ${diaMes(c.renova_em)}`, 100];
    if (c.periodo === 'anual' && c.renova_em) return [nome, `Anual · até ${diaMes(c.renova_em)}`, 100];
    if (c.periodo === 'mensal' && c.renova_em) return [nome, `${c.metodo_mensal === 'pix' ? 'Próximo Pix' : 'Próxima cobrança'}: ${diaMes(c.renova_em)}`, 100];
    if (c.plano_em_uso === 'essencial' || c.plano_em_uso === 'comeco') return ['Plano Essencial', 'Até 5 publis em andamento', 100];
    return [nome, 'Assinatura ativa', 100];
  };
  const assinante = c => !!c && (!!c.assinatura_mensal || (c.situacao === 'ativa' && c.acesso !== false) || (c.situacao === 'cancelada' && c.acesso !== false));
  // Faixa no topo das telas: primeiro Pix por pagar, teste acabando, teste acabado, cobrança recusada, Pix do mês vencendo.
  const faixa = () => {
    const c = conta();
    if (!c) return '';
    let t = '', b = '', foco = '';
    if (!c.assinatura_mensal && c.pix_pendente) {
      // começou a assinar no Pix: o plano só vale depois que o primeiro Pix é pago
      t = c.acesso === false ? 'Falta pagar o primeiro Pix para ativar seu plano e voltar a editar.'
        : 'Falta pagar o primeiro Pix para ativar seu plano. Pode pagar agora, sem perder nenhum dia.';
      b = 'Pagar o Pix'; foco = 'pix';
    } else if (c.acesso === false) {
      t = c.situacao === 'teste' ? 'Seu teste grátis acabou. Seus dados continuam aqui: escolha um plano para voltar a criar e editar.'
        : 'Sua assinatura não está ativa. Seus dados continuam aqui: assine de novo para voltar a editar.';
      b = 'Escolher plano';
    } else if (c.situacao === 'atrasada' && c.metodo_mensal === 'pix') { t = 'Seu Pix do mês venceu. Pague para não perder o acesso.'; b = 'Pagar o Pix'; foco = 'pix'; }
    else if (c.situacao === 'atrasada') { t = 'Não conseguimos cobrar seu cartão. Troque o cartão para não perder o acesso.'; b = 'Trocar cartão'; foco = 'cartao'; }
    else if (c.assinatura_mensal && c.metodo_mensal === 'pix' && c.situacao === 'ativa' && c.renova_em && Date.parse(c.renova_em) - Date.now() < 3 * DAY) {
      // o Pix não é cobrado sozinho: lembra perto do vencimento
      const n = Math.max(0, Math.round((day0(Date.parse(c.renova_em)) - day0()) / DAY));
      t = n === 0 ? 'O Pix do mês vence hoje. Pague pelo VOX para não perder o acesso.' : `O Pix do mês vence em ${n} ${n === 1 ? 'dia' : 'dias'}. Já dá para pagar pelo VOX.`;
      b = 'Pagar o Pix'; foco = 'pix';
    }
    else if (c.situacao === 'teste' && c.dias_de_teste <= 3) {
      const n = c.dias_de_teste;
      t = `Seu teste grátis acaba em ${n} ${n === 1 ? 'dia' : 'dias'}. Assine agora e só pague quando ele acabar.`; b = 'Escolher plano';
    }
    return t ? `<div class="pn-faixa${c.acesso === false ? ' forte' : ''}" role="status"><p>${t}</p><button type="button" class="pn-btn pri" data-plano="${foco}">${b}</button></div>` : '';
  };
  const go = (path, label = 'Abrir') => `<a class="pn-go" href="${path}" aria-label="${label}">${I('arr')}</a>`;
  const ini = () => { const n = (api.state().nome || '').trim().split(/\s+/); return ((n[0] || 'E')[0] + (n[1] ? n[1][0] : '')).toUpperCase(); };
  const avIn = () => api.state().foto ? `<img src="${esc(api.state().foto)}" alt="">` : esc(ini());
  const first = () => (api.state().nome || '').trim().split(/\s+/)[0] || '';
  const head = (h1, sub, right = '') => `<div class="pn-head"><div><h1 id="onb-title" tabindex="-1">${h1}</h1>${sub ? `<p>${sub}</p>` : ''}</div>${right}</div>`;
  const agRow = a => { const p = a.publi ? P(a.publi) : {}; return `<li class="ag-row${a.feito ? ' done' : ''}"><span class="ag-time">${hhmm(a.quando)}<small>${shortDay(a.quando)}</small></span><div><b>${esc(tag(a))}</b><small>${esc(p.entregas || '')}</small></div><button type="button" class="tick" data-tick="${a.id}" aria-pressed="${!!a.feito}" aria-label="Marcar ${esc(tag(a))} como feito">${I('i-check')}</button></li>`; };
  const weekStrip = () => {
    const days = [...Array(7)].map((_, i) => day0() + i * DAY);
    return `<div class="wk">${days.map(t => { const has = D.agenda.some(a => !a.feito && day0(a.quando) === t); return `<button type="button" class="${dd(t) === 0 ? 'now ' : ''}${has ? 'has' : ''}" data-day="${t}" aria-label="${new Date(t).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric' })}${has ? ', tem entrega' : ''}"><small>${new Date(t).toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '')}</small><b>${new Date(t).getDate()}</b><i></i></button>`; }).join('')}</div>`;
  };
  const upcoming = n => D.agenda.filter(a => !a.feito && a.quando >= day0()).sort((a, b) => a.quando - b.quando).slice(0, n);
  const bars = () => { const m = months(), max = Math.max(...m.map(x => x.v), 1); return `<div class="mbar">${m.map(x => `<div class="${x.cur ? 'cur' : ''}" title="${x.l}: ${brl(x.v)}"><i style="--h:${Math.round(x.v / max * 100)}%"></i><small>${x.l}</small></div>`).join('')}</div>`; };
  const payRows = list => list.map(p => { const [c, l] = status(p), dt = p.etapa === 'pago' ? p.pagoEm : p.vence; return `<tr><td>${who(p)}</td><td>${esc(p.entregas)}</td><td>${dt ? dayName(dt) : '—'}</td><td class="r">${brl(p.valor)}</td><td><span class="st ${c}">${l}</span></td></tr>`; }).join('');

  /* ---------- telas ---------- */
  const V = {
    hoje: () => {
      const t = tasks(), n = t.length, h = new Date().getHours();
      const oi = h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite';
      const fun = STAGES.map(([k, l]) => { const ps = D.publis.filter(p => p.etapa === k); return { k, l, c: ps.length, v: ps.reduce((s, p) => s + p.valor, 0) }; });
      const fmax = Math.max(...fun.map(f => f.v), 1);
      const pays = D.publis.filter(p => p.etapa !== 'contato' && p.etapa !== 'proposta').sort((a, b) => (b.pagoEm || b.vence || 0) - (a.pagoEm || a.vence || 0)).slice(0, 5);
      return `${head(`${oi}${first() ? ', ' + esc(first()) : ''}.`, '', `<span class="pn-date">${new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })}</span>`)}
      <div class="pn-grid">
        <section class="pn-card c-hero" aria-labelledby="t-hoje">
          <div class="tx">
            <h2 id="t-hoje">${n ? `Hoje você tem ${n} ${n === 1 ? 'coisa' : 'coisas'} <em>para resolver.</em>` : 'Tudo em dia. <em>Bora criar.</em>'}</h2>
            ${n ? `<ul class="tasks">${t.map(x => `<li class="task" data-task="${x.k}-${x.id}"><span class="ti">${I(x.ic)}</span><div><b>${esc(x.t)}</b><small>${esc(x.s)}</small></div><button type="button" data-act="${x.k}" data-id="${x.id}">${x.b}</button></li>`).join('')}</ul>` : '<p class="zero">Nenhuma entrega, cobrança ou resposta pendente para hoje.</p>'}
          </div>
          <div class="ph"><img src="assets/img/celular.webp" alt="" width="928" height="1152"></div>
          <div class="pk-row">
              <div class="kpi"><span>A receber</span><b>${brl(aReceber())}</b></div>
              <div class="kpi"><span>Recebido em 30 dias</span><b>${brl(recebido())}</b></div>
              <div class="kpi"><span>Publis ativas</span><b>${ativas()}</b></div>
              <div class="kpi"><span>Entregas na semana</span><b>${semana()}</b></div>
            </div>

        </section>
        <section class="pn-card c-ag" aria-labelledby="t-ag">
          <div class="pn-ch"><div><h2 id="t-ag">Agenda</h2><p>Próximas entregas</p></div>${go('#painel-agenda', 'Abrir agenda')}</div>
          ${weekStrip()}
          <ul class="ag-list">${upcoming(4).map(agRow).join('') || '<li class="ag-row"><div><small>Nada marcado nos próximos dias.</small></div></li>'}</ul>
        </section>
        <section class="pn-card c-fun" aria-labelledby="t-fun">
          <div class="pn-ch"><div><h2 id="t-fun">Suas publis</h2><p>Onde cada uma está agora</p></div>${go('#painel-publis', 'Abrir publis')}</div>
          <ul class="fun">${fun.map((f, i) => `<li><a href="#painel-publis" data-stage="${f.k}"><span>${f.l}<b>${f.c}</b></span><em>${brl(f.v)}</em><i style="--w:${Math.max(4, Math.round(f.v / fmax * 100))}%;--o:${(0.35 + i * 0.16).toFixed(2)}"></i></a></li>`).join('')}</ul>
        </section>
        <section class="pn-card c-mon" aria-labelledby="t-mon">
          <div class="pn-ch"><div><h2 id="t-mon">Dinheiro</h2><p>Recebido por mês</p></div>${go('#painel-dinheiro', 'Abrir dinheiro')}</div>
          <div class="mon-top"><b>${brl(aReceber())}</b><span>a receber${atrasado() ? ` · ${brl(atrasado())} atrasado` : ''}</span></div>
          ${bars()}
        </section>
        <section class="pn-card c-kit" aria-labelledby="t-kit">
          <div class="pn-ch"><div><h2 id="t-kit">Mídia kit</h2><p>O que as marcas vão ver</p></div>${go('#painel-kit', 'Abrir mídia kit')}</div>
          <div class="kit-mini"><span class="pn-av">${avIn()}</span><div><b>${esc(api.state().nome || 'Seu nome')}</b><small>${api.state().ig ? '@' + esc(String(api.state().ig).replace(/^@/, '')) : 'Prévia do seu kit'}</small></div></div>
          <div class="kit-stats"><div><span>Visitas na semana</span><b>${kitN()[0]}</b></div><div><span>Pedidos de orçamento</span><b>${kitN()[1]}</b></div></div>
          <a class="pn-btn" href="#painel-kit">${I('arr')}Ver mídia kit</a>
        </section>
        <section class="pn-card c-pay" aria-labelledby="t-pay">
          <div class="pn-ch"><div><h2 id="t-pay">Pagamentos</h2><p>Últimas cobranças e recebimentos</p></div>${go('#painel-dinheiro', 'Abrir dinheiro')}</div>
          <table class="ptab"><thead><tr><th>Marca</th><th>Publi</th><th>Data</th><th>Valor</th><th>Situação</th></tr></thead><tbody>${payRows(pays)}</tbody></table>
        </section>
      </div>`;
    },
    publis: () => {
      const cols = STAGES.map(([k, l], i) => {
        const ps = D.publis.filter(p => p.etapa === k).sort((a, b) => b.desde - a.desde), nx = STAGES[i + 1];
        return `<section class="bcol" id="col-${k}" aria-label="${l}"><div class="col-h"><b>${l}<span>${ps.length}</span></b><small>${brl(ps.reduce((s, p) => s + p.valor, 0))}</small></div><div class="col-b">${ps.map(p => `<article class="pc${focusId === p.id ? ' hl' : ''}" id="pc-${p.id}">${who(p)}<p class="pc-e">${esc(p.entregas)}</p><div class="pc-f"><b>${p.permuta ? 'Permuta · ' : ''}${brl(p.valor)}</b><span>${p.etapa === 'pago' ? 'Pago ' + dayName(p.pagoEm) : p.vence ? 'Vence ' + dayName(p.vence) : 'Desde ' + dayName(p.desde)}</span></div>${nx ? `<button type="button" class="pc-mv" data-move="${p.id}">Mover para ${nx[1]}${I('arr-r')}</button>` : ''}</article>`).join('') || '<p class="col-z">Nenhuma publi aqui.</p>'}</div></section>`;
      }).join('');
      return `${head('Publis', 'Cada publi anda por cinco etapas, do primeiro contato ao Pix.', '<button type="button" class="pn-btn pri" data-new>' + I('i-plus') + 'Nova publi</button>')}
        <div class="stages" role="group" aria-label="Ir para a etapa">${STAGES.map(([k, l]) => `<button type="button" class="chip" data-col="${k}" aria-pressed="false">${l}<b>${D.publis.filter(p => p.etapa === k).length}</b></button>`).join('')}</div>
        <div class="board" tabindex="0" aria-label="Quadro de publis">${cols}</div>`;
    },
    agenda: () => {
      const items = D.agenda.filter(a => a.quando >= day0() - DAY).sort((a, b) => a.quando - b.quando);
      const groups = [];
      items.forEach(a => { const k = day0(a.quando); let g = groups.find(x => x.k === k); if (!g) groups.push(g = { k, a: [] }); g.a.push(a); });
      return `${head('Agenda', 'Tudo que você combinou de postar, com lembrete antes.', '<button type="button" class="pn-btn pri" data-new>' + I('i-plus') + 'Nova publi</button>')}
        <div class="pn-two">
          <section class="pn-card"><div class="pn-ch"><div><h2>Esta semana</h2><p>Toque num dia para ir até ele</p></div></div>${weekStrip()}
            <label class="sw"><span>Lembrete no WhatsApp antes de cada entrega</span><input type="checkbox" ${api.state().wppDone ? 'checked' : ''} data-wpp></label></section>
          <section class="pn-card">${groups.map(g => `<h2 class="day-h" id="day-${g.k}">${dayName(g.k)}${Math.abs(dd(g.k)) <= 1 ? ', ' + new Date(g.k).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long' }) : ''}</h2><ul class="ag-list">${g.a.map(agRow).join('')}</ul>`).join('') || '<p class="col-z">Nada marcado. Feche uma publi para aparecer aqui.</p>'}</section>
        </div>`;
    },
    dinheiro: () => {
      const F = { todas: () => true, receber: p => status(p)[0] === 'open', atrasadas: late, pagas: p => p.etapa === 'pago' };
      const list = D.publis.filter(p => p.etapa !== 'contato' && p.etapa !== 'proposta').filter(F[filt]).sort((a, b) => (late(b) - late(a)) || ((a.etapa === 'pago') - (b.etapa === 'pago')) || ((a.vence || 0) - (b.vence || 0)));
      return `${head('Dinheiro', 'Quanto entra, quando entra e quem está atrasado.')}
        <div class="kpi3"><div class="pn-card"><span>A receber</span><b>${brl(aReceber())}</b></div><div class="pn-card"><span>Recebido em 30 dias</span><b>${brl(recebido())}</b></div><div class="pn-card late"><span>Atrasado</span><b>${brl(atrasado())}</b></div></div>
        <div class="pn-two">
          <section class="pn-card"><div class="pn-ch"><div><h2>Recebido por mês</h2><p>Últimos seis meses</p></div></div>${bars()}</section>
          <section class="pn-card"><div class="pn-ch"><div><h2>Cobranças</h2><p>Cobre pelo WhatsApp com a mensagem pronta</p></div></div>
            <div class="filters" role="group" aria-label="Filtrar cobranças">${[['todas', 'Todas'], ['receber', 'A receber'], ['atrasadas', 'Atrasadas'], ['pagas', 'Pagas']].map(([k, l]) => `<button type="button" class="chip" data-filt="${k}" aria-pressed="${filt === k}">${l}</button>`).join('')}</div>
            <ul class="bills">${list.map(p => { const [c, l] = status(p); return `<li class="bill-r">${who(p)}<div class="bill-m"><span class="v">${brl(p.valor)}</span><span class="st ${c}">${l}</span>${p.etapa !== 'pago' && !p.permuta ? `<button type="button" class="pn-btn" data-act="cobrar" data-id="${p.id}">Cobrar</button><button type="button" class="pn-btn" data-paid="${p.id}">Recebi</button>` : ''}</div></li>`; }).join('') || '<li class="col-z">Nada por aqui.</li>'}</ul>
          </section>
        </div>`;
    },
    kit: () => `${head('Mídia kit', 'A página que as marcas veem quando você manda seu link.')}
      <div class="kitpage">
        <div class="kit-stage">${api.kitHTML(D.kitPrecos)}</div>
        <div class="pn-stack">
          <section class="pn-card"><div class="pn-ch"><div><h2>Seu link</h2><p>Em breve</p></div></div>
            <p class="col-z">O link público do mídia kit, para colocar na bio e mandar para as marcas, ainda está sendo preparado.</p></section>
          <section class="pn-card"><div class="pn-ch"><div><h2>Perfil</h2><p>Foto, capa, nome e descrição, como num perfil de rede social.</p></div></div>
            <button type="button" class="pn-btn pri" data-perfil>${I('i-cam')}Editar perfil</button>
            <label class="sw" style="margin-top:14px"><span>Mostrar tabela de preços</span><input type="checkbox" data-kitp ${D.kitPrecos ? 'checked' : ''}></label>
            <label class="sw"><span>Botão "Pedir orçamento"</span><input type="checkbox" checked disabled></label></section>
          <section class="pn-card"><div class="pn-ch"><div><h2>Seus preços</h2><p>Aparecem no mídia kit. Deixe em branco o que você não faz.</p></div></div>
            <div class="prices">${api.rows().map((r, i) => `<label><span>${esc(r)}</span><span class="money">R$ <input type="text" inputmode="numeric" data-preco="${i}" value="${api.prices()[i] || ''}" placeholder="0" aria-label="Preço de ${esc(r)}"></span></label>`).join('')}</div></section>
          <section class="pn-card"><div class="pn-ch"><div><h2>Esta semana</h2></div></div>
            <div class="kit-stats" style="margin:0"><div><span>Visitas</span><b>${kitN()[0]}</b></div><div><span>Pedidos de orçamento</span><b>${kitN()[1]}</b></div></div></section>
        </div>
      </div>`
  };

  /* ---------- montagem ---------- */
  const links = () => VIEWS.map(([k, l, ic]) => { const n = k === 'hoje' ? tasks().length : 0; return `<li><a href="${hashOf(k)}" ${view === k ? 'aria-current="page"' : ''}>${navIc(k, ic)}${navNm(k, l)}${n ? `<span class="n">${n}</span>` : ''}</a></li>`; }).join('');
  const shell = () => {
    el.innerHTML = `
      <aside class="pn-nav dark">
        <a class="pn-brand" href="#painel" aria-label="VOX, ir para Hoje"><span class="pn-lg"><svg viewBox="0 0 100 100" aria-hidden="true"><use href="#mark"/></svg></span><svg class="pn-wm" aria-hidden="true"><use href="#wm"/></svg></a>
        <nav aria-label="Seções do painel"><ul class="pn-links"></ul></nav>
        <div class="pn-foot">
          <div class="pn-plan"></div>
          <button type="button" data-menu="me"><span class="ic">${I('i-gear')}</span><span class="nm">Ajustes</span></button>
          <button type="button" data-out><span class="ic">${I('i-out')}</span><span class="nm"><span class="lg">Voltar ao site</span><span class="sh">Site</span></span></button>
        </div>
      </aside>
      <div class="pn-col">
        <header class="pn-top">
          <a class="pn-mob" href="#painel" aria-label="Ir para Hoje"><span class="pn-lg" style="background:var(--bordo);color:var(--cream)"><svg viewBox="0 0 100 100" aria-hidden="true"><use href="#mark"/></svg></span><b class="pn-title"></b></a>
          <button type="button" class="pn-search" data-menu="busca" aria-label="Buscar">${I('i-search')}<span>Buscar marca, publi ou tela</span><kbd>Ctrl K</kbd></button>
          <span class="pn-sp"></span>
          <button type="button" class="pn-ic" data-menu="avisos" aria-label="Avisos">${I('i-bell')}<span class="dot"${D.lidas ? ' hidden' : ''}></span></button>
          <button type="button" class="pn-new" data-new>${I('i-plus')}Nova publi</button>
          <button type="button" class="pn-me" data-menu="me" aria-label="Seu perfil"><span class="pn-av">${avIn()}</span>${I('i-chev')}</button>
        </header>
        <section class="pn-view" aria-label="Conteúdo"></section>
      </div>
      <nav class="pn-tabs" aria-label="Seções do painel"></nav>
      <button type="button" class="pn-fab" data-new aria-label="Nova publi">${I('i-plus')}</button>
      <div class="pn-layer" role="dialog" aria-modal="true" aria-label="Janela"><div class="pn-bd" data-x></div><div class="pn-sheet"></div></div>`;
    const kb = el.querySelector('.pn-search kbd');
    if (kb && /Mac|iPhone|iPad/.test(navigator.platform)) kb.textContent = '⌘ K';
  };
  const paint = () => {
    const lbl = VIEWS.find(v => v[0] === view)[1];
    el.querySelector('.pn-links').innerHTML = links();
    el.querySelector('.pn-tabs').innerHTML = VIEWS.map(([k, l, ic]) => `<a href="${hashOf(k)}" ${view === k ? 'aria-current="page"' : ''}>${navIc(k, ic)}<span>${k === 'kit' ? 'Kit' : l}</span></a>`).join('');
    el.querySelector('.pn-title').textContent = lbl;
    el.querySelector('.pn-me .pn-av').innerHTML = avIn();
    const [pb, ps, pw] = planInfo();
    el.querySelector('.pn-plan').innerHTML = `<b>${pb}</b><small>${esc(ps)}</small><div class="pn-bar"><i style="width:${pw}%"></i></div>
      <button type="button" class="pn-plan-b" data-plano>${assinante(conta()) ? 'Plano e pagamento' : 'Assinar'}${I('arr-r')}</button>`;
    const dot = el.querySelector('.pn-ic .dot'); if (dot) dot.hidden = !!D.lidas;
    const box = el.querySelector('.pn-view');
    if (D.remote && (D.loading || D.erro)) {
      box.innerHTML = `<div class="pn-in"><div class="pn-wait" role="status">${D.erro ? `<p>${esc(D.erro)}</p><button type="button" class="pn-btn pri" data-retry>Tentar de novo</button>` : `<span class="pn-spin" aria-hidden="true"></span><p>Carregando seus dados…</p>`}</div></div>`;
      return;
    }
    box.innerHTML = `<div class="pn-in">${faixa()}${V[view]()}${D.remote ? '' : '<p class="pn-note">Protótipo: o que você cadastra fica só neste navegador. Nada é enviado para um servidor.</p>'}</div>`;
    if (view === 'publis' && focusId) {
      const c = el.querySelector('#pc-' + focusId);
      if (c) { c.scrollIntoView({ block: 'nearest', inline: 'start', behavior: RM ? 'auto' : 'smooth' }); setTimeout(() => c.classList.remove('hl'), 2400); }
      focusId = null;
    }
  };
  const refresh = () => { const sc = el.querySelector('.pn-view').scrollTop; paint(); el.querySelector('.pn-view').scrollTop = sc; };

  /* ---------- camadas ---------- */
  let opener = null;
  const layer = () => el.querySelector('.pn-layer');
  const openLayer = (kind, html, label, cls = '') => {
    opener = document.activeElement;
    const L = layer();
    L.dataset.kind = kind; L.setAttribute('aria-label', label);
    L.querySelector('.pn-sheet').className = 'pn-sheet ' + cls;
    L.querySelector('.pn-sheet').innerHTML = html;
    L.classList.add('on');
    const f = L.querySelector('input,textarea,select,button:not([data-x])');
    if (f) f.focus();
  };
  const closeLayer = () => {
    const L = layer(); if (!L || !L.classList.contains('on')) return false;
    L.classList.remove('on');
    if (window.VOXPay) VOXPay.fechou();
    if (opener && opener.focus) opener.focus();
    return true;
  };
  const msgFor = p => `Oi, ${p.contato || 'tudo bem'}! Tudo certo por aí?\n\nPassando para lembrar do pagamento da publi da ${p.marca} (${p.entregas}), no valor de ${brl(p.valor)}${p.vence ? `, que venceu ${ago(p.vence)}` : ''}.\n\nMinha chave Pix: ${api.state().email || 'seu e-mail'}\n\nQualquer coisa, me chama. Valeu!`;
  const L = {
    busca: () => openLayer('modal', `<div class="srch">${I('i-search')}<input type="search" data-q placeholder="Buscar marca, publi ou tela" aria-label="Buscar" autocomplete="off"></div><ul class="res"></ul>`, 'Buscar', 'up'),
    avisos: () => {
      const novos = D.remote && (D.pedidos || []).some(x => !x.lido_em);
      D.lidas = true; save(); const dot = el.querySelector('.pn-ic .dot'); if (dot) dot.hidden = true;
      const ped = (D.pedidos || []).slice(0, 5).map(x => `<div class="ntf${x.lido_em ? '' : ' new'}"><span class="ri">${I('i-wa')}</span><div><p>${esc(x.marca)} pediu orçamento pelo seu mídia kit.</p><small>${ago(Date.parse(x.criado_em))}</small></div></div>`);
      const tk = tasks().filter(x => x.k !== 'ver').map(x => `<div class="ntf"><span class="ri">${I(x.ic)}</span><div><p>${esc(x.t)}</p><small>${esc(x.s)}</small></div></div>`);
      const pg = D.publis.filter(p => p.etapa === 'pago' && p.pagoEm > Date.now() - 14 * DAY && !p.permuta).map(p => `<div class="ntf"><span class="ri">${I('i-nota')}</span><div><p>Pagamento de ${brl(p.valor)} da ${esc(p.marca)} registrado.</p><small>${ago(p.pagoEm)}</small></div></div>`);
      const all = [...ped, ...tk, ...pg];
      openLayer('pop', `<div class="pop-h"><b>Avisos</b><button type="button" data-x>Fechar</button></div>${all.join('') || '<p class="col-z">Nenhum aviso por enquanto.</p>'}`, 'Avisos');
      if (novos) sync(DB.lerPedidos());
    },
    me: t => {
      const S = api.state();
      openLayer(t && t.closest('.pn-nav') ? 'modal' : 'pop', `<div class="menu-h"><span class="pn-av">${avIn()}</span><div><b>${esc(S.nome || 'Seu perfil')}</b><small>${esc(S.email || '')}</small></div></div>
        <ul class="menu-l">
          <li><button type="button" data-perfil>${I('i-cam')}<span>Editar perfil<small>Foto, capa e descrição</small></span></button></li>
          <li><a href="#painel-kit">${I('i-kit')}<span>Meu mídia kit<small>Prévia e preços</small></span></a></li>
          <li><button type="button" data-plano>${I('star')}<span>Plano e pagamento<small>${planInfo()[0]} · ${esc(planInfo()[1])}</small></span></button></li>
          <li><button type="button" data-redo>${I('i-pen')}<span>Refazer o cadastro<small>Responder as duas perguntas de novo</small></span></button></li>
          ${D.remote ? `<li><button type="button" data-logout>${I('i-out')}<span>Sair da conta<small>${esc(S.email || '')}</small></span></button></li>
          <li><button type="button" data-apagar>${I('i-x')}<span>Excluir minha conta<small>Apaga sua conta e todos os dados</small></span></button></li>`
          : `<li><button type="button" data-reset>${I('i-reels')}<span>Começar do zero<small>Apaga as publis e a agenda deste navegador</small></span></button></li>`}
          <li><button type="button" data-out>${I('i-out')}<span>Voltar ao site</span></button></li>
        </ul>`, 'Seu perfil');
    },
    plano: foco => {
      if (!window.VOXPay) { api.toast('Não deu para abrir os planos agora.'); return; }
      openLayer('modal', '<div class="ck"></div>', 'Plano e pagamento', 'ck-sheet');
      VOXPay.abrir({
        box: layer().querySelector('.ck'), online: !!D.remote, conta: Object.assign({}, conta()), toast: api.toast,
        pronto: c => { if (D.remote) { D.conta = c; load(); } else { D.demoConta = c; save(); } refresh(); },
        demoPag: novo => { if (D.remote) return []; D.demoPag = D.demoPag || []; if (novo) { D.demoPag.unshift(novo); save(); } return D.demoPag; }
      }, foco);
    },
    perfil: () => {
      const S = api.state(); pf = {};
      openLayer('modal', `<h2>Editar perfil</h2><p>É assim que as marcas veem você no mídia kit.</p>
        <div class="pf-top">
          <div class="pf-capa"></div>
          <div class="pf-capa-acts"><button type="button" class="pf-chip" data-pf-pick="capa">${I('i-cam')}<span>Trocar capa</span></button><button type="button" class="pf-chip pf-sq" data-pf-rm="capa" aria-label="Remover a capa">${I('i-x')}</button></div>
          <div class="pf-me"><button type="button" class="pf-av" data-pf-pick="foto" aria-label="Trocar a foto de perfil"><span class="pf-av-in"></span><i>${I('i-cam')}</i></button>
            <button type="button" class="pf-rm" data-pf-rm="foto">Remover foto</button></div>
        </div>
        <p class="pf-dica">Capa deitada (o ideal é 1500 × 500) e foto quadrada. JPG, PNG ou WebP.</p>
        <form class="pn-form" data-pf-form novalidate>
          <label class="pn-fld"><span>Nome</span><input name="nome" required maxlength="120" autocomplete="name" placeholder="Como as marcas te chamam" value="${esc(S.nome)}"></label>
          <div class="pn-row2">
            <label class="pn-fld"><span>@ no Instagram</span><input name="ig" maxlength="31" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="seuperfil" value="${esc((S.ig || '').replace(/^@/, ''))}"></label>
            <label class="pn-fld"><span>Cidade</span><input name="cidade" maxlength="80" autocomplete="address-level2" placeholder="Onde você cria" value="${esc(S.cidade)}"></label>
          </div>
          <label class="pn-fld"><span>Descrição <small class="pf-n"></small></span><textarea name="bio" data-pf-bio maxlength="200" placeholder="Em uma frase: o que você faz e para quem.">${esc(api.bioNow())}</textarea></label>
          <p class="ck-erro" role="alert" hidden></p>
          <div class="pn-acts"><button type="button" class="pn-btn" data-x>Cancelar</button><button type="submit" class="pn-btn pri">Salvar perfil</button></div>
        </form>
        <input type="file" class="pf-file" accept="image/*" data-pf-file="foto" tabindex="-1" aria-hidden="true">
        <input type="file" class="pf-file" accept="image/*" data-pf-file="capa" tabindex="-1" aria-hidden="true">`, 'Editar perfil', 'pf-sheet');
      pfPaint(); pfConta();
    },
    apagar: () => openLayer('modal', `<h2>Excluir sua conta?</h2><p>Isso apaga para sempre sua conta, suas publis, sua agenda, suas cobranças, seus preços e seu mídia kit. Se você tiver assinatura, ela é cancelada junto. Não dá para desfazer.</p>
      <div class="pn-acts"><button type="button" class="pn-btn" data-x>Cancelar</button><button type="button" class="pn-btn pri" data-apagar-sim>Excluir para sempre</button></div>`, 'Excluir conta'),
    nova: () => openLayer('modal', `<h2>Nova publi</h2><p>Só a marca é obrigatória. O resto você completa depois.</p>
      <form class="pn-form" data-form="nova" novalidate>
        <label class="pn-fld"><span>Marca</span><input name="marca" required autocomplete="off" placeholder="Nome da marca"></label>
        <div class="pn-fld"><label for="pn-ent"><span>O que vai entregar</span></label><input id="pn-ent" name="entregas" autocomplete="off" placeholder="Reels, stories, TikTok…">
          <div class="quick">${['1 Reels', '3 stories', '1 TikTok', 'Fotos no feed'].map(q => `<button type="button" data-q-add="${q}">+ ${q}</button>`).join('')}</div></div>
        <div class="pn-row2">
          <label class="pn-fld"><span>Valor (R$)</span><input name="valor" inputmode="numeric" placeholder="${api.prices()[1] || 0}"></label>
          <label class="pn-fld"><span>Data da entrega</span><input name="data" type="date"></label>
        </div>
        <label class="pn-fld"><span>Etapa</span><select name="etapa">${STAGES.slice(0, 3).map(([k, l]) => `<option value="${k}">${l}</option>`).join('')}</select></label>
        <label class="sw"><span>É permuta</span><input type="checkbox" name="permuta"></label>
        <div class="pn-acts"><button type="button" class="pn-btn" data-x>Cancelar</button><button type="submit" class="pn-btn pri">Criar publi</button></div>
      </form>`, 'Nova publi'),
    cobrar: id => {
      const p = P(id), m = msgFor(p);
      openLayer('modal', `<h2>Cobrar ${esc(p.marca)}</h2><p>Mensagem pronta para mandar no WhatsApp de ${esc(p.contato || 'quem cuida da marca')}.</p>
        <div class="msgbox">${esc(m)}</div>
        <div class="pn-acts"><button type="button" class="pn-btn" data-paid="${p.id}">Já recebi</button><button type="button" class="pn-btn" data-copymsg="${p.id}">Copiar mensagem</button><a class="pn-btn pri" href="https://wa.me/?text=${encodeURIComponent(m)}" target="_blank" rel="noopener">Abrir no WhatsApp</a></div>`, 'Cobrar');
    }
  };
  const results = q => {
    q = q.trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
    const norm = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
    const vs = VIEWS.filter(([, l]) => !q || norm(l).includes(q)).map(([k, l, ic]) => `<li><button type="button" data-nav="${k}"><span class="ri">${I(ic)}</span><span>${l}<small>Ir para a tela</small></span></button></li>`);
    const ps = D.publis.filter(p => q && (norm(p.marca).includes(q) || norm(p.contato || '').includes(q) || norm(p.entregas || '').includes(q))).map(p => `<li><button type="button" data-find="${p.id}"><span class="ri">${I('i-reels')}</span><span>${esc(p.marca)}<small>${STAGES.find(s => s[0] === p.etapa)[1]} · ${brl(p.valor)}</small></span></button></li>`);
    const ac = !q || 'nova publi criar'.includes(q) ? [`<li><button type="button" data-new><span class="ri">${I('i-plus')}</span><span>Nova publi<small>Criar</small></span></button></li>`] : [];
    return (ps.length ? `<li class="res-h">Publis</li>${ps.join('')}` : '') + (vs.length ? `<li class="res-h">Telas</li>${vs.join('')}` : '') + (ac.length ? `<li class="res-h">Ações</li>${ac.join('')}` : '') || '<li class="res-h">Nada encontrado.</li>';
  };

  /* ---------- perfil: foto, capa e descrição ---------- */
  // pf guarda o que mudou na janela: undefined = igual, null = tirar, { blob, url } = imagem nova.
  let pf = {};
  const pfSheet = () => layer().querySelector('.pf-sheet');
  const pfCur = t => pf[t] === undefined ? (api.state()[t] || '') : pf[t] ? pf[t].url : '';
  const pfPaint = () => {
    const s = pfSheet(); if (!s) return;
    const capa = pfCur('capa'), foto = pfCur('foto');
    s.querySelector('.pf-capa').innerHTML = capa ? `<img src="${esc(capa)}" alt="Sua capa">` : '';
    s.querySelector('.pf-av-in').innerHTML = foto ? `<img src="${esc(foto)}" alt="Sua foto">` : esc(ini());
    s.querySelector('[data-pf-rm="capa"]').hidden = !capa;
    s.querySelector('[data-pf-rm="foto"]').hidden = !foto;
    s.querySelector('[data-pf-pick="capa"] span').textContent = capa ? 'Trocar capa' : 'Colocar capa';
  };
  const pfConta = () => { const s = pfSheet(); if (s) s.querySelector('.pf-n').textContent = `${s.querySelector('[data-pf-bio]').value.length}/200`; };
  const pfErro = msg => { const p = pfSheet() && pfSheet().querySelector('.ck-erro'); if (p) { p.textContent = msg || ''; p.hidden = !msg; } };
  // Corta no centro e reduz: a foto fica quadrada, a capa fica 3 × 1. No protótipo vira texto (data URL) e fica no navegador.
  const TAM = { foto: [512, 512, 0.86], capa: [1500, 500, 0.82] }, TAM_DEMO = { foto: [320, 320, 0.8], capa: [1200, 400, 0.78] };
  const prepara = (file, tipo) => new Promise((ok, falha) => {
    if (!file || !/^image\//.test(file.type)) return falha(new Error('Escolha um arquivo de imagem (JPG, PNG ou WebP).'));
    if (file.size > 15e6) return falha(new Error('Essa imagem é grande demais. Escolha uma com menos de 15 MB.'));
    const src = URL.createObjectURL(file), im = new Image();
    im.onload = () => {
      URL.revokeObjectURL(src);
      const [W, H, q] = (D.remote ? TAM : TAM_DEMO)[tipo], w = im.naturalWidth, h = im.naturalHeight;
      const r = Math.max(W / w, H / h), sw = W / r, sh = H / r;
      const c = document.createElement('canvas'); c.width = W; c.height = H;
      const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.imageSmoothingQuality = 'high';
      g.drawImage(im, (w - sw) / 2, (h - sh) / 2, sw, sh, 0, 0, W, H);
      if (!D.remote) { ok({ url: c.toDataURL('image/jpeg', q) }); return; }
      c.toBlob(b => b ? ok({ blob: b, url: URL.createObjectURL(b) }) : falha(new Error('Não deu para preparar essa imagem. Tente outra.')), 'image/jpeg', q);
    };
    im.onerror = () => { URL.revokeObjectURL(src); falha(new Error('Não deu para abrir essa imagem. Tente uma JPG ou PNG.')); };
    im.src = src;
  });
  const pfTroca = (tipo, v) => { const o = pf[tipo]; if (o && o.blob) URL.revokeObjectURL(o.url); pf[tipo] = v; pfPaint(); };
  const salvarPerfil = async f => {
    const nome = f.nome.value.trim(), btn = f.querySelector('[type="submit"]');
    if (nome.length < 2) { pfErro('Coloque seu nome.'); f.nome.focus(); return; }
    pfErro(''); btn.disabled = true; btn.textContent = 'Salvando…';
    try {
      // cada imagem pronta já vale, mesmo que a outra falhe
      for (const tipo of ['foto', 'capa']) {
        const v = pf[tipo]; if (v === undefined) continue;
        let url = '';
        if (D.remote) { if (v) url = await DB.enviarImagem(tipo, v.blob); else await DB.removerImagem(tipo); }
        else url = v ? v.url : '';
        pfTroca(tipo, undefined); api.set({ [tipo]: url });
      }
    } catch (err) {
      pfErro(D.remote ? DB.human(err) : 'Não deu para salvar. Tente de novo.');
      btn.disabled = false; btn.textContent = 'Salvar perfil'; refresh();
      return;
    }
    api.set({ nome, ig: f.ig.value.trim().replace(/^@+/, '').replace(/\s+/g, ''), cidade: f.cidade.value.trim(), bioTxt: f.bio.value.trim() });
    closeLayer(); refresh(); api.toast('Perfil salvo.');
  };

  /* ---------- ações ---------- */
  const nav = (v, id) => { focusId = id || null; const h = hashOf(v); if (location.hash !== h) location.hash = h.slice(1); else { view = v; paint(); } };
  const move = id => {
    const p = P(id), i = STAGES.findIndex(s => s[0] === p.etapa), nx = STAGES[i + 1];
    if (!nx) return;
    const semPrazo = !p.vence;
    p.etapa = nx[0];
    if (nx[0] === 'fechado' && !p.vence) p.vence = at(10);
    if (nx[0] === 'entregue' && (!p.vence || p.vence < day0())) p.vence = at(5);
    if (nx[0] === 'pago') p.pagoEm = Date.now();
    focusId = id; save(); refresh();
    api.toast(`${p.marca} foi para ${nx[1]}.`);
    if (D.remote) sync(DB.mover(p.id, nx[0], semPrazo));
  };
  const paid = id => {
    const p = P(id); p.etapa = 'pago'; p.pagoEm = Date.now(); save(); closeLayer(); refresh(); api.toast(`Pagamento da ${p.marca} registrado.`);
    if (D.remote) sync(DB.receber(p.id));
  };
  const copy = (txt, ok) => { try { navigator.clipboard.writeText(txt).then(() => api.toast(ok), () => api.toast(txt.length < 60 ? txt : 'Não deu para copiar.')); } catch (e) { api.toast(txt.length < 60 ? txt : 'Não deu para copiar.'); } };
  const criar = f => {
    const marca = f.marca.value.trim();
    if (!marca) { f.marca.focus(); api.toast('Escreva o nome da marca.'); return; }
    if (D.remote) {
      const btn = f.querySelector('[type="submit"]'); btn.disabled = true;
      const n = { marca, entregas: f.entregas.value.trim(), valor: +(f.valor.value.replace(/\D/g, '') || 0), etapa: f.etapa.value, permuta: f.permuta.checked, data: f.data.value || null };
      DB.novaPubli(n)
        .then(id => {
          // aparece na hora; o banco confere em seguida, sem fechar o que a pessoa abrir nesse meio-tempo
          const quando = n.data ? new Date(n.data + 'T18:00').getTime() : null;
          D.publis.push({ id, marca, contato: '', entregas: n.entregas || 'A definir', valor: n.valor, etapa: n.etapa, permuta: n.permuta, desde: Date.now(), vence: quando || (n.etapa === 'fechado' ? at(10) : undefined) });
          if (quando) D.agenda.push({ id: 'novo-' + id, publi: id, tipo: (n.entregas.split('+')[0] || 'Entrega').replace(/^\d+\s*/, '').trim() || 'Entrega', quando });
          closeLayer(); api.toast(`Publi da ${marca} criada.`); nav('publis', id); load();
        })
        .catch(e => { btn.disabled = false; api.toast(DB.human(e)); });
      return;
    }
    const id = D.next++, etapa = f.etapa.value, quando = f.data.value ? new Date(f.data.value + 'T18:00').getTime() : null;
    D.publis.push({ id, marca, contato: '', entregas: f.entregas.value.trim() || 'A definir', valor: +(f.valor.value.replace(/\D/g, '') || 0), etapa, permuta: f.permuta.checked, desde: Date.now(), vence: etapa === 'fechado' ? at(10) : undefined });
    if (quando) D.agenda.push({ id: D.next++, publi: id, tipo: (f.entregas.value.trim().split('+')[0] || 'Entrega').replace(/^\d+\s*/, '').trim() || 'Entrega', quando });
    save(); closeLayer(); api.toast(`Publi da ${marca} criada.`); nav('publis', id);
  };

  el.addEventListener('click', e => {
    const t = e.target.closest('button, a');
    if (!t || !el.contains(t)) return;
    const d = t.dataset;
    if (t.hasAttribute('data-x')) { closeLayer(); return; }
    if (t.tagName === 'A' && t.getAttribute('href') && t.getAttribute('href').startsWith('#painel')) { closeLayer(); return; }
    if (d.menu) { if (layer().classList.contains('on')) closeLayer(); L[d.menu](t); return; }
    if (t.hasAttribute('data-new')) { closeLayer(); L.nova(); return; }
    if (t.hasAttribute('data-out')) { closeLayer(); api.close(); return; }
    if (t.hasAttribute('data-redo')) { closeLayer(); api.redo(); return; }
    if (t.hasAttribute('data-reset')) { D = Object.assign(seed(), { demoConta: D.demoConta, demoPag: D.demoPag }); save(); closeLayer(); refresh(); api.toast('Publis e agenda apagadas.'); return; }
    if (t.hasAttribute('data-retry')) { D = blank(); refresh(); load(); return; }
    if (t.hasAttribute('data-logout')) { closeLayer(); api.logout(); return; }
    if (t.hasAttribute('data-apagar')) { closeLayer(); L.apagar(); return; }
    if (t.hasAttribute('data-apagar-sim')) { t.disabled = true; t.textContent = 'Excluindo…'; api.apagar(); return; }
    if (t.hasAttribute('data-plano')) { closeLayer(); L.plano(t.dataset.plano); return; }
    if (t.hasAttribute('data-perfil')) { closeLayer(); L.perfil(); return; }
    if (d.pfPick) { const i = pfSheet() && pfSheet().querySelector(`[data-pf-file="${d.pfPick}"]`); if (i) i.click(); return; }
    if (d.pfRm) { pfTroca(d.pfRm, null); const b = pfSheet().querySelector(`[data-pf-pick="${d.pfRm}"]`); if (b) b.focus(); return; }   // o botão some: o foco vai para o de trocar
    if (d.copymsg) { copy(msgFor(P(idOf(d.copymsg))), 'Mensagem copiada.'); return; }
    if (d.act === 'post') {
      const a = D.agenda.find(x => x.id === idOf(d.id)); if (!a) return;
      a.feito = true; save();
      const li = t.closest('.task'); if (li) li.classList.add('out');
      api.toast(`${a.publi ? `${a.tipo} da ${P(a.publi).marca}` : a.tipo} marcado como feito.`);
      setTimeout(refresh, RM ? 0 : 420);
      if (D.remote) sync(DB.feito(a.id, true));
      return;
    }
    if (d.act === 'cobrar') { L.cobrar(idOf(d.id)); return; }
    if (d.act === 'ver') { nav('publis', idOf(d.id)); return; }
    if (d.tick) {
      const a = D.agenda.find(x => x.id === idOf(d.tick)); if (!a) return;
      a.feito = !a.feito; save(); refresh();
      if (D.remote) sync(DB.feito(a.id, a.feito));
      return;
    }
    if (d.move) { move(idOf(d.move)); return; }
    if (d.paid) { paid(idOf(d.paid)); return; }
    if (d.filt) { filt = d.filt; refresh(); return; }
    if (d.col) { const c = el.querySelector('#col-' + d.col); if (c) c.scrollIntoView({ block: 'nearest', inline: 'start', behavior: RM ? 'auto' : 'smooth' }); return; }
    if (d.day) {
      if (view !== 'agenda') { nav('agenda'); return; }
      const g = el.querySelector('#day-' + d.day); if (g) g.scrollIntoView({ block: 'start', behavior: RM ? 'auto' : 'smooth' }); else api.toast('Nada marcado nesse dia.');
      return;
    }
    if (d.nav) { closeLayer(); nav(d.nav); return; }
    if (d.find) { closeLayer(); nav('publis', idOf(d.find)); return; }
    if (d.qAdd) { const i = el.querySelector('#pn-ent'); i.value = i.value.trim() ? i.value.trim() + ' + ' + d.qAdd : d.qAdd; i.focus(); return; }
  });
  el.addEventListener('submit', e => { e.preventDefault(); if (e.target.dataset.form === 'nova') criar(e.target); if (e.target.matches('[data-pf-form]')) salvarPerfil(e.target); });
  el.addEventListener('input', e => {
    const t = e.target;
    if (t.matches('[data-q]')) { el.querySelector('.res').innerHTML = results(t.value); return; }
    if (t.closest('[data-pf-form]')) { pfErro(''); if (t.matches('[data-pf-bio]')) pfConta(); return; }
    if (t.matches('[data-preco]')) {
      t.value = t.value.replace(/\D/g, '').slice(0, 7);
      const p = api.prices().slice(); p[+t.dataset.preco] = +t.value || 0;
      api.set({ precos: p }); const k = el.querySelector('.kit-stage'); if (k) k.innerHTML = api.kitHTML(D.kitPrecos); return;
    }
    if (t.name === 'valor') t.value = t.value.replace(/\D/g, '');
  });
  el.addEventListener('change', e => {
    const t = e.target;
    if (t.matches('[data-kitp]')) {
      D.kitPrecos = t.checked; save(); const k = el.querySelector('.kit-stage'); if (k) k.innerHTML = api.kitHTML(D.kitPrecos);
      if (D.remote) sync(DB.criador({ kit_mostra_precos: t.checked }));
    }
    if (t.matches('[data-pf-file]')) {
      const tipo = t.dataset.pfFile, file = t.files && t.files[0]; t.value = '';
      if (!file) return;
      pfErro('');
      prepara(file, tipo).then(v => pfTroca(tipo, v), err => pfErro(err.message));
      return;
    }
    if (t.matches('[data-wpp]')) { api.set({ wppDone: t.checked }); api.toast(t.checked ? 'Lembretes no WhatsApp ligados.' : 'Lembretes no WhatsApp desligados.'); }
  });
  el.addEventListener('keydown', e => {
    if (e.key === 'Escape' && closeLayer()) { e.stopPropagation(); return; }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      const r = [...el.querySelectorAll('.pn-layer.on .res button')]; if (!r.length) return;
      const i = r.indexOf(document.activeElement);
      e.preventDefault(); r[(i + (e.key === 'ArrowDown' ? 1 : -1) + r.length) % r.length].focus();
    }
    if (e.key === 'Enter' && e.target.matches('[data-q]')) { const b = el.querySelector('.res button'); if (b) { e.preventDefault(); b.click(); } }
  });
  addEventListener('keydown', e => {
    if (el.hidden || el.closest('.onb').hidden || !(e.key === 'k' || e.key === 'K') || !(e.metaKey || e.ctrlKey)) return;
    e.preventDefault(); closeLayer(); L.busca();
  });
  const origBusca = L.busca;
  L.busca = () => { origBusca(); el.querySelector('.res').innerHTML = results(''); };

  window.ELOApp = {
    show(v, a) {
      api = a;
      view = VIEWS.some(x => x[0] === v) ? v : 'hoje';
      if (on()) { if (!D.remote) D = blank(); if (D.loading || Date.now() - D.at > 60000) load(); }
      else if (D.remote) D = local();
      shell();
      el.hidden = false;
      closeLayer();
      paint();
      const sc = el.querySelector('.pn-view'); sc.scrollTop = 0;
      const h = el.querySelector('#onb-title'); if (h) h.focus({ preventScroll: true });
    },
    hide() { el.hidden = true; closeLayer(); },
    forget() { D = local(); },
    reshell() { if (api) shell(); }
  };
}
