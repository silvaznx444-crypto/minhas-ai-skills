// PROGRESSO no próprio computador, sem Supabase: `npm run local`.
// Imita só a parte da API que o app usa (login, tabelas, funções) sobre um Postgres local, com as mesmas
// regras de segurança da produção, e envia os lembretes de verdade. Não é um servidor para a internet.
import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createServer, type IncomingMessage } from "node:http";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import webpush from "web-push";
import { type Dependencias, enviarLembretes, enviarPara, type Inscricao, type Reserva, TESTE } from "../supabase/functions/lembretes/envio.ts";
import { abrirBanco, comoUsuario } from "./banco.ts";

const PORTA = Number(process.env.PORTA ?? 5180);
const raiz = fileURLToPath(new URL("..", import.meta.url));
const pasta = process.env.PASTA ?? join(raiz, ".dados-locais");
const site = join(pasta, "site");
mkdirSync(pasta, { recursive: true });

const arqChaves = join(pasta, "chaves.json");
if (!existsSync(arqChaves)) {
  writeFileSync(arqChaves, JSON.stringify({ ...webpush.generateVAPIDKeys(), segredo: randomBytes(32).toString("hex") }), { mode: 0o600 });
}
const chaves = JSON.parse(readFileSync(arqChaves, "utf8")) as { publicKey: string; privateKey: string; segredo: string };
webpush.setVapidDetails("https://localhost.localdomain", chaves.publicKey, chaves.privateKey);

process.env.VITE_SUPABASE_URL = `http://localhost:${PORTA}`;
process.env.VITE_SUPABASE_CHAVE = "local";
process.env.VITE_VAPID_PUBLICA = chaves.publicKey;
if (!process.env.SEM_BUILD) {
  const { build } = await import("vite");
  await build({ root: raiz, logLevel: "warn", build: { outDir: site, emptyOutDir: true } });
}

const db = await abrirBanco(join(pasta, "banco"));

const deps: Dependencias = {
  reservar: async () => (await db.query<Reserva>("select * from reservar_lembretes()")).rows,
  inscricoes: async (id) => (await db.query<Inscricao>("select id, endpoint, p256dh, auth from inscricoes_push where usuario_id = $1", [id])).rows,
  removerInscricao: async (id) => void (await db.query("delete from inscricoes_push where id = $1", [id])),
  marcar: async (r, s) => void (await db.query("update notificacoes set situacao = $1 where usuario_id = $2 and tipo = $3 and data = $4", [s, r.usuario_id, r.tipo, r.data])),
  push: async (i, corpo) => void (await webpush.sendNotification({ endpoint: i.endpoint, keys: { p256dh: i.p256dh, auth: i.auth } }, corpo, { TTL: 3600, urgency: "high", timeout: 10000 })),
};
setInterval(() => enviarLembretes(deps).catch((e) => console.error(e)), 60_000);

// ---------- login ----------
const b64 = (o: unknown) => Buffer.from(JSON.stringify(o)).toString("base64url");
const assinar = (t: string) => createHmac("sha256", chaves.segredo).update(t).digest("base64url");
const hash = (senha: string, sal = randomBytes(16).toString("hex")) => `${sal}:${scryptSync(senha, sal, 32).toString("hex")}`;
const confere = (senha: string, h: string) => timingSafeEqual(Buffer.from(h), Buffer.from(hash(senha, h.split(":")[0])));
type Pessoa = { id: string; email: string; senha: string; raw_user_meta_data: object; created_at: string };
const publica = (u: Pessoa) => ({ id: u.id, email: u.email, aud: "authenticated", role: "authenticated", user_metadata: u.raw_user_meta_data, app_metadata: {}, created_at: u.created_at });
function sessao(u: Pessoa) {
  const exp = Math.floor(Date.now() / 1000) + 3600;
  const token = (o: object) => { const t = `${b64({ alg: "HS256", typ: "JWT" })}.${b64(o)}`; return `${t}.${assinar(t)}`; };
  return { access_token: token({ sub: u.id, exp, role: "authenticated" }), refresh_token: token({ sub: u.id, tipo: "renovar" }), token_type: "bearer", expires_in: 3600, expires_at: exp, user: publica(u) };
}
function ler(token: string): { sub: string; exp?: number; tipo?: string } | null {
  const [h, p, s] = token.split(".");
  if (!s || assinar(`${h}.${p}`) !== s) return null;
  const c = JSON.parse(Buffer.from(p, "base64url").toString());
  return c.exp && c.exp < Date.now() / 1000 ? null : c;
}
const pessoa = async (campo: "id" | "email", v: string) => (await db.query<Pessoa>(`select * from auth.users where ${campo} = $1`, [v])).rows[0];

class Falha extends Error {
  status: number; codigo: string;
  constructor(status: number, codigo: string, msg = codigo) { super(msg); this.status = status; this.codigo = codigo; }
}

async function auth(rota: string, metodo: string, q: URLSearchParams, corpo: any, uid: string | null) {
  if (rota === "signup") {
    if (String(corpo.password).length < 8) throw new Falha(422, "weak_password");
    const email = String(corpo.email).trim().toLowerCase();
    if (await pessoa("email", email)) throw new Falha(422, "user_already_exists");
    await db.query("insert into auth.users (email, senha, raw_user_meta_data) values ($1, $2, $3)", [email, hash(corpo.password), corpo.data ?? {}]);
    return sessao(await pessoa("email", email));
  }
  if (rota === "token" && q.get("grant_type") === "password") {
    const u = await pessoa("email", String(corpo.email).trim().toLowerCase());
    if (!u || !confere(corpo.password, u.senha)) throw new Falha(400, "invalid_credentials");
    return sessao(u);
  }
  if (rota === "token") {
    const c = ler(corpo.refresh_token ?? "");
    const u = c?.tipo === "renovar" ? await pessoa("id", c.sub) : undefined;
    if (!u) throw new Falha(400, "refresh_token_not_found");
    return sessao(u);
  }
  if (rota === "logout") return null;
  if (rota === "recover") throw new Falha(400, "sem_email_local");
  if (rota === "user") {
    if (!uid) throw new Falha(401, "no_authorization");
    if (metodo === "PUT" && corpo.password) await db.query("update auth.users set senha = $1 where id = $2", [hash(corpo.password), uid]);
    const u = await pessoa("id", uid);
    if (!u) throw new Falha(403, "user_not_found");
    return publica(u);
  }
  throw new Falha(404, "nao_existe");
}

// ---------- tabelas ----------
const nome = (s: string) => { if (!/^[a-z_][a-z0-9_]*$/.test(s)) throw new Falha(400, "nome_invalido", s); return s; };
const OPS: Record<string, string> = { eq: "=", gte: ">=", lte: "<=", gt: ">", lt: "<", neq: "<>" };

async function tabela(t: string, metodo: string, q: URLSearchParams, corpo: any, uid: string | null, prefere: boolean) {
  nome(t);
  const params: unknown[] = [];
  const filtros: string[] = [];
  for (const [k, v] of q) {
    if (["select", "order", "limit", "offset", "on_conflict", "columns"].includes(k)) continue;
    if (v === "not.is.null") { filtros.push(`${nome(k)} is not null`); continue; }
    if (v === "is.null") { filtros.push(`${nome(k)} is null`); continue; }
    const i = v.indexOf(".");
    const op = OPS[v.slice(0, i)];
    if (!op) throw new Falha(400, "filtro", v);
    params.push(v.slice(i + 1));
    filtros.push(`${nome(k)}::text ${op} $${params.length}`);
  }
  const onde = filtros.length ? ` where ${filtros.join(" and ")}` : "";
  if (metodo === "GET") {
    const ordem = q.get("order")?.split(",").map((o) => { const [c, d] = o.split("."); return `${nome(c)} ${d === "desc" ? "desc" : "asc"}`; }).join(", ");
    return comoUsuario(db, uid, `select ${(q.get("select") ?? "*").split(",").map((c) => (c === "*" ? c : nome(c)))} from ${t}${onde}${ordem ? ` order by ${ordem}` : ""} limit ${Number(q.get("limit") ?? 1000)} offset ${Number(q.get("offset") ?? 0)}`, params);
  }
  if (metodo === "DELETE") return comoUsuario(db, uid, `delete from ${t}${onde}${prefere ? " returning *" : ""}`, params);
  const linhas = Array.isArray(corpo) ? corpo : [corpo];
  const cols = Object.keys(linhas[0]).map(nome);
  if (metodo === "PATCH") {
    params.push(JSON.stringify(corpo));
    return comoUsuario(db, uid, `update ${t} set ${cols.map((c) => `${c} = novo.${c}`).join(", ")} from (select * from json_populate_record(null::${t}, $${params.length}::json)) novo${onde.replace(/(where|and) (\w+)/g, `$1 ${t}.$2`)} returning ${t}.*`, params);
  }
  const conflito = q.get("on_conflict")?.split(",").map(nome);
  const resto = cols.filter((c) => !conflito?.includes(c));
  const ao = conflito ? ` on conflict (${conflito}) do ${resto.length ? `update set ${resto.map((c) => `${c} = excluded.${c}`)}` : "nothing"}` : "";
  return comoUsuario(db, uid, `insert into ${t} (${cols}) select ${cols} from json_populate_recordset(null::${t}, $1::json)${ao} returning *`, [JSON.stringify(linhas)]);
}

async function rpc(f: string, corpo: Record<string, unknown>, uid: string | null) {
  const nomes = Object.keys(corpo ?? {}).map(nome);
  const [l] = await comoUsuario<{ r: unknown }>(db, uid, `select ${nome(f)}(${nomes.map((n, i) => `${n} => $${i + 1}`)}) r`, Object.values(corpo ?? {}));
  return l.r === "" ? null : l.r;
}

// ---------- http ----------
const TIPOS: Record<string, string> = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".webmanifest": "application/manifest+json" };
async function lerCorpo(req: IncomingMessage) {
  let s = "";
  for await (const p of req) s += p;
  return s ? JSON.parse(s) : {};
}

createServer(async (req, res) => {
  const url = new URL(req.url ?? "/", "http://x");
  const metodo = req.method ?? "GET";
  const [, a, , c] = url.pathname.split("/");
  if (!["auth", "rest", "functions"].includes(a) || url.pathname.split("/")[2] !== "v1") {
    let arq = join(site, normalize(url.pathname));
    if (!arq.startsWith(site) || !extname(arq) || !existsSync(arq)) arq = join(site, "index.html");
    res.writeHead(200, { "content-type": TIPOS[extname(arq)] ?? "application/octet-stream", "cache-control": "no-cache" });
    return void res.end(readFileSync(arq));
  }
  try {
    const token = (req.headers.authorization ?? "").replace(/^Bearer /, "");
    const cred = token.includes(".") ? ler(token) : null;
    if (token.includes(".") && !cred) throw new Falha(401, "PGRST301", "JWT expired");
    const uid = cred?.sub ?? null;
    const corpo = ["POST", "PUT", "PATCH"].includes(metodo) ? await lerCorpo(req) : undefined;
    let r: unknown;
    if (a === "auth") r = await auth(c, metodo, url.searchParams, corpo, uid);
    else if (a === "functions") {
      if (!uid) throw new Falha(401, "sem_sessao");
      r = { enviados: await enviarPara(deps, uid, TESTE) };
    } else if (c === "rpc") r = await rpc(url.pathname.split("/")[4], corpo, uid);
    else {
      const linhas = await tabela(c, metodo, url.searchParams, corpo, uid, /return=representation/.test(String(req.headers.prefer)));
      r = req.headers.accept?.includes("pgrst.object") ? linhas[0] : linhas;
    }
    res.writeHead(r === null ? 204 : 200, { "content-type": "application/json" });
    res.end(r === null ? undefined : JSON.stringify(r));
  } catch (e) {
    const f = e as Falha & { code?: string };
    const codigo = f.codigo ?? f.code ?? "erro";
    if (!f.status) console.error(metodo, url.pathname, f.message);
    res.writeHead(f.status ?? 400, { "content-type": "application/json", "x-supabase-api-version": "2024-01-01" });
    res.end(JSON.stringify({ code: codigo, error_code: codigo, message: f.message }));
  }
}).listen(PORTA, "127.0.0.1", () => console.log(`PROGRESSO em http://localhost:${PORTA}`));
