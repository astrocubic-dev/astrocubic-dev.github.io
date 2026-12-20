const key = "cut-the-sky-arc-v29",
  files = ["../arcade/replay.css?v=29","../arcade/replay.js?v=29","../arcade/cinema/guide.css?v=29","../arcade/cinema/guide.js?v=29","./cues.js?v=26","./cinema.mp3?v=26","../arcade/cinema/sound.js?v=26","../arcade/growth.js?v=18",
    "./",
    "../arcade/cinema/style.css?v=12", "../arcade/cinema/game.js?v=29", "../arcade/worlds.webp", "../arcade/display.js?v=12",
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
self.onfetch = (e) => {
  const url = new URL(e.request.url);
  if (e.request.mode === "navigate") url.search = "";
  if (files.some((f) => new URL(f, location.href).href === url.href))
    e.respondWith(
      fetch(e.request).catch(() =>
        caches.open(key).then((c) => c.match(url.href)),
      ),
    );
};

importScripts("../arcade/cinema/cache.js?v=12");
cacheCinema(key, ['space', 'cut-the-sky', 'pieces']);
