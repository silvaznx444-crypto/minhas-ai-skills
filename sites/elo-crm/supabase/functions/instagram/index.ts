// VOX — conexão com o Instagram (Supabase Edge Function "instagram").
//
// O site chama  POST {acao: 'inicio'}    → devolve o endereço de login do Instagram.
// O Instagram volta em  GET ?code=…&state=…  → troca o código pela chave, guarda escondida,
//                                              faz a primeira análise e devolve a pessoa ao site.
// O site chama  POST {acao: 'analisar'}  → refaz a análise com os números de agora.
//
// Segredos (Edge Functions > Secrets no Supabase): IG_APP_ID, IG_APP_SECRET e SITE_URL.
// Opcional: IG_API_VERSION (ex.: v24.0; vazio usa a versão padrão do app na Meta).
// O Supabase já fornece SUPABASE_URL e SUPABASE_DB_URL. A chave do Instagram nunca vai para o site.

// deno-lint-ignore-file no-explicit-any
import postgres from 'npm:postgres@3.4.5';
import { analisar } from './analise.ts';

const env = (k: string) => (Deno.env.get(k) || '').trim();
const APP_ID = env('IG_APP_ID'), APP_SECRET = env('IG_APP_SECRET');
const SITE = env('SITE_URL').replace(/\/+$/, '');
const IG = (env('IG_GRAPH_URL') || 'https://graph.instagram.com').replace(/\/+$/, '');
const GRAPH = IG + (env('IG_API_VERSION') ? '/' + env('IG_API_VERSION') : '');
const LOGIN = env('IG_LOGIN_URL') || 'https://www.instagram.com/oauth/authorize';
const TOKEN = env('IG_TOKEN_URL') || 'https://api.instagram.com/oauth/access_token';
const SUPA = env('SUPABASE_URL').replace(/\/+$/, '');
const RETORNO = env('IG_RETORNO_URL') || SUPA + '/functions/v1/instagram';
const ESCOPOS = 'instagram_business_basic,instagram_business_manage_insights';
const CAMPOS_PERFIL = 'user_id,username,name,account_type,profile_picture_url,followers_count,follows_count,media_count,biography';
const CAMPOS_POST = 'id,caption,media_type,media_product_type,timestamp,like_count,comments_count,permalink';

let db: any = null;
const sql = () => db || (db = postgres(env('SUPABASE_DB_URL'), { prepare: false, max: 2, idle_timeout: 20 }));

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
  'Access-Control-Allow-Methods': 'POST, GET, OPTIONS'
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });
const volta = (situacao: string) => Response.redirect(`${SITE}/?ig=${situacao}#painel`, 302);

class Falha extends Error { constructor(public codigo: string, msg?: string, public status = 400) { super(msg || codigo); } }

// ---------- Instagram ----------
async function ig(caminho: string, params: Record<string, string>, token: string, base = GRAPH) {
  const u = new URL(base + caminho);
  Object.entries({ ...params, access_token: token }).forEach(([k, v]) => u.searchParams.set(k, v));
  const r = await fetch(u);
  const d = await r.json().catch(() => ({}));
  if (!r.ok || d.error) {
    const e = d.error || {};
    if (e.code === 190) throw new Falha('reconectar', 'A conexão com o Instagram expirou.', 401);
    throw new Falha('instagram', `${e.code || r.status}: ${e.message || 'erro do Instagram'}`, 502);
  }
  return d;
}
// Valor de um número da API (vem em "values" ou em "total_value").
const valorDe = (m: any) => m && (m.total_value ? m.total_value.value : m.values && m.values.length ? m.values[m.values.length - 1].value : undefined);

async function insightsDoPost(p: any, token: string) {
  // Se a API recusar um dos números para esse tipo de post, tenta com menos.
  const listas = ['reach,views,likes,comments,shares,saved,total_interactions', 'reach,likes,comments,shares,saved', 'reach'];
  for (const metric of listas) {
    try {
      const d = await ig(`/${p.id}/insights`, { metric }, token);
      const o: Record<string, number> = {};
      (d.data || []).forEach((m: any) => { const v = valorDe(m); if (typeof v === 'number') o[m.name] = v; });
      return o;
    } catch (e) { if (e instanceof Falha && e.codigo === 'reconectar') throw e; }
  }
  return undefined;
}

async function publico(breakdown: string, token: string) {
  for (const timeframe of ['this_month', 'last_30_days', '']) {
    try {
      const params: Record<string, string> = { metric: 'follower_demographics', period: 'lifetime', metric_type: 'total_value', breakdown };
      if (timeframe) params.timeframe = timeframe;
      const d = await ig('/me/insights', params, token);
      const b = d.data && d.data[0] && d.data[0].total_value && d.data[0].total_value.breakdowns;
      return (b && b[0] && b[0].results) || null;
    } catch (e) { if (e instanceof Falha && e.codigo === 'reconectar') throw e; }
  }
  return null;
}

async function coletar(token: string) {
  const perfil = await ig('/me', { fields: CAMPOS_PERFIL }, token);
  const lista = await ig('/me/media', { fields: CAMPOS_POST, limit: '50' }, token);
  const todos = (lista.data || []) as any[];
  const limite = Date.now() - 90 * 864e5;
  const recentes = todos.filter(p => Date.parse(p.timestamp) > limite);
  const alvo = (recentes.length >= 6 ? recentes : todos.slice(0, 12)).slice(0, 30);
  for (let i = 0; i < alvo.length; i += 6) {
    await Promise.all(alvo.slice(i, i + 6).map(async p => { p.insights = await insightsDoPost(p, token); }));
  }
  const [city, age, gender] = await Promise.all(['city', 'age', 'gender'].map(b => publico(b, token)));
  return { perfil, posts: todos, publico: { city, age, gender } };
}

// Chave de 60 dias: renova quando faltam menos de 15 (o Instagram só renova chaves com mais de 24 horas).
async function chaveEmDia(c: any) {
  const expira = c.token_expira ? Date.parse(c.token_expira) : 0;
  if (expira && expira - Date.now() > 15 * 864e5) return c.token;
  if (Date.now() - Date.parse(c.renovado_em) < 864e5) return c.token;
  const d = await ig('/refresh_access_token', { grant_type: 'ig_refresh_token' }, c.token, IG);
  await sql()`update public.instagram_conexoes set token = ${d.access_token},
    token_expira = now() + make_interval(secs => ${Number(d.expires_in) || 5184000}), renovado_em = now()
    where criador_id = ${c.criador_id}`;
  return d.access_token as string;
}

async function analisarEGuardar(criadorId: string, token: string, fuso: string) {
  const dados = await coletar(token);
  const r = analisar(dados, Date.now(), fuso || 'America/Sao_Paulo');
  const s = sql();
  await s`insert into public.instagram_analises (criador_id, username, resumo) values (${criadorId}, ${r.username}, ${s.json(r)})`;
  const usuario = r.username && /^[A-Za-z0-9._]{1,30}$/.test(r.username) ? r.username : null;
  await s`update public.criadores set seguidores = ${r.seguidores}, alcance_medio = ${r.alcance_medio},
    engajamento = ${r.engajamento == null ? null : Math.min(100, r.engajamento)}, numeros_em = current_date,
    instagram = coalesce(${usuario}, instagram) where id = ${criadorId}`;
  return r;
}

// ---------- quem está chamando ----------
async function quemChama(req: Request) {
  const auth = req.headers.get('authorization') || '';
  const apikey = req.headers.get('apikey') || env('SUPABASE_ANON_KEY');
  if (!/^Bearer\s+\S+/.test(auth)) throw new Falha('entrar', 'Entre na sua conta primeiro.', 401);
  const r = await fetch(SUPA + '/auth/v1/user', { headers: { apikey, Authorization: auth } });
  if (!r.ok) throw new Falha('entrar', 'Sua sessão terminou. Entre de novo.', 401);
  const u = await r.json();
  const [c] = await sql()`select cr.id, cr.fuso from public.criadores cr join public.membros m on m.conta_id = cr.conta_id
    where m.user_id = ${u.id} order by cr.criado_em limit 1`;
  if (!c) throw new Falha('sem_criador', 'Perfil de criador não encontrado.', 404);
  return { user: u.id as string, criador: c.id as string, fuso: c.fuso as string };
}

// ---------- rotas ----------
async function inicio(req: Request) {
  if (!APP_ID || !APP_SECRET || !SITE) throw new Falha('nao_configurado', 'A conexão com o Instagram ainda não foi configurada.', 503);
  const q = await quemChama(req);
  const estado = btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(24)))).replace(/[+/=]/g, c => ({ '+': '-', '/': '_', '=': '' }[c] as string));
  const s = sql();
  await s`delete from public.instagram_estados where criado_em < now() - interval '30 minutes' or user_id = ${q.user}`;
  await s`insert into public.instagram_estados (estado, criador_id, user_id) values (${estado}, ${q.criador}, ${q.user})`;
  const u = new URL(LOGIN);
  u.searchParams.set('client_id', APP_ID);
  u.searchParams.set('redirect_uri', RETORNO);
  u.searchParams.set('response_type', 'code');
  u.searchParams.set('scope', ESCOPOS);
  u.searchParams.set('state', estado);
  return json({ url: u.toString() });
}

async function retorno(url: URL) {
  if (!SITE) return json({ erro: 'nao_configurado' }, 503);
  if (url.searchParams.get('error')) return volta('negado');
  const code = (url.searchParams.get('code') || '').replace(/#_$/, ''), estado = url.searchParams.get('state') || '';
  if (!code || !estado) return volta('erro');
  const s = sql();
  const [e] = await s`delete from public.instagram_estados where estado = ${estado} and criado_em > now() - interval '30 minutes'
    returning criador_id, user_id`;
  if (!e) return volta('expirou');
  try {
    // código → chave curta → chave de 60 dias
    const form = new URLSearchParams({ client_id: APP_ID, client_secret: APP_SECRET, grant_type: 'authorization_code', redirect_uri: RETORNO, code });
    const r = await fetch(TOKEN, { method: 'POST', body: form });
    const t0 = await r.json().catch(() => ({}));
    const t = t0.data && t0.data[0] ? t0.data[0] : t0;
    if (!r.ok || !t.access_token) throw new Falha('troca', JSON.stringify(t0.error_message || t0.error || t0).slice(0, 200), 502);
    const longa = await ig('/access_token', { grant_type: 'ig_exchange_token', client_secret: APP_SECRET }, t.access_token, IG);
    const token = longa.access_token as string;
    const perfil = await ig('/me', { fields: 'user_id,username,account_type' }, token);
    const permissoes = Array.isArray(t.permissions) ? t.permissions : String(t.permissions || '').split(',').filter(Boolean);
    await s`insert into public.instagram_conexoes (criador_id, ig_user_id, username, token, token_expira, permissoes)
      values (${e.criador_id}, ${String(perfil.user_id || t.user_id)}, ${perfil.username || null}, ${token},
              now() + make_interval(secs => ${Number(longa.expires_in) || 5184000}), ${permissoes})
      on conflict (criador_id) do update set ig_user_id = excluded.ig_user_id, username = excluded.username,
        token = excluded.token, token_expira = excluded.token_expira, permissoes = excluded.permissoes,
        conectado_em = now(), renovado_em = now()`;
    const [cr] = await s`select fuso from public.criadores where id = ${e.criador_id}`;
    try { await analisarEGuardar(e.criador_id, token, cr && cr.fuso); }
    catch (err) { console.error('primeira análise', err); return volta('conectado'); }
    return volta('ok');
  } catch (err) {
    console.error('retorno do instagram', err);
    return volta('erro');
  }
}

async function reanalisar(req: Request) {
  const q = await quemChama(req);
  const [c] = await sql()`select * from public.instagram_conexoes where criador_id = ${q.criador}`;
  if (!c) throw new Falha('sem_conexao', 'Conecte seu Instagram primeiro.', 404);
  try {
    const token = await chaveEmDia(c);
    return json({ resumo: await analisarEGuardar(q.criador, token, q.fuso) });
  } catch (err) {
    if (err instanceof Falha && err.codigo === 'reconectar') await sql()`delete from public.instagram_conexoes where criador_id = ${q.criador}`;
    throw err;
  }
}

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
  const url = new URL(req.url);
  try {
    if (req.method === 'GET') return await retorno(url);
    if (req.method !== 'POST') return json({ erro: 'metodo' }, 405);
    const corpo = await req.json().catch(() => ({}));
    if (corpo.acao === 'inicio') return await inicio(req);
    if (corpo.acao === 'analisar') return await reanalisar(req);
    return json({ erro: 'acao', mensagem: 'Ação desconhecida.' }, 400);
  } catch (err) {
    if (err instanceof Falha) return json({ erro: err.codigo, mensagem: err.message }, err.status);
    console.error(err);
    return json({ erro: 'interno', mensagem: 'Algo deu errado. Tente de novo em instantes.' }, 500);
  }
});
