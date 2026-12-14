// VOX — pagamento pelo Mercado Pago (Supabase Edge Function "pagamento").
//
// O site chama (com a pessoa logada, só quem criou a conta):
//   POST {acao: 'assinar', plano, token, cartao_final}            → assinatura mensal no cartão
//   POST {acao: 'pagar', plano, metodo: 'pix', cpf, chave}        → plano anual no Pix (devolve o QR Code)
//   POST {acao: 'pagar', plano, metodo: 'cartao', token, parcelas, bandeira, emissor, cpf, chave}
//   POST {acao: 'conferir', id?}                                   → confere um Pix ou a assinatura
//   POST {acao: 'trocar', plano}                                   → muda o plano da assinatura mensal
//   POST {acao: 'cartao', token, cartao_final}                     → troca o cartão da assinatura mensal
//   POST {acao: 'cancelar'}                                        → cancela a assinatura mensal
// O Mercado Pago avisa em  POST ?aviso=mp  (com a assinatura x-signature conferida).
//
// Os dados do cartão nunca passam por aqui: o site manda só o "token" que o Mercado Pago gera.
// Segredos (Edge Functions > Secrets no Supabase): MP_ACCESS_TOKEN, MP_WEBHOOK_SECRET e SITE_URL.
// O Supabase já fornece SUPABASE_URL e SUPABASE_DB_URL.

// deno-lint-ignore-file no-explicit-any
import postgres from 'npm:postgres@3.4.5';
import {
  PRECOS, NOMES, PARCELAS_MAX, ehPlano, reais, centavos, referencia, lerReferencia, ehUuid, cpfValido,
  expiraEm, avisoAutentico, motivoRecusa, situacaoDoPagamento, statusDaCobranca, separaNome, type Plano
} from './regras.ts';

const env = (k: string) => (Deno.env.get(k) || '').trim();
const MP = (env('MP_API_URL') || 'https://api.mercadopago.com').replace(/\/+$/, '');
const TOKEN = env('MP_ACCESS_TOKEN');
const SEGREDO = env('MP_WEBHOOK_SECRET');
const SUPA = env('SUPABASE_URL').replace(/\/+$/, '');
const SITE = (env('SITE_URL') || SUPA).replace(/\/+$/, '');

let db: any = null;
const sql = () => db || (db = postgres(env('SUPABASE_DB_URL'), { prepare: false, max: 2, idle_timeout: 20 }));

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
  'Access-Control-Allow-Methods': 'POST, OPTIONS'
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

class Falha extends Error { constructor(public codigo: string, msg?: string, public status = 400) { super(msg || codigo); } }

// ---------- Mercado Pago ----------
async function mp(metodo: string, caminho: string, corpo?: unknown, extra: Record<string, string> = {}) {
  const r = await fetch(MP + caminho, {
    method: metodo,
    headers: { Authorization: 'Bearer ' + TOKEN, 'Content-Type': 'application/json', ...extra },
    body: corpo === undefined ? undefined : JSON.stringify(corpo)
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) {
    const causa = Array.isArray(d.cause) && d.cause[0] ? `${d.cause[0].code}: ${d.cause[0].description}` : '';
    const e = new Falha('mercadopago', `${r.status} ${d.message || d.error || ''} ${causa}`.trim(), 502);
    (e as any).http = r.status;
    throw e;
  }
  return d;
}
const ultimos4 = (s: unknown) => { const d = String(s || '').replace(/\D/g, ''); return d.length >= 4 ? d.slice(-4) : null; };
const dispositivo = (s: unknown): Record<string, string> =>
  typeof s === 'string' && /^[\w:.-]{1,120}$/.test(s) ? { 'X-meli-session-id': s } : {};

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

const contaParaOSite = async (id: string) => {
  const [c] = await sql()`select * from public.minha_conta where id = ${id}`;
  return c || null;
};

// ---------- gravar o que o Mercado Pago disse ----------
async function gravaAssinatura(conta: string, pre: any, adotar: boolean, cartao: string | null = null, padrao: Plano = 'pro') {
  const ref = lerReferencia(pre.external_reference);
  const plano: Plano = ref ? ref.plano : padrao;
  const valor = centavos(pre.auto_recurring && pre.auto_recurring.transaction_amount) || PRECOS[plano].mensal;
  await sql()`select public.mp_assinatura(${conta}, ${String(pre.id)}, ${plano}::public.plano, ${String(pre.status || 'pending')},
    ${pre.next_payment_date || null}::timestamptz, ${valor}, ${cartao}, ${adotar})`;
}

async function gravaPagamentoAnual(conta: string, plano: Plano, p: any) {
  const valor = centavos(p.transaction_amount);
  // valor diferente do preço do plano não libera nada (fica registrado para conferência)
  const status = p.status === 'approved' && valor < PRECOS[plano].anual ? 'valor_divergente' : String(p.status || 'pending');
  const td = (p.point_of_interaction && p.point_of_interaction.transaction_data) || {};
  const [r] = await sql()`select public.mp_avulso(${conta}, ${String(p.id)}, ${plano}::public.plano,
    ${p.payment_method_id === 'pix' ? 'pix' : 'cartao'}, ${status}, ${valor || PRECOS[plano].anual}, ${p.status_detail || null},
    ${(p.card && p.card.last_four_digits) || null}, ${td.qr_code || null}, ${td.qr_code_base64 || null},
    ${p.date_of_expiration || null}::timestamptz) as antiga`;
  // quem pagou o anual e tinha o mensal: cancela o mensal no Mercado Pago
  if (r && r.antiga) await cancelaNoMp(r.antiga);
}

async function cancelaNoMp(id: string) {
  try {
    await mp('PUT', `/preapproval/${encodeURIComponent(id)}`, { status: 'cancelled' });
    await sql()`update public.pagamentos set situacao = 'cancelled', atualizado_em = now() where tipo = 'assinatura' and mp_id = ${id}`;
  } catch (e) { console.error('cancelar assinatura antiga', id, e); }
}

// ---------- ações do site ----------
function exigeConfig() {
  if (!TOKEN) throw new Falha('nao_configurado', 'O pagamento ainda não foi configurado.', 503);
}

async function assinar(req: Request, corpo: any) {
  exigeConfig();
  const { conta, email } = await quemChama(req);
  const plano = corpo.plano;
  if (!ehPlano(plano)) throw new Falha('plano', 'Escolha um plano.');
  if (typeof corpo.token !== 'string' || !/^[\w-]{8,200}$/.test(corpo.token)) throw new Falha('cartao', 'Confira os dados do cartão.');
  if (conta.gateway_assinatura_id && conta.situacao === 'ativa' && conta.periodo === 'mensal')
    throw new Falha('ja_assinado', 'Você já tem a assinatura mensal. Para mudar de plano, use "Trocar plano".', 409);
  if (!email) throw new Falha('email', 'Sua conta está sem e-mail.');
  const [{ inicio }] = await sql()`select public.mp_inicio(${conta.id}) as inicio`;
  const comeca = new Date(inicio).getTime();
  const auto: any = { frequency: 1, frequency_type: 'months', transaction_amount: reais(PRECOS[plano].mensal), currency_id: 'BRL' };
  if (comeca > Date.now() + 5 * 60e3) auto.start_date = new Date(comeca).toISOString();
  let pre: any;
  try {
    pre = await mp('POST', '/preapproval', {
      reason: `VOX ${NOMES[plano]} (mensal)`,
      external_reference: referencia(conta.id, plano, 'mensal'),
      payer_email: email,
      card_token_id: corpo.token,
      auto_recurring: auto,
      back_url: SITE,
      status: 'authorized'
    }, dispositivo(corpo.dispositivo));
  } catch (e) {
    if (e instanceof Falha && (e as any).http && (e as any).http < 500) {
      console.error('assinatura recusada', e.message);
      throw new Falha('cartao', 'O cartão não foi aceito. Confira os dados ou use outro cartão.', 402);
    }
    throw e;
  }
  const antiga = conta.gateway_assinatura_id;
  if (!pre.next_payment_date) pre.next_payment_date = new Date(comeca).toISOString();
  await gravaAssinatura(conta.id, pre, pre.status === 'authorized', ultimos4(corpo.cartao_final));
  if (pre.status === 'authorized' && antiga && antiga !== String(pre.id)) await cancelaNoMp(antiga);
  return json({
    situacao: pre.status === 'authorized' ? 'aprovado' : 'em_analise',
    primeira_cobranca: pre.next_payment_date,
    conta: await contaParaOSite(conta.id)
  });
}

async function pagar(req: Request, corpo: any) {
  exigeConfig();
  const { conta, email } = await quemChama(req);
  const plano = corpo.plano;
  if (!ehPlano(plano)) throw new Falha('plano', 'Escolha um plano.');
  const cpf = cpfValido(corpo.cpf);
  if (!cpf) throw new Falha('cpf', 'Confira o CPF.');
  if (!ehUuid(corpo.chave)) throw new Falha('chave', 'Abra a tela de pagamento de novo.');
  if (!email) throw new Falha('email', 'Sua conta está sem e-mail.');
  const base: any = {
    transaction_amount: reais(PRECOS[plano].anual),
    description: `VOX ${NOMES[plano]} (anual)`,
    external_reference: referencia(conta.id, plano, 'anual'),
    statement_descriptor: 'VOX',
    payer: { email, identification: { type: 'CPF', number: cpf } }
  };
  // mesma chave = mesmo pagamento (clique duplo não cobra duas vezes); outro plano ou forma é outro pagamento
  const extra = { 'X-Idempotency-Key': `vox-${conta.id}-${plano}-${corpo.metodo}-${corpo.chave}`, ...dispositivo(corpo.dispositivo) };
  let p: any;
  if (corpo.metodo === 'pix') {
    Object.assign(base.payer, separaNome(conta.criador_nome || conta.nome));
    p = await mp('POST', '/v1/payments', { ...base, payment_method_id: 'pix', date_of_expiration: expiraEm(Date.now(), 30) }, extra);
  } else if (corpo.metodo === 'cartao') {
    if (typeof corpo.token !== 'string' || !/^[\w-]{8,200}$/.test(corpo.token)) throw new Falha('cartao', 'Confira os dados do cartão.');
    if (typeof corpo.bandeira !== 'string' || !/^[a-z_]{2,30}$/.test(corpo.bandeira)) throw new Falha('cartao', 'Confira o número do cartão.');
    const parcelas = Math.trunc(Number(corpo.parcelas) || 1);
    if (parcelas < 1 || parcelas > PARCELAS_MAX) throw new Falha('parcelas', 'Escolha em quantas vezes.');
    const pedido: any = { ...base, token: corpo.token, installments: parcelas, payment_method_id: corpo.bandeira };
    if (corpo.emissor != null && /^\d{1,12}$/.test(String(corpo.emissor))) pedido.issuer_id = Number(corpo.emissor);
    Object.assign(pedido.payer, separaNome(corpo.titular));
    try { p = await mp('POST', '/v1/payments', pedido, extra); }
    catch (e) {
      if (e instanceof Falha && (e as any).http && (e as any).http < 500) {
        console.error('pagamento recusado', e.message);
        throw new Falha('cartao', 'O cartão não foi aceito. Confira os dados ou use outro cartão.', 402);
      }
      throw e;
    }
  } else throw new Falha('metodo', 'Escolha Pix ou cartão.');

  await gravaPagamentoAnual(conta.id, plano, p);
  const situacao = situacaoDoPagamento(p.status);
  const td = (p.point_of_interaction && p.point_of_interaction.transaction_data) || {};
  return json({
    id: String(p.id),
    situacao,
    mensagem: situacao === 'recusado' ? motivoRecusa(p.status_detail) : undefined,
    pix: corpo.metodo === 'pix' ? { copia_cola: td.qr_code || '', qr: td.qr_code_base64 || '', expira: p.date_of_expiration || null, link: td.ticket_url || null } : undefined,
    conta: await contaParaOSite(conta.id)
  });
}

async function conferir(req: Request, corpo: any) {
  exigeConfig();
  const { conta } = await quemChama(req);
  const s = sql();
  let situacao: string | undefined;
  if (corpo.id != null) {
    const id = String(corpo.id);
    const [pg] = await s`select * from public.pagamentos where conta_id = ${conta.id} and tipo = 'avulso' and mp_id = ${id}`;
    if (!pg) throw new Falha('pagamento', 'Pagamento não encontrado.', 404);
    const p = await mp('GET', `/v1/payments/${encodeURIComponent(id)}`);
    await gravaPagamentoAnual(conta.id, pg.plano, p);
    situacao = situacaoDoPagamento(p.status);
  } else {
    // sem id: confere a assinatura mensal e os Pix dos últimos dois dias (caso um aviso tenha se perdido)
    if (conta.gateway_assinatura_id) {
      const pre = await mp('GET', `/preapproval/${encodeURIComponent(conta.gateway_assinatura_id)}`);
      await gravaAssinatura(conta.id, pre, false);
    }
    const pend = await s`select mp_id, plano from public.pagamentos where conta_id = ${conta.id} and tipo = 'avulso'
      and situacao in ('pending', 'in_process') and criado_em > now() - interval '2 days' order by criado_em desc limit 3`;
    for (const pg of pend) {
      try { await gravaPagamentoAnual(conta.id, pg.plano, await mp('GET', `/v1/payments/${encodeURIComponent(pg.mp_id)}`)); }
      catch (e) { console.error('conferir pix', pg.mp_id, e); }
    }
  }
  return json({ situacao, conta: await contaParaOSite(conta.id) });
}

async function trocar(req: Request, corpo: any) {
  exigeConfig();
  const { conta } = await quemChama(req);
  const plano = corpo.plano;
  if (!ehPlano(plano)) throw new Falha('plano', 'Escolha um plano.');
  if (!conta.gateway_assinatura_id) throw new Falha('sem_assinatura', 'Você não tem assinatura mensal ativa.', 409);
  const id = String(conta.gateway_assinatura_id);
  const pre = await mp('PUT', `/preapproval/${encodeURIComponent(id)}`, {
    reason: `VOX ${NOMES[plano]} (mensal)`,
    external_reference: referencia(conta.id, plano, 'mensal'),
    auto_recurring: { transaction_amount: reais(PRECOS[plano].mensal), currency_id: 'BRL' }
  });
  await gravaAssinatura(conta.id, { ...pre, id, external_reference: referencia(conta.id, plano, 'mensal'),
    auto_recurring: { ...(pre.auto_recurring || {}), transaction_amount: reais(PRECOS[plano].mensal) } }, false);
  return json({ conta: await contaParaOSite(conta.id) });
}

async function trocarCartao(req: Request, corpo: any) {
  exigeConfig();
  const { conta } = await quemChama(req);
  if (typeof corpo.token !== 'string' || !/^[\w-]{8,200}$/.test(corpo.token)) throw new Falha('cartao', 'Confira os dados do cartão.');
  if (!conta.gateway_assinatura_id) throw new Falha('sem_assinatura', 'Você não tem assinatura mensal ativa.', 409);
  const id = String(conta.gateway_assinatura_id);
  try { await mp('PUT', `/preapproval/${encodeURIComponent(id)}`, { card_token_id: corpo.token }); }
  catch (e) {
    if (e instanceof Falha && (e as any).http && (e as any).http < 500) {
      console.error('cartão recusado na troca', e.message);
      throw new Falha('cartao', 'O cartão não foi aceito. Confira os dados ou use outro cartão.', 402);
    }
    throw e;
  }
  const final = ultimos4(corpo.cartao_final);
  if (final) await sql()`update public.pagamentos set cartao_final = ${final}, atualizado_em = now() where tipo = 'assinatura' and mp_id = ${id}`;
  return json({ conta: await contaParaOSite(conta.id) });
}

async function cancelar(req: Request) {
  exigeConfig();
  const { conta } = await quemChama(req);
  if (!conta.gateway_assinatura_id) throw new Falha('sem_assinatura', 'Você não tem assinatura mensal ativa.', 409);
  const id = String(conta.gateway_assinatura_id);
  const pre = await mp('PUT', `/preapproval/${encodeURIComponent(id)}`, { status: 'cancelled' });
  await gravaAssinatura(conta.id, { ...pre, id, status: pre.status || 'cancelled' }, false, null, ehPlano(conta.plano) ? conta.plano : 'pro');
  return json({ conta: await contaParaOSite(conta.id) });
}

// ---------- avisos do Mercado Pago ----------
async function aviso(req: Request, url: URL) {
  const corpo = await req.json().catch(() => ({}));
  const dataId = url.searchParams.get('data.id') || (corpo.data && corpo.data.id != null ? String(corpo.data.id) : null);
  const ok = await avisoAutentico(req.headers.get('x-signature'), req.headers.get('x-request-id'), url.searchParams.get('data.id'), SEGREDO);
  if (!ok) return json({ erro: 'assinatura' }, 401);
  if (!TOKEN || !dataId) return json({ ok: true });
  const tipo = String(url.searchParams.get('type') || corpo.type || corpo.topic || '');
  const s = sql();
  const existe = async (conta: string) => (await s`select 1 from public.contas where id = ${conta}`).length > 0;

  if (tipo === 'payment') {
    const p = await mp('GET', `/v1/payments/${encodeURIComponent(dataId)}`);
    const ref = lerReferencia(p.external_reference);
    if (ref && ref.periodo === 'anual' && await existe(ref.conta)) await gravaPagamentoAnual(ref.conta, ref.plano, p);
  } else if (tipo === 'subscription_preapproval') {
    const pre = await mp('GET', `/preapproval/${encodeURIComponent(dataId)}`);
    const ref = lerReferencia(pre.external_reference);
    if (ref && await existe(ref.conta)) await gravaAssinatura(ref.conta, pre, false);
    else if (ref && pre.status === 'authorized') await cancelaNoMp(String(pre.id)); // conta apagada: para de cobrar
  } else if (tipo === 'subscription_authorized_payment') {
    const ap = await mp('GET', `/authorized_payments/${encodeURIComponent(dataId)}`);
    const status = statusDaCobranca(ap);
    if (status && ap.preapproval_id) {
      const pre = await mp('GET', `/preapproval/${encodeURIComponent(ap.preapproval_id)}`);
      const ref = lerReferencia(pre.external_reference);
      if (ref && await existe(ref.conta)) {
        await s`select public.mp_cobranca(${ref.conta}, ${String(ap.id)}, ${String(ap.preapproval_id)}, ${ref.plano}::public.plano,
          ${status}, ${centavos(ap.transaction_amount) || PRECOS[ref.plano].mensal}, ${pre.next_payment_date || null}::timestamptz,
          ${(ap.payment && ap.payment.status_detail) || null})`;
      } else if (ref && pre.status === 'authorized') await cancelaNoMp(String(pre.id));
    }
  }
  return json({ ok: true });
}

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
  const url = new URL(req.url);
  try {
    if (req.method !== 'POST') return json({ erro: 'metodo' }, 405);
    if (url.searchParams.get('aviso') === 'mp') {
      try { return await aviso(req, url); }
      catch (e) {
        // aviso de teste do painel (id que não existe): responde ok para o Mercado Pago não repetir
        if (e instanceof Falha && (e as any).http === 404) return json({ ok: true, ignorado: true });
        throw e;
      }
    }
    const corpo = await req.json().catch(() => ({}));
    if (corpo.acao === 'assinar') return await assinar(req, corpo);
    if (corpo.acao === 'pagar') return await pagar(req, corpo);
    if (corpo.acao === 'conferir') return await conferir(req, corpo);
    if (corpo.acao === 'trocar') return await trocar(req, corpo);
    if (corpo.acao === 'cartao') return await trocarCartao(req, corpo);
    if (corpo.acao === 'cancelar') return await cancelar(req);
    return json({ erro: 'acao', mensagem: 'Ação desconhecida.' }, 400);
  } catch (err) {
    if (err instanceof Falha && err.codigo !== 'mercadopago') return json({ erro: err.codigo, mensagem: err.message }, err.status);
    console.error(err);
    const mensagem = err instanceof Falha ? 'O Mercado Pago não respondeu direito. Tente de novo em instantes.' : 'Algo deu errado. Tente de novo em instantes.';
    return json({ erro: 'interno', mensagem }, 500);
  }
});
