import { Container, Graphics } from 'pixi.js'

export interface StageBgEntry {
  stageNum: number
  id: string
  label: string
  file: string
}

export const STAGE_BACKGROUNDS: StageBgEntry[] = [
  { stageNum: 1, id: 'stage_01', label: 'Stage 1 · Sunlit Meadow', file: 'stages/stage_01.webp' },
  { stageNum: 2, id: 'stage_02', label: 'Stage 2 · Emerald Forest', file: 'stages/stage_02.webp' },
  { stageNum: 3, id: 'stage_03', label: 'Stage 3 · Tidepool Reef', file: 'stages/stage_03.webp' },
  { stageNum: 4, id: 'stage_04', label: 'Stage 4 · Autumn Shrine', file: 'stages/stage_04.webp' },
  { stageNum: 5, id: 'stage_05', label: 'Stage 5 · Lava Caldera', file: 'stages/stage_05.webp' },
  { stageNum: 6, id: 'stage_06', label: 'Stage 6 · Crystal Cavern', file: 'stages/stage_06.webp' },
  { stageNum: 7, id: 'stage_07', label: 'Stage 7 · Sky Sanctuary', file: 'stages/stage_07.webp' },
  { stageNum: 8, id: 'stage_08', label: 'Stage 8 · Moonlit Sakura', file: 'stages/stage_08.webp' },
  { stageNum: 9, id: 'stage_09', label: 'Stage 9 · Frostpeak Ridge', file: 'stages/stage_09.webp' },
  { stageNum: 10, id: 'stage_10', label: 'Stage 10 · Crimson Eclipse', file: 'stages/stage_10.webp' },
]

export function getStageFileForTowerFloor(floor: number): string {
  const idx = ((Math.max(1, Math.floor(floor)) - 1) % 10) + 1
  return `stages/stage_${String(idx).padStart(2, '0')}.webp`
}

export function resolveStageNumFromFile(file: string): number {
  const m = file.match(/stage_(\d{2})\.webp/i)
  if (m) {
    const n = Number(m[1])
    if (n >= 1 && n <= 10) return n
  }
  const f = file.toLowerCase()
  if (f.includes('forest') || f.includes('bug')) return 2
  if (f.includes('aquatic') || f.includes('aqua') || f.includes('summer')) return 3
  if (f.includes('autumn')) return 4
  if (f.includes('beast') || f.includes('mech')) return 5
  if (f.includes('dusk') || f.includes('reptile')) return 6
  if (f.includes('dawn') || f.includes('bird')) return 7
  if (f.includes('lunar')) return 8
  if (f.includes('halloween') || f.includes('boss')) return 10
  return 1
}

interface Particle {
  x: number
  y: number
  vx: number
  vy: number
  size: number
  alpha: number
  phase: number
  color: number
}

const STAGE_PALETTES: Record<
  number,
  { pColor: number; pAlt: number; swayColor: number; glowColor: number; count: number }
> = {
  1: { pColor: 0xfef9c3, pAlt: 0xd9f99d, swayColor: 0x166534, glowColor: 0xfde047, count: 22 },
  2: { pColor: 0x4ade80, pAlt: 0x86efac, swayColor: 0x064e3b, glowColor: 0xa7f3d0, count: 26 },
  3: { pColor: 0x7dd3fc, pAlt: 0xe0f2fe, swayColor: 0x0e7490, glowColor: 0x38bdf8, count: 24 },
  4: { pColor: 0xf97316, pAlt: 0xef4444, swayColor: 0x7c2d12, glowColor: 0xfbbf24, count: 26 },
  5: { pColor: 0xfb923c, pAlt: 0xf43f5e, swayColor: 0x1c1917, glowColor: 0xea580c, count: 28 },
  6: { pColor: 0x22d3ee, pAlt: 0xc084fc, swayColor: 0x1e1b4b, glowColor: 0x67e8f9, count: 24 },
  7: { pColor: 0xffffff, pAlt: 0xfef08a, swayColor: 0x15803d, glowColor: 0xe0f2fe, count: 20 },
  8: { pColor: 0xf9a8d4, pAlt: 0xfbcfe8, swayColor: 0x4c1d95, glowColor: 0xf472b6, count: 28 },
  9: { pColor: 0xf8fafc, pAlt: 0xbae6fd, swayColor: 0x0f172a, glowColor: 0x34d399, count: 32 },
  10: { pColor: 0xf43f5e, pAlt: 0xfbbf24, swayColor: 0x2a0812, glowColor: 0xdc2626, count: 28 },
}

export class AnimatedStageBackdrop {
  readonly container = new Container()
  private leftSway = new Graphics()
  private rightSway = new Graphics()
  private overlayGfx = new Graphics()
  private particlesGfx = new Graphics()
  private particles: Particle[] = []
  private stageNum = 1
  private w = 800
  private h = 450
  private elapsed = 0

  constructor() {
    this.container.zIndex = -100
    this.container.eventMode = 'none'
    this.container.interactiveChildren = false
    this.container.addChild(this.overlayGfx, this.leftSway, this.rightSway, this.particlesGfx)
    this.rebuildStage()
  }

  setStage(stageNum: number): void {
    const clamped = Math.max(1, Math.min(10, Math.round(stageNum)))
    if (this.stageNum === clamped && this.particles.length > 0) return
    this.stageNum = clamped
    this.rebuildStage()
  }

  resize(w: number, h: number): void {
    if (w <= 0 || h <= 0) return
    const changed = Math.abs(this.w - w) > 2 || Math.abs(this.h - h) > 2
    this.w = w
    this.h = h
    if (changed) {
      this.drawSwaySilhouettes()
    }
  }

  private rebuildStage(): void {
    const pal = STAGE_PALETTES[this.stageNum] ?? STAGE_PALETTES[1]
    this.particles = []
    for (let i = 0; i < pal.count; i++) {
      this.particles.push(this.spawnParticle(i % 2 === 0 ? pal.pColor : pal.pAlt, true))
    }
    this.drawSwaySilhouettes()
  }

  private spawnParticle(color: number, randomY: boolean): Particle {
    const w = this.w
    const h = this.h
    const s = this.stageNum
    const x = Math.random() * w
    let y = randomY ? Math.random() * h : -12
    let vx = (Math.random() - 0.5) * 16
    let vy = 12 + Math.random() * 20

    if (s === 3 || s === 5 || s === 10) {
      y = randomY ? Math.random() * h : h + 12
      vy = -(16 + Math.random() * 26)
    } else if (s === 6) {
      y = randomY ? Math.random() * h : Math.random() * h * 0.85
      vy = -(4 + Math.random() * 10)
    } else if (s === 7) {
      y = Math.random() * h * 0.35
      vx = 8 + Math.random() * 14
      vy = (Math.random() - 0.5) * 3
    } else if (s === 8) {
      vx = -14 - Math.random() * 16
      vy = 14 + Math.random() * 18
    } else if (s === 9) {
      vx = -10 + Math.random() * 6
      vy = 22 + Math.random() * 22
    }

    return {
      x,
      y,
      vx,
      vy,
      size: 2 + Math.random() * 3.2,
      alpha: 0.35 + Math.random() * 0.5,
      phase: Math.random() * Math.PI * 2,
      color,
    }
  }

  private drawSwaySilhouettes(): void {
    const pal = STAGE_PALETTES[this.stageNum] ?? STAGE_PALETTES[1]
    const w = this.w
    const h = this.h
    this.leftSway.clear()
    this.rightSway.clear()

    this.leftSway.position.set(0, h * 0.42)
    this.leftSway.beginFill(pal.swayColor, 0.32)
    this.leftSway.drawEllipse(w * 0.02, -h * 0.08, w * 0.05, h * 0.16)
    this.leftSway.drawEllipse(w * 0.05, 0, w * 0.035, h * 0.12)
    this.leftSway.endFill()

    this.rightSway.position.set(w, h * 0.42)
    this.rightSway.beginFill(pal.swayColor, 0.32)
    this.rightSway.drawEllipse(-w * 0.02, -h * 0.08, w * 0.05, h * 0.16)
    this.rightSway.drawEllipse(-w * 0.05, 0, w * 0.035, h * 0.12)
    this.rightSway.endFill()
  }

  tick(dtSeconds: number): void {
    const dt = Math.min(0.05, Math.max(0.001, dtSeconds))
    this.elapsed += dt
    const w = this.w
    const h = this.h
    const pal = STAGE_PALETTES[this.stageNum] ?? STAGE_PALETTES[1]

    // Smooth sinusoidal edge foliage/structure sway
    const swayAngle = Math.sin(this.elapsed * 1.15) * 0.045
    this.leftSway.rotation = swayAngle
    this.rightSway.rotation = -swayAngle * 0.9

    // Stage-specific atmospheric overlay
    this.overlayGfx.clear()
    if (this.stageNum === 1 || this.stageNum === 2) {
      const pulse = 0.05 + Math.sin(this.elapsed * 0.9) * 0.025
      this.overlayGfx.beginFill(pal.glowColor, pulse)
      this.overlayGfx.drawPolygon([w * 0.15, 0, w * 0.32, 0, w * 0.48, h * 0.8, w * 0.25, h * 0.8])
      this.overlayGfx.endFill()
    } else if (this.stageNum === 9) {
      const pulse = 0.08 + Math.sin(this.elapsed * 1.2) * 0.04
      this.overlayGfx.beginFill(pal.glowColor, pulse)
      this.overlayGfx.drawEllipse(w * 0.5, h * 0.18, w * 0.42, h * 0.07)
      this.overlayGfx.endFill()
    } else if (this.stageNum === 10) {
      const sigilAlpha = 0.16 + Math.sin(this.elapsed * 2.0) * 0.06
      this.overlayGfx.lineStyle(2, 0xf43f5e, sigilAlpha)
      this.overlayGfx.drawEllipse(w * 0.5, h * 0.66, w * 0.22, h * 0.075)
      this.overlayGfx.lineStyle(1.5, 0xfbbf24, sigilAlpha * 0.8)
      this.overlayGfx.drawEllipse(w * 0.5, h * 0.66, w * 0.15, h * 0.05)
    }

    // Update & draw pooled ambient particles
    this.particlesGfx.clear()
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i]
      p.phase += dt * 2.2
      p.x += (p.vx + Math.sin(p.phase) * 10) * dt
      p.y += p.vy * dt

      const outY =
        this.stageNum === 3 || this.stageNum === 5 || this.stageNum === 10
          ? p.y < -16
          : this.stageNum === 7
            ? p.x > w + 20
            : p.y > h + 16
      if (outY || p.x < -24 || p.x > w + 24) {
        this.particles[i] = this.spawnParticle(p.color, false)
        continue
      }

      const alpha = p.alpha * (0.75 + 0.25 * Math.sin(p.phase))
      this.particlesGfx.beginFill(p.color, alpha)
      if (this.stageNum === 7) {
        this.particlesGfx.drawEllipse(p.x, p.y, p.size * 5, p.size * 1.8)
      } else if (this.stageNum === 4 || this.stageNum === 8 || this.stageNum === 2) {
        this.particlesGfx.drawEllipse(p.x, p.y, p.size * 1.4, p.size * 0.75)
      } else {
        this.particlesGfx.drawCircle(p.x, p.y, p.size)
      }
      this.particlesGfx.endFill()
    }
  }
}
