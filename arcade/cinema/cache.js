// The owning worker supplies its own cache and a fixed list of optional artwork.
function cacheCinema(key, names) {
  const urls = names.map(
    (name) =>
      new URL("../arcade/cinema/" + name + ".webp", self.registration.scope)
        .href,
  );
  async function get(url) {
    const cache = await caches.open(key);
    const stored = await cache.match(url);
    if (stored) return stored;
    const response = await fetch(url);
    if (response.ok) await cache.put(url, response.clone()).catch(() => {});
    return response;
  }
  self.addEventListener("fetch", (event) => {
    if (event.request.method === "GET" && urls.includes(event.request.url))
      event.respondWith(get(event.request.url));
  });
  self.addEventListener("message", (event) => {
    if (event.data === "cache-cinema")
      event.waitUntil(Promise.allSettled(urls.map(get)));
  });
}
