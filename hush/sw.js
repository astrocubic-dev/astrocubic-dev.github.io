const key = "hush-arc-v29",
  files = ["../arcade/replay.css?v=29","../arcade/replay.js?v=29","../arcade/cinema/guide.css?v=29","../arcade/cinema/guide.js?v=29","./cues.js?v=27","./cinema.mp3?v=27","../arcade/cinema/sound.js?v=27","../arcade/growth.js?v=18",
    "./",
    "./valley.js?v=18",
    "./hands.js?v=18", "./motion.js?v=26",
    "./cinema.js?v=18",
    "./cinema.css?v=11",
    "../arcade/worlds.webp",
    "../arcade/display.js?v=18",
    "../arcade/display.css?v=9",
    "./index.html",
    "./icon.svg",
    "./icon-192.png",
    "./icon-512.png",
    "./manifest.webmanifest",
    "../arcade/style.css?v=7",
    "../arcade/art.js?v=7",
    "../arcade/rules.js?v=7",
    "../arcade/lesson.js?v=29",
    "../arcade/play.js?v=29",
  ];
self.oninstall = (e) =>
  e.waitUntil(
    caches
      .open(key)
      .then((c) => c.addAll(files))
      .then(() => self.skipWaiting()),
  );
self.onactivate = (e) => e.waitUntil(clients.claim());
const artFiles = ["stride0.webp","stride1.webp","stride2.webp","stride3.webp","explorer.webp", "actors.webp", "ruins.webp", "moon.webp"];
self.onmessage = (e) => {
  if (e.data === "cache-cinema")
    e.waitUntil(
      caches
        .open(key)
        .then((cache) => cache.addAll(artFiles))
        .catch(() => {}),
    );
};
self.onfetch = (e) => {
  if (
    artFiles.some((name) => new URL(name, location.href).href === e.request.url)
  ) {
    e.respondWith(
      (async () => {
        const cache = await caches.open(key);
        const hit = await cache.match(e.request);
        if (hit) return hit;
        const response = await fetch(e.request);
        if (response.ok)
          await cache.put(e.request, response.clone()).catch(() => {});
        return response;
      })(),
    );
    return;
  }
  const url = new URL(e.request.url);
  if (e.request.mode === "navigate") url.search = "";
  if (files.some((f) => new URL(f, location.href).href === url.href))
    e.respondWith(
      fetch(e.request).catch(() =>
        caches.open(key).then((c) => c.match(url.href)),
      ),
    );
};
