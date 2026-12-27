// Postgres de verdade (PGlite) com o mínimo do Supabase: papéis, auth.users e auth.uid().
import { PGlite } from "@electric-sql/pglite";
import { readdirSync, readFileSync } from "node:fs";

const IMITACAO = `
  create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
  create schema auth;
  create table auth.users (
    id uuid primary key default gen_random_uuid(), email text unique not null, senha text,
    raw_user_meta_data jsonb not null default '{}', created_at timestamptz not null default now());
  create function auth.uid() returns uuid language sql stable as
    $$ select nullif(current_setting('request.jwt.sub', true), '')::uuid $$;
  grant usage on schema auth, public to anon, authenticated, service_role;
  grant execute on function auth.uid() to anon, authenticated, service_role;
  -- igual ao Supabase: funções novas nascem abertas a todos, então a migração precisa fechar
  alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
  alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;
`;

export async function abrirBanco(pasta?: string) {
  const db = await PGlite.create({
    dataDir: pasta,
    // datas chegam como texto, do mesmo jeito que na API do Supabase
    parsers: { 1082: (v: string) => v, 1184: (v: string) => new Date(v).toISOString() },
  });
  const { rows } = await db.query("select 1 from pg_namespace where nspname = 'auth'");
  if (!rows.length) await db.exec(IMITACAO);
  await db.exec("create schema if not exists local; create table if not exists local.migracoes (nome text primary key)");
  const migracoes = new URL("../supabase/migrations/", import.meta.url);
  for (const nome of readdirSync(migracoes).sort()) {
    const sql = readFileSync(new URL(nome, migracoes), "utf8");
    // pg_cron e Vault só existem no Supabase; no modo local quem agenda é o servidor.
    if (/cron\./.test(sql) || (await db.query("select 1 from local.migracoes where nome = $1", [nome])).rows.length) continue;
    await db.transaction(async (tx) => {
      await tx.exec(sql);
      await tx.query("insert into local.migracoes values ($1)", [nome]);
    });
  }
  return db;
}

/** Roda uma consulta com o papel e a identidade da pessoa, como a API do Supabase faz. */
export async function comoUsuario<T = Record<string, unknown>>(
  db: PGlite, id: string | null, sql: string, params: unknown[] = [],
): Promise<T[]> {
  return db.transaction(async (tx) => {
    await tx.query("select set_config('request.jwt.sub', $1, true)", [id ?? ""]);
    await tx.exec(`set local role ${id ? "authenticated" : "anon"}`);
    return (await tx.query<T>(sql, params)).rows;
  });
}
