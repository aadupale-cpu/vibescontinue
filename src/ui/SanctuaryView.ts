import { Application, Graphics, Text, TextStyle } from 'pixi.js'
import type { Spine } from 'pixi-spine'
import { assetUrl } from '../loader/AssetLoader'
import {
  CHARMS_CATALOG,
  RUNES_CATALOG,
  calculateAxiePP,
  type CustomAxieRecord,
  type PartSlot,
  type RosterStore,
} from '../engine'
import {
  MISSIONS_CATALOG,
  type GachaStore,
  type ProgressionStore,
  type SanctuaryStore,
} from '../meta'
import { createAxieSpineFromCombo, createStarterDisplay, IDLE, playAnim } from '../renderer'
import { TamagotchiArcade } from './TamagotchiMinigames'

const FLOAT_STYLE = new TextStyle({
  fontFamily: 'Inter, system-ui, sans-serif',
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

  onBalanceChanged?: () => void
  onRosterChanged?: () => void

  constructor(
    private root: HTMLElement,
    private roster: RosterStore,
    private gacha: GachaStore,
    private progression: ProgressionStore,
    private sanctuary: SanctuaryStore,
  ) {
    this.root.innerHTML = this.template()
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

    this.bind()
    this.app.ticker.add((dt) => this.tick(dt))
    this.resizeObserver = new ResizeObserver(() => this.resizeNow())
    this.resizeObserver.observe(this.host)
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
            <select id="sanc-main-select" class="wood-pill" title="Select Main Sanctuary Axie"></select>
            <button type="button" id="sanc-slots-btn" class="wood-pill">Slots (3/8)</button>
            <button type="button" id="sanc-missions-btn" class="wood-pill">Missions</button>
          </div>
        </div>

        <div class="tama-bezel">
          <div class="tama-bezel-head">
            <span class="tama-led">●</span>
            <span>LUNACIA POCKET · TAMAGOTCHI</span>
            <span class="wood-plaque" id="sanc-happy-pill">Happy: 80%</span>
          </div>
          <div class="tama-screen">
            <img class="sanc-bg" src="${assetUrl('/backgrounds/class/bg-plant.jpg')}" alt="Lunacia Meadow" />
            <div id="sanc-pixi-host" class="sanc-pixi-host"></div>
            <div class="sanc-toast hidden" id="sanc-toast"></div>
            <div id="tama-arcade-host" class="tama-arcade-host hidden"></div>
          </div>
        </div>

        <div class="tama-controls">
          <div class="tama-dpad-decor" aria-hidden="true">✚</div>
          <div class="tama-dock-btns">
            <button type="button" id="sanc-feed-btn" class="glossy-btn">🍎 Feed</button>
            <button type="button" id="sanc-pet-btn" class="glossy-btn">💖 Pet</button>
            <button type="button" id="sanc-rest-btn" class="wood-pill">✨ Nap</button>
            <button type="button" id="sanc-equip-btn" class="glossy-btn">⚔️ Equip</button>
            <button type="button" id="sanc-games-btn" class="glossy-btn is-play">🎮 5 Minigames</button>
          </div>
          <div class="tama-ab-decor">
            <button type="button" id="tama-btn-a" class="tama-ab-btn" title="Open Minigames">A</button>
            <button type="button" id="tama-btn-b" class="tama-ab-btn" title="Pet All">B</button>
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

        <div id="sanc-equip-modal" class="pile-modal hidden">
          <div class="wood-modal-card">
            <div class="pile-modal-head">
              <h3>⚔️ Equip Runes &amp; Charms</h3>
              <button type="button" id="sanc-equip-close" class="wood-pill">Close</button>
            </div>
            <div id="sanc-equip-body" class="codex-list"></div>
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
      const res = this.sanctuary.claimAfkHarvest(this.roster)
      if (res.claimableShards > 0) {
        this.gacha.addShards(res.claimableShards)
        this.progression.state.stats.afkHarvested += res.claimableShards
        this.progression.save()
        this.checkMissionsAndNotify()
        this.showToast(`Claimed +${res.claimableShards} 🌙 AFK Harvest!`)
        this.onBalanceChanged?.()
      } else {
        this.showToast('Check back later — Axies are farming Moonshards!')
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
      const res = this.sanctuary.feedAxies(Array.from(this.petNodes.keys()))
      this.progression.state.stats.berriesFed += res.fedCount
      this.progression.state.stats.maxHappyFeedCount += res.highHappyFeeds
      this.progression.save()
      this.checkMissionsAndNotify()
      this.updateHud()
    })

    this.q('#sanc-pet-btn').addEventListener('click', () => {
      let count = 0
      for (const [id, node] of this.petNodes.entries()) {
        this.sanctuary.petAxie(id)
        this.spawnHeart(node.spine.x, node.spine.y - 50, '💖')
        playAnim(node.spine, ['activity/victory-pose', IDLE], false)
        node.spine.state?.addAnimation(0, IDLE, true, 0)
        count++
      }
      if (count > 0) {
        this.progression.state.stats.totalPets += count
        this.progression.save()
        this.checkMissionsAndNotify()
        this.updateHud()
      }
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

    this.q('#sanc-equip-btn').addEventListener('click', () => {
      const targetId = this.sanctuary.getMainAxieId() ?? this.roster.list()[0]?.id
      if (targetId) this.renderEquipModal(targetId)
      this.q('#sanc-equip-modal').classList.remove('hidden')
    })
    this.q('#sanc-equip-close').addEventListener('click', () => {
      this.q('#sanc-equip-modal').classList.add('hidden')
    })

    this.q<HTMLSelectElement>('#sanc-main-select').addEventListener('change', (e) => {
      const id = (e.target as HTMLSelectElement).value
      if (!id) return
      this.sanctuary.setMainAxie(id, this.progression.getMaxSanctuarySlots())
      void this.refresh()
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
      for (const [id, node] of this.petNodes.entries()) {
        if (Math.hypot(lx - node.spine.x, ly - (node.spine.y - 25)) < 46) {
          this.draggingId = id
          this.dragOffset = { x: node.spine.x - lx, y: node.spine.y - ly }
          this.host.setPointerCapture?.(e.pointerId)
          break
        }
      }
    })

    this.host.addEventListener('pointermove', (e) => {
      if (!this.draggingId) return
      const node = this.petNodes.get(this.draggingId)
      if (!node) return
      const rect = this.host.getBoundingClientRect()
      node.spine.x = e.clientX - rect.left + this.dragOffset.x
      node.spine.y = e.clientY - rect.top + this.dragOffset.y
    })

    const endDrag = () => {
      if (!this.draggingId) return
      const id = this.draggingId
      this.draggingId = null
      const node = this.petNodes.get(id)
      if (!node) return
      node.spine.rotation = 0
      const w = Math.max(1, this.host.clientWidth || window.innerWidth)
      const h = Math.max(1, this.host.clientHeight || window.innerHeight)
      node.spine.x = Math.max(w * 0.1, Math.min(w * 0.9, node.spine.x))
      node.spine.y = Math.max(h * 0.58, Math.min(h * 0.9, node.spine.y))
      const st = this.sanctuary.recordDragDrop(id, node.spine.x / w, node.spine.y / h)
      this.spawnHeart(node.spine.x, node.spine.y - 50, '💖')
      this.progression.state.stats.dragPlayCount += 1
      if (st.bounceCount > this.progression.state.stats.maxSingleBounce) {
        this.progression.state.stats.maxSingleBounce = st.bounceCount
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

  private renderSlotsModal() {
    const maxSlots = this.progression.getMaxSanctuarySlots()
    this.q('#sanc-slots-title').textContent =
      `Sanctuary Slots (${this.sanctuary.data.sanctuaryIds.length}/${maxSlots} unlocked, max 8)`
    const all = this.roster.list()
    this.q('#sanc-slots-list').innerHTML = all
      .map((r) => {
        const active = this.sanctuary.data.sanctuaryIds.includes(r.id)
        return `
          <div class="codex-item">
            <div class="codex-item-head">
              <strong>${r.name} (${r.axieClass})</strong>
              <button type="button" class="wood-pill sanc-slot-toggle" data-id="${r.id}">
                ${active ? 'Remove' : 'Add to Meadow'}
              </button>
            </div>
          </div>
        `
      })
      .join('')
    this.q('#sanc-slots-list').querySelectorAll<HTMLButtonElement>('.sanc-slot-toggle').forEach((b) => {
      b.addEventListener('click', () => {
        if (!b.dataset.id) return
        this.sanctuary.toggleSlot(b.dataset.id, maxSlots)
        this.renderSlotsModal()
        void this.refresh()
      })
    })
  }

  private renderEquipModal(selectedId: string) {
    const body = this.q('#sanc-equip-body')
    const all = this.roster.list()
    const rec = this.roster.get(selectedId) ?? all[0]
    if (!rec) return

    const legalRunes = RUNES_CATALOG.filter((r) => r.cls === 'Neutral' || r.cls === rec.axieClass)
    const legalCharms = CHARMS_CATALOG.filter((c) => c.cls === 'Neutral' || c.cls === rec.axieClass)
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

    body.innerHTML = `
      <label class="settings-row">
        <span>Select Axie</span>
        <select id="equip-axie-sel">
          ${all.map((a) => `<option value="${a.id}" ${a.id === rec.id ? 'selected' : ''}>${a.name} (${a.axieClass})</option>`).join('')}
        </select>
      </label>
      <label class="settings-row">
        <span>Rune (1 per Axie)</span>
        <select id="equip-rune-sel">
          <option value="">None</option>
          ${legalRunes.map((r) => `<option value="${r.id}" ${rec.runeId === r.id ? 'selected' : ''}>${r.name} (${r.cls})</option>`).join('')}
        </select>
      </label>
      <div class="settings-row">
        <span>Per-Card Charms</span>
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
                  `<option value="${c.id}" ${cardCharms[slot] === c.id ? 'selected' : ''}>${c.name} (${c.ppCost} PP)</option>`,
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

    body.querySelector<HTMLSelectElement>('#equip-axie-sel')?.addEventListener('change', (e) => {
      this.renderEquipModal((e.target as HTMLSelectElement).value)
    })

    const ppMeter = body.querySelector<HTMLElement>('#equip-pp-meter')!
    const msgEl = body.querySelector<HTMLElement>('#equip-msg')!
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
      const runeId = body.querySelector<HTMLSelectElement>('#equip-rune-sel')?.value || null
      const charmIds = slots
        .map((s) => cardCharms[s])
        .filter((v): v is string => !!v)
      this.roster.upsert({
        ...rec,
        runeId,
        cardCharms,
        charmIds,
      })
      this.q('#sanc-equip-modal').classList.add('hidden')
      this.showToast(`Equipped ${rec.name}'s Rune & Charms!`)
      this.onRosterChanged?.()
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
    const preview = this.sanctuary.previewAfkHarvest(this.roster)
    const maxSlots = this.progression.getMaxSanctuarySlots()
    const mainId = this.sanctuary.getMainAxieId()
    const select = this.q<HTMLSelectElement>('#sanc-main-select')
    const allOwned = this.roster.list()
    select.innerHTML = allOwned
      .map((r) => {
        const boost = this.sanctuary.getRarityBoost(r)
        return `<option value="${r.id}" ${r.id === mainId ? 'selected' : ''}>⭐ Main: ${r.name} (${boost.label} x${boost.mult})</option>`
      })
      .join('')
    this.q('#sanc-slots-btn').textContent =
      `Manage Slots (${this.sanctuary.data.sanctuaryIds.length}/${maxSlots})`
    this.q('#sanc-harvest-meta').textContent =
      `${preview.ratePerHour} 🌙/hr · ${preview.elapsedHours}h/12h · Happy x${preview.happinessMult} · Main ${preview.mainRarityLabel} x${preview.mainRarityMult}`
    this.q('#sanc-claim-btn').textContent = `Claim ${preview.claimableShards} 🌙`
    this.q('#sanc-happy-pill').textContent = `Avg Happiness: ${preview.avgHappiness}%`
  }

  resizeNow() {
    const w = this.host.clientWidth || window.innerWidth
    const h = this.host.clientHeight || window.innerHeight
    if (w > 0 && h > 0) this.app.renderer.resize(w, h)
  }

  async refresh() {
    const token = ++this.refreshToken
    this.checkMissionsAndNotify()
    const maxSlots = this.progression.getMaxSanctuarySlots()
    const activeIds = this.sanctuary.data.sanctuaryIds.slice(0, maxSlots)
    const records = activeIds
      .map((id) => this.roster.get(id))
      .filter((r): r is CustomAxieRecord => !!r)

    const w = Math.max(320, this.host.clientWidth || window.innerWidth)
    const h = Math.max(240, this.host.clientHeight || window.innerHeight)

    const spines = await Promise.all(
      records.map((r) =>
        r.starterAxieId
          ? createStarterDisplay(r.starterAxieId, !!r.awakened).catch(() =>
              createAxieSpineFromCombo(r.combo, { preferLocalFast: true }),
            )
          : createAxieSpineFromCombo(r.combo, { preferLocalFast: true }),
      ),
    )

    // Guard against concurrent refresh() calls leaving orphaned static clones
    if (token !== this.refreshToken) {
      spines.forEach((s) => s.destroy())
      return
    }

    for (const n of this.petNodes.values()) {
      this.app.stage.removeChild(n.spine as never)
      n.spine.destroy()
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
  }
}
