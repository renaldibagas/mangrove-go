// Save each successful response separately so a dropped connection costs at most one batch.
async function fill(name, paths, report) {
  const cache = await caches.open(name);
  const saved = new Set(
    (await cache.keys()).map((req) => new URL(req.url).pathname),
  );
  const missing = paths.filter((path) => !saved.has(path));
  let done = paths.length - missing.length;
  await report(done);
  for (let i = 0; i < missing.length; i += 4) {
    const batch = await Promise.allSettled(
      missing.slice(i, i + 4).map(async (path) => {
        // Pages redirects /index.html to the canonical root.
        const response = await fetch(path === '/index.html' ? '/' : path, {
          cache: "no-cache",
          signal: AbortSignal.timeout(30000),
        });
        if (response.status !== 200) throw Error(path);
        if (name === audioVersion) {
          const bytes = await response.clone().arrayBuffer();
          const view = new DataView(bytes);
          const id = view.getUint32(0, true),
            en = view.getUint32(4, true);
          if (!id || !en || bytes.byteLength !== 8 + id + en) throw Error(path);
        }
        await cache.put(path, response);
        done++;
      }),
    );
    await report(done);
    const failure = batch.find((result) => result.status === "rejected");
    if (failure) throw failure.reason;
  }
}
async function notify(state) {
  const clients = await self.clients.matchAll({
    includeUncontrolled: true,
    type: "window",
  });
  for (const client of clients)
    client.postMessage({
      type: "offline-pack",
      build,
      total: files.length + audio.length,
      ...state,
    });
}
function guideProgress(done) {
  return notify({ done });
}
self.addEventListener("install", (event) =>
  event.waitUntil(
    fill(version, files, guideProgress)
      .then(() => self.skipWaiting())
      .catch(async (error) => {
        await notify({ error: true });
        throw error;
      }),
  ),
);
let download;
function prepare() {
  return (download ??= (async () => {
    try {
      await fill(version, files, guideProgress);
      await fill(audioVersion, audio, (n) =>
        notify({ done: files.length + n, ready: n === audio.length }),
      );
      await caches.delete("wonorejo-narration-1");
    } catch {
      await notify({ error: true });
    } finally {
      download = null;
    }
  })());
}
self.addEventListener("message", (event) => {
  if (event.data === "prepare") event.waitUntil(prepare());
});
self.addEventListener("activate", (event) =>
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys())
        if (key.startsWith("mgo-") && key !== version && key !== audioVersion)
          await caches.delete(key);
      await self.clients.claim();
      // Pages from the optional-download release never send a prepare message.
      if (await caches.has("wonorejo-narration-1")) await prepare();
    })(),
  ),
);
self.addEventListener("fetch", (event) => {
  const req = event.request,
    url = new URL(req.url);
  if (
    req.method !== "GET" ||
    url.origin !== location.origin ||
    url.pathname.startsWith("/api/") ||
    (req.mode === 'navigate' && url.pathname !== '/')
  )
    return;
  event.respondWith(
    (async () => {
      const cache = await caches.open(
        audio.includes(url.pathname) ? audioVersion : version,
      );
      const cached = await cache.match(
        req.mode === "navigate" ? "/index.html" : req,
      );
      if (!cached) return fetch(req);
      return cached;
    })(),
  );
});
