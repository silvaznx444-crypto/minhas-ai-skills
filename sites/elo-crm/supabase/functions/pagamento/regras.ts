// Regras do pagamento que não dependem de rede nem de banco (testadas em regras.test.ts).

export type Plano = 'essencial' | 'pro';
export type Periodo = 'mensal' | 'anual';

// Preços em centavos. O site só mostra; quem decide o valor cobrado é o servidor.
export const PRECOS: Record<Plano, Record<Periodo, number>> = {
  essencial: { mensal: 8990, anual: 89880 },
  pro: { mensal: 11990, anual: 119880 }
};
export const NOMES: Record<Plano, string> = { essencial: 'Essencial', pro: 'Pro' };
export const PARCELAS_MAX = 12;

export const ehPlano = (p: unknown): p is Plano => p === 'essencial' || p === 'pro';
export const reais = (centavos: number) => Math.round(centavos) / 100;
export const centavos = (valor: unknown) => Math.round(Number(valor || 0) * 100);

// external_reference de cada cobrança: "vox" + conta (sem hífens) + plano + período, ex.: vox3f2a…9c1dproanual.
// A API de Orders só aceita letras e números (até 64): nada de "|" nem "-".
export const referencia = (conta: string, plano: Plano, periodo: Periodo) => `vox${conta.replace(/-/g, '').toLowerCase()}${plano}${periodo}`;
export const REF_VALIDA = /^[A-Za-z0-9]{1,64}$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const NOVA = /^vox([0-9a-f]{32})(essencial|pro)(mensal|anual)$/i;
export function lerReferencia(ref: unknown): { conta: string; plano: Plano; periodo: Periodo } | null {
  const txt = String(ref || '');
  const m = NOVA.exec(txt);
  if (m) {
    const h = m[1].toLowerCase();
    return { conta: `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`, plano: m[2].toLowerCase() as Plano, periodo: m[3].toLowerCase() as Periodo };
  }
  // formato antigo (conta|plano|período), aceito só na leitura
  const [conta, plano, periodo] = txt.split('|');
  if (!UUID.test(conta || '') || !ehPlano(plano) || (periodo !== 'mensal' && periodo !== 'anual')) return null;
  return { conta: conta.toLowerCase(), plano, periodo };
}
export const ehUuid = (s: unknown) => typeof s === 'string' && UUID.test(s);

// CPF com dígitos verificadores certos (só números na saída).
export function cpfValido(cpf: unknown): string | null {
  const d = String(cpf || '').replace(/\D/g, '');
  if (d.length !== 11 || /^(\d)\1{10}$/.test(d)) return null;
  const dv = (n: number) => {
    let s = 0;
    for (let i = 0; i < n; i++) s += Number(d[i]) * (n + 1 - i);
    const r = (s * 10) % 11;
    return r === 10 ? 0 : r;
  };
  return dv(9) === Number(d[9]) && dv(10) === Number(d[10]) ? d : null;
}

// Quanto tempo o Pix do anual vale (duração no formato ISO 8601 que a API de Orders pede).
export const PIX_MINUTOS = 30;
export const PIX_VALIDADE = `PT${PIX_MINUTOS}M`;

// Pagamento anual pela API de Orders: a situação da ordem, no vocabulário que o banco já usa
// (approved, pending, in_process, rejected, cancelled, refunded, charged_back).
export function statusDaOrdem(o: { status?: unknown; status_detail?: unknown } | null | undefined): string {
  const s = String((o && o.status) || ''), d = String((o && o.status_detail) || '');
  if (s === 'processed') return 'approved';                    // accredited (ou devolução parcial: continua valendo)
  if (s === 'action_required') return 'pending';               // Pix esperando o pagamento
  if (s === 'failed') return d === 'expired' ? 'cancelled' : 'rejected';
  if (s === 'expired' || s === 'canceled' || s === 'cancelled') return 'cancelled';
  if (s === 'refunded') return 'refunded';
  if (s === 'charged_back') return 'charged_back';
  return 'in_process';                                         // created, processing e o que vier de novo
}

// O primeiro pagamento de uma ordem (o VOX sempre cria a ordem com um só).
export const pagamentoDaOrdem = (o: any) => (o && o.transactions && Array.isArray(o.transactions.payments) && o.transactions.payments[0]) || {};

// Motivo da recusa: o detalhe do pagamento, o da ordem, ou o que vier na lista de erros ("PAY01…: rejected_by_issuer").
export function detalheDaRecusa(o: any, erro?: any): string | null {
  const p = pagamentoDaOrdem(o);
  if (p.status_detail && p.status_detail !== 'failed') return String(p.status_detail);
  const e = erro && Array.isArray(erro.errors) && erro.errors[0];
  const det = e && Array.isArray(e.details) && e.details[0];
  if (typeof det === 'string' && /:\s*\w+/.test(det)) return det.split(':').pop()!.trim();
  if (o && o.status_detail && o.status_detail !== 'failed') return String(o.status_detail);
  return e && e.code ? String(e.code) : null;
}

// Aviso do Mercado Pago: confere a assinatura do cabeçalho x-signature ("ts=…,v1=…").
// Molde: id:[data.id];request-id:[x-request-id];ts:[ts];  (parte sem valor sai do molde)
export async function avisoAutentico(assinatura: string | null, requestId: string | null, dataId: string | null, segredo: string) {
  if (!assinatura || !segredo) return false;
  const partes: Record<string, string> = {};
  for (const p of assinatura.split(',')) {
    const i = p.indexOf('=');
    if (i > 0) partes[p.slice(0, i).trim()] = p.slice(i + 1).trim();
  }
  if (!partes.ts || !partes.v1) return false;
  const id = dataId && /^[a-z0-9]+$/i.test(dataId) ? dataId.toLowerCase() : dataId;
  let molde = '';
  if (id) molde += `id:${id};`;
  if (requestId) molde += `request-id:${requestId};`;
  molde += `ts:${partes.ts};`;
  const chave = await crypto.subtle.importKey('raw', new TextEncoder().encode(segredo), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', chave, new TextEncoder().encode(molde)));
  const hex = Array.from(sig, b => b.toString(16).padStart(2, '0')).join('');
  const v1 = partes.v1.toLowerCase();
  if (hex.length !== v1.length) return false;
  let dif = 0;
  for (let i = 0; i < hex.length; i++) dif |= hex.charCodeAt(i) ^ v1.charCodeAt(i);
  return dif === 0;
}

// Por que o cartão foi recusado, em palavras simples.
const RECUSAS: Record<string, string> = {
  cc_rejected_bad_filled_card_number: 'Confira o número do cartão.',
  cc_rejected_bad_filled_date: 'Confira a validade do cartão.',
  cc_rejected_bad_filled_security_code: 'Confira o código de segurança do cartão.',
  cc_rejected_bad_filled_other: 'Confira os dados do cartão.',
  cc_rejected_insufficient_amount: 'O cartão não tem limite suficiente. Tente outro cartão ou o Pix.',
  cc_rejected_call_for_authorize: 'O banco pediu para você autorizar este pagamento. Fale com ele e tente de novo.',
  cc_rejected_card_disabled: 'Este cartão está bloqueado. Fale com o banco ou use outro.',
  cc_rejected_duplicated_payment: 'Você acabou de fazer um pagamento igual. Confira antes de tentar de novo.',
  cc_rejected_max_attempts: 'Muitas tentativas com este cartão. Use outro cartão ou o Pix.',
  cc_rejected_high_risk: 'O pagamento foi recusado por segurança. Tente outro cartão ou o Pix.',
  cc_rejected_blacklist: 'O pagamento foi recusado por segurança. Tente outro cartão ou o Pix.',
  cc_rejected_invalid_installments: 'Este cartão não aceita esse número de parcelas.',
  cc_amount_rate_limit_exceeded: 'O cartão passou do limite. Tente outro cartão ou o Pix.',
  // os mesmos motivos, com os nomes da API de Orders
  bad_filled_card_data: 'Confira os dados do cartão.',
  insufficient_amount: 'O cartão não tem limite suficiente. Tente outro cartão ou o Pix.',
  required_call_for_authorize: 'O banco pediu para você autorizar este pagamento. Fale com ele e tente de novo.',
  card_disabled: 'Este cartão está bloqueado. Fale com o banco ou use outro.',
  max_attempts_exceeded: 'Muitas tentativas com este cartão. Use outro cartão ou o Pix.',
  high_risk: 'O pagamento foi recusado por segurança. Tente outro cartão ou o Pix.',
  rejected_high_risk: 'O pagamento foi recusado por segurança. Tente outro cartão ou o Pix.',
  invalid_installments: 'Este cartão não aceita esse número de parcelas.',
  amount_limit_exceeded: 'O cartão passou do limite. Tente outro cartão ou o Pix.',
  rejected_by_issuer: 'O banco do cartão recusou o pagamento. Fale com ele ou use outro cartão.'
};
export const motivoRecusa = (detalhe: unknown) =>
  RECUSAS[String(detalhe || '')] || 'O pagamento foi recusado. Confira os dados ou use outro cartão.';

// Situação de um pagamento do Mercado Pago, para o site.
export function situacaoDoPagamento(status: unknown): 'aprovado' | 'pendente' | 'em_analise' | 'recusado' {
  if (status === 'approved') return 'aprovado';
  if (status === 'pending') return 'pendente';
  if (status === 'in_process' || status === 'authorized') return 'em_analise';
  return 'recusado';
}

// Cobrança mensal: o status do pagamento, ou o da cobrança quando o pagamento ainda não veio.
export function statusDaCobranca(ap: { status?: string; payment?: { status?: string } | null }): string | null {
  if (ap.payment && ap.payment.status) return ap.payment.status;
  if (ap.status === 'processed') return 'approved';
  if (ap.status === 'recycling') return 'rejected';
  if (ap.status === 'cancelled') return 'cancelled';
  return null;
}

// Nome e sobrenome para o cadastro do pagador.
export function separaNome(nome: unknown) {
  // o Mercado Pago recusa nome ou sobrenome vazio: com uma palavra só (ex.: "APRO" dos cartões de teste), vai só o nome
  const p = String(nome || '').trim().replace(/\s+/g, ' ').split(' ').filter(Boolean);
  const o: { first_name?: string; last_name?: string } = {};
  if (p[0]) o.first_name = p[0].slice(0, 60);
  if (p.length > 1) o.last_name = p.slice(1).join(' ').slice(0, 60);
  return o;
}
