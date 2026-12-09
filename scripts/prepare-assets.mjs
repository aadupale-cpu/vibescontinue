import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const PROJECT_ROOT = path.resolve(__dirname, '..')
const REPOS_ROOT = path.resolve(PROJECT_ROOT, '../repos')
const PUBLIC_DIR = path.resolve(PROJECT_ROOT, 'public')
const ASSETS_OUT = path.resolve(PUBLIC_DIR, 'assets')
const MANIFEST_PATH = path.resolve(PUBLIC_DIR, 'asset-manifest.json')

const VERIFY_ONLY = process.argv.includes('--verify-only')

const ALLOWED_EXTS = new Set([
  '.png',
  '.jpg',
  '.jpeg',
  '.webp',
  '.wav',
  '.mp3',
  '.ogg',
  '.json',
  '.txt',
  '.atlas',
  '.bytes',
  '.skel',
])

const COPY_JOBS = [
  {
    category: 'vfx',
    src: path.resolve(REPOS_ROOT, 'axie-origins-asset-kit/web-vfx/public/vfx'),
    dest: path.resolve(ASSETS_OUT, 'vfx'),
  },
  {
    category: 'sfx',
    src: path.resolve(REPOS_ROOT, 'axie-origins-asset-kit/web-vfx/public/sfx'),
    dest: path.resolve(ASSETS_OUT, 'sfx'),
  },
  {
    category: 'sfx',
    src: path.resolve(REPOS_ROOT, 'axie-origins-asset-kit/Assets/OriginsKit/Audio'),
    dest: path.resolve(ASSETS_OUT, 'sfx'),
  },
  {
    category: 'catalogs',
    src: path.resolve(REPOS_ROOT, 'axie-origins-asset-kit/Assets/OriginsKit/Catalogs'),
    dest: path.resolve(ASSETS_OUT, 'catalogs'),
  },
  {
    category: 'backgrounds',
    src: path.resolve(REPOS_ROOT, 'axie-origins-asset-kit/Assets/OriginsKit/PvE/Backgrounds'),
    dest: path.resolve(ASSETS_OUT, 'backgrounds'),
  },
  {
    category: 'music',
    src: path.resolve(REPOS_ROOT, 'axie-origins-asset-kit/Assets/OriginsKit/PvE/Music'),
    dest: path.resolve(ASSETS_OUT, 'music'),
  },
  {
    category: 'battle-ui',
    src: path.resolve(REPOS_ROOT, 'axie-origins-asset-kit/Assets/OriginsKit/BattleUI'),
    dest: path.resolve(ASSETS_OUT, 'battle-ui'),
  },
  {
    category: 'status-icons',
    src: path.resolve(REPOS_ROOT, 'axie-origins-asset-kit/Assets/OriginsKit/Textures/StatusIcons'),
    dest: path.resolve(ASSETS_OUT, 'status-icons'),
  },
  {
    category: 'summoners',
    src: path.resolve(REPOS_ROOT, 'axie-origins-asset-kit/Assets/OriginsKit/Summoners'),
    dest: path.resolve(ASSETS_OUT, 'summoners'),
  },
  {
    category: 'starters',
    src: path.resolve(REPOS_ROOT, 'axie-origins-asset-kit/Assets/OriginsKit/PvE/Starters'),
    dest: path.resolve(ASSETS_OUT, 'starters'),
  },
  {
    category: 'pve-chimeras',
    src: path.resolve(REPOS_ROOT, 'axie-origins-asset-kit/Assets/OriginsKit/PvE/Chimeras'),
    dest: path.resolve(ASSETS_OUT, 'pve/chimeras'),
    skipDirs: ['machito', 'shilin'],
  },
  {
    category: 'pve-intents',
    src: path.resolve(REPOS_ROOT, 'axie-origins-asset-kit/Assets/OriginsKit/PvE/Intents'),
    dest: path.resolve(ASSETS_OUT, 'pve/intents'),
  },
  {
    category: 'pve-story',
    src: path.resolve(REPOS_ROOT, 'axie-origins-asset-kit/Assets/OriginsKit/PvE/Backgrounds/story'),
    dest: path.resolve(ASSETS_OUT, 'pve/story'),
  },
  {
    category: 'pve-ui',
    src: path.resolve(REPOS_ROOT, 'axie-origins-asset-kit/Assets/OriginsKit/PvE/UI'),
    dest: path.resolve(ASSETS_OUT, 'pve/ui'),
  },
  {
    category: 'pve-portraits',
    src: path.resolve(REPOS_ROOT, 'axie-origins-asset-kit/Assets/OriginsKit/PvE/Avatars/portraits'),
    dest: path.resolve(ASSETS_OUT, 'pve/portraits'),
  },
  {
    category: 'axie-mixer',
    src: path.resolve(REPOS_ROOT, 'cc-axie-gtk2d/assets/axie-mixer/material/atlas-single'),
    dest: path.resolve(ASSETS_OUT, 'axie-mixer/atlas-single'),
  },
  {
    category: 'axie-mixer',
    src: path.resolve(REPOS_ROOT, 'cc-axie-gtk2d/assets/axie-mixer/material/mixer-data'),
    dest: path.resolve(ASSETS_OUT, 'axie-mixer/mixer-data'),
  },
  {
    category: 'card-art',
    src: path.resolve(REPOS_ROOT, 'cc-axie-gtk2d/assets/axie-standard-assets/sprites/axie-part-cards'),
    dest: path.resolve(ASSETS_OUT, 'axie-part-cards'),
  },
  {
    category: 'class-icons',
    src: path.resolve(REPOS_ROOT, 'cc-axie-gtk2d/assets/axie-standard-assets/sprites/axie-class-icon'),
    dest: path.resolve(ASSETS_OUT, 'axie-class-icon'),
  },
  {
    category: 'part-icons',
    src: path.resolve(REPOS_ROOT, 'cc-axie-gtk2d/assets/axie-standard-assets/sprites/axie-part-icon'),
    dest: path.resolve(ASSETS_OUT, 'axie-part-icon'),
  },
]

function walkFiles(dir, skipDirs = []) {
  const results = []
  if (!fs.existsSync(dir)) return results
  const skipSet = new Set(skipDirs)
  const stack = [dir]
  while (stack.length > 0) {
    const cur = stack.pop()
    for (const entry of fs.readdirSync(cur, { withFileTypes: true })) {
      const full = path.join(cur, entry.name)
      if (entry.isDirectory()) {
        if (!skipSet.has(entry.name)) {
          stack.push(full)
        }
      } else if (entry.isFile()) {
        const ext = path.extname(entry.name).toLowerCase()
        if (ALLOWED_EXTS.has(ext) && !entry.name.endsWith('.meta')) {
          results.push(full)
        }
      }
    }
  }
  return results
}

async function cacheMixerV6Stage2Assets(manifestFiles) {
  const mixerDataDir = path.resolve(PROJECT_ROOT, 'node_modules/@axieinfinity/mixer/dist/data')
  const outDir = path.resolve(ASSETS_OUT, 'mixer-v6')
  fs.mkdirSync(outDir, { recursive: true })

  for (const dataFile of ['axie-2d-v3-stuff-genes.json', 'axie-2d-v3-stuff-variant.json']) {
    const src = path.resolve(mixerDataDir, dataFile)
    const dst = path.resolve(outDir, dataFile)
    if (fs.existsSync(src)) {
      if (!fs.existsSync(dst) || fs.statSync(src).size !== fs.statSync(dst).size) {
        fs.copyFileSync(src, dst)
      }
      manifestFiles.push({
        url: `/assets/mixer-v6/${dataFile}`,
        bytes: fs.statSync(dst).size,
        category: 'mixer-v6',
      })
    }
  }

  const genesPath = path.resolve(mixerDataDir, 'axie-2d-v3-stuff-genes.json')
  if (!fs.existsSync(genesPath)) return

  const genes = JSON.parse(fs.readFileSync(genesPath, 'utf8'))
  const relTargets = new Set()
  const singleFileSlots = new Set(['eyes', 'horn', 'mouth', 'back', 'tail'])
  for (const p of genes.items?.parts || []) {
    if (!singleFileSlots.has(p.partType)) continue
    for (const s2 of p.skinsLv2 || []) {
      if (s2 && s2.endsWith('-lv2')) {
        relTargets.add(`${s2}/${p.partType}.png`)
      }
    }
  }

  const targetList = Array.from(relTargets)
  const missingToFetch = targetList.filter((rel) => !fs.existsSync(path.resolve(outDir, rel)))
  let downloaded = 0
  let offlineSkipped = 0
  const BATCH = 12
  for (let i = 0; i < missingToFetch.length; i += BATCH) {
    const slice = missingToFetch.slice(i, i + BATCH)
    await Promise.all(
      slice.map(async (rel) => {
        const dest = path.resolve(outDir, rel)
        try {
          const res = await fetch(`https://axiecdn.axieinfinity.com/mixer-stuffs/v6/${rel}`, {
            signal: AbortSignal.timeout(2500),
          })
          if (res.ok) {
            const buf = Buffer.from(await res.arrayBuffer())
            if (buf.length > 0) {
              fs.mkdirSync(path.dirname(dest), { recursive: true })
              fs.writeFileSync(dest, buf)
              downloaded++
            }
          } else {
            offlineSkipped++
          }
        } catch {
          offlineSkipped++
        }
      }),
    )
    if (i === 0 && downloaded === 0 && offlineSkipped === slice.length) {
      break
    }
  }

  const walkPngs = (dir) => {
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, ent.name)
      if (ent.isDirectory()) walkPngs(full)
      else if (ent.name.endsWith('.png')) {
        const rel = path.relative(PUBLIC_DIR, full).split(path.sep).join('/')
        manifestFiles.push({
          url: `/${rel}`,
          bytes: fs.statSync(full).size,
          category: 'mixer-v6',
        })
      }
    }
  }
  walkPngs(outDir)
  console.log(
    `[prepare:assets] mixer-v6 Stage 2 cache: downloaded=${downloaded}, fallback-offline=${offlineSkipped > 0 ? 'local-v3-ready' : 'no'}`,
  )
}

async function copyFilteredAssets() {
  let copied = 0
  let skipped = 0
  const manifestFiles = []

  for (const job of COPY_JOBS) {
    if (!fs.existsSync(job.src)) {
      console.error(`[prepare:assets] Missing source directory: ${job.src}`)
      process.exit(1)
    }
    const files = walkFiles(job.src, job.skipDirs || [])
    for (const srcFile of files) {
      const rel = path.relative(job.src, srcFile)
      const destFile = path.join(job.dest, rel)
      const srcStat = fs.statSync(srcFile)

      let needsCopy = true
      if (fs.existsSync(destFile)) {
        const destStat = fs.statSync(destFile)
        if (destStat.size === srcStat.size && destStat.mtimeMs >= srcStat.mtimeMs) {
          needsCopy = false
          skipped++
        }
      }

      if (needsCopy) {
        fs.mkdirSync(path.dirname(destFile), { recursive: true })
        fs.copyFileSync(srcFile, destFile)
        copied++
      }

      const relFromPublic = path.relative(PUBLIC_DIR, destFile).split(path.sep).join('/')
      manifestFiles.push({
        url: `/${relFromPublic}`,
        bytes: srcStat.size,
        category: job.category,
      })
    }
  }

  await cacheMixerV6Stage2Assets(manifestFiles)

  manifestFiles.sort((a, b) => a.url.localeCompare(b.url))
  const totalBytes = manifestFiles.reduce((sum, f) => sum + f.bytes, 0)
  const manifest = {
    version: 'axie-origins-v1',
    generatedAt: new Date().toISOString(),
    totalBytes,
    fileCount: manifestFiles.length,
    files: manifestFiles,
  }
  fs.mkdirSync(PUBLIC_DIR, { recursive: true })
  fs.writeFileSync(MANIFEST_PATH, JSON.stringify(manifest, null, 2))

  const mb = (totalBytes / (1024 * 1024)).toFixed(2)
  console.log(
    `[prepare:assets] Prepared ${manifestFiles.length} files (${mb} MB) — copied: ${copied}, up-to-date: ${skipped}`,
  )
}

function verifyAssets() {
  const errors = []
  const mustExist = (relPath, label) => {
    const full = path.resolve(ASSETS_OUT, relPath)
    if (!fs.existsSync(full)) {
      errors.push(`Missing ${label}: public/assets/${relPath}`)
      return false
    }
    return true
  }

  // 1. Verify asset-manifest.json and all listed files on disk
  if (!fs.existsSync(MANIFEST_PATH)) {
    errors.push('Missing public/asset-manifest.json (run npm run prepare:assets first)')
  } else {
    const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'))
    if (!Array.isArray(manifest.files) || manifest.files.length === 0) {
      errors.push('public/asset-manifest.json has no files')
    } else {
      for (const f of manifest.files) {
        const diskPath = path.resolve(PUBLIC_DIR, f.url.replace(/^\//, ''))
        if (!fs.existsSync(diskPath)) {
          errors.push(`Manifest entry missing on disk: ${f.url}`)
        }
      }
    }
  }

  // 2. Verify all 9 class icons (including hidden_1/2/3 for Mech/Dawn/Dusk)
  const requiredClassIcons = [
    'aquatic.png',
    'beast.png',
    'bird.png',
    'bug.png',
    'plant.png',
    'reptile.png',
    'hidden_1.png',
    'hidden_2.png',
    'hidden_3.png',
  ]
  for (const icon of requiredClassIcons) {
    mustExist(`axie-class-icon/${icon}`, 'class icon')
  }

  // 3. Verify all 132 axie-part-cards and 36 axie-part-icons
  const cardArtDir = path.resolve(ASSETS_OUT, 'axie-part-cards')
  const cardArtFiles = fs.existsSync(cardArtDir)
    ? fs.readdirSync(cardArtDir).filter((f) => f.endsWith('.png'))
    : []
  if (cardArtFiles.length < 132) {
    errors.push(`Expected 132 axie-part-cards PNGs, found ${cardArtFiles.length}`)
  }

  const partIconDir = path.resolve(ASSETS_OUT, 'axie-part-icon')
  const partIconFiles = fs.existsSync(partIconDir)
    ? fs.readdirSync(partIconDir).filter((f) => f.endsWith('.png'))
    : []
  if (partIconFiles.length < 36) {
    errors.push(`Expected 36 axie-part-icon PNGs, found ${partIconFiles.length}`)
  }

  // 4. Verify axie-mixer atlas & mixer-data + all 192 part IDs
  const mixerFiles = [
    'axie-mixer/atlas-single/axie-2d-v3-stuff.txt',
    'axie-mixer/atlas-single/axie-2d-v3-stuff.png',
    'axie-mixer/mixer-data/axie-2d-v3-stuff-genes.json',
    'axie-mixer/mixer-data/axie-2d-v3-stuff-samples.json',
    'axie-mixer/mixer-data/axie-2d-v3-stuff-variant.json',
    'axie-mixer/mixer-data/axie-2d-v3-stuff-animations.json',
  ]
  for (const mf of mixerFiles) {
    mustExist(mf, 'axie-mixer data')
  }

  const genesPath = path.resolve(ASSETS_OUT, 'axie-mixer/mixer-data/axie-2d-v3-stuff-genes.json')
  if (fs.existsSync(genesPath)) {
    const genes = JSON.parse(fs.readFileSync(genesPath, 'utf8'))
    const parts = genes?.items?.parts || []
    if (parts.length < 192) {
      errors.push(`Expected 192 mixer parts in genes.json, found ${parts.length}`)
    }
  }

  // 5. Verify skill-vfx.json VFX paths & vfx/index.json clips
  const vfxIndexPath = path.resolve(ASSETS_OUT, 'vfx/index.json')
  const skillVfxPath = path.resolve(ASSETS_OUT, 'catalogs/skill-vfx.json')
  if (mustExist('vfx/index.json', 'VFX index') && mustExist('catalogs/skill-vfx.json', 'skill-vfx.json')) {
    const vfxIndex = JSON.parse(fs.readFileSync(vfxIndexPath, 'utf8'))
    const vfxIds = new Set((vfxIndex.items || []).map((i) => i.id))
    for (const item of vfxIndex.items || []) {
      mustExist(`vfx/${item.id}/clip.json`, `VFX clip (${item.id})`)
      mustExist(`vfx/${item.id}/atlas.png`, `VFX atlas (${item.id})`)
    }
    const skillVfx = JSON.parse(fs.readFileSync(skillVfxPath, 'utf8'))
    for (const entry of skillVfx.items || []) {
      if (entry.vfxId && !vfxIds.has(entry.vfxId)) {
        errors.push(`skill-vfx.json vfxId "${entry.vfxId}" (${entry.abilityId}) missing from vfx/index.json`)
      }
    }
  }

  // 6. Verify SFX files, BattleUI banners, and Music
  const sfxDir = path.resolve(ASSETS_OUT, 'sfx')
  const sfxFiles = fs.existsSync(sfxDir) ? fs.readdirSync(sfxDir).filter((f) => f.endsWith('.wav')) : []
  if (sfxFiles.length < 100) {
    errors.push(`Expected >=100 SFX .wav files, found ${sfxFiles.length}`)
  }
  for (const banner of ['victory', 'defeated', 'draw']) {
    mustExist(`battle-ui/${banner}/${banner}.skel.bytes`, `BattleUI ${banner} skel`)
    mustExist(`battle-ui/${banner}/${banner}.atlas.txt`, `BattleUI ${banner} atlas`)
    mustExist(`battle-ui/${banner}/${banner}.png`, `BattleUI ${banner} png`)
  }
  mustExist('music/pvp.wav', 'PvP BGM')
  mustExist('music/boss.wav', 'Boss BGM')

  // 7. Verify official Origins Summoners & Status Icons
  const requiredSummoners = [
    ['trunk', 'Trunk'],
    ['mavis', 'Mavis'],
    ['clover', 'Clover'],
    ['littlerobin', 'LittleRobin'],
  ]
  for (const [folder, base] of requiredSummoners) {
    mustExist(`summoners/${folder}/${base}.atlas`, `Summoner ${base} atlas`)
    mustExist(`summoners/${folder}/${base}.png`, `Summoner ${base} png`)
    mustExist(`summoners/${folder}/${base}.skel`, `Summoner ${base} skel`)
  }
  const requiredStatusIcons = [
    'debuff_bleed.png',
    'buff_feather.png',
    'buff_rage.png',
    'buff_fury.png',
    'debuff_poison.png',
    'buff_leaf.png',
    'buff_bubble.png',
    'neutral_taunt.png',
    'debuff_fragile.png',
    'buff_shield_boost.png',
  ]
  for (const icon of requiredStatusIcons) {
    mustExist(`status-icons/${icon}`, `StatusIcon ${icon}`)
  }

  // 8. Verify all 19 official PvE Starters & Stage 1 Awakened (-1) folders + pve-starters.json
  mustExist('catalogs/pve-starters.json', 'pve-starters.json')
  const starterIds = [1, 2, 3, 5, 7, 11, 12, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25]
  for (const id of starterIds) {
    for (const suffix of ['', '-1']) {
      const folder = `${id}${suffix}`
      mustExist(`starters/${folder}/${folder}.atlas`, `Starter ${folder} atlas`)
      mustExist(`starters/${folder}/${folder}.png`, `Starter ${folder} png`)
      const hasSkel = fs.existsSync(path.resolve(ASSETS_OUT, `starters/${folder}/${folder}.skel`))
      const hasJson = fs.existsSync(path.resolve(ASSETS_OUT, `starters/${folder}/${folder}.json`))
      if (!hasSkel && !hasJson) {
        errors.push(`Missing Starter ${folder} skeleton (.skel or .json)`)
      }
    }
  }

  // 9. Verify PvE Chimeras, Intents, Portraits, and Catalogs (excluding Starter-only machito/shilin)
  mustExist('catalogs/pve-chimeras.json', 'pve-chimeras.json')
  mustExist('mixer-v6/axie-2d-v3-stuff-genes.json', 'mixer-v6 genes.json')
  mustExist('mixer-v6/axie-2d-v3-stuff-variant.json', 'mixer-v6 variant.json')
  mustExist('catalogs/pve-cards.json', 'pve-cards.json')
  mustExist('catalogs/pve-intents.json', 'pve-intents.json')
  for (const intentFile of [
    'AttackMelee.png',
    'AttackRanged.png',
    'StrongAttack.png',
    'ModerateDefend.png',
    'StrongDefend.png',
    'Debuff.png',
    'AttackAndDebuff.png',
    'AttackAndDefend.png',
    'DangerousAction.png',
  ]) {
    mustExist(`pve/intents/${intentFile}`, `PvE Intent ${intentFile}`)
  }
  const requiredChimeras = [
    'slime',
    'aqua-slime-atk',
    'aqua-slime-def',
    'aqua-slime-boss',
    'gray-wolf',
    'aqua-wolf',
    'alpha-wolf',
    'aqua-alpha-wolf',
    'daddy-bear',
    'mommy-bear',
    'treant',
    'treant-fighter',
    'flowering-treant',
    'dryad-fighter',
    'dryad-ranger',
    'dryad-mage',
    'werewolf',
  ]
  for (const cid of requiredChimeras) {
    mustExist(`pve/chimeras/${cid}/${cid}.atlas`, `Chimera ${cid} atlas`)
    mustExist(`pve/chimeras/${cid}/${cid}.png`, `Chimera ${cid} png`)
    mustExist(`pve/chimeras/${cid}/${cid}.skel`, `Chimera ${cid} skel`)
    mustExist(`pve/portraits/${cid}.png`, `Chimera ${cid} portrait`)
  }

  // Validate 1-to-1 card art mapping for all 132 core Horn/Mouth/Back/Tail cards from cards.json
  const officialCardsPath = path.resolve(
    REPOS_ROOT,
    'axie-origins-asset-kit/Assets/OriginsKit/Catalogs/cards.json',
  )
  let verifiedCoreCards = 0
  if (fs.existsSync(officialCardsPath)) {
    const cardsJson = JSON.parse(fs.readFileSync(officialCardsPath, 'utf8'))
    const coreSlots = new Set(['Horn', 'Mouth', 'Back', 'Tail'])
    const baseClasses = new Set(['Aquatic', 'Beast', 'Bird', 'Bug', 'Plant', 'Reptile'])
    const byId = new Map()
    for (const item of cardsJson.items || []) {
      if (
        item.stage === 1 &&
        item.abilityId &&
        coreSlots.has(item.partType) &&
        baseClasses.has(item.partClass) &&
        Number(item.partValue) % 2 === 0 &&
        Number(item.partValue) >= 2 &&
        Number(item.partValue) <= 12
      ) {
        byId.set(item.abilityId.toLowerCase(), item.name)
      }
    }
    for (const [abilityId, name] of byId.entries()) {
      const pngRel = `axie-part-cards/${abilityId}.png`
      if (!fs.existsSync(path.resolve(ASSETS_OUT, pngRel))) {
        errors.push(`Core card art mismatch/missing: ${name} -> ${pngRel}`)
      } else {
        verifiedCoreCards++
      }
    }
    for (const [abilityId, expectedName] of [
      ['aquatic-tail-04', 'Nimo'],
      ['aquatic-tail-02', 'Koi'],
      ['beast-tail-02', 'Cottontail'],
    ]) {
      const actual = byId.get(abilityId)
      if (actual !== expectedName) {
        errors.push(`Card mapping check failed for ${abilityId}: expected ${expectedName}, got ${actual}`)
      }
    }
  }

  if (errors.length > 0) {
    console.error(`[verify:assets] FAILED with ${errors.length} missing/invalid asset(s):`)
    for (const e of errors.slice(0, 30)) console.error(`  - ${e}`)
    if (errors.length > 30) console.error(`  ... and ${errors.length - 30} more`)
    process.exit(1)
  }

  console.log(
    `[verify:assets] PASS — 0 missing assets (9 class icons, ${cardArtFiles.length} part cards, ${verifiedCoreCards} core card->PNG mappings incl. Nimo->aquatic-tail-04.png, ${partIconFiles.length} part icons, ${sfxFiles.length} SFX, all skill-vfx.json clips & BattleUI verified).`,
  )
}

if (!VERIFY_ONLY) {
  await copyFilteredAssets()
}
verifyAssets()
