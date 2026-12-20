"use strict";

const prefix = "ascii-drop-offline-";
const cacheName = prefix + "v33";
const shell = new URL("./index.html", self.registration.scope).href;
const files = ["../arcade/replay.css?v=29","../arcade/replay.js?v=29","../arcade/cinema/guide.css?v=29","../arcade/cinema/guide.js?v=29","./cues.js?v=26","./cinema.mp3?v=26","../arcade/cinema/sound.js?v=26","../arcade/growth.js?v=18","./index.html", "./manifest.webmanifest", "./records.js?v=20", "./sky.js?v=23", "../arcade/cinema/style.css?v=15", "../arcade/cinema/game.js?v=18", "../arcade/worlds.webp", "../arcade/display.js?v=12", "../arcade/display.css?v=9", "./arena.css?v=21", "./orbit.js?v=17", "./icon-192.png", "./icon-512.png"]
  .map(path => new URL(path, self.registration.scope).href);

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    await cache.addAll(files.map(file => new Request(file, { cache: "reload" })));
  })());
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith(prefix) && key !== cacheName)
      .map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", event => {
  const { request } = event;
  if (request.method !== "GET" || (!request.url.startsWith(self.registration.scope) && !files.includes(request.url))) return;

  if (request.mode === "navigate") {
    const url = new URL(request.url);
    const scope = new URL(self.registration.scope);
    if (url.pathname !== scope.pathname && url.pathname !== new URL(shell).pathname) return;
    event.respondWith((async () => {
      const cache = await caches.open(cacheName);
      try {
        const response = await fetch(request);
        if (response.ok) {
          try {
            await cache.put(shell, response.clone());
          } catch {
            // A full cache should not prevent online play.
          }
          return response;
        }
        return (await cache.match(shell)) ?? response;
      } catch {
        return (await cache.match(shell)) ?? Response.error();
      }
    })());
  } else if (files.includes(request.url)) {
    event.respondWith((async () => {
      const cache = await caches.open(cacheName);
      return (await cache.match(request)) ?? fetch(request);
    })());
  }
});

importScripts("../arcade/cinema/cache.js?v=12");
cacheCinema(cacheName, ['drop', 'ascii-drop', 'crystals']);
