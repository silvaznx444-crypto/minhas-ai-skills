import assert from "node:assert/strict";
import { test } from "node:test";
import { type Dependencias, enviarLembretes, type Reserva } from "../supabase/functions/lembretes/envio.ts";

function montar(resposta: (endpoint: string) => number) {
  const log = { corpos: [] as string[], removidas: [] as string[], marcas: [] as string[] };
  const reserva: Reserva = { usuario_id: "u", tipo: "noite", data: "2026-12-27" };
  const d: Dependencias = {
    reservar: async () => [reserva],
    inscricoes: async () => ["a", "b"].map((id) => ({ id, endpoint: id, p256dh: "", auth: "" })),
    removerInscricao: async (id) => void log.removidas.push(id),
    marcar: async (_r, s) => void log.marcas.push(s),
    push: async (i, corpo) => {
      const s = resposta(i.endpoint);
      if (s >= 400) throw Object.assign(new Error("x"), { statusCode: s });
      log.corpos.push(corpo);
    },
  };
  return { d, log };
}

test("aparelho que sumiu é removido e o outro recebe", async () => {
  const { d, log } = montar((e) => (e === "a" ? 410 : 201));
  assert.deepEqual(await enviarLembretes(d), { enviados: 1, falhas: 0 });
  assert.deepEqual(log.removidas, ["a"]);
  assert.deepEqual(log.marcas, ["enviada"]);
  assert.equal(JSON.parse(log.corpos[0]).corpo, "Você já registrou como foi seu dia no PROGRESSO?");
});

test("erro passageiro não remove o aparelho e fica marcado para nova tentativa", async () => {
  const { d, log } = montar(() => 500);
  assert.deepEqual(await enviarLembretes(d), { enviados: 0, falhas: 1 });
  assert.deepEqual(log.removidas, []);
  assert.deepEqual(log.marcas, ["falhou"]);
});
