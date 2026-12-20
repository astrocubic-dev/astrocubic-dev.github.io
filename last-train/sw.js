const key = "last-train-arc-v29",
  files = ["../arcade/replay.css?v=29","../arcade/replay.js?v=29","./cues.js?v=28","./cinema.mp3?v=28","../arcade/cinema/sound.js?v=28","./demonstration.js?v=25","./ticket.js?v=24","./ticket.css?v=25","./depot.js?v=23","./depot.css?v=23","./engines.webp","./hangar.webp","./depot.webp","./town.webp","./cabs.webp","./cab.js?v=26", "../arcade/growth.js?v=18", "./journey.js?v=23", "./journey.css?v=20",
    "./",
    "../arcade/cinema/style.css?v=12", "../arcade/cinema/game.js?v=23", "../arcade/worlds.webp", "../arcade/display.js?v=12",
    "../arcade/display.css?v=9",
    "./index.html",
    "./icon.svg",
    "./icon-192.png",
    "./icon-512.png",
    "./manifest.webmanifest",
    "../arcade/style.css?v=7",
    "../arcade/art.js?v=7",
    "../arcade/rules.js?v=23",
    "../arcade/lesson.js?v=25",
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
cacheCinema(key, ['cab', 'train', 'last-train', 'pieces', 'rolling-stock', 'fleet', 'aurora', 'dusk']);
