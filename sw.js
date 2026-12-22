// Guarda o app no aparelho para abrir sem internet. Os dados não passam por aqui.
const VERSAO = "seminario-1.4.1";
const ARQUIVOS = ["./", "index.html", "app.css", "app.js", "tema.js", "nuvem.js", "importar.js", "config.js", "manifest.webmanifest", "logo.png", "emblema.png", "js/jspdf.umd.min.js",
  "icones/apple-touch-icon.png", "icones/icone-192.png", "icones/icone-512.png", "fontes/plus-jakarta-sans-latin-wght-normal.woff2"];
self.addEventListener("install", (e) => { e.waitUntil(caches.open(VERSAO).then((c) => c.addAll(ARQUIVOS.map((a) => new Request(a, { cache: "reload" })))).then(() => self.skipWaiting())); });
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith("seminario-") && k !== VERSAO).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
// Só arquivos do próprio app; o Google (entrada e Drive) nunca passa pelo cache.
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== self.location.origin) return;
  e.respondWith(fetch(e.request.url, { cache: "no-cache" }).then((r) => {
    if (r.ok) { const copia = r.clone(); caches.open(VERSAO).then((c) => c.put(e.request, copia)); }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true }).then((r) => r || (e.request.mode === "navigate" ? caches.match("index.html") : Response.error()))));
});
