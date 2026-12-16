import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig, type Plugin } from 'vite'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const REPOS_ROOT = path.resolve(__dirname, '../repos')

const PUBLIC_ROOT = path.resolve(__dirname, 'public')

const MIME_TYPES: Record<string, string> = {
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.wav': 'audio/wav',
  '.mp3': 'audio/mpeg',
  '.ogg': 'audio/ogg',
  '.txt': 'text/plain; charset=utf-8',
  '.atlas': 'text/plain; charset=utf-8',
  '.bytes': 'application/octet-stream',
  '.skel': 'application/octet-stream',
}

type Mount = {
  prefix: string
  roots: string[]
}

const ASSET_MOUNTS: Mount[] = [
  {
    prefix: '/assets/',
    roots: [path.resolve(PUBLIC_ROOT, 'assets')],
  },
  {
    prefix: '/vfx/',
    roots: [path.resolve(REPOS_ROOT, 'axie-origins-asset-kit/web-vfx/public/vfx')],
  },
  {
    prefix: '/sfx/',
    roots: [
      path.resolve(REPOS_ROOT, 'axie-origins-asset-kit/web-vfx/public/sfx'),
      path.resolve(REPOS_ROOT, 'axie-origins-asset-kit/Assets/OriginsKit/Audio'),
    ],
  },
  {
    prefix: '/catalogs/',
    roots: [path.resolve(REPOS_ROOT, 'axie-origins-asset-kit/Assets/OriginsKit/Catalogs')],
  },
  {
    prefix: '/backgrounds/',
    roots: [
      path.resolve(PUBLIC_ROOT, 'assets/backgrounds'),
      path.resolve(REPOS_ROOT, 'axie-origins-asset-kit/Assets/OriginsKit/PvE/Backgrounds'),
    ],
  },
  {
    prefix: '/fonts/',
    roots: [path.resolve(PUBLIC_ROOT, 'fonts')],
  },
  {
    prefix: '/icons/',
    roots: [path.resolve(PUBLIC_ROOT, 'icons')],
  },
  {
    prefix: '/ui/',
    roots: [path.resolve(PUBLIC_ROOT, 'ui')],
  },
  {
    prefix: '/axie-atlas/',
    roots: [path.resolve(REPOS_ROOT, 'cc-axie-gtk2d/assets/axie-mixer/material/atlas-single')],
  },
  {
    prefix: '/pve-ui/',
    roots: [path.resolve(REPOS_ROOT, 'axie-origins-asset-kit/Assets/OriginsKit/PvE/UI')],
  },
  {
    prefix: '/pve-cards/',
    roots: [path.resolve(REPOS_ROOT, 'axie-origins-asset-kit/Assets/OriginsKit/PvE/Cards')],
  },
  {
    prefix: '/status-icons/',
    roots: [path.resolve(REPOS_ROOT, 'axie-origins-asset-kit/Assets/OriginsKit/Textures/StatusIcons')],
  },
  {
    prefix: '/battle-ui/',
    roots: [path.resolve(REPOS_ROOT, 'axie-origins-asset-kit/Assets/OriginsKit/BattleUI')],
  },
  {
    prefix: '/music/',
    roots: [path.resolve(REPOS_ROOT, 'axie-origins-asset-kit/Assets/OriginsKit/PvE/Music')],
  },
  {
    prefix: '/chimeras/',
    roots: [
      path.resolve(PUBLIC_ROOT, 'assets/pve/chimeras'),
      path.resolve(REPOS_ROOT, 'axie-origins-asset-kit/Assets/OriginsKit/PvE/Chimeras'),
    ],
  },
  {
    prefix: '/pve-intents/',
    roots: [
      path.resolve(PUBLIC_ROOT, 'assets/pve/intents'),
      path.resolve(REPOS_ROOT, 'axie-origins-asset-kit/Assets/OriginsKit/PvE/Intents'),
    ],
  },
  {
    prefix: '/pve-portraits/',
    roots: [
      path.resolve(PUBLIC_ROOT, 'assets/pve/portraits'),
      path.resolve(REPOS_ROOT, 'axie-origins-asset-kit/Assets/OriginsKit/PvE/Avatars/portraits'),
    ],
  },
  {
    prefix: '/summoners/',
    roots: [
      path.resolve(PUBLIC_ROOT, 'assets/summoners'),
      path.resolve(REPOS_ROOT, 'axie-origins-asset-kit/Assets/OriginsKit/Summoners'),
    ],
  },
  {
    prefix: '/starters/',
    roots: [
      path.resolve(PUBLIC_ROOT, 'assets/starters'),
      path.resolve(REPOS_ROOT, 'axie-origins-asset-kit/Assets/OriginsKit/PvE/Starters'),
    ],
  },
]

function resolveMountedFile(urlPath: string): string | null {
  const cleanUrl = urlPath.split('?')[0]
  if (
    cleanUrl === '/sw.js' ||
    cleanUrl === '/manifest.webmanifest' ||
    cleanUrl === '/asset-manifest.json'
  ) {
    const pubFile = path.resolve(PUBLIC_ROOT, cleanUrl.slice(1))
    if (fs.existsSync(pubFile) && fs.statSync(pubFile).isFile()) return pubFile
  }
  for (const mount of ASSET_MOUNTS) {
    if (!cleanUrl.startsWith(mount.prefix)) continue
    let rel: string
    try {
      rel = decodeURIComponent(cleanUrl.slice(mount.prefix.length))
    } catch {
      return null
    }
    if (!rel || rel.includes('\0')) continue
    for (const root of mount.roots) {
      const resolved = path.resolve(root, rel)
      if (!resolved.startsWith(root + path.sep) && resolved !== root) continue
      if (fs.existsSync(resolved) && fs.statSync(resolved).isFile()) {
        return resolved
      }
    }
  }
  return null
}

function attachAssetMiddleware(middlewares: { use: (fn: (req: any, res: any, next: () => void) => void) => void }) {
  middlewares.use((req, res, next) => {
    if (!req.url || (req.method !== 'GET' && req.method !== 'HEAD')) {
      next()
      return
    }
    const filePath = resolveMountedFile(req.url)
    if (!filePath) {
      next()
      return
    }
    const ext = path.extname(filePath).toLowerCase()
    res.setHeader('Content-Type', MIME_TYPES[ext] || 'application/octet-stream')
    res.setHeader('Cache-Control', 'public, max-age=3600')
    if (req.method === 'HEAD') {
      res.statusCode = 200
      res.end()
      return
    }
    fs.createReadStream(filePath).pipe(res)
  })
}

function offlineReposAssetsPlugin(): Plugin {
  return {
    name: 'offline-repos-assets',
    configureServer(server) {
      attachAssetMiddleware(server.middlewares)
    },
    configurePreviewServer(server) {
      attachAssetMiddleware(server.middlewares)
    },
  }
}

export default defineConfig({
  plugins: [offlineReposAssetsPlugin()],
  build: {
    copyPublicDir: false,
  },
  server: {
    host: true,
    port: 5178,
    strictPort: true,
  },
  define: {
    global: 'globalThis',
  },
  optimizeDeps: {
    include: ['buffer', '@axieinfinity/mixer', 'pixi.js', 'pixi-spine'],
  },
})
