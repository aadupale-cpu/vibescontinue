export interface ManifestEntry {
  url: string
  bytes: number
  category: string
}

export interface AssetManifest {
  version: string
  totalBytes: number
  fileCount: number
  files: ManifestEntry[]
}

const IDB_NAME = 'axie-origins-idb-v1'
const IDB_STORE = 'blobs'
const CACHE_NAME = 'axie-origins-v1'
const BATCH_SIZE = 6

const blobUrlMap = new Map<string, string>()

function normalizeToAssetUrl(path: string): string {
  if (
    !path ||
    path.startsWith('blob:') ||
    path.startsWith('data:') ||
    path.startsWith('http://') ||
    path.startsWith('https://')
  ) {
    return path
  }
  const clean = path.startsWith('/') ? path : `/${path}`
  if (clean.startsWith('/assets/')) return clean
  if (clean.startsWith('/axie-atlas/')) {
    return `/assets/axie-mixer/atlas-single/${clean.slice('/axie-atlas/'.length)}`
  }
  if (clean.startsWith('/pve-ui/')) return `/assets/pve/ui/${clean.slice('/pve-ui/'.length)}`
  if (clean.startsWith('/pve-cards/')) return `/assets/pve/cards/${clean.slice('/pve-cards/'.length)}`
  if (clean.startsWith('/pve-intents/')) return `/assets/pve/intents/${clean.slice('/pve-intents/'.length)}`
  if (clean.startsWith('/pve-portraits/')) return `/assets/pve/portraits/${clean.slice('/pve-portraits/'.length)}`
  if (clean.startsWith('/chimeras/')) return `/assets/pve/chimeras/${clean.slice('/chimeras/'.length)}`
  const prefixes = [
    '/vfx/',
    '/sfx/',
    '/catalogs/',
    '/backgrounds/',
    '/music/',
    '/battle-ui/',
    '/status-icons/',
    '/starters/',
    '/summoners/',
    '/pve/',
    '/axie-part-cards/',
    '/axie-part-icon/',
    '/axie-class-icon/',
    '/mixer-v6/',
  ]
  for (const p of prefixes) {
    if (clean.startsWith(p)) return `/assets${clean}`
  }
  return clean
}

export function assetUrl(path: string): string {
  const norm = normalizeToAssetUrl(path)
  return blobUrlMap.get(norm) ?? norm
}

function formatMb(bytes: number): string {
  return (bytes / (1024 * 1024)).toFixed(1)
}

function openAssetDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null)
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(IDB_NAME, 1)
      req.onupgradeneeded = () => {
        const db = req.result
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE)
        }
      }
      req.onsuccess = () => resolve(req.result)
      req.onerror = () => resolve(null)
    } catch {
      resolve(null)
    }
  })
}

function idbGetAllKeys(db: IDBDatabase): Promise<Set<string>> {
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readonly')
      const req = tx.objectStore(IDB_STORE).getAllKeys()
      req.onsuccess = () => resolve(new Set((req.result as string[]) || []))
      req.onerror = () => resolve(new Set())
    } catch {
      resolve(new Set())
    }
  })
}

function idbGetBlob(db: IDBDatabase, key: string): Promise<Blob | null> {
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readonly')
      const req = tx.objectStore(IDB_STORE).get(key)
      req.onsuccess = () => resolve((req.result as Blob) || null)
      req.onerror = () => resolve(null)
    } catch {
      resolve(null)
    }
  })
}

function idbPutBlob(db: IDBDatabase, key: string, blob: Blob): Promise<void> {
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readwrite')
      tx.objectStore(IDB_STORE).put(blob, key)
      tx.oncomplete = () => resolve()
      tx.onerror = () => resolve()
    } catch {
      resolve()
    }
  })
}

async function registerServiceWorker() {
  if (!('serviceWorker' in navigator)) return
  try {
    await navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`)
  } catch {
    /* SW unavailable on plain http:// LAN IPs; IndexedDB handles persistence */
  }
}

async function predecodeCriticalImages(urls: string[]) {
  const targets = urls.filter((u) => /\.(png|jpg|jpeg|webp)$/i.test(u)).slice(0, 64)
  await Promise.all(
    targets.map(async (orig) => {
      const src = assetUrl(orig)
      try {
        const img = new Image()
        img.src = src
        if (typeof img.decode === 'function') {
          await img.decode()
        }
      } catch {
        /* ignore single decode failure */
      }
    }),
  )
}

export async function preloadGameAssets(mountRoot: HTMLElement): Promise<void> {
  void registerServiceWorker()
  try {
    await navigator.storage?.persist?.()
  } catch {
    /* ignore */
  }

  let manifest: AssetManifest | null = null
  try {
    const res = await fetch(`${import.meta.env.BASE_URL}asset-manifest.json`)
    if (res.ok) manifest = (await res.json()) as AssetManifest
  } catch {
    return
  }
  if (!manifest || manifest.files.length === 0) return

  const db = await openAssetDb()
  const cache = typeof caches !== 'undefined' ? await caches.open(CACHE_NAME).catch(() => null) : null
  const existingKeys = db ? await idbGetAllKeys(db) : new Set<string>()

  const totalBytes = Math.max(1, manifest.totalBytes)
  let loadedBytes = 0
  const missing: ManifestEntry[] = []

  // Hydrate Blob URLs from IndexedDB for all already-stored assets
  if (db && existingKeys.size > 0) {
    const cachedEntries = manifest.files.filter((f) => existingKeys.has(f.url))
    for (let i = 0; i < cachedEntries.length; i += 24) {
      const chunk = cachedEntries.slice(i, i + 24)
      await Promise.all(
        chunk.map(async (entry) => {
          const blob = await idbGetBlob(db, entry.url)
          if (blob) {
            blobUrlMap.set(entry.url, URL.createObjectURL(blob))
            loadedBytes += entry.bytes
          } else {
            missing.push(entry)
          }
        }),
      )
    }
    for (const entry of manifest.files) {
      if (!existingKeys.has(entry.url)) missing.push(entry)
    }
  } else {
    missing.push(...manifest.files)
  }

  const criticalPredecode = [
    '/assets/backgrounds/class/bg-plant.jpg',
    '/assets/backgrounds/class/bg-aquatic.jpg',
    '/assets/axie-mixer/atlas-single/axie-2d-v3-stuff.png',
    '/assets/axie-class-icon/aquatic.png',
    '/assets/axie-class-icon/beast.png',
    '/assets/axie-class-icon/hidden_1.png',
    '/assets/axie-class-icon/hidden_2.png',
    '/assets/axie-class-icon/hidden_3.png',
    '/assets/status-icons/rune_neutral_hybrid_1.png',
  ]

  if (missing.length === 0) {
    await predecodeCriticalImages(criticalPredecode)
    return
  }

  let skipped = false
  const overlay = document.createElement('div')
  overlay.className = 'boot-loader'
  overlay.innerHTML = `
    <div class="boot-frame">
      <h2>Axie Infinity: Origins</h2>
      <p class="boot-subtitle">Loading offline Lunacia assets into local storage…</p>
      <div class="boot-progress-track">
        <div id="boot-fill" class="boot-progress-fill"></div>
      </div>
      <div class="boot-stats">
        <span id="boot-mb">${formatMb(loadedBytes)} / ${formatMb(totalBytes)} MB</span>
        <span id="boot-pct">${Math.round((loadedBytes / totalBytes) * 100)}%</span>
      </div>
      <div id="boot-cat" class="boot-category">Preparing…</div>
      <div>
        <button id="boot-skip" type="button" class="wood-pill">Continue in Background</button>
      </div>
    </div>
  `
  mountRoot.appendChild(overlay)

  const fillEl = overlay.querySelector<HTMLElement>('#boot-fill')!
  const mbEl = overlay.querySelector<HTMLElement>('#boot-mb')!
  const pctEl = overlay.querySelector<HTMLElement>('#boot-pct')!
  const catEl = overlay.querySelector<HTMLElement>('#boot-cat')!
  const skipBtn = overlay.querySelector<HTMLButtonElement>('#boot-skip')!

  const updateUi = (category: string) => {
    const pct = Math.min(100, Math.round((loadedBytes / totalBytes) * 100))
    fillEl.style.width = `${pct}%`
    mbEl.textContent = `${formatMb(loadedBytes)} / ${formatMb(totalBytes)} MB`
    pctEl.textContent = `${pct}%`
    catEl.textContent = `Caching: ${category}`
  }

  const fetchAndStore = async (entry: ManifestEntry) => {
    try {
      const res = await fetch(entry.url)
      if (!res.ok) return
      const blob = await res.blob()
      blobUrlMap.set(entry.url, URL.createObjectURL(blob))
      if (db) await idbPutBlob(db, entry.url, blob)
      if (cache) {
        await cache.put(entry.url, new Response(blob, { headers: res.headers })).catch(() => {})
      }
    } catch {
      /* ignore transient fetch failure */
    }
  }

  const backgroundDrain = async (startIdx: number) => {
    for (let i = startIdx; i < missing.length; i += BATCH_SIZE) {
      await Promise.all(missing.slice(i, i + BATCH_SIZE).map(fetchAndStore))
    }
  }

  await new Promise<void>((resolve) => {
    skipBtn.addEventListener('click', () => {
      skipped = true
      overlay.remove()
      resolve()
    })

    ;(async () => {
      for (let i = 0; i < missing.length; i += BATCH_SIZE) {
        if (skipped) {
          void backgroundDrain(i)
          return
        }
        const batch = missing.slice(i, i + BATCH_SIZE)
        await Promise.all(
          batch.map(async (entry) => {
            await fetchAndStore(entry)
            loadedBytes += entry.bytes
          }),
        )
        if (!skipped) {
          updateUi(batch[batch.length - 1]?.category ?? 'assets')
        }
      }
      if (!skipped) {
        catEl.textContent = 'Decoding textures for instant render…'
        await predecodeCriticalImages(criticalPredecode)
        overlay.remove()
        resolve()
      }
    })()
  })
}
