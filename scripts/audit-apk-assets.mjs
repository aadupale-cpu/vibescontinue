#!/usr/bin/env node
/**
 * Audits every static image/audio URL in src/ and index.html against public/asset-manifest.json
 * (and verifies case-sensitive existence on disk) so zero broken images ship in the Capacitor APK.
 */
import fs from 'node:fs'
import path from 'node:path'

const ROOT = process.cwd()
const MANIFEST_PATH = path.join(ROOT, 'public', 'asset-manifest.json')
if (!fs.existsSync(MANIFEST_PATH)) {
  console.error('[FAIL] Missing public/asset-manifest.json — run npm run prepare:assets first.')
  process.exit(1)
}

const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf-8'))
const manifestUrls = new Set(manifest.files.map((f) => f.url))
const manifestLower = new Map(manifest.files.map((f) => [f.url.toLowerCase(), f.url]))

const PREFIX_MAP = [
  ['/axie-atlas/', '/assets/axie-mixer/atlas-single/'],
  ['/pve-ui/', '/assets/pve/ui/'],
  ['/pve-cards/', '/assets/pve/cards/'],
  ['/pve-intents/', '/assets/pve/intents/'],
  ['/pve-portraits/', '/assets/pve/portraits/'],
  ['/chimeras/', '/assets/pve/chimeras/'],
  ['/vfx/', '/assets/vfx/'],
  ['/sfx/', '/assets/sfx/'],
  ['/catalogs/', '/assets/catalogs/'],
  ['/backgrounds/', '/assets/backgrounds/'],
  ['/music/', '/assets/music/'],
  ['/battle-ui/', '/assets/battle-ui/'],
  ['/status-icons/', '/assets/status-icons/'],
  ['/starters/', '/assets/starters/'],
  ['/summoners/', '/assets/summoners/'],
  ['/pve/', '/assets/pve/'],
]

function normalize(u) {
  if (u.startsWith('/assets/')) return u
  for (const [from, to] of PREFIX_MAP) {
    if (u.startsWith(from)) return to + u.slice(from.length)
  }
  return u
}

function walk(dir, out = []) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name)
    if (ent.isDirectory()) walk(full, out)
    else if (/\.(ts|tsx|js|mjs|css|html)$/i.test(ent.name)) out.push(full)
  }
  return out
}

const files = [...walk(path.join(ROOT, 'src')), path.join(ROOT, 'index.html')].filter((f) => fs.existsSync(f))
const issues = []

for (const file of files) {
  const rel = path.relative(ROOT, file)
  const text = fs.readFileSync(file, 'utf-8')
  const isCss = file.endsWith('.css')
  const re = /(?:url\(["']?|["'`])(\/[a-zA-Z0-9_./-]+\.(?:png|jpg|jpeg|webp|svg|wav|mp3|ogg))(?=["')`])/g
  let m
  while ((m = re.exec(text)) !== null) {
    const raw = m[1]
    if (isCss && !raw.startsWith('/assets/')) {
      issues.push(`${rel}: CSS bypasses assetUrl() -> "${raw}" (use "${normalize(raw)}")`)
      continue
    }
    const norm = normalize(raw)
    if (!manifestUrls.has(norm)) {
      const ci = manifestLower.get(norm.toLowerCase())
      if (ci) {
        issues.push(`${rel}: CASE MISMATCH "${raw}" -> "${ci}"`)
      } else {
        issues.push(`${rel}: MISSING IN MANIFEST "${raw}" (normalized: "${norm}")`)
      }
    }
  }
}

if (issues.length === 0) {
  console.log(`[PASS] Audited ${files.length} source files against ${manifestUrls.size} manifest assets — 0 broken APK asset paths!`)
  process.exit(0)
} else {
  console.error(`[FAIL] Found ${issues.length} broken/unsafe APK asset path(s):`)
  for (const i of issues) console.error('  -', i)
  process.exit(1)
}
