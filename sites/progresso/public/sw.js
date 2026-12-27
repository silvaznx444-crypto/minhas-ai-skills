// Notificações com o app fechado e abertura sem internet.
const CACHE = "progresso-1";

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.add("/")).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  // Só arquivos do próprio app. Dados pessoais nunca ficam neste cache.
  if (e.request.method !== "GET" || url.origin !== location.origin) return;
  if (e.request.mode === "navigate") {
    e.respondWith(
      fetch(e.request).then((r) => {
        if (r.ok) {
          const copia = r.clone();
          e.waitUntil(caches.open(CACHE).then((c) => c.put("/", copia)));
        }
        return r;
      }).catch(() => caches.match("/")),
    );
  } else if (/^\/(assets|icones)\//.test(url.pathname)) {
    e.respondWith(
      caches.match(e.request).then((guardado) => guardado || fetch(e.request).then((r) => {
        if (r.ok) {
          const copia = r.clone();
          e.waitUntil(caches.open(CACHE).then((c) => c.put(e.request, copia)));
        }
        return r;
      })),
    );
  }
});

self.addEventListener("push", (e) => {
  let m = {};
  try { m = e.data.json(); } catch { /* sem conteúdo: usa o texto padrão */ }
  const tarefas = [
    self.registration.showNotification(m.titulo || "PROGRESSO", {
      body: m.corpo || "Reserve alguns minutos para o seu registro.",
      icon: "/icones/192.png",
      badge: "/icones/selo.png",
      tag: m.tag || "progresso",
      renotify: true,
      lang: "pt-BR",
      data: { url: m.url || "/" },
    }),
  ];
  if (m.tag === "noite" && navigator.setAppBadge) tarefas.push(navigator.setAppBadge(1).catch(() => {}));
  e.waitUntil(Promise.all(tarefas));
});

self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const url = new URL(e.notification.data?.url || "/", location.origin).href;
  e.waitUntil((async () => {
    const abas = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    const aba = abas.find((c) => new URL(c.url).origin === location.origin);
    if (aba) {
      await aba.focus();
      aba.postMessage({ abrir: new URL(url).pathname });
      return;
    }
    await self.clients.openWindow(url);
  })());
});
