// Permite abrir la app sin internet. Siempre intenta traer la versión nueva primero.
const CACHE = "viaje-v0.1.0";
const FUENTES = "viaje-fuentes";
const ARCHIVOS = [
  "./", "index.html", "css/temas.css", "css/estilos.css", "css/gatitos.css",
  "js/app.js", "js/nucleo.js", "js/registros.js", "js/archivos.js", "js/mapas.js",
  "js/vendor/pdf.min.mjs", "js/vendor/pdf.worker.min.mjs",
  "js/comun/sync.js", "js/comun/crypto.js", "js/comun/github.js", "js/comun/merge.js",
  "js/comun/store.js", "js/comun/errors.js", "js/comun/documento.js",
  "manifest.webmanifest", "img/icono.svg", "img/icono-192.png",
  "img/gatos/bolsa-sticker.webp", "img/gatos/frasco-sticker.webp",
];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ARCHIVOS)).then(() => self.skipWaiting()));
});

// Todas tus apps comparten el mismo origen (airktcher27.github.io): solo se borran las cachés viejas de ESTA app.
self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE && k !== FUENTES && k.startsWith("viaje-")).map((k) => caches.delete(k)))).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET") return;
  // Letras de Google Fonts: se guardan la primera vez para que el estilo se vea igual sin internet.
  if (url.hostname === "fonts.googleapis.com" || url.hostname === "fonts.gstatic.com") {
    e.respondWith(
      caches.open(FUENTES).then(async (c) => {
        const guardada = await c.match(e.request);
        const red = fetch(e.request).then((r) => { if (r.ok || r.type === "opaque") c.put(e.request, r.clone()); return r; }).catch(() => guardada);
        return guardada || red;
      })
    );
    return;
  }
  if (url.origin !== location.origin) return; // GitHub y tasas de cambio: nunca se guardan aquí
  e.respondWith(
    fetch(e.request.url, { cache: "no-cache" })
      .then((r) => {
        const copia = r.clone();
        if (r.ok) caches.open(CACHE).then((c) => c.put(e.request, copia));
        return r;
      })
      .catch(() => caches.match(e.request, { ignoreSearch: true }).then((r) => r || caches.match("index.html")))
  );
});
