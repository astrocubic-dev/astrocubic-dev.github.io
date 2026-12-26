const name = "one-planet-v4",
  files = [
    "./",
    "./flight.js?v=3",
    "./flight.css?v=4",
    "./globe.js?v=4",
    "./delta.mjs?v=4",
    "./three.mjs",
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
