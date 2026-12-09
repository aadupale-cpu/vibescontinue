import { Buffer } from 'buffer'
import { ALPHA_MODES, Sprite, Texture } from 'pixi.js'
import { Spine, TextureAtlas } from 'pixi-spine'
import { AtlasAttachmentLoader, SkeletonBinary, SkeletonJson } from '@pixi-spine/runtime-3.8'
import {
  getAxieColorPartShift,
  getAxieSpineFromCombo,
  getAxieSpineFromGenes,
  getVariantAttachmentPath,
  initAxieMixer,
} from '@axieinfinity/mixer'
import { assetUrl } from '../loader/AssetLoader'
import {
  applyStage2ToCombo,
  type AxieComboSpec,
  type PartStagesMap,
  type PartVariantsMap,
} from '../engine'

import GenesData from '@axieinfinity/mixer/dist/data/axie-2d-v3-stuff-genes.json'
import SamplesData from '@axieinfinity/mixer/dist/data/axie-2d-v3-stuff-samples.json'
import VariantsData from '@axieinfinity/mixer/dist/data/axie-2d-v3-stuff-variant.json'
import AnimationsData from '@axieinfinity/mixer/dist/data/axie-2d-v3-stuff-animations.json'

;(globalThis as unknown as { Buffer: typeof Buffer }).Buffer = Buffer

const AXIE_IMAGES_URL = 'https://axiecdn.axieinfinity.com/mixer-stuffs/v6/'

export const IDLE = 'action/idle/normal'

const textureCache = new Map<string, Promise<Texture>>()
const imageCache = new Map<string, Promise<HTMLImageElement>>()
const failedTextureUrls = new Set<string>()
const compositedTextureCache = new Map<string, Texture>()

type LocalAtlasRegion = {
  name: string
  x: number
  y: number
  width: number
  height: number
}

type LocalAtlasBundle = {
  atlas: TextureAtlas
  regionsByName: Map<string, LocalAtlasRegion>
  atlasRegionsByName: Map<string, Texture>
  stuffImg: HTMLImageElement
  splatImg: HTMLImageElement | null
  lineImg: HTMLImageElement | null
}

type ClassPalette = {
  key: string
  primary: [number, number, number]
  secondary: [number, number, number]
  accent: [number, number, number]
}

const CLASS_PALETTES: Record<string, ClassPalette> = {
  aquatic: { key: 'aquatic', primary: [0, 184, 206], secondary: [16, 130, 175], accent: [196, 245, 252] },
  beast: { key: 'beast', primary: [255, 184, 18], secondary: [232, 125, 26], accent: [255, 240, 198] },
  plant: { key: 'plant', primary: [108, 192, 0], secondary: [66, 145, 28], accent: [218, 247, 176] },
  bird: { key: 'bird', primary: [255, 139, 189], secondary: [224, 86, 152], accent: [255, 232, 243] },
  bug: { key: 'bug', primary: [255, 83, 65], secondary: [198, 42, 42], accent: [255, 224, 218] },
  reptile: { key: 'reptile', primary: [200, 138, 244], secondary: [142, 82, 196], accent: [241, 226, 255] },
  mech: { key: 'mech', primary: [156, 173, 188], secondary: [96, 114, 132], accent: [228, 237, 244] },
  dawn: { key: 'dawn', primary: [190, 182, 255], secondary: [138, 130, 224], accent: [246, 244, 255] },
  dusk: { key: 'dusk', primary: [18, 144, 146], secondary: [14, 96, 108], accent: [188, 238, 236] },
  default: { key: 'default', primary: [145, 195, 220], secondary: [95, 145, 175], accent: [232, 245, 252] },
}

function hexToRgb(hex: string | undefined, fallback: [number, number, number]): [number, number, number] {
  if (!hex || typeof hex !== 'string') return fallback
  const clean = hex.replace('#', '').trim()
  if (clean.length !== 6) return fallback
  const n = Number.parseInt(clean, 16)
  if (Number.isNaN(n)) return fallback
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

const COLOR_VARIANT_PALETTES = new Map<string, ClassPalette>()
for (const c of (GenesData.items?.colors ?? []) as Array<{
  key: string
  primary1: string
  shaded1: string
  primary2: string
}>) {
  if (!c.key) continue
  COLOR_VARIANT_PALETTES.set(c.key.toLowerCase(), {
    key: c.key.toLowerCase(),
    primary: hexToRgb(c.primary1, [145, 195, 220]),
    secondary: hexToRgb(c.shaded1, [95, 145, 175]),
    accent: hexToRgb(c.primary2, [232, 245, 252]),
  })
}

function paletteForVariant(variant: string): ClassPalette {
  const vKey = (variant || '').toLowerCase()
  const exact = COLOR_VARIANT_PALETTES.get(vKey)
  if (exact) return exact
  const cls = vKey.split('-')[0]
  return CLASS_PALETTES[cls] ?? CLASS_PALETTES.default
}

let localAtlasPromise: Promise<LocalAtlasBundle | null> | null = null

function loadImage(url: string): Promise<HTMLImageElement> {
  if (failedTextureUrls.has(url)) {
    return Promise.reject(new Error(`Cached 404: ${url}`))
  }
  const hit = imageCache.get(url)
  if (hit) return hit
  const pending = new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = async () => {
      try {
        await img.decode?.()
      } catch {
        /* ignore decode errors */
      }
      if (img.naturalWidth > 0 && img.naturalHeight > 0) {
        resolve(img)
      } else {
        failedTextureUrls.add(url)
        imageCache.delete(url)
        reject(new Error(`Zero-dimension image ${url}`))
      }
    }
    img.onerror = () => {
      failedTextureUrls.add(url)
      imageCache.delete(url)
      reject(new Error(`Failed to load ${url}`))
    }
    img.src = url
  })
  imageCache.set(url, pending)
  return pending
}

function loadTexture(url: string): Promise<Texture> {
  if (failedTextureUrls.has(url)) {
    return Promise.reject(new Error(`Cached 404: ${url}`))
  }
  const hit = textureCache.get(url)
  if (hit) return hit
  const pending = loadImage(url).then((img) => Texture.from(img))
  textureCache.set(url, pending)
  return pending
}

function parseAtlasRegions(atlasText: string): Map<string, LocalAtlasRegion> {
  const regions = new Map<string, LocalAtlasRegion>()
  const lines = atlasText.split(/\r?\n/)
  let currentName: string | null = null
  let x = 0
  let y = 0
  let width = 0
  let height = 0
  let hasXy = false
  let hasSize = false

  const flush = () => {
    if (currentName && hasXy && hasSize && width > 0 && height > 0) {
      regions.set(currentName, { name: currentName, x, y, width, height })
    }
    currentName = null
    hasXy = false
    hasSize = false
  }

  for (const rawLine of lines) {
    const line = rawLine.trimEnd()
    if (!line) continue
    if (!line.startsWith(' ')) {
      if (line.includes(':') || line.endsWith('.png')) continue
      flush()
      currentName = line.trim()
      continue
    }
    if (!currentName) continue
    const trimmed = line.trim()
    if (trimmed.startsWith('xy:')) {
      const m = trimmed.match(/xy:\s*(\d+)\s*,\s*(\d+)/)
      if (m) {
        x = Number(m[1])
        y = Number(m[2])
        hasXy = true
      }
    } else if (trimmed.startsWith('size:')) {
      const m = trimmed.match(/size:\s*(\d+)\s*,\s*(\d+)/)
      if (m) {
        width = Number(m[1])
        height = Number(m[2])
        hasSize = true
      }
    }
  }
  flush()
  return regions
}

async function getLocalFallbackBundle(): Promise<LocalAtlasBundle | null> {
  if (!localAtlasPromise) {
    localAtlasPromise = (async () => {
      try {
        const [atlasRes, stuffImg, splatImg, lineImg] = await Promise.all([
          fetch(assetUrl('/axie-atlas/axie-2d-v3-stuff.txt')),
          loadImage(assetUrl('/axie-atlas/axie-2d-v3-stuff.png')),
          loadImage(assetUrl('/axie-atlas/axie-2d-v3-stuff_splat0.png')).catch(() => null),
          loadImage(assetUrl('/axie-atlas/axie-2d-v3-stuff_line.png')).catch(() => null),
        ])
        if (!atlasRes.ok) return null
        const atlasText = await atlasRes.text()
        const stuffTex = Texture.from(stuffImg)
        stuffTex.baseTexture.alphaMode = /pma:\s*true/i.test(atlasText)
          ? ALPHA_MODES.PMA
          : ALPHA_MODES.NO_PREMULTIPLIED_ALPHA
        const atlas = new TextureAtlas(atlasText, (_line, cb) => {
          cb(stuffTex.baseTexture as never)
        })
        const atlasRegionsByName = new Map(atlas.regions.map((r) => [r.name, r.texture as unknown as Texture]))
        const regionsByName = parseAtlasRegions(atlasText)
        return { atlas, regionsByName, atlasRegionsByName, stuffImg, splatImg, lineImg }
      } catch {
        return null
      }
    })()
  }
  return localAtlasPromise
}

function compositeLocalRegionTexture(
  region: LocalAtlasRegion,
  bundle: LocalAtlasBundle,
  palette: ClassPalette,
): Texture {
  const cacheKey = `${palette.key}:${region.name}`
  const cached = compositedTextureCache.get(cacheKey)
  if (cached) return cached

  if (!bundle.splatImg && !bundle.lineImg) {
    return bundle.atlasRegionsByName.get(region.name) ?? Texture.EMPTY
  }

  const canvas = document.createElement('canvas')
  canvas.width = region.width
  canvas.height = region.height
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) {
    return bundle.atlasRegionsByName.get(region.name) ?? Texture.EMPTY
  }

  if (bundle.splatImg) {
    ctx.drawImage(
      bundle.splatImg,
      region.x,
      region.y,
      region.width,
      region.height,
      0,
      0,
      region.width,
      region.height,
    )
    const imgData = ctx.getImageData(0, 0, region.width, region.height)
    const data = imgData.data
    for (let i = 0; i < data.length; i += 4) {
      const r = data[i]
      const g = data[i + 1]
      const b = data[i + 2]
      const sum = r + g + b
      if (sum <= 6) {
        data[i + 3] = 0
        continue
      }
      const nr = r / 255
      const ng = g / 255
      const nb = b / 255
      const wSum = nr + ng + nb || 1
      data[i] = Math.min(255, Math.round((nr * palette.primary[0] + ng * palette.secondary[0] + nb * palette.accent[0]) / wSum))
      data[i + 1] = Math.min(255, Math.round((nr * palette.primary[1] + ng * palette.secondary[1] + nb * palette.accent[1]) / wSum))
      data[i + 2] = Math.min(255, Math.round((nr * palette.primary[2] + ng * palette.secondary[2] + nb * palette.accent[2]) / wSum))
      data[i + 3] = Math.min(255, Math.max(r, g, b))
    }
    ctx.putImageData(imgData, 0, 0)
  }

  ctx.drawImage(
    bundle.stuffImg,
    region.x,
    region.y,
    region.width,
    region.height,
    0,
    0,
    region.width,
    region.height,
  )

  if (bundle.lineImg) {
    ctx.drawImage(
      bundle.lineImg,
      region.x,
      region.y,
      region.width,
      region.height,
      0,
      0,
      region.width,
      region.height,
    )
  }

  const tex = Texture.from(canvas)
  compositedTextureCache.set(cacheKey, tex)
  return tex
}

let mixerReady = false

export function bootMixer() {
  if (mixerReady) return
  initAxieMixer(GenesData, SamplesData, VariantsData, AnimationsData)
  mixerReady = true
}

export const FALLBACK_MELEE = [
  'attack/melee/normal-attack',
  'attack/melee/horn-gore',
  'attack/melee/mouth-bite',
  'attack/melee/shrimp',
  'attack/melee/tail-smash',
  'attack/melee/tail-thrash',
  'attack/melee/tail-roll',
]

export const FALLBACK_HIT = [
  'defense/hit-by-normal',
  'defense/hit-by-normal-crit',
  'defense/hit-by-normal-dramatic',
  'defense/hit-by-ranged-attack',
  'defense/hit-with-shield',
]

export const VICTORY_ANIMS = [
  'activity/victory-pose-back-flip',
  'activity/victory-pose',
  'action/idle/normal',
]

export const FAINT_ANIMS = [
  'defense/hit-by-normal-dramatic',
  'defense/hit-by-normal',
]

export const LAB_ANIMATIONS = [
  { id: 'idle', label: 'Idle', anims: [IDLE], loop: true },
  { id: 'attack', label: 'Attack', anims: ['attack/melee/normal-attack', 'attack/melee/horn-gore', 'attack/ranged/cast-fly'], loop: false },
  { id: 'hit', label: 'Hit', anims: ['defense/hit-by-normal', 'defense/hit-by-normal-crit'], loop: false },
  { id: 'victory', label: 'Happy / Victory', anims: VICTORY_ANIMS, loop: true },
  { id: 'sleep', label: 'Sleep / Blink', anims: ['activity/sleep', 'action/idle/random-01', IDLE], loop: true },
] as const

export function fallbacksFor(name: string): string[] {
  if (!name) return [IDLE]
  if (name.includes('melee')) return [name, ...FALLBACK_MELEE]
  if (name.includes('ranged') || name.includes('cast')) {
    return [name, 'attack/ranged/cast-fly', ...FALLBACK_MELEE]
  }
  if (name.includes('defense') || name.includes('hit')) return [name, ...FALLBACK_HIT]
  if (name.includes('buff') || name.includes('debuff')) {
    return [name, 'battle/get-buff', 'battle/get-debuff', IDLE]
  }
  return [name, IDLE]
}

export function hasAnimation(spine: Spine, name: string): boolean {
  const data = spine.spineData
  if (!data) return false
  if (typeof data.findAnimation === 'function') return !!data.findAnimation(name)
  return (data.animations || []).some((a) => a.name === name)
}

export function playAnim(spine: Spine, names: string | string[], loop = false, track = 0) {
  const list = Array.isArray(names) ? names : [names]
  const name = list.find((n) => hasAnimation(spine, n))
  if (!name || !spine.state) return null
  return spine.state.setAnimation(track, name, loop)
}

function collectTextures(skeletonData: any, variant: string) {
  const resources: { key: string; variantPath: string; url: string }[] = []
  const skins = skeletonData?.skins || []
  const partColorShift = getAxieColorPartShift(variant)
  for (const skin of skins) {
    const attachments = skin.attachments || {}
    for (const slotName of Object.keys(attachments)) {
      const slotAttachments = attachments[slotName] || {}
      for (const attachmentName of Object.keys(slotAttachments)) {
        const attachment = slotAttachments[attachmentName]
        const path = attachment?.path || attachment?.name || attachmentName
        if (!path || typeof path !== 'string') continue
        const variantPath = getVariantAttachmentPath(slotName, path, variant, partColorShift)
        resources.push({ key: path, variantPath, url: `${AXIE_IMAGES_URL}${variantPath}` })
      }
    }
  }
  return resources
}

const spineCache = new Map<string, ConstructorParameters<typeof Spine>[0]>()

async function buildSpineFromMixerResult(
  cacheKey: string,
  result: ReturnType<typeof getAxieSpineFromGenes>,
  preferLocalFast = false,
): Promise<Spine> {
  if (result.error || !result.skeletonDataAsset) {
    throw new Error(result.error || 'Mixer failed to build Axie')
  }

  const needed = collectTextures(result.skeletonDataAsset, result.variant)
  const textures: Record<string, unknown> = {}

  const registerTexture = (key: string, url: string, texture: Texture) => {
    textures[key] = texture
    textures[key.replace(/\./g, '/')] = texture
    textures[key.replace(/\//g, '.')] = texture
    const file = url.split('/mixer-stuffs/v6/')[1] || url
    textures[file] = texture
    textures[file.replace(/\.png$/, '')] = texture
    textures[url] = texture
  }

  // Tier 1: Local offline mixer-v6 Stage 2 cache
  const lv2Items = needed.filter((item) => item.variantPath.includes('-lv2'))
  if (lv2Items.length > 0) {
    await Promise.all(
      lv2Items.map(async ({ key, variantPath, url }) => {
        if (textures[key]) return
        const localV6Url = assetUrl(`/assets/mixer-v6/${variantPath}`)
        if (failedTextureUrls.has(localV6Url)) return
        try {
          const texture = await loadTexture(localV6Url)
          registerTexture(key, url, texture)
        } catch {
          failedTextureUrls.add(localV6Url)
        }
      }),
    )
  }

  // Tier 2: Online v6 CDN (do NOT blacklist timeouts; only cache spineData if complete)
  let hadTimeout = false
  const cdnTargets = needed.filter(
    ({ key, variantPath }) =>
      !textures[key] && navigator.onLine && (!preferLocalFast || variantPath.includes('-lv2')),
  )
  if (cdnTargets.length > 0) {
    await Promise.all(
      cdnTargets.map(async ({ key, url }) => {
        if (textures[key] || failedTextureUrls.has(url)) return
        try {
          const texture = await Promise.race([
            loadTexture(url),
            new Promise<never>((_, reject) => setTimeout(() => reject(new Error('timeout')), 3500)),
          ])
          registerTexture(key, url, texture)
        } catch (err) {
          if (err instanceof Error && err.message === 'timeout') {
            hadTimeout = true
          }
        }
      }),
    )
  }

  // Tier 3: Per-attachment fallback from composited local v3 atlas (suffix-matched so no part is missing)
  const missingKeys = needed.filter(({ key }) => !textures[key])
  if (missingKeys.length > 0) {
    const bundle = await getLocalFallbackBundle()
    const palette = paletteForVariant(result.variant)
    const firstTex = bundle?.atlas.regions[0]?.texture ?? Texture.EMPTY

    for (const { key } of missingKeys) {
      const exprMatch = key.match(/^(.+)-(shut|angry|happy|open|bite|smile)$/)
      const baseExprKey = exprMatch ? exprMatch[1] : null
      if (baseExprKey && textures[baseExprKey]) {
        const reused = textures[baseExprKey]
        textures[key] = reused
        textures[key.replace(/\./g, '/')] = reused
        textures[key.replace(/\//g, '.')] = reused
        continue
      }
      const baseKey = key.replace(/-lv2/g, '')
      const dotKey = baseKey.replace(/\//g, '.')
      const suffix = dotKey.includes('.') ? dotKey.slice(dotKey.indexOf('.') + 1) : ''
      const region =
        bundle?.regionsByName.get(key) ||
        bundle?.regionsByName.get(key.replace(/\//g, '.')) ||
        (baseExprKey ? bundle?.regionsByName.get(baseExprKey) : undefined) ||
        (baseExprKey ? bundle?.regionsByName.get(baseExprKey.replace(/-lv2/g, '')) : undefined) ||
        bundle?.regionsByName.get(baseKey) ||
        bundle?.regionsByName.get(dotKey) ||
        bundle?.regionsByName.get(baseKey.split('.')[0]) ||
        (suffix ? bundle?.regionsByName.get(`${palette.key.split('-')[0]}-02.${suffix}`) : undefined) ||
        (suffix ? bundle?.regionsByName.get(`aquatic-02.${suffix}`) : undefined) ||
        (suffix ? bundle?.regionsByName.get(`body-normal.${suffix}`) : undefined)
      const direct =
        region && bundle
          ? compositeLocalRegionTexture(region, bundle, palette)
          : firstTex
      textures[key] = direct
      textures[key.replace(/\./g, '/')] = direct
      textures[key.replace(/\//g, '.')] = direct
    }
  }

  const atlas = new TextureAtlas()
  atlas.addTextureHash(textures as never, false)

  const parser = new SkeletonJson(new AtlasAttachmentLoader(atlas))
  parser.scale = 1
  const spineData = parser.readSkeletonData(result.skeletonDataAsset)
  if (!hadTimeout) {
    spineCache.set(cacheKey, spineData)
  }
  const spine = new Spine(spineData)
  playAnim(spine, IDLE, true)
  return spine
}

export async function createAxieSpine(genes: string): Promise<Spine> {
  bootMixer()
  const hit = spineCache.get(genes)
  if (hit) {
    const spine = new Spine(hit)
    playAnim(spine, IDLE, true)
    return spine
  }

  const result = getAxieSpineFromGenes(genes, new Map(), false)
  return buildSpineFromMixerResult(genes, result, false)
}

export async function createAxieSpineFromCombo(
  combo: AxieComboSpec,
  opts: { preferLocalFast?: boolean; partStages?: PartStagesMap; partVariants?: PartVariantsMap } = {},
): Promise<Spine> {
  bootMixer()
  const effectiveCombo = applyStage2ToCombo(combo, opts.partStages, opts.partVariants)
  const modeTag = opts.preferLocalFast ? 'local' : 'hd'
  const cacheKey = `combo:${modeTag}:${effectiveCombo.body}|${effectiveCombo.eyes}|${effectiveCombo.ears}|${effectiveCombo.horn}|${effectiveCombo.mouth}|${effectiveCombo.back}|${effectiveCombo.tail}|${effectiveCombo.colorVariant}`
  const hit = spineCache.get(cacheKey)
  if (hit) {
    const spine = new Spine(hit)
    playAnim(spine, IDLE, true)
    return spine
  }

  const map = new Map<string, string>([
    ['body', effectiveCombo.body],
    ['eyes', effectiveCombo.eyes],
    ['ears', effectiveCombo.ears],
    ['horn', effectiveCombo.horn],
    ['mouth', effectiveCombo.mouth],
    ['back', effectiveCombo.back],
    ['tail', effectiveCombo.tail],
  ])
  const result = getAxieSpineFromCombo(map, effectiveCombo.colorVariant, false)
  return buildSpineFromMixerResult(cacheKey, result, !!opts.preferLocalFast)
}

export async function createChimeraSpine(chimeraId: string): Promise<Spine> {
  const base = `/chimeras/${chimeraId}/${chimeraId}`
  const [atlasRes, tex] = await Promise.all([
    fetch(assetUrl(`${base}.atlas`)),
    loadTexture(assetUrl(`${base}.png`)),
  ])
  if (!atlasRes.ok) throw new Error(`Missing chimera atlas ${chimeraId}`)
  const atlasText = await atlasRes.text()
  tex.baseTexture.alphaMode = /pma:\s*true/i.test(atlasText)
    ? ALPHA_MODES.PMA
    : ALPHA_MODES.NO_PREMULTIPLIED_ALPHA
  const atlas = new TextureAtlas(atlasText, (_line, cb) => {
    cb(tex.baseTexture as never)
  })

  let spineData: ConstructorParameters<typeof Spine>[0] | null = null
  const skelRes = await fetch(assetUrl(`${base}.skel`)).catch(() => null)
  if (skelRes && skelRes.ok) {
    const buf = new Uint8Array(await skelRes.arrayBuffer())
    // Guard against Vite SPA HTML fallback
    if (buf.length > 0 && buf[0] !== 0x3c) {
      const binary = new SkeletonBinary(new AtlasAttachmentLoader(atlas))
      binary.scale = 1
      spineData = binary.readSkeletonData(buf)
    }
  }
  if (!spineData) {
    const jsonRes = await fetch(assetUrl(`${base}.json`))
    const ct = jsonRes.headers.get('content-type') || ''
    if (!jsonRes.ok || ct.includes('text/html')) {
      throw new Error(`Missing chimera skeleton ${chimeraId}`)
    }
    const json = await jsonRes.json()
    const parser = new SkeletonJson(new AtlasAttachmentLoader(atlas))
    parser.scale = 1
    spineData = parser.readSkeletonData(json)
  }

  const spine = new Spine(spineData)
  playAnim(spine, IDLE, true)
  return spine
}

const starterSpineCache = new Map<string, ConstructorParameters<typeof Spine>[0]>()
const starterSpinePromises = new Map<string, Promise<ConstructorParameters<typeof Spine>[0]>>()

export async function createStarterDisplay(
  starterAxieId: number,
  awakened = false,
): Promise<Spine> {
  const folder = `${starterAxieId}${awakened ? '-1' : ''}`
  let spineData = starterSpineCache.get(folder)
  if (spineData) {
    const anyDestroyed = spineData.slots?.some((s) => {
      const att = (s as unknown as { attachment?: { region?: { page?: { baseTexture?: { destroyed?: boolean } } } } }).attachment
      return att?.region?.page?.baseTexture?.destroyed
    })
    if (anyDestroyed) {
      starterSpineCache.delete(folder)
      starterSpinePromises.delete(folder)
      spineData = undefined
    }
  }
  if (!spineData) {
    let pending = starterSpinePromises.get(folder)
    if (!pending) {
      pending = (async () => {
        const dirs = [`/assets/starters/${folder}`, `/starters/${folder}`]
        for (const dir of dirs) {
          const base = `${dir}/${folder}`
          try {
            const atlasRes = await fetch(assetUrl(`${base}.atlas`))
            if (!atlasRes.ok) continue
            const atlasText = await atlasRes.text()
            if (!atlasText || atlasText.trimStart().startsWith('<')) continue

            const pageNames = atlasText
              .split(/\r?\n/)
              .map((l) => l.trim())
              .filter((l) => l.endsWith('.png'))
            const uniquePages = Array.from(new Set(pageNames.length > 0 ? pageNames : [`${folder}.png`]))
            const pageMap = new Map<string, Texture>()
            for (const pName of uniquePages) {
              const tex = await loadTexture(assetUrl(`${dir}/${pName}`))
              if (!tex.baseTexture.valid || tex.baseTexture.realWidth <= 0) {
                throw new Error(`Invalid starter texture ${dir}/${pName}`)
              }
              tex.baseTexture.alphaMode = /pma:\s*true/i.test(atlasText)
                ? ALPHA_MODES.PMA
                : ALPHA_MODES.NO_PREMULTIPLIED_ALPHA
              pageMap.set(pName, tex)
            }
            const firstTex = pageMap.values().next().value as Texture | undefined
            if (!firstTex) continue

            const atlas = new TextureAtlas(atlasText, (line, cb) => {
              const resolved = pageMap.get(line.trim()) ?? firstTex
              cb(resolved.baseTexture as never)
            })
            if (!atlas.regions || atlas.regions.length === 0) continue

            const skelRes = await fetch(assetUrl(`${base}.skel`)).catch(() => null)
            if (skelRes && skelRes.ok) {
              const buf = new Uint8Array(await skelRes.arrayBuffer())
              if (buf.length > 0 && buf[0] !== 0x3c) {
                try {
                  const binary = new SkeletonBinary(new AtlasAttachmentLoader(atlas))
                  binary.scale = 1
                  const parsed = binary.readSkeletonData(buf)
                  starterSpineCache.set(folder, parsed)
                  return parsed
                } catch {
                  /* fallback to .json */
                }
              }
            }
            const jsonRes = await fetch(assetUrl(`${base}.json`))
            const ct = jsonRes.headers.get('content-type') || ''
            if (jsonRes.ok && !ct.includes('text/html')) {
              const json = await jsonRes.json()
              const parser = new SkeletonJson(new AtlasAttachmentLoader(atlas))
              parser.scale = 1
              const parsed = parser.readSkeletonData(json)
              starterSpineCache.set(folder, parsed)
              return parsed
            }
          } catch {
            /* try next dir */
          }
        }
        console.warn('[createStarterDisplay] fallback to mixer for starter', folder)
        throw new Error(`Missing starter skeleton ${folder}`)
      })().catch((err) => {
        starterSpinePromises.delete(folder)
        throw err
      })
      starterSpinePromises.set(folder, pending)
    }
    spineData = await pending
  }
  const spine = new Spine(spineData)
  const anims = spine.spineData?.animations ?? []
  const idleAnim =
    anims.find((a) => a.name === IDLE || a.name.toLowerCase().includes('idle'))?.name ?? anims[0]?.name
  if (idleAnim && spine.state) {
    spine.state.setAnimation(0, idleAnim, true)
  }
  return spine
}

const summonSpineCache = new Map<string, ConstructorParameters<typeof Spine>[0]>()

export async function createSummonDisplay(
  assetFolder: string,
  assetBase: string,
): Promise<{ display: Spine | Sprite; isSpine: boolean }> {
  const key = `${assetFolder}/${assetBase}`
  const base = `/assets/summoners/${assetFolder}/${assetBase}`

  try {
    let spineData = summonSpineCache.get(key)
    if (!spineData) {
      const [atlasRes, tex, skelRes] = await Promise.all([
        fetch(assetUrl(`${base}.atlas`)),
        loadTexture(assetUrl(`${base}.png`)),
        fetch(assetUrl(`${base}.skel`)),
      ])
      if (!atlasRes.ok || !skelRes.ok) {
        throw new Error(`Missing summoner Spine assets for ${key}`)
      }
      const atlasText = await atlasRes.text()
      tex.baseTexture.alphaMode = /pma:\s*true/i.test(atlasText)
        ? ALPHA_MODES.PMA
        : ALPHA_MODES.NO_PREMULTIPLIED_ALPHA
      const atlas = new TextureAtlas(atlasText, (_line, cb) => {
        cb(tex.baseTexture as never)
      })
      const buf = await skelRes.arrayBuffer()
      const binary = new SkeletonBinary(new AtlasAttachmentLoader(atlas))
      binary.scale = 1
      spineData = binary.readSkeletonData(new Uint8Array(buf))
      summonSpineCache.set(key, spineData)
    }

    const spine = new Spine(spineData)
    const anims = spine.spineData?.animations ?? []
    const idleAnim =
      anims.find((a) => a.name.toLowerCase().includes('idle'))?.name ?? anims[0]?.name
    if (idleAnim && spine.state) {
      spine.state.setAnimation(0, idleAnim, true)
    }
    return { display: spine, isSpine: true }
  } catch {
    try {
      const tex = await loadTexture(assetUrl(`${base}.png`))
      const sprite = new Sprite(tex)
      sprite.anchor.set(0.5, 1)
      return { display: sprite, isSpine: false }
    } catch {
      const sprite = new Sprite(Texture.EMPTY)
      sprite.anchor.set(0.5, 1)
      return { display: sprite, isSpine: false }
    }
  }
}
