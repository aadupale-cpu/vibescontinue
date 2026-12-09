import { BLEND_MODES, Filter, Rectangle, Sprite, Texture } from 'pixi.js'
import { atlasUrl, frameAt, type ClipEvent, type VfxClip } from './vfxClip'

// Pure zero-alpha additive shader: discards black-baked background (luma < 0.06) and outputs
// alpha = 0.0 so PixiJS BLEND_MODES.ADD ([ONE, ONE]) strictly adds light to dstRGB without
// darkening the HTML arena background behind a transparent WebGL canvas.
const ADDITIVE_LUMA_FRAG = `
precision mediump float;
varying vec2 vTextureCoord;
uniform sampler2D uSampler;
void main(void) {
  vec4 c = texture2D(uSampler, vTextureCoord);
  float luma = max(c.r, max(c.g, c.b));
  float mask = smoothstep(0.06, 0.24, luma);
  gl_FragColor = vec4(c.rgb * mask, 0.0);
}
`

function createAdditiveLumaFilter(): Filter {
  const filter = new Filter(undefined, ADDITIVE_LUMA_FRAG)
  filter.blendMode = BLEND_MODES.ADD
  return filter
}

export type Point = { x: number; y: number }

export type PlayHandle = {
  stop: () => void
}

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error(`Failed to load ${url}`))
    img.src = url
  })
}

export type Anchors = {
  attacker: Point
  defender: Point
  fieldWidth: number
  targetBodyH?: number
  selfCast?: boolean
}

export interface CaptureFieldMapping {
  scale: number
  flip: boolean
  rotation: number
  originX: number
  originY: number
  defender: Point
}

export function mapCaptureToField(clip: VfxClip, anchors: Anchors): CaptureFieldMapping {
  const { attacker, defender, fieldWidth, targetBodyH, selfCast } = anchors
  const fw = Math.max(1, clip.atlas.frameW)
  const fh = Math.max(1, clip.atlas.frameH)
  const ax = clip.anchor.x
  const ay = clip.anchor.y
  const anchorOutside = ax < 0 || ax > fw || ay < 0 || ay > fh
  const liveDx = defender.x - attacker.x
  const liveDy = defender.y - attacker.y
  const liveLen = Math.hypot(liveDx, liveDy)
  const bodyH = targetBodyH ?? Math.max(52, Math.min(96, fieldWidth * 0.14))
  const frameMin = Math.max(220, Math.min(fw, fh))

  // Mode 1: Buff / Status / Self-Cast (or clips like aquatic_cast whose defender anchor lies outside crop)
  if (clip.kind === 'buff' || selfCast || anchorOutside || liveLen < 10) {
    let originX = ax
    let originY = ay
    if (anchorOutside) {
      const atkOk =
        clip.attackerInCrop &&
        clip.attackerInCrop.x >= 0 &&
        clip.attackerInCrop.x <= fw &&
        clip.attackerInCrop.y >= 0 &&
        clip.attackerInCrop.y <= fh
      originX = atkOk ? clip.attackerInCrop.x : fw * 0.5
      originY = atkOk ? clip.attackerInCrop.y : fh * 0.5
    }
    const scale = Math.max(0.16, Math.min(0.42, (bodyH * 1.6) / frameMin))
    return { scale, flip: false, rotation: 0, originX, originY, defender }
  }

  const capDx = clip.captureDefender.x - clip.captureAttacker.x
  const capDy = clip.captureDefender.y - clip.captureAttacker.y
  const capLen = Math.hypot(capDx, capDy) > 12 ? Math.hypot(capDx, capDy) : 394
  const flip = Math.sign(liveDx || 1) !== Math.sign(capDx || -1)

  // Mode 2: Ranged Projectile — exact 2D vector alignment from attacker chest to defender chest!
  if (clip.isRanged && clip.projectileTravel) {
    const sx = flip ? -1 : 1
    const baseAngle = Math.atan2(capDy, capDx * sx)
    const targetAngle = Math.atan2(liveDy, liveDx)
    const rotation = targetAngle - baseAngle
    const maxFit = fieldWidth > 0 ? (fieldWidth * 0.96) / fw : 0.9
    const scale = Math.max(0.22, Math.min(liveLen / capLen, Math.max(0.28, maxFit), 0.92))
    return { scale, flip, rotation, originX: ax, originY: ay, defender }
  }

  // Mode 3: Melee Attack / Hit / Slash / Bite / Smash — centered cleanly on target Axie body!
  const scale = Math.max(0.24, Math.min(0.58, (bodyH * 2.15) / frameMin))
  return { scale, flip, rotation: 0, originX: ax, originY: ay, defender }
}

export function cropPointToField(
  _clip: VfxClip,
  map: CaptureFieldMapping,
  px: number,
  py: number,
) {
  const dx = px - map.originX
  const dy = py - map.originY
  const sx = map.flip ? -map.scale : map.scale
  const lx = dx * sx
  const ly = dy * map.scale
  const cos = Math.cos(map.rotation)
  const sin = Math.sin(map.rotation)
  return {
    x: map.defender.x + (lx * cos - ly * sin),
    y: map.defender.y + (lx * sin + ly * cos),
  }
}

export class AdditiveAtlas {
  readonly image: HTMLImageElement
  readonly clip: VfxClip
  readonly textures: Texture[] = []

  constructor(clip: VfxClip, image: HTMLImageElement, base: Texture) {
    this.clip = clip
    this.image = image
    const { cols, frameW, frameH } = clip.atlas
    for (let i = 0; i < clip.frames; i++) {
      const col = i % cols
      const row = Math.floor(i / cols)
      this.textures.push(
        new Texture(base.baseTexture, new Rectangle(col * frameW, row * frameH, frameW, frameH)),
      )
    }
  }

  static async load(clip: VfxClip): Promise<AdditiveAtlas> {
    const url = atlasUrl(clip)
    const image = await loadImage(url)
    const base = Texture.from(image)
    return new AdditiveAtlas(clip, image, base)
  }

  drawCanvas(
    ctx: CanvasRenderingContext2D,
    index: number,
    x: number,
    y: number,
    scaleX: number,
    scaleY: number,
    originX: number,
    originY: number,
    rotation = 0,
  ) {
    const { cols, frameW, frameH } = this.clip.atlas
    const col = index % cols
    const row = Math.floor(index / cols)
    ctx.save()
    ctx.globalCompositeOperation = 'lighter'
    ctx.translate(x, y)
    if (rotation) ctx.rotate(rotation)
    ctx.scale(scaleX, scaleY)
    ctx.drawImage(
      this.image,
      col * frameW,
      row * frameH,
      frameW,
      frameH,
      -originX,
      -originY,
      frameW,
      frameH,
    )
    ctx.restore()
  }
}

export function playOnCanvas(
  atlas: AdditiveAtlas,
  ctx: CanvasRenderingContext2D,
  getAnchors: () => Anchors,
  opts: {
    loop?: boolean
    playbackRate?: number
    ticker?: { add: (fn: () => void) => void; remove: (fn: () => void) => void }
    onEvent?: (evt: ClipEvent & { time: number }) => void
    onFrame?: (index: number, time: number) => void
    onDone?: () => void
  } = {},
): PlayHandle {
  const clip = atlas.clip
  const rate = Math.max(0.25, opts.playbackRate ?? 1)
  let raf = 0
  let stopped = false
  const started = performance.now()
  const fired = new Set<string>()
  let cycle = 0

  const stopTicker = () => {
    if (opts.ticker) opts.ticker.remove(tick)
    else cancelAnimationFrame(raf)
  }

  const tick = () => {
    if (stopped) return
    const elapsed = ((performance.now() - started) / 1000) * rate
    const nextCycle = opts.loop ? Math.floor(elapsed / Math.max(0.05, clip.duration)) : 0
    if (nextCycle !== cycle) {
      fired.clear()
      cycle = nextCycle
    }
    const t = opts.loop ? elapsed % clip.duration : Math.min(clip.duration, elapsed)
    const index = frameAt(clip, t)
    const transform = ctx.getTransform()
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height)
    ctx.setTransform(transform)
    const map = mapCaptureToField(clip, getAnchors())
    atlas.drawCanvas(
      ctx,
      index,
      map.defender.x,
      map.defender.y,
      map.flip ? -map.scale : map.scale,
      map.scale,
      map.originX,
      map.originY,
      map.rotation,
    )
    opts.onFrame?.(index, t)
    for (const evt of clip.events) {
      const key = `${evt.function}:${evt.time}`
      if (t + 1 / clip.fps >= evt.time && !fired.has(key)) {
        fired.add(key)
        opts.onEvent?.({ ...evt, time: evt.time })
      }
    }
    if (!opts.loop && elapsed >= clip.duration) {
      stopTicker()
      const tr = ctx.getTransform()
      ctx.setTransform(1, 0, 0, 1, 0, 0)
      ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height)
      ctx.setTransform(tr)
      opts.onDone?.()
      return
    }
    if (!opts.ticker) raf = requestAnimationFrame(tick)
  }

  if (opts.ticker) opts.ticker.add(tick)
  else tick()

  return {
    stop() {
      stopped = true
      stopTicker()
      const transform = ctx.getTransform()
      ctx.setTransform(1, 0, 0, 1, 0, 0)
      ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height)
      ctx.setTransform(transform)
    },
  }
}

export function playOnPixi(
  atlas: AdditiveAtlas,
  parent: { addChild: (s: Sprite) => unknown; removeChild: (s: Sprite) => unknown },
  getAnchors: () => Anchors,
  opts: {
    loop?: boolean
    playbackRate?: number
    tint?: number
    alpha?: number
    scaleOverride?: () => number
    ticker: { add: (fn: () => void) => void; remove: (fn: () => void) => void }
    onEvent?: (evt: ClipEvent & { time: number }) => void
    onDone?: () => void
  },
): PlayHandle {
  const clip = atlas.clip
  const rate = Math.max(0.25, opts.playbackRate ?? 1)
  const sprite = new Sprite(atlas.textures[0])
  sprite.anchor.set(clip.anchor.x / clip.atlas.frameW, clip.anchor.y / clip.atlas.frameH)
  sprite.blendMode = BLEND_MODES.ADD
  if (opts.tint !== undefined) sprite.tint = opts.tint
  if (opts.alpha !== undefined) sprite.alpha = opts.alpha
  // Dedicated per-sprite filter (never shared across sprites)
  const vfxFilter = createAdditiveLumaFilter()
  sprite.filters = [vfxFilter]
  const syncSpriteTransform = (frameIndex: number) => {
    const anchors = getAnchors()
    const map = mapCaptureToField(clip, anchors)
    const activeScale = opts.scaleOverride ? opts.scaleOverride() : map.scale
    sprite.anchor.set(map.originX / clip.atlas.frameW, map.originY / clip.atlas.frameH)
    sprite.scale.set(map.flip && !opts.scaleOverride ? -activeScale : activeScale, activeScale)
    sprite.rotation = opts.scaleOverride ? 0 : map.rotation
    sprite.position.set(map.defender.x, map.defender.y)
    sprite.texture = atlas.textures[frameIndex]
  }
  syncSpriteTransform(0)
  parent.addChild(sprite)

  let stopped = false
  const started = performance.now()
  const fired = new Set<string>()
  let cycle = 0

  const cleanupSprite = () => {
    if (stopped) return
    stopped = true
    opts.ticker.remove(tick)
    sprite.visible = false
    sprite.filters = null
    parent.removeChild(sprite)
    if (!sprite.destroyed) sprite.destroy()
  }

  const tick = () => {
    if (stopped) return
    const elapsed = ((performance.now() - started) / 1000) * rate
    const nextCycle = opts.loop ? Math.floor(elapsed / Math.max(0.05, clip.duration)) : 0
    if (nextCycle !== cycle) {
      fired.clear()
      cycle = nextCycle
    }
    const t = opts.loop ? elapsed % clip.duration : Math.min(clip.duration, elapsed)
    syncSpriteTransform(frameAt(clip, t))
    for (const evt of clip.events) {
      const key = `${evt.function}:${evt.time}`
      if (t + 1 / clip.fps >= evt.time && !fired.has(key)) {
        fired.add(key)
        opts.onEvent?.({ ...evt, time: evt.time })
      }
    }
    if (!opts.loop && elapsed >= clip.duration) {
      cleanupSprite()
      opts.onDone?.()
    }
  }
  opts.ticker.add(tick)
  return {
    stop() {
      cleanupSprite()
    },
  }
}

let cachedToxicBubbleTexture: Texture | null = null

function getToxicBubbleTexture(): Texture {
  if (cachedToxicBubbleTexture && cachedToxicBubbleTexture.baseTexture.valid) {
    return cachedToxicBubbleTexture
  }
  const size = 64
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')
  if (ctx) {
    // Pure black background is stripped to zero RGB and zero alpha by ADDITIVE_LUMA_FRAG
    ctx.fillStyle = '#000000'
    ctx.fillRect(0, 0, size, size)
    const cx = size / 2
    const cy = size / 2
    const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, 28)
    grad.addColorStop(0, 'rgba(220, 255, 190, 1)')
    grad.addColorStop(0.45, 'rgba(168, 85, 247, 0.95)')
    grad.addColorStop(0.75, 'rgba(132, 204, 22, 0.7)')
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)')
    ctx.fillStyle = grad
    ctx.beginPath()
    ctx.arc(cx, cy, 28, 0, Math.PI * 2)
    ctx.fill()

    // Specular bubble ring + highlight
    ctx.strokeStyle = 'rgba(233, 213, 255, 0.95)'
    ctx.lineWidth = 2.5
    ctx.beginPath()
    ctx.arc(cx, cy, 21, 0, Math.PI * 2)
    ctx.stroke()
    ctx.fillStyle = 'rgba(255, 255, 255, 0.95)'
    ctx.beginPath()
    ctx.arc(cx - 7, cy - 8, 4.5, 0, Math.PI * 2)
    ctx.fill()
  }
  cachedToxicBubbleTexture = Texture.from(canvas)
  return cachedToxicBubbleTexture
}

/**
 * Pure zero-alpha additive toxic bubble-burst VFX for Poison onTurnStart ticks.
 * Every particle sprite gets its own dedicated ADDITIVE_LUMA_FRAG Filter (alpha = 0.0)
 * and destroys cleanly on completion so zero black silhouettes can ever cast.
 */
export function playToxicBubbleBurstOnPixi(
  parent: { addChild: (s: Sprite) => unknown; removeChild: (s: Sprite) => unknown },
  getCenter: () => { x: number; y: number; bodyH: number },
  opts: {
    ticker: { add: (fn: () => void) => void; remove: (fn: () => void) => void }
    durationMs?: number
    bubbleCount?: number
    onDone?: () => void
  },
): PlayHandle {
  const tex = getToxicBubbleTexture()
  const count = opts.bubbleCount ?? 12
  const durationMs = opts.durationMs ?? 680
  const baseCenter = getCenter()
  const spread = Math.max(24, baseCenter.bodyH * 0.65)
  const palette = [0xc084fc, 0xa855f7, 0x84cc16, 0x4ade80]

  type BubbleParticle = {
    sprite: Sprite
    angle: number
    radius: number
    rise: number
    delay: number
    baseScale: number
  }

  const particles: BubbleParticle[] = []
  for (let i = 0; i < count; i++) {
    const sp = new Sprite(tex)
    sp.anchor.set(0.5, 0.5)
    sp.blendMode = BLEND_MODES.ADD
    sp.tint = palette[i % palette.length]
    sp.filters = [createAdditiveLumaFilter()]
    const angle = (Math.PI * 2 * i) / count + ((i % 3) - 1) * 0.22
    const radius = spread * (0.35 + ((i * 37) % 10) * 0.07)
    const rise = spread * (0.65 + ((i * 23) % 10) * 0.08)
    const baseScale = Math.max(0.22, (baseCenter.bodyH / 120) * (0.32 + ((i * 19) % 5) * 0.09))
    sp.scale.set(0.01)
    sp.position.set(baseCenter.x, baseCenter.y)
    parent.addChild(sp)
    particles.push({
      sprite: sp,
      angle,
      radius,
      rise,
      delay: (i % 4) * 0.08,
      baseScale,
    })
  }

  let stopped = false
  const started = performance.now()

  const cleanup = () => {
    if (stopped) return
    stopped = true
    opts.ticker.remove(tick)
    for (const p of particles) {
      p.sprite.visible = false
      p.sprite.filters = null
      parent.removeChild(p.sprite)
      if (!p.sprite.destroyed) p.sprite.destroy()
    }
    particles.length = 0
  }

  const tick = () => {
    if (stopped) return
    const rawP = (performance.now() - started) / durationMs
    const center = getCenter()
    for (const p of particles) {
      const localP = Math.max(0, Math.min(1, (rawP - p.delay) / Math.max(0.15, 1 - p.delay)))
      if (localP <= 0 || localP >= 1) {
        p.sprite.visible = false
        continue
      }
      p.sprite.visible = true
      const easeOut = 1 - Math.pow(1 - localP, 2)
      const pop = localP < 0.72 ? Math.sin((localP / 0.72) * (Math.PI * 0.5)) : 1 + (localP - 0.72) * 1.4
      const fade = localP < 0.65 ? 1 : Math.max(0, 1 - (localP - 0.65) / 0.35)
      p.sprite.position.set(
        center.x + Math.cos(p.angle) * p.radius * easeOut,
        center.y + Math.sin(p.angle) * p.radius * 0.45 * easeOut - p.rise * localP,
      )
      p.sprite.scale.set(p.baseScale * pop)
      p.sprite.alpha = fade
    }
    if (rawP >= 1) {
      cleanup()
      opts.onDone?.()
    }
  }

  opts.ticker.add(tick)
  return {
    stop() {
      cleanup()
    },
  }
}
