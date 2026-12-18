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
// Quanto tempo a página de pagamento do Asaas fica aberta (o Asaas aceita de 10 a 1440 minutos).
export const CHECKOUT_MINUTOS = 60;

export const ehPlano = (p: unknown): p is Plano => p === 'essencial' || p === 'pro';
export const reais = (centavos: number) => Math.round(centavos) / 100;
export const centavos = (valor: unknown) => Math.round(Number(valor || 0) * 100);

// Plano de uma assinatura mensal pelo valor dela (o valor é o servidor que decide).
export function planoDoValor(cents: number, periodo: Periodo = 'mensal'): Plano | null {
  return (Object.keys(PRECOS) as Plano[]).find(p => PRECOS[p][periodo] === cents) || null;
}

// Referência externa de cada cobrança: "vox" + conta (sem hífens) + plano + período, ex.: vox3f2a…9c1dproanual.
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

export const ultimos4 = (s: unknown) => { const d = String(s || '').replace(/\D/g, ''); return d.length >= 4 ? d.slice(-4) : null; };

// ---------- endereço da API ----------
// Chave de teste (Sandbox) tem "_hmlg_"; a de produção, "_prod_". ASAAS_API_URL, se existir, manda.
export function urlDaApi(chave: string, forcada = '') {
  if (forcada) return forcada.replace(/\/+$/, '');
  return /_hmlg_/.test(chave) ? 'https://api-sandbox.asaas.com' : 'https://api.asaas.com';
}
// Página do Checkout. O Asaas costuma devolver o link pronto; se não vier, monta pelo ambiente.
export function linkDoCheckout(id: string, api: string, link?: unknown) {
  if (typeof link === 'string' && /^https:\/\/([a-z0-9-]+\.)*asaas\.com\//i.test(link)) return link;
  const site = /sandbox/.test(api) ? 'https://sandbox.asaas.com' : 'https://asaas.com';
  return `${site}/checkoutSession/show?id=${encodeURIComponent(id)}`;
}

// ---------- datas (o Asaas trabalha no horário de Brasília) ----------
const BRT = -3 * 3600e3;
const pad = (n: number) => String(n).padStart(2, '0');
const partes = (t: number) => { const d = new Date(t + BRT); return [d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate(), d.getUTCHours(), d.getUTCMinutes(), d.getUTCSeconds()]; };
export const dataBrasilia = (t: number) => { const [a, m, d] = partes(t); return `${a}-${pad(m)}-${pad(d)}`; };
export const dataHoraBrasilia = (t: number) => { const [a, m, d, h, mi, s] = partes(t); return `${a}-${pad(m)}-${pad(d)} ${pad(h)}:${pad(mi)}:${pad(s)}`; };
// "2026-12-17", "2026-12-17 23:59:59" ou "2026-12-17T03:00:00+0000" → ISO
export function lerData(s: unknown): string | null {
  const t = String(s || '').trim();
  let m = /^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2})(?::(\d{2}))?)?$/.exec(t);
  if (m) {
    const ms = Date.UTC(+m[1], +m[2] - 1, +m[3], m[4] ? +m[4] : 12, m[5] ? +m[5] : 0, m[6] ? +m[6] : 0) - BRT;
    return new Date(ms).toISOString();
  }
  m = /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?)([+-]\d{2}):?(\d{2})$/.exec(t);
  if (m) { const d = new Date(`${m[1]}${m[2]}:${m[3]}`); return isNaN(+d) ? null : d.toISOString(); }
  const d = new Date(t);
  return t && !isNaN(+d) ? d.toISOString() : null;
}
// Mesmo dia do mês seguinte (31/01 → 28/02), meio-dia de Brasília.
export function mesSeguinte(dia: unknown): string | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(dia || ''));
  if (!m) return null;
  const a = +m[1], mes = +m[2], d = +m[3];
  const ultimo = new Date(Date.UTC(a, mes + 1, 0)).getUTCDate();
  return new Date(Date.UTC(a, mes, Math.min(d, ultimo), 12) - BRT).toISOString();
}

// ---------- situação das coisas no Asaas, no vocabulário que o banco já usa ----------
// (approved, pending, in_process, rejected, cancelled, refunded, charged_back)
export function statusDoPagamento(p: { status?: unknown; deleted?: unknown; billingType?: unknown } | null | undefined): string {
  if (!p) return 'in_process';
  if (p.deleted) return 'cancelled';
  switch (String(p.status || '')) {
    case 'CONFIRMED': case 'RECEIVED': case 'RECEIVED_IN_CASH': case 'DUNNING_RECEIVED': return 'approved';
    case 'PENDING': return 'pending';
    case 'AWAITING_RISK_ANALYSIS': return 'in_process';
    case 'OVERDUE': return p.billingType === 'PIX' ? 'cancelled' : 'rejected'; // Pix vencido / cartão não cobrado
    case 'DUNNING_REQUESTED': return 'rejected';
    case 'REFUNDED': case 'REFUND_REQUESTED': case 'REFUND_IN_PROGRESS': return 'refunded';
    case 'CHARGEBACK_REQUESTED': case 'CHARGEBACK_DISPUTE': case 'AWAITING_CHARGEBACK_REVERSAL': return 'charged_back';
    default: return 'in_process';
  }
}
// Cobrança de um mês da assinatura: o Pix vencido não some como o do anual, ele deixa a conta atrasada
// (e ainda dá para pagar), igual ao cartão não cobrado.
export function statusDoMes(p: { status?: unknown; deleted?: unknown; billingType?: unknown } | null | undefined): string {
  if (p && !p.deleted && p.billingType === 'PIX' && p.status === 'OVERDUE') return 'rejected';
  return statusDoPagamento(p);
}
export function statusDaAssinatura(s: { status?: unknown; deleted?: unknown } | null | undefined): 'authorized' | 'cancelled' {
  return s && !s.deleted && s.status === 'ACTIVE' ? 'authorized' : 'cancelled';
}

// Situação de um pagamento, para o site.
export function situacaoDoPagamento(status: unknown): 'aprovado' | 'pendente' | 'em_analise' | 'recusado' {
  if (status === 'approved') return 'aprovado';
  if (status === 'pending') return 'pendente';
  if (status === 'in_process' || status === 'authorized' || status === 'valor_divergente') return 'em_analise';
  return 'recusado';
}

// ---------- avisos do Asaas ----------
// O Asaas manda o token cadastrado no aviso no cabeçalho asaas-access-token. Compara sem vazar tempo.
export function tokenConfere(recebido: string | null, esperado: string) {
  if (!recebido || !esperado) return false;
  const a = new TextEncoder().encode(recebido), b = new TextEncoder().encode(esperado);
  let dif = a.length ^ b.length;
  for (let i = 0; i < b.length; i++) dif |= (a[i] ?? 0) ^ b[i];
  return dif === 0;
}

// Para onde o Asaas manda a pessoa de volta: o endereço do próprio site (https, ou localhost nos testes).
export function enderecoDeVolta(volta: unknown, origem: string | null, padrao: string): string {
  const ok = (u: URL) => u.protocol === 'https:' || (u.protocol === 'http:' && /^(localhost|127\.0\.0\.1)$/.test(u.hostname));
  try {
    const u = new URL(String(volta || ''));
    if (ok(u) && !u.username && !u.password && (!origem || u.origin === origem)) return u.origin + u.pathname;
  } catch { /* volta inválida: usa a origem */ }
  try { const o = new URL(String(origem || '')); if (ok(o)) return o.origin + '/'; } catch { /* sem origem */ }
  return padrao.replace(/\/*$/, '/');
}
