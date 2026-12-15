// Testes das regras do pagamento.  Rodar:  deno test supabase/functions/pagamento/
import {
  PRECOS, referencia, REF_VALIDA, lerReferencia, cpfValido, PIX_VALIDADE, statusDaOrdem, pagamentoDaOrdem, detalheDaRecusa,
  avisoAutentico, motivoRecusa, situacaoDoPagamento, statusDaCobranca, separaNome, centavos, reais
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

Deno.test('ordem do anual (API de Orders): situação, pagamento e motivo da recusa', () => {
  ok(PIX_VALIDADE === 'PT30M', 'Pix vale 30 minutos');
  ok(statusDaOrdem({ status: 'processed', status_detail: 'accredited' }) === 'approved', 'aprovada');
  ok(statusDaOrdem({ status: 'processed', status_detail: 'partially_refunded' }) === 'approved', 'devolução parcial continua valendo');
  ok(statusDaOrdem({ status: 'action_required', status_detail: 'waiting_payment' }) === 'pending', 'Pix esperando');
  ok(statusDaOrdem({ status: 'failed', status_detail: 'failed' }) === 'rejected', 'recusada');
  ok(statusDaOrdem({ status: 'failed', status_detail: 'expired' }) === 'cancelled' && statusDaOrdem({ status: 'expired' }) === 'cancelled', 'Pix vencido');
  ok(statusDaOrdem({ status: 'canceled' }) === 'cancelled' && statusDaOrdem({ status: 'cancelled' }) === 'cancelled', 'cancelada');
  ok(statusDaOrdem({ status: 'refunded' }) === 'refunded' && statusDaOrdem({ status: 'charged_back' }) === 'charged_back', 'devolvida e contestada');
  ok(statusDaOrdem({ status: 'created' }) === 'in_process' && statusDaOrdem({ status: 'processing' }) === 'in_process' && statusDaOrdem(null) === 'in_process', 'em andamento');
  const o = { status: 'failed', status_detail: 'failed', transactions: { payments: [{ id: 'PAY1', status: 'failed', status_detail: 'insufficient_amount' }] } };
  ok(pagamentoDaOrdem(o).id === 'PAY1' && pagamentoDaOrdem({}).id === undefined && pagamentoDaOrdem(null).id === undefined, 'primeiro pagamento');
  ok(detalheDaRecusa(o) === 'insufficient_amount', 'detalhe do pagamento');
  ok(detalheDaRecusa(null, { errors: [{ code: 'failed', details: ['PAY01ABC: rejected_by_issuer'] }] }) === 'rejected_by_issuer', 'detalhe na lista de erros');
  ok(detalheDaRecusa(null, { errors: [{ code: 'invalid_token' }] }) === 'invalid_token' && detalheDaRecusa(null) === null, 'código do erro ou nada');
  ok(motivoRecusa('insufficient_amount').includes('limite') && motivoRecusa('bad_filled_card_data').includes('Confira'), 'mensagens dos nomes novos');
});

Deno.test('assinatura dos avisos do Mercado Pago', async () => {
  const s = 'segredo-teste';
  const v1 = 'b929b54eae1ecf3706b9a6125a7dd57a487da721db504950ec3ece9d05d62a75';
  ok(await avisoAutentico(`ts=1742505638683,v1=${v1}`, 'bb56a2f1-6aae-46ac-982e-9dcd3581d08e', '123456', s), 'válida');
  ok(await avisoAutentico(` ts=1742505638683 , v1=${v1.toUpperCase()}`, 'bb56a2f1-6aae-46ac-982e-9dcd3581d08e', '123456', s), 'espaços e maiúsculas');
  ok(!await avisoAutentico(`ts=1742505638684,v1=${v1}`, 'bb56a2f1-6aae-46ac-982e-9dcd3581d08e', '123456', s), 'ts trocado');
  ok(!await avisoAutentico(`ts=1742505638683,v1=${v1}`, 'bb56a2f1-6aae-46ac-982e-9dcd3581d08e', '123457', s), 'id trocado');
  ok(!await avisoAutentico(`ts=1742505638683,v1=${v1}`, 'bb56a2f1-6aae-46ac-982e-9dcd3581d08e', '123456', 'outro'), 'segredo errado');
  ok(!await avisoAutentico(`ts=1742505638683,v1=${v1}`, 'bb56a2f1-6aae-46ac-982e-9dcd3581d08e', '123456', ''), 'sem segredo');
  ok(!await avisoAutentico(null, 'x', '1', s) && !await avisoAutentico('v1=abc', 'x', '1', s), 'sem cabeçalho');
  // id com letras vai em minúsculas; parte sem valor sai do molde
  ok(await avisoAutentico('ts=99,v1=5ed619ed21764b61d6ac51af48d72f948de0b566ce444e575c4bd4d01ede76b2', null, 'ABC123', s), 'molde sem request-id');
});

Deno.test('mensagens e situações', () => {
  ok(motivoRecusa('cc_rejected_insufficient_amount').includes('limite'), 'limite');
  ok(motivoRecusa('qualquer') === motivoRecusa(undefined), 'padrão');
  ok(situacaoDoPagamento('approved') === 'aprovado' && situacaoDoPagamento('pending') === 'pendente', 'aprovado e pendente');
  ok(situacaoDoPagamento('in_process') === 'em_analise' && situacaoDoPagamento('rejected') === 'recusado', 'análise e recusa');
  ok(statusDaCobranca({ status: 'processed', payment: { status: 'approved' } }) === 'approved', 'pagamento manda');
  ok(statusDaCobranca({ status: 'recycling', payment: null }) === 'rejected', 'tentando de novo');
  ok(statusDaCobranca({ status: 'scheduled' }) === null, 'agendada não conta');
  const n = separaNome('  Ana   Paula Lima ');
  ok(n.first_name === 'Ana' && n.last_name === 'Paula Lima', 'nome');
  const um = separaNome('APRO');
  ok(um.first_name === 'APRO' && !('last_name' in um), 'uma palavra: sem sobrenome vazio');
  ok(Object.keys(separaNome('   ')).length === 0, 'vazio: nada');
});
