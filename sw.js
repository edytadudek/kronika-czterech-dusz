/* Service worker: zapisuje aplikację w telefonie, żeby otwierała się bez internetu.
   Przy każdej zmianie plików aplikacji podnieś numer w VERSION. */
const VERSION = "kronika-1.0.3";
const FB = "https://www.gstatic.com/firebasejs/10.12.2/";
const CORE = [
  "./", "./index.html", "./style.css", "./app.js", "./firebase-config.js", "./manifest.webmanifest", "./postacie.json",
  "./icon-192.png", "./icon-512.png", "./maskable-512.png", "./apple-touch-icon.png",
];
const LIBS = [FB + "firebase-app.js", FB + "firebase-firestore.js", FB + "firebase-auth.js"];

self.addEventListener("install", (e) => {
  e.waitUntil((async () => {
    const c = await caches.open(VERSION);
    await c.addAll(CORE.map(u => new Request(u, { cache: "reload" })));
    await Promise.all(LIBS.map(u => c.add(new Request(u, { mode: "cors" })).catch(() => {})));
    self.skipWaiting();
  })());
});

self.addEventListener("activate", (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== VERSION) await caches.delete(k);
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  // Pliki aplikacji: najpierw sieć (świeża wersja), bez sieci kopia z telefonu.
  if (url.origin === location.origin) {
    e.respondWith((async () => {
      const c = await caches.open(VERSION);
      try {
        // no-cache: zawsze pytaj serwer o świeżą wersję (GitHub każe przeglądarce trzymać pliki 10 minut).
        const res = await fetch(req.url, { cache: "no-cache", credentials: "same-origin" });
        if (res.ok) c.put(req, res.clone());
        return res;
      } catch {
        return (await c.match(req, { ignoreSearch: true })) || (req.mode === "navigate" ? await c.match("./index.html") : Response.error());
      }
    })());
    return;
  }

  // Biblioteka Firebase i czcionki: najpierw kopia z telefonu, a w tle odświeżenie.
  if (url.href.startsWith(FB) || url.host === "fonts.googleapis.com" || url.host === "fonts.gstatic.com") {
    e.respondWith((async () => {
      const c = await caches.open(VERSION);
      const hit = await c.match(req);
      const net = fetch(req).then(res => { if (res.ok || res.type === "opaque") c.put(req, res.clone()); return res; }).catch(() => null);
      return hit || (await net) || Response.error();
    })());
  }
  // Pozostałe zapytania (baza Firebase, logowanie) idą normalnie do sieci — Firebase sam obsługuje brak internetu.
});
