// Envia os lembretes por Web Push. Duas entradas:
//   { acao: "enviar" }  chamada pelo pg_cron a cada minuto, com o cabeçalho x-cron-segredo
//   { acao: "testar" }  chamada pela tela de configurações, com a sessão da pessoa
import { createClient } from "npm:@supabase/supabase-js@2";
import webpush from "npm:web-push@3.6.7";
import { type Dependencias, enviarLembretes, enviarPara, type Inscricao, type Reserva, TESTE } from "./envio.ts";

const env = (n: string) => {
  const v = Deno.env.get(n);
  if (!v) throw new Error(`falta o segredo ${n}`);
  return v;
};
const db = createClient(env("SUPABASE_URL"), env("SUPABASE_SERVICE_ROLE_KEY"), { auth: { persistSession: false } });
webpush.setVapidDetails(env("VAPID_ASSUNTO"), env("VAPID_PUBLICA"), env("VAPID_PRIVADA"));

const cors = {
  "access-control-allow-origin": Deno.env.get("SITE_URL") ?? "*",
  "access-control-allow-headers": "authorization, apikey, content-type, x-client-info",
};
const responder = (status: number, corpo: unknown) =>
  new Response(JSON.stringify(corpo), { status, headers: { ...cors, "content-type": "application/json" } });

function conferir<T>(r: { data: T; error: { message: string } | null }): T {
  if (r.error) throw new Error(r.error.message);
  return r.data;
}

const deps: Dependencias = {
  reservar: async () => (conferir(await db.rpc("reservar_lembretes")) ?? []) as Reserva[],
  inscricoes: async (id) =>
    (conferir(await db.from("inscricoes_push").select("id,endpoint,p256dh,auth").eq("usuario_id", id)) ??
      []) as Inscricao[],
  removerInscricao: async (id) => {
    conferir(await db.from("inscricoes_push").delete().eq("id", id));
  },
  marcar: async (r, situacao) => {
    conferir(
      await db.from("notificacoes").update({ situacao })
        .eq("usuario_id", r.usuario_id).eq("tipo", r.tipo).eq("data", r.data),
    );
  },
  push: async (i, corpo) => {
    await webpush.sendNotification({ endpoint: i.endpoint, keys: { p256dh: i.p256dh, auth: i.auth } }, corpo, {
      TTL: 3600,
      urgency: "high",
      timeout: 10000,
    });
  },
};

async function igual(a: string, b: string) {
  const h = async (s: string) => new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)));
  const [x, y] = await Promise.all([h(a), h(b)]);
  return x.reduce((d, v, i) => d | (v ^ y[i]), 0) === 0;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  if (req.method !== "POST") return responder(405, { erro: "método não aceito" });
  try {
    const { acao } = await req.json().catch(() => ({}));
    if (acao === "enviar") {
      if (!(await igual(req.headers.get("x-cron-segredo") ?? "", env("CRON_SEGREDO")))) {
        return responder(401, { erro: "não autorizado" });
      }
      return responder(200, await enviarLembretes(deps));
    }
    if (acao === "testar") {
      const token = (req.headers.get("authorization") ?? "").replace(/^Bearer /i, "");
      const { data } = await db.auth.getUser(token);
      if (!data.user) return responder(401, { erro: "não autorizado" });
      return responder(200, { enviados: await enviarPara(deps, data.user.id, TESTE) });
    }
    return responder(400, { erro: "ação desconhecida" });
  } catch (e) {
    console.error(e);
    return responder(500, { erro: "falha interna" });
  }
});
