const SHELL = 'pp-shell-v3'
const TILES = 'pp-tiles-v2'
let puts = 0

self.addEventListener('install', (e) => {
  self.skipWaiting()
  e.waitUntil(caches.open(SHELL).then((c) => c.addAll(['./', './index.html', './manifest.webmanifest']).catch(() => {})))
})
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== SHELL && k !== TILES).map((k) => caches.delete(k)))).then(() => self.clients.claim())
  )
})

async function trim() {
  const c = await caches.open(TILES)
  const keys = await c.keys()
  if (keys.length > 4000) for (const k of keys.slice(0, keys.length - 4000)) await c.delete(k)
}

self.addEventListener('fetch', (e) => {
  const req = e.request
  if (req.method !== 'GET') return
  const url = new URL(req.url)
  if (url.hostname.endsWith('tile.openstreetmap.org')) {
    e.respondWith(
      caches.open(TILES).then(async (c) => {
        const hit = await c.match(req)
        if (hit) return hit
        try {
          const res = await fetch(req)
          if (res.ok || res.type === 'opaque') {
            c.put(req, res.clone())
            if (++puts % 100 === 0) trim()
          }
          return res
        } catch (err) {
          return new Response('', { status: 504 })
        }
      })
    )
    return
  }
  if (url.origin === self.location.origin) {
    e.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) { const copy = res.clone(); caches.open(SHELL).then((c) => c.put(req, copy)) }
          return res
        })
        .catch(() => caches.match(req).then((r) => r || caches.match('./index.html')))
    )
  }
})
