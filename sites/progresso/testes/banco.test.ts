import assert from "node:assert/strict";
import { before, test } from "node:test";
import type { PGlite } from "@electric-sql/pglite";
import { abrirBanco, comoUsuario } from "../local/banco.ts";

let db: PGlite;
let ana: string;
let bia: string;
const criar = async (email: string) =>
  (await db.query<{ id: string }>("insert into auth.users (email) values ($1) returning id", [email])).rows[0].id;

const TABELAS = ["configuracoes", "checkins", "habitos", "habito_registros", "reflexoes", "instrucoes", "registros",
  "desafios", "desafio_dias", "diario", "inscricoes_push", "notificacoes"];

before(async () => {
  db = await abrirBanco();
  ana = await criar("ana@x.com");
  bia = await criar("bia@x.com");
  const u = (sql: string, p: unknown[] = []) => comoUsuario(db, ana, sql, p);
  await u("insert into checkins (data, percebi) values ('2026-12-01', 'segredo')");
  const [h] = await u("select id from habitos limit 1");
  await u("insert into habito_registros (habito_id, data) values ($1, '2026-12-01')", [h.id]);
  await u("insert into reflexoes (pilar, data) values ('espiritual', '2026-12-01')");
  await u("insert into instrucoes (informacao) values ('x')");
  await u("insert into registros (area, tipo, data) values ('relacionamento', 'momento', '2026-12-01')");
  const [d] = await u("insert into desafios (inicio) values ('2026-12-01') returning id");
  await u("insert into desafio_dias (desafio_id, dia) values ($1, 1)", [d.id]);
  await u("insert into diario (data) values ('2026-12-01')");
  await u("select inscrever_push('https://push/ana', 'k', 'a', 'iPhone')");
  await db.query("insert into notificacoes (usuario_id, tipo, data) values ($1, 'manha', '2020-01-01')", [ana]);
});

test("conta nova nasce com perfil, lembretes padrão e hábitos dos quatro pilares", async () => {
  const [c] = await comoUsuario(db, bia, "select * from configuracoes");
  assert.equal(c.manha_hora, "07:30:00");
  assert.equal(c.noite_hora, "21:30:00");
  const [p] = await comoUsuario(db, bia, "select * from perfis");
  assert.equal(p.fuso, "America/Sao_Paulo");
  const h = await comoUsuario(db, bia, "select pilar, count(*)::int n from habitos group by 1 order by 1");
  assert.deepEqual(h.map((x) => x.n), [6, 7, 6, 10]);
});

test("toda tabela pública tem segurança por linha ligada", async () => {
  const { rows } = await db.query("select relname from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r' and not relrowsecurity");
  assert.deepEqual(rows, []);
});

for (const t of TABELAS) {
  test(`${t}: ninguém lê, muda ou apaga o que é de outra pessoa`, async () => {
    const minhas = await comoUsuario(db, ana, `select * from ${t}`);
    assert.ok(minhas.length > 0, "a dona deveria ver");
    const alheias = await comoUsuario(db, bia, `select * from ${t} where usuario_id = $1`, [ana]);
    assert.equal(alheias.length, 0);
    await assert.rejects(comoUsuario(db, null, `select * from ${t}`), /permission denied/);
    if (t === "notificacoes") {
      await assert.rejects(comoUsuario(db, ana, `delete from ${t}`), /permission denied/);
      return;
    }
    const apagadas = await comoUsuario(db, bia, `delete from ${t} where usuario_id = $1 returning 1`, [ana]);
    assert.equal(apagadas.length, 0);
    const mudadas = await comoUsuario(db, bia, `update ${t} set usuario_id = usuario_id where usuario_id = $1 returning 1`, [ana]);
    assert.equal(mudadas.length, 0);
  });
}

test("não dá para gravar em nome de outra pessoa nem usar o hábito dela", async () => {
  await assert.rejects(comoUsuario(db, bia, "insert into checkins (usuario_id, data) values ($1, '2026-12-02')", [ana]), /row-level security/);
  const [h] = await comoUsuario(db, ana, "select id from habitos limit 1");
  await assert.rejects(comoUsuario(db, bia, "insert into habito_registros (habito_id, data) values ($1, '2026-12-02')", [h.id]), /foreign key/);
  await assert.rejects(comoUsuario(db, bia, "update perfis set criado_em = now()"), /permission denied/);
});

test("check-in só conclui com as sete respostas", async () => {
  await assert.rejects(comoUsuario(db, ana, "update checkins set concluido_em = now()"), /concluido_tem_respostas/);
});

test("só um ciclo de sete dias aberto por vez", async () => {
  await assert.rejects(comoUsuario(db, ana, "insert into desafios (inicio) values ('2026-12-09')"), /um_desafio_aberto/);
});

test("fuso inexistente é recusado", async () => {
  await assert.rejects(comoUsuario(db, ana, "update perfis set fuso = 'Marte/Base'"), /fuso inválido/);
});

test("reservar lembretes é só do servidor", async () => {
  await assert.rejects(comoUsuario(db, ana, "select * from reservar_lembretes()"), /permission denied/);
});

const vencem = async (quando: string) =>
  (await db.query<{ usuario_id: string; tipo: string; data: string }>("select * from reservar_lembretes($1) order by tipo", [quando])).rows;

test("lembretes saem no horário de São Paulo, uma vez só, e respeitam o check-in feito", async () => {
  // São Paulo é UTC-3: 07:30 lá são 10:30 em UTC
  assert.deepEqual(await vencem("2026-12-10T10:29:00Z"), []);
  assert.deepEqual(await vencem("2026-12-10T10:30:00Z"), [{ usuario_id: ana, tipo: "manha", data: "2026-12-10" }]);
  assert.deepEqual(await vencem("2026-12-10T10:31:00Z"), [], "não repete");
  // 21:30 lá já é o dia seguinte em UTC; a data continua a local
  assert.deepEqual(await vencem("2026-12-11T00:30:00Z"), [{ usuario_id: ana, tipo: "noite", data: "2026-12-10" }]);
  assert.deepEqual((await vencem("2026-12-11T01:15:00Z")).map((r) => r.tipo), ["reforco"]);
  // dia seguinte com check-in concluído: sem reforço
  await comoUsuario(db, ana, `insert into checkins (data, pensei_antes, brincadeiras, obrigacoes, carinho, atencao, promessas, espiritual, concluido_em)
    values ('2026-12-11','sim','sim','nao','parcial','sim','sim','sim', now())`);
  assert.deepEqual((await vencem("2026-12-12T00:30:00Z")).map((r) => r.tipo), ["noite"]);
  assert.deepEqual(await vencem("2026-12-12T01:15:00Z"), []);
});

test("servidor atrasado ainda envia em até uma hora; depois disso não", async () => {
  assert.equal((await vencem("2026-12-13T11:29:00Z")).length, 1);
  assert.equal((await vencem("2026-12-14T11:30:00Z")).length, 0);
});

test("envio que falhou é tentado no máximo três vezes", async () => {
  const falhar = () => db.query("update notificacoes set situacao = 'falhou' where data = '2026-12-15'");
  for (const n of [1, 1, 1, 0]) {
    assert.equal((await vencem("2026-12-15T10:35:00Z")).length, n);
    await falhar();
  }
});

test("horário personalizado, noite só se pendente e push desligado", async () => {
  await comoUsuario(db, ana, "update configuracoes set manha_hora = '06:10', noite_so_pendente = true, reforco_ativo = false");
  assert.equal((await vencem("2026-12-16T09:10:00Z")).length, 1);
  await comoUsuario(db, ana, "update checkins set data = '2026-12-16' where data = '2026-12-11'");
  assert.equal((await vencem("2026-12-17T00:30:00Z")).length, 0);
  await comoUsuario(db, ana, "update configuracoes set push_ativo = false");
  assert.equal((await vencem("2026-12-18T09:10:00Z")).length, 0);
});

test("excluir a conta apaga tudo da pessoa", async () => {
  await comoUsuario(db, ana, "select excluir_minha_conta()");
  for (const t of TABELAS) {
    const { rows } = await db.query(`select 1 from ${t} where usuario_id = $1`, [ana]);
    assert.equal(rows.length, 0, t);
  }
  assert.equal((await db.query("select 1 from auth.users where id = $1", [bia])).rows.length, 1);
});
