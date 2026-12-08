import { assetUrl } from '../loader/AssetLoader'
import { AXIE_CLASSES, type BattleEngine, type CardInstance, type TeamSide } from '../engine'
import type { ArenaStage } from '../renderer'
import { ARENA_BACKGROUNDS } from './stageHud'
import { TargetingArrow } from './targetingArrow'

export type BattleViewElements = {
  pixiHost: HTMLElement
  overlayCanvas: HTMLCanvasElement
  bgImg: HTMLImageElement
  handBar: HTMLElement
  endTurnBtn: HTMLButtonElement
  energyOrb: HTMLElement
  burstPips: HTMLElement
  turnPill: HTMLElement
  bloodmoonBanner: HTMLElement
  drawBtn: HTMLButtonElement
  discardBtn: HTMLButtonElement
  banishBtn: HTMLButtonElement
  logDrawer: HTMLElement
  logBox: HTMLElement
  resultOverlay: HTMLElement
  resultBannerHost: HTMLElement
  resultTitle: HTMLElement
  resultSubtitle: HTMLElement
  resultReward: HTMLElement
  rematchBtn: HTMLButtonElement
  resultLobbyBtn: HTMLButtonElement
  handoffOverlay: HTMLElement
  handoffTitle: HTMLElement
  handoffReadyBtn: HTMLButtonElement
  pileModal: HTMLElement
  pileModalTitle: HTMLElement
  pileModalList: HTMLElement
  bgmToggleBtn: HTMLButtonElement
  muteBtn: HTMLButtonElement
  arenaCycleBtn: HTMLButtonElement
  lobbyBackBtn: HTMLButtonElement
}

export class BattleView {
  readonly els: BattleViewElements
  private inspectModal: HTMLElement
  private inspectBody: HTMLElement
  private arrow = new TargetingArrow()

  private dragCardEl: HTMLElement | null = null
  private dragClone: HTMLElement | null = null
  private dragCard: CardInstance | null = null
  private dragStart = { x: 0, y: 0 }
  private dragMoved = false
  private currentViewSide: TeamSide = 'player'
  private currentCanAct = false
  private arenaIdx = 0

  onCastCard?: (cardUid: string, targetId?: string) => void
  onEndTurn?: () => void
  onRematch?: () => void
  onExitToLobby?: () => void
  onToggleBgm?: () => boolean
  onToggleMute?: () => boolean
  onHandoffReady?: () => void

  constructor(
    private root: HTMLElement,
    private stageRef: () => ArenaStage,
    private engineRef: () => BattleEngine,
  ) {
    this.root.innerHTML = this.template()
    this.els = {
      pixiHost: this.q('#bv-pixi-host'),
      overlayCanvas: this.q('#bv-vfx-overlay'),
      bgImg: this.q('#bv-arena-bg'),
      handBar: this.q('#bv-hand-bar'),
      endTurnBtn: this.q('#bv-end-turn-btn'),
      energyOrb: this.q('#bv-energy-orb'),
      burstPips: this.q('#bv-burst-pips'),
      turnPill: this.q('#bv-turn-pill'),
      bloodmoonBanner: this.q('#bv-bloodmoon-banner'),
      drawBtn: this.q('#bv-draw-btn'),
      discardBtn: this.q('#bv-discard-btn'),
      banishBtn: this.q('#bv-banish-btn'),
      logDrawer: this.q('#bv-log-drawer'),
      logBox: this.q('#bv-log-box'),
      resultOverlay: this.q('#bv-result-overlay'),
      resultBannerHost: this.q('#bv-result-banner-host'),
      resultTitle: this.q('#bv-result-title'),
      resultSubtitle: this.q('#bv-result-subtitle'),
      resultReward: this.q('#bv-result-reward'),
      rematchBtn: this.q('#bv-rematch-btn'),
      resultLobbyBtn: this.q('#bv-result-lobby-btn'),
      handoffOverlay: this.q('#bv-handoff-overlay'),
      handoffTitle: this.q('#bv-handoff-title'),
      handoffReadyBtn: this.q('#bv-handoff-ready-btn'),
      pileModal: this.q('#bv-pile-modal'),
      pileModalTitle: this.q('#bv-pile-modal-title'),
      pileModalList: this.q('#bv-pile-modal-list'),
      bgmToggleBtn: this.q('#bv-bgm-btn'),
      muteBtn: this.q('#bv-mute-btn'),
      arenaCycleBtn: this.q('#bv-arena-btn'),
      lobbyBackBtn: this.q('#bv-lobby-btn'),
    }
    this.inspectModal = this.q('#bv-inspect-modal')
    this.inspectBody = this.q('#bv-inspect-body')

    this.bindEvents()
  }

  private q<T extends HTMLElement>(sel: string): T {
    const el = this.root.querySelector<T>(sel)
    if (!el) throw new Error(`Missing BattleView element: ${sel}`)
    return el
  }

  private template(): string {
    return `
      <div class="battle-screen">
        <img id="bv-arena-bg" class="arena-bg" src="${assetUrl('/backgrounds/class/bg-aquatic.jpg')}" alt="Arena" />
        <div id="bv-pixi-host" class="arena-layer"></div>
        <canvas id="bv-vfx-overlay" class="arena-layer arena-overlay"></canvas>

        <header class="bv-topbar">
          <div class="bv-top-left">
            <button id="bv-lobby-btn" type="button" class="wood-pill">← Lobby</button>
            <span id="bv-turn-pill" class="wood-plaque">Turn 1 · Player 1</span>
          </div>
          <div class="bv-top-right">
            <button id="bv-arena-btn" type="button" class="wood-pill">Arena</button>
            <button id="bv-bgm-btn" type="button" class="wood-pill">BGM: Off</button>
            <button id="bv-mute-btn" type="button" class="wood-pill">SFX: On</button>
            <button id="bv-log-toggle" type="button" class="wood-pill">Log</button>
          </div>
        </header>

        <div id="bv-bloodmoon-banner" class="bloodmoon-banner hidden">
          BLOODMOON CURSE ACTIVE
        </div>

        <aside id="bv-log-drawer" class="bv-log-drawer hidden">
          <div class="pile-modal-head">
            <strong>Combat Log</strong>
            <button id="bv-log-close" type="button" class="wood-pill">×</button>
          </div>
          <div id="bv-log-box" class="log-box"></div>
        </aside>

        <footer class="bv-bottom-hud">
          <div class="bv-left-cluster">
            <div class="bv-orb-wrap">
              <div id="bv-burst-pips" class="bv-burst-ring" title="Energy Burst (5 fragments = +1 Energy & Draw 1)">
                <span class="burst-pip"></span>
                <span class="burst-pip"></span>
                <span class="burst-pip"></span>
                <span class="burst-pip"></span>
                <span class="burst-pip"></span>
              </div>
              <div id="bv-energy-orb" class="energy-orb">1/1<small>Energy</small></div>
            </div>
            <button id="bv-draw-btn" type="button" class="bv-pile-badge">
              <img src="${assetUrl('/pve-ui/InBattle/card.png')}" alt="" /><span>13</span>
            </button>
          </div>

          <div id="bv-hand-bar" class="bv-hand-fan"></div>

          <div class="bv-right-cluster">
            <div class="bv-right-piles">
              <button id="bv-discard-btn" type="button" class="bv-pile-badge">
                <img src="${assetUrl('/pve-ui/InBattle/discarded_card.png')}" alt="" /><span>0</span>
              </button>
              <button id="bv-banish-btn" type="button" class="bv-pile-badge">
                <img src="${assetUrl('/pve-ui/InBattle/banish.png')}" alt="" /><span>0</span>
              </button>
            </div>
            <button id="bv-end-turn-btn" type="button" class="glossy-btn is-end-turn">END TURN</button>
          </div>
        </footer>

        <div id="bv-handoff-overlay" class="handoff-overlay hidden">
          <div class="wood-modal-card handoff-card">
            <h2 id="bv-handoff-title">Pass device to Player 2</h2>
            <p>Active hand &amp; Secret traps are hidden for privacy.</p>
            <button id="bv-handoff-ready-btn" type="button" class="glossy-btn is-play">Tap Ready</button>
          </div>
        </div>

        <div id="bv-result-overlay" class="result-overlay hidden">
          <div class="wood-modal-card result-card">
            <div id="bv-result-banner-host" class="result-banner-host"></div>
            <h2 id="bv-result-title">VICTORY!</h2>
            <p id="bv-result-subtitle">All enemy Axies defeated.</p>
            <p id="bv-result-reward" class="result-reward"></p>
            <div class="result-actions">
              <button id="bv-rematch-btn" type="button" class="glossy-btn is-play">Rematch</button>
              <button id="bv-result-lobby-btn" type="button" class="wood-pill">Lobby</button>
            </div>
          </div>
        </div>

        <div id="bv-pile-modal" class="pile-modal hidden">
          <div class="wood-modal-card">
            <div class="pile-modal-head">
              <h3 id="bv-pile-modal-title">Pile</h3>
              <button id="bv-pile-close" type="button" class="wood-pill">Close</button>
            </div>
            <div id="bv-pile-modal-list" class="pile-modal-list"></div>
          </div>
        </div>

        <div id="bv-inspect-modal" class="pile-modal hidden">
          <div class="wood-modal-card inspect-card-modal">
            <div id="bv-inspect-body"></div>
            <button id="bv-inspect-close" type="button" class="wood-pill">Close</button>
          </div>
        </div>
      </div>
    `
  }

  private bindEvents() {
    this.els.lobbyBackBtn.addEventListener('click', () => this.onExitToLobby?.())
    this.els.resultLobbyBtn.addEventListener('click', () => this.onExitToLobby?.())
    this.els.endTurnBtn.addEventListener('click', () => this.onEndTurn?.())
    this.els.rematchBtn.addEventListener('click', () => this.onRematch?.())
    this.els.handoffReadyBtn.addEventListener('click', () => this.onHandoffReady?.())

    this.els.arenaCycleBtn.addEventListener('click', () => {
      this.arenaIdx = (this.arenaIdx + 1) % ARENA_BACKGROUNDS.length
      this.setArenaBackground(ARENA_BACKGROUNDS[this.arenaIdx].file)
    })

    this.els.bgmToggleBtn.addEventListener('click', () => {
      const on = this.onToggleBgm?.() ?? false
      this.els.bgmToggleBtn.textContent = on ? 'BGM: On' : 'BGM: Off'
      this.els.bgmToggleBtn.classList.toggle('is-active', on)
    })

    this.els.muteBtn.addEventListener('click', () => {
      const muted = this.onToggleMute?.() ?? false
      this.els.muteBtn.textContent = muted ? 'SFX: Off' : 'SFX: On'
    })

    this.q('#bv-log-toggle').addEventListener('click', () => {
      this.els.logDrawer.classList.toggle('hidden')
    })
    this.q('#bv-log-close').addEventListener('click', () => {
      this.els.logDrawer.classList.add('hidden')
    })
    this.q('#bv-pile-close').addEventListener('click', () => {
      this.els.pileModal.classList.add('hidden')
    })
    this.q('#bv-inspect-close').addEventListener('click', () => {
      this.inspectModal.classList.add('hidden')
    })
    this.inspectModal.addEventListener('click', (e) => {
      if (e.target === this.inspectModal) this.inspectModal.classList.add('hidden')
    })

    this.els.drawBtn.addEventListener('click', () => {
      const s = this.engineRef().state
      const deck = this.currentViewSide === 'player' ? s.playerDeck : s.enemyDeck
      this.showPileModal('Draw Pile', deck.drawPile)
    })
    this.els.discardBtn.addEventListener('click', () => {
      const s = this.engineRef().state
      const deck = this.currentViewSide === 'player' ? s.playerDeck : s.enemyDeck
      this.showPileModal('Discard Pile', deck.discardPile)
    })
    this.els.banishBtn.addEventListener('click', () => {
      const s = this.engineRef().state
      const deck = this.currentViewSide === 'player' ? s.playerDeck : s.enemyDeck
      this.showPileModal('Banish Pile', deck.banishPile)
    })

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') this.cancelDrag()
    })
    window.addEventListener('contextmenu', (e) => {
      if (this.dragCard) {
        e.preventDefault()
        this.cancelDrag()
      }
    })
  }

  setArenaBackground(file: string) {
    this.els.bgImg.src = assetUrl(`/backgrounds/${file}`)
  }

  showHandoff(nextSide: TeamSide | null) {
    if (!nextSide) {
      this.els.handoffOverlay.classList.add('hidden')
      return
    }
    this.els.handoffTitle.textContent = `Pass device to ${nextSide === 'player' ? 'Player 1' : 'Player 2'}`
    this.els.handoffOverlay.classList.remove('hidden')
  }

  showPileModal(title: string, cards: CardInstance[]) {
    this.els.pileModalTitle.textContent = `${title} (${cards.length})`
    this.els.pileModalList.innerHTML =
      cards.length === 0
        ? '<p class="empty-msg">Empty</p>'
        : cards
            .map(
              (c) => `
          <div class="pile-item">
            <strong>[${c.def.cost}] ${c.def.name}</strong>
            <span>${c.def.axieClass} · ${c.def.description}</span>
          </div>
        `,
            )
            .join('')
    this.els.pileModal.classList.remove('hidden')
  }

  private openInspect(card: CardInstance) {
    const color = AXIE_CLASSES[card.def.axieClass]?.color ?? '#38bdf8'
    this.inspectBody.innerHTML = `
      <div class="inspect-card-inner" style="border-top:4px solid ${color}">
        <div class="card-head">
          <span class="card-cost">${card.def.cost}</span>
          <span class="card-slot">${card.def.partSlot}</span>
          <span class="card-class">${card.def.axieClass}</span>
        </div>
        <img class="inspect-art" src="${assetUrl(card.def.artUrl)}" alt="${card.def.name}" />
        <h3>${card.def.name}</h3>
        <div class="card-stats">
          ${card.def.damage > 0 ? `⚔️ ${card.def.damage} ` : ''}
          ${card.def.shield > 0 ? `🛡️ ${card.def.shield} ` : ''}
          ${card.def.heal > 0 ? `💚 ${card.def.heal}` : ''}
        </div>
        <div class="card-tags">${card.def.tags.map((t) => `<span class="card-tag">${t}</span>`).join('')}</div>
        <p>${card.def.description}</p>
      </div>
    `
    this.inspectModal.classList.remove('hidden')
  }

  appendLog(line: string) {
    const row = document.createElement('div')
    row.textContent = `[${new Date().toLocaleTimeString()}] ${line}`
    this.els.logBox.prepend(row)
  }

  syncEngineState(
    engine: BattleEngine,
    busy = false,
    viewSide: TeamSide = 'player',
    options: { hideHand?: boolean; canAct?: boolean } = {},
  ) {
    this.currentViewSide = viewSide
    const s = engine.state
    const isP1 = viewSide === 'player'
    const energy = isP1 ? s.playerEnergy : s.enemyEnergy
    const maxEnergy = isP1 ? s.playerMaxEnergy : s.enemyMaxEnergy
    const burst = isP1 ? s.playerBurst : s.enemyBurst
    const deck = isP1 ? s.playerDeck : s.enemyDeck

    this.currentCanAct = options.canAct ?? (s.activeTeam === viewSide && !s.winner)

    this.els.energyOrb.innerHTML = `${energy}/${maxEnergy}<small>Energy</small>`
    const pips = Array.from(this.els.burstPips.querySelectorAll('.burst-pip'))
    pips.forEach((pip, idx) => pip.classList.toggle('is-lit', idx < burst.fragments))

    const phaseLabel = s.winner
      ? s.winner === 'player'
        ? 'Player 1 Wins'
        : 'Player 2 Wins'
      : s.activeTeam === 'player'
        ? 'Player 1 Turn'
        : 'Player 2 Turn'
    const ruleBadge = s.ruleset === 'origins' ? 'ORIGINS' : 'CLASSIC'
    this.els.turnPill.textContent = `${ruleBadge} · Turn ${s.turn} · ${phaseLabel}`

    this.els.bloodmoonBanner.classList.toggle('hidden', !s.bloodmoon.active)
    this.els.bloodmoonBanner.textContent = `BLOODMOON CURSE (Turn ${s.turn}) · -${s.bloodmoon.damagePerTurn} HP`

    this.els.drawBtn.querySelector('span')!.textContent = String(deck.drawPile.length)
    this.els.discardBtn.querySelector('span')!.textContent = String(deck.discardPile.length)
    this.els.banishBtn.querySelector('span')!.textContent = String(deck.banishPile.length)

    this.els.endTurnBtn.disabled = busy || !this.currentCanAct || !!options.hideHand || !!s.winner

    if (s.winner) {
      this.els.resultOverlay.classList.remove('hidden')
      this.els.resultTitle.textContent = s.winner === viewSide ? 'VICTORY!' : 'DEFEAT'
      this.els.resultSubtitle.textContent = `${s.winner === 'player' ? 'Player 1' : 'Player 2'} won in ${s.turn} turns!`
    } else {
      this.els.resultOverlay.classList.add('hidden')
    }

    if (options.hideHand) {
      this.els.handBar.innerHTML = '<div class="hand-hidden-msg">Hand hidden during handoff…</div>'
      return
    }

    this.renderFanHand(engine, viewSide, busy || !this.currentCanAct)
  }

  private createCardMarkup(card: CardInstance): string {
    const stats: string[] = []
    if (card.def.damage > 0) stats.push(`⚔️${card.def.damage}`)
    if (card.def.shield > 0) stats.push(`🛡️${card.def.shield}`)
    if (card.def.heal > 0) stats.push(`💚${card.def.heal}`)
    const tagsHtml = card.def.tags.map((t) => `<span class="card-tag">${t}</span>`).join('')

    return `
      <div class="card-head">
        <span class="card-cost">${card.def.cost}</span>
        <span class="card-slot">${card.def.partSlot}</span>
        <span class="card-class">${card.def.axieClass}</span>
      </div>
      <div class="card-art-wrap">
        <img class="card-art" src="${assetUrl(card.def.artUrl)}" alt="${card.def.name}" draggable="false" />
      </div>
      <div class="card-name">${card.def.name}</div>
      <div class="card-stats">${stats.join(' ') || 'Skill'}</div>
      ${tagsHtml ? `<div class="card-tags">${tagsHtml}</div>` : ''}
      <div class="card-desc">${card.def.description}</div>
    `
  }

  private renderFanHand(engine: BattleEngine, viewSide: TeamSide, locked: boolean) {
    const hand = viewSide === 'player' ? engine.state.playerDeck.hand : engine.state.enemyDeck.hand
    this.els.handBar.innerHTML = ''
    const total = Math.max(1, hand.length)
    const mid = (total - 1) / 2
    const vw = window.innerWidth
    const isPortrait = window.innerHeight > vw

    // Dynamically size & overlap cards so 5-8+ cards fit 100% inside Portrait width with zero scroll
    const availW = isPortrait ? vw - 16 : Math.min(vw * 0.58, 720)
    const cardW = isPortrait
      ? Math.max(66, Math.min(104, Math.floor((availW + (total - 1) * 14) / total)))
      : Math.max(88, Math.min(118, Math.floor((availW + (total - 1) * 10) / total)))
    const rawTotalW = total * cardW
    const overlap =
      rawTotalW > availW && total > 1
        ? Math.ceil((rawTotalW - availW) / (total - 1))
        : 0

    hand.forEach((card, idx) => {
      const playable = !locked && engine.canPlayCard(viewSide, card.uid)
      const color = AXIE_CLASSES[card.def.axieClass]?.color ?? '#d97706'
      const offset = idx - mid
      const angle = offset * (isPortrait ? 2.2 : 3.2)
      const archY = Math.abs(offset) * Math.abs(offset) * (isPortrait ? 1.4 : 2.2)

      const el = document.createElement('div')
      el.className = `card-tile fan-card${playable ? '' : ' is-disabled'}`
      el.style.setProperty('--card-accent', color)
      el.style.setProperty('--fan-rot', `${angle}deg`)
      el.style.setProperty('--fan-y', `${archY}px`)
      el.style.setProperty('--fan-w', `${cardW}px`)
      el.style.marginLeft = idx === 0 ? '0px' : `${-overlap}px`
      el.innerHTML = this.createCardMarkup(card)

      el.addEventListener('pointerdown', (e) => {
        if (e.button !== 0 && e.pointerType === 'mouse') return
        this.onCardPointerDown(e, el, card, playable)
      })

      this.els.handBar.appendChild(el)
    })
  }

  private onCardPointerDown(
    e: PointerEvent,
    cardEl: HTMLElement,
    card: CardInstance,
    playable: boolean,
  ) {
    this.dragCard = card
    this.dragCardEl = cardEl
    this.dragStart = { x: e.clientX, y: e.clientY }
    this.dragMoved = false

    if (!playable) {
      // Unplayable cards can still be tapped to inspect
      const onUp = (upEv: PointerEvent) => {
        window.removeEventListener('pointerup', onUp)
        if (Math.hypot(upEv.clientX - this.dragStart.x, upEv.clientY - this.dragStart.y) < 10) {
          this.openInspect(card)
        }
        this.dragCard = null
        this.dragCardEl = null
      }
      window.addEventListener('pointerup', onUp)
      return
    }

    try {
      cardEl.setPointerCapture(e.pointerId)
    } catch {
      /* ignore */
    }

    const onMove = (mv: PointerEvent) => this.onCardPointerMove(mv)
    const onUp = (up: PointerEvent) => {
      cardEl.removeEventListener('pointermove', onMove)
      cardEl.removeEventListener('pointerup', onUp)
      cardEl.removeEventListener('pointercancel', onCancel)
      this.onCardPointerUp(up)
    }
    const onCancel = () => {
      cardEl.removeEventListener('pointermove', onMove)
      cardEl.removeEventListener('pointerup', onUp)
      cardEl.removeEventListener('pointercancel', onCancel)
      this.cancelDrag()
    }

    cardEl.addEventListener('pointermove', onMove)
    cardEl.addEventListener('pointerup', onUp)
    cardEl.addEventListener('pointercancel', onCancel)
  }

  private startDragVisual(card: CardInstance, cardEl: HTMLElement, x: number, y: number) {
    if (this.dragClone) return
    const clone = document.createElement('div')
    clone.className = 'card-tile drag-floating-card'
    clone.style.setProperty('--card-accent', AXIE_CLASSES[card.def.axieClass]?.color ?? '#38bdf8')
    clone.innerHTML = this.createCardMarkup(card)
    document.body.appendChild(clone)
    this.dragClone = clone
    cardEl.classList.add('is-dragging-source')
    this.positionDragClone(x, y)
  }

  private positionDragClone(x: number, y: number) {
    if (!this.dragClone) return
    // Offset upward (-90px) so thumb never covers card text on mobile
    this.dragClone.style.left = `${x}px`
    this.dragClone.style.top = `${y - 90}px`
  }

  private onCardPointerMove(e: PointerEvent) {
    if (!this.dragCard || !this.dragCardEl) return
    const dist = Math.hypot(e.clientX - this.dragStart.x, e.clientY - this.dragStart.y)
    if (!this.dragMoved && dist < 10) return

    this.dragMoved = true
    this.startDragVisual(this.dragCard, this.dragCardEl, e.clientX, e.clientY)
    this.positionDragClone(e.clientX, e.clientY)

    const handTop = this.els.handBar.getBoundingClientRect().top
    const aboveHand = e.clientY < handTop - 14
    const stage = this.stageRef()
    const engine = this.engineRef()
    const isSingleTarget =
      this.dragCard.def.targetType === 'enemy' ||
      this.dragCard.def.targetType === 'enemy_backdoor' ||
      this.dragCard.def.targetType === 'ally'
    const isSummonCard = engine.state.ruleset === 'origins' && !!this.dragCard.def.summon

    if (!aboveHand) {
      this.arrow.stop()
      stage.highlightTargets(new Set())
      stage.highlightSummonSlots(null)
      stage.setArenaCastHighlight(false)
      return
    }

    const validIds = new Set(
      engine.getValidTargets(this.currentViewSide, this.dragCard.uid).map((u) => u.id),
    )

    if (isSummonCard) {
      const hoveredSlot = stage.hitTestSummonSlot(this.currentViewSide, e.clientX, e.clientY)
      stage.highlightSummonSlots(this.currentViewSide, hoveredSlot)
      if (hoveredSlot) {
        stage.setArenaCastHighlight(false)
        stage.highlightTargets(isSingleTarget ? validIds : new Set())
        if (!this.arrow.isActive()) {
          this.arrow.start(e.clientX, e.clientY - 25)
        }
        const center = stage.getSummonSlotScreenCenter(this.currentViewSide, hoveredSlot)
        this.arrow.update(center.x, center.y, true)
        return
      }
      if (!isSingleTarget) {
        stage.highlightTargets(validIds)
        stage.setArenaCastHighlight(true)
        if (!this.arrow.isActive()) {
          this.arrow.start(e.clientX, e.clientY - 25)
        }
        this.arrow.update(e.clientX, e.clientY, false)
        return
      }
    } else {
      stage.highlightSummonSlots(null)
    }

    if (isSingleTarget) {
      stage.setArenaCastHighlight(false)
      const hoveredId = stage.hitTestUnit(e.clientX, e.clientY)
      const locked = !!(hoveredId && validIds.has(hoveredId))
      stage.highlightTargets(validIds, locked ? hoveredId : null)

      if (!this.arrow.isActive()) {
        this.arrow.start(e.clientX, e.clientY - 25)
      }
      if (locked && hoveredId) {
        const center = stage.getUnitScreenCenter(hoveredId)
        if (center) {
          this.arrow.update(center.x, center.y, true)
          return
        }
      }
      this.arrow.update(e.clientX, e.clientY, false)
    } else {
      this.arrow.stop()
      stage.highlightTargets(validIds)
      stage.setArenaCastHighlight(true)
    }
  }

  private onCardPointerUp(e: PointerEvent) {
    const card = this.dragCard
    const moved = this.dragMoved
    if (!card) return

    if (!moved) {
      this.cancelDrag()
      this.openInspect(card)
      return
    }

    const handTop = this.els.handBar.getBoundingClientRect().top
    const aboveHand = e.clientY < handTop - 14
    const stage = this.stageRef()
    const engine = this.engineRef()
    const isSingleTarget =
      card.def.targetType === 'enemy' ||
      card.def.targetType === 'enemy_backdoor' ||
      card.def.targetType === 'ally'

    const isSummonCard = engine.state.ruleset === 'origins' && !!card.def.summon

    let castTargetId: string | undefined
    let shouldCast = false

    if (aboveHand && this.currentCanAct) {
      const hitSlot = isSummonCard
        ? stage.hitTestSummonSlot(this.currentViewSide, e.clientX, e.clientY)
        : null
      if (hitSlot && engine.canPlayCard(this.currentViewSide, card.uid, `slot:${hitSlot}`)) {
        castTargetId = `slot:${hitSlot}`
        shouldCast = true
      } else if (isSingleTarget) {
        const hitId = stage.hitTestUnit(e.clientX, e.clientY)
        if (hitId && engine.canPlayCard(this.currentViewSide, card.uid, hitId)) {
          castTargetId = hitId
          shouldCast = true
        }
      } else {
        const valid = engine.getValidTargets(this.currentViewSide, card.uid)
        if (valid.length > 0 && engine.canPlayCard(this.currentViewSide, card.uid, valid[0].id)) {
          castTargetId = valid[0].id
          shouldCast = true
        }
      }
    }

    this.cancelDrag()
    if (shouldCast) {
      this.onCastCard?.(card.uid, castTargetId)
    }
  }

  cancelDrag() {
    this.arrow.stop()
    this.stageRef().highlightTargets(new Set())
    this.stageRef().highlightSummonSlots(null)
    this.stageRef().setArenaCastHighlight(false)
    this.dragClone?.remove()
    this.dragClone = null
    this.dragCardEl?.classList.remove('is-dragging-source')
    this.dragCardEl = null
    this.dragCard = null
    this.dragMoved = false
  }
}
