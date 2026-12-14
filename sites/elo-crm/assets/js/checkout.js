/* VOX — plano e pagamento (checkout próprio, com o Mercado Pago).
   O app.js abre esta tela numa janela do painel: VOXPay.abrir({...}).
   Mensal: assinatura no cartão de crédito, cobrada sozinha todo mês.
   Anual: pagamento único, no Pix ou no cartão (dá para parcelar).
   O número do cartão é digitado em campos seguros do próprio Mercado Pago: nunca passa pelo VOX.
   No modo de exemplo (link do Claude ou ?demo), tudo é simulado e não aparece campo de cartão. */
{
  const CFG = window.VOX_CONFIG || {};
  const PRECO = { essencial: { mensal: 89.9, anual: 898.8 }, pro: { mensal: 119.9, anual: 1198.8 } };
  const NOME = { essencial: 'Essencial', pro: 'Pro' };
  const ITENS = {
    essencial: [['Até 5 publis em andamento', 1], ['Agenda, cobranças e mídia kit', 1], ['Mídia kit com o selo do VOX', 1], ['Propostas e contratos por link', 0], ['Pix pronto e resumo para o contador', 0]],
    pro: [['Publis e marcas sem limite', 1], ['Agenda, cobranças e mídia kit', 1], ['Mídia kit sem o selo do VOX', 1], ['Propostas e contratos por link', 1], ['Pix pronto e resumo para o contador', 1]]
  };
  const SITUACAO = { approved: ['Pago', 'ok'], authorized: ['Ativa', 'ok'], pending: ['Aguardando', ''], in_process: ['Em análise', ''], valor_divergente: ['Em análise', ''],
    rejected: ['Recusado', 'no'], cancelled: ['Cancelado', 'no'], paused: ['Pausada', 'no'], refunded: ['Devolvido', 'no'], charged_back: ['Contestado', 'no'] };
  const DAY = 864e5;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const I = id => `<svg class="pi" aria-hidden="true"><use href="#${id}"/></svg>`;
  const brl = v => 'R$ ' + Number(v).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const dia = t => new Date(t).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long' });
  const diaAno = t => new Date(t).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' });
  const curta = t => new Date(t).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
  const hora = t => new Date(t).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  const ms = s => s ? new Date(s).getTime() : 0;
  const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
    const r = crypto.getRandomValues(new Uint8Array(1))[0] % 16; return (c === 'x' ? r : (r & 3) | 8).toString(16);
  }));
  const digitos = s => String(s || '').replace(/\D/g, '');
  const mascaraCpf = s => { const d = digitos(s).slice(0, 11); return d.replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})\.(\d{3})(\d)/, '$1.$2.$3').replace(/\.(\d{3})(\d{1,2})$/, '.$1-$2'); };
  const cpfOk = s => {
    const d = digitos(s);
    if (d.length !== 11 || /^(\d)\1{10}$/.test(d)) return false;
    const dv = n => { let t = 0; for (let i = 0; i < n; i++) t += +d[i] * (n + 1 - i); const r = (t * 10) % 11; return r === 10 ? 0 : r; };
    return dv(9) === +d[9] && dv(10) === +d[10];
  };

  let ctx = null, st = null, mp = null, sdk = null, campos = {}, timer = null, hist = null;
  const DB = () => window.VOXDB;
  const online = () => !!(ctx && ctx.online);
  const temChave = () => !!CFG.mercadoPago;
  const conta = () => ctx.conta || {};

  /* ---------- o que a conta tem agora ---------- */
  const emTeste = c => c.situacao === 'teste' && c.acesso !== false;
  const assinou = c => !!c.assinatura_mensal || (c.periodo === 'anual' && c.acesso !== false && c.situacao === 'ativa') || (c.situacao === 'cancelada' && c.acesso !== false);
  // Quando começa a valer o que for pago agora: no fim do teste ou do período já pago.
  const inicio = c => Math.max(Date.now(), emTeste(c) ? ms(c.teste_ate) : 0,
    (c.situacao === 'ativa' || c.situacao === 'cancelada') && c.acesso !== false ? ms(c.renova_em) : 0);
  const umAno = t => { const d = new Date(t); d.setFullYear(d.getFullYear() + 1); return d.getTime(); };

  /* ---------- telas ---------- */
  const topo = (titulo, sub, volta) => `<div class="ck-top">${volta ? `<button type="button" class="ck-volta" data-ck-ir="${volta}" aria-label="Voltar">${I('i-chev')}</button>` : ''}
    <div><h2>${titulo}</h2>${sub ? `<p>${sub}</p>` : ''}</div></div>`;
  const prototipo = () => online() ? '' : '<p class="ck-proto">Protótipo: nada é cobrado. No site de verdade, os campos do cartão são do Mercado Pago.</p>';

  function telaEscolher() {
    const c = conta(), t0 = inicio(c), hoje = t0 <= Date.now() + 60e3;
    const per = st.periodo, preco = PRECO[st.plano][per];
    const quando = per === 'mensal'
      ? (hoje ? 'A primeira cobrança é feita hoje. Depois, todo mês no mesmo dia.' : `Você só paga quando ${emTeste(c) ? 'o teste acabar' : 'o período atual acabar'}, em ${dia(t0)}. Até lá, nada é cobrado.`)
      : (hoje ? `Pagamento único. Vale até ${diaAno(umAno(t0))}.` : `Pagamento único. O ano começa a contar em ${dia(t0)}${emTeste(c) ? ', quando o teste acabar' : ''}, e vale até ${diaAno(umAno(t0))}.`);
    const card = p => {
      const v = PRECO[p][per], mes = per === 'anual' ? v / 12 : v, on = st.plano === p;
      return `<button type="button" class="ck-plano${on ? ' on' : ''}${p === 'pro' ? ' ck-pro' : ''}" role="radio" aria-checked="${on}" data-ck-plano="${p}">
        ${p === 'pro' ? '<span class="ck-tag">Mais escolhido</span>' : ''}
        <span class="ck-nome">${NOME[p]}</span>
        <span class="ck-preco"><b>${brl(mes)}</b><span>/mês</span></span>
        <small class="ck-bill">${per === 'anual' ? `${brl(v)} uma vez por ano` : 'cobrado todo mês'}</small>
        <ul>${ITENS[p].map(([t, ok]) => `<li class="${ok ? '' : 'no'}">${I(ok ? 'i-check' : 'i-x')}<span>${t}${ok ? '' : '<span class="sr"> (não incluso)</span>'}</span></li>`).join('')}</ul>
        ${p === 'pro' ? `<span class="ck-dif">Só R$ ${per === 'anual' ? 25 : 30} a mais por mês, com tudo liberado.</span>` : ''}
      </button>`;
    };
    return `${topo('Escolha seu plano', emTeste(c) ? `Você está no teste grátis do Pro: faltam ${c.dias_de_teste || 0} ${c.dias_de_teste === 1 ? 'dia' : 'dias'}.` : c.acesso === false ? 'Seus dados continuam aqui. Escolha um plano para voltar a editar.' : '')}
      <div class="ck-per" role="radiogroup" aria-label="Forma de cobrança">
        <button type="button" role="radio" aria-checked="${per === 'mensal'}" data-ck-per="mensal">Mensal</button>
        <button type="button" role="radio" aria-checked="${per === 'anual'}" data-ck-per="anual">Anual <span class="ck-badge">2 meses grátis</span></button>
      </div>
      <div class="ck-planos" role="radiogroup" aria-label="Plano">${card('essencial')}${card('pro')}</div>
      <p class="ck-quando">${quando}</p>
      <div class="pn-acts"><button type="button" class="pn-btn" data-x>Agora não</button>
        <button type="button" class="pn-btn pri" data-ck-ir="pagar">Continuar · ${per === 'mensal' ? `${brl(preco)}/mês` : brl(preco)}</button></div>`;
  }

  // Campos do cartão: no site de verdade, iframes do Mercado Pago; no protótipo, só a forma deles.
  const campo = (id, rotulo, exemplo) => online()
    ? `<div class="pn-fld"><span id="${id}-r">${rotulo}</span><div class="ck-campo" id="${id}" role="group" aria-labelledby="${id}-r"></div></div>`
    : `<div class="pn-fld"><span>${rotulo}</span><div class="ck-campo demo" aria-hidden="true">${exemplo}</div></div>`;
  function formCartao() {
    const anual = st.periodo === 'anual', troca = st.modo === 'cartao';
    if (online() && !temChave()) return `<p class="ck-aviso">O pagamento com cartão está sendo configurado. ${anual ? 'Por enquanto, use o Pix.' : 'Volte em breve.'}</p>`;
    const botao = troca ? 'Usar este cartão' : anual ? `Pagar ${brl(PRECO[st.plano].anual)}` : `Assinar por ${brl(PRECO[st.plano].mensal)}/mês`;
    return `<form class="pn-form ck-form" data-ck-form="cartao" novalidate>
      ${campo('ck-numero', 'Número do cartão', '0000 0000 0000 0000')}
      <div class="pn-row2">${campo('ck-validade', 'Validade', 'MM/AA')}${campo('ck-cvv', 'Código de segurança', '123')}</div>
      ${online() ? `<label class="pn-fld"><span>Nome como está no cartão</span><input name="titular" autocomplete="cc-name" required value="${esc(st.titular || '')}"></label>
      <label class="pn-fld"><span>CPF do titular</span><input name="cpf" inputmode="numeric" autocomplete="off" placeholder="000.000.000-00" required value="${esc(st.cpf || '')}"></label>
      ${anual ? `<label class="pn-fld"><span>Parcelas</span><select name="parcelas" disabled><option value="1">Digite o número do cartão</option></select></label>` : ''}`
      : `${campo('', 'Nome como está no cartão', 'Seu nome')}${campo('', 'CPF do titular', '000.000.000-00')}${anual ? campo('', 'Parcelas', `1x de ${brl(PRECO[st.plano].anual)} sem juros`) : ''}`}
      ${!anual && !troca ? `<p class="ck-nota">${I('i-dia')}<span>Cobrança automática de ${brl(PRECO[st.plano].mensal)} todo mês no cartão de crédito. Cancele quando quiser, sem multa.</span></p>` : ''}
      <p class="ck-erro" role="alert" hidden></p>
      <button type="submit" class="pn-btn pri ck-go">${online() ? botao : 'Simular pagamento'}</button>
    </form>`;
  }
  function formPix() {
    return `<form class="pn-form ck-form" data-ck-form="pix" novalidate>
      ${online() ? `<label class="pn-fld"><span>Seu CPF</span><input name="cpf" inputmode="numeric" autocomplete="off" placeholder="000.000.000-00" required value="${esc(st.cpf || '')}"></label>`
        : campo('', 'Seu CPF', '000.000.000-00')}
      <p class="ck-nota">${I('i-relogio')}<span>O código Pix vale por 30 minutos. A confirmação aparece aqui assim que você pagar.</span></p>
      <p class="ck-erro" role="alert" hidden></p>
      <button type="submit" class="pn-btn pri ck-go">${online() ? `Gerar Pix de ${brl(PRECO[st.plano].anual)}` : 'Gerar Pix de exemplo'}</button>
    </form>`;
  }
  function telaPagar() {
    const anual = st.periodo === 'anual', troca = st.modo === 'cartao';
    const sub = troca ? `Plano ${NOME[st.plano]} · mensal. A próxima cobrança usa o cartão novo.`
      : `Plano ${NOME[st.plano]} · ${anual ? `anual · ${brl(PRECO[st.plano].anual)}` : `mensal · ${brl(PRECO[st.plano].mensal)}/mês`}`;
    return `${topo(troca ? 'Trocar o cartão' : 'Pagamento', sub, troca ? (assinou(conta()) ? 'gerir' : '') : 'escolher')}
      ${anual ? `<div class="ck-per ck-met" role="tablist" aria-label="Forma de pagamento">
        <button type="button" role="tab" aria-selected="${st.metodo === 'pix'}" data-ck-met="pix">Pix</button>
        <button type="button" role="tab" aria-selected="${st.metodo === 'cartao'}" data-ck-met="cartao">Cartão de crédito</button></div>` : ''}
      ${anual && st.metodo === 'pix' ? formPix() : formCartao()}
      <p class="ck-seg">${I('i-lock')}<span>Pagamento processado pelo Mercado Pago. Os dados do cartão não passam pelo VOX.</span></p>
      ${prototipo()}`;
  }

  function qrDemo() {
    // desenho no formato de um QR Code, só para o protótipo (não é um código de verdade)
    let s = 7, q = '';
    const r = () => (s = (s * 9301 + 49297) % 233280) / 233280;
    for (let y = 0; y < 25; y++) for (let x = 0; x < 25; x++) {
      const canto = (x < 7 && y < 7) || (x > 17 && y < 7) || (x < 7 && y > 17);
      if (!canto && r() > .5) q += `M${x} ${y}h1v1h-1z`;
    }
    const olho = (x, y) => `M${x} ${y}h7v7h-7zM${x + 1} ${y + 1}v5h5v-5zM${x + 2} ${y + 2}h3v3h-3z`;
    return `<svg class="ck-qr" viewBox="-2 -2 29 29" role="img" aria-label="QR Code de exemplo"><rect x="-2" y="-2" width="29" height="29" fill="#fff"/><path fill="#1f0e12" fill-rule="evenodd" d="${q}${olho(0, 0)}${olho(18, 0)}${olho(0, 18)}"/></svg>`;
  }
  function telaPix() {
    const p = st.pix;
    return `${topo('Pague com Pix', `Plano ${NOME[st.plano]} · anual · ${brl(PRECO[st.plano].anual)}`, 'pagar')}
      <div class="ck-pix">
        ${online() ? `<img class="ck-qr" src="data:image/png;base64,${esc(p.qr)}" alt="QR Code do Pix" width="200" height="200">` : qrDemo()}
        <ol class="ck-passos"><li>Abra o app do seu banco e escolha pagar com Pix.</li><li>Escaneie o código ou use o Pix copia e cola.</li><li>Confira o valor e confirme.</li></ol>
      </div>
      <div class="ck-copia"><input readonly value="${esc(p.copia_cola)}" aria-label="Pix copia e cola"><button type="button" class="pn-btn" data-ck-copiar>Copiar</button></div>
      <p class="ck-espera" role="status">${st.pixVencido ? 'Este Pix venceu. Gere outro para pagar.' : `<span class="pn-spin" aria-hidden="true"></span>Esperando o pagamento${p.expira ? ` · vale até ${hora(p.expira)}` : ''}`}</p>
      <div class="pn-acts">${st.pixVencido ? '<button type="button" class="pn-btn pri" data-ck-ir="pagar">Gerar outro Pix</button>'
        : online() ? '<button type="button" class="pn-btn" data-ck-conferir>Já paguei</button>' : '<button type="button" class="pn-btn pri" data-ck-simular-pix>Simular Pix pago</button>'}</div>
      ${prototipo()}`;
  }

  function telaFeito() {
    const c = conta(), r = st.resultado || {};
    let t = `Pronto! Você está no plano ${NOME[st.plano]}.`, d;
    if (r.situacao === 'em_analise') { t = 'Pagamento em análise'; d = 'O Mercado Pago está confirmando o pagamento. Isso costuma levar poucos minutos; o plano muda aqui sozinho.'; }
    else if (st.modo === 'cartao') { t = 'Cartão trocado.'; d = 'As próximas cobranças vão para o cartão novo.'; }
    else if (st.periodo === 'mensal') {
      const prox = r.primeira_cobranca || c.renova_em;
      d = prox && ms(prox) > Date.now() + 60e3 ? `A primeira cobrança de ${brl(PRECO[st.plano].mensal)} será em ${dia(prox)}. Você pode cancelar quando quiser.` : `A cobrança de ${brl(PRECO[st.plano].mensal)} foi feita hoje e se repete todo mês. Você pode cancelar quando quiser.`;
    } else d = c.renova_em ? `Seu plano vale até ${diaAno(c.renova_em)}. O recibo fica em Plano e pagamento.` : 'O recibo fica em Plano e pagamento.';
    return `<div class="ck-ok">${r.situacao === 'em_analise' ? '' : `<span class="ck-ok-i">${I('i-check')}</span>`}<h2>${t}</h2><p>${d}</p>
      <div class="pn-acts"><button type="button" class="pn-btn pri" data-x>Voltar ao painel</button></div></div>${prototipo()}`;
  }

  function telaGerir() {
    const c = conta(), outro = c.plano === 'pro' ? 'essencial' : 'pro';
    const cartao = hist && (hist.find(h => h.tipo === 'assinatura' && h.cartao_final) || {}).cartao_final;
    let resumo, acoes = [];
    if (c.assinatura_mensal) {
      resumo = [`Plano ${NOME[c.plano] || 'Pro'} · mensal`, `${brl(PRECO[c.plano] ? PRECO[c.plano].mensal : 119.9)} por mês`,
        `${c.renova_em ? `Próxima cobrança em ${dia(c.renova_em)}` : 'Cobrança todo mês'}${cartao ? ` · cartão final ${cartao}` : ''}`];
      acoes.push(outro === 'pro'
        ? ['trocar', 'star', 'Passar para o Pro', 'Só R$ 30 a mais por mês, com tudo liberado']
        : ['trocar', 'star', 'Trocar para o Essencial', `${brl(PRECO.essencial.mensal)} por mês, com até 5 publis em andamento`]);
      acoes.push(['anual', 'i-dia', 'Mudar para o anual', `2 meses grátis: ${brl(PRECO[c.plano === 'essencial' ? 'essencial' : 'pro'].anual)} por ano`]);
      acoes.push(['cartao', 'i-card', 'Trocar o cartão', 'Para as próximas cobranças']);
      acoes.push(['cancelar', 'i-x', 'Cancelar assinatura', c.renova_em ? `Você usa até ${dia(c.renova_em)}` : 'Sem multa']);
    } else if (c.situacao === 'cancelada') {
      resumo = [`Plano ${NOME[c.plano] || 'Pro'} · cancelado`, `Você usa até ${diaAno(c.renova_em)}`, 'Depois, a conta fica só para consulta. Nada é apagado.'];
      acoes.push(['escolher', 'star', 'Assinar de novo', 'A cobrança só começa quando o período atual acabar']);
    } else {
      const falta = ms(c.renova_em) - Date.now();
      resumo = [`Plano ${NOME[c.plano] || 'Pro'} · anual`, `Vale até ${diaAno(c.renova_em)}`, 'Pagamento único, sem renovação automática.'];
      acoes.push(falta < 60 * DAY ? ['renovar', 'i-dia', 'Renovar por mais um ano', 'O ano novo começa quando o atual acabar']
        : ['renovar', 'i-dia', 'Pagar mais um ano agora', 'Soma mais um ano ao que você já tem']);
    }
    const lista = hist === null ? '<p class="ck-vazio"><span class="pn-spin" aria-hidden="true"></span>Carregando…</p>'
      : hist.length ? `<ul class="ck-hist">${hist.map(h => {
        const [rot, cls] = SITUACAO[h.situacao] || [h.situacao, ''];
        const o = h.tipo === 'assinatura' ? `Assinatura ${NOME[h.plano] || ''} mensal` : `${NOME[h.plano] || ''} ${h.periodo}${h.metodo === 'pix' ? ' · Pix' : h.cartao_final ? ` · cartão ${h.cartao_final}` : ' · cartão'}`;
        return `<li><span class="ck-h-d">${curta(h.criado_em)}</span><span class="ck-h-o">${esc(o)}</span><b>${brl(h.valor_centavos / 100)}</b><span class="ck-st ${cls}">${rot}</span></li>`;
      }).join('')}</ul>` : '<p class="ck-vazio">Nenhum pagamento ainda.</p>';
    return `${topo('Seu plano', '')}
      ${c.situacao === 'atrasada' ? '<p class="ck-aviso forte">Não conseguimos cobrar seu cartão. Troque o cartão para não perder o acesso: o Mercado Pago tenta de novo nos próximos dias.</p>' : ''}
      <div class="ck-resumo"><b>${resumo[0]}</b><span>${resumo[1]}</span><small>${resumo[2]}</small></div>
      <ul class="menu-l ck-acoes">${acoes.map(([k, ic, t, s]) => `<li><button type="button" data-ck-acao="${k}">${I(ic)}<span>${t}<small>${s}</small></span></button></li>`).join('')}</ul>
      <h3 class="ck-h3">Pagamentos</h3>${lista}${prototipo()}`;
  }

  function telaCancelar() {
    const c = conta();
    return `${topo('Cancelar a assinatura?', '', 'gerir')}
      <p class="ck-txt">Você continua com o plano ${NOME[c.plano] || 'Pro'} até ${c.renova_em ? dia(c.renova_em) : 'o fim do período pago'}. Depois, sua conta fica só para consulta: nada é apagado, e você pode assinar de novo quando quiser.</p>
      <p class="ck-erro" role="alert" hidden></p>
      <div class="pn-acts"><button type="button" class="pn-btn" data-ck-ir="gerir">Manter assinatura</button><button type="button" class="pn-btn pri" data-ck-cancelar-sim>Cancelar assinatura</button></div>${prototipo()}`;
  }

  function telaTrocar() {
    const c = conta(), novo = c.plano === 'pro' ? 'essencial' : 'pro';
    return `${topo(`Trocar para o ${NOME[novo]}?`, '', 'gerir')}
      <p class="ck-txt">${novo === 'pro' ? `O Pro libera tudo na hora: publis sem limite, propostas e contratos por link e o mídia kit sem o selo.` : 'No Essencial, você fica com até 5 publis em andamento, sem propostas e contratos por link, e o mídia kit volta a ter o selo do VOX.'}
        A partir da próxima cobrança${c.renova_em ? `, em ${dia(c.renova_em)}` : ''}, o valor passa a ser ${brl(PRECO[novo].mensal)} por mês.</p>
      <p class="ck-erro" role="alert" hidden></p>
      <div class="pn-acts"><button type="button" class="pn-btn" data-ck-ir="gerir">Voltar</button><button type="button" class="pn-btn pri" data-ck-trocar-sim="${novo}">Trocar para o ${NOME[novo]}</button></div>${prototipo()}`;
  }

  const TELAS = { escolher: telaEscolher, pagar: telaPagar, pix: telaPix, feito: telaFeito, gerir: telaGerir, cancelar: telaCancelar, trocar: telaTrocar };
  function desenha(foco) {
    if (!ctx) return;
    desmonta();
    ctx.box.innerHTML = TELAS[st.passo]();
    if (st.passo === 'pagar' && online() && temChave() && (st.periodo === 'mensal' || st.metodo === 'cartao' || st.modo === 'cartao')) montaCampos();
    const sheet = ctx.box.closest('.pn-sheet'); if (sheet) sheet.scrollTop = 0;
    if (foco !== false) { const f = ctx.box.querySelector('h2'); if (f) { f.tabIndex = -1; f.focus({ preventScroll: true }); } }
  }
  const ir = passo => { pararPix(); st.passo = passo; if (passo === 'pagar') st.erro = ''; desenha(); };
  const erro = (msg, form) => {
    const p = (form || ctx.box).querySelector('.ck-erro');
    if (p) { p.textContent = msg; p.hidden = !msg; }
    else if (msg) ctx.toast(msg);
  };
  const ocupado = (btn, on, txt) => { if (!btn) return; if (on) { btn.dataset.t = btn.textContent; btn.textContent = txt || 'Processando…'; } else if (btn.dataset.t) btn.textContent = btn.dataset.t; btn.disabled = on; };

  /* ---------- Mercado Pago: campos seguros do cartão ---------- */
  const carregaSdk = () => sdk || (sdk = new Promise((ok, falha) => {
    if (window.MercadoPago) { ok(); return; }
    const s = document.createElement('script');
    s.src = 'https://sdk.mercadopago.com/js/v2'; s.async = true;
    s.onload = () => ok(); s.onerror = () => { sdk = null; falha(new Error('Failed to fetch')); };
    document.head.appendChild(s);
  }).then(() => mp || (mp = new window.MercadoPago(CFG.mercadoPago, { locale: 'pt-BR' }))));

  const cartao = { bin: null, bandeira: null, tipo: null, emissor: null, ok: {} };
  async function montaCampos() {
    Object.assign(cartao, { bin: null, bandeira: null, tipo: null, emissor: null, ok: {} });
    try { await carregaSdk(); }
    catch (e) { erro('Não deu para abrir o pagamento com cartão. Confira sua internet e tente de novo.'); return; }
    if (!ctx || !ctx.box.querySelector('#ck-numero')) return;   // a tela mudou enquanto carregava
    const style = { height: '100%', fontSize: '16px', color: '#1f0e12', placeholderColor: '#9a8781', fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif' };
    try {
      campos.numero = mp.fields.create('cardNumber', { placeholder: '0000 0000 0000 0000', style }).mount('ck-numero');
      campos.validade = mp.fields.create('expirationDate', { placeholder: 'MM/AA', mode: 'short', style }).mount('ck-validade');
      campos.cvv = mp.fields.create('securityCode', { placeholder: '123', style }).mount('ck-cvv');
    } catch (e) { console.warn('[VOX] campos do cartão', e); erro('Não deu para abrir o pagamento com cartão. Tente de novo.'); return; }
    const caixa = { numero: 'ck-numero', validade: 'ck-validade', cvv: 'ck-cvv' };
    Object.keys(campos).forEach(k => {
      const el = () => ctx && ctx.box.querySelector('#' + caixa[k]);
      campos[k].on('focus', () => { const e = el(); if (e) e.classList.add('foco'); });
      campos[k].on('blur', () => { const e = el(); if (e) e.classList.remove('foco'); });
      campos[k].on('validityChange', d => { cartao.ok[k] = !(d && d.errorMessages && d.errorMessages.length); const e = el(); if (e) e.classList.toggle('mal', !cartao.ok[k]); });
    });
    campos.numero.on('binChange', async d => {
      const bin = d && d.bin;
      if (bin === cartao.bin) return;
      Object.assign(cartao, { bin, bandeira: null, tipo: null, emissor: null });
      const sel = ctx && ctx.box.querySelector('[name="parcelas"]');
      if (!bin) { if (sel) { sel.disabled = true; sel.innerHTML = '<option value="1">Digite o número do cartão</option>'; } return; }
      try {
        const r = await mp.getPaymentMethods({ bin });
        const m = r && r.results && r.results[0];
        if (!m || cartao.bin !== bin) return;
        cartao.bandeira = m.id; cartao.tipo = m.payment_type_id;
        cartao.emissor = m.issuer && m.issuer.id;
        if (m.settings && m.settings[0] && m.settings[0].security_code) campos.cvv.update({ settings: m.settings[0].security_code });
        if (sel && st.periodo === 'anual') {
          const inst = await mp.getInstallments({ amount: String(PRECO[st.plano].anual), bin, paymentTypeId: 'credit_card' });
          const pc = (inst && inst[0] && inst[0].payer_costs) || [];
          if (inst && inst[0] && inst[0].issuer && inst[0].issuer.id) cartao.emissor = inst[0].issuer.id;
          if (cartao.bin !== bin || !pc.length) return;
          sel.innerHTML = pc.filter(p => p.installments <= 12).map(p => `<option value="${p.installments}">${esc(p.recommended_message || `${p.installments}x`)}</option>`).join('');
          sel.disabled = false;
        }
      } catch (e) { console.warn('[VOX] bandeira do cartão', e); }
    });
  }
  function desmonta() {
    Object.values(campos).forEach(f => { try { f.unmount(); } catch (e) { /* já saiu */ } });
    campos = {};
  }

  /* ---------- ações ---------- */
  const chave = () => { if (!st.chave) st.chave = uuid(); return st.chave; };
  const dispositivo = () => window.MP_DEVICE_SESSION_ID || undefined;
  // Só repete a mesma chave quando a resposta não chegou (sem internet): o Mercado Pago devolve o mesmo pagamento.
  const servidor = async corpo => {
    try { const r = await DB().pagamento(corpo); st.chave = null; return r; }
    catch (e) { if (e && e.code !== 'rede') st.chave = null; throw e; }
  };
  const pronto = (c, passo = 'feito') => {
    if (c) ctx.conta = c;
    ctx.pronto(ctx.conta);
    st.passo = passo;
    if (passo === 'gerir') carregaHistorico(); else hist = null;
    desenha();
  };

  async function pagarCartao(form) {
    const btn = form.querySelector('.ck-go');
    erro('', form);
    if (!online()) return simular(btn);
    const titular = form.titular.value.trim(), cpf = form.cpf.value;
    st.titular = titular; st.cpf = cpf;
    if (!cartao.bin) return erro('Digite o número do cartão.', form);
    if (cartao.tipo && cartao.tipo !== 'credit_card') return erro('Use um cartão de crédito.', form);
    if (Object.values(cartao.ok).some(v => v === false)) return erro('Confira os dados do cartão.', form);
    if (titular.length < 3) { form.titular.focus(); return erro('Escreva o nome como está no cartão.', form); }
    if (!cpfOk(cpf)) { form.cpf.focus(); return erro('Confira o CPF.', form); }
    if (!cartao.bandeira) return erro('Não reconhecemos este cartão. Confira o número.', form);
    ocupado(btn, true);
    try {
      let token;
      try { token = await mp.fields.createCardToken({ cardholderName: titular, identificationType: 'CPF', identificationNumber: digitos(cpf) }); }
      catch (e) { console.warn('[VOX] token do cartão', e); throw Object.assign(new Error('Confira os dados do cartão.'), { code: 'P0001' }); }
      if (!token || !token.id) throw Object.assign(new Error('Confira os dados do cartão.'), { code: 'P0001' });
      const final = token.last_four_digits || '';
      let r;
      if (st.modo === 'cartao') r = await servidor({ acao: 'cartao', token: token.id, cartao_final: final });
      else if (st.periodo === 'mensal') r = await servidor({ acao: 'assinar', plano: st.plano, token: token.id, cartao_final: final, dispositivo: dispositivo() });
      else {
        const parcelas = +(form.parcelas && form.parcelas.value) || 1;
        r = await servidor({ acao: 'pagar', plano: st.plano, metodo: 'cartao', token: token.id, bandeira: cartao.bandeira, tipo: cartao.tipo,
          cartao_final: final, parcelas, cpf: digitos(cpf), titular, chave: chave(), dispositivo: dispositivo() });
      }
      if (r.situacao === 'recusado') { ocupado(btn, false); erro(r.mensagem || 'O pagamento foi recusado. Confira os dados ou use outro cartão.', form); return; }
      st.resultado = r; pronto(r.conta);
    } catch (e) {
      ocupado(btn, false);
      erro(DB().human(e), form);
    }
  }

  async function gerarPix(form) {
    const btn = form.querySelector('.ck-go');
    erro('', form);
    if (!online()) {
      ocupado(btn, true, 'Gerando…');
      setTimeout(() => { if (!ctx) return; st.pix = { copia_cola: '00020126580014BR.GOV.BCB.PIX0136exemplo-de-pix-do-prototipo5204000053039865802BR', expira: Date.now() + 30 * 60e3 }; st.pixVencido = false; st.passo = 'pix'; desenha(); }, 700);
      return;
    }
    const cpf = form.cpf.value; st.cpf = cpf;
    if (!cpfOk(cpf)) { form.cpf.focus(); return erro('Confira o CPF.', form); }
    ocupado(btn, true, 'Gerando…');
    try {
      const r = await servidor({ acao: 'pagar', plano: st.plano, metodo: 'pix', cpf: digitos(cpf), chave: chave(), dispositivo: dispositivo() });
      if (!r.pix || !r.pix.copia_cola) throw Object.assign(new Error('Não deu para gerar o Pix agora. Tente de novo.'), { code: 'P0001' });
      st.pix = r.pix; st.pixId = r.id; st.pixVencido = false; st.passo = 'pix'; desenha();
      esperarPix();
    } catch (e) { ocupado(btn, false); erro(DB().human(e), form); }
  }
  function esperarPix() {
    pararPix();
    let n = 0;
    timer = setInterval(() => {
      if (!ctx || st.passo !== 'pix') return pararPix();
      if (st.pix.expira && ms(st.pix.expira) < Date.now() - 60e3) { pararPix(); st.pixVencido = true; desenha(false); return; }
      if (++n > 400) return pararPix();
      conferirPix(false);
    }, 5000);
  }
  function pararPix() { if (timer) clearInterval(timer); timer = null; }
  async function conferirPix(avisa) {
    try {
      const r = await DB().pagamento({ acao: 'conferir', id: st.pixId });
      if (r.situacao === 'aprovado') { pararPix(); st.resultado = r; pronto(r.conta); }
      else if (r.situacao === 'recusado') { pararPix(); st.pixVencido = true; desenha(false); }
      else if (avisa) ctx.toast('Ainda não chegou. Pode levar alguns segundos depois de pagar.');
    } catch (e) { if (avisa) ctx.toast(DB().human(e)); }
  }

  // Protótipo: muda o plano só neste navegador.
  function simular(btn) {
    ocupado(btn, true);
    setTimeout(() => {
      if (!ctx) return;
      const c = Object.assign({}, conta()), t0 = inicio(c);
      const pg = { criado_em: new Date().toISOString(), plano: st.plano, periodo: st.periodo, metodo: st.metodo === 'pix' && st.periodo === 'anual' ? 'pix' : 'cartao', cartao_final: '4242' };
      if (st.modo === 'cartao') { ctx.demoPag({ tipo: 'assinatura', ...pg, plano: c.plano, periodo: 'mensal', valor_centavos: PRECO[c.plano].mensal * 100, situacao: 'authorized' }); }
      else if (st.periodo === 'mensal') {
        Object.assign(c, { plano: st.plano, situacao: 'ativa', periodo: 'mensal', assinatura_mensal: true, acesso: true, renova_em: new Date(t0).toISOString(), plano_em_uso: st.plano });
        ctx.demoPag({ tipo: 'assinatura', ...pg, valor_centavos: PRECO[st.plano].mensal * 100, situacao: 'authorized' });
      } else {
        Object.assign(c, { plano: st.plano, situacao: 'ativa', periodo: 'anual', assinatura_mensal: false, acesso: true, renova_em: new Date(umAno(t0)).toISOString(), plano_em_uso: st.plano });
        ctx.demoPag({ tipo: 'avulso', ...pg, valor_centavos: PRECO[st.plano].anual * 100, situacao: 'approved' });
      }
      st.resultado = { situacao: 'aprovado', primeira_cobranca: st.periodo === 'mensal' ? c.renova_em : undefined };
      pronto(c);
    }, 900);
  }

  async function cancelar(btn) {
    ocupado(btn, true, 'Cancelando…');
    if (!online()) {
      const c = Object.assign({}, conta(), { situacao: 'cancelada', assinatura_mensal: false });
      setTimeout(() => { ctx.toast('Assinatura cancelada.'); pronto(c, 'gerir'); }, 600);
      return;
    }
    try { const r = await servidor({ acao: 'cancelar' }); ctx.toast('Assinatura cancelada.'); pronto(r.conta, 'gerir'); }
    catch (e) { ocupado(btn, false); erro(DB().human(e)); }
  }
  async function trocar(btn, plano) {
    ocupado(btn, true, 'Trocando…');
    if (!online()) {
      const c = Object.assign({}, conta(), { plano, plano_em_uso: plano });
      setTimeout(() => { ctx.toast(`Plano trocado para o ${NOME[plano]}.`); pronto(c, 'gerir'); }, 600);
      return;
    }
    try { const r = await servidor({ acao: 'trocar', plano }); ctx.toast(`Plano trocado para o ${NOME[plano]}.`); pronto(r.conta, 'gerir'); }
    catch (e) { ocupado(btn, false); erro(DB().human(e)); }
  }

  function carregaHistorico() {
    if (!online()) { hist = ctx.demoPag() || []; return; }
    hist = null;
    DB().pagamentos().then(h => { hist = h; if (ctx && st.passo === 'gerir') desenha(false); },
      () => { hist = []; if (ctx && st.passo === 'gerir') desenha(false); });
  }

  /* ---------- eventos (a janela é do app.js; aqui só os botões desta tela) ---------- */
  function clique(e) {
    const t = e.target.closest('button');
    if (!t || !ctx || !ctx.box.contains(t)) return;
    const d = t.dataset;
    if (d.ckIr) { if (d.ckIr === 'gerir') carregaHistorico(); ir(d.ckIr); return; }
    if (d.ckPer) { st.periodo = d.ckPer; desenha(false); return; }
    if (d.ckPlano) { st.plano = d.ckPlano; desenha(false); const b = ctx.box.querySelector(`[data-ck-plano="${d.ckPlano}"]`); if (b) b.focus(); return; }
    if (d.ckMet) { st.metodo = d.ckMet; desenha(false); const b = ctx.box.querySelector(`[data-ck-met="${d.ckMet}"]`); if (b) b.focus(); return; }
    if (t.hasAttribute('data-ck-copiar')) {
      const v = st.pix && st.pix.copia_cola;
      try { navigator.clipboard.writeText(v).then(() => ctx.toast('Código Pix copiado.'), () => { ctx.box.querySelector('.ck-copia input').select(); ctx.toast('Selecione e copie o código.'); }); }
      catch (x) { ctx.toast('Selecione e copie o código.'); }
      return;
    }
    if (t.hasAttribute('data-ck-conferir')) { conferirPix(true); return; }
    if (t.hasAttribute('data-ck-simular-pix')) { st.metodo = 'pix'; simular(t); return; }
    if (t.hasAttribute('data-ck-cancelar-sim')) { cancelar(t); return; }
    if (d.ckTrocarSim) { trocar(t, d.ckTrocarSim); return; }
    if (d.ckAcao) {
      const c = conta();
      if (d.ckAcao === 'trocar') { ir('trocar'); return; }
      if (d.ckAcao === 'cancelar') { ir('cancelar'); return; }
      if (d.ckAcao === 'cartao') { Object.assign(st, { modo: 'cartao', plano: c.plano === 'essencial' ? 'essencial' : 'pro', periodo: 'mensal' }); ir('pagar'); return; }
      if (d.ckAcao === 'anual' || d.ckAcao === 'renovar') { Object.assign(st, { modo: '', plano: c.plano === 'essencial' ? 'essencial' : 'pro', periodo: 'anual', metodo: 'pix' }); ir('pagar'); return; }
      if (d.ckAcao === 'escolher') { st.modo = ''; ir('escolher'); return; }
    }
  }
  function enviar(e) {
    const f = e.target;
    if (!ctx || !ctx.box.contains(f) || !f.dataset.ckForm) return;
    e.preventDefault();
    if (f.dataset.ckForm === 'pix') gerarPix(f); else pagarCartao(f);
  }
  function digita(e) {
    const t = e.target;
    if (ctx && ctx.box.contains(t) && t.name === 'cpf') { const p = t.selectionStart === t.value.length; t.value = mascaraCpf(t.value); if (p) t.selectionStart = t.selectionEnd = t.value.length; }
  }

  window.VOXPay = {
    // ctx: { box, online, conta, toast(msg), pronto(conta), demoPag(novo?) }; foco: 'cartao' abre direto a troca de cartão
    abrir(c, foco) {
      if (ctx && ctx.box !== c.box) VOXPay.fechou();
      ctx = c;
      const k = conta();
      st = { passo: 'escolher', plano: k.plano === 'essencial' ? 'essencial' : 'pro', periodo: 'mensal', metodo: 'pix', modo: '', chave: null };
      if (!ctx.box.dataset.ck) {
        ctx.box.dataset.ck = '1';
        ctx.box.addEventListener('click', clique);
        ctx.box.addEventListener('submit', enviar);
        ctx.box.addEventListener('input', digita);
      }
      if (foco === 'cartao' && k.assinatura_mensal) { st.modo = 'cartao'; st.passo = 'pagar'; }
      else if (assinou(k)) { st.passo = 'gerir'; carregaHistorico(); }
      desenha();
    },
    fechou() { pararPix(); desmonta(); ctx = null; }
  };
}
