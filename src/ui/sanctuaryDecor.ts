import { Container, Graphics, Sprite, Texture } from 'pixi.js'
import type { Spine } from 'pixi-spine'
import { assetUrl } from '../loader/AssetLoader'
import {
  getDecorById,
  type DecorItemDef,
  type InteractiveToyKind,
  type PlacedDecor,
} from '../data/decorations'
import { createSummonDisplay } from '../renderer'
import {
  checkDecorPlacementValid,
  clampFloorPct,
  computeDecorZIndex,
  stepInteractiveBallPhysics,
  type BallVelocity,
} from './sanctuaryDecorPhysics'

export * from './sanctuaryDecorPhysics'

interface DecorNode {
  placed: PlacedDecor
  def: DecorItemDef
  container: Container
  visualWrap: Container
  footprint: Graphics
  baseScale: number
  isSpine: boolean
  bounceTimer: number
  bobPhase: number
}

export class SanctuaryDecorLayer {
  private nodes = new Map<string, DecorNode>()
  private ballVelocities = new Map<string, BallVelocity>()
  private toyCooldowns = new Map<string, number>()
  private loadToken = 0
  private roomW = 400
  private roomH = 300
  private decorateMode = false
  private selectedId: string | null = null
  private draggingId: string | null = null
  private dragStartPos: { xPct: number; yPct: number } | null = null
  private dragValid = true

  constructor(private stage: Container) {}

  setRoomSize(w: number, h: number) {
    this.roomW = Math.max(240, w)
    this.roomH = Math.max(180, h)
    this.syncTransforms()
  }

  setDecorateMode(active: boolean) {
    this.decorateMode = active
    if (!active) {
      this.selectedId = null
      this.draggingId = null
      this.dragStartPos = null
    }
    this.redrawFootprints()
  }

  isDecorateMode(): boolean {
    return this.decorateMode
  }

  getSelectedId(): string | null {
    return this.selectedId
  }

  selectDecor(id: string | null) {
    this.selectedId = id
    this.redrawFootprints()
  }

  getDraggingId(): string | null {
    return this.draggingId
  }

  destroy() {
    this.loadToken++
    this.clearNodes()
  }

  private clearNodes() {
    for (const node of this.nodes.values()) {
      this.stage.removeChild(node.container)
      node.container.destroy({ children: true, texture: false, baseTexture: false })
    }
    this.nodes.clear()
    this.ballVelocities.clear()
  }

  async syncPlacedList(placedList: readonly PlacedDecor[]) {
    const token = ++this.loadToken
    const wantedIds = new Set(placedList.map((p) => p.id))

    // Remove deleted nodes
    for (const [id, node] of this.nodes.entries()) {
      if (!wantedIds.has(id)) {
        this.stage.removeChild(node.container)
        node.container.destroy({ children: true, texture: false, baseTexture: false })
        this.nodes.delete(id)
        this.ballVelocities.delete(id)
      }
    }

    // Update existing or create missing nodes
    for (const placed of placedList) {
      const existing = this.nodes.get(placed.id)
      if (existing && existing.placed.itemId === placed.itemId) {
        existing.placed = placed
        continue
      }
      if (existing) {
        this.stage.removeChild(existing.container)
        existing.container.destroy({ children: true, texture: false, baseTexture: false })
        this.nodes.delete(placed.id)
      }
      const def = getDecorById(placed.itemId)
      if (!def) continue

      const built = await this.buildVisual(def)
      if (token !== this.loadToken) {
        built.visualWrap.destroy({ children: true, texture: false, baseTexture: false })
        return
      }
      const container = new Container()
      const footprint = new Graphics()
      container.addChild(footprint)
      container.addChild(built.visualWrap)
      this.stage.addChild(container)
      this.nodes.set(placed.id, {
        placed,
        def,
        container,
        visualWrap: built.visualWrap,
        footprint,
        baseScale: built.baseScale,
        isSpine: built.isSpine,
        bounceTimer: 0,
        bobPhase: Math.random() * Math.PI * 2,
      })
    }

    this.syncTransforms()
    this.redrawFootprints()
  }

  private async buildVisual(
    def: DecorItemDef,
  ): Promise<{ visualWrap: Container; baseScale: number; isSpine: boolean }> {
    const wrap = new Container()
    const v = def.visual

    if (v.kind === 'summon') {
      try {
        const res = await createSummonDisplay(v.folder, v.base)
        if (res.isSpine) {
          const spine = res.display as Spine
          spine.scale.set(v.scale, v.scale)
          wrap.addChild(spine as never)
          return { visualWrap: wrap, baseScale: 1, isSpine: true }
        }
        const sp = res.display as Sprite
        sp.anchor.set(0.5, 0.94)
        sp.scale.set(v.scale * 2.2)
        wrap.addChild(sp)
        return { visualWrap: wrap, baseScale: 1, isSpine: false }
      } catch {
        const tex = await Texture.fromURL(assetUrl(v.fallbackImage)).catch(() => Texture.EMPTY)
        const sp = new Sprite(tex)
        sp.anchor.set(0.5, 0.92)
        sp.scale.set(0.55)
        wrap.addChild(sp)
        return { visualWrap: wrap, baseScale: 1, isSpine: false }
      }
    }

    if (v.kind === 'sprite') {
      const tex = await Texture.fromURL(assetUrl(v.imagePath)).catch(() => Texture.EMPTY)
      if (v.tintGlow) {
        const glow = new Graphics()
        glow.beginFill(parseInt(v.tintGlow.replace('#', ''), 16), 0.24)
        glow.drawCircle(0, -24, 24)
        glow.endFill()
        wrap.addChild(glow)
      }
      const sp = new Sprite(tex)
      sp.anchor.set(0.5, 0.92)
      sp.scale.set(v.scale)
      wrap.addChild(sp)
      return { visualWrap: wrap, baseScale: 1, isSpine: false }
    }

    if (v.kind === 'badge-crest') {
      const accentHex = parseInt(v.accent.replace('#', ''), 16)
      const glowHex = parseInt(v.glow.replace('#', ''), 16)
      const shrine = new Graphics()
      // Shadow + stone pedestal
      shrine.beginFill(0x000000, 0.32)
      shrine.drawEllipse(0, 2, 22, 7)
      shrine.endFill()
      shrine.beginFill(0x1f1230, 0.95)
      shrine.lineStyle(2, accentHex, 0.95)
      shrine.drawRoundedRect(-16, -12, 32, 13, 5)
      shrine.endFill()
      // Radiant halo
      shrine.lineStyle(0)
      shrine.beginFill(glowHex, 0.26)
      shrine.drawCircle(0, -32, 22)
      shrine.endFill()
      shrine.lineStyle(2, glowHex, 0.9)
      shrine.drawCircle(0, -32, 17)
      wrap.addChild(shrine)

      const tex = await Texture.fromURL(assetUrl(v.imagePath)).catch(() => Texture.EMPTY)
      const icon = new Sprite(tex)
      icon.anchor.set(0.5, 0.5)
      icon.position.set(0, -32)
      icon.scale.set(0.45)
      wrap.addChild(icon)
      return { visualWrap: wrap, baseScale: 1, isSpine: false }
    }

    // Procedural handcrafted cozy Lunacia props
    const g = new Graphics()
    if (v.shape === 'rug') {
      g.beginFill(0x7c2d12, 0.92)
      g.lineStyle(2.5, 0xfbbf24, 0.95)
      g.drawEllipse(0, 0, 52, 20)
      g.endFill()
      g.lineStyle(1.5, 0xfef3c7, 0.75)
      g.beginFill(0xb45309, 0.85)
      g.drawEllipse(0, 0, 38, 13)
      g.endFill()
      g.lineStyle(0)
      g.beginFill(0xfde047, 0.9)
      g.drawEllipse(0, 0, 14, 5)
      g.endFill()
    } else if (v.shape === 'berry-basket') {
      g.beginFill(0x000000, 0.26)
      g.drawEllipse(0, 3, 21, 6)
      g.endFill()
      // Woven basket
      g.beginFill(0xb45309, 1)
      g.lineStyle(2, 0x78350f, 1)
      g.drawRoundedRect(-17, -18, 34, 19, 7)
      g.endFill()
      g.lineStyle(2, 0xd97706, 0.9)
      g.arc(0, -16, 14, Math.PI, 0)
      // Berries
      g.lineStyle(0)
      const berries = [
        { x: -8, y: -19, c: 0xef4444 },
        { x: 0, y: -22, c: 0xf43f5e },
        { x: 8, y: -19, c: 0xa855f7 },
        { x: -4, y: -15, c: 0xfb7185 },
        { x: 5, y: -15, c: 0xef4444 },
      ]
      for (const b of berries) {
        g.beginFill(b.c, 1)
        g.drawCircle(b.x, b.y, 5)
        g.endFill()
      }
      g.beginFill(0x22c55e, 1)
      g.drawEllipse(2, -26, 6, 2.5)
      g.endFill()
    } else if (v.shape === 'moonshard-lamp') {
      g.beginFill(0x000000, 0.28)
      g.drawEllipse(0, 3, 18, 6)
      g.endFill()
      // Warm glow aura
      g.beginFill(0xfde047, 0.22)
      g.drawCircle(0, -38, 26)
      g.endFill()
      // Wooden post
      g.beginFill(0x78350f, 1)
      g.lineStyle(1.5, 0x451a03, 1)
      g.drawRoundedRect(-4, -36, 8, 36, 3)
      g.drawRoundedRect(-12, -5, 24, 7, 3)
      g.endFill()
      // Crescent orb lantern
      g.lineStyle(2, 0xfef08a, 1)
      g.beginFill(0xf59e0b, 0.95)
      g.drawCircle(0, -40, 12)
      g.endFill()
      g.lineStyle(0)
      g.beginFill(0xfef9c3, 1)
      g.drawCircle(-3, -42, 6)
      g.endFill()
    } else if (v.shape === 'scratching-post') {
      g.beginFill(0x000000, 0.28)
      g.drawEllipse(0, 3, 22, 7)
      g.endFill()
      // Base pad
      g.beginFill(0x92400e, 1)
      g.lineStyle(2, 0x451a03, 1)
      g.drawRoundedRect(-18, -7, 36, 10, 4)
      g.endFill()
      // Sisal pillar
      g.beginFill(0xd6b27c, 1)
      g.lineStyle(2, 0x78350f, 1)
      g.drawRoundedRect(-7, -42, 14, 36, 4)
      g.endFill()
      g.lineStyle(1.5, 0xa16207, 0.85)
      for (let y = -36; y <= -12; y += 6) {
        g.moveTo(-6, y)
        g.lineTo(6, y + 2)
      }
      // Top perch + dangling pom
      g.beginFill(0xf59e0b, 1)
      g.lineStyle(2, 0x78350f, 1)
      g.drawRoundedRect(-14, -47, 28, 8, 4)
      g.endFill()
      g.lineStyle(1.5, 0xfef3c7, 0.9)
      g.moveTo(11, -39)
      g.lineTo(13, -27)
      g.lineStyle(0)
      g.beginFill(0xf43f5e, 1)
      g.drawCircle(13, -25, 4.5)
      g.endFill()
    } else if (v.shape === 'music-box') {
      g.beginFill(0x000000, 0.28)
      g.drawEllipse(0, 3, 22, 7)
      g.endFill()
      // Ornate wooden chest
      g.beginFill(0x7c2d12, 1)
      g.lineStyle(2, 0xfbbf24, 1)
      g.drawRoundedRect(-18, -22, 36, 22, 5)
      g.endFill()
      // Horn gramophone cone
      g.beginFill(0xf59e0b, 1)
      g.lineStyle(2, 0x92400e, 1)
      g.moveTo(0, -22)
      g.lineTo(14, -40)
      g.lineTo(22, -32)
      g.lineTo(4, -20)
      g.closePath()
      g.endFill()
      g.beginFill(0xfef08a, 1)
      g.drawCircle(18, -36, 5)
      g.endFill()
    }
    wrap.addChild(g)
    return { visualWrap: wrap, baseScale: 1, isSpine: false }
  }

  private getResponsiveScale(): number {
    // Scales smoothly between mobile portrait (~360px) and desktop (~720px)
    return Math.max(0.74, Math.min(1.12, this.roomW / 470))
  }

  syncTransforms() {
    const scaleFactor = this.getResponsiveScale()
    for (const node of this.nodes.values()) {
      const px = (node.placed.xPct / 100) * this.roomW
      const py = (node.placed.yPct / 100) * this.roomH
      node.container.position.set(px, py)
      node.container.zIndex = computeDecorZIndex(node.placed, node.def, this.roomH)
      const dir = node.placed.flipX ? -1 : 1
      const s = node.baseScale * scaleFactor
      node.visualWrap.scale.set(dir * s, s)
    }
    this.redrawFootprints()
  }

  private redrawFootprints() {
    for (const [id, node] of this.nodes.entries()) {
      const g = node.footprint
      g.clear()
      const showOutline = this.decorateMode || this.selectedId === id || this.draggingId === id
      const rxPx = (node.def.radiusXPct / 100) * this.roomW
      const ryPx = (node.def.radiusYPct / 100) * this.roomH

      if (!showOutline) {
        if (node.def.solid && !node.def.walkable) {
          g.beginFill(0x000000, 0.22)
          g.drawEllipse(0, 2, Math.max(14, rxPx * 0.85), Math.max(5, ryPx * 0.72))
          g.endFill()
        }
        continue
      }

      const isDragging = this.draggingId === id
      const isSelected = this.selectedId === id
      const color = isDragging
        ? this.dragValid
          ? 0x22c55e
          : 0xef4444
        : isSelected
          ? 0xfacc15
          : node.def.walkable
            ? 0x38bdf8
            : 0x4ade80

      g.lineStyle(isDragging || isSelected ? 2.5 : 1.5, color, 0.95)
      g.beginFill(color, isDragging ? 0.28 : isSelected ? 0.2 : 0.12)
      g.drawEllipse(0, 0, Math.max(16, rxPx), Math.max(7, ryPx))
      g.endFill()
    }
  }

  /**
   * Hit-test placed decorations at local canvas coordinates (lx, ly).
   * Returns topmost hit ID (preferring front items first).
   */
  hitTest(lx: number, ly: number): string | null {
    const sorted = Array.from(this.nodes.values()).sort(
      (a, b) => b.container.zIndex - a.container.zIndex,
    )
    for (const node of sorted) {
      const px = node.container.x
      const py = node.container.y
      const hitCenterY = node.def.walkable ? py : py - 20
      const hitRx = Math.max(26, (node.def.radiusXPct / 100) * this.roomW * 1.25)
      const hitRy = node.def.walkable
        ? Math.max(18, (node.def.radiusYPct / 100) * this.roomH * 1.35)
        : 34
      const nx = (lx - px) / hitRx
      const ny = (ly - hitCenterY) / hitRy
      if (nx * nx + ny * ny <= 1) {
        return node.placed.id
      }
    }
    return null
  }

  beginDrag(placedId: string): boolean {
    const node = this.nodes.get(placedId)
    if (!node) return false
    this.selectedId = placedId
    this.draggingId = placedId
    this.dragStartPos = { xPct: node.placed.xPct, yPct: node.placed.yPct }
    this.dragValid = true
    this.redrawFootprints()
    return true
  }

  moveDrag(
    lx: number,
    ly: number,
    allPlaced: readonly PlacedDecor[],
  ): { valid: boolean; reason?: string } | null {
    if (!this.draggingId) return null
    const node = this.nodes.get(this.draggingId)
    if (!node) return null

    const rawX = (lx / this.roomW) * 100
    const rawY = (ly / this.roomH) * 100
    const clamped = clampFloorPct(rawX, rawY)
    node.placed.xPct = Number(clamped.xPct.toFixed(2))
    node.placed.yPct = Number(clamped.yPct.toFixed(2))

    const check = checkDecorPlacementValid(
      {
        itemId: node.placed.itemId,
        xPct: node.placed.xPct,
        yPct: node.placed.yPct,
        ignoreId: node.placed.id,
      },
      allPlaced,
    )
    this.dragValid = check.valid
    this.syncTransforms()
    return check
  }

  endDrag(allPlaced: readonly PlacedDecor[]): {
    placedId: string
    committed: boolean
    xPct: number
    yPct: number
    reason?: string
  } | null {
    if (!this.draggingId) return null
    const id = this.draggingId
    const node = this.nodes.get(id)
    const fallback = this.dragStartPos
    this.draggingId = null
    this.dragStartPos = null
    if (!node) return null

    const check = checkDecorPlacementValid(
      {
        itemId: node.placed.itemId,
        xPct: node.placed.xPct,
        yPct: node.placed.yPct,
        ignoreId: node.placed.id,
      },
      allPlaced,
    )

    if (!check.valid && fallback) {
      node.placed.xPct = fallback.xPct
      node.placed.yPct = fallback.yPct
      this.dragValid = true
      this.syncTransforms()
      return {
        placedId: id,
        committed: false,
        xPct: fallback.xPct,
        yPct: fallback.yPct,
        reason: check.reason,
      }
    }

    this.dragValid = true
    this.syncTransforms()
    return {
      placedId: id,
      committed: true,
      xPct: node.placed.xPct,
      yPct: node.placed.yPct,
    }
  }

  /**
   * Triggers interactive toy physics/visual reaction when bumped or dropped near by an Axie.
   * Returns a fun emote label if triggered (debounced per toy so it doesn't spam every frame).
   */
  triggerToyReaction(
    placedId: string,
    toyKind: InteractiveToyKind,
    pushDirX: number,
    pushDirY: number,
  ): { triggered: boolean; emote: string; x: number; y: number } | null {
    const node = this.nodes.get(placedId)
    if (!node) return null
    const now = performance.now()
    const last = this.toyCooldowns.get(placedId) ?? 0
    if (now - last < 1200) return null
    this.toyCooldowns.set(placedId, now)

    node.bounceTimer = 1.0

    if (toyKind === 'ball') {
      const mag = Math.hypot(pushDirX, pushDirY) || 1
      this.ballVelocities.set(placedId, {
        vxPct: (pushDirX / mag) * 0.95,
        vyPct: (pushDirY / mag) * 0.55,
      })
      return { triggered: true, emote: '🏐 Boing!', x: node.container.x, y: node.container.y - 34 }
    }
    if (toyKind === 'scratch') {
      return { triggered: true, emote: '🐾 Scritch!', x: node.container.x, y: node.container.y - 44 }
    }
    return { triggered: true, emote: '🎵 ♪ ♫', x: node.container.x, y: node.container.y - 42 }
  }

  /**
   * Per-frame animation & rolling ball physics tick.
   * Returns true if any ball moved and its position should be persisted once settled.
   */
  tick(dt: number, allPlaced: PlacedDecor[], onBallSettled?: (ball: PlacedDecor) => void) {
    const scaleFactor = this.getResponsiveScale()

    for (const [id, node] of this.nodes.entries()) {
      node.bobPhase += dt * 0.06
      const dir = node.placed.flipX ? -1 : 1
      const s = node.baseScale * scaleFactor

      // Rolling bounce-ball physics
      const vel = this.ballVelocities.get(id)
      if (vel) {
        const moving = stepInteractiveBallPhysics(node.placed, vel, allPlaced, dt)
        if (moving) {
          node.container.position.set(
            (node.placed.xPct / 100) * this.roomW,
            (node.placed.yPct / 100) * this.roomH,
          )
          node.container.zIndex = computeDecorZIndex(node.placed, node.def, this.roomH)
          node.visualWrap.rotation += vel.vxPct * 0.14 * dt
        } else {
          this.ballVelocities.delete(id)
          node.visualWrap.rotation = 0
          onBallSettled?.(node.placed)
        }
      }

      if (node.bounceTimer > 0) {
        node.bounceTimer = Math.max(0, node.bounceTimer - dt * 0.045)
        const squash = Math.sin(node.bounceTimer * Math.PI * 3) * 0.16 * node.bounceTimer
        node.visualWrap.scale.set(dir * s * (1 + squash), s * (1 - squash))
        node.visualWrap.y = -Math.abs(Math.sin(node.bounceTimer * Math.PI * 2)) * 10 * node.bounceTimer
      } else {
        node.visualWrap.scale.set(dir * s, s)
        // Subtle floating bob on Nightmare crests & lamps
        if (node.def.visual.kind === 'badge-crest') {
          node.visualWrap.y = Math.sin(node.bobPhase) * 2.5
        } else {
          node.visualWrap.y = 0
        }
      }
    }
  }

  getNodeScreenPos(placedId: string): { x: number; y: number } | null {
    const node = this.nodes.get(placedId)
    if (!node) return null
    return { x: node.container.x, y: node.container.y }
  }
}
