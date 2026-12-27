import assert from "node:assert/strict";
import { test } from "node:test";
import { diaLocal, diaValido, inicioDaSemana, saudacao, somar } from "../src/lib/datas.ts";
import { contarRespostas, porSemana, semanas, sequencia } from "../src/lib/indicadores.ts";
import type { Checkin } from "../src/lib/tipos.ts";

const c = (data: string, feito = true) =>
  ({ data, concluido_em: feito ? "x" : null, pensei_antes: "sim", atencao: "nao" }) as Checkin;

test("o dia é o de São Paulo, não o de Londres", () => {
  assert.equal(diaLocal("America/Sao_Paulo", new Date("2026-12-28T01:30:00Z")), "2026-12-27");
  assert.equal(diaLocal("America/Sao_Paulo", new Date("2026-12-28T03:00:00Z")), "2026-12-28");
});
test("datas", () => {
  assert.equal(somar("2026-12-31", 1), "2027-01-01");
  assert.equal(inicioDaSemana("2026-12-30"), "2026-12-27");
  assert.ok(!diaValido("2026-02-30"));
  assert.deepEqual([4, 5, 12, 18].map(saudacao), ["Boa noite", "Bom dia", "Boa tarde", "Boa noite"]);
});
test("sequência: hoje em aberto não quebra, ontem vazio quebra, rascunho não conta", () => {
  assert.equal(sequencia([c("2026-12-25"), c("2026-12-26")], "2026-12-27"), 2);
  assert.equal(sequencia([c("2026-12-25"), c("2026-12-26"), c("2026-12-27")], "2026-12-27"), 3);
  assert.equal(sequencia([c("2026-12-25")], "2026-12-27"), 0);
  assert.equal(sequencia([c("2026-12-25"), c("2026-12-26", false)], "2026-12-27"), 0);
});
test("semanas e respostas contam só o que foi concluído", () => {
  const s = semanas("2026-12-30", 2);
  assert.deepEqual(s, ["2026-12-20", "2026-12-27"]);
  assert.deepEqual(porSemana([c("2026-12-26"), c("2026-12-27")], s).map((x) => x.length), [1, 1]);
  assert.deepEqual(contarRespostas([c("2026-12-26"), c("2026-12-27", false)], ["pensei_antes", "atencao"]), { sim: 1, parcial: 0, nao: 1 });
});
