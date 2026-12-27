import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { supabase, VAPID_PUBLICA } from "./supabase.ts";

export type SituacaoPush = "verificando" | "sem-suporte" | "instalar" | "bloqueado" | "desligado" | "ligado" | "sem-chave";

export const ehIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
export const instalado = () =>
  matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone === true;

function nomeDoAparelho() {
  const ua = navigator.userAgent;
  if (/iphone/i.test(ua)) return "iPhone";
  if (ehIOS) return "iPad";
  if (/android/i.test(ua)) return "Android";
  if (/windows/i.test(ua)) return "Windows";
  if (/mac/i.test(ua)) return "Mac";
  return "Navegador";
}

async function inscricaoAtual() {
  const reg = await navigator.serviceWorker.getRegistration();
  return (await reg?.pushManager?.getSubscription()) ?? null;
}

async function registrar(s: PushSubscription) {
  const { endpoint, keys } = s.toJSON();
  const { error } = await supabase.rpc("inscrever_push", {
    p_endpoint: endpoint, p_p256dh: keys?.p256dh, p_auth: keys?.auth, p_aparelho: nomeDoAparelho(),
  });
  if (error) throw error;
}

const bytes = (b64: string) => Uint8Array.from(atob(b64.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));

async function verificar(): Promise<SituacaoPush> {
  const suporta = "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
  // No iPhone, notificações só existem para o app aberto pela Tela de Início.
  if (ehIOS && !instalado()) return "instalar";
  if (!suporta) return "sem-suporte";
  if (!VAPID_PUBLICA) return "sem-chave";
  if (Notification.permission === "denied") return "bloqueado";
  if (Notification.permission !== "granted") return "desligado";
  const s = await inscricaoAtual();
  if (!s) return "desligado";
  // O navegador pode trocar o endereço sozinho; confirmar a cada abertura mantém os lembretes chegando.
  await registrar(s);
  return "ligado";
}

export function usePush() {
  const [situacao, setSituacao] = useState<SituacaoPush>("verificando");
  const conferir = useCallback(() => verificar().then(setSituacao, () => setSituacao("desligado")), []);
  useEffect(() => void conferir(), [conferir]);

  const ligar = useCallback(async () => {
    if ((await Notification.requestPermission()) !== "granted") {
      await conferir();
      return;
    }
    const reg = await navigator.serviceWorker.ready;
    const chave = bytes(VAPID_PUBLICA);
    let s = await reg.pushManager.getSubscription();
    // Inscrição feita com outra chave não serve para este servidor.
    const antiga = s?.options.applicationServerKey;
    if (s && antiga && new Uint8Array(antiga).join() !== chave.join()) {
      await s.unsubscribe();
      s = null;
    }
    s ??= await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: chave });
    await registrar(s);
    setSituacao("ligado");
  }, [conferir]);

  const desligar = useCallback(async () => {
    await desligarAparelho();
    setSituacao("desligado");
  }, []);
  return { situacao, ligar, desligar };
}

export async function desligarAparelho() {
  if (!("serviceWorker" in navigator)) return;
  const s = await inscricaoAtual();
  if (!s) return;
  await supabase.from("inscricoes_push").delete().eq("endpoint", s.endpoint);
  await s.unsubscribe();
}

export async function enviarTeste(): Promise<number> {
  const { data, error } = await supabase.functions.invoke<{ enviados: number }>("lembretes", { body: { acao: "testar" } });
  if (error) throw error;
  return data?.enviados ?? 0;
}

export function marcarIcone(pendente: boolean) {
  const n = navigator as { setAppBadge?: (n: number) => Promise<void>; clearAppBadge?: () => Promise<void> };
  void (pendente ? n.setAppBadge?.(1) : n.clearAppBadge?.())?.catch(() => {});
}

// ---------- instalação na tela inicial ----------
type Convite = Event & { prompt(): Promise<void>; userChoice: Promise<{ outcome: string }> };
let convite: Convite | null = null;
const ouvintes = new Set<() => void>();
const avisar = () => ouvintes.forEach((f) => f());
window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  convite = e as Convite;
  avisar();
});
window.addEventListener("appinstalled", () => {
  convite = null;
  avisar();
});
export function useInstalar() {
  const c = useSyncExternalStore((f) => (ouvintes.add(f), () => ouvintes.delete(f)), () => convite);
  const instalar = async () => {
    if (!c) return;
    await c.prompt();
    await c.userChoice;
    convite = null;
    avisar();
  };
  return { podeInstalar: !!c, instalar };
}
