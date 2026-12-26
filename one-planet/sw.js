const name = "one-planet-v5",
  files = [
    "./",
    "./flight.js?v=3",
    "./flight.css?v=5",
    "./globe.js?v=5",
    "./delta.mjs?v=5",
    "./three.mjs",
    "./valley.webp",
    "../legacy/app.js?v=1",
    "../legacy/design.css?v=1",
    "../arcade/cinema/space.webp",
    "../arcade/cinema/drop.webp",
  ];
self.oninstall = (e) =>
  e.waitUntil(
    caches
      .open(name)
      .then((c) => c.addAll(files))
      .then(() => self.skipWaiting()),
  );
self.onactivate = (e) => e.waitUntil(clients.claim());
self.onfetch = (e) => {
  if (
    e.request.method === "GET" &&
    new URL(e.request.url).origin === location.origin
  )
    e.respondWith(
      fetch(e.request).catch(() =>
        caches
          .open(name)
          .then((c) =>
            c.match(e.request.mode === "navigate" ? "./" : e.request),
          ),
      ),
    );
};
