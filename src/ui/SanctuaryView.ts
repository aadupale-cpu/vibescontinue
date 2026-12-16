import { Application, Container, Graphics, Text, TextStyle } from 'pixi.js'
import type { Spine } from 'pixi-spine'
import { assetUrl } from '../loader/AssetLoader'
import {
  CHARMS_CATALOG,
  NIGHTMARE_ACCESSORIES,
  NIGHTMARE_BODY_KEY,
  RUNES_CATALOG,
  buildCardsForCombo,
  calculateAxiePP,
  computeOriginsAxieHp,
  countNightmareParts,
  getAxieCollectibleTier,
  getNightmareEvolutionChance,
  getShinyNightmareChance,
  hasUnlockedNightmareAccessories,
  isNightmareEligiblePart,
  sortRunesByRarity,
  type CustomAxieRecord,
  type NightmareAccessoryId,
  type PartSlot,
  type PveAdventureStore,
  type RankedTowerStore,
  type RosterStore,
} from '../engine'
import {
  MISSIONS_CATALOG,
  getActiveMorphs,
  type GachaStore,
  type ProgressionStore,
  type SanctuaryStore,
} from '../meta'
import {
  BIOME_DEFS,
  BIOME_IDS,
  BIOME_WALLPAPER_CATALOG,
  BOND_FEED_PAID_COST,
  DAILY_BOND_XP_CAP,
  DECORATIONS_CATALOG,
  EGG_RARITY_LABELS,
  GENE_PART_SLOTS,
  MAX_AXIES_PER_BIOME,
  MAX_BOND_LEVEL,
  MAX_DECOR_PER_BIOME,
  NIGHTMARE_BODY_HARD_PITY,
  buildRuneUnlockProgress,
  canStartPartEvolution,
  checkBiomeUnlock,
  checkMeadowSlot3Unlock,
  claimPartEvolution,
  countEvolvedParts,
  devolveAxiePart,
  formatGenePartLabel,
  formatRemainingTime,
  getBiomeDef,
  getClassBondRuneMilestones,
  getDecorById,
  getGateForIncubation,
  getNeglectMultipliers,
  getNextEvolutionGate,
  getSpeedUpShardCost,
  hasBiomeBondAffinity,
  isDecorMilestoneMet,
  isDecorOwned,
  isEggReadyToHatch,
  isEvolutionReadyToClaim,
  isRuneUnlocked,
  sandboxForcePartVariant,
  sandboxMaxBondAndEvolveAll,
  sandboxToggleNightmareBody,
  speedUpPartEvolution,
  startPartEvolution,
  xpToNextBondLevel,
  type BiomeEgg,
  type BiomeId,
  type DecorCategory,
} from '../systems'
import { createAxieSpineFromCombo, createStarterDisplay, IDLE, playAnim } from '../renderer'
import { TamagotchiArcade } from './TamagotchiMinigames'
import { CareerGoalsStore } from '../meta/careerGoals'
import { GameIcon } from './gamePrimitives'
import { CareerGoalsModal } from './CareerGoalsModal'
import { renderGeneScannerHtml } from './geneScannerPanel'
import {
  SanctuaryDecorLayer,
  findValidPlacementSpot,
  resolveAxieAgainstDecor,
} from './sanctuaryDecor'

const FLOAT_STYLE = new TextStyle({
  fontFamily: 'Nunito, Fredoka, system-ui, sans-serif',
  fontSize: 16,
  fontWeight: '800',
  fill: '#f43f5e',
  stroke: '#ffffff',
  strokeThickness: 3,
})

type PetNode = {
  record: CustomAxieRecord
  spine: Spine
  vx: number
  vy: number
  targetX: number | null
  targetY: number | null
  wigglePhase: number
}

export class SanctuaryView {
  private app: Application
  private host: HTMLElement
  private shadow = new Graphics()
  private berryLayer = new Graphics()
  private petNodes = new Map<string, PetNode>()
  private berries: Array<{ x: number; y: number }> = []
  private draggingId: string | null = null
  private dragOffset = { x: 0, y: 0 }
  private refreshToken = 0
  private lastMainReactAt = performance.now()
  private arcade: TamagotchiArcade | null = null
  private resizeObserver?: ResizeObserver
  private hudTimerId: ReturnType<typeof setInterval> | null = null
  private openEquipAxieId: string | null = null
  private decorLayer!: SanctuaryDecorLayer
  private decorateMode = false
  private decorTab: 'owned' | 'shop' | 'wallpaper' = 'owned'
  private decorFilter: 'all' | DecorCategory = 'all'
  private pointerDownPos: { x: number; y: number } | null = null
  private swipeStart: { x: number; y: number } | null = null
  private axieToyAnimCooldown = new Map<string, number>()
  private eggContainer = new Container()
  private eggGraphic = new Graphics()
  private eggPhase = 0
  private hatchPreviewApp: Application | null = null
  private equipTab: 'evo' | 'genes' = 'evo'
  private careerGoals = new CareerGoalsStore()
  private lastMainSelectSig = ''
  private careerGoalsModal!: CareerGoalsModal

  destroy() {
    if (this.hudTimerId !== null) {
      clearInterval(this.hudTimerId)
      this.hudTimerId = null
    }
    this.resizeObserver?.disconnect()
    this.decorLayer?.destroy()
    this.hatchPreviewApp?.destroy(true, { children: true, texture: false, baseTexture: false })
    this.hatchPreviewApp = null
    this.arcade?.destroy()
  }

  onBalanceChanged?: () => void
  onRosterChanged?: () => void

  constructor(
    private root: HTMLElement,
    private roster: RosterStore,
    private gacha: GachaStore,
    private progression: ProgressionStore,
    private sanctuary: SanctuaryStore,
    _pveStore?: PveAdventureStore,
    private rankedStore?: RankedTowerStore,
  ) {
    this.root.innerHTML = this.template()
    this.careerGoalsModal = new CareerGoalsModal(this.q('#sanc-goals-modal'), this.careerGoals, {
      onRewardShards: (shards, label) => {
        this.gacha.addShards(shards)
        this.onBalanceChanged?.()
        this.updateHud()
        this.showToast(`Goal Complete: ${label} (+${shards} 🌙)!`)
      },
      onToast: (m) => this.showToast(m),
    })
    this.host = this.q('#sanc-pixi-host')
    this.app = new Application({
      resizeTo: this.host,
      backgroundAlpha: 0,
      antialias: true,
      resolution: Math.min(2, window.devicePixelRatio || 1),
      autoDensity: true,
    })
    this.host.appendChild(this.app.view as HTMLCanvasElement)
    this.app.stage.sortableChildren = true
    this.shadow.zIndex = 0
    this.berryLayer.zIndex = 1
    this.app.stage.addChild(this.shadow)
    this.app.stage.addChild(this.berryLayer)
    this.eggContainer.addChild(this.eggGraphic)
    this.eggContainer.visible = false
    this.app.stage.addChild(this.eggContainer)
    this.decorLayer = new SanctuaryDecorLayer(this.app.stage)

    this.bind()
    this.app.ticker.add((dt) => this.tick(dt))
    this.resizeObserver = new ResizeObserver(() => this.resizeNow())
    this.resizeObserver.observe(this.host)
    this.hudTimerId = setInterval(() => {
      if (!this.root.closest('.hidden')) {
        this.updateHud()
        if (this.openEquipAxieId && !this.q('#sanc-equip-modal').classList.contains('hidden')) {
          this.updateLiveEquipTimers()
        }
      }
    }, 1000)
    void this.refresh()
  }

  private q<T extends HTMLElement>(sel: string): T {
    const el = this.root.querySelector<T>(sel)
    if (!el) throw new Error(`Missing SanctuaryView element: ${sel}`)
    return el
  }

  private template(): string {
    return `
      <div class="tama-shell">
        <div class="tama-top-bar">
          <div class="sanc-harvest-banner" id="sanc-harvest-banner">
            <div>
              <strong>🌙 AFK Harvest</strong>
              <small id="sanc-harvest-meta">0.00 🌙/hr · 0.0h elapsed</small>
            </div>
            <button type="button" id="sanc-claim-btn" class="glossy-btn is-play">Claim 0 🌙</button>
          </div>
          <div class="sanc-top-actions">
            <select id="sanc-main-select" class="hidden" aria-hidden="true" title="Select Main Sanctuary Axie"></select>
            <button type="button" id="sanc-slots-btn" class="wood-pill">Biomes (2/9)</button>
            <button type="button" id="sanc-missions-btn" class="wood-pill">Missions</button>
            <button type="button" id="sanc-goals-btn" class="wood-pill wood-pill-gold">${GameIcon('target', 13)} Goals</button>
          </div>
        </div>

        <div class="sanc-biome-bar" id="sanc-biome-bar">
          <button type="button" id="sanc-biome-prev" class="sanc-biome-arrow" aria-label="Previous Biome">‹</button>
          <div class="sanc-biome-tabs" id="sanc-biome-tabs"></div>
          <button type="button" id="sanc-biome-next" class="sanc-biome-arrow" aria-label="Next Biome">›</button>
        </div>

        <div class="tama-bezel">
          <div class="tama-bezel-head">
            <span class="tama-led">●</span>
            <span class="sanc-biome-pill" id="sanc-biome-pill">🌿 Meadow · Comfort 0/100 · Axies 2/2</span>
            <span class="wood-plaque" id="sanc-happy-pill">Happy: 80%</span>
          </div>
          <div class="tama-screen">
            <img id="sanc-bg-img" class="sanc-bg" src="${assetUrl('/backgrounds/class/bg-plant.jpg')}" alt="Lunacia Biome" />
            <div id="sanc-pixi-host" class="sanc-pixi-host"></div>
            <div class="sanc-decor-toolbar hidden" id="sanc-decor-toolbar">
              <button type="button" id="sanc-dec-flip" class="wood-pill">↔ Flip</button>
              <button type="button" id="sanc-dec-layer" class="wood-pill">⇅ Layer</button>
              <button type="button" id="sanc-dec-remove" class="wood-pill is-danger-pill">✕ Remove</button>
            </div>
            <button type="button" id="sanc-egg-badge" class="sanc-egg-badge hidden">🥚 1h</button>
            <div class="sanc-toast hidden" id="sanc-toast"></div>
            <div id="tama-arcade-host" class="tama-arcade-host hidden"></div>
          </div>
        </div>

        <div class="tama-controls">
          <div class="tama-dpad-decor" aria-hidden="true">✚</div>
          <div class="tama-dock-btns">
            <button type="button" id="sanc-feed-btn" class="glossy-btn">${GameIcon('apple', 14)} Feed</button>
            <button type="button" id="sanc-pet-btn" class="glossy-btn">${GameIcon('heart', 14)} Pet</button>
            <button type="button" id="sanc-rest-btn" class="wood-pill">${GameIcon('sparkles', 14)} Nap</button>
            <button type="button" id="sanc-care-open-btn" class="wood-pill">${GameIcon('dna', 14)} Care</button>
            <button type="button" id="sanc-decor-btn" class="wood-pill">${GameIcon('leaf', 14)} Decor</button>
            <button type="button" id="sanc-equip-btn" class="glossy-btn">${GameIcon('star', 14)} Evolve</button>
            <button type="button" id="sanc-games-btn" class="glossy-btn is-play">${GameIcon('gamepad', 14)} Arcade</button>
          </div>
          <div class="tama-ab-decor">
            <button type="button" id="tama-btn-a" class="tama-ab-btn" title="Open Minigames">A</button>
            <button type="button" id="tama-btn-b" class="tama-ab-btn" title="Pet All">B</button>
          </div>
        </div>

        <div id="sanc-sandbox-breed-bar" class="sanc-sandbox-breed-bar hidden">
          <span>🧪 1337 Breeding</span>
          <button type="button" id="sanc-sb-force-egg" class="wood-pill">🥚 Force Lay Egg</button>
          <button type="button" id="sanc-sb-instant-hatch" class="wood-pill">⚡ Instant Hatch</button>
        </div>

        <section id="sanc-decor-drawer" class="sanc-decor-drawer hidden">
          <div class="sanc-decor-head">
            <div class="sanc-decor-tabs">
              <button type="button" class="wood-pill sanc-dtab is-active" data-tab="owned">🪴 Owned</button>
              <button type="button" class="wood-pill sanc-dtab" data-tab="shop">🛍️ Shop</button>
              <button type="button" class="wood-pill sanc-dtab" data-tab="wallpaper">🖼️ Arena BG</button>
            </div>
            <small id="sanc-decor-meta">0/10 placed · Comfort 0/100</small>
            <button type="button" id="sanc-decor-done" class="glossy-btn is-play">Done</button>
          </div>
          <div class="sanc-decor-filters" id="sanc-decor-filters">
            <button type="button" class="sanc-dfilter is-active" data-cat="all">All</button>
            <button type="button" class="sanc-dfilter" data-cat="accessory">Accessories</button>
            <button type="button" class="sanc-dfilter" data-cat="nature">Nature &amp; Props</button>
            <button type="button" class="sanc-dfilter" data-cat="toy">Interactive Toys</button>
          </div>
          <div id="sanc-decor-grid" class="sanc-decor-grid"></div>
        </section>

        <div id="sanc-care-sheet" class="pile-modal hidden">
          <div class="wood-modal-card">
            <div class="pile-modal-head">
              <h3 id="sanc-cards-title">Lunacian Meadow Axies · Bond &amp; Care</h3>
              <button type="button" id="sanc-care-close" class="wood-pill">Close</button>
            </div>
            <small id="sanc-rate-summary">0.67 🌙/hr per happy Axie · +10% Bond in matching Biome</small>
            <div id="sanc-axie-cards" class="sanc-axie-cards" style="max-height:58dvh;overflow-y:auto"></div>
          </div>
        </div>

        <div id="sanc-slots-modal" class="pile-modal hidden">
          <div class="wood-modal-card">
            <div class="pile-modal-head">
              <h3 id="sanc-slots-title">Sanctuary Slots</h3>
              <button type="button" id="sanc-slots-close" class="wood-pill">Close</button>
            </div>
            <div id="sanc-slots-list" class="codex-list"></div>
          </div>
        </div>

        <div id="sanc-missions-modal" class="pile-modal hidden">
          <div class="wood-modal-card">
            <div class="pile-modal-head">
              <h3>Tamagotchi Missions &amp; Secrets</h3>
              <button type="button" id="sanc-missions-close" class="wood-pill">Close</button>
            </div>
            <div id="sanc-missions-list" class="codex-list"></div>
          </div>
        </div>

        <div id="sanc-goals-modal" class="pile-modal hidden"></div>

        <div id="sanc-equip-modal" class="pile-modal hidden">
          <div class="wood-modal-card">
            <div class="pile-modal-head">
              <h3>⚔️ Evolution, Gear &amp; Genes</h3>
              <button type="button" id="sanc-equip-close" class="wood-pill">Close</button>
            </div>
            <div id="sanc-equip-body" class="codex-list"></div>
          </div>
        </div>

        <div id="sanc-hatch-modal" class="pile-modal hidden">
          <div class="wood-modal-card hatch-modal-card">
            <div class="pile-modal-head">
              <h3 id="sanc-hatch-title">🐣 New Axie Hatched!</h3>
              <button type="button" id="sanc-hatch-close" class="wood-pill">Awesome!</button>
            </div>
            <div id="sanc-hatch-body" class="hatch-body"></div>
          </div>
        </div>
      </div>
    `
  }

  private showToast(msg: string) {
    const el = this.q('#sanc-toast')
    el.textContent = msg
    el.classList.remove('hidden')
    setTimeout(() => el.classList.add('hidden'), 2800)
  }

  private bind() {
    this.q('#sanc-claim-btn').addEventListener('click', () => {
      const res = this.sanctuary.claimAfkHarvest(this.roster, Date.now(), {
        sandbox: this.progression.isSandbox(),
      })
      if (res.claimableShards > 0 || res.actualBondXpGranted > 0) {
        if (res.claimableShards > 0) {
          this.gacha.addShards(res.claimableShards)
          this.progression.state.stats.afkHarvested += res.claimableShards
          this.progression.save()
          this.checkMissionsAndNotify()
          this.onBalanceChanged?.()
        }
        const parts: string[] = []
        if (res.claimableShards > 0) parts.push(`+${res.claimableShards} 🌙`)
        if (res.actualBondXpGranted > 0) parts.push(`+${res.actualBondXpGranted} Bond XP`)
        this.showToast(`Claimed ${parts.join(' & ')} AFK Harvest!`)
      } else {
        this.showToast('Check back later — keep Hunger & Happiness > 60% for AFK Bond XP!')
      }
      this.updateHud()
    })

    this.q('#sanc-feed-btn').addEventListener('click', () => {
      const w = Math.max(320, this.host.clientWidth || window.innerWidth)
      const h = Math.max(240, this.host.clientHeight || window.innerHeight)
      for (let i = 0; i < 4; i++) {
        this.berries.push({
          x: w * (0.2 + Math.random() * 0.6),
          y: h * (0.60 + Math.random() * 0.26),
        })
      }
      for (const node of this.petNodes.values()) {
        const b = this.berries[Math.floor(Math.random() * this.berries.length)]
        if (b) {
          node.targetX = b.x
          node.targetY = b.y
        }
        this.spawnHeart(node.spine.x, node.spine.y - 45, '🍎')
      }
      const res = this.sanctuary.feedAxies(Array.from(this.petNodes.keys()), {
        mode: 'free',
        sandbox: this.progression.isSandbox(),
        roster: this.roster,
      })
      if (res.fedCount > 0) {
        this.progression.state.stats.berriesFed += res.fedCount
        this.progression.state.stats.maxHappyFeedCount += res.highHappyFeeds
        this.progression.save()
        this.checkMissionsAndNotify()
        this.showToast(`Fed ${res.fedCount} Axie(s) · +${res.totalXp} Bond XP (4h Free Berry CD)`)
      } else {
        this.showToast('All room Axies are on Feed cooldown!')
      }
      this.updateHud()
    })

    this.q('#sanc-pet-btn').addEventListener('click', () => {
      let count = 0
      let xpTotal = 0
      for (const [id, node] of this.petNodes.entries()) {
        const res = this.sanctuary.petAxie(id, {
          sandbox: this.progression.isSandbox(),
          axieRecord: node.record,
        })
        if (!res.ok) continue
        this.spawnHeart(node.spine.x, node.spine.y - 50, res.xpGained > 0 ? `+${res.xpGained} XP` : '💖')
        playAnim(node.spine, ['activity/victory-pose', IDLE], false)
        node.spine.state?.addAnimation(0, IDLE, true, 0)
        count++
        xpTotal += res.xpGained
      }
      if (count > 0) {
        this.progression.state.stats.totalPets += count
        this.progression.save()
        this.checkMissionsAndNotify()
        this.showToast(`Petted ${count} Axie(s) · +${xpTotal} Bond XP`)
      } else {
        this.showToast('Pet is on cooldown (30m per Axie)!')
      }
      this.updateHud()
    })

    this.q('#sanc-rest-btn').addEventListener('click', () => {
      let sleepingCount = 0
      for (const [id, node] of this.petNodes.entries()) {
        const st = this.sanctuary.toggleRest(id)
        if (st.sleeping) {
          sleepingCount++
          playAnim(node.spine, ['activity/sleep', IDLE], true)
          this.spawnHeart(node.spine.x, node.spine.y - 45, '💤')
        } else {
          playAnim(node.spine, IDLE, true)
        }
      }
      if (sleepingCount >= 3) {
        this.progression.state.stats.threeNappingDone = true
        this.progression.save()
        this.checkMissionsAndNotify()
      }
      this.updateHud()
    })

    this.q('#sanc-slots-btn').addEventListener('click', () => {
      this.renderSlotsModal()
      this.q('#sanc-slots-modal').classList.remove('hidden')
    })
    this.q('#sanc-slots-close').addEventListener('click', () => {
      this.q('#sanc-slots-modal').classList.add('hidden')
    })

    this.q('#sanc-missions-btn').addEventListener('click', () => {
      this.renderMissionsModal()
      this.q('#sanc-missions-modal').classList.remove('hidden')
    })
    this.q('#sanc-missions-close').addEventListener('click', () => {
      this.q('#sanc-missions-modal').classList.add('hidden')
    })

    this.q('#sanc-care-open-btn').addEventListener('click', () => {
      this.q('#sanc-care-sheet').classList.remove('hidden')
    })
    this.q('#sanc-care-close').addEventListener('click', () => {
      this.q('#sanc-care-sheet').classList.add('hidden')
    })
    this.q('#sanc-goals-btn').addEventListener('click', () => {
      this.careerGoalsModal.open()
    })

    this.q('#sanc-equip-btn').addEventListener('click', () => {
      const targetId = this.sanctuary.getMainAxieId() ?? this.roster.list()[0]?.id
      if (targetId) this.renderEquipModal(targetId)
      this.q('#sanc-equip-modal').classList.remove('hidden')
    })
    this.q('#sanc-equip-close').addEventListener('click', () => {
      this.openEquipAxieId = null
      this.q('#sanc-equip-modal').classList.add('hidden')
    })

    this.q<HTMLSelectElement>('#sanc-main-select').addEventListener('change', (e) => {
      const id = (e.target as HTMLSelectElement).value
      if (!id) return
      this.sanctuary.setMainAxie(id, this.progression.getMaxSanctuarySlots(), this.progression.isSandbox())
      const assignedBiome = this.sanctuary.getAxieBiomeId(id)
      if (assignedBiome) {
        this.sanctuary.setActiveBiomeId(assignedBiome, this.progression.isSandbox())
      }
      void this.refresh()
    })

    const cycleBiome = (delta: -1 | 1) => {
      const sandbox = this.progression.isSandbox()
      const unlocked = BIOME_IDS.filter((b) => this.sanctuary.isBiomeUnlocked(b, sandbox))
      if (unlocked.length <= 1) {
        this.renderSlotsModal()
        this.q('#sanc-slots-modal').classList.remove('hidden')
        return
      }
      const curIdx = Math.max(0, unlocked.indexOf(this.sanctuary.getActiveBiomeId()))
      const nextId = unlocked[(curIdx + delta + unlocked.length) % unlocked.length]
      this.switchBiome(nextId)
    }
    this.q('#sanc-biome-prev').addEventListener('click', () => cycleBiome(-1))
    this.q('#sanc-biome-next').addEventListener('click', () => cycleBiome(1))

    const toggleDecorate = (force?: boolean) => {
      this.decorateMode = typeof force === 'boolean' ? force : !this.decorateMode
      this.decorLayer.setDecorateMode(this.decorateMode)
      this.q('.tama-shell').classList.toggle('is-decorating', this.decorateMode)
      this.q('#sanc-decor-drawer').classList.toggle('hidden', !this.decorateMode)
      this.q('#sanc-decor-btn').classList.toggle('is-active-decor', this.decorateMode)
      if (!this.decorateMode) {
        this.hideDecorToolbar()
      } else {
        this.renderDecorDrawer()
      }
      requestAnimationFrame(() => this.resizeNow())
    }
    this.q('#sanc-decor-btn').addEventListener('click', () => toggleDecorate())
    this.q('#sanc-decor-done').addEventListener('click', () => toggleDecorate(false))

    this.root.querySelectorAll<HTMLButtonElement>('.sanc-dtab').forEach((btn) => {
      btn.addEventListener('click', () => {
        const t = btn.dataset.tab as 'owned' | 'shop' | 'wallpaper' | undefined
        if (!t) return
        this.decorTab = t
        this.root.querySelectorAll('.sanc-dtab').forEach((b) => b.classList.toggle('is-active', b === btn))
        this.q('#sanc-decor-filters').classList.toggle('hidden', t === 'wallpaper')
        this.renderDecorDrawer()
      })
    })
    this.root.querySelectorAll<HTMLButtonElement>('.sanc-dfilter').forEach((btn) => {
      btn.addEventListener('click', () => {
        const cat = btn.dataset.cat as 'all' | DecorCategory | undefined
        if (!cat) return
        this.decorFilter = cat
        this.root.querySelectorAll('.sanc-dfilter').forEach((b) => b.classList.toggle('is-active', b === btn))
        this.renderDecorDrawer()
      })
    })

    this.q('#sanc-dec-flip').addEventListener('click', () => {
      const selId = this.decorLayer.getSelectedId()
      if (!selId) return
      const biomeId = this.sanctuary.getActiveBiomeId()
      const item = this.sanctuary.getPlacedDecor(biomeId).find((d) => d.id === selId)
      if (!item) return
      this.sanctuary.updatePlacedDecor(biomeId, selId, { flipX: !item.flipX })
      void this.syncActiveBiomeDecor()
    })
    this.q('#sanc-dec-layer').addEventListener('click', () => {
      const selId = this.decorLayer.getSelectedId()
      if (!selId) return
      const biomeId = this.sanctuary.getActiveBiomeId()
      const item = this.sanctuary.getPlacedDecor(biomeId).find((d) => d.id === selId)
      if (!item) return
      const nextLayer: -1 | 0 | 1 = item.zLayer === 0 ? 1 : item.zLayer === 1 ? -1 : 0
      this.sanctuary.updatePlacedDecor(biomeId, selId, { zLayer: nextLayer })
      const label = nextLayer === 1 ? 'Front' : nextLayer === -1 ? 'Back' : 'Auto Depth'
      this.showToast(`Layer: ${label}`)
      void this.syncActiveBiomeDecor()
    })
    this.q('#sanc-dec-remove').addEventListener('click', () => {
      const selId = this.decorLayer.getSelectedId()
      if (!selId) return
      const biomeId = this.sanctuary.getActiveBiomeId()
      this.sanctuary.removePlacedDecor(biomeId, selId)
      this.decorLayer.selectDecor(null)
      this.hideDecorToolbar()
      void this.syncActiveBiomeDecor()
      this.renderDecorDrawer()
      this.updateHud()
    })

    this.q('#sanc-egg-badge').addEventListener('click', () => {
      this.handleEggTap()
    })
    this.q('#sanc-hatch-close').addEventListener('click', () => {
      this.hatchPreviewApp?.destroy(true, { children: true, texture: false, baseTexture: false })
      this.hatchPreviewApp = null
      this.q('#sanc-hatch-modal').classList.add('hidden')
    })
    this.q('#sanc-sb-force-egg').addEventListener('click', () => {
      const biomeId = this.sanctuary.getActiveBiomeId()
      const res = this.sanctuary.forceLayBiomeEgg(biomeId, this.roster)
      this.showToast(res.message)
      if (res.ok) {
        this.redrawActiveBiomeEgg()
        this.updateHud()
      }
    })
    this.q('#sanc-sb-instant-hatch').addEventListener('click', () => {
      const biomeId = this.sanctuary.getActiveBiomeId()
      if (!this.sanctuary.instantHatchBiomeEgg(biomeId)) {
        this.showToast('Lay an Egg first!')
        return
      }
      this.handleEggTap()
    })

    const openGames = () => {
      const arcadeHost = this.q('#tama-arcade-host')
      const mainId = this.sanctuary.getMainAxieId()
      const mainNode = (mainId ? this.petNodes.get(mainId) : undefined) ?? Array.from(this.petNodes.values())[0]
      const lead = mainNode?.record.name ?? 'Main Axie'
      const petSprite = mainNode ? this.extractMainAxieSprite(mainNode) : null
      this.arcade?.destroy()
      arcadeHost.classList.remove('hidden')
      this.arcade = new TamagotchiArcade(
        arcadeHost,
        lead,
        petSprite,
        (shards, happy, label) => {
          this.gacha.addShards(shards)
          for (const id of this.petNodes.keys()) {
            const p = this.sanctuary.ensurePet(id)
            p.happiness = Math.min(100, p.happiness + happy)
          }
          this.sanctuary.save()
          this.progression.state.stats.totalPets += 1
          this.progression.save()
          this.checkMissionsAndNotify()
          this.onBalanceChanged?.()
          this.updateHud()
          this.showToast(`${label}: +${shards} 🌙 & +${happy}% Happiness!`)
        },
        () => {
          this.arcade?.destroy()
          this.arcade = null
          arcadeHost.classList.add('hidden')
        },
      )
    }
    this.q('#sanc-games-btn').addEventListener('click', openGames)
    this.q('#tama-btn-a').addEventListener('click', openGames)
    this.q('#tama-btn-b').addEventListener('click', () => this.q('#sanc-pet-btn').click())

    this.host.addEventListener('pointerdown', (e) => {
      const rect = this.host.getBoundingClientRect()
      const lx = e.clientX - rect.left
      const ly = e.clientY - rect.top
      this.pointerDownPos = { x: lx, y: ly }

      if (this.decorateMode) {
        const hitDecorId = this.decorLayer.hitTest(lx, ly)
        if (hitDecorId) {
          this.decorLayer.beginDrag(hitDecorId)
          this.host.setPointerCapture?.(e.pointerId)
          this.positionDecorToolbar(hitDecorId)
        } else {
          this.decorLayer.selectDecor(null)
          this.hideDecorToolbar()
        }
        return
      }

      let grabbedAxie = false
      for (const [id, node] of this.petNodes.entries()) {
        if (Math.hypot(lx - node.spine.x, ly - (node.spine.y - 25)) < 46) {
          this.draggingId = id
          this.dragOffset = { x: node.spine.x - lx, y: node.spine.y - ly }
          this.host.setPointerCapture?.(e.pointerId)
          grabbedAxie = true
          break
        }
      }

      if (!grabbedAxie) {
        // Check tap on Biome Egg nest first
        const activeEgg = this.sanctuary.getActiveEgg(this.sanctuary.getActiveBiomeId())
        if (activeEgg) {
          const ex = (activeEgg.xPct / 100) * rect.width
          const ey = (activeEgg.yPct / 100) * rect.height
          if (Math.hypot(lx - ex, ly - (ey - 16)) < 36) {
            this.handleEggTap()
            return
          }
        }
        // Tapping an interactive toy directly makes the closest Axie run over & play with it!
        const hitDecorId = this.decorLayer.hitTest(lx, ly)
        if (hitDecorId) {
          const biomeId = this.sanctuary.getActiveBiomeId()
          const placed = this.sanctuary.data.placedDecorByBiome[biomeId] ?? []
          const hitItem = placed.find((d) => d.id === hitDecorId)
          const def = hitItem ? getDecorById(hitItem.itemId) : undefined
          if (hitItem && def?.interactiveToy) {
            const react = this.decorLayer.triggerToyReaction(hitItem.id, def.interactiveToy, (Math.random() - 0.5) * 2, (Math.random() - 0.5))
            if (react) this.spawnHeart(react.x, react.y, react.emote)
            const firstNode = Array.from(this.petNodes.values())[0]
            if (firstNode) {
              firstNode.targetX = lx
              firstNode.targetY = Math.max(rect.height * 0.58, ly)
            }
            return
          }
        }
        this.swipeStart = { x: e.clientX, y: e.clientY }
      }
    })

    this.host.addEventListener('pointermove', (e) => {
      const rect = this.host.getBoundingClientRect()
      const lx = e.clientX - rect.left
      const ly = e.clientY - rect.top

      if (this.decorateMode && this.decorLayer.getDraggingId()) {
        const biomeId = this.sanctuary.getActiveBiomeId()
        const placed = this.sanctuary.data.placedDecorByBiome[biomeId] ?? []
        this.decorLayer.moveDrag(lx, ly, placed)
        const selId = this.decorLayer.getSelectedId()
        if (selId) this.positionDecorToolbar(selId)
        return
      }

      if (!this.draggingId) return
      const node = this.petNodes.get(this.draggingId)
      if (!node) return
      node.spine.x = lx + this.dragOffset.x
      node.spine.y = ly + this.dragOffset.y
    })

    const endDrag = (e: PointerEvent) => {
      if (this.decorateMode && this.decorLayer.getDraggingId()) {
        const rect = this.host.getBoundingClientRect()
        const lx = e.clientX - rect.left
        const ly = e.clientY - rect.top
        const movedDist = this.pointerDownPos
          ? Math.hypot(lx - this.pointerDownPos.x, ly - this.pointerDownPos.y)
          : 99
        const biomeId = this.sanctuary.getActiveBiomeId()
        const placed = this.sanctuary.data.placedDecorByBiome[biomeId] ?? []
        const result = this.decorLayer.endDrag(placed)
        if (result) {
          if (movedDist < 8) {
            this.positionDecorToolbar(result.placedId)
          } else if (result.committed) {
            this.sanctuary.updatePlacedDecor(biomeId, result.placedId, {
              xPct: result.xPct,
              yPct: result.yPct,
            })
            this.positionDecorToolbar(result.placedId)
          } else {
            this.showToast(result.reason ?? 'Cannot overlap solid decoration!')
            this.positionDecorToolbar(result.placedId)
          }
        }
        this.pointerDownPos = null
        return
      }

      if (this.swipeStart && !this.draggingId) {
        const dx = e.clientX - this.swipeStart.x
        const dy = e.clientY - this.swipeStart.y
        this.swipeStart = null
        if (Math.abs(dx) > 54 && Math.abs(dx) > Math.abs(dy) * 1.5) {
          cycleBiome(dx < 0 ? 1 : -1)
        }
      }

      if (!this.draggingId) return
      const id = this.draggingId
      this.draggingId = null
      const node = this.petNodes.get(id)
      if (!node) return
      node.spine.rotation = 0
      const w = Math.max(1, this.host.clientWidth || window.innerWidth)
      const h = Math.max(1, this.host.clientHeight || window.innerHeight)
      node.spine.x = Math.max(w * 0.1, Math.min(w * 0.9, node.spine.x))
      node.spine.y = Math.max(h * 0.56, Math.min(h * 0.9, node.spine.y))

      // Resolve drop against solid props & trigger any nearby Interactive Toy!
      const biomeId = this.sanctuary.getActiveBiomeId()
      const placed = this.sanctuary.data.placedDecorByBiome[biomeId] ?? []
      const dropBody = {
        xPct: (node.spine.x / w) * 100,
        yPct: (node.spine.y / h) * 100,
        vxPct: 0,
        vyPct: 0,
        radiusXPct: 6.5,
        radiusYPct: 3.8,
        isDragging: false,
      }
      const dropCol = resolveAxieAgainstDecor(dropBody, placed)
      node.spine.x = (dropBody.xPct / 100) * w
      node.spine.y = (dropBody.yPct / 100) * h
      for (const toy of dropCol.triggeredToys) {
        const react = this.decorLayer.triggerToyReaction(
          toy.placedId,
          toy.toyKind,
          toy.pushDirX,
          toy.pushDirY,
        )
        if (react) this.spawnHeart(react.x, react.y, react.emote)
        playAnim(node.spine, ['activity/victory-pose', IDLE], false)
        node.spine.state?.addAnimation(0, IDLE, true, 0)
      }

      const dragRes = this.sanctuary.recordDragDrop(id, node.spine.x / w, node.spine.y / h, {
        sandbox: this.progression.isSandbox(),
        axieRecord: node.record,
      })
      this.spawnHeart(
        node.spine.x,
        node.spine.y - 50,
        dragRes.xpGained > 0
          ? `+${dragRes.xpGained} XP${dragRes.biomeBonusApplied ? ' 🌿' : ''}`
          : dropCol.triggeredToys.length > 0
            ? '🎾 Happy!'
            : '💖',
      )
      this.progression.state.stats.dragPlayCount += 1
      if (dragRes.pet.bounceCount > this.progression.state.stats.maxSingleBounce) {
        this.progression.state.stats.maxSingleBounce = dragRes.pet.bounceCount
      }
      this.progression.save()
      this.checkMissionsAndNotify()
      this.updateHud()
    }
    this.host.addEventListener('pointerup', endDrag)
    this.host.addEventListener('pointercancel', endDrag)
  }

  private extractMainAxieSprite(node: PetNode): HTMLCanvasElement | null {
    try {
      const sx = node.spine.scale.x
      const sy = node.spine.scale.y
      const rot = node.spine.rotation
      node.spine.scale.set(-0.14, 0.14)
      node.spine.rotation = 0
      node.spine.update?.(0)
      const canvas = this.app.renderer.extract.canvas(node.spine as never) as HTMLCanvasElement
      node.spine.scale.set(sx, sy)
      node.spine.rotation = rot
      return canvas
    } catch {
      return null
    }
  }

  private checkMissionsAndNotify() {
    const unlocked = this.progression.evaluateMissions(this.roster, (shards) =>
      this.gacha.addShards(shards),
    )
    if (unlocked.length > 0) {
      this.showToast(`Mission Complete: ${unlocked.map((m) => m.rewardLabel).join(', ')}!`)
      this.onBalanceChanged?.()
      void this.refresh()
    }
  }

  private spawnHeart(x: number, y: number, symbol: string) {
    const label = new Text(symbol, FLOAT_STYLE)
    label.anchor.set(0.5, 0.5)
    label.position.set(x, y)
    label.zIndex = 9999
    this.app.stage.addChild(label)
    const start = performance.now()
    const tick = () => {
      const p = Math.min(1, (performance.now() - start) / 700)
      label.y = y - p * 36
      label.alpha = 1 - p
      if (p >= 1) {
        this.app.ticker.remove(tick)
        this.app.stage.removeChild(label)
        label.destroy()
      }
    }
    this.app.ticker.add(tick)
  }

  private tick(dt: number) {
    const w = Math.max(320, this.host.clientWidth || window.innerWidth)
    const h = Math.max(240, this.host.clientHeight || window.innerHeight)

    this.berryLayer.clear()
    for (const b of this.berries) {
      this.berryLayer.beginFill(0xef4444, 1)
      this.berryLayer.drawCircle(b.x, b.y, 6)
      this.berryLayer.endFill()
      this.berryLayer.beginFill(0x22c55e, 1)
      this.berryLayer.drawEllipse(b.x + 2, b.y - 6, 4, 2)
      this.berryLayer.endFill()
    }

    const mainId = this.sanctuary.getMainAxieId()
    const now = performance.now()
    if (mainId && now - this.lastMainReactAt > 5800) {
      this.lastMainReactAt = now
      const mainNode = this.petNodes.get(mainId)
      const mainPet = this.sanctuary.ensurePet(mainId)
      if (mainNode && !mainPet.sleeping && this.draggingId !== mainId) {
        const reactions = [
          { anim: 'defense/hit-by-normal', msg: '💢 Play-bit!' },
          { anim: 'defense/hit-by-ranged-attack', msg: '💥 Bonk!' },
          { anim: 'attack/melee/mouth-bite', msg: '🦷 Chomp!' },
          { anim: 'activity/victory-pose', msg: '💖 Happy!' },
        ]
        const pick = reactions[Math.floor(Math.random() * reactions.length)]
        playAnim(mainNode.spine, [pick.anim, IDLE], false)
        mainNode.spine.state?.addAnimation(0, IDLE, true, 0)
        this.spawnHeart(mainNode.spine.x, mainNode.spine.y - 62, pick.msg)
      }
    }

    this.shadow.clear()
    for (const [id, node] of this.petNodes.entries()) {
      const pet = this.sanctuary.ensurePet(id)
      const isDragging = this.draggingId === id
      if (isDragging) {
        node.wigglePhase += dt * 0.35
        node.spine.rotation = Math.sin(node.wigglePhase) * 0.16
      } else if (!pet.sleeping) {
        if (node.targetX !== null && node.targetY !== null) {
          const dx = node.targetX - node.spine.x
          const dy = node.targetY - node.spine.y
          const dist = Math.hypot(dx, dy)
          if (dist < 14) {
            this.berries = this.berries.filter((b) => Math.hypot(b.x - node.spine.x, b.y - node.spine.y) > 20)
            node.targetX = null
            node.targetY = null
          } else {
            const stepX = (dx / dist) * 1.4
            const stepY = (dy / dist) * 1.4
            node.spine.x += stepX * dt
            node.spine.y += stepY * dt
            const absS = Math.abs(node.spine.scale.x)
            if (Math.abs(stepX) > 0.04) node.spine.scale.x = stepX > 0 ? -absS : absS
          }
        } else {
          node.spine.x += node.vx * dt
          node.spine.y += node.vy * dt
          if (node.spine.x < w * 0.1 || node.spine.x > w * 0.9) node.vx *= -1
          if (node.spine.y < h * 0.58 || node.spine.y > h * 0.90) {
            node.vy *= -1
            node.spine.y = Math.max(h * 0.58, Math.min(h * 0.90, node.spine.y))
          }
          const absS = Math.abs(node.spine.scale.x)
          if (Math.abs(node.vx) > 0.04) node.spine.scale.x = node.vx > 0 ? -absS : absS
        }
      }
    }

    this.resolvePetCollisions(w, h)

    // Resolve roaming Axies against solid Biome decorations, Egg nest & Interactive Toys
    const activeBiome = this.sanctuary.getActiveBiomeId()
    const placedList = this.sanctuary.data.placedDecorByBiome[activeBiome] ?? []
    const activeEgg = this.sanctuary.getActiveEgg(activeBiome)
    const eggObstacle = activeEgg
      ? { xPct: activeEgg.xPct, yPct: activeEgg.yPct, radiusXPct: 6.2, radiusYPct: 3.8 }
      : null

    if (activeEgg && this.eggContainer.visible) {
      this.eggPhase += dt * 0.08
      const ex = (activeEgg.xPct / 100) * w
      const ey = (activeEgg.yPct / 100) * h
      const ready = isEggReadyToHatch(activeEgg)
      this.eggContainer.position.set(ex, ey)
      this.eggContainer.zIndex = Math.round(ey)
      if (ready) {
        this.eggGraphic.y = -Math.abs(Math.sin(this.eggPhase * 2.8)) * 9
        this.eggGraphic.rotation = Math.sin(this.eggPhase * 5.6) * 0.14
      } else {
        this.eggGraphic.y = 0
        this.eggGraphic.rotation = Math.sin(this.eggPhase * 1.3) * 0.07
      }
    }

    for (const [id, node] of this.petNodes.entries()) {
      const isDragging = this.draggingId === id
      const body = {
        xPct: (node.spine.x / w) * 100,
        yPct: (node.spine.y / h) * 100,
        vxPct: (node.vx / w) * 100,
        vyPct: (node.vy / h) * 100,
        radiusXPct: id === mainId ? 6.8 : 5.6,
        radiusYPct: id === mainId ? 4.0 : 3.3,
        isDragging,
      }
      const col = resolveAxieAgainstDecor(body, placedList, eggObstacle)
      if (!isDragging && col.collidedDecorIds.length > 0) {
        node.spine.x = (body.xPct / 100) * w
        node.spine.y = (body.yPct / 100) * h
        node.vx = (body.vxPct / 100) * w
        node.vy = (body.vyPct / 100) * h
        // Keep roaming speed comfortable after sliding around furniture
        const spd = Math.hypot(node.vx, node.vy)
        if (spd > 0.75) {
          node.vx = (node.vx / spd) * 0.55
          node.vy = (node.vy / spd) * 0.55
        }
      }
      for (const toy of col.triggeredToys) {
        const react = this.decorLayer.triggerToyReaction(
          toy.placedId,
          toy.toyKind,
          toy.pushDirX,
          toy.pushDirY,
        )
        if (react) {
          this.spawnHeart(react.x, react.y, react.emote)
          const lastHop = this.axieToyAnimCooldown.get(id) ?? 0
          if (now - lastHop > 1800) {
            this.axieToyAnimCooldown.set(id, now)
            playAnim(node.spine, ['activity/victory-pose', IDLE], false)
            node.spine.state?.addAnimation(0, IDLE, true, 0)
          }
        }
      }
    }

    this.decorLayer.tick(dt, placedList, () => {
      this.sanctuary.save()
    })

    for (const [id, node] of this.petNodes.entries()) {
      const isMain = id === mainId
      node.spine.zIndex = Math.round(node.spine.y)
      if (isMain) {
        this.shadow.lineStyle(2.5, 0xfacc15, 0.9)
        this.shadow.beginFill(0xfacc15, 0.16)
        this.shadow.drawEllipse(node.spine.x, node.spine.y + 4, 34, 10)
        this.shadow.endFill()
        this.shadow.lineStyle(0)
      } else {
        this.shadow.beginFill(0x000000, 0.28)
        this.shadow.drawEllipse(node.spine.x, node.spine.y + 3, 24, 7)
        this.shadow.endFill()
      }
    }
  }

  private resolvePetCollisions(w: number, h: number) {
    const nodes = Array.from(this.petNodes.entries())
    if (nodes.length < 2) return
    const mainId = this.sanctuary.getMainAxieId()
    const minX = w * 0.1
    const maxX = w * 0.9
    const minY = h * 0.58
    const maxY = h * 0.9
    const k = Math.min(1, w / 420)
    const radiusOf = (id: string) => (id === mainId ? 36 : 27) * k

    for (let pass = 0; pass < 2; pass++) {
      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const [idA, a] = nodes[i]
          const [idB, b] = nodes[j]
          const dx = b.spine.x - a.spine.x
          const dy = b.spine.y - a.spine.y
          const dist = Math.hypot(dx, dy)
          const minDist = radiusOf(idA) + radiusOf(idB)
          if (dist >= minDist) continue

          const nx = dist < 0.001 ? Math.cos((i + 1) * 1.3) : dx / dist
          const ny = dist < 0.001 ? Math.sin((i + 1) * 1.3) : dy / dist
          const overlap = minDist - dist
          const dragA = this.draggingId === idA
          const dragB = this.draggingId === idB

          if (!dragA && !dragB) {
            a.spine.x -= nx * overlap * 0.5
            a.spine.y -= ny * overlap * 0.5
            b.spine.x += nx * overlap * 0.5
            b.spine.y += ny * overlap * 0.5
          } else if (dragA && !dragB) {
            b.spine.x += nx * overlap
            b.spine.y += ny * overlap
          } else if (!dragA && dragB) {
            a.spine.x -= nx * overlap
            a.spine.y -= ny * overlap
          }

          const relVx = b.vx - a.vx
          const relVy = b.vy - a.vy
          const approach = relVx * nx + relVy * ny
          if (approach < 0) {
            const impulse = approach * 0.9
            if (!dragA) {
              a.vx += nx * impulse
              a.vy += ny * impulse
            }
            if (!dragB) {
              b.vx -= nx * impulse
              b.vy -= ny * impulse
            }
          }
        }
      }
    }

    for (const [id, node] of nodes) {
      if (this.draggingId === id) continue
      node.spine.x = Math.max(minX, Math.min(maxX, node.spine.x))
      node.spine.y = Math.max(minY, Math.min(maxY, node.spine.y))
      node.spine.zIndex = Math.round(node.spine.y)
    }
  }

  private getHighestRankedFloorCleared(): number {
    const cleared = this.rankedStore?.state.clearedFloors ?? []
    return cleared.length > 0 ? Math.max(...cleared) : 0
  }

  private redrawActiveBiomeEgg() {
    const biomeId = this.sanctuary.getActiveBiomeId()
    const egg = this.sanctuary.getActiveEgg(biomeId)
    this.eggGraphic.clear()
    if (!egg) {
      this.eggContainer.visible = false
      this.q('#sanc-egg-badge').classList.add('hidden')
      return
    }
    this.eggContainer.visible = true
    const ready = isEggReadyToHatch(egg)
    const palette: Record<BiomeEgg['rarityTier'], { shell: number; spot: number; glow: number }> = {
      common: { shell: 0xfef3c7, spot: 0xd97706, glow: 0xfde047 },
      pure_secret: { shell: 0xa7f3d0, spot: 0x059669, glow: 0x34d399 },
      collectible: { shell: 0xf5d0fe, spot: 0xa21caf, glow: 0xe879f9 },
      mystic_shiny: { shell: 0xfef08a, spot: 0xeab308, glow: 0xfacc15 },
    }
    const pal = palette[egg.rarityTier] ?? palette.common
    const g = this.eggGraphic

    // Ground shadow & cozy twig nest
    g.beginFill(0x000000, 0.28)
    g.drawEllipse(0, 4, 24, 8)
    g.endFill()
    g.beginFill(0x78350f, 1)
    g.lineStyle(2, 0x451a03, 1)
    g.drawEllipse(0, 1, 22, 8)
    g.endFill()
    g.lineStyle(1.5, 0xb45309, 0.9)
    g.drawEllipse(0, 0, 18, 6)

    // Radiant glow when ready to hatch
    if (ready) {
      g.lineStyle(0)
      g.beginFill(pal.glow, 0.34)
      g.drawCircle(0, -18, 25)
      g.endFill()
    }

    // Sculpted Axie Egg
    g.lineStyle(2, 0x451a03, 0.95)
    g.beginFill(pal.shell, 1)
    g.drawEllipse(0, -16, 14, 18)
    g.endFill()
    // Speckles + highlight
    g.lineStyle(0)
    g.beginFill(pal.spot, 0.72)
    g.drawCircle(-5, -18, 3.2)
    g.drawCircle(5, -13, 2.6)
    g.drawCircle(1, -24, 2.2)
    g.endFill()
    g.beginFill(0xffffff, 0.65)
    g.drawEllipse(-5, -23, 2.5, 4.5)
    g.endFill()
    this.updateEggBadgeUI()
  }

  private updateEggBadgeUI() {
    const biomeId = this.sanctuary.getActiveBiomeId()
    const egg = this.sanctuary.getActiveEgg(biomeId)
    const badge = this.q<HTMLButtonElement>('#sanc-egg-badge')
    if (!egg) {
      badge.classList.add('hidden')
      return
    }
    const ready = isEggReadyToHatch(egg)
    badge.classList.remove('hidden')
    badge.classList.toggle('is-ready', ready)
    badge.style.left = `${egg.xPct}%`
    badge.style.top = `${Math.max(18, egg.yPct - 18)}%`
    badge.textContent = ready
      ? '🥚 Tap to Hatch!'
      : `🥚 ${formatRemainingTime(egg.hatchesAt)}`
  }

  private handleEggTap() {
    const biomeId = this.sanctuary.getActiveBiomeId()
    const egg = this.sanctuary.getActiveEgg(biomeId)
    if (!egg) return
    const sandbox = this.progression.isSandbox()
    if (!isEggReadyToHatch(egg)) {
      this.showToast(
        `${EGG_RARITY_LABELS[egg.rarityTier]} · ${egg.parentAName} × ${egg.parentBName} (${formatRemainingTime(egg.hatchesAt)} left)`,
      )
      return
    }
    const res = this.sanctuary.hatchBiomeEgg(biomeId, this.roster, { sandbox })
    if (!res.ok || !res.offspring) {
      this.showToast(res.message)
      return
    }
    this.redrawActiveBiomeEgg()
    this.onRosterChanged?.()
    this.updateHud()
    void this.openHatchRevealModal(
      res.offspring,
      res.parentAName ?? 'Parent A',
      res.parentBName ?? 'Parent B',
      res.mutatedSecretClass ?? null,
    )
  }

  private async openHatchRevealModal(
    offspring: CustomAxieRecord,
    parentAName: string,
    parentBName: string,
    mutatedSecretClass: 'Mech' | 'Dawn' | 'Dusk' | null,
  ) {
    const modal = this.q('#sanc-hatch-modal')
    const title = this.q('#sanc-hatch-title')
    const body = this.q('#sanc-hatch-body')

    title.textContent = mutatedSecretClass
      ? `✨ SECRET MUTATION: ${mutatedSecretClass.toUpperCase()}!`
      : `🐣 Hatched ${offspring.name}!`

    const partsHtml = GENE_PART_SLOTS.map((slot) => {
      const lbl = formatGenePartLabel(slot, offspring.combo[slot], offspring.axieClass)
      return `<div class="hatch-part-chip"><small>${slot.toUpperCase()}</small><strong>${lbl.name}</strong></div>`
    }).join('')

    body.innerHTML = `
      <div class="hatch-confetti" aria-hidden="true">🎉 ✨ 🐣 ✨ 🎉</div>
      <div id="sanc-hatch-spine-host" class="hatch-spine-host"></div>
      <div class="hatch-summary">
        <strong>${offspring.name}</strong>
        <div class="sanc-card-badges">
          <span class="bond-lv-badge">${offspring.axieClass}</span>
          <span class="daily-cap-pill">${offspring.rarity ?? 'Rare'}</span>
          <span class="daily-cap-pill">Stage 1 · Bond Lv 1</span>
        </div>
        <small>Parents: ${parentAName} × ${parentBName}</small>
      </div>
      <div class="hatch-parts-grid">${partsHtml}</div>
      <small class="ruleset-hint">Added to your Roster! Raise Bond Lv 10 to unlock its hidden R1/R2 Gene Scanner.</small>
    `
    modal.classList.remove('hidden')

    this.hatchPreviewApp?.destroy(true, { children: true, texture: false, baseTexture: false })
    const host = body.querySelector<HTMLElement>('#sanc-hatch-spine-host')
    if (!host) return
    const app = new Application({
      width: 220,
      height: 150,
      backgroundAlpha: 0,
      antialias: true,
      resolution: Math.min(2, window.devicePixelRatio || 1),
      autoDensity: true,
    })
    host.appendChild(app.view as HTMLCanvasElement)
    this.hatchPreviewApp = app
    try {
      const spine = await createAxieSpineFromCombo(offspring.combo, { preferLocalFast: true })
      spine.scale.set(-0.145, 0.145)
      spine.position.set(110, 128)
      app.stage.addChild(spine as never)
      playAnim(spine, ['activity/victory-pose', IDLE], false)
      spine.state?.addAnimation(0, IDLE, true, 0)
    } catch {
      /* fallback silent */
    }
  }

  private switchBiome(biomeId: BiomeId) {
    const sandbox = this.progression.isSandbox()
    if (!this.sanctuary.isBiomeUnlocked(biomeId, sandbox)) {
      this.renderSlotsModal()
      this.q('#sanc-slots-modal').classList.remove('hidden')
      return
    }
    this.sanctuary.setActiveBiomeId(biomeId, sandbox)
    this.decorLayer.selectDecor(null)
    this.hideDecorToolbar()
    void this.refresh()
    if (this.decorateMode) this.renderDecorDrawer()
  }

  private hideDecorToolbar() {
    this.q('#sanc-decor-toolbar').classList.add('hidden')
  }

  private positionDecorToolbar(placedId: string) {
    const toolbar = this.q('#sanc-decor-toolbar')
    const pos = this.decorLayer.getNodeScreenPos(placedId)
    if (!pos || !this.decorateMode) {
      toolbar.classList.add('hidden')
      return
    }
    const w = Math.max(240, this.host.clientWidth || 360)
    const h = Math.max(180, this.host.clientHeight || 260)
    const clampedX = Math.max(96, Math.min(w - 96, pos.x))
    const placeBelow = pos.y < 86
    const clampedY = placeBelow
      ? Math.min(h - 40, pos.y + 42)
      : Math.max(40, pos.y - 54)
    toolbar.classList.toggle('is-below', placeBelow)
    toolbar.style.left = `${clampedX}px`
    toolbar.style.top = `${clampedY}px`
    toolbar.classList.remove('hidden')
  }

  private async syncActiveBiomeDecor() {
    const biomeId = this.sanctuary.getActiveBiomeId()
    const w = Math.max(320, this.host.clientWidth || window.innerWidth)
    const h = Math.max(240, this.host.clientHeight || window.innerHeight)
    this.decorLayer.setRoomSize(w, h)
    await this.decorLayer.syncPlacedList(this.sanctuary.data.placedDecorByBiome[biomeId] ?? [])
    this.updateBiomeHeaderUI()
  }

  private getDecorMilestoneCtx() {
    return {
      highestRankedFloorCleared: this.getHighestRankedFloorCleared(),
      maxBondLevel: this.sanctuary.getMaxBondLevelAcrossRoster(this.roster),
      maxNightmarePartsOnAnyAxie: this.sanctuary.getMaxNightmarePartsAcrossRoster(this.roster),
      sandbox: this.progression.isSandbox(),
    }
  }

  private renderDecorDrawer() {
    const biomeId = this.sanctuary.getActiveBiomeId()
    const placed = this.sanctuary.getPlacedDecor(biomeId)
    const comfort = this.sanctuary.getBiomeComfort(biomeId)
    const sandbox = this.progression.isSandbox()
    const mCtx = this.getDecorMilestoneCtx()
    const grid = this.q('#sanc-decor-grid')

    this.q('#sanc-decor-meta').textContent =
      `${placed.length}/${MAX_DECOR_PER_BIOME} placed · Comfort ${comfort.score}/100 (-${comfort.decayReductionPct}% decay · +${comfort.afkBonusPct}% 🌙)`

    if (this.decorTab === 'wallpaper') {
      const currentWp = this.sanctuary.getBiomeWallpaper(biomeId)
      const bestFloor = this.getHighestRankedFloorCleared()
      grid.innerHTML = BIOME_WALLPAPER_CATALOG.map((wp) => {
        const unlocked = sandbox || !wp.minTowerFloor || bestFloor >= wp.minTowerFloor
        const active = currentWp === wp.bgPath
        return `
          <button type="button" class="sanc-wp-card ${active ? 'is-active' : ''} ${unlocked ? '' : 'is-locked'}" data-wp="${wp.bgPath}" ${unlocked ? '' : 'disabled'}>
            <img src="${assetUrl(wp.bgPath)}" alt="${wp.name}" loading="lazy" />
            <span>${wp.name}</span>
            <small>${active ? 'Active' : unlocked ? 'Apply' : `Tower F${wp.minTowerFloor}`}</small>
          </button>
        `
      }).join('')
      grid.querySelectorAll<HTMLButtonElement>('.sanc-wp-card').forEach((btn) => {
        btn.addEventListener('click', () => {
          const wp = btn.dataset.wp
          if (!wp) return
          this.sanctuary.setBiomeWallpaper(biomeId, wp)
          const img = this.q<HTMLImageElement>('#sanc-bg-img')
          img.src = assetUrl(wp)
          this.renderDecorDrawer()
          this.showToast('Biome wallpaper updated!')
        })
      })
      return
    }

    const filtered = DECORATIONS_CATALOG.filter((item) => {
      if (this.decorFilter !== 'all' && item.category !== this.decorFilter) return false
      const owned = isDecorOwned(item, this.sanctuary.data.ownedDecorIds, mCtx)
      return this.decorTab === 'owned' ? owned : !owned
    })

    if (filtered.length === 0) {
      grid.innerHTML = `<div class="sanc-decor-empty">${
        this.decorTab === 'shop'
          ? 'All decorations in this category are owned!'
          : 'No owned decorations in this category yet — check the Shop tab!'
      }</div>`
      return
    }

    grid.innerHTML = filtered
      .map((item) => {
        const placedCount = placed.filter((p) => p.itemId === item.id).length
        const tag = item.interactiveToy
          ? '<span class="sanc-dtag is-toy">Toy</span>'
          : item.walkable
            ? '<span class="sanc-dtag is-walk">Walkable</span>'
            : '<span class="sanc-dtag">Solid</span>'
        const milestoneMet = isDecorMilestoneMet(item, mCtx)
        const actionLabel =
          this.decorTab === 'owned'
            ? placed.length >= MAX_DECOR_PER_BIOME
              ? 'Room Full'
              : `Place${placedCount > 0 ? ` (${placedCount})` : ''}`
            : milestoneMet || sandbox
              ? 'Claim Free'
              : `Buy ${item.price} 🌙`

        return `
          <div class="sanc-decor-card">
            <div class="sanc-decor-card-top">
              <span class="sanc-decor-ico">${item.icon}</span>
              <div class="sanc-decor-info">
                <strong>${item.name}</strong>
                <div class="sanc-decor-pills">
                  <span class="sanc-dtag is-comfort">+${item.comfort}★</span>
                  ${tag}
                </div>
              </div>
            </div>
            <small>${item.milestone && this.decorTab === 'shop' ? item.milestone.label : item.desc}</small>
            <button type="button" class="wood-pill sanc-decor-act" data-item="${item.id}" ${
              this.decorTab === 'owned' && placed.length >= MAX_DECOR_PER_BIOME ? 'disabled' : ''
            }>${actionLabel}</button>
          </div>
        `
      })
      .join('')

    grid.querySelectorAll<HTMLButtonElement>('.sanc-decor-act').forEach((btn) => {
      btn.addEventListener('click', () => {
        const itemId = btn.dataset.item
        if (!itemId) return
        if (this.decorTab === 'shop') {
          const res = this.sanctuary.buyDecor(
            itemId,
            (cost) => this.gacha.spendShards(cost, sandbox),
            sandbox,
          )
          this.showToast(res.message)
          if (res.ok) {
            this.onBalanceChanged?.()
            this.renderDecorDrawer()
          }
          return
        }
        const curPlaced = this.sanctuary.data.placedDecorByBiome[biomeId] ?? []
        const spot = findValidPlacementSpot(itemId, curPlaced, 50, 74)
        const placeRes = this.sanctuary.placeDecor(biomeId, itemId, spot.xPct, spot.yPct)
        if (!placeRes.ok) {
          this.showToast(placeRes.reason ?? 'Could not place decoration.')
          return
        }
        if (placeRes.placed) {
          this.decorLayer.selectDecor(placeRes.placed.id)
        }
        void this.syncActiveBiomeDecor().then(() => {
          if (placeRes.placed) this.positionDecorToolbar(placeRes.placed.id)
        })
        this.renderDecorDrawer()
        this.updateHud()
      })
    })
  }

  private updateBiomeHeaderUI() {
    const sandbox = this.progression.isSandbox()
    const activeBiome = this.sanctuary.getActiveBiomeId()
    const def = getBiomeDef(activeBiome)
    const comfort = this.sanctuary.getBiomeComfort(activeBiome)
    const cap = this.sanctuary.getBiomeSlotCap(activeBiome, sandbox)
    const assigned = this.sanctuary.getBiomeAxieIds(activeBiome)

    this.q('#sanc-biome-pill').textContent =
      `${def.icon} ${def.shortName} · Comfort ${comfort.score}/100 · Axies ${assigned.length}/${cap}`

    const tabsHost = this.q('#sanc-biome-tabs')
    tabsHost.innerHTML = BIOME_IDS.map((bId) => {
      const bDef = BIOME_DEFS[bId]
      const unlocked = this.sanctuary.isBiomeUnlocked(bId, sandbox)
      const bCap = this.sanctuary.getBiomeSlotCap(bId, sandbox)
      const count = this.sanctuary.getBiomeAxieIds(bId).length
      const active = bId === activeBiome
      return `
        <button type="button" class="sanc-biome-tab ${active ? 'is-active' : ''} ${unlocked ? '' : 'is-locked'}" data-biome="${bId}">
          <span>${bDef.icon} ${bDef.shortName}</span>
          <small>${unlocked ? `${count}/${bCap}` : '🔒'}</small>
        </button>
      `
    }).join('')
    tabsHost.querySelectorAll<HTMLButtonElement>('.sanc-biome-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        const b = btn.dataset.biome as BiomeId | undefined
        if (b) this.switchBiome(b)
      })
    })
  }

  private renderSlotsModal() {
    const sandbox = this.progression.isSandbox()
    const totalDeployed = this.sanctuary.getAllDeployedAxieIds(sandbox).length
    const totalSlots = this.sanctuary.getTotalUnlockedSlots(sandbox)
    this.q('#sanc-slots-title').textContent =
      `Biomes & Axie Rooms (${totalDeployed}/${totalSlots} deployed · max 9)`

    const unlockCtx = {
      highestRankedFloorCleared: this.getHighestRankedFloorCleared(),
      shards: this.gacha.wallet.shards,
      sandbox,
    }

    const meadowGate = checkMeadowSlot3Unlock(this.sanctuary.data.meadowMaxSlots, unlockCtx)
    const lagoonGate = checkBiomeUnlock('lagoon', this.sanctuary.data.unlockedBiomes, unlockCtx)
    const ruinsGate = checkBiomeUnlock('ruins', this.sanctuary.data.unlockedBiomes, unlockCtx)

    const unlockCards: string[] = []
    if (!meadowGate.alreadyUnlocked) {
      unlockCards.push(`
        <div class="codex-item sanc-slot-unlock-card">
          <div class="codex-item-head">
            <strong>🌿 Unlock Meadow Slot 3/3</strong>
            <span class="wood-plaque">${sandbox ? 'FREE (1337)' : `${meadowGate.shardCost} 🌙`}</span>
          </div>
          <small>Clear Ranked Floor ${meadowGate.requiredFloor} + ${meadowGate.shardCost} 🌙</small>
          ${
            meadowGate.missingReasons.length > 0
              ? `<small class="sanc-gate-missing">Missing: ${meadowGate.missingReasons.join(' · ')}</small>`
              : '<small class="sanc-gate-ready">✓ Ready to unlock!</small>'
          }
          <button type="button" id="sanc-unlock-meadow3" class="glossy-btn is-play" ${meadowGate.canUnlock ? '' : 'disabled'}>
            Unlock Meadow 3rd Slot (${sandbox ? '1337' : `${meadowGate.shardCost} 🌙`})
          </button>
        </div>
      `)
    }
    if (!lagoonGate.alreadyUnlocked) {
      unlockCards.push(`
        <div class="codex-item sanc-slot-unlock-card">
          <div class="codex-item-head">
            <strong>🐚 Unlock Coral Lagoon (3 Slots)</strong>
            <span class="wood-plaque">${sandbox ? 'FREE (1337)' : `${lagoonGate.shardCost} 🌙`}</span>
          </div>
          <small>${BIOME_DEFS.lagoon.unlockSummary} · ${BIOME_DEFS.lagoon.affinityLabel}</small>
          ${
            lagoonGate.missingReasons.length > 0
              ? `<small class="sanc-gate-missing">Missing: ${lagoonGate.missingReasons.join(' · ')}</small>`
              : '<small class="sanc-gate-ready">✓ Ready to unlock!</small>'
          }
          <button type="button" id="sanc-unlock-lagoon" class="glossy-btn is-play" ${lagoonGate.canUnlock ? '' : 'disabled'}>
            Unlock Coral Lagoon (${sandbox ? '1337' : `${lagoonGate.shardCost} 🌙`})
          </button>
        </div>
      `)
    }
    if (!ruinsGate.alreadyUnlocked) {
      unlockCards.push(`
        <div class="codex-item sanc-slot-unlock-card">
          <div class="codex-item-head">
            <strong>🏛️ Unlock Ancient Ruins (3 Slots)</strong>
            <span class="wood-plaque">${sandbox ? 'FREE (1337)' : `${ruinsGate.shardCost} 🌙`}</span>
          </div>
          <small>${BIOME_DEFS.ruins.unlockSummary} · ${BIOME_DEFS.ruins.affinityLabel}</small>
          ${
            ruinsGate.missingReasons.length > 0
              ? `<small class="sanc-gate-missing">Missing: ${ruinsGate.missingReasons.join(' · ')}</small>`
              : '<small class="sanc-gate-ready">✓ Ready to unlock!</small>'
          }
          <button type="button" id="sanc-unlock-ruins" class="glossy-btn is-play" ${ruinsGate.canUnlock ? '' : 'disabled'}>
            Unlock Ancient Ruins (${sandbox ? '1337' : `${ruinsGate.shardCost} 🌙`})
          </button>
        </div>
      `)
    }
    if (unlockCards.length === 0) {
      unlockCards.push(
        `<div class="codex-item"><strong>★ All 3 Biomes &amp; 9 Axie Slots Unlocked!</strong><small>Up to 6.0 🌙/hr base AFK (+15% with 100 Comfort + Collectible bonus).</small></div>`,
      )
    }

    const all = this.roster.list()
    const listHost = this.q('#sanc-slots-list')
    listHost.innerHTML =
      unlockCards.join('') +
      all
        .map((r) => {
          const curBiome = this.sanctuary.getAxieBiomeId(r.id)
          const pet = this.sanctuary.ensurePet(r.id)
          const biomeBtns = BIOME_IDS.map((bId) => {
            const bDef = BIOME_DEFS[bId]
            const unlocked = this.sanctuary.isBiomeUnlocked(bId, sandbox)
            const cap = this.sanctuary.getBiomeSlotCap(bId, sandbox)
            const count = this.sanctuary.getBiomeAxieIds(bId).length
            const isHere = curBiome === bId
            const affinity = hasBiomeBondAffinity(bId, r)
            const full = !isHere && count >= cap
            return `
              <button type="button" class="wood-pill sanc-assign-biome ${isHere ? 'is-assigned' : ''}" data-id="${r.id}" data-biome="${bId}" ${
                !unlocked || full ? 'disabled' : ''
              }>
                ${bDef.icon} ${bDef.shortName}${affinity ? ' +10%' : ''}${isHere ? ' ✓' : unlocked ? ` (${count}/${cap})` : ' 🔒'}
              </button>
            `
          }).join('')
          return `
            <div class="codex-item sanc-assign-row">
              <div class="codex-item-head">
                <strong>${r.name} (${r.axieClass}) · Bond Lv ${pet.bondLevel}</strong>
                ${
                  curBiome
                    ? `<button type="button" class="wood-pill sanc-remove-biome" data-id="${r.id}">Remove</button>`
                    : '<small>Not deployed</small>'
                }
              </div>
              <div class="sanc-assign-btns">${biomeBtns}</div>
            </div>
          `
        })
        .join('')

    listHost.querySelector('#sanc-unlock-meadow3')?.addEventListener('click', () => {
      const res = this.sanctuary.unlockMeadowSlot3({
        ...unlockCtx,
        spendShards: (n) => this.gacha.spendShards(n, sandbox),
      })
      this.showToast(res.message)
      if (res.ok) {
        this.onBalanceChanged?.()
        this.renderSlotsModal()
        this.updateHud()
      }
    })
    listHost.querySelector('#sanc-unlock-lagoon')?.addEventListener('click', () => {
      const res = this.sanctuary.unlockBiomeRoom('lagoon', {
        ...unlockCtx,
        spendShards: (n) => this.gacha.spendShards(n, sandbox),
      })
      this.showToast(res.message)
      if (res.ok) {
        this.onBalanceChanged?.()
        this.renderSlotsModal()
        void this.refresh()
      }
    })
    listHost.querySelector('#sanc-unlock-ruins')?.addEventListener('click', () => {
      const res = this.sanctuary.unlockBiomeRoom('ruins', {
        ...unlockCtx,
        spendShards: (n) => this.gacha.spendShards(n, sandbox),
      })
      this.showToast(res.message)
      if (res.ok) {
        this.onBalanceChanged?.()
        this.renderSlotsModal()
        void this.refresh()
      }
    })

    listHost.querySelectorAll<HTMLButtonElement>('.sanc-assign-biome').forEach((b) => {
      b.addEventListener('click', () => {
        const id = b.dataset.id
        const biome = b.dataset.biome as BiomeId | undefined
        if (!id || !biome) return
        const res = this.sanctuary.assignAxieToBiome(id, biome, sandbox)
        if (!res.ok && res.reason) this.showToast(res.reason)
        this.renderSlotsModal()
        void this.refresh()
      })
    })
    listHost.querySelectorAll<HTMLButtonElement>('.sanc-remove-biome').forEach((b) => {
      b.addEventListener('click', () => {
        const id = b.dataset.id
        if (!id) return
        this.sanctuary.removeAxieFromBiome(id)
        this.renderSlotsModal()
        void this.refresh()
      })
    })
  }

  private updateLiveEquipTimers() {
    if (!this.openEquipAxieId) return
    const pet = this.sanctuary.ensurePet(this.openEquipAxieId)
    const ev = pet.evolvingPart
    const timerEl = this.root.querySelector<HTMLElement>('#evo-inc-timer')
    if (ev && timerEl) {
      if (isEvolutionReadyToClaim(ev)) {
        this.renderEquipModal(this.openEquipAxieId)
      } else {
        timerEl.textContent = formatRemainingTime(ev.endsAt)
      }
    }
  }

  private renderEquipModal(selectedId: string) {
    this.openEquipAxieId = selectedId
    const body = this.q('#sanc-equip-body')
    const all = this.roster.list()
    const rec = this.roster.get(selectedId) ?? all[0]
    if (!rec) return
    const pet = this.sanctuary.ensurePet(rec.id)
    const sandbox = this.progression.isSandbox()
    const evolvedCount = countEvolvedParts(rec.partStages)
    const nextGate = getNextEvolutionGate(evolvedCount)
    const nextXpNeed = xpToNextBondLevel(pet.bondLevel)
    const xpPct =
      pet.bondLevel >= MAX_BOND_LEVEL
        ? 100
        : Math.min(100, Math.round((pet.bondXp / Math.max(1, nextXpNeed)) * 100))
    const ev = pet.evolvingPart
    const evReady = isEvolutionReadyToClaim(ev)
    const incGate = getGateForIncubation(rec.partStages)
    const speedCost = ev ? (sandbox ? 0 : getSpeedUpShardCost(ev, incGate.shardCost)) : 0

    const legalRunes = sortRunesByRarity(
      RUNES_CATALOG.filter((r) => r.cls === 'Neutral' || r.cls === rec.axieClass),
    )
    const runeProgress = buildRuneUnlockProgress({
      highestTowerFloor: this.getHighestRankedFloorCleared(),
      roster: this.roster,
      sanctuary: this.sanctuary,
      sandbox,
    })
    const bondMystics = getClassBondRuneMilestones(rec.axieClass)
    const legalCharms = CHARMS_CATALOG.filter((c) => c.cls === 'Neutral' || c.cls === rec.axieClass)
    let selectedRuneId: string | null = rec.runeId ?? null
    const ppInfo = calculateAxiePP(rec)
    const slots: PartSlot[] = ['Eyes', 'Ears', 'Horn', 'Mouth', 'Back', 'Tail']
    const cardCharms: Partial<Record<PartSlot, string | null>> = { ...(rec.cardCharms ?? {}) }
    if (Object.keys(cardCharms).length === 0 && rec.charmIds.length > 0) {
      rec.charmIds.forEach((cid, i) => {
        if (slots[i]) cardCharms[slots[i]] = cid
      })
    }

    const calcUsedPp = () =>
      slots.reduce((sum, s) => {
        const cid = cardCharms[s]
        const ch = cid ? CHARMS_CATALOG.find((c) => c.id === cid) : undefined
        return sum + (ch?.ppCost ?? 0)
      }, 0)

    const incubationBlock = ev
      ? evReady
        ? `
          <div class="evo-inc-card is-ready">
            <div>
              <strong>★ ${ev.slot} Stage 2 Ready!</strong>
              <small>Incubation complete — claim to unlock Stage 2 stats &amp; art.</small>
            </div>
            <button type="button" id="evo-claim-btn" class="glossy-btn is-claim-glow">★ Claim Stage 2</button>
          </div>
        `
        : `
          <div class="evo-inc-card">
            <div>
              <strong>⏳ Incubating ${ev.slot} → Stage 2</strong>
              <small>Remaining: <b id="evo-inc-timer">${formatRemainingTime(ev.endsAt)}</b></small>
            </div>
            <button type="button" id="evo-speedup-btn" class="wood-pill is-speedup-btn">
              ⚡ Speed Up (${sandbox ? 'Free' : `${speedCost} 🌙`})
            </button>
          </div>
        `
      : ''

    const tierPerks = getAxieCollectibleTier(rec)
    const activeMorphs = getActiveMorphs(rec)
    const hasNmBody = rec.combo.body === NIGHTMARE_BODY_KEY
    const nmCounts = countNightmareParts(rec.partVariants, rec.combo)
    const nmChancePct = Math.round(getNightmareEvolutionChance(pet.bondLevel) * 100)
    const shinyChancePct = Math.round(getShinyNightmareChance(hasNmBody) * 100)
    const darkFlames = this.gacha.wallet.darkFlames ?? 0
    const accUnlocked = hasUnlockedNightmareAccessories(rec, sandbox)

    const hpInfo = computeOriginsAxieHp(rec)
    const s1Cards = buildCardsForCombo(rec.axieClass, rec.combo, rec.morph, undefined, 'origins', rec.morphs, false, rec.starterAxieId)
    const s2Cards = buildCardsForCombo(
      rec.axieClass,
      rec.combo,
      rec.morph,
      { Eyes: 2, Ears: 2, Horn: 2, Mouth: 2, Back: 2, Tail: 2 },
      'origins',
      rec.morphs,
      false,
      rec.starterAxieId,
    )
    const fmtEvoDiff = (slotIdx: number, isS2: boolean) => {
      const c1 = s1Cards[slotIdx]
      const c2 = s2Cards[slotIdx]
      if (!c1 || !c2) return ''
      const statStr = (c: typeof c1) => {
        const p: string[] = []
        if (c.damage > 0) p.push(`⚔️${c.damage}`)
        if (c.shield > 0) p.push(`🛡️${c.shield}`)
        if (c.heal > 0) p.push(`💚${c.heal}`)
        return p.join(' ') || 'Skill'
      }
      return isS2
        ? `<small class="evo-stat-diff is-s2">${c2.name} · ${statStr(c2)} · +5 HP</small>`
        : `<small class="evo-stat-diff">${c1.name} · ${statStr(c1)} → ${statStr(c2)} (+5 HP)</small>`
    }

    body.innerHTML = `
      <label class="settings-row">
        <span>Select Axie</span>
        <select id="equip-axie-sel">
          ${all.map((a) => `<option value="${a.id}" ${a.id === rec.id ? 'selected' : ''}>${a.name} (${a.axieClass})</option>`).join('')}
        </select>
      </label>

      <div class="evo-drawer-tabs">
        <button type="button" class="wood-pill sanc-eq-tab${this.equipTab === 'evo' ? ' is-active' : ''}" data-eqtab="evo">★ Evolution &amp; Gear</button>
        <button type="button" class="wood-pill sanc-eq-tab${this.equipTab === 'genes' ? ' is-active' : ''}" data-eqtab="genes">🧬 Gene Scanner</button>
      </div>

      ${
        this.equipTab === 'genes'
          ? renderGeneScannerHtml(rec, pet.bondLevel, sandbox, this.roster)
          : `
      <div class="evo-section">
        <div class="evo-bond-header">
          <span class="bond-lv-badge">Bond Lv ${pet.bondLevel}/${MAX_BOND_LEVEL}</span>
          <span class="daily-cap-pill">${pet.dailyBondXpEarned}/${DAILY_BOND_XP_CAP} today</span>
        </div>
        <div class="collectible-perk-banner">
          <span class="collectible-tier-pill">${tierPerks.badgeIcon} ${tierPerks.label}</span>
          <span>❤️ <b>${hpInfo.battleTotalHp} HP</b> (400${hpInfo.collectibleHp ? `+${hpInfo.collectibleHp} Col` : ''}${hpInfo.stage2Hp ? `+${hpInfo.stage2Hp} S2` : ''}${hpInfo.charmHp ? `+${hpInfo.charmHp} Charm` : ''}${hpInfo.runeHp ? `+${hpInfo.runeHp} Rune` : ''})</span>
          <span>Morphs: <b>${activeMorphs.length}/${tierPerks.maxMorphSlots}</b></span>
          <span>AFK: <b>+${Math.round(tierPerks.sanctuaryAfkBonus * 100)}%</b></span>
          ${hasNmBody ? '<span class="nm-badge-inline">🔥 Nightmare Body</span>' : `<span class="daily-cap-pill">NM Pity: ${rec.nightmareDevolutions ?? 0}/${NIGHTMARE_BODY_HARD_PITY}</span>`}
        </div>
        <div class="nm-odds-strip">
          <span>🔥 Nightmare: <b>${nmChancePct}%</b></span>
          <span>✨ Shiny: <b>${shinyChancePct}%</b></span>
          <span>🔥 Flames: <b>${sandbox ? '∞' : darkFlames}</b></span>
        </div>
        <div class="bond-xp-bar-wrap">
          <div class="bond-xp-bar-fill" style="width:${xpPct}%"></div>
          <span class="bond-xp-bar-text">${pet.bondLevel >= MAX_BOND_LEVEL ? 'MAX BOND LV 60' : `${pet.bondXp} / ${nextXpNeed} XP`}</span>
        </div>
        <small class="evo-next-gate">
          ${
            nextGate
              ? `Next Stage 2 (${nextGate.step}/6): Requires Bond Lv ${nextGate.minBondLevel}, ${nextGate.shardCost} 🌙 &amp; ${nextGate.durationHours}h`
              : '★ All 6 Parts Evolved to Stage 2!'
          }
        </small>
        <div class="bond-rune-track">
          ${bondMystics
            .slice(0, 4)
            .map((r) => {
              const ok = isRuneUnlocked(r, runeProgress)
              return `<span class="rune-milestone-chip is-mystic${ok ? ' is-unlocked' : ' is-locked'}">${ok ? '✓' : '🔒'} ${r.name} (${r.unlockCondition.label})</span>`
            })
            .join('')}
        </div>
        ${
          sandbox
            ? `
            <div class="evo-sandbox-bar">
              <button type="button" id="evo-sandbox-max-btn" class="wood-pill is-stage2-btn">🧪 Max Lv60 &amp; Stage 2</button>
              <button type="button" id="evo-sb-nm-btn" class="wood-pill nm-sandbox-btn">🔥 Force Nightmare</button>
              <button type="button" id="evo-sb-shiny-btn" class="wood-pill shiny-sandbox-btn">✨ Force Shiny</button>
              <button type="button" id="evo-sb-body-btn" class="wood-pill">${hasNmBody ? '🖤 Body: NM ✓' : '🖤 Toggle NM Body'}</button>
              <button type="button" id="evo-sb-flames-btn" class="wood-pill">+5 🔥 Flames</button>
            </div>
            `
            : ''
        }
        ${incubationBlock}
        <div class="evo-slots-grid">
          ${slots
            .map((slot, slotIdx) => {
              const slotLower = slot.toLowerCase() as 'eyes' | 'ears' | 'horn' | 'mouth' | 'back' | 'tail'
              const curStage = rec.awakened || rec.partStages?.[slot] === 2 ? 2 : 1
              const variant = rec.partVariants?.[slot] ?? 'normal'
              const eligible = isNightmareEligiblePart(slot, rec.combo[slotLower])
              const isIncubatingThis = ev?.slot === slot
              const chk = canStartPartEvolution({
                rec,
                slot,
                bondLevel: pet.bondLevel,
                evolvingPart: ev,
                shards: this.gacha.wallet.shards,
                sandbox,
              })
              const variantBadge =
                variant === 'shiny_nightmare'
                  ? '<span class="shiny-nm-badge">✨ Shiny NM</span>'
                  : variant === 'nightmare'
                    ? '<span class="nm-badge-inline">🔥 Nightmare</span>'
                    : eligible
                      ? '<span class="nm-elig-pill">🌙 NM</span>'
                      : ''
              const btnLabel =
                curStage === 2
                  ? '★ Stage 2'
                  : isIncubatingThis
                    ? evReady
                      ? '★ Ready'
                      : '⏳ Incubating'
                    : sandbox
                      ? 'Awaken (1337)'
                      : chk.ok && chk.gate
                        ? `Evolve (${chk.gate.shardCost}🌙 · ${chk.gate.durationHours}h)`
                        : chk.reason ?? 'Locked'
              return `
                <div class="evo-slot-row">
                  <div class="evo-slot-meta">
                    <span class="evo-slot-label">${slot} ${variantBadge}</span>
                    ${fmtEvoDiff(slotIdx, curStage === 2)}
                  </div>
                  <div class="evo-slot-actions">
                    <button type="button" class="wood-pill evo-part-btn${curStage === 2 ? ' is-stage2-btn' : ''}" data-slot="${slot}" ${!chk.ok ? 'disabled' : ''}>
                      ${btnLabel}
                    </button>
                    ${
                      curStage === 2
                        ? `<button type="button" class="wood-pill evo-devolve-btn" data-slot="${slot}">🔥 Devolve</button>`
                        : ''
                    }
                  </div>
                </div>
              `
            })
            .join('')}
        </div>
        <div class="nm-accessories-box">
          <div class="evo-bond-header">
            <strong>Nightmare Accessories (${nmCounts.total}/2)</strong>
            <small>${accUnlocked ? 'Unlocked ✓' : 'Evolve 2+ NM parts'}</small>
          </div>
          <div class="nm-acc-row">
            <button type="button" class="wood-pill sanc-nm-acc-btn${!rec.nightmareAccessory ? ' is-stage2-btn' : ''}" data-acc="" ${!accUnlocked ? 'disabled' : ''}>None</button>
            ${NIGHTMARE_ACCESSORIES.map(
              (acc) => `
              <button type="button" class="wood-pill sanc-nm-acc-btn${rec.nightmareAccessory === acc.id ? ' is-stage2-btn' : ''}" data-acc="${acc.id}" ${!accUnlocked ? 'disabled' : ''}>
                ${acc.icon} ${acc.name}
              </button>
            `,
            ).join('')}
          </div>
        </div>
      </div>

      <div class="rune-picker-section">
        <div class="settings-row">
          <strong>◆ Runes (${rec.axieClass} + Neutral)</strong>
          <small>${sandbox ? '1337 All Unlocked' : `Tower Best F${runeProgress.highestTowerFloor}`}</small>
        </div>
        <div class="rune-picker-grid">
          <button type="button" class="rune-pick-card${!selectedRuneId ? ' is-selected' : ''}" data-rune-id="">
            <div class="rune-pick-head"><strong>None</strong><span class="rarity-pill is-common">Clear</span></div>
            <small>Unequip Rune</small>
          </button>
          ${legalRunes
            .map((r) => {
              const unlocked = isRuneUnlocked(r, runeProgress)
              const active = selectedRuneId === r.id
              return `
                <button type="button" class="rune-pick-card is-${r.rarity.toLowerCase()}${active ? ' is-selected' : ''}${unlocked ? '' : ' is-locked'}" data-rune-id="${r.id}" ${unlocked ? '' : 'disabled'}>
                  <div class="rune-pick-head">
                    <strong>${r.name}</strong>
                    <span class="rarity-pill is-${r.rarity.toLowerCase()}">${r.rarity}${r.uniquePerTeam ? ' · Solo' : ''}</span>
                  </div>
                  <small class="rune-pick-desc">${r.desc}</small>
                  ${
                    unlocked
                      ? `<span class="rune-unlock-tag is-open">${r.cls} · Ready</span>`
                      : `<span class="rune-unlock-tag is-lock">🔒 ${r.unlockCondition.label}</span>`
                  }
                </button>
              `
            })
            .join('')}
        </div>
      </div>
      <div class="settings-row">
        <span>Per-Card Charms (Max ${ppInfo.totalPP} PP)</span>
        <strong id="equip-pp-meter">${calcUsedPp()} / ${ppInfo.totalPP} PP</strong>
      </div>
      ${slots
        .map(
          (slot) => `
        <label class="settings-row">
          <span>${slot}</span>
          <select class="equip-charm-sel" data-slot="${slot}">
            <option value="">None</option>
            ${legalCharms
              .map(
                (c) =>
                  `<option value="${c.id}" ${cardCharms[slot] === c.id ? 'selected' : ''}>${c.name} (${c.ppCost} PP · ${c.cardTypes} · ${c.rarity})</option>`,
              )
              .join('')}
          </select>
        </label>
      `,
        )
        .join('')}
      <small id="equip-msg" class="ruleset-hint"></small>
      <button type="button" id="equip-save-btn" class="glossy-btn is-play">Save Rune &amp; Charms</button>
      `
      }
    `

    body.querySelector<HTMLSelectElement>('#equip-axie-sel')?.addEventListener('change', (e) => {
      this.renderEquipModal((e.target as HTMLSelectElement).value)
    })
    body.querySelectorAll<HTMLButtonElement>('.sanc-eq-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextTab = btn.dataset.eqtab === 'genes' ? 'genes' : 'evo'
        this.equipTab = nextTab
        this.renderEquipModal(rec.id)
      })
    })
    if (this.equipTab === 'genes') return

    const ppMeter = body.querySelector<HTMLElement>('#equip-pp-meter')!
    const msgEl = body.querySelector<HTMLElement>('#equip-msg')!
    body.querySelectorAll<HTMLButtonElement>('.rune-pick-card').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (btn.disabled) return
        selectedRuneId = btn.dataset.runeId || null
        body.querySelectorAll('.rune-pick-card').forEach((el) => el.classList.remove('is-selected'))
        btn.classList.add('is-selected')
      })
    })
    body.querySelectorAll<HTMLSelectElement>('.equip-charm-sel').forEach((sel) => {
      sel.addEventListener('change', () => {
        const slot = sel.dataset.slot as PartSlot
        cardCharms[slot] = sel.value || null
        const used = calcUsedPp()
        ppMeter.textContent = `${used} / ${ppInfo.totalPP} PP`
        ppMeter.style.color = used > ppInfo.totalPP ? '#f43f5e' : ''
      })
    })

    body.querySelector('#equip-save-btn')?.addEventListener('click', () => {
      const used = calcUsedPp()
      if (used > ppInfo.totalPP) {
        msgEl.textContent = `Exceeds PP limit (${used}/${ppInfo.totalPP} PP)!`
        return
      }
      const runeId = selectedRuneId
      const charmIds = slots
        .map((s) => cardCharms[s])
        .filter((v): v is string => !!v)
      this.roster.upsert({
        ...rec,
        runeId,
        cardCharms,
        charmIds,
      })
      this.openEquipAxieId = null
      this.q('#sanc-equip-modal').classList.add('hidden')
      this.showToast(`Equipped ${rec.name}'s Rune & Charms!`)
      this.onRosterChanged?.()
    })

    body.querySelector('#evo-sandbox-max-btn')?.addEventListener('click', () => {
      const res = sandboxMaxBondAndEvolveAll({
        roster: this.roster,
        axieId: rec.id,
        pet,
        savePet: () => this.sanctuary.save(),
      })
      this.showToast(res.message)
      this.onRosterChanged?.()
      this.renderEquipModal(rec.id)
      void this.refresh()
    })
    body.querySelector('#evo-sb-nm-btn')?.addEventListener('click', () => {
      for (const s of slots) {
        sandboxForcePartVariant({ roster: this.roster, axieId: rec.id, slot: s, variant: 'nightmare' })
      }
      this.showToast(`[1337] Forced ${rec.name}'s parts to 🔥 Nightmare!`)
      this.onRosterChanged?.()
      this.renderEquipModal(rec.id)
      void this.refresh()
    })
    body.querySelector('#evo-sb-shiny-btn')?.addEventListener('click', () => {
      for (const s of slots) {
        sandboxForcePartVariant({ roster: this.roster, axieId: rec.id, slot: s, variant: 'shiny_nightmare' })
      }
      this.showToast(`[1337] Forced ${rec.name}'s parts to ✨ Shiny Nightmare!`)
      this.onRosterChanged?.()
      this.renderEquipModal(rec.id)
      void this.refresh()
    })
    body.querySelector('#evo-sb-body-btn')?.addEventListener('click', () => {
      const res = sandboxToggleNightmareBody({ roster: this.roster, axieId: rec.id })
      this.showToast(res.message)
      this.onRosterChanged?.()
      this.renderEquipModal(rec.id)
      void this.refresh()
    })
    body.querySelector('#evo-sb-flames-btn')?.addEventListener('click', () => {
      this.gacha.addDarkFlames(5)
      this.showToast('[1337] Added +5 🔥 Dark Flames!')
      this.onBalanceChanged?.()
      this.renderEquipModal(rec.id)
    })
    body.querySelectorAll<HTMLButtonElement>('.evo-devolve-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const slot = btn.dataset.slot as PartSlot
        const res = devolveAxiePart({
          roster: this.roster,
          axieId: rec.id,
          slot,
          darkFlames: this.gacha.wallet.darkFlames ?? 0,
          spendDarkFlame: () => this.gacha.spendDarkFlame(sandbox),
          sandbox,
        })
        if (res.ok) {
          this.showToast(res.message)
          this.onBalanceChanged?.()
          this.onRosterChanged?.()
          this.renderEquipModal(rec.id)
          void this.refresh()
        } else {
          msgEl.textContent = res.message
        }
      })
    })
    body.querySelectorAll<HTMLButtonElement>('.sanc-nm-acc-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const val = (btn.dataset.acc || null) as NightmareAccessoryId | null
        const fresh = this.roster.get(rec.id)
        if (!fresh) return
        this.roster.upsert({ ...fresh, nightmareAccessory: val })
        this.onRosterChanged?.()
        this.renderEquipModal(rec.id)
      })
    })

    body.querySelector('#evo-claim-btn')?.addEventListener('click', () => {
      const res = claimPartEvolution({
        roster: this.roster,
        axieId: rec.id,
        pet,
        savePet: () => this.sanctuary.save(),
      })
      if (res.ok) {
        this.showToast(res.message)
        this.onRosterChanged?.()
        this.renderEquipModal(rec.id)
        void this.refresh()
      } else {
        msgEl.textContent = res.message
      }
    })

    body.querySelector('#evo-speedup-btn')?.addEventListener('click', () => {
      const res = speedUpPartEvolution({
        roster: this.roster,
        axieId: rec.id,
        pet,
        savePet: () => this.sanctuary.save(),
        shards: this.gacha.wallet.shards,
        spendShards: (n) => this.gacha.spendShards(n, sandbox),
        sandbox,
      })
      if (res.ok) {
        this.showToast(res.message)
        this.onBalanceChanged?.()
        this.onRosterChanged?.()
        this.renderEquipModal(rec.id)
        void this.refresh()
      } else {
        msgEl.textContent = res.message
      }
    })

    body.querySelectorAll<HTMLButtonElement>('.evo-part-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const slot = btn.dataset.slot as PartSlot
        const res = startPartEvolution({
          roster: this.roster,
          axieId: rec.id,
          slot,
          pet,
          savePet: () => this.sanctuary.save(),
          shards: this.gacha.wallet.shards,
          spendShards: (n) => this.gacha.spendShards(n, sandbox),
          sandbox,
        })
        if (res.ok) {
          this.showToast(res.message)
          this.onBalanceChanged?.()
          this.onRosterChanged?.()
          this.renderEquipModal(rec.id)
          void this.refresh()
        } else {
          msgEl.textContent = res.message
        }
      })
    })
  }

  private renderSanctuaryAxieCards() {
    const host = this.q('#sanc-axie-cards')
    const sandbox = this.progression.isSandbox()
    const activeBiome = this.sanctuary.getActiveBiomeId()
    const biomeDef = getBiomeDef(activeBiome)
    const comfort = this.sanctuary.getBiomeComfort(activeBiome)
    const cap = this.sanctuary.getBiomeSlotCap(activeBiome, sandbox)
    const now = Date.now()
    const activeIds = this.sanctuary.getBiomeAxieIds(activeBiome).slice(0, cap)
    const records = activeIds
      .map((id) => this.roster.get(id))
      .filter((r): r is CustomAxieRecord => !!r)

    this.q('#sanc-cards-title').textContent =
      `${biomeDef.icon} ${biomeDef.name} (${records.length}/${cap}) · Comfort ${comfort.score}/100`
    this.q('#sanc-rate-summary').textContent =
      `${biomeDef.affinityLabel} · Comfort -${comfort.decayReductionPct}% Decay & +${comfort.afkBonusPct}% 🌙`

    if (records.length === 0) {
      host.innerHTML = `<div class="sanc-axie-card"><small>No Axies in ${biomeDef.name} yet — tap Biomes to assign up to ${cap} Axies here!</small></div>`
      return
    }

    host.innerHTML = records
      .map((rec) => {
        const pet = this.sanctuary.ensurePet(rec.id, 0, now)
        const nextXp = xpToNextBondLevel(pet.bondLevel)
        const xpPct =
          pet.bondLevel >= MAX_BOND_LEVEL
            ? 100
            : Math.min(100, Math.round((pet.bondXp / Math.max(1, nextXp)) * 100))
        const neg = getNeglectMultipliers(pet.hunger, pet.happiness)
        const affinityMatch = hasBiomeBondAffinity(activeBiome, rec)
        const evolvedCount = countEvolvedParts(rec.partStages)
        const nextGate = getNextEvolutionGate(evolvedCount)
        const ev = pet.evolvingPart
        const evReady = isEvolutionReadyToClaim(ev, now)

        const petReady = sandbox || now >= pet.cooldowns.petUntil
        const feedReady = sandbox || now >= pet.cooldowns.feedUntil
        const playReady = sandbox || now >= pet.cooldowns.playUntil

        const statusBadge =
          neg.status === 'starving'
            ? '<span class="sanc-state-pill is-danger">⚠ Starving (AFK Bond Paused)</span>'
            : neg.status === 'neglected'
              ? '<span class="sanc-state-pill is-warn">⚠ Neglected (50% AFK)</span>'
              : neg.status === 'thriving'
                ? '<span class="sanc-state-pill is-good">✨ Thriving (+3 XP/hr)</span>'
                : '<span class="sanc-state-pill">Need &gt;60% for AFK XP</span>'

        const evoActionHtml = ev
          ? evReady
            ? `<button type="button" class="glossy-btn is-claim-glow sanc-card-claim" data-id="${rec.id}">★ Claim Stage 2 (${ev.slot})</button>`
            : `<button type="button" class="wood-pill sanc-card-evolve" data-id="${rec.id}">⏳ ${ev.slot} (${formatRemainingTime(ev.endsAt, now)}) · Speed Up</button>`
          : `<button type="button" class="wood-pill sanc-card-evolve" data-id="${rec.id}">★ Evolve (${evolvedCount}/6)</button>`

        return `
          <div class="sanc-axie-card">
            <div class="sanc-card-top">
              <div>
                <strong>${rec.name}</strong>
                <small>${rec.axieClass}${affinityMatch ? ` · ${biomeDef.icon} +10% Bond` : ''}</small>
              </div>
              <div class="sanc-card-badges">
                <span class="bond-lv-badge">Bond Lv ${pet.bondLevel}</span>
                <span class="daily-cap-pill">${pet.dailyBondXpEarned}/${DAILY_BOND_XP_CAP} today</span>
              </div>
            </div>
            <div class="bond-xp-bar-wrap">
              <div class="bond-xp-bar-fill" style="width:${xpPct}%"></div>
              <span class="bond-xp-bar-text">${pet.bondLevel >= MAX_BOND_LEVEL ? 'MAX LV 60' : `${pet.bondXp}/${nextXp} XP`}</span>
            </div>
            <div class="sanc-vitals-row">
              <span>🍎 Hunger ${Math.round(pet.hunger)}%</span>
              <span>💖 Happy ${Math.round(pet.happiness)}%</span>
              ${statusBadge}
            </div>
            <div class="sanc-card-actions">
              <button type="button" class="wood-pill sanc-act-pet" data-id="${rec.id}" ${petReady ? '' : 'disabled'}>
                💖 Pet ${petReady ? '+8' : formatRemainingTime(pet.cooldowns.petUntil, now)}
              </button>
              <button type="button" class="wood-pill sanc-act-feed-paid" data-id="${rec.id}" ${feedReady ? '' : 'disabled'}>
                🍎 ${sandbox ? 'Free' : `${BOND_FEED_PAID_COST}🌙`} ${feedReady ? '+15' : formatRemainingTime(pet.cooldowns.feedUntil, now)}
              </button>
              <button type="button" class="wood-pill sanc-act-feed-free" data-id="${rec.id}" ${feedReady ? '' : 'disabled'}>
                🫐 Free ${feedReady ? '4h' : formatRemainingTime(pet.cooldowns.feedUntil, now)}
              </button>
              <button type="button" class="wood-pill sanc-act-play" data-id="${rec.id}" ${playReady ? '' : 'disabled'}>
                🎾 Play ${playReady ? '+12' : formatRemainingTime(pet.cooldowns.playUntil, now)}
              </button>
            </div>
            <div class="sanc-card-evo-row">
              <small class="evo-next-gate">
                ${
                  nextGate
                    ? `Next Stage 2 (${nextGate.step}/6): Requires Bond Lv ${nextGate.minBondLevel} &amp; ${nextGate.shardCost} 🌙`
                    : '★ All 6 Parts Stage 2'
                }
              </small>
              ${evoActionHtml}
            </div>
          </div>
        `
      })
      .join('')

    host.querySelectorAll<HTMLButtonElement>('.sanc-act-pet').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.id
        if (!id) return
        const res = this.sanctuary.petAxie(id, {
          sandbox,
          axieRecord: this.roster.get(id),
        })
        if (res.ok) {
          this.progression.state.stats.totalPets += 1
          this.progression.save()
          this.checkMissionsAndNotify()
          const node = this.petNodes.get(id)
          if (node) {
            this.spawnHeart(node.spine.x, node.spine.y - 50, res.xpGained > 0 ? `+${res.xpGained} XP` : '💖')
            playAnim(node.spine, ['activity/victory-pose', IDLE], false)
            node.spine.state?.addAnimation(0, IDLE, true, 0)
          }
          this.showToast(
            res.xpGained > 0
              ? `Petted! +${res.xpGained} Bond XP${res.levelsGained > 0 ? ` · Bond Lv ${res.pet.bondLevel}!` : ''}`
              : res.reason ?? 'Petted!',
          )
        } else if (res.reason) {
          this.showToast(res.reason)
        }
        this.updateHud()
      })
    })

    const handleFeed = (id: string, mode: 'paid' | 'free') => {
      const res = this.sanctuary.feedAxie(id, {
        mode,
        spendShards: (n) => this.gacha.spendShards(n, sandbox),
        sandbox,
        axieRecord: this.roster.get(id),
      })
      if (res.ok) {
        this.progression.state.stats.berriesFed += 1
        this.progression.save()
        this.checkMissionsAndNotify()
        this.onBalanceChanged?.()
        const node = this.petNodes.get(id)
        if (node) {
          this.spawnHeart(node.spine.x, node.spine.y - 48, res.xpGained > 0 ? `+${res.xpGained} XP` : '🍎')
        }
        this.showToast(
          res.xpGained > 0
            ? `Fed (${mode === 'paid' ? '2h CD' : '4h Free Berry'})! +${res.xpGained} Bond XP${res.levelsGained > 0 ? ` · Bond Lv ${res.pet.bondLevel}!` : ''}`
            : res.reason ?? 'Fed!',
        )
      } else if (res.reason) {
        this.showToast(res.reason)
      }
      this.updateHud()
    }

    host.querySelectorAll<HTMLButtonElement>('.sanc-act-feed-paid').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (btn.dataset.id) handleFeed(btn.dataset.id, 'paid')
      })
    })
    host.querySelectorAll<HTMLButtonElement>('.sanc-act-feed-free').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (btn.dataset.id) handleFeed(btn.dataset.id, 'free')
      })
    })

    host.querySelectorAll<HTMLButtonElement>('.sanc-act-play').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.id
        if (!id) return
        const res = this.sanctuary.playWithAxie(id, {
          sandbox,
          axieRecord: this.roster.get(id),
        })
        if (res.ok) {
          this.progression.state.stats.dragPlayCount += 1
          this.progression.save()
          this.checkMissionsAndNotify()
          const node = this.petNodes.get(id)
          if (node) {
            this.spawnHeart(node.spine.x, node.spine.y - 50, res.xpGained > 0 ? `+${res.xpGained} XP` : '🎾')
            playAnim(node.spine, ['activity/victory-pose', IDLE], false)
            node.spine.state?.addAnimation(0, IDLE, true, 0)
          }
          this.showToast(
            res.xpGained > 0
              ? `Playtime! +${res.xpGained} Bond XP${res.levelsGained > 0 ? ` · Bond Lv ${res.pet.bondLevel}!` : ''}`
              : res.reason ?? 'Playtime!',
          )
        } else if (res.reason) {
          this.showToast(res.reason)
        }
        this.updateHud()
      })
    })

    host.querySelectorAll<HTMLButtonElement>('.sanc-card-evolve').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.id
        if (!id) return
        this.renderEquipModal(id)
        this.q('#sanc-equip-modal').classList.remove('hidden')
      })
    })

    host.querySelectorAll<HTMLButtonElement>('.sanc-card-claim').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.id
        if (!id) return
        const pet = this.sanctuary.ensurePet(id)
        const res = claimPartEvolution({
          roster: this.roster,
          axieId: id,
          pet,
          savePet: () => this.sanctuary.save(),
        })
        if (res.ok) {
          this.showToast(res.message)
          this.onRosterChanged?.()
          void this.refresh()
        }
      })
    })
  }

  private renderMissionsModal() {
    this.q('#sanc-missions-list').innerHTML = MISSIONS_CATALOG.map((m) => {
      const done = this.progression.state.claimedMissionIds.includes(m.id)
      const hiddenSecret = m.secret && !done
      return `
        <div class="codex-item">
          <div class="codex-item-head">
            <strong>${done ? '✅ ' : ''}${hiddenSecret ? 'Secret Mission' : m.title}</strong>
            <span>${hiddenSecret ? '???' : m.rewardLabel}</span>
          </div>
          <small>${hiddenSecret ? m.secretHint : m.desc}</small>
        </div>
      `
    }).join('')
  }

  updateHud() {
    const sandbox = this.progression.isSandbox()
    const preview = this.sanctuary.previewAfkHarvest(this.roster, Date.now(), { sandbox })
    const totalSlots = this.sanctuary.getTotalUnlockedSlots(sandbox)
    const deployedCount = this.sanctuary.getAllDeployedAxieIds(sandbox).length
    const mainId = this.sanctuary.getMainAxieId()
    const mainVal = mainId ?? ''
    const select = this.q<HTMLSelectElement>('#sanc-main-select')
    const allOwned = this.roster.list()
    const sig =
      allOwned.map((r) => `${r.id}:${r.name}:${this.sanctuary.getBondLevel(r.id)}`).join('|') +
      '|' +
      mainVal
    if (document.activeElement === select || sig === this.lastMainSelectSig) {
      if (document.activeElement !== select && select.value !== mainVal) {
        select.value = mainVal
      }
    } else {
      this.lastMainSelectSig = sig
      select.innerHTML = allOwned
        .map((r) => {
          const lv = this.sanctuary.getBondLevel(r.id)
          return `<option value="${r.id}" ${r.id === mainVal ? 'selected' : ''}>⭐ Main: ${r.name} (Lv ${lv})</option>`
        })
        .join('')
      select.value = mainVal
    }
    this.q('#sanc-slots-btn').textContent = `Biomes (${deployedCount}/${totalSlots})`
    this.q('#sanc-harvest-meta').textContent =
      `${preview.ratePerHour} 🌙/hr (${preview.axieCount} Axies) · ${preview.elapsedHours}h/12h · +${preview.totalClaimableBondXp} XP`
    this.q('#sanc-claim-btn').textContent =
      preview.totalClaimableBondXp > 0
        ? `Claim ${preview.claimableShards} 🌙 + ${preview.totalClaimableBondXp} XP`
        : `Claim ${preview.claimableShards} 🌙`
    this.q('#sanc-happy-pill').textContent =
      `🍎 ${preview.avgHunger}% · 💖 ${preview.avgHappiness}%`
    this.updateEggBadgeUI()
    const sbBar = this.q('#sanc-sandbox-breed-bar')
    sbBar.classList.toggle('hidden', !sandbox)
    if (sandbox) {
      const hasEgg = !!this.sanctuary.getActiveEgg(this.sanctuary.getActiveBiomeId())
      this.q<HTMLButtonElement>('#sanc-sb-instant-hatch').disabled = !hasEgg
    }
    this.updateBiomeHeaderUI()
    this.renderSanctuaryAxieCards()
  }

  resizeNow() {
    const w = this.host.clientWidth || window.innerWidth
    const h = this.host.clientHeight || window.innerHeight
    if (w > 0 && h > 0) {
      this.app.renderer.resize(w, h)
      this.decorLayer.setRoomSize(w, h)
      const selId = this.decorLayer.getSelectedId()
      if (selId && this.decorateMode) this.positionDecorToolbar(selId)
    }
  }

  async refresh() {
    const token = ++this.refreshToken
    this.checkMissionsAndNotify()
    const sandbox = this.progression.isSandbox()
    const newlyLaidEggs = this.sanctuary.checkDailyBiomeBreeding(this.roster, { sandbox })
    if (newlyLaidEggs.length > 0) {
      this.showToast(
        `🥚 New Egg laid in ${newlyLaidEggs.map((e) => getBiomeDef(e.biomeId).shortName).join(', ')}!`,
      )
    }
    const activeBiome = this.sanctuary.getActiveBiomeId()
    const cap = Math.min(MAX_AXIES_PER_BIOME, this.sanctuary.getBiomeSlotCap(activeBiome, sandbox))
    const activeIds = this.sanctuary.getBiomeAxieIds(activeBiome).slice(0, cap)
    const records = activeIds
      .map((id) => this.roster.get(id))
      .filter((r): r is CustomAxieRecord => !!r)

    // Update active Biome arena background & Egg nest
    const bgImg = this.q<HTMLImageElement>('#sanc-bg-img')
    bgImg.src = assetUrl(this.sanctuary.getBiomeWallpaper(activeBiome))
    this.redrawActiveBiomeEgg()

    const w = Math.max(320, this.host.clientWidth || window.innerWidth)
    const h = Math.max(240, this.host.clientHeight || window.innerHeight)
    this.decorLayer.setRoomSize(w, h)
    void this.decorLayer.syncPlacedList(this.sanctuary.data.placedDecorByBiome[activeBiome] ?? [])

    const spines = await Promise.all(
      records.map((r) =>
        r.starterAxieId
          ? createStarterDisplay(r.starterAxieId, !!r.awakened).catch(() =>
              createAxieSpineFromCombo(r.combo, {
                preferLocalFast: true,
                partStages: r.partStages,
                partVariants: r.partVariants,
              }),
            )
          : createAxieSpineFromCombo(r.combo, {
              preferLocalFast: true,
              partStages: r.partStages,
              partVariants: r.partVariants,
            }),
      ),
    )

    // Guard against concurrent refresh() calls leaving orphaned static clones
    if (token !== this.refreshToken) {
      spines.forEach((s) => s.destroy({ children: true, texture: false, baseTexture: false }))
      return
    }

    for (const n of this.petNodes.values()) {
      this.app.stage.removeChild(n.spine as never)
      n.spine.destroy({ children: true, texture: false, baseTexture: false })
    }
    this.petNodes.clear()

    const mainId = this.sanctuary.getMainAxieId()
    records.forEach((rec, idx) => {
      const spine = spines[idx]
      const pet = this.sanctuary.ensurePet(rec.id, idx)
      const isMain = rec.id === mainId
      const babyScale = isMain ? 0.118 : 0.082
      const clampedY = Math.max(0.58, Math.min(0.90, pet.y))
      spine.scale.set(idx % 2 === 0 ? -babyScale : babyScale, babyScale)
      spine.position.set(isMain ? w * 0.5 : w * pet.x, isMain ? h * 0.74 : h * clampedY)
      this.app.stage.addChild(spine as never)
      playAnim(spine, pet.sleeping ? ['activity/sleep', IDLE] : IDLE, true)
      this.petNodes.set(rec.id, {
        record: rec,
        spine,
        vx: (Math.random() - 0.5) * 0.45,
        vy: (Math.random() - 0.5) * 0.25,
        targetX: null,
        targetY: null,
        wigglePhase: 0,
      })
    })
    this.resolvePetCollisions(w, h)
    this.updateHud()

    if (navigator.onLine) {
      for (const rec of records) {
        if (rec.starterAxieId) continue
        void createAxieSpineFromCombo(rec.combo, {
          preferLocalFast: false,
          partStages: rec.partStages,
          partVariants: rec.partVariants,
        })
          .then((hdSpine) => {
            if (token !== this.refreshToken) {
              hdSpine.destroy({ children: true, texture: false, baseTexture: false })
              return
            }
            const node = this.petNodes.get(rec.id)
            if (!node) {
              hdSpine.destroy({ children: true, texture: false, baseTexture: false })
              return
            }
            const old = node.spine
            hdSpine.scale.copyFrom(old.scale)
            hdSpine.position.copyFrom(old.position)
            hdSpine.zIndex = old.zIndex
            const pet = this.sanctuary.ensurePet(rec.id)
            playAnim(hdSpine, pet.sleeping ? ['activity/sleep', IDLE] : IDLE, true)
            this.app.stage.removeChild(old as never)
            old.destroy({ children: true, texture: false, baseTexture: false })
            this.app.stage.addChild(hdSpine as never)
            node.spine = hdSpine
          })
          .catch(() => {})
      }
    }
  }
}
