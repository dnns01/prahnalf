// Keeps the app itself available offline. The schedule is stored by the page.
// Raise this version for every release, together with the one shown in the settings.
const CACHE = 'fahrplan-app-v0.40.0';
const FILES = ['./', 'manifest.webmanifest', 'prahnalf-192.png', 'prahnalf-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  // Other pages can share this address, so only remove this app's own old caches.
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('fahrplan-app-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// Try the network first so updates arrive, but give up quickly on bad congress wifi.
async function page(request) {
  const cache = await caches.open(CACHE);
  try {
    const res = await fetch(request, { cache: 'no-cache', signal: AbortSignal.timeout(3000) });
    if (res.ok) { await cache.put('./', res.clone()); return res; }
  } catch { /* offline or too slow */ }
  return (await cache.match('./')) || Response.error();
}

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  if (e.request.mode === 'navigate') e.respondWith(page(e.request));
  else e.respondWith(caches.open(CACHE).then(c => c.match(e.request)).then(hit => hit || fetch(e.request)));
});
