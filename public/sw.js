const CACHE_NAME = 'axie-origins-v1'

self.addEventListener('install', (event) => {
  event.waitUntil(self.skipWaiting())
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys()
      await Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
      await self.clients.claim()
    })(),
  )
})

self.addEventListener('fetch', (event) => {
  const req = event.request
  if (req.method !== 'GET') return
  const url = new URL(req.url)
  if (url.origin !== self.location.origin) return

  // Cache-First for /assets/ (VFX, SFX, Music, Backgrounds, Cards, Mixer)
  if (url.pathname.includes('/assets/') || url.pathname.endsWith('/asset-manifest.json')) {
    event.respondWith(
      (async () => {
        const cache = await caches.open(CACHE_NAME)
        const cached = await cache.match(req)
        if (cached) return cached
        const fresh = await fetch(req)
        if (fresh && fresh.ok) {
          await cache.put(req, fresh.clone())
        }
        return fresh
      })(),
    )
    return
  }

  // Network-First for app shell HTML/JS/CSS
  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE_NAME)
      try {
        const fresh = await fetch(req)
        if (fresh && fresh.ok) {
          await cache.put(req, fresh.clone())
        }
        return fresh
      } catch {
        const fallback = await cache.match(req)
        if (fallback) return fallback
        throw new Error('Offline and not cached')
      }
    })(),
  )
})
