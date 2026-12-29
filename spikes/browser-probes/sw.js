const CACHE_NAME = "pte-phase0-spikes-shell-v2";
const CORE_FILES = ["./", "./index.html", "./styles.css", "./app.js", "./spike-config.js", "./manifest.webmanifest"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(CORE_FILES.map((path) => new URL(path, self.registration.scope).href)))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((names) => Promise.all(names
        .filter((name) => name === "pte-phase0-spikes-v1" ||
          (name.startsWith("pte-phase0-spikes-shell-") && name !== CACHE_NAME))
        .map((name) => caches.delete(name))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  const requestUrl = new URL(request.url);
  const scopeUrl = new URL(self.registration.scope);
  if (request.method !== "GET" || requestUrl.origin !== scopeUrl.origin ||
      !requestUrl.pathname.startsWith(scopeUrl.pathname)) return;

  event.respondWith(
    caches.open(CACHE_NAME).then((cache) => cache.match(request)).then((cached) => {
      if (cached) return cached;
      if (request.mode === "navigate") {
        return caches.open(CACHE_NAME)
          .then((cache) => cache.match(new URL("./index.html", self.registration.scope).href));
      }
      return fetch(request);
    })
  );
});
