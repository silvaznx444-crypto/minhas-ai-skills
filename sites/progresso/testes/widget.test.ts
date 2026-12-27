// Banco do widget e o próprio widget, rodando com uma imitação do app Scripting ligada ao banco de teste.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { zipDoWidget } from "../local/zip.ts";
import { before, test } from "node:test";
import type { PGlite } from "@electric-sql/pglite";
import { abrirBanco, comoUsuario } from "../local/banco.ts";
import { type Aparelho, abrirWidget, criarAparelho, tocar } from "./scripting.ts";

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

// ---------- o widget ----------
const servidor = async (f: string, corpo: Record<string, unknown>) => {
  try {
    return { ok: true, d: await anon(f, Object.values(corpo)) };
  } catch (e) {
    return { ok: false, d: { code: (e as { code: string }).code, message: (e as Error).message } };
  }
};
const aparelho = (c: string): Aparelho =>
  criarAparelho(servidor, { url: "https://api", api: "k", chave: c, site: "https://site" });
const nova = async (nome: string) => {
  const { rows } = await db.query<{ id: string }>("insert into auth.users (email) values ($1) returning id", [nome]);
  const c = await novaChave(rows[0].id);
  return { chave: c, tel: aparelho(c), ler: () => anon("widget_resumo", [c]) };
};

test("desenha em todos os tamanhos, conectado, sem conta e com chave cancelada", async () => {
  for (const f of ["systemSmall", "systemMedium", "systemLarge", "systemExtraLarge", "accessoryCircular", "accessoryRectangular", "accessoryInline"]) {
    const s = await abrirWidget(aparelho(chave), f);
    assert.ok(s.textos.length > 0 && !s.textos.some((t) => /undefined|null|NaN|\[object/.test(t)), f);
  }
  const solto = aparelho(chave);
  solto.disco.clear();
  assert.ok((await abrirWidget(solto, "systemMedium")).textos.some((t) => t.includes("toque em Conectar")));
  assert.ok((await abrirWidget(aparelho("x"), "systemMedium")).textos.some((t) => t.startsWith("Widget desconectado")));
});

for (const familia of ["systemSmall", "systemMedium", "systemLarge"]) {
  test(`check-in inteiro na Tela de Início: ${familia}`, async () => {
    const { tel, ler } = await nova(`c-${familia}@x.com`);
    await tocar(tel, familia, "Fazer check-in");
    for (let i = 0; i < 7; i++) {
      assert.equal((await ler()).checkin, false);
      await tocar(tel, familia, ["Sim", "Parcialmente", "Não"][i % 3]);
    }
    assert.deepEqual([(await ler()).checkin, (await ler()).sequencia], [true, 1]);
    const s = await abrirWidget(tel, familia);
    assert.ok(s.textos.includes("Check-in feito") && !s.textos.includes("Fazer check-in"));
  });
}

test("toque repetido não responde a pergunta seguinte; voltar e cancelar funcionam", async () => {
  const { tel, ler } = await nova("dois@x.com");
  await tocar(tel, "systemMedium", "Fazer check-in");
  const antes = await abrirWidget(tel, "systemMedium");
  const sim = antes.botoes.find((b) => b.rotulo === "Sim")!;
  await sim.tocar();
  await sim.tocar();
  assert.ok((await abrirWidget(tel, "systemMedium")).textos.includes("2 de 7"));
  await tocar(tel, "systemMedium", "Pergunta anterior");
  assert.ok((await abrirWidget(tel, "systemMedium")).textos.includes("1 de 7"));
  await tocar(tel, "systemMedium", "Cancelar check-in");
  assert.ok((await abrirWidget(tel, "systemMedium")).textos.includes("Fazer check-in"));
  assert.equal((await ler()).checkin, false);
});

test("sem internet na última resposta: guarda tudo e salva depois", async () => {
  const { tel, ler } = await nova("off@x.com");
  await tocar(tel, "systemMedium", "Fazer check-in");
  for (let i = 0; i < 6; i++) await tocar(tel, "systemMedium", "Sim");
  tel.rede = false;
  await tocar(tel, "systemMedium", "Sim");
  assert.ok((await abrirWidget(tel, "systemMedium")).textos.includes("O check-in ainda não foi salvo"));
  tel.rede = true;
  await tocar(tel, "systemMedium", "Tentar de novo");
  assert.equal((await ler()).checkin, true);
});

test("hábito marca no lugar, desfaz no mesmo lugar e os outros não pulam", async () => {
  const { tel, ler } = await nova("hab@x.com");
  const ver = async () => (await abrirWidget(tel, "systemMedium")).botoes.filter((b) => b.rotulo !== "Fazer check-in").map((b) => b.rotulo);
  const inicio = await ver();
  assert.equal(inicio.length, 3);
  const feito = async (t: string) => (await ler()).habitos.find((h) => h.titulo === t)!.feito;
  await tocar(tel, "systemMedium", inicio[1]);
  assert.equal(await feito(inicio[1]), true);
  assert.deepEqual(await ver(), inicio);
  await tocar(tel, "systemMedium", inicio[1]);
  assert.equal(await feito(inicio[1]), false);
  await tocar(tel, "systemMedium", inicio[1]);
  await tocar(tel, "systemMedium", inicio[0]);
  const depois = await ver();
  assert.deepEqual([depois[0], depois[2]], [inicio[0], inicio[2]]);
  assert.ok(!inicio.includes(depois[1]));
  tel.rede = false;
  await tocar(tel, "systemMedium", depois[2]);
  assert.ok((await abrirWidget(tel, "systemMedium")).textos.includes("Sem conexão, tente de novo"));
});

test("conectar guarda a conta; trocar de conta pede confirmação", async () => {
  const q = { url: "https://api", api: "k", chave, site: "https://site" };
  const tel = aparelho(chave);
  tel.disco.clear();
  await tel.conectar(q, true);
  assert.ok(tel.avisos.at(-1)!.startsWith("Widget conectado"));
  await tel.conectar({ ...q, chave: "outra" }, false);
  assert.equal((tel.disco.get("conexao") as { chave: string }).chave, chave);
});

test("o zip abre e traz os arquivos do widget, sem chave", () => {
  const f = join(mkdtempSync(join(tmpdir(), "w-")), "w.zip");
  writeFileSync(f, zipDoWidget());
  const nomes = execFileSync("python3", ["-I", "-c", "import zipfile,sys;z=zipfile.ZipFile(sys.argv[1]);assert z.testzip() is None;print(*z.namelist())", f]).toString().trim().split(" ");
  assert.deepEqual(nomes, ["app_intents.tsx", "index.tsx", "nucleo.ts", "script.json", "widget.tsx"]);
});
