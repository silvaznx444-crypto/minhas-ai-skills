// Testes das regras do pagamento.  Rodar:  deno test supabase/functions/pagamento/
import {
  PRECOS, referencia, REF_VALIDA, lerReferencia, cpfValido, centavos, reais, planoDoValor, ultimos4, urlDaApi, linkDoCheckout,
  dataBrasilia, dataHoraBrasilia, lerData, mesSeguinte, statusDoPagamento, statusDoMes, statusDaAssinatura, situacaoDoPagamento,
  tokenConfere, enderecoDeVolta
} from './regras.ts';

const ok = (cond: unknown, msg: string) => { if (!cond) throw new Error(msg); };
const CONTA = '6f1c2b8e-0d4a-4c1e-9a55-2b7f1e3d9c10';

Deno.test('preços: anual = 10 meses do mensal e Pro R$ 30 acima', () => {
  ok(PRECOS.essencial.mensal === 8990 && PRECOS.pro.mensal === 11990, 'mensal');
  ok(PRECOS.essencial.anual === 89880 && PRECOS.pro.anual === 119880, 'anual');
  ok(PRECOS.pro.mensal - PRECOS.essencial.mensal === 3000, 'diferença');
  ok(reais(8990) === 89.9 && centavos(1198.8) === 119880 && centavos('89.90') === 8990, 'conversão');
});

Deno.test('referência: ida e volta, e recusa o que não é nosso', () => {
  const r = lerReferencia(referencia(CONTA, 'pro', 'anual'));
  ok(r && r.conta === CONTA && r.plano === 'pro' && r.periodo === 'anual', 'ida e volta');
  for (const pl of ['essencial', 'pro'] as const) for (const pe of ['mensal', 'anual'] as const) {
    const ref = referencia(CONTA.toUpperCase(), pl, pe);
    ok(REF_VALIDA.test(ref), 'só letras e números, até 64: ' + ref);
    const v = lerReferencia(ref);
    ok(v && v.conta === CONTA && v.plano === pl && v.periodo === pe, 'ida e volta ' + ref);
  }
  ok(lerReferencia(CONTA + '|pro|anual')?.plano === 'pro', 'formato antigo ainda é lido');
  ok(lerReferencia('vox' + 'a'.repeat(31) + 'proanual') === null, 'conta curta');
  ok(lerReferencia(CONTA.toUpperCase() + '|essencial|mensal')?.conta === CONTA, 'minúsculas');
  ok(lerReferencia('x|pro|anual') === null, 'conta inválida');
  ok(lerReferencia(CONTA + '|agencia|anual') === null, 'plano inválido');
  ok(lerReferencia(CONTA + '|pro|semanal') === null, 'período inválido');
  ok(lerReferencia(null) === null && lerReferencia('') === null, 'vazio');
});

Deno.test('CPF', () => {
  ok(cpfValido('529.982.247-25') === '52998224725', 'válido com pontos');
  ok(cpfValido('12345678909') === '12345678909', 'válido');
  ok(cpfValido('52998224724') === null, 'dígito errado');
  ok(cpfValido('111.111.111-11') === null, 'repetido');
  ok(cpfValido('123') === null && cpfValido(undefined) === null, 'curto');
});

Deno.test('plano pelo valor e final do cartão', () => {
  ok(planoDoValor(11990) === 'pro' && planoDoValor(8990) === 'essencial', 'mensal');
  ok(planoDoValor(119880, 'anual') === 'pro' && planoDoValor(1234) === null && planoDoValor(0) === null, 'anual e desconhecido');
  ok(ultimos4('8829') === '8829' && ultimos4('**** 4242') === '4242' && ultimos4('12') === null && ultimos4(undefined) === null, 'final');
});

Deno.test('endereço do Asaas: teste ou produção', () => {
  ok(urlDaApi('$aact_hmlg_000abc') === 'https://api-sandbox.asaas.com', 'chave de teste');
  ok(urlDaApi('$aact_prod_000abc') === 'https://api.asaas.com', 'chave de produção');
  ok(urlDaApi('$aact_prod_x', 'https://outro.exemplo/') === 'https://outro.exemplo', 'endereço forçado');
  ok(linkDoCheckout('abc-1', 'https://api-sandbox.asaas.com') === 'https://sandbox.asaas.com/checkoutSession/show?id=abc-1', 'link do teste');
  ok(linkDoCheckout('abc-1', 'https://api.asaas.com') === 'https://asaas.com/checkoutSession/show?id=abc-1', 'link de produção');
  ok(linkDoCheckout('x', 'https://api.asaas.com', 'https://asaas.com/checkoutSession/show/x') === 'https://asaas.com/checkoutSession/show/x', 'link pronto do Asaas');
  ok(linkDoCheckout('x', 'https://api.asaas.com', 'https://golpe.com/asaas.com/') === 'https://asaas.com/checkoutSession/show?id=x', 'link estranho é ignorado');
});

Deno.test('datas no horário de Brasília', () => {
  const t = Date.UTC(2026, 11, 18, 2, 30, 5); // 17/12 23:30:05 em Brasília
  ok(dataBrasilia(t) === '2026-12-17', 'data ' + dataBrasilia(t));
  ok(dataHoraBrasilia(t) === '2026-12-17 23:30:05', 'data e hora ' + dataHoraBrasilia(t));
  ok(lerData('2026-12-17 23:59:59') === '2026-12-18T02:59:59.000Z', 'data e hora do Asaas');
  ok(lerData('2026-12-17') === '2026-12-17T15:00:00.000Z', 'só data: meio-dia');
  ok(lerData('2024-10-31T03:00:00+0000') === '2024-10-31T03:00:00.000Z', 'com fuso');
  ok(lerData('') === null && lerData(null) === null && lerData('amanhã') === null, 'vazia');
  ok(mesSeguinte('2026-12-17') === '2027-01-17T15:00:00.000Z', 'mês seguinte');
  ok(mesSeguinte('2027-01-31') === '2027-02-28T15:00:00.000Z', '31 de janeiro');
  ok(mesSeguinte('2028-01-31')!.startsWith('2028-02-29'), 'ano bissexto');
  ok(mesSeguinte(undefined) === null, 'sem data');
});

Deno.test('situação das cobranças e assinaturas do Asaas', () => {
  const st = (status: string, billingType = 'CREDIT_CARD', deleted = false) => statusDoPagamento({ status, billingType, deleted });
  ok(st('CONFIRMED') === 'approved' && st('RECEIVED', 'PIX') === 'approved' && st('RECEIVED_IN_CASH') === 'approved', 'pago');
  ok(st('PENDING', 'PIX') === 'pending' && st('AWAITING_RISK_ANALYSIS') === 'in_process', 'esperando');
  ok(st('OVERDUE', 'PIX') === 'cancelled' && st('OVERDUE') === 'rejected', 'vencido');
  ok(st('REFUNDED') === 'refunded' && st('REFUND_IN_PROGRESS') === 'refunded', 'devolvido');
  ok(st('CHARGEBACK_REQUESTED') === 'charged_back' && st('AWAITING_CHARGEBACK_REVERSAL') === 'charged_back', 'contestado');
  ok(st('RECEIVED', 'PIX', true) === 'cancelled', 'apagado');
  // Pix de um mês da assinatura: vencido deixa a conta atrasada (no anual, o Pix vencido só some)
  const mes = (status: string, billingType = 'PIX', deleted = false) => statusDoMes({ status, billingType, deleted });
  ok(mes('OVERDUE') === 'rejected' && mes('OVERDUE', 'CREDIT_CARD') === 'rejected' && mes('PENDING') === 'pending'
    && mes('RECEIVED') === 'approved' && mes('OVERDUE', 'PIX', true) === 'cancelled' && statusDoMes(null) === 'in_process', 'Pix do mês');
  ok(st('ALGO_NOVO') === 'in_process' && statusDoPagamento(null) === 'in_process', 'desconhecido');
  ok(statusDaAssinatura({ status: 'ACTIVE' }) === 'authorized', 'ativa');
  ok(statusDaAssinatura({ status: 'ACTIVE', deleted: true }) === 'cancelled' && statusDaAssinatura({ status: 'INACTIVE' }) === 'cancelled'
    && statusDaAssinatura({ status: 'EXPIRED' }) === 'cancelled' && statusDaAssinatura(null) === 'cancelled', 'parada');
  ok(situacaoDoPagamento('approved') === 'aprovado' && situacaoDoPagamento('pending') === 'pendente', 'aprovado e pendente');
  ok(situacaoDoPagamento('in_process') === 'em_analise' && situacaoDoPagamento('valor_divergente') === 'em_analise', 'análise');
  ok(situacaoDoPagamento('rejected') === 'recusado' && situacaoDoPagamento('cancelled') === 'recusado' && situacaoDoPagamento(null) === 'recusado', 'recusado');
});

Deno.test('token dos avisos do Asaas', () => {
  const t = 'k'.repeat(40);
  ok(tokenConfere(t, t), 'igual');
  ok(!tokenConfere(t + 'x', t) && !tokenConfere(t.slice(1), t) && !tokenConfere('', t) && !tokenConfere(null, t), 'diferente');
  ok(!tokenConfere(t, ''), 'sem token configurado nunca confere');
});

Deno.test('endereço de volta da página do Asaas', () => {
  const o = 'https://vox.exemplo.com';
  ok(enderecoDeVolta(o + '/painel/?x=1#a', o, 'https://padrao.exemplo') === o + '/painel/', 'caminho do site, sem busca');
  ok(enderecoDeVolta('https://outro.exemplo/', o, 'https://padrao.exemplo') === o + '/', 'outro site: usa a origem');
  ok(enderecoDeVolta('javascript:alert(1)', o, 'https://padrao.exemplo') === o + '/', 'esquema estranho');
  ok(enderecoDeVolta('http://localhost:8765/', 'http://localhost:8765', 'https://p.exemplo') === 'http://localhost:8765/', 'localhost nos testes');
  ok(enderecoDeVolta('http://vox.exemplo.com/', null, 'https://padrao.exemplo') === 'https://padrao.exemplo/', 'http de verdade não');
  ok(enderecoDeVolta(undefined, null, 'https://padrao.exemplo/') === 'https://padrao.exemplo/', 'sem nada: padrão');
  ok(enderecoDeVolta('https://u:s@vox.exemplo.com/', null, 'https://p.exemplo') === 'https://p.exemplo/', 'com senha no endereço');
});
