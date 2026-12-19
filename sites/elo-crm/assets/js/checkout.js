/* VOX — plano e pagamento, pelo Asaas.
   O app.js abre esta tela numa janela do painel: VOXPay.abrir({...}).
   Mensal: assinatura no cartão de crédito (cobrada sozinha todo mês) ou no Pix (todo mês um Pix novo, pago aqui mesmo;
   o plano só vale depois que o primeiro Pix é pago).
   Anual: pagamento único, no Pix (gerado aqui mesmo) ou no cartão (dá para parcelar).
   O cartão é digitado na página segura do Asaas, que depois volta para o VOX: o número nunca passa por aqui.
   No modo de exemplo (link do Claude ou ?demo), tudo é simulado e ninguém sai do VOX. */
{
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
  const mesmoDia = t => new Date(t).toDateString() === new Date().toDateString();
  const ms = s => s ? new Date(s).getTime() : 0;
  const digitos = s => String(s || '').replace(/\D/g, '');
  const mascaraCpf = s => { const d = digitos(s).slice(0, 11); return d.replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})\.(\d{3})(\d)/, '$1.$2.$3').replace(/\.(\d{3})(\d{1,2})$/, '.$1-$2'); };
  const cpfOk = s => {
    const d = digitos(s);
    if (d.length !== 11 || /^(\d)\1{10}$/.test(d)) return false;
    const dv = n => { let t = 0; for (let i = 0; i < n; i++) t += +d[i] * (n + 1 - i); const r = (t * 10) % 11; return r === 10 ? 0 : r; };
    return dv(9) === +d[9] && dv(10) === +d[10];
  };

  let ctx = null, st = null, timer = null, hist = null;
  const DB = () => window.VOXDB;
  const online = () => !!(ctx && ctx.online);
  const conta = () => ctx.conta || {};
  // O que estava sendo pago quando a pessoa foi para a página do Asaas (para a volta).
  const GUARDA = 'vox-pagamento';
  const guarda = v => { try { if (v) sessionStorage.setItem(GUARDA, JSON.stringify(v)); else sessionStorage.removeItem(GUARDA); } catch (e) { /* sem sessionStorage */ } };
  const guardado = () => { try { return JSON.parse(sessionStorage.getItem(GUARDA) || 'null'); } catch (e) { return null; } };
  // o Asaas já tem o CPF desta conta (só um sinal nesta aba; o CPF em si não fica guardado no navegador)
  const CPF_OK = 'vox-cpf-ok';
  const temCpf = () => { try { return !!conta().id && sessionStorage.getItem(CPF_OK) === String(conta().id); } catch (e) { return false; } };
  const marcaCpf = () => { try { if (conta().id) sessionStorage.setItem(CPF_OK, String(conta().id)); } catch (e) { /* sem sessionStorage */ } };
  const pedeCpf = () => !temCpf() || st.pedeCpf;

  /* ---------- o que a conta tem agora ---------- */
  const emTeste = c => c.situacao === 'teste' && c.acesso !== false;
  const noPix = c => !!c.assinatura_mensal && c.metodo_mensal === 'pix';
  // começou a assinar no Pix e ainda não pagou o primeiro Pix (o plano ainda não vale): o plano escolhido
  const pixPend = c => !c.assinatura_mensal && (c.pix_pendente === 'essencial' || c.pix_pendente === 'pro') ? c.pix_pendente : '';
  const assinou = c => !!c.assinatura_mensal || (c.periodo === 'anual' && c.acesso !== false && c.situacao === 'ativa') || (c.situacao === 'cancelada' && c.acesso !== false);
  // Quando começa a valer o que for pago agora: no fim do teste ou do período já pago.
  const inicio = c => Math.max(Date.now(), emTeste(c) ? ms(c.teste_ate) : 0,
    (c.situacao === 'ativa' || c.situacao === 'cancelada') && c.acesso !== false ? ms(c.renova_em) : 0);
  const umAno = t => { const d = new Date(t); d.setFullYear(d.getFullYear() + 1); return d.getTime(); };
  const umMes = t => { const d = new Date(t); d.setMonth(d.getMonth() + 1); return d.getTime(); };
  // o Pix de um mês: quando vence
  const venceTxt = p => !p || !p.vence ? '' : mesmoDia(p.vence) ? 'vence hoje' : ms(p.vence) < Date.now() ? `venceu em ${dia(p.vence)}` : `vence em ${dia(p.vence)}`;

  /* ---------- telas ---------- */
  const topo = (titulo, sub, volta) => `<div class="ck-top">${volta ? `<button type="button" class="ck-volta" data-ck-ir="${volta}" aria-label="Voltar">${I('i-chev')}</button>` : ''}
    <div><h2>${titulo}</h2>${sub ? `<p>${sub}</p>` : ''}</div></div>`;
  const prototipo = () => online() ? '' : st && st.passo === 'pagar' && st.metodo === 'pix' && st.modo !== 'cartao'
    ? '<p class="ck-proto">Protótipo: nada é cobrado. O CPF só é conferido aqui, sem ser enviado nem guardado.</p>'
    : '<p class="ck-proto">Protótipo: nada é cobrado. No site de verdade, o cartão é digitado na página segura do Asaas.</p>';

  function telaEscolher() {
    const c = conta(), t0 = inicio(c), hoje = t0 <= Date.now() + 60e3;
    const per = st.periodo, preco = PRECO[st.plano][per];
    const quando = per === 'mensal'
      ? (hoje ? 'O primeiro pagamento é hoje. Depois, todo mês no mesmo dia.' : `Você só paga quando ${emTeste(c) ? 'o teste acabar' : 'o período atual acabar'}, em ${dia(t0)}. Até lá, nada é cobrado.`)
      : (hoje ? `Pagamento único. Vale até ${diaAno(umAno(t0))}.` : `Pagamento único. O ano começa a contar em ${dia(t0)}${emTeste(c) ? ', quando o teste acabar' : ''}, e vale até ${diaAno(umAno(t0))}.`);
    const card = p => {
      const v = PRECO[p][per], mes = per === 'anual' ? v / 12 : v, on = st.plano === p;
      return `<button type="button" class="ck-plano${on ? ' on' : ''}${p === 'pro' ? ' ck-pro' : ''}" role="radio" aria-checked="${on}" data-ck-plano="${p}">
        ${p === 'pro' ? '<span class="ck-tag">Recomendado</span>' : ''}
        <span class="ck-nome">${NOME[p]}</span>
        <span class="ck-preco"><b>${brl(mes)}</b><span>/mês</span></span>
        <small class="ck-bill">${per === 'anual' ? `${brl(v)} uma vez por ano` : 'todo mês, no Pix ou no cartão'}</small>
        <ul>${ITENS[p].map(([t, ok]) => `<li class="${ok ? '' : 'no'}">${I(ok ? 'i-check' : 'i-x')}<span>${t}${ok ? '' : '<span class="sr"> (não incluso)</span>'}</span></li>`).join('')}</ul>
        ${p === 'pro' ? `<span class="ck-dif">Só R$ ${per === 'anual' ? 25 : 30} a mais por mês, com tudo liberado.</span>` : ''}
      </button>`;
    };
    return `${topo('Escolha seu plano', emTeste(c) ? `Você está no teste grátis do Pro: faltam ${c.dias_de_teste || 0} ${c.dias_de_teste === 1 ? 'dia' : 'dias'}.` : c.acesso === false ? 'Seus dados continuam aqui. Escolha um plano para voltar a editar.' : '')}
      ${pixPend(c) ? `<div class="ck-aviso ck-pend"><p>Falta pagar o primeiro Pix do plano ${NOME[pixPend(c)]}. Seu plano começa assim que ele for pago.</p>
        <button type="button" class="pn-btn pri" data-ck-pix-mes>Ver o Pix</button></div>` : ''}
      <div class="ck-per" role="radiogroup" aria-label="Forma de cobrança">
        <button type="button" role="radio" aria-checked="${per === 'mensal'}" data-ck-per="mensal">Mensal</button>
        <button type="button" role="radio" aria-checked="${per === 'anual'}" data-ck-per="anual">Anual <span class="ck-badge">2 meses grátis</span></button>
      </div>
      <div class="ck-planos" role="radiogroup" aria-label="Plano">${card('essencial')}${card('pro')}</div>
      <p class="ck-quando">${quando}</p>
      <div class="pn-acts"><button type="button" class="pn-btn" data-x>Agora não</button>
        <button type="button" class="pn-btn pri" data-ck-ir="pagar">Continuar · ${per === 'mensal' ? `${brl(preco)}/mês` : brl(preco)}</button></div>`;
  }

  // Cartão: digitado na página segura do Asaas. Aqui só explica o caminho e leva a pessoa até lá.
  // o Pix precisa do CPF de quem paga (no cartão, a página do Asaas pede)
  // (no protótipo também é um campo de verdade, conferido aqui mesmo: o CPF não é enviado nem guardado)
  function campoCpf() {
    return `<label class="pn-fld"><span>Seu CPF</span><input name="cpf" inputmode="numeric" autocomplete="off" placeholder="000.000.000-00" required value="${esc(st.cpf || '')}"></label>`;
  }
  function formCartao() {
    const anual = st.periodo === 'anual', troca = st.modo === 'cartao', c = conta(), dePix = troca && st.dePix;
    const botao = dePix ? 'Passar para o cartão' : troca ? 'Colocar o cartão novo' : anual ? `Pagar ${brl(PRECO[st.plano].anual)}` : `Assinar por ${brl(PRECO[st.plano].mensal)}/mês`;
    const proxima = c.renova_em && ms(c.renova_em) > Date.now() + 60e3 && c.situacao !== 'atrasada' ? ` A próxima cobrança, em ${dia(c.renova_em)}, já usa ele.`
      : dePix ? ' O Pix vencido é cancelado e o mês é cobrado no cartão.' : ' A cobrança pendente é feita nele.';
    return `<form class="pn-form ck-form" data-ck-form="cartao" novalidate>
      <ol class="ck-passos ck-ida">
        <li>Toque em ${online() ? `“${botao}”` : '“Simular pagamento”'}.</li>
        <li>${troca && !dePix ? 'Digite o cartão novo' : anual ? `Coloque seus dados e o cartão e escolha em quantas vezes (até 12x)` : 'Coloque seus dados e o cartão'} na página segura do Asaas.</li>
        <li>Você volta para o VOX ${dePix ? 'com a cobrança já no cartão.' : troca ? 'com o cartão trocado.' : 'com o plano já ativo.'}</li>
      </ol>
      ${troca ? `<p class="ck-nota">${I('i-card')}<span>${dePix ? 'O Pix mensal para, e a cobrança passa a ser automática no cartão.' : 'O cartão antigo deixa de ser usado.'}${proxima}</span></p>`
        : !anual ? `<p class="ck-nota">${I('i-dia')}<span>Cobrança automática de ${brl(PRECO[st.plano].mensal)} todo mês no cartão de crédito. Cancele quando quiser, sem multa.</span></p>` : ''}
      <p class="ck-erro" role="alert" hidden></p>
      <button type="submit" class="pn-btn pri ck-go">${online() ? botao : 'Simular pagamento'}</button>
    </form>`;
  }
  function formPix() {
    const mensal = st.periodo === 'mensal', v = PRECO[st.plano][st.periodo], c = conta(), t0 = inicio(c), hoje = t0 <= Date.now() + 60e3;
    const botao = mensal ? `Gerar o primeiro Pix · ${brl(v)}` : `Gerar Pix de ${brl(v)}`;
    return `<form class="pn-form ck-form" data-ck-form="pix" novalidate>
      ${pedeCpf() ? campoCpf() : ''}
      ${mensal ? `<p class="ck-nota">${I('i-dia')}<span>Todo mês o VOX mostra um Pix novo de ${brl(v)} para você pagar até o vencimento. Nada é cobrado sozinho. Cancele quando quiser.</span></p>
      <p class="ck-nota">${I('i-relogio')}<span>${hoje ? 'O primeiro Pix aparece na próxima tela. Seu plano começa assim que ele for pago.'
        : `O primeiro Pix aparece na próxima tela e vence em ${dia(t0)}${emTeste(c) ? ', quando o teste acabar' : ''}. Seu plano começa quando ele for pago, e pagando antes você não perde nenhum dia.`}</span></p>`
      : `<p class="ck-nota">${I('i-relogio')}<span>O código Pix aparece aqui mesmo. A confirmação chega assim que você pagar.</span></p>`}
      <p class="ck-erro" role="alert" hidden></p>
      <button type="submit" class="pn-btn pri ck-go">${online() ? botao : mensal ? 'Gerar o primeiro Pix de exemplo' : 'Gerar Pix de exemplo'}</button>
    </form>`;
  }
  function telaPagar() {
    const anual = st.periodo === 'anual', troca = st.modo === 'cartao', dePix = troca && st.dePix;
    const sub = dePix ? `Plano ${NOME[st.plano]} · mensal · ${brl(PRECO[st.plano].mensal)}/mês, cobrado sozinho no cartão.`
      : troca ? `Plano ${NOME[st.plano]} · mensal. A próxima cobrança usa o cartão novo.`
      : `Plano ${NOME[st.plano]} · ${anual ? `anual · ${brl(PRECO[st.plano].anual)}` : `mensal · ${brl(PRECO[st.plano].mensal)}/mês`}`;
    return `${topo(dePix ? 'Passar para o cartão' : troca ? 'Trocar o cartão' : 'Pagamento', sub, troca ? (assinou(conta()) ? 'gerir' : '') : 'escolher')}
      ${!troca ? `<div class="ck-per ck-met" role="tablist" aria-label="Forma de pagamento">
        <button type="button" role="tab" aria-selected="${st.metodo === 'pix'}" data-ck-met="pix">Pix</button>
        <button type="button" role="tab" aria-selected="${st.metodo === 'cartao'}" data-ck-met="cartao">Cartão de crédito</button></div>` : ''}
      ${!troca && st.metodo === 'pix' ? formPix() : formCartao()}
      <p class="ck-seg">${I('i-lock')}<span>Pagamento processado pelo Asaas. Os dados do cartão não passam pelo VOX.</span></p>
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
    const p = st.pix, mensal = !!st.pixMensal, primeiro = mensal && !!st.primeiroPix, c = conta();
    const ate = p.expira ? ` · vale até ${mesmoDia(p.expira) ? hora(p.expira) : dia(p.expira)}` : '';
    const antes = mensal && p.vence && !mesmoDia(p.vence) && ms(p.vence) > Date.now();
    return `${topo(primeiro ? 'Primeiro Pix' : mensal ? 'Pix do mês' : 'Pague com Pix', mensal ? `Plano ${NOME[st.plano]} · mensal · ${brl(p.valor ? p.valor / 100 : PRECO[st.plano].mensal)}${p.vence ? ` · ${venceTxt(p)}` : ''}`
      : `Plano ${NOME[st.plano]} · anual · ${brl(PRECO[st.plano].anual)}`, primeiro ? 'pagar' : mensal ? 'gerir' : 'pagar')}
      ${primeiro ? `<p class="ck-nota">${I('i-check')}<span>Seu plano ${NOME[st.plano]} começa assim que este Pix for pago.${emTeste(c) && c.teste_ate ? ` Até lá, o teste grátis continua (vai até ${dia(c.teste_ate)}).` : ''}</span></p>` : ''}
      <div class="ck-pix">
        ${online() ? `<img class="ck-qr" src="data:image/png;base64,${esc(p.qr)}" alt="QR Code do Pix" width="200" height="200">` : qrDemo()}
        <ol class="ck-passos"><li>Abra o app do seu banco e escolha pagar com Pix.</li><li>Escaneie o código ou use o Pix copia e cola.</li><li>Confira o valor e confirme.</li></ol>
      </div>
      <div class="ck-copia"><input readonly value="${esc(p.copia_cola)}" aria-label="Pix copia e cola"><button type="button" class="pn-btn" data-ck-copiar>Copiar</button></div>
      ${antes ? `<p class="ck-nota">${I('i-dia')}<span>${primeiro ? 'Pode pagar antes: o primeiro mês só começa a contar no vencimento, você não perde nenhum dia.'
        : 'Pode pagar antes: o mês seguinte conta a partir do vencimento, você não perde nenhum dia.'}</span></p>` : ''}
      <p class="ck-espera" role="status">${st.pixVencido ? (mensal && !primeiro ? 'Este código venceu. Atualize para pagar.' : 'Este Pix venceu. Gere outro para pagar.') : `<span class="pn-spin" aria-hidden="true"></span>Esperando o pagamento${ate}`}</p>
      <div class="pn-acts">${st.pixVencido ? (mensal && !primeiro ? '<button type="button" class="pn-btn pri" data-ck-pix-mes>Atualizar o Pix</button>' : '<button type="button" class="pn-btn pri" data-ck-ir="pagar">Gerar outro Pix</button>')
        : online() ? '<button type="button" class="pn-btn" data-ck-conferir>Já paguei</button>' : '<button type="button" class="pn-btn pri" data-ck-simular-pix>Simular Pix pago</button>'}</div>
      ${prototipo()}`;
  }

  function telaIndo() {
    return `<div class="ck-ok"><h2>Abrindo a página segura do Asaas…</h2><p class="ck-espera" role="status"><span class="pn-spin" aria-hidden="true"></span>Se ela não abrir sozinha, toque no botão.</p>
      <div class="pn-acts"><a class="pn-btn pri" href="${esc(st.link)}" rel="noopener">Ir para o Asaas</a></div></div>`;
  }
  function telaVoltou() {
    const v = st.volta || {};
    if (v.estado === 'nao') return `<div class="ck-ok"><span class="ck-ok-i no">${I('i-x')}</span><h2>O pagamento não foi concluído</h2>
      <p>${v.motivo === 'expirado' ? 'A página de pagamento venceu antes de terminar.' : 'Nada foi cobrado.'} Você pode tentar de novo quando quiser.</p>
      <div class="pn-acts"><button type="button" class="pn-btn" data-x>Agora não</button><button type="button" class="pn-btn pri" data-ck-ir="pagar">Tentar de novo</button></div></div>`;
    if (v.estado === 'demora') return `<div class="ck-ok"><h2>Quase lá</h2>
      <p>O Asaas ainda está confirmando o pagamento. Assim que chegar, o plano muda aqui sozinho. Não precisa pagar de novo.</p>
      <div class="pn-acts"><button type="button" class="pn-btn" data-x>Voltar ao painel</button><button type="button" class="pn-btn pri" data-ck-voltou>Conferir de novo</button></div></div>`;
    return `<div class="ck-ok"><h2>Confirmando seu pagamento…</h2><p class="ck-espera" role="status"><span class="pn-spin" aria-hidden="true"></span>Isso leva só alguns segundos.</p></div>`;
  }

  function telaFeito() {
    const c = conta(), r = st.resultado || {};
    let t = `Pronto! Você está no plano ${NOME[st.plano]}.`, d;
    if (r.situacao === 'em_analise') { t = 'Pagamento em análise'; d = 'O Asaas está confirmando o pagamento. Isso costuma levar poucos minutos; o plano muda aqui sozinho.'; }
    else if (st.modo === 'cartao') { t = st.dePix ? 'Pronto, agora é no cartão.' : 'Cartão trocado.'; d = st.dePix ? 'O Pix mensal parou. As próximas cobranças vão para o cartão, sozinhas.' : 'As próximas cobranças vão para o cartão novo.'; }
    else if (r.pixPago) {
      if (!r.primeiro) t = 'Pix recebido!';
      d = `${r.primeiro ? 'Pix recebido. ' : ''}${c.renova_em ? `Seu plano está pago até ${dia(c.renova_em)}. ` : ''}O próximo Pix aparece aqui no VOX antes de vencer.`;
    } else if (st.periodo === 'mensal') {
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
    const pix = noPix(c);
    if (c.assinatura_mensal) {
      resumo = [`Plano ${NOME[c.plano] || 'Pro'} · mensal${pix ? ' no Pix' : ''}`, `${brl(PRECO[c.plano] ? PRECO[c.plano].mensal : 119.9)} por mês`,
        pix ? (c.renova_em ? `${c.situacao === 'atrasada' ? 'Pix venceu' : 'Próximo Pix vence'} em ${dia(c.renova_em)}` : 'Um Pix por mês, pago aqui no VOX')
          : `${c.renova_em ? `Próxima cobrança em ${dia(c.renova_em)}` : 'Cobrança todo mês'}${cartao ? ` · cartão final ${cartao}` : ''}`];
      if (pix) acoes.push(c.situacao === 'atrasada' ? ['pixmes', 'i-cash', 'Pagar o Pix vencido', 'Pague para não perder o acesso']
        : ['pixmes', 'i-cash', 'Pagar o Pix do mês', c.renova_em ? `Vence em ${dia(c.renova_em)}. Pode pagar antes.` : 'Ver o código e pagar']);
      acoes.push(outro === 'pro'
        ? ['trocar', 'star', 'Passar para o Pro', 'Só R$ 30 a mais por mês, com tudo liberado']
        : ['trocar', 'star', 'Trocar para o Essencial', `${brl(PRECO.essencial.mensal)} por mês, com até 5 publis em andamento`]);
      acoes.push(['anual', 'i-dia', 'Mudar para o anual', `2 meses grátis: ${brl(PRECO[c.plano === 'essencial' ? 'essencial' : 'pro'].anual)} por ano`]);
      acoes.push(pix ? ['cartao', 'i-card', 'Passar para o cartão', 'Cobrança automática todo mês, sem precisar lembrar'] : ['cartao', 'i-card', 'Trocar o cartão', 'Para as próximas cobranças']);
      acoes.push(['cancelar', 'i-x', 'Cancelar assinatura', c.renova_em ? `Você usa até ${dia(c.renova_em)}` : 'Sem multa']);
    } else if (c.situacao === 'cancelada') {
      resumo = [`Plano ${NOME[c.plano] || 'Pro'} · cancelado`, `Você usa até ${diaAno(c.renova_em)}`, 'Depois, a conta fica só para consulta. Nada é apagado.'];
      if (!pixPend(c)) acoes.push(['escolher', 'star', 'Assinar de novo', 'A cobrança só começa quando o período atual acabar']);
    } else {
      const falta = ms(c.renova_em) - Date.now();
      resumo = [`Plano ${NOME[c.plano] || 'Pro'} · anual`, `Vale até ${diaAno(c.renova_em)}`, 'Pagamento único, sem renovação automática.'];
      acoes.push(falta < 60 * DAY ? ['renovar', 'i-dia', 'Renovar por mais um ano', 'O ano novo começa quando o atual acabar']
        : ['renovar', 'i-dia', 'Pagar mais um ano agora', 'Soma mais um ano ao que você já tem']);
    }
    // começou a assinar no Pix e não pagou: o primeiro Pix vem antes de tudo
    if (pixPend(c)) acoes.unshift(['pixmes', 'i-cash', 'Pagar o primeiro Pix', `Seu plano ${NOME[pixPend(c)]} mensal começa assim que ele for pago`]);
    const lista = hist === null ? '<p class="ck-vazio"><span class="pn-spin" aria-hidden="true"></span>Carregando…</p>'
      : hist.length ? `<ul class="ck-hist">${hist.map(h => {
        const [rot, cls] = SITUACAO[h.situacao] || [h.situacao, ''];
        const o = h.tipo === 'assinatura' ? `Assinatura ${NOME[h.plano] || ''} mensal${h.metodo === 'pix' ? ' · Pix' : ''}` : `${NOME[h.plano] || ''} ${h.periodo}${h.metodo === 'pix' ? ' · Pix' : h.cartao_final ? ` · cartão ${h.cartao_final}` : ' · cartão'}`;
        return `<li><span class="ck-h-d">${curta(h.criado_em)}</span><span class="ck-h-o">${esc(o)}</span><b>${brl(h.valor_centavos / 100)}</b><span class="ck-st ${cls}">${rot}</span></li>`;
      }).join('')}</ul>` : '<p class="ck-vazio">Nenhum pagamento ainda.</p>';
    return `${topo('Seu plano', '')}
      ${c.situacao === 'atrasada' ? `<p class="ck-aviso forte">${pix ? 'Seu Pix do mês venceu. Pague para não perder o acesso.' : 'Não conseguimos cobrar seu cartão. Troque o cartão para não perder o acesso.'}</p>` : ''}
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
        A partir ${noPix(c) ? 'do próximo Pix' : 'da próxima cobrança'}${c.renova_em ? `, em ${dia(c.renova_em)}` : ''}, o valor passa a ser ${brl(PRECO[novo].mensal)} por mês.</p>
      <p class="ck-erro" role="alert" hidden></p>
      <div class="pn-acts"><button type="button" class="pn-btn" data-ck-ir="gerir">Voltar</button><button type="button" class="pn-btn pri" data-ck-trocar-sim="${novo}">Trocar para o ${NOME[novo]}</button></div>${prototipo()}`;
  }

  const TELAS = { escolher: telaEscolher, pagar: telaPagar, pix: telaPix, indo: telaIndo, voltou: telaVoltou, feito: telaFeito, gerir: telaGerir, cancelar: telaCancelar, trocar: telaTrocar };
  function desenha(foco) {
    if (!ctx) return;
    ctx.box.innerHTML = TELAS[st.passo]();
    const sheet = ctx.box.closest('.pn-sheet'); if (sheet) sheet.scrollTop = 0;
    if (foco !== false) { const f = ctx.box.querySelector('h2'); if (f) { f.tabIndex = -1; f.focus({ preventScroll: true }); } }
  }
  const ir = passo => { pararPix(); pararVolta(); st.passo = passo; if (passo === 'pagar') st.erro = ''; desenha(); };
  const erro = (msg, form) => {
    const p = (form || ctx.box).querySelector('.ck-erro');
    if (p) { p.textContent = msg; p.hidden = !msg; }
    else if (msg) ctx.toast(msg);
  };
  const ocupado = (btn, on, txt) => { if (!btn) return; if (on) { btn.dataset.t = btn.textContent; btn.textContent = txt || 'Processando…'; } else if (btn.dataset.t) btn.textContent = btn.dataset.t; btn.disabled = on; };

  /* ---------- ações ---------- */
  const servidor = corpo => DB().pagamento(corpo);
  // Endereço desta página, para o Asaas devolver a pessoa aqui depois de pagar.
  const voltaPara = () => location.origin + location.pathname;
  const pronto = (c, passo = 'feito') => {
    if (c) ctx.conta = c;
    ctx.pronto(ctx.conta);
    st.passo = passo;
    if (passo === 'gerir') carregaHistorico(); else hist = null;
    desenha();
  };

  // Cartão: pede ao servidor a página do Asaas e leva a pessoa até ela.
  async function pagarCartao(form) {
    const btn = form.querySelector('.ck-go');
    erro('', form);
    if (!online()) return simular(btn);
    ocupado(btn, true, 'Abrindo…');
    try {
      const corpo = st.modo === 'cartao' ? { acao: 'cartao' }
        : st.periodo === 'mensal' ? { acao: 'assinar', plano: st.plano }
        : { acao: 'pagar', plano: st.plano, metodo: 'cartao' };
      const r = await servidor({ ...corpo, volta: voltaPara() });
      if (!r || !r.link) throw Object.assign(new Error('Não deu para abrir a página de pagamento. Tente de novo.'), { code: 'P0001' });
      guarda({ plano: st.plano, periodo: st.periodo, modo: st.modo, dePix: !!st.dePix, id: r.id, primeira_cobranca: r.primeira_cobranca, t: Date.now() });
      st.link = r.link; st.passo = 'indo'; desenha();
      location.assign(r.link);
    } catch (e) {
      ocupado(btn, false);
      erro(DB().human(e), form);
    }
  }

  async function gerarPix(form) {
    const btn = form.querySelector('.ck-go'), mensal = st.periodo === 'mensal';
    erro('', form);
    // o CPF é conferido antes de tudo (também no protótipo)
    const cpf = form.cpf ? form.cpf.value : '';
    if (form.cpf) {
      st.cpf = cpf;
      if (!digitos(cpf)) { form.cpf.focus(); return erro('Coloque o seu CPF.', form); }
      if (!cpfOk(cpf)) { form.cpf.focus(); return erro('Confira o CPF.', form); }
    }
    if (!online() && mensal) return simular(btn);
    if (!online()) {
      ocupado(btn, true, 'Gerando…');
      setTimeout(() => { if (!ctx) return; st.pix = { copia_cola: '00020126580014BR.GOV.BCB.PIX0136exemplo-de-pix-do-prototipo5204000053039865802BR', expira: Date.now() + 30 * 60e3 }; st.pixVencido = false; st.passo = 'pix'; desenha(); }, 700);
      return;
    }
    ocupado(btn, true, mensal ? 'Assinando…' : 'Gerando…');
    try {
      if (mensal) return await assinarPix(cpf);
      const r = await servidor({ acao: 'pagar', plano: st.plano, metodo: 'pix', ...(cpf ? { cpf: digitos(cpf) } : {}) });
      marcaCpf();
      if (r.situacao === 'aprovado') { st.resultado = r; pronto(r.conta); return; }
      if (!r.pix || !r.pix.copia_cola) throw Object.assign(new Error('Não deu para gerar o Pix agora. Tente de novo.'), { code: 'P0001' });
      st.pix = r.pix; st.pixId = r.id; st.pixVencido = false; st.passo = 'pix'; desenha();
      esperarPix();
    } catch (e) { ocupado(btn, false); if (!mostraCpf(e, form)) erro(DB().human(e), form); }
  }
  // Mensal no Pix: mostra o primeiro Pix na hora. O plano só vale depois que ele é pago
  // (no teste, vence quando o teste acaba; pagando antes, nenhum dia se perde).
  async function assinarPix(cpf) {
    const r = await servidor({ acao: 'assinar', plano: st.plano, metodo: 'pix', ...(cpf ? { cpf: digitos(cpf) } : {}) });
    marcaCpf();
    if (r.conta && ctx) { ctx.conta = r.conta; ctx.pronto(r.conta); }
    if (!ctx) return;
    if (!r.pix || !r.pix.copia_cola) throw Object.assign(new Error('Não deu para gerar o Pix agora. Tente de novo.'), { code: 'P0001' });
    Object.assign(st, { pix: r.pix, pixId: r.pix.id, pixMensal: true, pixVencido: false, primeiroPix: true });
    ir('pix');
    esperarPix();
  }
  // O Pix do mês em aberto (o vencido primeiro), com o código para pagar.
  async function pixMes(btn) {
    const c = conta(), pend = pixPend(c);
    Object.assign(st, { plano: pend || (c.plano === 'essencial' ? 'essencial' : 'pro'), periodo: 'mensal', modo: '', metodo: 'pix' });
    if (!online()) {
      Object.assign(st, { pix: { copia_cola: '00020126580014BR.GOV.BCB.PIX0136exemplo-de-pix-do-mes5204000053039865802BR', valor: PRECO[st.plano].mensal * 100,
        vence: (pend ? c.pix_vence : c.renova_em) || new Date().toISOString(), vencido: !pend && c.situacao === 'atrasada' }, pixMensal: true, pixVencido: false, primeiroPix: !!pend });
      ir('pix');
      return;
    }
    ocupado(btn, true, 'Buscando o Pix…');
    try {
      const r = await servidor({ acao: 'pix_mes' });
      if (r.conta && ctx) { ctx.conta = r.conta; ctx.pronto(r.conta); }
      if (!ctx) return;
      if (!r.pix || !r.pix.copia_cola) {
        ocupado(btn, false);
        ctx.toast(`O próximo Pix ainda não foi gerado. Ele aparece aqui antes de vencer${c.renova_em ? `, em ${dia(c.renova_em)}` : ''}.`);
        return;
      }
      const p1 = r.pendente && (r.pendente.plano === 'essencial' || r.pendente.plano === 'pro') ? r.pendente.plano : '';
      Object.assign(st, { pix: r.pix, pixId: r.pix.id, pixMensal: true, pixVencido: false, primeiroPix: !!r.pendente, ...(p1 ? { plano: p1 } : {}) });
      ir('pix');
      esperarPix();
    } catch (e) {
      ocupado(btn, false);
      // o primeiro Pix venceu e a tentativa acabou: volta para escolher o plano
      if (e.erro === 'sem_assinatura' && pend && ctx) { ctx.conta = Object.assign({}, c, { pix_pendente: null }); ctx.pronto(ctx.conta); ir('escolher'); ctx.toast('Aquele Pix venceu. Escolha o plano de novo para gerar outro.'); return; }
      erro(DB().human(e));
    }
  }
  // o servidor pediu o CPF e o campo não estava na tela (o Asaas ainda não tem): mostra o campo
  function mostraCpf(e, form) {
    if (e.erro !== 'cpf' || form.cpf) return false;
    st.pedeCpf = true; desenha();
    const f = ctx && ctx.box.querySelector('[data-ck-form="pix"]');
    if (f) { erro('Coloque o seu CPF para continuar.', f); if (f.cpf) f.cpf.focus(); }
    return true;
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
      if (r.situacao === 'aprovado') { pararPix(); st.resultado = { ...r, pixPago: !!st.pixMensal, primeiro: !!st.primeiroPix }; pronto(r.conta); }
      else if (r.situacao === 'recusado') { pararPix(); st.pixVencido = true; desenha(false); }
      else if (avisa) ctx.toast('Ainda não chegou. Pode levar alguns segundos depois de pagar.');
    } catch (e) { if (avisa) ctx.toast(DB().human(e)); }
  }

  // Volta da página do Asaas: confere de tempos em tempos até o pagamento aparecer (o aviso do Asaas leva alguns segundos).
  let tVolta = null;
  function pararVolta() { if (tVolta) clearTimeout(tVolta); tVolta = null; }
  function esperarVolta(n = 0) {
    pararVolta();
    if (!ctx || st.passo !== 'voltou') return;
    DB().pagamento({ acao: 'conferir' }).then(r => {
      if (!ctx || st.passo !== 'voltou') return;
      if (r && r.conta) { ctx.conta = r.conta; ctx.pronto(r.conta); }
      const p = r && r.pagina, sit = p && p.situacao;
      if (sit === 'aprovado' || sit === 'em_analise') {
        guarda(null);
        Object.assign(st, { plano: p.plano || st.plano, periodo: p.periodo || st.periodo, modo: p.motivo === 'cartao' ? 'cartao' : '', dePix: p.motivo === 'cartao' && !!st.dePix });
        st.resultado = { situacao: sit, primeira_cobranca: (st.volta && st.volta.primeira_cobranca) || undefined };
        pronto(r.conta);
        return;
      }
      if (sit === 'recusado') { guarda(null); st.volta.estado = 'nao'; desenha(); return; }
      if (n >= 20) { st.volta.estado = 'demora'; desenha(); return; }
      tVolta = setTimeout(() => esperarVolta(n + 1), n < 5 ? 2500 : 5000);
    }, () => {
      if (!ctx || st.passo !== 'voltou') return;
      if (n >= 20) { st.volta.estado = 'demora'; desenha(); return; }
      tVolta = setTimeout(() => esperarVolta(n + 1), 5000);
    });
  }

  // Protótipo: muda o plano só neste navegador.
  function simular(btn) {
    ocupado(btn, true);
    setTimeout(() => {
      if (!ctx) return;
      const c = Object.assign({}, conta()), t0 = inicio(c);
      const pix = st.metodo === 'pix' && st.modo !== 'cartao';
      const pg = { criado_em: new Date().toISOString(), plano: st.plano, periodo: st.periodo, metodo: pix ? 'pix' : 'cartao', cartao_final: pix ? null : '4242' };
      let r = { situacao: 'aprovado', primeira_cobranca: st.periodo === 'mensal' ? new Date(t0).toISOString() : undefined };
      if (st.modo === 'cartao') {
        if (st.dePix) c.metodo_mensal = 'cartao';
        ctx.demoPag({ tipo: 'assinatura', ...pg, plano: c.plano, periodo: 'mensal', valor_centavos: PRECO[c.plano].mensal * 100, situacao: 'authorized' });
      } else if (st.periodo === 'mensal' && pix) {
        // a conta não muda: o plano só vale depois que o primeiro Pix for pago
        const vence = new Date(t0).toISOString();
        Object.assign(c, { pix_pendente: st.plano, pix_vence: vence });
        Object.assign(st, { pix: { copia_cola: '00020126580014BR.GOV.BCB.PIX0136exemplo-de-pix-do-mes5204000053039865802BR', valor: PRECO[st.plano].mensal * 100, vence },
          pixMensal: true, pixVencido: false, primeiroPix: true });
        ctx.conta = c; ctx.pronto(c);
        ir('pix');
        return;
      } else if (st.periodo === 'mensal') {
        Object.assign(c, { plano: st.plano, situacao: 'ativa', periodo: 'mensal', assinatura_mensal: true, metodo_mensal: 'cartao', acesso: true, renova_em: new Date(t0).toISOString(), plano_em_uso: st.plano, pix_pendente: null });
        ctx.demoPag({ tipo: 'assinatura', ...pg, valor_centavos: PRECO[st.plano].mensal * 100, situacao: 'authorized' });
      } else {
        Object.assign(c, { plano: st.plano, situacao: 'ativa', periodo: 'anual', assinatura_mensal: false, acesso: true, renova_em: new Date(umAno(t0)).toISOString(), plano_em_uso: st.plano, pix_pendente: null });
        ctx.demoPag({ tipo: 'avulso', ...pg, valor_centavos: PRECO[st.plano].anual * 100, situacao: 'approved' });
      }
      st.resultado = r;
      pronto(c);
    }, 900);
  }
  // Protótipo: o Pix do mês foi pago (o mês seguinte conta a partir do vencimento).
  function simularMes(btn) {
    ocupado(btn, true);
    setTimeout(() => {
      if (!ctx) return;
      const c = Object.assign({}, conta()), vence = ms(st.pix.vence) || Date.now(), agora = new Date().toISOString();
      if (st.primeiroPix) {
        // pagou o primeiro Pix: agora sim a assinatura vale, e o mês conta a partir do vencimento
        Object.assign(c, { plano: st.plano, plano_em_uso: st.plano, situacao: 'ativa', periodo: 'mensal', assinatura_mensal: true, metodo_mensal: 'pix', acesso: true,
          pix_pendente: null, pix_vence: null, renova_em: new Date(Math.max(umMes(vence), inicio(c))).toISOString() });
        ctx.demoPag({ tipo: 'assinatura', criado_em: agora, plano: st.plano, periodo: 'mensal', metodo: 'pix', valor_centavos: PRECO[st.plano].mensal * 100, situacao: 'authorized' });
      } else Object.assign(c, { situacao: 'ativa', acesso: true, renova_em: new Date(Math.max(umMes(vence), ms(c.renova_em))).toISOString() });
      ctx.demoPag({ tipo: 'cobranca', criado_em: agora, plano: c.plano, periodo: 'mensal', metodo: 'pix', valor_centavos: PRECO[st.plano].mensal * 100, situacao: 'approved' });
      st.resultado = { situacao: 'aprovado', pixPago: true, primeiro: !!st.primeiroPix };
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
    if (d.ckPer) { st.periodo = d.ckPer; st.metodo = d.ckPer === 'mensal' ? 'cartao' : 'pix'; desenha(false); return; }
    if (d.ckPlano) { st.plano = d.ckPlano; desenha(false); const b = ctx.box.querySelector(`[data-ck-plano="${d.ckPlano}"]`); if (b) b.focus(); return; }
    if (d.ckMet) { st.metodo = d.ckMet; desenha(false); const b = ctx.box.querySelector(`[data-ck-met="${d.ckMet}"]`); if (b) b.focus(); return; }
    if (t.hasAttribute('data-ck-copiar')) {
      const v = st.pix && st.pix.copia_cola;
      try { navigator.clipboard.writeText(v).then(() => ctx.toast('Código Pix copiado.'), () => { ctx.box.querySelector('.ck-copia input').select(); ctx.toast('Selecione e copie o código.'); }); }
      catch (x) { ctx.toast('Selecione e copie o código.'); }
      return;
    }
    if (t.hasAttribute('data-ck-conferir')) { conferirPix(true); return; }
    if (t.hasAttribute('data-ck-voltou')) { st.volta.estado = ''; desenha(); esperarVolta(); return; }
    if (t.hasAttribute('data-ck-simular-pix')) { if (st.pixMensal) simularMes(t); else { st.metodo = 'pix'; simular(t); } return; }
    if (t.hasAttribute('data-ck-pix-mes')) { pixMes(t); return; }
    if (t.hasAttribute('data-ck-cancelar-sim')) { cancelar(t); return; }
    if (d.ckTrocarSim) { trocar(t, d.ckTrocarSim); return; }
    if (d.ckAcao) {
      const c = conta();
      if (d.ckAcao === 'trocar') { ir('trocar'); return; }
      if (d.ckAcao === 'cancelar') { ir('cancelar'); return; }
      if (d.ckAcao === 'pixmes') { pixMes(t); return; }
      if (d.ckAcao === 'cartao') { Object.assign(st, { modo: 'cartao', dePix: noPix(c), plano: c.plano === 'essencial' ? 'essencial' : 'pro', periodo: 'mensal' }); ir('pagar'); return; }
      if (d.ckAcao === 'anual' || d.ckAcao === 'renovar') { Object.assign(st, { modo: '', plano: c.plano === 'essencial' ? 'essencial' : 'pro', periodo: 'anual', metodo: 'pix' }); ir('pagar'); return; }
      if (d.ckAcao === 'escolher') { Object.assign(st, { modo: '', periodo: 'mensal', metodo: 'cartao' }); ir('escolher'); return; }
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
    if (ctx && ctx.box.contains(t) && t.name === 'cpf') {
      const p = t.selectionStart === t.value.length; t.value = mascaraCpf(t.value); if (p) t.selectionStart = t.selectionEnd = t.value.length;
      if (t.form) erro('', t.form); // a mensagem de CPF errado some quando a pessoa corrige
    }
  }

  window.VOXPay = {
    // ctx: { box, online, conta, toast(msg), pronto(conta), demoPag(novo?) }
    // foco: 'cartao' abre direto a troca de cartão; 'pix', o Pix do mês; 'volta:ok|cancelado|expirado', na volta da página do Asaas
    abrir(c, foco) {
      if (ctx && ctx.box !== c.box) VOXPay.fechou();
      ctx = c;
      const k = conta();
      st = { passo: 'escolher', plano: k.plano === 'essencial' ? 'essencial' : 'pro', periodo: 'mensal', metodo: 'cartao', modo: '' };
      if (!ctx.box.dataset.ck) {
        ctx.box.dataset.ck = '1';
        ctx.box.addEventListener('click', clique);
        ctx.box.addEventListener('submit', enviar);
        ctx.box.addEventListener('input', digita);
      }
      const volta = /^volta:(ok|cancelado|expirado)$/.exec(foco || '');
      if (volta && online()) {
        const g = guardado() || {};
        if (g.plano === 'essencial' || g.plano === 'pro') st.plano = g.plano;
        if (g.periodo === 'mensal' || g.periodo === 'anual') st.periodo = g.periodo;
        st.modo = g.modo === 'cartao' ? 'cartao' : '';
        st.dePix = st.modo === 'cartao' && !!g.dePix;
        st.metodo = 'cartao';
        st.volta = { primeira_cobranca: g.primeira_cobranca, estado: volta[1] === 'ok' ? '' : 'nao', motivo: volta[1] };
        st.passo = 'voltou';
        // mesmo cancelando, confere uma vez: a pessoa pode ter pago e fechado a página antes de voltar
        if (volta[1] !== 'ok') { guarda(null); DB().pagamento({ acao: 'conferir' }).then(r => { if (r && r.conta && ctx) { ctx.conta = r.conta; ctx.pronto(r.conta); } }, () => {}); }
        desenha();
        if (volta[1] === 'ok') esperarVolta();
        return;
      }
      if (foco === 'pix' && noPix(k)) { st.passo = 'gerir'; carregaHistorico(); desenha(); pixMes(null); return; }
      if (foco === 'pix' && pixPend(k)) { desenha(); pixMes(null); return; }
      if (foco === 'cartao' && k.assinatura_mensal) { Object.assign(st, { modo: 'cartao', dePix: noPix(k), passo: 'pagar' }); }
      else if (assinou(k)) { st.passo = 'gerir'; carregaHistorico(); }
      desenha();
    },
    fechou() { pararPix(); pararVolta(); ctx = null; }
  };
}
