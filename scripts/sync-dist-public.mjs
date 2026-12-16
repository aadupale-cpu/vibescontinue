#!/usr/bin/env node
/**
 * Copies all offline assets from public/ into dist/ (preserving Vite's dist/index.html
 * and dist/assets/index-*.{js,css}) and verifies every entry in dist/asset-manifest.json.
 */
import fs from 'node:fs'
import path from 'node:path'

const ROOT = process.cwd()
const PUBLIC_DIR = path.join(ROOT, 'public')
const DIST_DIR = path.join(ROOT, 'dist')

if (!fs.existsSync(DIST_DIR) || !fs.existsSync(path.join(DIST_DIR, 'index.html'))) {
  console.error('[FAIL] dist/index.html missing — run npm run build first.')
  process.exit(1)
}

let copied = 0
let skipped = 0

function syncDir(srcDir, dstDir) {
  fs.mkdirSync(dstDir, { recursive: true })
  for (const ent of fs.readdirSync(srcDir, { withFileTypes: true })) {
    const src = path.join(srcDir, ent.name)
    const dst = path.join(dstDir, ent.name)
    if (ent.isDirectory()) {
      syncDir(src, dst)
    } else if (ent.isFile()) {
      const sStat = fs.statSync(src)
      if (fs.existsSync(dst)) {
        const dStat = fs.statSync(dst)
        if (dStat.size === sStat.size) {
          skipped++
          continue
        }
      }
      fs.copyFileSync(src, dst)
      copied++
    }
  }
}

syncDir(PUBLIC_DIR, DIST_DIR)

const manifestPath = path.join(DIST_DIR, 'asset-manifest.json')
const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf-8'))
const missing = []
for (const entry of manifest.files) {
  const rel = entry.url.startsWith('/') ? entry.url.slice(1) : entry.url
  if (!fs.existsSync(path.join(DIST_DIR, rel))) {
    missing.push(entry.url)
  }
}

if (missing.length > 0) {
  console.error(`[FAIL] ${missing.length} manifest asset(s) missing in dist/:`, missing.slice(0, 10))
  process.exit(1)
}

console.log(`[sync-dist-public] PASS — copied ${copied}, unchanged ${skipped}, verified all ${manifest.files.length} manifest assets in dist/.`)
