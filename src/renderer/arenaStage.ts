import { Application, Container, Graphics, Sprite, Text, TextStyle, Texture } from 'pixi.js'
import type { Spine } from 'pixi-spine'
import { assetUrl } from '../loader/AssetLoader'
import {
  AnimatedStageBackdrop,
  resolveStageNumFromFile,
} from './animatedStageBg'
import type {
  AxieUnit,
  GridPosIndex,
  HitStepOutcome,
  PoisonTickEvent,
  PveIntent,
  StatusId,
  SummonSlot,
  SummonUnit,
  TeamSide,
} from '../engine'
import {
  AdditiveAtlas,
  playOnCanvas,
  playOnPixi,
  playToxicBubbleBurstOnPixi,
  type Anchors,
  type PlayHandle,
} from './additiveVfx'
import {
  FAINT_ANIMS,
  IDLE,
  VICTORY_ANIMS,
  createAxieSpine,
  createAxieSpineFromCombo,
  createChimeraSpine,
  createStarterDisplay,
  createSummonDisplay,
  fallbacksFor,
  playAnim,
} from './mixerAxie'
import { SfxPlayer } from './sfxPlayer'
import {
  loadClip,
  loadSkillVfxCatalog,
  type ClipEvent,
  type SkillVfxEntry,
  type VfxClip,
} from './vfxClip'

const MAX_SIZE = 0.145
const MIXER_BODY = 875

export type LayerMode = 'dom' | 'pixi'

const STATUS_ICON_FILES: Record<StatusId | 'shield', string> = {
  bleed: 'debuff_bleed.png',
  feather: 'buff_feather.png',
  rage: 'buff_rage.png',
  fury: 'buff_fury.png',
  poison: 'debuff_poison.png',
  leaf: 'buff_leaf.png',
  bubble: 'buff_bubble.png',
  bubble_bomb: 'buff_bubble_bomb.png',
  orange_feather: 'counter_feather_dmg.png',
  spike: 'buff_spike.png',
  bloodspike: 'buff_bloodspike.png',
  bulwark: 'buff_bulwark.png',
  meditate: 'buff_meditate.png',
  silence_whisper: 'buff_cleanser.png',
  cuckoo: 'buff_feather.png',
  good_luck: 'buff_cleanser.png',
  turnip_rocket: 'turnip_rocket.png',
  taunt: 'neutral_taunt.png',
  stealth: 'buff_stealth.png',
  fragile: 'debuff_fragile.png',
  weak: 'debuff_weak.png',
  vulnerable: 'debuff_vulnerable.png',
  heal_block: 'debuff_heal_block.png',
  sleep: 'debuff_sleep.png',
  fear: 'debuff_fear.png',
  cocoon: 'buff_cocoon.png',
  cunning: 'buff_cunning.png',
  stunned: 'debuff_stunned.png',
  hex: 'debuff_hex.png',
  cleanser: 'buff_cleanser.png',
  alert: 'buff_alert.png',
  dmg_boost: 'buff_dmg_boost.png',
  healing_boost: 'buff_healing_boost.png',
  shield_boost: 'buff_shield_boost.png',
  death_mark: 'debuff_death_mark.png',
  doubt: 'debuff_doubt.png',
  disarmed: 'debuff_disarmed.png',
  silence: 'debuff_silence.png',
  shield: 'buff_shield_boost.png',
}

/** True persistent looping buff/status VFX auras (only continuous states loop; apply buffs play once!) */
export const STATUS_LOOP_VFX_MAP: Partial<Record<StatusId, string>> = {
  fury: 'fury_form',
  stunned: 'stunned',
  sleep: 'sleep',
}

/** One-shot apply burst VFX played ONCE whenever stacks are gained (never looped!) */
export const STATUS_ONESHOT_VFX_MAP: Partial<Record<StatusId, string>> = {
  rage: 'rage',
  leaf: 'leaf',
  feather: 'feather',
  bubble: 'bubble',
  bubble_bomb: 'bubble',
  cleanser: 'cleanser',
  stealth: 'stealth',
  taunt: 'taunt',
  poison: 'poison_apply',
  bleed: 'bleed_apply',
  cocoon: 'shield_boost',
  fear: 'fear',
  hex: 'hex',
  weak: 'weak',
  vulnerable: 'vulnerable',
  fragile: 'fragile',
  heal_block: 'heal_block',
  dmg_boost: 'dmg_boost',
  healing_boost: 'healing_boost',
  shield_boost: 'shield_boost',
  death_mark: 'death_mark_apply',
  doubt: 'doubt',
  disarmed: 'disarmed',
  silence: 'silence',
}

const statusIconTexCache = new Map<string, Texture>()

function getStatusIconTexture(key: StatusId | 'shield'): Texture {
  const cached = statusIconTexCache.get(key)
  if (cached) return cached
  const tex = Texture.from(assetUrl(`/assets/status-icons/${STATUS_ICON_FILES[key]}`))
  statusIconTexCache.set(key, tex)
  return tex
}

type UnitVisual = {
  unit: AxieUnit
  spine: Spine
  hud: Container
  hpBg: Graphics
  hpFill: Graphics
  hpText: Text
  shieldIcon: Sprite
  shieldText: Text
  intentIcon: Sprite
  intentText: Text
  statusIconsLayer: Container
  statusText: Text
  powerText: Text
  ring: Graphics
}

type SummonVisual = {
  unit: SummonUnit
  display: Spine | Sprite
  isSpine: boolean
  hud: Container
  hpBg: Graphics
  hpFill: Graphics
  hpText: Text
  badgeText: Text
  tauntIcon: Sprite
  ring: Graphics
}

const HP_STYLE = new TextStyle({
  fontFamily: 'Nunito, Fredoka, system-ui, sans-serif',
  fontSize: 11,
  fontWeight: '700',
  fill: '#ffffff',
  stroke: '#000000',
  strokeThickness: 3,
})

const BADGE_STYLE = new TextStyle({
  fontFamily: 'Nunito, Fredoka, system-ui, sans-serif',
  fontSize: 10,
  fontWeight: '700',
  fill: '#e2e8f0',
  stroke: '#020617',
  strokeThickness: 2.5,
})

const POWER_BADGE_STYLE = new TextStyle({
  fontFamily: 'Nunito, Fredoka, system-ui, sans-serif',
  fontSize: 9.5,
  fontWeight: '800',
  fill: '#facc15',
  stroke: '#020617',
  strokeThickness: 2.5,
})

const STACK_STYLE = new TextStyle({
  fontFamily: 'Nunito, Fredoka, system-ui, sans-serif',
  fontSize: 9,
  fontWeight: '900',
  fill: '#ffffff',
  stroke: '#020617',
  strokeThickness: 2.5,
})

const FLOAT_STYLE = new TextStyle({
  fontFamily: 'Nunito, Fredoka, system-ui, sans-serif',
  fontSize: 20,
  fontWeight: '900',
  fill: '#ffffff',
  stroke: '#020617',
  strokeThickness: 4,
})

export class ArenaStage {
  app: Application
  vfxRoot = new Container()
  shadowLayer = new Graphics()
  ringLayer = new Container()
  hudLayer = new Container()
  floatLayer = new Container()
  castGlowLayer = new Graphics()
  sfx = new SfxPlayer()
  layer: LayerMode = 'dom'

  private visuals = new Map<string, UnitVisual>()
  private summonVisuals = new Map<string, SummonVisual>()
  private pendingSummonIds = new Set<string>()
  private validTargetIds = new Set<string>()
  private summonDropSide: TeamSide | null = null
  private hoveredSummonSlot: SummonSlot | null = null
  private summonSlotLayer = new Graphics()
  private pveIntentsByUnitId = new Map<string, PveIntent>()
  private hoveredTargetId: string | null = null
  private arenaCastHighlight = false

  private clipCache = new Map<string, AdditiveAtlas>()
  private skillVfxMap = new Map<string, SkillVfxEntry>()
  private statusAuraLayer = new Container()
  private statusLoopHandles = new Map<string, Map<string, PlayHandle>>()
  private statusLoopLoading = new Set<string>()
  private prevStatusStacks = new Map<string, Map<StatusId, number>>()
  private prevFuryUnitIds = new Set<string>()
  private unitHitCleanup = new Map<string, () => void>()
  private activeVfxHandles = new Set<PlayHandle>()
  private lastPoisonApplyAt = new Map<string, number>()
  private playing?: PlayHandle
  private resizeObserver?: ResizeObserver
  private resizeDebounceTimer: ReturnType<typeof setTimeout> | null = null
  private boundViewportChange?: () => void
  private stageBackdrop = new AnimatedStageBackdrop()

  onEvent?: (evt: ClipEvent & { time: number }) => void
  onStatus?: (msg: string) => void

  constructor(
    readonly host: HTMLElement,
    readonly overlay: HTMLCanvasElement,
  ) {
    this.app = new Application({
      resizeTo: host,
      backgroundAlpha: 0,
      antialias: true,
      resolution: Math.min(2, window.devicePixelRatio || 1),
      autoDensity: true,
    })
    host.appendChild(this.app.view as HTMLCanvasElement)
    this.app.stage.sortableChildren = true
    this.app.stage.addChild(this.stageBackdrop.container)
    this.app.ticker.add((delta) => this.stageBackdrop.tick(delta / 60))
    this.shadowLayer.zIndex = -30
    this.ringLayer.zIndex = -20
    this.summonSlotLayer.zIndex = -10
    this.castGlowLayer.zIndex = -5
    this.statusAuraLayer.zIndex = 2000
    this.hudLayer.zIndex = 2500
    this.hudLayer.eventMode = 'none'
    this.hudLayer.interactiveChildren = false
    this.vfxRoot.zIndex = 3000
    this.floatLayer.zIndex = 3500
    this.floatLayer.eventMode = 'none'
    this.floatLayer.interactiveChildren = false
    this.app.stage.addChild(this.shadowLayer)
    this.app.stage.addChild(this.ringLayer)
    this.app.stage.addChild(this.summonSlotLayer)
    this.app.stage.addChild(this.castGlowLayer)
    this.app.stage.addChild(this.statusAuraLayer)
    this.app.stage.addChild(this.hudLayer)
    this.app.stage.addChild(this.vfxRoot)
    this.app.stage.addChild(this.floatLayer)

    this.syncOverlay()
    this.app.renderer.on('resize', () => {
      this.layout()
      this.syncOverlay()
    })
    this.resizeObserver = new ResizeObserver(() => {
      this.syncBattleLayout()
    })
    this.resizeObserver.observe(host)
    this.boundViewportChange = () => {
      if (this.resizeDebounceTimer !== null) clearTimeout(this.resizeDebounceTimer)
      this.resizeDebounceTimer = setTimeout(() => {
        this.resizeDebounceTimer = null
        this.syncBattleLayout()
      }, 80)
    }
    window.addEventListener('resize', this.boundViewportChange)
    window.addEventListener('orientationchange', this.boundViewportChange)
    window.visualViewport?.addEventListener('resize', this.boundViewportChange)
  }

  private isPortraitViewport(w: number, h: number): boolean {
    if (typeof document !== 'undefined') {
      const attr = document.documentElement.dataset.orientation
      if (attr === 'portrait') return true
      if (attr === 'landscape') return false
    }
    if (typeof window !== 'undefined') {
      const vw = window.visualViewport?.width ?? window.innerWidth
      const vh = window.visualViewport?.height ?? window.innerHeight
      return vh > vw
    }
    return h > w
  }

  /**
   * Single unified resize/relayout entrypoint: resizes PixiJS renderer + additive VFX overlay canvas,
   * recomputes 6-slot anchors, Spine/summon scales, y-depth zIndex, and hitboxes in place.
   */
  syncBattleLayout() {
    const w = this.host.clientWidth || window.innerWidth
    const h = this.host.clientHeight || window.innerHeight
    if (w > 0 && h > 0) {
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      if (this.app.renderer.resolution !== dpr) {
        this.app.renderer.resolution = dpr
      }
      this.app.renderer.resize(w, h)
    }
    this.layout()
    this.syncOverlay()
  }

  private syncOverlay() {
    const w = Math.max(1, this.host.clientWidth)
    const h = Math.max(1, this.host.clientHeight)
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    const bufW = Math.max(1, Math.floor(w * dpr))
    const bufH = Math.max(1, Math.floor(h * dpr))
    const ctx = this.overlay.getContext('2d')
    if (this.overlay.width !== bufW || this.overlay.height !== bufH) {
      this.overlay.width = bufW
      this.overlay.height = bufH
    }
    this.overlay.style.width = `${w}px`
    this.overlay.style.height = `${h}px`
    if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  }

  async bootTeams(playerTeam: AxieUnit[], enemyTeam: AxieUnit[]) {
    this.onStatus?.('Booting 3v3 Spine Axies…')
    void loadSkillVfxCatalog()
      .then((cat) => {
        for (const item of cat.items) {
          if (item.vfxId && !this.skillVfxMap.has(item.vfxId)) {
            this.skillVfxMap.set(item.vfxId, item)
          }
        }
      })
      .catch(() => {})
    const allUnits = [...playerTeam, ...enemyTeam]
    const fallbackCombo = {
      body: 'body-normal',
      eyes: 'aquatic-02',
      ears: 'aquatic-04',
      horn: 'aquatic-06',
      mouth: 'aquatic-02',
      back: 'aquatic-08',
      tail: 'aquatic-10',
      colorVariant: 14,
    }
    const spines = await Promise.all(
      allUnits.map((u) => {
        const p = u.chimeraId
          ? createChimeraSpine(u.chimeraId)
          : u.starterAxieId
            ? createStarterDisplay(u.starterAxieId, !!u.awakened)
            : u.combo
              ? createAxieSpineFromCombo(u.combo, {
                  partStages: u.partStages,
                  partVariants: u.partVariants,
                })
              : createAxieSpine(u.genes)
        return p.catch(() =>
          createAxieSpineFromCombo(u.combo ?? fallbackCombo, {
            preferLocalFast: true,
            partStages: u.partStages,
            partVariants: u.partVariants,
          }),
        )
      }),
    )

    for (const unitId of Array.from(this.statusLoopHandles.keys())) {
      this.stopAllStatusLoopsForUnit(unitId)
    }
    for (const h of this.activeVfxHandles) h.stop()
    this.activeVfxHandles.clear()
    this.lastPoisonApplyAt.clear()
    for (const cancel of this.unitHitCleanup.values()) cancel()
    this.unitHitCleanup.clear()
    this.prevFuryUnitIds.clear()
    this.prevStatusStacks.clear()

    for (const v of this.visuals.values()) {
      v.spine.destroy({ children: true, texture: false, baseTexture: false })
      v.hud.destroy({ children: true })
      v.ring.destroy()
    }
    this.visuals.clear()
    for (const sv of this.summonVisuals.values()) {
      sv.display.destroy()
      sv.hud.destroy({ children: true })
      sv.ring.destroy()
    }
    this.summonVisuals.clear()
    this.pendingSummonIds.clear()

    allUnits.forEach((unit, idx) => {
      const spine = spines[idx]
      const hud = new Container()
      const hpBg = new Graphics()
      const hpFill = new Graphics()
      const hpText = new Text(`${unit.hp}/${unit.maxHp}`, HP_STYLE)
      hpText.anchor.set(0.5, 0.5)

      const shieldIcon = new Sprite(getStatusIconTexture('shield'))
      shieldIcon.anchor.set(0, 0.5)
      shieldIcon.width = 13
      shieldIcon.height = 13
      shieldIcon.visible = false

      const shieldText = new Text('', BADGE_STYLE)
      shieldText.anchor.set(0, 0.5)

      const intentIcon = new Sprite(Texture.EMPTY)
      intentIcon.anchor.set(1, 1)
      intentIcon.width = 20
      intentIcon.height = 20
      intentIcon.visible = false

      const intentText = new Text('', BADGE_STYLE)
      intentText.anchor.set(0, 1)

      const statusIconsLayer = new Container()

      const statusText = new Text('', BADGE_STYLE)
      statusText.anchor.set(0.5, 0)

      const powerText = new Text('', POWER_BADGE_STYLE)
      powerText.anchor.set(0.5, 0)

      const ring = new Graphics()
      hud.addChild(
        hpBg,
        hpFill,
        hpText,
        shieldIcon,
        shieldText,
        intentIcon,
        intentText,
        statusIconsLayer,
        statusText,
        powerText,
      )

      // Keep every Spine container at clean baseline (no shared filters, no permanent color tinting)
      spine.tint = unit.hp > 0 ? 0xffffff : 0x64748b
      spine.filters = []
      this.app.stage.addChild(spine as never)
      this.ringLayer.addChild(ring)
      this.hudLayer.addChild(hud)
      playAnim(spine, IDLE, true)

      this.visuals.set(unit.id, {
        unit,
        spine,
        hud,
        hpBg,
        hpFill,
        hpText,
        shieldIcon,
        shieldText,
        intentIcon,
        intentText,
        statusIconsLayer,
        statusText,
        powerText,
        ring,
      })
    })

    // Ensure overlays stay on top of spines
    this.app.stage.addChild(this.hudLayer)
    this.app.stage.addChild(this.vfxRoot)
    this.app.stage.addChild(this.floatLayer)

    this.syncUnits(playerTeam, enemyTeam)
    this.layout()
    this.onStatus?.('3v3 Arena ready')
  }

  private getSlotCoords(
    side: TeamSide,
    slot: 0 | 1 | 2,
    w: number,
    h: number,
    posIndex?: GridPosIndex,
  ) {
    const isPortrait = this.isPortraitViewport(w, h)
    const pos =
      typeof posIndex === 'number' && posIndex >= 0 && posIndex <= 5
        ? posIndex
        : ([1, 0, 4][slot] ?? 1)

    if (isPortrait) {
      // Portrait: 2 staggered vertical columns x 3 rows per team (Top 64% Arena)
      // Bottom row nudged to y=79% so below-foot HP bars & status badges sit cleanly above the divider
      const p1Portrait: Record<number, [number, number]> = {
        3: [0.16, 0.46], // Back Top
        4: [0.16, 0.62], // Back Mid
        5: [0.16, 0.77], // Back Bottom
        0: [0.38, 0.51], // Front Top (staggered downward)
        1: [0.38, 0.67], // Front Mid
        2: [0.38, 0.82], // Front Bottom
      }
      const p2Portrait: Record<number, [number, number]> = {
        0: [0.63, 0.46], // Front Top
        1: [0.63, 0.62], // Front Mid
        2: [0.63, 0.77], // Front Bottom
        3: [0.85, 0.51], // Back Top (staggered downward)
        4: [0.85, 0.67], // Back Mid
        5: [0.85, 0.82], // Back Bottom
      }
      const [xFrac, yFrac] =
        (side === 'player' ? p1Portrait[pos] : p2Portrait[pos]) ?? [side === 'player' ? 0.38 : 0.63, 0.67]
      return { x: w * xFrac, y: h * yFrac }
    }

    // Landscape: 3 staggered horizontal columns x 2 rows per team on grounded terrain plane
    const p1Landscape: Record<number, [number, number]> = {
      0: [0.36, 0.50], // Upper Front
      1: [0.41, 0.74], // Lower Front (staggered forward)
      2: [0.24, 0.50], // Upper Mid
      3: [0.29, 0.74], // Lower Mid (staggered forward)
      4: [0.12, 0.50], // Upper Back
      5: [0.17, 0.74], // Lower Back (staggered forward)
    }
    const p2Landscape: Record<number, [number, number]> = {
      0: [0.63, 0.50], // Upper Front
      1: [0.58, 0.74], // Lower Front (staggered forward)
      2: [0.75, 0.50], // Upper Mid
      3: [0.70, 0.74], // Lower Mid (staggered forward)
      4: [0.87, 0.50], // Upper Back
      5: [0.82, 0.74], // Lower Back (staggered forward)
    }
    const [xFrac, yFrac] =
      (side === 'player' ? p1Landscape[pos] : p2Landscape[pos]) ?? [side === 'player' ? 0.36 : 0.63, 0.62]
    return { x: w * xFrac, y: h * yFrac }
  }

  private getSummonSlotCoords(side: TeamSide, slot: SummonSlot, w: number, h: number) {
    const isPortrait = this.isPortraitViewport(w, h)
    if (isPortrait) {
      // Front summon sits slightly ahead of caster inside center lane (46%..55%); back summon behind back col
      const xFrac =
        slot === 'front'
          ? side === 'player'
            ? 0.47
            : 0.54
          : side === 'player'
            ? 0.08
            : 0.92
      const yFrac = slot === 'front' ? 0.64 : 0.54
      return { x: w * xFrac, y: h * yFrac }
    }
    const xFrac =
      slot === 'front'
        ? side === 'player'
          ? 0.47
          : 0.53
        : side === 'player'
          ? 0.06
          : 0.94
    const yFrac = slot === 'front' ? 0.66 : 0.60
    return { x: w * xFrac, y: h * yFrac }
  }

  setStageFromBgFile(file: string) {
    this.stageBackdrop.setStage(resolveStageNumFromFile(file))
  }

  setArenaCastHighlight(active: boolean) {
    if (this.arenaCastHighlight === active) return
    this.arenaCastHighlight = active
    this.layout()
  }

  resizeNow() {
    this.syncBattleLayout()
  }

  layout() {
    const w = Math.max(320, this.host.clientWidth || this.app.screen.width || window.innerWidth)
    const h = Math.max(200, this.host.clientHeight || this.app.screen.height || window.innerHeight)
    const isPortrait = this.isPortraitViewport(w, h)
    this.stageBackdrop.resize(w, h)

    // Landscape: full 1.0x MAX_SIZE on PC (1280x720), auto-clamped proportionally by arena height on mobile landscape (904x406)
    const landscapeScale = Math.max(
      0.056,
      Math.min(MAX_SIZE, (w * 0.125) / MIXER_BODY, (h * 0.145) / 600),
    )
    // Portrait: ~0.62x of desktop/landscape size, clamped to arena bounds so grounded 3-row sprites & HP bars never clip
    const portraitScale = Math.max(
      0.054,
      Math.min(MAX_SIZE * 0.62, (w * 0.186) / MIXER_BODY, (h * 0.086) / 600),
    )
    const size = isPortrait ? portraitScale : landscapeScale
    const isCompactLandscape = !isPortrait && h < 340
    const hudScale = isPortrait ? 0.78 : isCompactLandscape ? 0.8 : 1
    const barW = isPortrait ? 64 : isCompactLandscape ? 66 : 74
    const barH = 12

    this.castGlowLayer.clear()
    if (this.arenaCastHighlight) {
      this.castGlowLayer.lineStyle(4, 0xfacc15, 0.85)
      this.castGlowLayer.beginFill(0xfacc15, 0.08)
      this.castGlowLayer.drawRoundedRect(8, 8, w - 16, h - 16, 18)
      this.castGlowLayer.endFill()
    }

    this.summonSlotLayer.clear()
    if (this.summonDropSide) {
      for (const slot of ['front', 'back'] as const) {
        const pos = this.getSummonSlotCoords(this.summonDropSide, slot, w, h)
        const isHover = this.hoveredSummonSlot === slot
        this.summonSlotLayer.lineStyle(
          isHover ? 3.5 : 2,
          isHover ? 0xfacc15 : 0x38bdf8,
          isHover ? 1 : 0.85,
        )
        this.summonSlotLayer.beginFill(
          isHover ? 0xfacc15 : 0x38bdf8,
          isHover ? 0.28 : 0.12,
        )
        this.summonSlotLayer.drawEllipse(
          pos.x,
          pos.y,
          36 * (size / MAX_SIZE),
          14 * (size / MAX_SIZE),
        )
        this.summonSlotLayer.endFill()
      }
    }

    // Collect ground shadows to draw depth-sorted by ascending y
    const pendingShadows: Array<{ x: number; y: number; rx: number; ry: number; alpha: number }> = []

    for (const v of this.visuals.values()) {
      const {
        unit,
        spine,
        hud,
        hpBg,
        hpFill,
        hpText,
        shieldIcon,
        shieldText,
        intentIcon,
        intentText,
        statusIconsLayer,
        statusText,
        powerText,
        ring,
      } = v
      const pos = this.getSlotCoords(unit.team, unit.slot, w, h, unit.posIndex)
      spine.scale.set(unit.team === 'player' ? -size : size, size)
      spine.position.set(pos.x, pos.y)
      spine.zIndex = Math.round(pos.y)

      pendingShadows.push({
        x: pos.x,
        y: pos.y + 4,
        rx: 42 * (size / MAX_SIZE),
        ry: 12 * (size / MAX_SIZE),
        alpha: unit.hp > 0 ? 0.36 : 0.12,
      })

      // Target ring
      ring.clear()
      if (this.validTargetIds.has(unit.id) && unit.hp > 0) {
        const isHover = this.hoveredTargetId === unit.id
        ring.lineStyle(isHover ? 3.5 : 2, isHover ? 0xfacc15 : 0x38bdf8, isHover ? 1 : 0.85)
        ring.beginFill(isHover ? 0xfacc15 : 0x38bdf8, isHover ? 0.2 : 0.08)
        ring.drawEllipse(
          pos.x,
          pos.y + 4,
          48 * (size / MAX_SIZE),
          16 * (size / MAX_SIZE),
        )
        ring.endFill()
      }

      // Anchor HP/Shield bar & Status badges BELOW Axie's ground shadow so face/eyes/parts are 100% unobstructed
      const footHudOffsetY = isPortrait ? 8 : 10
      const hudY = pos.y + footHudOffsetY
      hud.position.set(pos.x, hudY)
      hud.scale.set(hudScale)
      hud.eventMode = 'none'
      hud.interactiveChildren = false

      hpBg.clear()
      hpBg.beginFill(0x090d16, 0.88)
      hpBg.lineStyle(1, 0x334155, 0.92)
      hpBg.drawRoundedRect(-barW / 2, 0, barW, barH, 5)
      hpBg.endFill()

      const ratio = unit.maxHp > 0 ? Math.max(0, Math.min(1, unit.hp / unit.maxHp)) : 0
      hpFill.clear()
      if (ratio > 0) {
        hpFill.beginFill(unit.team === 'player' ? 0x22c55e : 0xf43f5e, 1)
        hpFill.drawRoundedRect(-barW / 2 + 1, 1, (barW - 2) * ratio, barH - 2, 4)
        hpFill.endFill()
      }

      hpText.text = unit.hp > 0 ? `${unit.hp}/${unit.maxHp}` : 'KO'
      hpText.position.set(0, barH / 2)

      // Inline Shield badge immediately to the right of the HP bar (never overlaps Axie feet/body)
      if (unit.shield > 0) {
        shieldIcon.visible = true
        shieldIcon.position.set(barW / 2 + 3, barH / 2)
        shieldText.text = `${unit.shield}`
        shieldText.position.set(barW / 2 + 18, barH / 2)
      } else {
        shieldIcon.visible = false
        shieldText.text = ''
      }

      // Enemy Intent badge (PvE) stays cleanly ABOVE the enemy Axie's top contour (clear headroom above horns/ears)
      const intent = unit.hp > 0 ? this.pveIntentsByUnitId.get(unit.id) : undefined
      if (intent) {
        intentIcon.texture = Texture.from(assetUrl(`/assets/pve/intents/${intent.iconFile}`))
        intentIcon.visible = true
        const headOffset = isPortrait ? 570 : isCompactLandscape ? 580 : 700
        const worldIntentY = Math.max(22, pos.y - size * headOffset)
        const localIntentY = (worldIntentY - hudY) / hudScale
        intentIcon.position.set(-2, localIntentY)
        intentText.text = intent.label
        intentText.position.set(2, localIntentY)
      } else {
        intentIcon.visible = false
        intentText.text = ''
      }

      // Compact Status Icons + stack pills underneath HP bar, wrapping cleanly at max width (~96px Portrait / ~120px Landscape)
      statusIconsLayer.removeChildren().forEach((c) => c.destroy({ children: true }))
      const activeStatuses = unit.statuses.filter((s) => s.stacks > 0).slice(0, 8)
      const iconSize = 15
      const iconGap = 3
      const maxBadgeScreenW = isPortrait ? 96 : 120
      const maxLocalRowW = maxBadgeScreenW / hudScale
      const iconsPerRow = Math.max(1, Math.floor((maxLocalRowW + iconGap) / (iconSize + iconGap)))
      const totalRows = activeStatuses.length > 0 ? Math.ceil(activeStatuses.length / iconsPerRow) : 0
      activeStatuses.forEach((st, idx) => {
        const row = Math.floor(idx / iconsPerRow)
        const col = idx % iconsPerRow
        const itemsInRow = Math.min(iconsPerRow, activeStatuses.length - row * iconsPerRow)
        const rowW = itemsInRow * iconSize + Math.max(0, itemsInRow - 1) * iconGap
        const x = -rowW / 2 + col * (iconSize + iconGap)
        const y = row * (iconSize + 3)
        const ico = new Sprite(getStatusIconTexture(st.id))
        ico.width = iconSize
        ico.height = iconSize
        ico.position.set(x, y)
        const cnt = new Text(`${st.stacks}`, STACK_STYLE)
        cnt.anchor.set(1, 1)
        cnt.position.set(x + iconSize + 1, y + iconSize + 2)
        statusIconsLayer.addChild(ico, cnt)
      })
      const statusStartY = barH + 4
      statusIconsLayer.position.set(0, statusStartY)

      const badges: string[] = []
      const swStacks = unit.statuses.find((s) => s.id === 'silence_whisper')?.stacks ?? 0
      if (swStacks > 0) badges.push(`SW x${swStacks}`)
      if (unit.rune) badges.push(`◆${unit.rune.name.split(' ')[0]}`)
      if (unit.secrets.length > 0) badges.push(`❓${unit.secrets.length}`)
      statusText.text = badges.join(' · ')
      const badgeY = statusStartY + (totalRows > 0 ? totalRows * (iconSize + 3) + 1 : 0)
      statusText.position.set(0, badgeY)

      if (unit.powers.length > 0) {
        const powerCounts = new Map<string, number>()
        for (const pw of unit.powers) {
          powerCounts.set(pw.name, (powerCounts.get(pw.name) ?? 0) + 1)
        }
        const powerLabels = Array.from(powerCounts.entries()).map(([nm, cnt]) =>
          cnt > 1 ? `${nm} x${cnt}` : nm,
        )
        powerText.text = `⚡${powerLabels.join(' · ')}`
        powerText.position.set(0, badgeY + (badges.length > 0 ? 12 : 0))
        powerText.visible = true
      } else {
        powerText.text = ''
        powerText.visible = false
      }
    }

    // Layout official Summon slots (Front & Back per team), depth-sorted by y with Axies
    const sumBarW = isPortrait ? 50 : 58
    const sumBarH = 10
    for (const sv of this.summonVisuals.values()) {
      const { unit, display, isSpine, hud, hpBg, hpFill, hpText, badgeText, tauntIcon, ring } = sv
      const pos = this.getSummonSlotCoords(unit.team, unit.slot, w, h)
      const sumScale = isPortrait
        ? isSpine
          ? size * 0.55
          : size * 0.23
        : isSpine
          ? size * 0.92
          : size * 0.4
      display.scale.set(unit.team === 'player' ? -sumScale : sumScale, sumScale)
      display.position.set(pos.x, pos.y)
      display.zIndex = Math.round(pos.y)

      pendingShadows.push({
        x: pos.x,
        y: pos.y + 3,
        rx: 28 * (size / MAX_SIZE),
        ry: 8 * (size / MAX_SIZE),
        alpha: unit.hp > 0 ? 0.3 : 0.1,
      })

      ring.clear()
      if (this.validTargetIds.has(unit.id) && unit.hp > 0) {
        const isHover = this.hoveredTargetId === unit.id
        ring.lineStyle(isHover ? 3 : 2, isHover ? 0xfacc15 : 0xf59e0b, isHover ? 1 : 0.9)
        ring.beginFill(isHover ? 0xfacc15 : 0xf59e0b, isHover ? 0.22 : 0.1)
        ring.drawEllipse(pos.x, pos.y + 3, 34 * (size / MAX_SIZE), 12 * (size / MAX_SIZE))
        ring.endFill()
      }

      // Anchor summon HP bar below summon's ground shadow too
      hud.position.set(pos.x, pos.y + (isPortrait ? 6 : 8))
      hud.scale.set(hudScale)
      hud.eventMode = 'none'
      hud.interactiveChildren = false
      hpBg.clear()
      hpBg.beginFill(0x18120c, 0.9)
      hpBg.lineStyle(1, 0xf59e0b, 0.85)
      hpBg.drawRoundedRect(-sumBarW / 2, 0, sumBarW, sumBarH, 4)
      hpBg.endFill()

      const ratio = unit.maxHp > 0 ? Math.max(0, Math.min(1, unit.hp / unit.maxHp)) : 0
      hpFill.clear()
      if (ratio > 0) {
        hpFill.beginFill(unit.team === 'player' ? 0x38bdf8 : 0xfb7185, 1)
        hpFill.drawRoundedRect(-sumBarW / 2 + 1, 1, (sumBarW - 2) * ratio, sumBarH - 2, 3)
        hpFill.endFill()
      }

      hpText.text = `${unit.hp}/${unit.maxHp}`
      hpText.position.set(0, sumBarH / 2)
      tauntIcon.visible = unit.taunt
      tauntIcon.position.set(-sumBarW / 2 - 2, sumBarH / 2)
      badgeText.text = unit.name
      badgeText.position.set(0, sumBarH + 2)
    }

    // Draw all ground shadows depth-sorted by ascending y
    this.shadowLayer.clear()
    pendingShadows.sort((a, b) => a.y - b.y)
    for (const sh of pendingShadows) {
      this.shadowLayer.beginFill(0x000000, sh.alpha)
      this.shadowLayer.drawEllipse(sh.x, sh.y, sh.rx, sh.ry)
      this.shadowLayer.endFill()
    }
    this.app.stage.sortChildren()
  }

  private async getOrLoadAtlas(vfxId: string): Promise<AdditiveAtlas | null> {
    const cached = this.clipCache.get(vfxId)
    if (cached) return cached
    try {
      const clip = await loadClip(vfxId)
      const atlas = await AdditiveAtlas.load(clip)
      this.clipCache.set(vfxId, atlas)
      return atlas
    } catch {
      return null
    }
  }

  private stopAllStatusLoopsForUnit(unitId: string) {
    const unitMap = this.statusLoopHandles.get(unitId)
    if (!unitMap) return
    for (const h of unitMap.values()) h.stop()
    unitMap.clear()
    this.statusLoopHandles.delete(unitId)
  }

  private getUnitVisualCenter(unitId: string): { x: number; y: number; bodyH: number } {
    const vNow = this.visuals.get(unitId)
    if (vNow) {
      // Deterministic geometric center directly from Spine feet anchor (avoids noisy getBounds() drift during ear/tail anims)
      const size = Math.abs(vNow.spine.scale.y) || MAX_SIZE
      const bodyH = Math.max(44, size * 540)
      return {
        x: vNow.spine.x,
        y: vNow.spine.y - bodyH * 0.5,
        bodyH,
      }
    }
    const sv = this.summonVisuals.get(unitId)
    if (sv) {
      return { x: sv.display.x, y: sv.display.y - 26, bodyH: 52 }
    }
    return { x: 0, y: 0, bodyH: 60 }
  }

  private getBuffVfxScale(unitId: string, clip: VfxClip): number {
    const { bodyH } = this.getUnitVisualCenter(unitId)
    const frameSpan = Math.max(220, Math.min(clip.atlas.frameW, clip.atlas.frameH))
    return Math.max(0.15, Math.min(0.36, (bodyH * 1.55) / frameSpan))
  }

  private syncUnitStatusVfxLoops(unit: AxieUnit) {
    if (unit.hp <= 0) {
      this.stopAllStatusLoopsForUnit(unit.id)
      return
    }
    const desiredClipIds = new Set<string>()
    const inFury = unit.statuses.some((s) => s.id === 'fury' && s.stacks > 0)
    if (inFury) {
      // Super Saiyan flaming aura loop takes priority over base rage embers
      desiredClipIds.add('fury_form')
    }
    // Cap simultaneous persistent loops per Axie to top 3 visual statuses for silky mobile FPS
    for (const st of unit.statuses) {
      if (st.stacks <= 0) continue
      if (st.id === 'rage' && inFury) continue
      const clipId = STATUS_LOOP_VFX_MAP[st.id]
      if (clipId && desiredClipIds.size < 3) {
        desiredClipIds.add(clipId)
      }
    }

    let unitMap = this.statusLoopHandles.get(unit.id)
    if (!unitMap) {
      unitMap = new Map()
      this.statusLoopHandles.set(unit.id, unitMap)
    }

    // Stop loops for expired statuses
    for (const [clipId, handle] of unitMap.entries()) {
      if (!desiredClipIds.has(clipId)) {
        handle.stop()
        unitMap.delete(clipId)
      }
    }

    // Start loops for newly active statuses
    for (const clipId of desiredClipIds) {
      if (unitMap.has(clipId)) continue
      const loadKey = `${unit.id}:${clipId}`
      if (this.statusLoopLoading.has(loadKey)) continue
      this.statusLoopLoading.add(loadKey)
      void this.getOrLoadAtlas(clipId).then((atlas) => {
        this.statusLoopLoading.delete(loadKey)
        if (!atlas) return
        const curV = this.visuals.get(unit.id)
        if (!curV || curV.unit.hp <= 0) return
        const stillNeeds =
          (clipId === 'fury_form' && curV.unit.statuses.some((s) => s.id === 'fury' && s.stacks > 0)) ||
          curV.unit.statuses.some((s) => s.stacks > 0 && STATUS_LOOP_VFX_MAP[s.id] === clipId)
        if (!stillNeeds) return
        const map = this.statusLoopHandles.get(unit.id)
        if (!map || map.has(clipId)) return
        const handle = playOnPixi(
          atlas,
          this.statusAuraLayer,
          () => {
            const c = this.getUnitVisualCenter(unit.id)
            const w = this.host.clientWidth || window.innerWidth
            const auraOffsetY = clipId === 'fury_form' || clipId === 'rage' ? c.bodyH * 0.08 : 0
            return {
              attacker: { x: c.x, y: c.y + auraOffsetY },
              defender: { x: c.x, y: c.y + auraOffsetY },
              fieldWidth: Math.min(w, 540),
              targetBodyH: c.bodyH,
              selfCast: true,
            }
          },
          {
            loop: true,
            scaleOverride: () => this.getBuffVfxScale(unit.id, atlas.clip),
            ticker: this.app.ticker,
          },
        )
        map.set(clipId, handle)
      })
    }
  }

  async playUnitBurstVfx(
    unitId: string,
    clipId: string,
    sfxName?: string,
    playbackRate = 1,
  ): Promise<void> {
    const v = this.visuals.get(unitId)
    if (!v) return
    if (sfxName) void this.sfx.playForVfx(sfxName, 'default')
    const atlas = await this.getOrLoadAtlas(clipId)
    if (!atlas) return
    await new Promise<void>((resolve) => {
      const handle = playOnPixi(
        atlas,
        this.vfxRoot,
        () => {
          const c = this.getUnitVisualCenter(unitId)
          const w = this.host.clientWidth || window.innerWidth
          const auraOffsetY = clipId === 'fury_form' || clipId === 'rage' ? c.bodyH * 0.08 : 0
          return {
            attacker: { x: c.x, y: c.y + auraOffsetY },
            defender: { x: c.x, y: c.y + auraOffsetY },
            fieldWidth: Math.min(w, 600),
            targetBodyH: c.bodyH,
            selfCast: true,
          }
        },
        {
          loop: false,
          playbackRate,
          scaleOverride: () => this.getBuffVfxScale(unitId, atlas.clip),
          ticker: this.app.ticker,
          onDone: () => {
            this.activeVfxHandles.delete(handle)
            resolve()
          },
        },
      )
      this.activeVfxHandles.add(handle)
    })
  }

  playPoisonApplyVfx(unitId: string) {
    const v = this.visuals.get(unitId)
    if (!v) return
    const now = performance.now()
    const prev = this.lastPoisonApplyAt.get(unitId) ?? 0
    if (now - prev < 220) return
    this.lastPoisonApplyAt.set(unitId, now)
    void this.playUnitBurstVfx(unitId, 'poison_apply', 'poison', 1.45)
    const bubbleHandle = playToxicBubbleBurstOnPixi(
      this.vfxRoot,
      () => this.getUnitVisualCenter(unitId),
      {
        ticker: this.app.ticker,
        bubbleCount: 8,
        durationMs: 520,
        onDone: () => this.activeVfxHandles.delete(bubbleHandle),
      },
    )
    this.activeVfxHandles.add(bubbleHandle)
  }

  async playPoisonTickVfx(ticks: PoisonTickEvent[]): Promise<void> {
    if (!ticks || ticks.length === 0) return
    for (let i = 0; i < ticks.length; i++) {
      const tk = ticks[i]
      const v = this.visuals.get(tk.unitId)
      if (!v) continue
      const bubbleHandle = playToxicBubbleBurstOnPixi(
        this.vfxRoot,
        () => this.getUnitVisualCenter(tk.unitId),
        {
          ticker: this.app.ticker,
          bubbleCount: 14,
          durationMs: 680,
          onDone: () => this.activeVfxHandles.delete(bubbleHandle),
        },
      )
      this.activeVfxHandles.add(bubbleHandle)
      void this.playUnitBurstVfx(tk.unitId, 'poison_apply', undefined, 2.1)
      void this.sfx.playForVfx('poison', 'default')

      if (tk.negatedBySilenceWhisper) {
        this.spawnFloatingText(tk.unitId, 'Poison Negated 🤫', 0xc084fc)
      } else {
        this.spawnFloatingText(tk.unitId, `-${tk.damage} Poison`, 0xc084fc)
        this.playHurt(tk.unitId, { ko: tk.ko })
        if (tk.ko) {
          this.spawnFloatingText(tk.unitId, 'KO!', 0xfacc15, { offsetY: -28 })
          this.playFaint(tk.unitId)
        }
      }
      if (i < ticks.length - 1) {
        await new Promise((r) => setTimeout(r, 110))
      }
    }
    await new Promise((r) => setTimeout(r, 320))
    this.restoreAllLivingTints()
  }

  restoreAllLivingTints() {
    for (const v of this.visuals.values()) {
      if (v.spine.destroyed) continue
      if (!this.unitHitCleanup.has(v.unit.id)) {
        v.spine.tint = v.unit.hp > 0 ? 0xffffff : 0x64748b
        v.spine.filters = []
      }
    }
  }

  playFuryTransformation(unitId: string) {
    this.spawnFloatingText(unitId, '🔥 FURY FORM! +1⚡', 0xfacc15)
    void this.sfx.playForVfx('morph_aura_burst', 'default')
    void this.sfx.playForVfx('power_awaken', 'default')
    void this.playUnitBurstVfx(unitId, 'fury_on_transfrom')
  }

  playBubbleBombVfx(unitId: string) {
    this.spawnFloatingText(unitId, '🫧 BUBBLE BOMB!', 0x38bdf8)
    void this.playUnitBurstVfx(unitId, 'bubble_bomb', 'bubble_bomb')
  }

  syncUnits(playerTeam: AxieUnit[], enemyTeam: AxieUnit[]) {
    for (const unit of [...playerTeam, ...enemyTeam]) {
      const v = this.visuals.get(unit.id)
      if (!v) continue
      v.unit = unit
      const inStealth = unit.statuses.some((s) => s.id === 'stealth' && s.stacks > 0)
      const inFury = unit.statuses.some((s) => s.id === 'fury' && s.stacks > 0)
      v.spine.alpha = unit.hp > 0 ? (inStealth ? 0.6 : 1) : 0.24
      // Always restore clean per-unit baseline (0xffffff living, 0x64748b KO, no permanent filters/tints)
      if (!this.unitHitCleanup.has(unit.id)) {
        v.spine.tint = unit.hp > 0 ? 0xffffff : 0x64748b
        v.spine.filters = []
      }
      if (inFury && !this.prevFuryUnitIds.has(unit.id)) {
        this.prevFuryUnitIds.add(unit.id)
        this.playFuryTransformation(unit.id)
      } else if (!inFury && this.prevFuryUnitIds.has(unit.id)) {
        this.prevFuryUnitIds.delete(unit.id)
      }
      // Trigger one-shot apply bursts (e.g., Rage, Poison, Bleed) ONCE when stacks increase — never loop!
      let prevMap = this.prevStatusStacks.get(unit.id)
      if (!prevMap) {
        prevMap = new Map()
        this.prevStatusStacks.set(unit.id, prevMap)
        for (const st of unit.statuses) {
          if (st.stacks > 0) prevMap.set(st.id, st.stacks)
        }
      } else {
        const nextMap = new Map<StatusId, number>()
        for (const st of unit.statuses) {
          if (st.stacks <= 0) continue
          nextMap.set(st.id, st.stacks)
          const prev = prevMap.get(st.id) ?? 0
          if (st.stacks > prev && unit.hp > 0) {
            if (st.id === 'poison') {
              this.playPoisonApplyVfx(unit.id)
            } else {
              const oneshot = STATUS_ONESHOT_VFX_MAP[st.id]
              if (oneshot && !(st.id === 'rage' && inFury)) {
                void this.playUnitBurstVfx(unit.id, oneshot)
              }
            }
          }
        }
        this.prevStatusStacks.set(unit.id, nextMap)
      }
      this.syncUnitStatusVfxLoops(unit)
    }
    this.layout()
  }

  syncSummons(playerSummons: SummonUnit[], enemySummons: SummonUnit[]) {
    const all = [...playerSummons, ...enemySummons].filter((s) => s.hp > 0)
    const activeIds = new Set(all.map((s) => s.id))

    for (const [id, sv] of this.summonVisuals.entries()) {
      if (!activeIds.has(id)) {
        this.app.stage.removeChild(sv.display as never)
        this.ringLayer.removeChild(sv.ring)
        this.hudLayer.removeChild(sv.hud)
        sv.display.destroy()
        sv.hud.destroy({ children: true })
        sv.ring.destroy()
        this.summonVisuals.delete(id)
      }
    }

    for (const unit of all) {
      const existing = this.summonVisuals.get(unit.id)
      if (existing) {
        existing.unit = unit
        continue
      }
      if (this.pendingSummonIds.has(unit.id)) continue
      this.pendingSummonIds.add(unit.id)
      void createSummonDisplay(unit.assetFolder, unit.assetBase).then(({ display, isSpine }) => {
        this.pendingSummonIds.delete(unit.id)
        if (!activeIds.has(unit.id)) {
          display.destroy()
          return
        }
        const hud = new Container()
        const hpBg = new Graphics()
        const hpFill = new Graphics()
        const hpText = new Text(`${unit.hp}/${unit.maxHp}`, STACK_STYLE)
        hpText.anchor.set(0.5, 0.5)
        const badgeText = new Text(unit.name, STACK_STYLE)
        badgeText.anchor.set(0.5, 0)
        const tauntIcon = new Sprite(getStatusIconTexture('taunt'))
        tauntIcon.anchor.set(1, 0.5)
        tauntIcon.width = 14
        tauntIcon.height = 14
        tauntIcon.visible = unit.taunt
        const ring = new Graphics()
        hud.addChild(hpBg, hpFill, hpText, tauntIcon, badgeText)

        this.app.stage.addChild(display as never)
        this.ringLayer.addChild(ring)
        this.hudLayer.addChild(hud)
        this.app.stage.addChild(this.hudLayer)
        this.app.stage.addChild(this.vfxRoot)
        this.app.stage.addChild(this.floatLayer)

        this.summonVisuals.set(unit.id, {
          unit,
          display,
          isSpine,
          hud,
          hpBg,
          hpFill,
          hpText,
          badgeText,
          tauntIcon,
          ring,
        })
        this.layout()
      })
    }
    this.layout()
  }

  highlightTargets(unitIds: Set<string>, hoveredId: string | null = null) {
    this.validTargetIds = new Set(unitIds)
    this.hoveredTargetId = hoveredId
    this.layout()
  }

  setPveIntents(intents: PveIntent[]) {
    this.pveIntentsByUnitId.clear()
    for (const it of intents) {
      this.pveIntentsByUnitId.set(it.unitId, it)
    }
    this.layout()
  }

  highlightSummonSlots(side: TeamSide | null, hoveredSlot: SummonSlot | null = null) {
    if (this.summonDropSide === side && this.hoveredSummonSlot === hoveredSlot) return
    this.summonDropSide = side
    this.hoveredSummonSlot = hoveredSlot
    this.layout()
  }

  getSummonSlotScreenCenter(side: TeamSide, slot: SummonSlot): { x: number; y: number } {
    const rect = this.host.getBoundingClientRect()
    const w = Math.max(320, this.host.clientWidth || this.app.screen.width || window.innerWidth)
    const h = Math.max(240, this.host.clientHeight || this.app.screen.height || window.innerHeight)
    const pos = this.getSummonSlotCoords(side, slot, w, h)
    return { x: rect.left + pos.x, y: rect.top + pos.y }
  }

  hitTestSummonSlot(side: TeamSide, clientX: number, clientY: number): SummonSlot | null {
    const rect = this.host.getBoundingClientRect()
    const lx = clientX - rect.left
    const ly = clientY - rect.top
    if (lx < 0 || ly < 0 || lx > rect.width || ly > rect.height) return null
    const w = Math.max(320, this.host.clientWidth || this.app.screen.width || window.innerWidth)
    const h = Math.max(240, this.host.clientHeight || this.app.screen.height || window.innerHeight)
    let bestSlot: SummonSlot | null = null
    let bestDist = 66
    for (const slot of ['front', 'back'] as const) {
      const pos = this.getSummonSlotCoords(side, slot, w, h)
      const dist = Math.hypot(lx - pos.x, ly - pos.y)
      if (dist < bestDist) {
        bestDist = dist
        bestSlot = slot
      }
    }
    return bestSlot
  }

  getUnitScreenCenter(unitId: string): { x: number; y: number } | null {
    const v = this.visuals.get(unitId)
    if (v) {
      const rect = this.host.getBoundingClientRect()
      const size = Math.abs(v.spine.scale.y) || MAX_SIZE
      return {
        x: rect.left + v.spine.x,
        y: rect.top + v.spine.y - size * 340,
      }
    }
    const sv = this.summonVisuals.get(unitId)
    if (sv) {
      const rect = this.host.getBoundingClientRect()
      return {
        x: rect.left + sv.display.x,
        y: rect.top + sv.display.y - 28,
      }
    }
    return null
  }

  hitTestUnit(clientX: number, clientY: number): string | null {
    const rect = this.host.getBoundingClientRect()
    const lx = clientX - rect.left
    const ly = clientY - rect.top
    if (lx < 0 || ly < 0 || lx > rect.width || ly > rect.height) return null

    let bestId: string | null = null
    let bestDist = Infinity
    for (const v of this.visuals.values()) {
      if (v.unit.hp <= 0) continue
      const size = Math.abs(v.spine.scale.y) || MAX_SIZE
      const hitRadius = Math.max(46, Math.round(74 * (size / MAX_SIZE)))
      const cx = v.spine.x
      const cy = v.spine.y - size * 310
      const dist = Math.hypot(lx - cx, ly - cy)
      if (dist <= hitRadius && dist < bestDist) {
        bestDist = dist
        bestId = v.unit.id
      }
    }
    for (const sv of this.summonVisuals.values()) {
      if (sv.unit.hp <= 0) continue
      const cx = sv.display.x
      const cy = sv.display.y - 24
      const dist = Math.hypot(lx - cx, ly - cy)
      if (dist <= 48 && dist < bestDist) {
        bestDist = dist
        bestId = sv.unit.id
      }
    }
    return bestId
  }

  spawnFloatingText(
    unitId: string,
    text: string,
    color = 0xffffff,
    opts?: { offsetX?: number; offsetY?: number },
  ) {
    const v = this.visuals.get(unitId)
    const sv = !v ? this.summonVisuals.get(unitId) : undefined
    if (!v && !sv) return
    const size = v ? Math.abs(v.spine.scale.y) || MAX_SIZE : MAX_SIZE * 0.7
    const anchorX = (v ? v.spine.x : sv!.display.x) + (opts?.offsetX ?? 0)
    const anchorY = (v ? v.spine.y - size * 560 : sv!.display.y - 52) + (opts?.offsetY ?? 0)
    const style = FLOAT_STYLE.clone()
    style.fill = color
    const label = new Text(text, style)
    label.anchor.set(0.5, 0.5)
    label.position.set(anchorX, anchorY)
    this.floatLayer.addChild(label)

    const startY = label.y
    const started = performance.now()
    const duration = 900
    const tick = () => {
      const p = Math.min(1, (performance.now() - started) / duration)
      label.y = startY - p * 44
      label.alpha = p < 0.6 ? 1 : 1 - (p - 0.6) / 0.4
      if (p >= 1) {
        this.app.ticker.remove(tick)
        this.floatLayer.removeChild(label)
        label.destroy()
      }
    }
    this.app.ticker.add(tick)
  }

  private anchorsFor(
    attackerId: string,
    defenderId: string,
    attacker: Spine,
    defender: Spine | Sprite,
    _clip: VfxClip,
  ): Anchors {
    const w = Math.max(1, this.app.screen.width || this.host.clientWidth)
    const size = Math.abs(attacker.scale.y) || MAX_SIZE
    const chest = size * 270
    const atkCenter =
      this.visuals.has(attackerId) || this.summonVisuals.has(attackerId)
        ? this.getUnitVisualCenter(attackerId)
        : { x: attacker.x, y: attacker.y - chest, bodyH: Math.max(44, size * 540) }
    const defCenter =
      this.visuals.has(defenderId) || this.summonVisuals.has(defenderId)
        ? this.getUnitVisualCenter(defenderId)
        : { x: defender.x, y: defender.y - 26, bodyH: 52 }
    return {
      attacker: { x: atkCenter.x, y: atkCenter.y },
      defender: { x: defCenter.x, y: defCenter.y },
      fieldWidth: w,
      targetBodyH: defCenter.bodyH,
      selfCast: attackerId === defenderId,
    }
  }

  async playAttackById(
    attackerId: string,
    defenderId: string,
    vfxId = 'aquatic_slash',
    impact?: { isRanged?: boolean; blocked?: boolean; ko?: boolean; damageDealt?: number },
  ): Promise<void> {
    const attacker = this.visuals.get(attackerId)?.spine
    const defenderAxie = this.visuals.get(defenderId)?.spine
    const defenderSummon = this.summonVisuals.get(defenderId)?.display
    const defender = defenderAxie ?? defenderSummon
    if (!attacker || !defender) return

    let atlas = this.clipCache.get(vfxId)
    if (!atlas) {
      try {
        const clip = await loadClip(vfxId)
        atlas = await AdditiveAtlas.load(clip)
        this.clipCache.set(vfxId, atlas)
      } catch {
        return
      }
    }

    this.playing?.stop()
    this.layout()
    this.syncOverlay()

    const clip = atlas.clip
    const catalogMeta = this.skillVfxMap.get(vfxId)
    const getAnchors = () => this.anchorsFor(attackerId, defenderId, attacker, defender, clip)
    let hurtFired = false

    const fireHurt = (overrideAnim?: string | null) => {
      if (hurtFired) return
      hurtFired = true
      if (attackerId === defenderId && clip.kind === 'buff') {
        if (defenderAxie) {
          playAnim(defenderAxie, fallbacksFor(overrideAnim || 'battle/get-buff'), false)
          defenderAxie.state?.addAnimation(0, IDLE, true, 0)
        }
        return
      }
      this.playHurt(defenderId, {
        isRanged: impact?.isRanged ?? clip.isRanged ?? catalogMeta?.isRanged,
        blocked: impact?.blocked,
        ko: impact?.ko,
        overrideAnim: overrideAnim || clip.hitAnimation || catalogMeta?.hitAnimation,
        attackerX: attacker.x,
      })
    }

    if (clip.kind === 'buff') {
      if (defenderAxie) {
        playAnim(
          defenderAxie,
          fallbacksFor(clip.hitAnimation || catalogMeta?.hitAnimation || 'battle/get-buff'),
          false,
        )
        defenderAxie.state?.addAnimation(0, IDLE, true, 0)
      }
      void this.sfx.playForVfx(vfxId, 'default')
    }

    const attackerBaseX = attacker.x
    const isMeleeLunge = !clip.isRanged && clip.kind !== 'buff' && attackerId !== defenderId
    const lungeDir = Math.sign(defender.x - attacker.x) || 1
    const resetAttackerLunge = () => {
      attacker.x = attackerBaseX
    }

    const onEvent = (evt: ClipEvent & { time: number }) => {
      if (evt.function === 'OnAttack') {
        if (isMeleeLunge) {
          attacker.x = attackerBaseX + lungeDir * 20
        }
        playAnim(
          attacker,
          fallbacksFor(evt.string || clip.attackAnimation || catalogMeta?.attackAnimation || ''),
          false,
        )
        attacker.state?.addAnimation(0, IDLE, true, 0)
        void this.sfx.playForVfx(vfxId, 'attack')
      }
      if (evt.function === 'OnHit') {
        fireHurt(evt.string)
      }
      if (evt.function === 'OnBack') {
        resetAttackerLunge()
        playAnim(attacker, IDLE, true)
      }
      this.onEvent?.(evt)
    }

    // Guarantee hurt animation fires at peak impact even if clip lacks an OnHit event
    const impactFallbackMs = Math.max(120, Math.round((clip.duration || 0.6) * 450))
    const impactTimer =
      clip.kind !== 'buff' && attackerId !== defenderId
        ? setTimeout(() => fireHurt(null), impactFallbackMs)
        : null

    await new Promise<void>((resolve) => {
      let settled = false
      const finish = () => {
        if (settled) return
        settled = true
        if (impactTimer) clearTimeout(impactTimer)
        resetAttackerLunge()
        playAnim(attacker, IDLE, true)
        resolve()
      }

      const safety = setTimeout(finish, Math.max(900, Math.round(clip.duration * 1000) + 250))
      const onDone = () => {
        clearTimeout(safety)
        finish()
      }

      if (this.layer === 'pixi') {
        const isSelfBuff = clip.kind === 'buff' && this.visuals.has(defenderId)
        this.playing = playOnPixi(atlas, this.vfxRoot, getAnchors, {
          loop: false,
          ...(isSelfBuff ? { scaleOverride: () => this.getBuffVfxScale(defenderId, clip) } : {}),
          ticker: this.app.ticker,
          onEvent,
          onDone,
        })
      } else {
        const ctx = this.overlay.getContext('2d')
        if (!ctx) {
          clearTimeout(safety)
          finish()
          return
        }
        this.playing = playOnCanvas(atlas, ctx, getAnchors, {
          loop: false,
          ticker: this.app.ticker,
          onEvent,
          onDone,
        })
      }
    })
  }

  async playMultiHitVolley(
    attackerId: string,
    hitSteps: HitStepOutcome[],
    vfxId = 'bird_projectile',
    opts: { isRanged?: boolean; staggerMs?: number } = {},
  ): Promise<void> {
    const attacker = this.visuals.get(attackerId)?.spine
    if (!attacker || hitSteps.length === 0) return

    const atlas = await this.getOrLoadAtlas(vfxId)
    this.layout()
    this.syncOverlay()

    const clip = atlas?.clip
    const catalogMeta = this.skillVfxMap.get(vfxId)
    const staggerMs = opts.staggerMs ?? 120
    const isRanged = opts.isRanged ?? clip?.isRanged ?? catalogMeta?.isRanged ?? vfxId.includes('projectile')
    const attackerBaseX = attacker.x

    playAnim(
      attacker,
      fallbacksFor(clip?.attackAnimation || catalogMeta?.attackAnimation || ''),
      false,
    )
    attacker.state?.addAnimation(0, IDLE, true, 0)

    const targetHitCount = new Map<string, number>()

    for (let i = 0; i < hitSteps.length; i++) {
      const step = hitSteps[i]
      const defenderAxie = this.visuals.get(step.targetId)?.spine
      const defenderSummon = this.summonVisuals.get(step.targetId)?.display
      const defender = defenderAxie ?? defenderSummon
      if (!defender) continue

      const lungeDir = Math.sign(defender.x - attackerBaseX) || 1
      if (!isRanged) {
        attacker.x = attackerBaseX + lungeDir * 18
      }

      if (atlas && clip) {
        const getAnchors = () => this.anchorsFor(attackerId, step.targetId, attacker, defender, clip)
        const handle = playOnPixi(atlas, this.vfxRoot, getAnchors, {
          loop: false,
          playbackRate: 1.5,
          ticker: this.app.ticker,
          onDone: () => {
            this.activeVfxHandles.delete(handle)
          },
        })
        this.activeVfxHandles.add(handle)
      }

      void this.sfx.playForVfx(vfxId, i === 0 ? 'attack' : 'hit')
      this.playHurt(step.targetId, {
        isRanged,
        blocked: step.damageDealt === 0 && step.shieldBlocked > 0,
        ko: step.ko,
        overrideAnim: clip?.hitAnimation || catalogMeta?.hitAnimation,
        attackerX: attackerBaseX,
      })

      const perTargetIdx = targetHitCount.get(step.targetId) ?? 0
      targetHitCount.set(step.targetId, perTargetIdx + 1)
      const spreadPattern = [0, -24, 24, -14, 14, -30, 30]
      const offsetX = spreadPattern[perTargetIdx % spreadPattern.length]
      const offsetY = -(perTargetIdx % 4) * 14

      if (step.damageDealt > 0) {
        this.spawnFloatingText(step.targetId, `-${step.damageDealt}`, 0xf43f5e, {
          offsetX,
          offsetY,
        })
      } else if (step.shieldBlocked > 0) {
        this.spawnFloatingText(step.targetId, `Blocked ${step.shieldBlocked}`, 0x94a3b8, {
          offsetX,
          offsetY,
        })
      }
      if (step.generatedDagger) {
        this.spawnFloatingText(attackerId, '+1 Feather Dagger 🪶', 0x38bdf8, {
          offsetX: (i % 2 === 0 ? -1 : 1) * 16,
          offsetY: -22 - perTargetIdx * 10,
        })
      }
      if (step.ko) {
        this.spawnFloatingText(step.targetId, 'KO!', 0xfacc15, { offsetY: -34 })
        this.playFaint(step.targetId)
      }

      if (i < hitSteps.length - 1) {
        await new Promise((r) => setTimeout(r, staggerMs))
      }
    }

    await new Promise((r) => setTimeout(r, 240))
    attacker.x = attackerBaseX
    playAnim(attacker, IDLE, true)
    this.restoreAllLivingTints()
  }

  playHurt(
    unitId: string,
    opts: {
      isRanged?: boolean
      blocked?: boolean
      ko?: boolean
      overrideAnim?: string | null
      attackerX?: number
    } = {},
  ) {
    const v = this.visuals.get(unitId)
    if (!v) return

    const candidates = opts.ko
      ? ['defense/hit-by-normal-dramatic', 'defense/hit-by-normal']
      : opts.blocked
        ? ['defense/hit-with-shield', 'defense/hit-by-normal']
        : opts.isRanged
          ? ['defense/hit-by-ranged-attack', 'defense/hit-by-normal']
          : [opts.overrideAnim || 'defense/hit-by-normal', 'defense/hit-by-normal-crit', 'defense/hit-by-normal']

    playAnim(v.spine, candidates.filter(Boolean) as string[], false)
    if (opts.ko) {
      v.spine.state?.addAnimation(0, 'activity/sleep', true, 0)
    } else {
      v.spine.state?.addAnimation(0, IDLE, true, 0)
    }

    // Cancel any overlapping hit tween on this specific unit FIRST so rapid/multihit attacks never corrupt tint or X
    const prevCancel = this.unitHitCleanup.get(unitId)
    if (prevCancel) prevCancel()

    const w = Math.max(320, this.host.clientWidth || this.app.screen.width || window.innerWidth)
    const h = Math.max(200, this.host.clientHeight || this.app.screen.height || window.innerHeight)
    const anchorPos = this.getSlotCoords(v.unit.team, v.unit.slot, w, h, v.unit.posIndex)
    const baseX = anchorPos.x
    const dir = opts.attackerX !== undefined ? Math.sign(baseX - opts.attackerX) || 1 : v.unit.team === 'enemy' ? 1 : -1
    const started = performance.now()
    const duration = 220
    let finished = false

    const restoreBaseline = () => {
      if (finished) return
      finished = true
      this.app.ticker.remove(tick)
      this.unitHitCleanup.delete(unitId)
      if (!v.spine.destroyed) {
        v.spine.x = baseX
        v.spine.tint = v.unit.hp > 0 ? 0xffffff : 0x64748b
        v.spine.filters = []
      }
    }

    const tick = () => {
      if (finished || v.spine.destroyed) {
        restoreBaseline()
        return
      }
      const p = Math.min(1, (performance.now() - started) / duration)
      const recoil = Math.sin(p * Math.PI) * 16 * dir
      v.spine.x = baseX + recoil
      v.spine.tint = p < 0.4 ? 0xff9e9e : v.unit.hp > 0 ? 0xffffff : 0x64748b
      if (p >= 1) {
        restoreBaseline()
      }
    }

    this.unitHitCleanup.set(unitId, restoreBaseline)
    this.app.ticker.add(tick)
  }

  playFaint(unitId: string) {
    const v = this.visuals.get(unitId)
    if (!v) return
    playAnim(v.spine, FAINT_ANIMS, false)
  }

  playVictory(side: TeamSide) {
    for (const v of this.visuals.values()) {
      if (v.unit.team === side && v.unit.hp > 0) {
        playAnim(v.spine, VICTORY_ANIMS, true)
      }
    }
  }

  destroy() {
    this.playing?.stop()
    for (const h of this.activeVfxHandles) h.stop()
    this.activeVfxHandles.clear()
    for (const cancel of this.unitHitCleanup.values()) cancel()
    this.unitHitCleanup.clear()
    if (this.resizeDebounceTimer !== null) {
      clearTimeout(this.resizeDebounceTimer)
      this.resizeDebounceTimer = null
    }
    if (this.boundViewportChange) {
      window.removeEventListener('resize', this.boundViewportChange)
      window.removeEventListener('orientationchange', this.boundViewportChange)
      window.visualViewport?.removeEventListener('resize', this.boundViewportChange)
    }
    this.resizeObserver?.disconnect()
    this.app.destroy(true)
  }
}
