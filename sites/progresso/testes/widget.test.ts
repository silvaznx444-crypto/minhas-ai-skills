// Banco do widget e o próprio script, rodando com uma imitação do Scriptable ligada ao banco de teste.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { before, test } from "node:test";
import type { PGlite } from "@electric-sql/pglite";
import { abrirBanco, comoUsuario } from "../local/banco.ts";

let db: PGlite;
let ana: string;
let bia: string;
let chave: string;
type Resumo = { hoje: string; checkin: boolean; sequencia: number; semana: boolean[]; desafio: number | null; habitos: { id: string; titulo: string; feito: boolean }[] };
const anon = async (f: string, p: unknown[]) =>
  (await comoUsuario<{ r: Resumo }>(db, null, `select ${f}(${p.map((_, i) => `$${i + 1}`)}) r`, p))[0].r;
const novaChave = async (u: string) => (await comoUsuario<{ c: string }>(db, u, "select criar_chave_widget() c"))[0].c;

before(async () => {
  db = await abrirBanco();
  const criar = async (e: string) => (await db.query<{ id: string }>("insert into auth.users (email) values ($1) returning id", [e])).rows[0].id;
  ana = await criar("ana@x.com");
  bia = await criar("bia@x.com");
  chave = await novaChave(ana);
});

const TODAS = { pensei_antes: "sim", brincadeiras: "nao", obrigacoes: "sim", carinho: "parcial", atencao: "sim", promessas: "sim", espiritual: "sim" };

test("chave errada, vazia ou trocada não abre nada", async () => {
  for (const c of ["x", "", null]) await assert.rejects(anon("widget_resumo", [c]), /chave inválida/);
  const velha = await novaChave(bia);
  await novaChave(bia);
  await assert.rejects(anon("widget_resumo", [velha]), /chave inválida/);
});

test("sem login não cria chave, não descobre o dono e ninguém lê o hash", async () => {
  await assert.rejects(comoUsuario(db, null, "select criar_chave_widget()"), /permission denied/);
  await assert.rejects(comoUsuario(db, null, "select widget_dono($1)", [chave]), /permission denied/);
  await assert.rejects(comoUsuario(db, ana, "select hash from widget_chaves"), /permission denied/);
  assert.equal((await comoUsuario(db, ana, "select usuario_id from widget_chaves")).length, 1);
});

test("resumo traz métricas e nunca textos pessoais", async () => {
  await comoUsuario(db, ana, "insert into checkins (data, percebi) values ((now() at time zone 'America/Sao_Paulo')::date, 'SEGREDO')");
  await comoUsuario(db, ana, "insert into diario (data, erros) values ('2026-12-01', 'SEGREDO')");
  const r = await anon("widget_resumo", [chave]);
  assert.ok(!JSON.stringify(r).includes("SEGREDO"));
  assert.deepEqual([r.checkin, r.sequencia, r.semana.length, r.habitos.length], [false, 0, 7, 29]);
});

test("marcar hábito é repetível, desfaz, e não alcança hábito de outra pessoa", async () => {
  const id = (await anon("widget_resumo", [chave])).habitos[0].id;
  for (const feito of [true, true, false]) {
    const r = await anon("widget_habito", [chave, id, feito]);
    assert.equal(r.habitos.find((h) => h.id === id)!.feito, feito);
  }
  const [alheio] = await comoUsuario<{ id: string }>(db, bia, "select id from habitos limit 1");
  await assert.rejects(anon("widget_habito", [chave, alheio.id, true]), /não encontrado/);
});

test("check-in pelo widget conta na sequência, preserva a reflexão e exige as sete respostas", async () => {
  const { hoje } = await anon("widget_resumo", [chave]);
  await assert.rejects(anon("widget_checkin", [chave, hoje, { ...TODAS, atencao: undefined }]), /concluido_tem_respostas/);
  await assert.rejects(anon("widget_checkin", [chave, "2026-01-01", TODAS]), /data inválida/);
  await db.query(`insert into checkins (usuario_id, data, pensei_antes, brincadeiras, obrigacoes, carinho, atencao, promessas, espiritual, concluido_em)
    select $1, $2::date - i, 'sim','sim','sim','sim','sim','sim','sim', now() from unnest(array[1, 2, 4]) i`, [ana, hoje]);
  assert.equal((await anon("widget_resumo", [chave])).sequencia, 2);
  const r = await anon("widget_checkin", [chave, hoje, TODAS]);
  assert.deepEqual([r.checkin, r.sequencia], [true, 3]);
  const [c] = await comoUsuario(db, ana, "select percebi, carinho from checkins where data = $1", [hoje]);
  assert.deepEqual([c.percebi, c.carinho], ["SEGREDO", "parcial"]);
});

// ---------- o script ----------
type Mundo = { familia?: string; query?: Record<string, string>; respostas?: number[]; rede?: boolean; chave?: string; disco?: Map<string, string> };
async function rodar(m: Mundo) {
  const saida = { textos: [] as string[], links: [] as string[], alertas: [] as string[], pronto: false };
  const fila = [...(m.respostas ?? [])];
  const pilha = (): object => new Proxy({} as Record<string, unknown>, {
    get: (_t, k) => k === "addText" ? (t: string) => (saida.textos.push(t), pilha()) : k === "addStack" || k === "addImage" ? pilha : () => undefined,
    set: (_t, k, v) => (k === "url" && saida.links.push(v as string), true),
  });
  const disco = m.disco ?? new Map<string, string>();
  const globais = {
    Color: Object.assign(class {}, { white: () => ({}) }), Font: new Proxy({}, { get: () => () => ({}) }), Size: class {},
    SFSymbol: { named: () => ({ image: {} }) },
    ListWidget: function () { return pilha(); },
    FileManager: { local: () => ({ cacheDirectory: () => "/c", joinPath: (a: string, b: string) => `${a}/${b}`, writeString: (p: string, s: string) => disco.set(p, s), readString: (p: string) => disco.get(p), fileExists: (p: string) => disco.has(p) }) },
    Request: class {
      url: string; body = "";
      constructor(u: string) { this.url = u; }
      async loadJSON() {
        if (m.rede === false) throw new Error("offline");
        const c = JSON.parse(this.body);
        try {
          return await anon(this.url.split("/").pop()!, Object.values(c));
        } catch (e) {
          return { code: (e as { code: string }).code, message: (e as Error).message };
        }
      }
    },
    Alert: class {
      title = ""; addAction() {} addCancelAction() {}
      async presentAlert() { saida.alertas.push(this.title); return fila.shift() ?? -1; }
    },
    Script: { name: () => "PROGRESSO", setWidget: () => {}, complete: () => { saida.pronto = true; } },
    Safari: { open: (u: string) => saida.links.push(u) },
    config: { runsInWidget: !!m.familia, runsInAccessoryWidget: false, widgetFamily: m.familia },
    args: { queryParameters: m.query ?? {} },
  };
  const js = readFileSync(new URL("../src/widget/progresso.scriptable.js", import.meta.url), "utf8")
    .replace("__CHAVE_WIDGET__", m.chave ?? chave).replace("__SITE__", "https://site").replace("__URL__", "https://api");
  const Assincrona = (async () => {}).constructor as new (...a: string[]) => (...a: unknown[]) => Promise<void>;
  await new Assincrona(...Object.keys(globais), js)(...Object.values(globais));
  assert.ok(saida.pronto);
  return saida;
}

test("desenha em todos os tamanhos; os três primeiros hábitos têm toque no médio", async () => {
  for (const f of ["small", "medium", "large", "extraLarge", "accessoryCircular", "accessoryRectangular", "accessoryInline"]) {
    const s = await rodar({ familia: f });
    assert.ok(s.textos.length > 0 && !s.textos.some((t) => /undefined|null|NaN/.test(t)), f);
  }
  const m = await rodar({ familia: "medium" });
  assert.equal(m.links.filter((l) => l.startsWith("scriptable:///run/PROGRESSO?acao=habito&id=")).length, 3);
});

test("tocar num hábito marca; desfazer desmarca", async () => {
  const h = (await anon("widget_resumo", [chave])).habitos[3];
  const feito = async () => (await anon("widget_resumo", [chave])).habitos.find((x) => x.id === h.id)!.feito;
  await rodar({ query: { acao: "habito", id: h.id } });
  assert.equal(await feito(), true);
  await rodar({ query: { acao: "habito", id: h.id }, respostas: [0] });
  assert.equal(await feito(), false);
});

test("check-in pelo toque grava as respostas; cancelar no meio não grava nada", async () => {
  const c2 = await novaChave(bia);
  await rodar({ chave: c2, query: { acao: "checkin" }, respostas: [0, 1, 2] });
  assert.equal((await anon("widget_resumo", [c2])).checkin, false);
  const s = await rodar({ chave: c2, query: { acao: "checkin" }, respostas: [0, 1, 2, 0, 0, 0, 0, -1] });
  assert.equal(s.alertas.at(-1), "Check-in registrado");
  assert.equal((await anon("widget_resumo", [c2])).checkin, true);
});

test("sem internet usa a cópia do dia; chave cancelada avisa", async () => {
  const disco = new Map<string, string>();
  const vazio = await rodar({ familia: "small", rede: false, disco });
  assert.ok(vazio.textos.includes("Sem conexão agora."));
  const cancelada = await rodar({ familia: "small", chave: "x", disco });
  assert.ok(cancelada.textos.some((t) => t.startsWith("Widget desconectado")));
});
