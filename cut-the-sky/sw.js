const key = "cut-the-sky-arc-v6",
  files = [
    "./",
    "../arcade/display.js?v=6",
    "../arcade/display.css?v=6",
    "./index.html",
    "./icon.svg",
    "./icon-192.png",
    "./icon-512.png",
    "./manifest.webmanifest",
    "../arcade/style.css?v=6",
    "../arcade/art.js?v=6",
    "../arcade/rules.js?v=6",
    "../arcade/lesson.js?v=6",
    "../arcade/play.js?v=6",
  ];
self.oninstall = (e) =>
  e.waitUntil(
    caches
      .open(key)
      .then((c) => c.addAll(files))
      .then(() => self.skipWaiting()),
  );
self.onactivate = (e) => e.waitUntil(clients.claim());
self.onfetch = (e) => {
  if (files.some((f) => new URL(f, location.href).href === e.request.url))
    e.respondWith(
      fetch(e.request).catch(() =>
        caches.open(key).then((c) => c.match(e.request)),
      ),
    );
};
