// VOX — pagamento pelo Asaas (Supabase Edge Function "pagamento").
//
// O site chama (com a pessoa logada, só quem criou a conta):
//   POST {acao: 'assinar', plano, volta}                 → abre a página do Asaas para a assinatura mensal no cartão
//   POST {acao: 'assinar', plano, metodo: 'pix', cpf}    → mensal no Pix: devolve o primeiro Pix (o plano só vale depois de pago)
//   POST {acao: 'pix_mes'}                               → o Pix do mês em aberto (ou o primeiro, se ainda não foi pago)
//   POST {acao: 'pagar', plano, metodo: 'pix', cpf}      → plano anual no Pix (devolve o QR Code, pago no próprio VOX)
//   POST {acao: 'pagar', plano, metodo: 'cartao', volta} → abre a página do Asaas para o anual no cartão (até 12x)
//   POST {acao: 'cartao', volta}                         → abre a página do Asaas para trocar o cartão da assinatura
//   POST {acao: 'conferir', id?}                         → confere um Pix (id) ou tudo o que está aberto
//   POST {acao: 'trocar', plano}                         → muda o plano da assinatura mensal
//   POST {acao: 'cancelar'}                              → cancela a assinatura mensal
// "volta" é o endereço do site: o Asaas devolve a pessoa para ele com ?pagamento=ok|cancelado|expirado.
// O Asaas avisa em  POST ?aviso=asaas  (com o token do cabeçalho asaas-access-token conferido).
//
// O cartão é digitado só na página do Asaas: o número nunca passa pelo VOX.
// Segredos (Edge Functions > Secrets no Supabase): ASAAS_API_KEY e ASAAS_WEBHOOK_TOKEN. SITE_URL é opcional.
// O Supabase já fornece SUPABASE_URL e SUPABASE_DB_URL.

// deno-lint-ignore-file no-explicit-any
import postgres from 'npm:postgres@3.4.5';
import {
  PRECOS, NOMES, PARCELAS_MAX, CHECKOUT_MINUTOS, ehPlano, reais, centavos, referencia, lerReferencia, cpfValido,
  ultimos4, urlDaApi, linkDoCheckout, dataBrasilia, dataHoraBrasilia, lerData, mesSeguinte, planoDoValor,
  statusDoPagamento, statusDoMes, statusDaAssinatura, situacaoDoPagamento, tokenConfere, enderecoDeVolta, type Plano, type Periodo
} from './regras.ts';

const env = (k: string) => (Deno.env.get(k) || '').trim();
const CHAVE = env('ASAAS_API_KEY');
const TOKEN_AVISO = env('ASAAS_WEBHOOK_TOKEN');
const API = urlDaApi(CHAVE, env('ASAAS_API_URL'));
const SUPA = env('SUPABASE_URL').replace(/\/+$/, '');
const SITE = env('SITE_URL') || SUPA;
const enc = encodeURIComponent;

let db: any = null;
const sql = () => db || (db = postgres(env('SUPABASE_DB_URL'), { prepare: false, max: 2, idle_timeout: 20 }));

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
  'Access-Control-Allow-Methods': 'POST, OPTIONS'
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

class Falha extends Error { constructor(public codigo: string, msg?: string, public status = 400) { super(msg || codigo); } }

// ---------- Asaas ----------
async function asaas(metodo: string, caminho: string, corpo?: unknown) {
  const r = await fetch(API + caminho, {
    method: metodo,
    headers: { access_token: CHAVE, 'User-Agent': 'VOX', 'Content-Type': 'application/json', Accept: 'application/json' },
    body: corpo === undefined ? undefined : JSON.stringify(corpo)
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) {
    const e0 = (Array.isArray(d.errors) && d.errors[0]) || {};
    const e = new Falha('asaas', `${r.status} ${e0.code || ''} ${e0.description || ''}`.trim(), 502);
    (e as any).http = r.status;
    (e as any).corpo = d;
    throw e;
  }
  return d;
}
const naoAchou = (e: unknown) => e instanceof Falha && (e as any).http === 404;
const recusouPedido = (e: unknown) => e instanceof Falha && e.codigo === 'asaas' && (e as any).http >= 400 && (e as any).http < 500 && (e as any).http !== 401;
// Busca algo que pode já ter sido apagado no Asaas (404 vira null).
async function talvez(caminho: string) {
  try { return await asaas('GET', caminho); } catch (e) { if (naoAchou(e)) return null; throw e; }
}
// Só o código e a descrição do erro do Asaas (nunca o corpo inteiro), sem e-mails nem números longos.
function codigoDoAsaas(e: any) {
  const d = e.corpo || {}, e0 = (Array.isArray(d.errors) && d.errors[0]) || {};
  const detalhe = String(e0.description || '').replace(/\S+@\S+/g, '(e-mail)').replace(/\d{6,}/g, '(número)').slice(0, 160);
  return { http: e.http, codigo: String(e0.code || '').replace(/[^\w.:-]/g, '').slice(0, 60), ...(detalhe ? { detalhe } : {}) };
}
const comCodigo = (f: Falha, e: unknown) => Object.assign(f, { asaas: codigoDoAsaas(e) });
const ehAssinaturaAsaas = (id: unknown) => /^sub_/.test(String(id || ''));
const ehClienteAsaas = (id: unknown) => /^cus_/.test(String(id || ''));

// ---------- quem está chamando ----------
async function quemChama(req: Request) {
  const auth = req.headers.get('authorization') || '';
  const apikey = req.headers.get('apikey') || env('SUPABASE_ANON_KEY');
  if (!/^Bearer\s+\S+/.test(auth)) throw new Falha('entrar', 'Entre na sua conta primeiro.', 401);
  const r = await fetch(SUPA + '/auth/v1/user', { headers: { apikey, Authorization: auth } });
  if (!r.ok) throw new Falha('entrar', 'Sua sessão terminou. Entre de novo.', 401);
  const u = await r.json();
  const [c] = await sql()`select c.*, m.papel,
      (select nome from public.criadores where conta_id = c.id order by criado_em limit 1) as criador_nome
    from public.membros m join public.contas c on c.id = m.conta_id
    where m.user_id = ${u.id} order by (m.papel = 'dono') desc, c.criado_em limit 1`;
  if (!c) throw new Falha('sem_conta', 'Conta não encontrada.', 404);
  if (c.papel !== 'dono') throw new Falha('so_dono', 'Só quem criou a conta pode cuidar do pagamento.', 403);
  return { conta: c as any, email: String(u.email || '') };
}

// a conta como o app a vê, e como a mensal é paga (Pix ou cartão)
const contaParaOSite = async (id: string) => {
  const [c] = await sql()`select m.*, (select p.metodo from public.pagamentos p join public.contas k on k.id = m.id
      where p.tipo = 'assinatura' and p.mp_id = k.gateway_assinatura_id limit 1) as metodo_mensal,
    (select p.plano from public.pagamentos p where p.conta_id = m.id and p.tipo = 'assinatura' and p.metodo = 'pix'
      and p.situacao = 'pending' order by p.criado_em desc limit 1) as pix_pendente
    from public.minha_conta m where m.id = ${id}`;
  return c || null;
};
const contaExiste = async (id: string) => (await sql()`select 1 from public.contas where id = ${id}`).length > 0;
const nomeDaConta = (conta: any, email: string) => String(conta.criador_nome || conta.nome || email || 'Cliente VOX').trim().slice(0, 100);

// Cliente no Asaas (um por conta do VOX, com CPF), para o Pix. A página do cartão cadastra o seu sozinha.
async function garanteCliente(conta: any, email: string, cpf: string) {
  if (ehClienteAsaas(conta.gateway_cliente_id)) return String(conta.gateway_cliente_id);
  let c: any;
  try {
    c = await asaas('POST', '/v3/customers', {
      name: nomeDaConta(conta, email), cpfCnpj: cpf, email: email || undefined,
      externalReference: conta.id, notificationDisabled: true
    });
  } catch (e) {
    if (recusouPedido(e)) throw comCodigo(new Falha('cpf', 'Confira o CPF.'), e);
    throw e;
  }
  const [r] = await sql()`update public.contas
      set gateway_cliente_id = case when left(gateway_cliente_id, 4) = 'cus_' then gateway_cliente_id else ${String(c.id)} end
    where id = ${conta.id} returning gateway_cliente_id`;
  conta.gateway_cliente_id = r ? r.gateway_cliente_id : String(c.id);
  return String(conta.gateway_cliente_id);
}
async function guardaCliente(conta: string, cliente: unknown) {
  if (ehClienteAsaas(cliente)) await sql()`update public.contas set gateway_cliente_id = ${String(cliente)}
    where id = ${conta} and (gateway_cliente_id is null or left(gateway_cliente_id, 4) <> 'cus_')`;
}

// ---------- de quem é o que o Asaas mandou ----------
type Alvo = { conta: string; plano: Plano; periodo: Periodo; checkout?: any };
async function checkoutDe(id: unknown) {
  if (!id) return null;
  const [c] = await sql()`select * from public.checkouts where id = ${String(id)}`;
  return c || null;
}
async function donoDaAssinatura(sub: any): Promise<Alvo | null> {
  const ck = await checkoutDe(sub.checkoutSession);
  if (ck) return { conta: ck.conta_id, plano: ck.plano, periodo: 'mensal', checkout: ck };
  const [a] = await sql()`select conta_id, plano from public.pagamentos where tipo = 'assinatura' and mp_id = ${String(sub.id)}`;
  if (a) return { conta: a.conta_id, plano: a.plano, periodo: 'mensal' };
  const ref = lerReferencia(sub.externalReference);
  if (ref && ref.periodo === 'mensal') {
    if (await contaExiste(ref.conta)) return ref;
    if (statusDaAssinatura(sub) === 'authorized') await cancelaNoAsaas(String(sub.id)); // conta apagada: para de cobrar
  }
  return null;
}
async function donoDoPagamento(p: any): Promise<Alvo | null> {
  const ck = await checkoutDe(p.checkoutSession);
  if (ck) return { conta: ck.conta_id, plano: ck.plano, periodo: ck.periodo, checkout: ck };
  if (p.subscription) {
    const [a] = await sql()`select conta_id, plano from public.pagamentos where tipo = 'assinatura' and mp_id = ${String(p.subscription)}`;
    if (a) return { conta: a.conta_id, plano: a.plano, periodo: 'mensal' };
  }
  const ref = lerReferencia(p.externalReference);
  if (ref && await contaExiste(ref.conta)) return ref;
  return null;
}

// ---------- gravar o que o Asaas disse ----------
async function cancelaNoAsaas(id: string) {
  if (!ehAssinaturaAsaas(id)) return; // sobra do Mercado Pago (teste): não há o que cancelar aqui
  try { await asaas('DELETE', `/v3/subscriptions/${enc(id)}`); }
  catch (e) { if (!naoAchou(e)) { console.error('cancelar assinatura antiga', id, e); return; } }
  await sql()`update public.pagamentos set situacao = 'cancelled', atualizado_em = now() where tipo = 'assinatura' and mp_id = ${id}`;
}

// Assinaturas no Pix desta conta que ainda esperam o primeiro Pix (a conta não mudou por causa delas).
const pixPendentes = (conta: string) => sql()`select mp_id, plano from public.pagamentos where conta_id = ${conta}
  and tipo = 'assinatura' and metodo = 'pix' and situacao = 'pending' order by criado_em desc limit 5`;
async function cancelaPixPendentes(conta: string, exceto = '') {
  for (const a of await pixPendentes(conta)) if (String(a.mp_id) !== exceto) await cancelaNoAsaas(String(a.mp_id));
}

// Assinatura mensal. A que nasceu de uma página de pagamento aberta pela pessoa é adotada (uma vez só).
// A do Pix só vale depois que o primeiro Pix é pago (pago = true): até lá fica pendente e a conta não muda.
async function registraAssinatura(alvo: Alvo, sub: any, pago = false) {
  let status: string = statusDaAssinatura(sub);
  const valor = centavos(sub.value);
  const plano: Plano = planoDoValor(valor) || (lerReferencia(sub.externalReference) || alvo).plano;
  const ck = alvo.checkout;
  const [c] = await sql()`select gateway_assinatura_id from public.contas where id = ${alvo.conta}`;
  const antiga = c && c.gateway_assinatura_id;
  const primeiroPix = sub.billingType === 'PIX' && String(antiga || '') !== String(sub.id);
  if (primeiroPix && status === 'authorized' && !pago) status = 'pending';
  let adotar = primeiroPix && pago && status === 'authorized';
  if (!adotar && ck && ck.motivo !== 'anual' && status === 'authorized' && !ck.assinatura_id) {
    const r = await sql()`update public.checkouts set assinatura_id = ${String(sub.id)}, situacao = 'PAID', atualizado_em = now()
      where id = ${ck.id} and assinatura_id is null returning id`;
    adotar = r.length > 0;
  }
  const comeca = adotar && ck && ck.comeca ? ck.comeca : null;
  await sql()`select public.pag_assinatura(${alvo.conta}, ${String(sub.id)}, ${plano}::public.plano, ${status},
    ${comeca}::timestamptz, ${valor || PRECOS[plano].mensal}, ${null}, ${adotar})`;
  // as funções do banco gravam "cartão"; a assinatura no Pix fica marcada como Pix no histórico
  if (sub.billingType === 'PIX')
    await sql()`update public.pagamentos set metodo = 'pix' where tipo = 'assinatura' and mp_id = ${String(sub.id)} and metodo <> 'pix'`;
  if (!adotar) return;
  // a assinatura nova substitui a antiga (troca de cartão ou assinatura de novo): a antiga para de cobrar
  if (antiga && antiga !== String(sub.id)) await cancelaNoAsaas(String(antiga));
  // e uma assinatura no Pix que ainda esperava o primeiro Pix não vale mais
  await cancelaPixPendentes(alvo.conta, String(sub.id));
  // deixa a assinatura com a referência do VOX (assim dá para reconhecê-la mesmo sem a página)
  const ref = referencia(alvo.conta, plano, 'mensal');
  if (sub.externalReference !== ref) {
    try { await asaas('PUT', `/v3/subscriptions/${enc(sub.id)}`, { externalReference: ref }); }
    catch (e) { console.error('referência da assinatura', sub.id, e); }
  }
}

// Plano anual (Pix ou cartão). No cartão, a chave é a página de pagamento (vale para todas as parcelas).
async function registraAnual(conta: string, plano: Plano, p: any, pix: { copia?: string; qr?: string; expira?: string | null } = {}) {
  let status = statusDoPagamento(p);
  const parcelado = !!p.installment;
  const valor = parcelado ? PRECOS[plano].anual : centavos(p.value);
  // valor menor que o preço do plano não libera nada (fica registrado para conferência)
  if (status === 'approved' && valor < PRECOS[plano].anual) status = 'valor_divergente';
  const [r] = await sql()`select public.pag_avulso(${conta}, ${String(p.checkoutSession || p.id)}, ${plano}::public.plano,
    ${p.billingType === 'PIX' ? 'pix' : 'cartao'}, ${status}, ${valor || PRECOS[plano].anual}, ${String(p.status || '') || null},
    ${ultimos4(p.creditCard && p.creditCard.creditCardNumber)}, ${pix.copia || null}, ${pix.qr || null}, ${pix.expira || null}::timestamptz) as antiga`;
  // quem pagou o anual e tinha o mensal: cancela o mensal no Asaas (e o Pix mensal que esperava o primeiro Pix)
  if (r && r.antiga) await cancelaNoAsaas(String(r.antiga));
  if (status === 'approved') await cancelaPixPendentes(conta);
  return status;
}

// Qualquer cobrança do Asaas: descobre de quem é e grava. Devolve a situação (ou null, se não é do VOX).
async function registraPagamento(p: any, recusou = false): Promise<string | null> {
  let alvo = await donoDoPagamento(p);
  let sub: any = null;
  if (p.subscription) {
    sub = await talvez(`/v3/subscriptions/${enc(p.subscription)}`);
    if (!alvo && sub) alvo = await donoDaAssinatura(sub);
  }
  if (!alvo) return null;
  if (p.customer) await guardaCliente(alvo.conta, p.customer);
  let status = statusDoPagamento(p);
  if (recusou && status === 'pending') status = 'rejected';
  if (!p.subscription) return alvo.periodo === 'anual' ? await registraAnual(alvo.conta, alvo.plano, p) : null;

  // cobrança de um mês da assinatura
  status = statusDoMes(p);
  if (recusou && status === 'pending') status = 'rejected';
  if (sub) {
    const sid = String(sub.id);
    await registraAssinatura(alvo, sub, status === 'approved');
    // assinatura no Pix que nunca começou (espera o primeiro Pix, ou ele venceu): a conta não muda e o histórico também não;
    // o primeiro Pix vencido encerra a tentativa
    const [a] = await sql()`select situacao, metodo from public.pagamentos where tipo = 'assinatura' and mp_id = ${sid}`;
    if (a && a.metodo === 'pix' && a.situacao !== 'authorized' && status !== 'approved') {
      const [pagou] = await sql()`select 1 from public.pagamentos where tipo = 'cobranca' and assinatura_mp_id = ${sid} limit 1`;
      if (!pagou) {
        if (a.situacao === 'pending' && status === 'rejected') await cancelaNoAsaas(sid);
        return status;
      }
    }
  }
  const plano = planoDoValor(centavos(p.value)) || alvo.plano;
  if (status === 'pending' || status === 'cancelled') {
    // cobrança que ainda vai acontecer (ou que sumiu com a troca de cartão): só atualiza se já estava no histórico
    await sql()`update public.pagamentos set situacao = ${status}, atualizado_em = now() where tipo = 'cobranca' and mp_id = ${String(p.id)}`;
    return status;
  }
  await sql()`select public.pag_cobranca(${alvo.conta}, ${String(p.id)}, ${String(p.subscription)}, ${plano}::public.plano, ${status},
    ${centavos(p.value) || PRECOS[plano].mensal}, ${mesSeguinte(p.dueDate)}::timestamptz, ${String(p.status || '') || null},
    ${ultimos4(p.creditCard && p.creditCard.creditCardNumber)})`;
  if (p.billingType === 'PIX')
    await sql()`update public.pagamentos set metodo = 'pix' where tipo = 'cobranca' and mp_id = ${String(p.id)} and metodo <> 'pix'`;
  return status;
}

// Página de pagamento: lê no Asaas o que foi pago nela.
async function conferePagina(ck: any) {
  const r = await asaas('GET', `/v3/payments?checkoutSession=${enc(ck.id)}&limit=20`);
  const lista = Array.isArray(r.data) ? r.data : [];
  for (const p of lista) await registraPagamento(p);
  if (lista.length || ck.motivo === 'anual') return;
  // assinatura que ainda não gerou cobrança: procura pela referência do VOX e pelas assinaturas do cliente
  // (a página do Asaas cadastra o cliente sozinha, então a conta pode ainda não saber quem ele é)
  const alvo: Alvo = { conta: ck.conta_id, plano: ck.plano, periodo: 'mensal', checkout: ck };
  const achou = async (r: any) => {
    for (const sub of (Array.isArray(r && r.data) ? r.data : []))
      if (sub.checkoutSession === ck.id) { await registraAssinatura(alvo, sub); return true; }
    return false;
  };
  if (await achou(await asaas('GET', `/v3/subscriptions?externalReference=${enc(referencia(ck.conta_id, ck.plano, 'mensal'))}&limit=20`))) return;
  const [c] = await sql()`select gateway_cliente_id from public.contas where id = ${ck.conta_id}`;
  if (!c || !ehClienteAsaas(c.gateway_cliente_id)) return;
  await achou(await asaas('GET', `/v3/subscriptions?customer=${enc(c.gateway_cliente_id)}&limit=20`));
}
async function situacaoDaPagina(id: string) {
  const ck = await checkoutDe(id);
  if (!ck) return undefined;
  let situacao = 'pendente';
  if (ck.motivo !== 'anual') { if (ck.assinatura_id) situacao = 'aprovado'; }
  else {
    const [pg] = await sql()`select situacao from public.pagamentos where tipo = 'avulso' and mp_id = ${ck.id}`;
    if (pg) situacao = situacaoDoPagamento(pg.situacao);
  }
  const venceu = Date.now() - new Date(ck.criado_em).getTime() > (CHECKOUT_MINUTOS + 10) * 60e3;
  if (situacao === 'pendente' && (ck.situacao === 'CANCELED' || ck.situacao === 'EXPIRED' || (venceu && ck.situacao === 'ACTIVE'))) situacao = 'recusado';
  return { situacao, plano: ck.plano, periodo: ck.periodo, motivo: ck.motivo };
}

// ---------- ações do site ----------
function exigeConfig() {
  if (!CHAVE) throw new Falha('nao_configurado', 'O pagamento ainda não foi configurado.', 503);
}

// Abre uma página de pagamento do Asaas (só cartão) e guarda de quem ela é.
async function abreCheckout(req: Request, corpo: any, conta: any, email: string, plano: Plano, periodo: Periodo,
  motivo: 'assinar' | 'cartao' | 'anual', comeca = Date.now()) {
  const base = enderecoDeVolta(corpo.volta, req.headers.get('origin'), SITE);
  const mensal = periodo === 'mensal';
  // Sem customer nem customerData: a própria página do Asaas pede nome, CPF, telefone e o que mais precisar.
  // (Mandar o cliente do Pix não dá: o Asaas exige telefone no cadastro para a página do cartão.)
  const pedido: any = {
    billingTypes: ['CREDIT_CARD'],
    chargeTypes: mensal ? ['RECURRENT'] : ['DETACHED', 'INSTALLMENT'],
    minutesToExpire: CHECKOUT_MINUTOS,
    externalReference: referencia(conta.id, plano, periodo),
    callback: { successUrl: base + '?pagamento=ok', cancelUrl: base + '?pagamento=cancelado', expiredUrl: base + '?pagamento=expirado' },
    items: [{ name: `VOX ${NOMES[plano]}`, description: mensal ? 'Assinatura mensal do VOX' : 'Plano anual do VOX', quantity: 1, value: reais(PRECOS[plano][periodo]) }]
  };
  const inicio = Math.max(comeca, Date.now() + 60e3);
  if (mensal) pedido.subscription = { cycle: 'MONTHLY', nextDueDate: dataHoraBrasilia(inicio) };
  else pedido.installment = { maxInstallmentCount: PARCELAS_MAX };
  let ck: any;
  try { ck = await asaas('POST', '/v3/checkouts', pedido); }
  catch (e) {
    if (recusouPedido(e)) {
      console.error('página de pagamento recusada', (e as Error).message);
      throw comCodigo(new Falha('checkout', 'Não deu para abrir a página de pagamento. Tente de novo em instantes.', 502), e);
    }
    throw e;
  }
  if (!ck || !ck.id) throw new Falha('checkout', 'Não deu para abrir a página de pagamento. Tente de novo em instantes.', 502);
  await sql()`insert into public.checkouts (id, conta_id, plano, periodo, motivo, comeca)
    values (${String(ck.id)}, ${conta.id}, ${plano}::public.plano, ${periodo}, ${motivo}, ${mensal ? new Date(inicio).toISOString() : null}::timestamptz)
    on conflict (id) do nothing`;
  return json({ id: String(ck.id), link: linkDoCheckout(String(ck.id), API, ck.link), primeira_cobranca: mensal ? new Date(inicio).toISOString() : undefined });
}

async function assinar(req: Request, corpo: any) {
  exigeConfig();
  const { conta, email } = await quemChama(req);
  const plano = corpo.plano;
  if (!ehPlano(plano)) throw new Falha('plano', 'Escolha um plano.');
  // atrasada também: o certo é pagar o Pix do mês ou trocar o cartão, não abrir outra assinatura
  if (ehAssinaturaAsaas(conta.gateway_assinatura_id) && (conta.situacao === 'ativa' || conta.situacao === 'atrasada') && conta.periodo === 'mensal')
    throw new Falha('ja_assinado', 'Você já tem a assinatura mensal. Para mudar de plano, use "Trocar plano".', 409);
  const [{ inicio }] = await sql()`select public.mp_inicio(${conta.id}) as inicio`;
  if (corpo.metodo === 'pix') return assinarPix(conta, email, plano, corpo, new Date(inicio).getTime());
  return abreCheckout(req, corpo, conta, email, plano, 'mensal', 'assinar', new Date(inicio).getTime());
}

// Mensal no Pix: o Asaas gera um Pix por mês (uns 40 dias antes de vencer) e a pessoa paga pelo VOX.
// A assinatura só vale depois que o primeiro Pix é pago; até lá, a conta continua como estava (no teste, sem plano...).
// Não é cobrado sozinho: Pix vencido deixa a conta atrasada, como o cartão recusado.
async function assinarPix(conta: any, email: string, plano: Plano, corpo: any, inicio: number) {
  const cpf = cpfValido(corpo.cpf);
  if (corpo.cpf && !cpf) throw new Falha('cpf', 'Confira o CPF.');
  if (!cpf && !ehClienteAsaas(conta.gateway_cliente_id)) throw new Falha('cpf', 'Coloque o seu CPF.');
  // já começou a assinar no Pix e não pagou: o do mesmo plano é reaproveitado (clique duplo, voltar à tela); o de outro plano, cancelado
  for (const a of await pixPendentes(conta.id)) {
    if (a.plano === plano) {
      let pix = null;
      try { pix = await pixDoMes(String(a.mp_id)); } catch (e) { console.error('primeiro Pix pendente', a.mp_id, e); }
      if (pix) return json({ id: String(a.mp_id), pix, pendente: true, primeira_cobranca: pix.vence, conta: await contaParaOSite(conta.id) });
    }
    await cancelaNoAsaas(String(a.mp_id));
  }
  const cliente = await garanteCliente(conta, email, cpf || '');
  const comeca = Math.max(inicio || 0, Date.now());
  let sub: any;
  try {
    sub = await asaas('POST', '/v3/subscriptions', {
      customer: cliente, billingType: 'PIX', cycle: 'MONTHLY', value: reais(PRECOS[plano].mensal), nextDueDate: dataBrasilia(comeca),
      description: `VOX ${NOMES[plano]} (mensal)`, externalReference: referencia(conta.id, plano, 'mensal')
    });
  } catch (e) {
    if (recusouPedido(e)) throw comCodigo(new Falha('pix', 'Não deu para criar a assinatura no Pix agora. Tente de novo em instantes.', 502), e);
    throw e;
  }
  await registraAssinatura({ conta: conta.id, plano, periodo: 'mensal' }, sub); // fica pendente até o primeiro Pix
  let pix = null;
  try { pix = await pixDoMes(String(sub.id)); } catch (e) { console.error('primeiro Pix do mês', sub.id, e); }
  return json({ id: String(sub.id), pix, pendente: true, primeira_cobranca: new Date(comeca).toISOString(), conta: await contaParaOSite(conta.id) });
}

// O Pix do mês em aberto (o vencido primeiro), com o QR Code.
async function pixDoMes(sub: string) {
  const lista: any[] = [];
  for (const st of ['OVERDUE', 'PENDING']) {
    const r = await asaas('GET', `/v3/payments?subscription=${enc(sub)}&status=${st}&limit=20`);
    lista.push(...(Array.isArray(r.data) ? r.data : []));
  }
  const p = lista.filter(x => x && x.billingType === 'PIX' && !x.deleted).sort((a, b) => String(a.dueDate).localeCompare(String(b.dueDate)))[0];
  if (!p) return null;
  const qr = await asaas('GET', `/v3/payments/${enc(p.id)}/pixQrCode`);
  return { id: String(p.id), copia_cola: qr.payload || '', qr: qr.encodedImage || '', expira: lerData(qr.expirationDate),
    vence: lerData(p.dueDate), valor: centavos(p.value), vencido: p.status === 'OVERDUE' };
}
async function pixMensal(req: Request) {
  exigeConfig();
  const { conta } = await quemChama(req);
  const id = String(conta.gateway_assinatura_id || '');
  if (ehAssinaturaAsaas(id)) return json({ pix: await pixDoMes(id), conta: await contaParaOSite(conta.id) });
  // assinatura no Pix que ainda espera o primeiro Pix
  const [a] = await pixPendentes(conta.id);
  if (!a) throw new Falha('sem_assinatura', 'Você não tem assinatura mensal ativa.', 409);
  return json({ pix: await pixDoMes(String(a.mp_id)), pendente: { id: String(a.mp_id), plano: a.plano }, conta: await contaParaOSite(conta.id) });
}

async function trocarCartao(req: Request, corpo: any) {
  exigeConfig();
  const { conta, email } = await quemChama(req);
  if (!ehAssinaturaAsaas(conta.gateway_assinatura_id)) throw new Falha('sem_assinatura', 'Você não tem assinatura mensal ativa.', 409);
  const plano: Plano = ehPlano(conta.plano) ? conta.plano : 'pro';
  // com a cobrança em dia, o cartão novo é usado a partir da próxima; atrasada, cobra hoje
  const proxima = conta.situacao === 'atrasada' || !conta.renova_em ? 0 : new Date(conta.renova_em).getTime();
  return abreCheckout(req, corpo, conta, email, plano, 'mensal', 'cartao', Math.max(Date.now(), proxima));
}

async function pagar(req: Request, corpo: any) {
  exigeConfig();
  const { conta, email } = await quemChama(req);
  const plano = corpo.plano;
  if (!ehPlano(plano)) throw new Falha('plano', 'Escolha um plano.');
  if (corpo.metodo === 'cartao') return abreCheckout(req, corpo, conta, email, plano, 'anual', 'anual');
  if (corpo.metodo !== 'pix') throw new Falha('metodo', 'Escolha Pix ou cartão.');
  // o CPF só é obrigatório enquanto o Asaas ainda não tem esta conta como cliente
  const cpf = cpfValido(corpo.cpf);
  if (corpo.cpf && !cpf) throw new Falha('cpf', 'Confira o CPF.');
  if (!cpf && !ehClienteAsaas(conta.gateway_cliente_id)) throw new Falha('cpf', 'Coloque o seu CPF.');
  const s = sql();

  // um Pix aberto do mesmo plano é reaproveitado (clique duplo ou voltar para a tela não gera outra cobrança)
  const [aberto] = await s`select * from public.pagamentos where conta_id = ${conta.id} and tipo = 'avulso' and metodo = 'pix'
    and gateway = 'asaas' and situacao in ('pending', 'in_process') and criado_em > now() - interval '20 hours'
    order by criado_em desc limit 1`;
  if (aberto && aberto.plano === plano && aberto.pix_copia_cola && (!aberto.pix_expira || new Date(aberto.pix_expira).getTime() > Date.now() + 5 * 60e3)) {
    return json({ id: aberto.mp_id, situacao: 'pendente', pix: { copia_cola: aberto.pix_copia_cola, qr: aberto.pix_qr || '', expira: aberto.pix_expira },
      conta: await contaParaOSite(conta.id) });
  }
  if (aberto) {
    // outro plano ou Pix vencendo: apaga o antigo para não dar para pagar os dois
    try {
      await asaas('DELETE', `/v3/payments/${enc(aberto.mp_id)}`);
      await s`update public.pagamentos set situacao = 'cancelled', atualizado_em = now() where id = ${aberto.id}`;
    } catch (e) {
      if (naoAchou(e)) await s`update public.pagamentos set situacao = 'cancelled', atualizado_em = now() where id = ${aberto.id}`;
      else {
        // não deu para apagar (talvez já tenha sido pago): confere antes de gerar outro
        const p = await talvez(`/v3/payments/${enc(aberto.mp_id)}`);
        if (p && await registraPagamento(p) === 'approved') return json({ id: aberto.mp_id, situacao: 'aprovado', conta: await contaParaOSite(conta.id) });
      }
    }
  }

  const cliente = await garanteCliente(conta, email, cpf || '');
  let p: any;
  try {
    p = await asaas('POST', '/v3/payments', {
      customer: cliente, billingType: 'PIX', value: reais(PRECOS[plano].anual), dueDate: dataBrasilia(Date.now()),
      description: `VOX ${NOMES[plano]} (anual)`, externalReference: referencia(conta.id, plano, 'anual')
    });
  } catch (e) {
    if (recusouPedido(e)) throw comCodigo(new Falha('pix', 'Não deu para gerar o Pix agora. Tente de novo em instantes.', 502), e);
    throw e;
  }
  const qr = await asaas('GET', `/v3/payments/${enc(p.id)}/pixQrCode`);
  const expira = lerData(qr.expirationDate);
  const status = await registraAnual(conta.id, plano, p, { copia: qr.payload, qr: qr.encodedImage, expira });
  return json({
    id: String(p.id),
    situacao: situacaoDoPagamento(status),
    pix: { copia_cola: qr.payload || '', qr: qr.encodedImage || '', expira },
    conta: await contaParaOSite(conta.id)
  });
}

async function conferir(req: Request, corpo: any) {
  exigeConfig();
  const { conta } = await quemChama(req);
  const s = sql();
  if (corpo.id != null) {
    // um Pix do anual
    const id = String(corpo.id);
    const [pg] = await s`select * from public.pagamentos where conta_id = ${conta.id} and tipo = 'avulso' and mp_id = ${id}`;
    if (!pg) {
      // o Pix de um mês de uma assinatura desta conta (a em dia ou a que espera o primeiro Pix)
      const p = await talvez(`/v3/payments/${enc(id)}`);
      const sub = String((p && p.subscription) || '');
      const daConta = ehAssinaturaAsaas(sub) && (sub === String(conta.gateway_assinatura_id || '')
        || (await s`select 1 from public.pagamentos where conta_id = ${conta.id} and tipo = 'assinatura' and mp_id = ${sub}
          and metodo = 'pix' and situacao in ('pending', 'cancelled')`).length > 0);
      if (!p || !daConta) throw new Falha('pagamento', 'Pagamento não encontrado.', 404);
      const st = await registraPagamento(p);
      let situacao = st === 'approved' ? 'aprovado' : st === 'cancelled' || st === 'refunded' || st === 'charged_back' ? 'recusado' : 'pendente';
      // o primeiro Pix venceu sem pagar: aquela tentativa de assinatura acabou
      if (situacao === 'pendente' && sub !== String(conta.gateway_assinatura_id || '')) {
        const [a] = await s`select situacao from public.pagamentos where tipo = 'assinatura' and mp_id = ${sub}`;
        if (a && a.situacao === 'cancelled') situacao = 'recusado';
      }
      return json({ situacao, conta: await contaParaOSite(conta.id) });
    }
    const p = await talvez(`/v3/payments/${enc(id)}`);
    let status: string | null = 'cancelled';
    if (p) status = await registraPagamento(p);
    else await s`update public.pagamentos set situacao = 'cancelled', atualizado_em = now() where id = ${pg.id}`;
    return json({ situacao: situacaoDoPagamento(status), conta: await contaParaOSite(conta.id) });
  }

  // sem id: a assinatura, os Pix dos últimos dois dias e as páginas de pagamento do último dia
  // (caso um aviso do Asaas tenha se perdido, ou a pessoa tenha acabado de voltar da página do Asaas)
  const id = String(conta.gateway_assinatura_id || '');
  if (ehAssinaturaAsaas(id)) {
    const sub = await talvez(`/v3/subscriptions/${enc(id)}`);
    await registraAssinatura({ conta: conta.id, plano: ehPlano(conta.plano) ? conta.plano : 'pro', periodo: 'mensal' }, sub || { id, deleted: true });
    const venceu = conta.renova_em && new Date(conta.renova_em).getTime() < Date.now();
    if (sub && (venceu || conta.situacao === 'atrasada')) {
      const r = await asaas('GET', `/v3/payments?subscription=${enc(id)}&limit=10`);
      for (const p of (Array.isArray(r.data) ? r.data : [])) await registraPagamento(p);
    }
  }
  for (const a of await pixPendentes(conta.id)) {
    try {
      const r = await asaas('GET', `/v3/payments?subscription=${enc(a.mp_id)}&limit=10`);
      for (const p of (Array.isArray(r.data) ? r.data : [])) await registraPagamento(p);
    } catch (e) { console.error('conferir primeiro Pix', a.mp_id, e); }
  }
  const pend = await s`select mp_id from public.pagamentos where conta_id = ${conta.id} and tipo = 'avulso' and metodo = 'pix'
    and gateway = 'asaas' and situacao in ('pending', 'in_process') and criado_em > now() - interval '2 days' order by criado_em desc limit 3`;
  for (const pg of pend) {
    try { const p = await talvez(`/v3/payments/${enc(pg.mp_id)}`); if (p) await registraPagamento(p); }
    catch (e) { console.error('conferir pix', pg.mp_id, e); }
  }
  const cks = await s`select * from public.checkouts where conta_id = ${conta.id} and criado_em > now() - interval '1 day'
    and situacao not in ('CANCELED', 'EXPIRED') and assinatura_id is null order by criado_em desc limit 3`;
  for (const ck of cks) {
    try { await conferePagina(ck); } catch (e) { console.error('conferir página', ck.id, e); }
  }
  const [ultima] = await s`select id from public.checkouts where conta_id = ${conta.id} and criado_em > now() - interval '1 day'
    order by criado_em desc limit 1`;
  return json({ pagina: ultima ? await situacaoDaPagina(ultima.id) : undefined, conta: await contaParaOSite(conta.id) });
}

async function trocar(req: Request, corpo: any) {
  exigeConfig();
  const { conta } = await quemChama(req);
  const plano = corpo.plano;
  if (!ehPlano(plano)) throw new Falha('plano', 'Escolha um plano.');
  const id = String(conta.gateway_assinatura_id || '');
  if (!ehAssinaturaAsaas(id)) throw new Falha('sem_assinatura', 'Você não tem assinatura mensal ativa.', 409);
  const sub = await asaas('PUT', `/v3/subscriptions/${enc(id)}`, {
    value: reais(PRECOS[plano].mensal), description: `VOX ${NOMES[plano]} (mensal)`,
    externalReference: referencia(conta.id, plano, 'mensal'), updatePendingPayments: true
  });
  await registraAssinatura({ conta: conta.id, plano, periodo: 'mensal' }, { status: 'ACTIVE', ...sub, id, value: reais(PRECOS[plano].mensal) });
  return json({ conta: await contaParaOSite(conta.id) });
}

async function cancelar(req: Request) {
  exigeConfig();
  const { conta } = await quemChama(req);
  if (!conta.gateway_assinatura_id) throw new Falha('sem_assinatura', 'Você não tem assinatura mensal ativa.', 409);
  const id = String(conta.gateway_assinatura_id);
  if (ehAssinaturaAsaas(id)) {
    try { await asaas('DELETE', `/v3/subscriptions/${enc(id)}`); } catch (e) { if (!naoAchou(e)) throw e; }
  }
  const plano: Plano = ehPlano(conta.plano) ? conta.plano : 'pro';
  await sql()`select public.pag_assinatura(${conta.id}, ${id}, ${plano}::public.plano, 'cancelled', null, ${PRECOS[plano].mensal}, null, false)`;
  return json({ conta: await contaParaOSite(conta.id) });
}

// ---------- avisos do Asaas ----------
async function aviso(req: Request) {
  if (!TOKEN_AVISO || !tokenConfere(req.headers.get('asaas-access-token'), TOKEN_AVISO)) return json({ erro: 'token' }, 401);
  const corpo = await req.json().catch(() => ({}));
  const id = String(corpo.id || '').slice(0, 200), evento = String(corpo.event || '');
  const s = sql();
  // o mesmo aviso pode chegar mais de uma vez: o que já foi tratado não é tratado de novo
  if (id && (await s`select 1 from public.avisos where id = ${id}`).length) return json({ ok: true, repetido: true });
  if (!CHAVE) return json({ erro: 'nao_configurado' }, 503);

  if (/^PAYMENT_/.test(evento) && corpo.payment && corpo.payment.id) {
    // sempre lê a cobrança de novo no Asaas, nunca confia só no aviso
    let p = await talvez(`/v3/payments/${enc(corpo.payment.id)}`);
    if (!p && evento === 'PAYMENT_DELETED') p = { ...corpo.payment, deleted: true };
    if (p) await registraPagamento(p, evento === 'PAYMENT_CREDIT_CARD_CAPTURE_REFUSED' || evento === 'PAYMENT_REPROVED_BY_RISK_ANALYSIS');
  } else if (/^SUBSCRIPTION_/.test(evento) && corpo.subscription && corpo.subscription.id) {
    let sub = await talvez(`/v3/subscriptions/${enc(corpo.subscription.id)}`);
    if (!sub && evento === 'SUBSCRIPTION_DELETED') sub = { ...corpo.subscription, deleted: true };
    const alvo = sub && await donoDaAssinatura(sub);
    if (alvo) await registraAssinatura(alvo, sub);
  } else if (/^CHECKOUT_/.test(evento) && corpo.checkout && corpo.checkout.id) {
    const ck = await checkoutDe(corpo.checkout.id);
    const nova = ({ CHECKOUT_PAID: 'PAID', CHECKOUT_CANCELED: 'CANCELED', CHECKOUT_EXPIRED: 'EXPIRED' } as Record<string, string>)[evento];
    if (ck && nova) {
      await s`update public.checkouts set situacao = ${nova}, atualizado_em = now() where id = ${ck.id} and (situacao = 'ACTIVE' or ${nova} = 'PAID')`;
      if (corpo.checkout.customer) await guardaCliente(ck.conta_id, corpo.checkout.customer);
      if (evento === 'CHECKOUT_PAID') await conferePagina(ck);
    }
  }
  if (id) {
    await s`insert into public.avisos (id, evento) values (${id}, ${evento.slice(0, 60)}) on conflict (id) do nothing`;
    if (Math.random() < 0.02) await s`delete from public.avisos where recebido_em < now() - interval '30 days'`;
  }
  return json({ ok: true });
}

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
  const url = new URL(req.url);
  try {
    if (req.method !== 'POST') return json({ erro: 'metodo' }, 405);
    const quem = url.searchParams.get('aviso');
    if (quem === 'asaas') return await aviso(req);
    // avisos antigos do Mercado Pago (se ainda estiverem ligados lá): responde ok para eles pararem de repetir
    if (quem === 'mp') return json({ ok: true, ignorado: true });
    const corpo = await req.json().catch(() => ({}));
    if (corpo.acao === 'assinar') return await assinar(req, corpo);
    if (corpo.acao === 'pagar') return await pagar(req, corpo);
    if (corpo.acao === 'conferir') return await conferir(req, corpo);
    if (corpo.acao === 'trocar') return await trocar(req, corpo);
    if (corpo.acao === 'cartao') return await trocarCartao(req, corpo);
    if (corpo.acao === 'cancelar') return await cancelar(req);
    if (corpo.acao === 'pix_mes') return await pixMensal(req);
    return json({ erro: 'acao', mensagem: 'Ação desconhecida.' }, 400);
  } catch (err) {
    if (err instanceof Falha && err.codigo !== 'asaas') return json({ erro: err.codigo, mensagem: err.message, ...((err as any).asaas ? { asaas: (err as any).asaas } : {}) }, err.status);
    console.error(err);
    const doAsaas = err instanceof Falha && err.codigo === 'asaas';
    const mensagem = doAsaas && (err as any).http === 401 ? 'O pagamento está com a chave do Asaas errada. Tente de novo mais tarde.'
      : doAsaas ? 'O Asaas não respondeu direito. Tente de novo em instantes.' : 'Algo deu errado. Tente de novo em instantes.';
    // só o código do erro do Asaas (nunca o corpo inteiro), para dar para saber o motivo sem abrir os registros
    return json({ erro: 'interno', mensagem, ...(doAsaas ? { asaas: codigoDoAsaas(err) } : {}) }, 500);
  }
});
