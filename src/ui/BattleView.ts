import { assetUrl } from '../loader/AssetLoader'
import {
  AXIE_CLASSES,
  STATUS_METADATA,
  buildCardsForCombo,
  getCharmById,
  getNightmareAccessoryById,
  getRuneById,
  inferPartClass,
  type AxieUnit,
  type BattleEngine,
  type CardDef,
  type CardInstance,
  type PartSlot,
  type PendingChoice,
  type StatusEffect,
  type TeamSide,
} from '../engine'
import { STAGE_BACKGROUNDS, type ArenaStage } from '../renderer'
import { TargetingArrow } from './targetingArrow'
import { GameIcon } from './gamePrimitives'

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
  private axieInspectorModal!: HTMLElement
  private axieInspectorTitle!: HTMLElement
  private axieInspectorBody!: HTMLElement
  private arenaViewportEl!: HTMLElement
  private stageLongPressTimer: ReturnType<typeof setTimeout> | null = null
  private stagePressStart = { x: 0, y: 0 }
  private choiceModal!: HTMLElement
  private choiceTitle!: HTMLElement
  private choiceSub!: HTMLElement
  private choiceGrid!: HTMLElement
  private choiceConfirmBtn!: HTMLButtonElement
  private burstArcEl!: SVGCircleElement
  private burstLvlEl!: HTMLElement
  private fragReadoutEl!: HTMLElement
  private keepDropZoneEl!: HTMLElement
  private burstBannerEl!: HTMLElement
  private burstBannerTimer: ReturnType<typeof setTimeout> | null = null
  private activeChoiceId: string | null = null
  private selectedChoiceUids = new Set<string>()
  private arrow = new TargetingArrow()

  private dragCardEl: HTMLElement | null = null
  private dragClone: HTMLElement | null = null
  private dragCard: CardInstance | null = null
  private dragCardPlayable = false
  private dragCardKeepable = false
  private dragStart = { x: 0, y: 0 }
  private dragMoved = false
  private longPressTimer: ReturnType<typeof setTimeout> | null = null
  private longPressTriggered = false
  private lastTapCardUid: string | null = null
  private lastTapAt = 0
  private currentViewSide: TeamSide = 'player'
  private currentCanAct = false
  private arenaIdx = 0

  onCastCard?: (cardUid: string, targetId?: string) => void
  onKeepCard?: (cardUid: string) => void
  onResolveInteraction?: (selectedUids: string[]) => void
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
    this.axieInspectorModal = this.q('#bv-axie-inspector')
    this.axieInspectorTitle = this.q('#bv-axie-inspector-title')
    this.axieInspectorBody = this.q('#bv-axie-inspector-body')
    this.arenaViewportEl = this.q('.bv-arena-viewport')
    this.choiceModal = this.q('#bv-choice-modal')
    this.choiceTitle = this.q('#bv-choice-title')
    this.choiceSub = this.q('#bv-choice-sub')
    this.choiceGrid = this.q('#bv-choice-grid')
    this.choiceConfirmBtn = this.q<HTMLButtonElement>('#bv-choice-confirm')
    this.burstArcEl = this.root.querySelector<SVGCircleElement>('#bv-frag-arc')!
    this.burstLvlEl = this.q('#bv-burst-lvl')
    this.fragReadoutEl = this.q('#bv-frag-readout')
    this.keepDropZoneEl = this.q('#bv-keep-dropzone')
    this.burstBannerEl = this.q('#bv-burst-banner')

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
        <div class="bv-arena-viewport">
          <img id="bv-arena-bg" class="arena-bg" src="${assetUrl('/backgrounds/stages/stage_01.webp')}" alt="Arena" />
          <div id="bv-pixi-host" class="arena-layer"></div>
          <canvas id="bv-vfx-overlay" class="arena-layer arena-overlay"></canvas>

          <div class="bv-topbar" role="toolbar" aria-label="Battle Controls">
            <div class="bv-top-left">
              <button id="bv-lobby-btn" type="button" class="bv-hud-icon-btn is-pill" title="Exit to Lobby" aria-label="Exit to Lobby">${GameIcon('back', 15)}<span>Lobby</span></button>
              <span id="bv-turn-pill" class="bv-turn-badge">T1 · P1</span>
            </div>
            <div class="bv-top-right">
              <button id="bv-arena-btn" type="button" class="bv-hud-icon-btn" title="Cycle Stage" aria-label="Cycle Stage">${GameIcon('map', 15)}</button>
              <button id="bv-bgm-btn" type="button" class="bv-hud-icon-btn" title="Toggle BGM" aria-label="Toggle BGM">${GameIcon('music', 15)}</button>
              <button id="bv-mute-btn" type="button" class="bv-hud-icon-btn is-active" title="Toggle SFX" aria-label="Toggle SFX">${GameIcon('volume', 15)}</button>
              <button id="bv-log-toggle" type="button" class="bv-hud-icon-btn" title="Combat Log" aria-label="Combat Log">${GameIcon('scroll', 15)}</button>
            </div>
          </div>

          <div id="bv-bloodmoon-banner" class="bloodmoon-banner hidden">
            BLOODMOON CURSE ACTIVE
          </div>

          <div id="bv-burst-banner" class="bv-burst-banner hidden">
            ${GameIcon('bolt', 16)} ENERGY BURST LVL 1!
          </div>
        </div>

        <div class="bv-divider-bar" aria-hidden="true"></div>

        <aside id="bv-log-drawer" class="bv-log-drawer hidden">
          <div class="pile-modal-head">
            <strong>Combat Log</strong>
            <button id="bv-log-close" type="button" class="wood-pill">${GameIcon('close', 14)}</button>
          </div>
          <div id="bv-log-box" class="log-box"></div>
        </aside>

        <section class="bv-bottom-panel">
          <footer class="bv-bottom-hud">
          <div class="bv-left-cluster">
            <div class="bv-orb-wrap">
              <div id="bv-keep-dropzone" class="bv-keep-dropzone hidden">${GameIcon('lock', 13)} DROP TO KEEP</div>
              <div id="bv-burst-lvl" class="bv-burst-lvl">Burst Lv.0</div>
              <div class="bv-orb-ring-box" title="Energy &amp; Energy Fragments">
                <svg id="bv-burst-pips" class="bv-frag-ring-svg" viewBox="0 0 84 84" aria-hidden="true">
                  <circle class="bv-frag-track" cx="42" cy="42" r="36" />
                  <circle id="bv-frag-arc" class="bv-frag-arc" cx="42" cy="42" r="36" />
                </svg>
                <div id="bv-energy-orb" class="energy-orb">1/1<small>Energy</small></div>
              </div>
              <div id="bv-frag-readout" class="bv-frag-readout">1 / 6 Frag</div>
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
        </section>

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

        <div id="bv-axie-inspector" class="pile-modal axie-inspector-overlay hidden" role="dialog" aria-modal="true" aria-label="Axie Battle Inspector">
          <div class="wood-modal-card axie-inspector-card">
            <div class="pile-modal-head axie-inspector-head">
              <h3 id="bv-axie-inspector-title">Axie Inspector</h3>
              <button id="bv-axie-inspector-close" type="button" class="wood-pill axie-inspector-close-btn" aria-label="Close Inspector">✕</button>
            </div>
            <div id="bv-axie-inspector-body" class="axie-inspector-body"></div>
          </div>
        </div>

        <div id="bv-choice-modal" class="pile-modal hidden">
          <div class="wood-modal-card choice-modal-card">
            <div class="pile-modal-head">
              <h3 id="bv-choice-title">Choose Cards</h3>
              <span id="bv-choice-count" class="wood-plaque">0 selected</span>
            </div>
            <p id="bv-choice-sub" class="choice-modal-sub"></p>
            <div id="bv-choice-grid" class="choice-modal-grid"></div>
            <div class="choice-modal-actions">
              <button id="bv-choice-confirm" type="button" class="glossy-btn is-play">Confirm</button>
            </div>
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
      this.arenaIdx = (this.arenaIdx + 1) % STAGE_BACKGROUNDS.length
      this.setArenaBackground(STAGE_BACKGROUNDS[this.arenaIdx].file)
    })

    this.els.bgmToggleBtn.addEventListener('click', () => {
      const on = this.onToggleBgm?.() ?? false
      this.els.bgmToggleBtn.innerHTML = GameIcon('music', 15)
      this.els.bgmToggleBtn.classList.toggle('is-active', on)
    })

    this.els.muteBtn.addEventListener('click', () => {
      const muted = this.onToggleMute?.() ?? false
      this.els.muteBtn.innerHTML = GameIcon(muted ? 'mute' : 'volume', 15)
      this.els.muteBtn.classList.toggle('is-active', !muted)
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
    this.q('#bv-axie-inspector-close').addEventListener('click', () => {
      this.closeAxieInspector()
    })
    this.axieInspectorModal.addEventListener('click', (e) => {
      if (e.target === this.axieInspectorModal) this.closeAxieInspector()
    })

    // Unified 350ms Hold-Click / Long-Press Axie Battle Inspector on stage (never blocks card drag-casting)
    const cancelStageLongPress = () => {
      if (this.stageLongPressTimer !== null) {
        clearTimeout(this.stageLongPressTimer)
        this.stageLongPressTimer = null
      }
    }
    this.arenaViewportEl.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return
      if (this.dragCard) return
      if (!this.axieInspectorModal.classList.contains('hidden')) return
      if (!this.choiceModal.classList.contains('hidden')) return
      const hitId = this.stageRef().hitTestUnit(e.clientX, e.clientY)
      if (!hitId) return
      const s = this.engineRef().state
      const unit =
        s.playerTeam.find((u) => u.id === hitId) ??
        s.enemyTeam.find((u) => u.id === hitId)
      if (!unit) return

      cancelStageLongPress()
      this.stagePressStart = { x: e.clientX, y: e.clientY }
      this.stageLongPressTimer = setTimeout(() => {
        this.stageLongPressTimer = null
        if (this.dragCard) return
        this.openAxieInspector(unit.id)
      }, 350)
    })
    this.arenaViewportEl.addEventListener('pointermove', (e) => {
      if (this.stageLongPressTimer === null) return
      if (Math.hypot(e.clientX - this.stagePressStart.x, e.clientY - this.stagePressStart.y) > 10) {
        cancelStageLongPress()
      }
    })
    this.arenaViewportEl.addEventListener('pointerup', cancelStageLongPress)
    this.arenaViewportEl.addEventListener('pointercancel', cancelStageLongPress)
    this.arenaViewportEl.addEventListener('pointerleave', cancelStageLongPress)
    this.choiceConfirmBtn.addEventListener('click', () => {
      const picked = Array.from(this.selectedChoiceUids)
      this.activeChoiceId = null
      this.selectedChoiceUids.clear()
      this.choiceModal.classList.add('hidden')
      this.onResolveInteraction?.(picked)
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
      if (e.key === 'Escape') {
        this.cancelDrag()
        this.closeAxieInspector()
        this.inspectModal.classList.add('hidden')
      }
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
    const stageIdx = STAGE_BACKGROUNDS.findIndex((s) => s.file === file)
    if (stageIdx >= 0) {
      this.arenaIdx = stageIdx
      this.els.arenaCycleBtn.textContent = `Stage ${stageIdx + 1}`
    }
    this.stageRef()?.setStageFromBgFile(file)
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

  private renderChoiceModal(pending: PendingChoice | null, viewSide: TeamSide) {
    if (!pending || pending.side !== viewSide) {
      this.activeChoiceId = null
      this.selectedChoiceUids.clear()
      this.choiceModal.classList.add('hidden')
      return
    }
    if (this.activeChoiceId !== pending.id) {
      this.activeChoiceId = pending.id
      this.selectedChoiceUids.clear()
    }
    this.choiceTitle.textContent = pending.prompt
    this.choiceSub.textContent = pending.subtitle

    const isDestructiveAction =
      pending.type === 'discard' ||
      pending.type === 'banish' ||
      pending.type === 'peek_enemy_draw'
    const tagText =
      pending.type === 'scry'
        ? 'DRAW'
        : pending.type === 'banish'
          ? 'BANISH'
          : pending.type === 'copy'
            ? 'COPY'
            : isDestructiveAction
              ? 'DISCARD'
              : 'PICK'

    const updateConfirm = () => {
      const cnt = this.selectedChoiceUids.size
      const countEl = this.root.querySelector<HTMLElement>('#bv-choice-count')
      if (countEl) {
        countEl.textContent =
          pending.maxPick === 0
            ? 'Reveal Only'
            : `${cnt} / ${pending.maxPick} selected`
      }
      this.choiceConfirmBtn.disabled = cnt < pending.minPick || cnt > pending.maxPick
      if (pending.maxPick === 0) {
        this.choiceConfirmBtn.textContent = 'Done'
      } else if (pending.type === 'scry') {
        this.choiceConfirmBtn.textContent = cnt === 0 ? 'Discard All' : `Draw Selected (${cnt})`
      } else if (pending.type === 'banish') {
        this.choiceConfirmBtn.textContent = `Confirm Banish (${cnt})`
      } else if (pending.type === 'copy') {
        this.choiceConfirmBtn.textContent = cnt === 0 ? 'Skip Copy' : `Confirm Copy (${cnt})`
      } else if (pending.type === 'discard' || pending.type === 'peek_enemy_draw') {
        this.choiceConfirmBtn.textContent =
          cnt === 0 ? 'Keep All' : `Confirm Discard (${cnt})`
      } else {
        this.choiceConfirmBtn.textContent = `Confirm Seek (${cnt})`
      }
    }

    this.choiceGrid.innerHTML = ''
    for (const c of pending.options) {
      const selected = this.selectedChoiceUids.has(c.uid)
      const btn = document.createElement('button')
      btn.type = 'button'
      btn.className = `choice-card-tile${selected ? ' is-selected' : ''}${isDestructiveAction && selected ? ' is-discard' : ''}`
      btn.style.setProperty('--card-accent', AXIE_CLASSES[c.def.axieClass]?.color ?? '#f59e0b')
      btn.innerHTML = `
        ${selected ? `<span class="choice-badge">${tagText}</span>` : ''}
        ${this.createCardMarkup(c)}
      `
      if (pending.maxPick > 0) {
        btn.addEventListener('click', () => {
          if (this.selectedChoiceUids.has(c.uid)) {
            this.selectedChoiceUids.delete(c.uid)
          } else {
            if (pending.maxPick === 1) {
              this.selectedChoiceUids.clear()
            }
            if (this.selectedChoiceUids.size < pending.maxPick) {
              this.selectedChoiceUids.add(c.uid)
            }
          }
          this.renderChoiceModal(pending, viewSide)
        })
      }
      this.choiceGrid.appendChild(btn)
    }

    updateConfirm()
    this.choiceModal.classList.remove('hidden')
  }

  private getLiveCardHitInfo(card: CardInstance): {
    hits: number
    perHitDamage: number
    isLittleOwl: boolean
    bonusHits: number
    featherBonusHits: number
  } {
    const engine = this.engineRef()
    const s = engine.state
    const owner = card.ownerAxieId
      ? s.playerTeam.find((u) => u.id === card.ownerAxieId) ??
        s.enemyTeam.find((u) => u.id === card.ownerAxieId)
      : undefined
    const isLittleOwl =
      s.ruleset === 'origins' &&
      (!!card.def.littleOwlScaling || /^Little Owl$/i.test(card.def.name))
    const isFeatherFan =
      s.ruleset === 'origins' &&
      (!!card.def.consumeFeatherForHits || /^Feather Fan$/i.test(card.def.name))
    if (isLittleOwl) {
      const baseHits = Math.max(2, card.def.hits ?? 2)
      const bonusHits = Math.min(5, Math.max(0, owner?.littleOwlBonusHits ?? 0))
      const hits = Math.min(7, baseHits + bonusHits)
      const perHitDamage = Math.max(1, Math.round(card.def.damage / baseHits))
      return { hits, perHitDamage, isLittleOwl: true, bonusHits, featherBonusHits: 0 }
    }
    if (isFeatherFan) {
      const baseHits = Math.max(3, card.def.hits ?? 3)
      const featherStacks = owner?.statuses.find((st) => st.id === 'feather')?.stacks ?? 0
      const featherBonusHits = Math.min(card.def.consumeFeatherForHits ?? 3, featherStacks)
      const hits = baseHits + featherBonusHits
      const perHitDamage = Math.max(1, Math.round(card.def.damage / baseHits))
      return { hits, perHitDamage, isLittleOwl: false, bonusHits: 0, featherBonusHits }
    }
    const baseHits = Math.max(1, card.def.hits ?? 1)
    const perHitDamage =
      card.def.damage > 0 ? Math.max(1, Math.round(card.def.damage / baseHits)) : 0
    return { hits: baseHits, perHitDamage, isLittleOwl: false, bonusHits: 0, featherBonusHits: 0 }
  }

  private openInspect(card: CardInstance) {
    const color = AXIE_CLASSES[card.def.axieClass]?.color ?? '#38bdf8'
    const engine = this.engineRef()
    const hitInfo = this.getLiveCardHitInfo(card)
    const canQuickPlayCurse =
      (card.def.id === 'curse-goo' || card.def.id === 'curse-blackmail') &&
      this.currentCanAct &&
      engine.canPlayCard(this.currentViewSide, card.uid)
    const frags = engine.getBurst(this.currentViewSide).fragments
    const quickBtnLabel =
      card.def.id === 'curse-blackmail'
        ? 'Play Blackmail (Exile · +2 Taunt Back Ally)'
        : frags >= 1
          ? 'Play Goo (Exile · -1 Frag)'
          : 'Play Goo (Discard)'
    const atkLabel =
      card.def.damage > 0
        ? hitInfo.hits > 1
          ? `⚔️ ${hitInfo.perHitDamage} × ${hitInfo.hits} hits`
          : `⚔️ ${card.def.damage}`
        : ''
    const liveDesc = hitInfo.isLittleOwl
      ? `${card.def.description} [Live: ${hitInfo.hits}/7 Hits (+${hitInfo.bonusHits}/5)]`
      : hitInfo.featherBonusHits > 0
        ? `${card.def.description} [Live: ${hitInfo.hits} Hits]`
        : card.def.description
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
          ${atkLabel ? `${atkLabel} ` : ''}
          ${card.def.shield > 0 ? `🛡️ ${card.def.shield} ` : ''}
          ${card.def.heal > 0 ? `💚 ${card.def.heal}` : ''}
        </div>
        <div class="card-tags">${card.def.tags.map((t) => `<span class="card-tag">${t}</span>`).join('')}</div>
        <p>${liveDesc}</p>
        ${canQuickPlayCurse ? `<button id="bv-inspect-play-goo" type="button" class="glossy-btn is-play" style="margin-top:8px;width:100%">${quickBtnLabel}</button>` : ''}
      </div>
    `
    const playGooBtn = this.inspectBody.querySelector<HTMLButtonElement>('#bv-inspect-play-goo')
    if (playGooBtn) {
      playGooBtn.addEventListener('click', () => {
        this.inspectModal.classList.add('hidden')
        this.onCastCard?.(card.uid)
      })
    }
    this.inspectModal.classList.remove('hidden')
  }

  closeAxieInspector() {
    this.axieInspectorModal.classList.add('hidden')
  }

  private formatFormationPosition(unit: AxieUnit): string {
    const pos = unit.posIndex
    const map: Record<number, string> = {
      0: 'Front · Top',
      1: 'Front · Mid',
      2: 'Front · Bot',
      3: 'Back · Top',
      4: 'Back · Mid',
      5: 'Back · Bot',
    }
    if (typeof pos === 'number' && map[pos]) return map[pos]
    return unit.slot === 0 ? 'Frontline' : unit.slot === 1 ? 'Midline' : 'Backline'
  }

  private formatStatusBadge(st: StatusEffect): string {
    const meta = STATUS_METADATA[st.id]
    if (st.id === 'fury') return 'ACTIVE'
    if (st.id === 'bubble_bomb') return `x${st.stacks}`
    if (st.id === 'orange_feather') return `+${st.stacks} DMG (${st.stacks}/20)`
    if (st.id === 'leaf') return `${st.stacks}/5 (+${st.stacks * 4} HP/turn)`
    if (st.id === 'bloodspike') return `${st.stacks}/150 · Undispellable`
    if (meta?.isTurnBased) return `${st.stacks}t left`
    if (meta?.maxStacks) return `${st.stacks}/${meta.maxStacks}`
    return `x${st.stacks}`
  }

  openAxieInspector(unitId: string) {
    const engine = this.engineRef()
    const s = engine.state
    const unit =
      s.playerTeam.find((u) => u.id === unitId) ??
      s.enemyTeam.find((u) => u.id === unitId)
    if (!unit) return

    const clsColor = AXIE_CLASSES[unit.axieClass]?.color ?? '#f59e0b'
    const clsIcon = assetUrl(`/assets/axie-class-icon/${unit.axieClass.toLowerCase()}.png`)
    const hpPct = Math.max(0, Math.min(100, Math.round((unit.hp / Math.max(1, unit.maxHp)) * 100)))
    const isAllyUnit = unit.team === this.currentViewSide
    const teamTag = isAllyUnit ? 'ALLY' : 'ENEMY'
    const posLabel = this.formatFormationPosition(unit)
    const accDef = getNightmareAccessoryById(unit.nightmareAccessory)
    const morphBadgeHtml = [
      unit.combo?.body === 'body-nightmare'
        ? '<span class="nm-badge-inline">🔥 Nightmare Body</span>'
        : '',
      accDef
        ? `<span class="nm-badge-inline">${accDef.icon} ${accDef.name}</span>`
        : '',
      unit.morph
        ? `<span class="inspector-morph-pill">✨ Meta Morph: ${unit.morph.slot} (${unit.morph.battlesLeft}⚡)</span>`
        : '',
    ]
      .filter(Boolean)
      .join(' ')

    this.axieInspectorTitle.textContent = `${unit.name} · Inspector`

    // 1. Active Statuses
    const activeStatuses = unit.statuses.filter((st) => st.stacks > 0)
    const statusesHtml =
      activeStatuses.length === 0
        ? '<p class="inspector-empty">No active buffs or debuffs.</p>'
        : activeStatuses
            .map((st) => {
              const meta = STATUS_METADATA[st.id]
              const iconUrl = assetUrl(`/assets/status-icons/${meta?.iconFile ?? 'buff_shield.png'}`)
              const badge = this.formatStatusBadge(st)
              const desc = meta?.describe(st.stacks, unit) ?? st.name
              const kindCls = (meta?.kind ?? st.kind) === 'debuff' ? 'is-debuff' : 'is-buff'
              return `
                <div class="inspector-status-row ${kindCls}">
                  <img class="inspector-status-icon" src="${iconUrl}" alt="${meta?.name ?? st.name}" />
                  <div class="inspector-status-text">
                    <div class="inspector-status-head">
                      <strong>${meta?.name ?? st.name}</strong>
                      <span class="inspector-stack-pill ${kindCls}">${badge}</span>
                    </div>
                    <div class="inspector-status-desc">${desc}</div>
                  </div>
                </div>
              `
            })
            .join('')

    // 2. Active Secrets (? hidden details for enemies until revealed; full details for allies)
    const secretsHtml =
      unit.secrets.length === 0
        ? '<p class="inspector-empty">No active Secrets.</p>'
        : unit.secrets
            .map((sec) =>
              isAllyUnit
                ? `
                  <div class="inspector-status-row is-buff">
                    <span class="inspector-secret-icon">🔮</span>
                    <div class="inspector-status-text">
                      <div class="inspector-status-head">
                        <strong>${sec.name}</strong>
                        <span class="inspector-stack-pill is-buff">ALLY SECRET</span>
                      </div>
                      <div class="inspector-status-desc">On hit: ${sec.shieldOnHit > 0 ? `+${sec.shieldOnHit} Shield ` : ''}${sec.reflectDamage > 0 ? `Reflect ${sec.reflectDamage} DMG ` : ''}${sec.applyWeak ? `Apply ${sec.applyWeak} Weak` : ''}</div>
                    </div>
                  </div>
                `
                : `
                  <div class="inspector-status-row is-debuff">
                    <span class="inspector-secret-icon">❓</span>
                    <div class="inspector-status-text">
                      <div class="inspector-status-head">
                        <strong>Hidden Secret</strong>
                        <span class="inspector-stack-pill is-debuff">FACE-DOWN</span>
                      </div>
                      <div class="inspector-status-desc">Details hidden until triggered or stripped with Detect.</div>
                    </div>
                  </div>
                `,
            )
            .join('')

    const activePowers = unit.powers ?? []
    const powersHtml =
      activePowers.length === 0
        ? '<p class="inspector-empty">No active Powers.</p>'
        : activePowers
            .map((pw) => {
              const bonusLabel = pw.bonusDamage
                ? `+${pw.bonusDamage} Attack DMG`
                : pw.turnStartShield
                  ? `+${pw.turnStartShield} Turn Start Shield`
                  : pw.turnStartHeal
                    ? `+${pw.turnStartHeal} Turn Start Heal`
                    : 'Active Aura'
              return `
                <div class="inspector-status-row is-buff">
                  <span class="inspector-secret-icon">⚡</span>
                  <div class="inspector-status-text">
                    <div class="inspector-status-head">
                      <strong>${pw.name}</strong>
                      <span class="inspector-stack-pill is-buff">POWER</span>
                    </div>
                    <div class="inspector-status-desc">${pw.description ?? bonusLabel}</div>
                  </div>
                </div>
              `
            })
            .join('')

    // 3. Equipped Rune
    const runeDef = unit.rune ? getRuneById(unit.rune.id) : undefined
    const runeRarity = (runeDef?.rarity ?? 'Common').toLowerCase()
    const runeClassIcon =
      runeDef && runeDef.cls !== 'Neutral'
        ? assetUrl(`/assets/axie-class-icon/${runeDef.cls.toLowerCase()}.png`)
        : assetUrl('/assets/status-icons/buff_cleanser.png')
    const runeHtml = unit.rune
      ? `
        <div class="inspector-rune-box is-${runeRarity}">
          <img class="inspector-rune-icon" src="${runeClassIcon}" alt="${runeDef?.cls ?? unit.axieClass}" />
          <div class="inspector-rune-info">
            <div class="inspector-rune-head">
              <strong>${runeDef?.name ?? unit.rune.name}</strong>
              <span class="rarity-pill is-${runeRarity}">${runeDef?.rarity ?? 'Common'}</span>
              ${runeDef?.uniquePerTeam ? '<span class="inspector-solo-pill">SOLO</span>' : ''}
            </div>
            <p class="inspector-rune-desc">${runeDef?.desc ?? unit.rune.description}</p>
          </div>
        </div>
      `
      : '<p class="inspector-empty">No Rune equipped.</p>'

    // 3. All 6 Parts & Per-Card Equipped Charms
    const PART_ORDER: PartSlot[] = ['Eyes', 'Ears', 'Horn', 'Mouth', 'Back', 'Tail']
    const teamDeck = unit.team === 'player' ? s.playerDeck : s.enemyDeck
    const liveCardBySlot = new Map<PartSlot, CardDef>()
    for (const pile of [teamDeck.hand, teamDeck.drawPile, teamDeck.discardPile, teamDeck.banishPile]) {
      for (const inst of pile) {
        if (inst.ownerAxieId === unit.id && !liveCardBySlot.has(inst.def.partSlot)) {
          liveCardBySlot.set(inst.def.partSlot, inst.def)
        }
      }
    }
    const fallbackCards = buildCardsForCombo(
      unit.axieClass,
      unit.combo,
      unit.morph,
      unit.partStages,
      'origins',
      unit.morphs,
      unit.awakened,
      unit.starterAxieId,
    )
    for (const c of fallbackCards) {
      if (!liveCardBySlot.has(c.partSlot)) {
        liveCardBySlot.set(c.partSlot, c)
      }
    }

    const partsHtml = PART_ORDER.map((slot, slotIdx) => {
      const slotLower = slot.toLowerCase() as 'eyes' | 'ears' | 'horn' | 'mouth' | 'back' | 'tail'
      const cardDef = liveCardBySlot.get(slot)
      const partKey = unit.combo?.[slotLower]
      const partCls = partKey
        ? inferPartClass(partKey, cardDef?.axieClass ?? unit.axieClass)
        : (cardDef?.axieClass ?? unit.axieClass)
      const partIconUrl = assetUrl(`/assets/axie-part-icon/${partCls.toLowerCase()}-${slotLower}.png`)
      const stage = unit.partStages?.[slot] ?? cardDef?.stage ?? 1
      const variant = unit.partVariants?.[slot] ?? 'normal'
      const stageBadgeHtml =
        variant === 'shiny_nightmare'
          ? '<span class="shiny-nm-badge">✨ SHINY NIGHTMARE</span>'
          : variant === 'nightmare'
            ? '<span class="nm-badge-inline">🔥 NIGHTMARE</span>'
            : stage === 2
              ? '<span class="stage2-badge">STAGE 2 ★</span>'
              : '<span class="inspector-stage1-badge">Stage 1</span>'
      const charmId = unit.cardCharms?.[slot] ?? unit.charms?.[slotIdx]?.id
      const charmDef = charmId ? getCharmById(charmId) : undefined
      const statChips: string[] = []
      if (cardDef) {
        statChips.push(`<span class="inspector-stat-chip is-cost">${GameIcon('bolt', 11)}${cardDef.cost}</span>`)
        if (cardDef.damage > 0) statChips.push(`<span class="inspector-stat-chip is-atk">${GameIcon('sword', 11)}${cardDef.damage}</span>`)
        if (cardDef.shield > 0) statChips.push(`<span class="inspector-stat-chip is-shd">${GameIcon('shield', 11)}${cardDef.shield}</span>`)
        if (cardDef.heal > 0) statChips.push(`<span class="inspector-stat-chip is-heal">${GameIcon('heart', 11)}${cardDef.heal}</span>`)
      }
      const charmHtml = charmDef
        ? `
          <div class="inspector-charm-pill">
            <div class="inspector-charm-head">
              <span class="inspector-charm-name">${GameIcon('sparkles', 12)} ${charmDef.name}</span>
              <span class="inspector-pp-pill">${charmDef.ppCost} PP</span>
            </div>
            <div class="inspector-charm-desc">${charmDef.desc}</div>
          </div>
        `
        : '<div class="inspector-charm-none">No Charm equipped</div>'

      return `
        <div class="inspector-part-row">
          <div class="inspector-part-top">
            <img class="inspector-part-icon" src="${partIconUrl}" alt="${slot}" />
            <div class="inspector-part-main">
              <div class="inspector-part-title">
                <span class="inspector-slot-tag">${slot}</span>
                <strong>${cardDef?.name ?? partKey ?? slot}</strong>
                ${stageBadgeHtml}
              </div>
              <div class="inspector-stat-row">
                ${statChips.join('') || '<span class="inspector-stat-chip">Skill</span>'}
              </div>
              ${cardDef?.description ? `<div class="inspector-part-desc">${cardDef.description}</div>` : ''}
            </div>
          </div>
          ${charmHtml}
        </div>
      `
    }).join('')

    this.axieInspectorBody.innerHTML = `
      <div class="inspector-header" style="border-left:4px solid ${clsColor}">
        <img class="inspector-class-icon" src="${clsIcon}" alt="${unit.axieClass}" />
        <div class="inspector-header-main">
          <div class="inspector-name-row">
            <strong>${unit.name}</strong>
            <span class="inspector-team-pill ${isAllyUnit ? 'is-ally' : 'is-enemy'}">${teamTag}</span>
            <span class="inspector-pos-pill">${posLabel}</span>
            ${morphBadgeHtml}
          </div>
          <div class="inspector-vitals-row">
            <div class="inspector-hp-track">
              <div class="inspector-hp-fill" style="width:${hpPct}%"></div>
              <span class="inspector-hp-label">${GameIcon('heart', 12)} ${unit.hp} / ${unit.maxHp}</span>
            </div>
            <span class="inspector-shield-pill">${GameIcon('shield', 12)} ${unit.shield}</span>
          </div>
        </div>
      </div>

      <section class="inspector-section">
        <h4>Active Statuses (${activeStatuses.length})</h4>
        <div class="inspector-status-list">${statusesHtml}</div>
      </section>

      <section class="inspector-section">
        <h4>Active Secrets (${unit.secrets.length})</h4>
        <div class="inspector-status-list">${secretsHtml}</div>
      </section>

      <section class="inspector-section">
        <h4>Active Powers (${activePowers.length})</h4>
        <div class="inspector-status-list">${powersHtml}</div>
      </section>

      <section class="inspector-section">
        <h4>Equipped Rune</h4>
        ${runeHtml}
      </section>

      <section class="inspector-section">
        <h4>6 Parts &amp; Equipped Charms</h4>
        <div class="inspector-parts-list">${partsHtml}</div>
      </section>
    `
    this.axieInspectorModal.classList.remove('hidden')
  }

  refreshHandLayout(engine: BattleEngine) {
    this.renderFanHand(engine, this.currentViewSide, !this.currentCanAct)
  }

  showEnergyBurstBanner(level: number, drewCard = false, _isEndTurn = false) {
    if (this.burstBannerTimer !== null) {
      clearTimeout(this.burstBannerTimer)
      this.burstBannerTimer = null
    }
    if (level <= 0) {
      this.burstBannerEl.classList.add('hidden')
      return
    }
    this.burstBannerEl.innerHTML = `${GameIcon('bolt', 16)} ENERGY BURST LV.${level}! +1 Energy/turn${drewCard || level % 2 === 0 ? ' · +1 Draw/turn' : ''}`
    this.burstBannerEl.classList.remove('hidden')
    this.burstBannerEl.classList.remove('is-pop')
    void this.burstBannerEl.offsetWidth
    this.burstBannerEl.classList.add('is-pop')
    this.burstBannerTimer = setTimeout(() => {
      this.burstBannerEl.classList.add('hidden')
      this.burstBannerTimer = null
    }, 2200)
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

    const isClassic = s.ruleset === 'classic'
    this.els.energyOrb.innerHTML = `${energy}/${maxEnergy}<small>Energy</small>`
    this.els.burstPips.classList.toggle('hidden', isClassic)
    this.burstLvlEl.classList.toggle('hidden', isClassic)
    this.fragReadoutEl.classList.toggle('hidden', isClassic)
    if (!isClassic) {
      const circ = 226.2
      const pct = Math.max(0, Math.min(1, burst.fragments / Math.max(1, burst.maxFragments)))
      this.burstArcEl.style.strokeDasharray = `${circ}`
      this.burstArcEl.style.strokeDashoffset = `${(circ * (1 - pct)).toFixed(2)}`
      const permDraw = Math.floor(burst.level / 2)
      this.burstLvlEl.textContent =
        burst.level > 0
          ? `Burst Lv.${burst.level} (+${burst.level}⚡${permDraw > 0 ? ` +${permDraw}🃏` : ''})`
          : 'Burst Lv.0'
      this.burstLvlEl.classList.toggle('is-active', burst.level > 0)
      this.fragReadoutEl.textContent = `${burst.fragments}/${burst.maxFragments} Frag`
    }

    const shortPhase = s.winner
      ? s.winner === 'player'
        ? 'P1 Win'
        : 'P2 Win'
      : s.activeTeam === 'player'
        ? 'P1'
        : 'P2'
    const ruleTag = isClassic ? 'CLS' : 'ORG'
    this.els.turnPill.textContent = `${ruleTag} · T${s.turn} · ${shortPhase}`
    this.els.turnPill.title = `${isClassic ? 'Classic' : 'Origins'} · Turn ${s.turn} · ${shortPhase}`

    this.els.bloodmoonBanner.classList.toggle('hidden', isClassic || !s.bloodmoon.active)
    this.els.bloodmoonBanner.textContent = `BLOODMOON CURSE (Turn ${s.turn}) · -${s.bloodmoon.damagePerTurn}% Max HP`

    this.els.drawBtn.querySelector('span')!.textContent = String(deck.drawPile.length)
    this.els.discardBtn.querySelector('span')!.textContent = String(deck.discardPile.length)
    this.els.banishBtn.classList.toggle('hidden', isClassic)
    this.els.banishBtn.querySelector('span')!.textContent = String(deck.banishPile.length)

    this.els.endTurnBtn.disabled =
      busy || !this.currentCanAct || !!options.hideHand || !!s.winner || !!s.pendingChoice

    this.renderChoiceModal(s.pendingChoice, viewSide)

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

  private createCardMarkup(card: CardInstance, isInitialWindow = false): string {
    const hitInfo = this.getLiveCardHitInfo(card)
    const stats: string[] = []
    if (card.def.damage > 0) {
      stats.push(
        hitInfo.hits > 1 ? `${GameIcon('sword', 11)}${hitInfo.perHitDamage}×${hitInfo.hits}` : `${GameIcon('sword', 11)}${card.def.damage}`,
      )
    }
    if (card.def.shield > 0) stats.push(`${GameIcon('shield', 11)}${card.def.shield}`)
    if (card.def.heal > 0) stats.push(`${GameIcon('heart', 11)}${card.def.heal}`)
    const tagsHtml = card.def.tags.map((t) => `<span class="card-tag">${t}</span>`).join('')
    const hasInitialEffect =
      card.def.tags.includes('Initial') || /\bInitial:/i.test(card.def.description)
    const initialBadgeHtml =
      isInitialWindow && hasInitialEffect
        ? `<span class="initial-glow-badge">${GameIcon('bolt', 11)} INITIAL</span>`
        : ''
    const liveDesc = hitInfo.isLittleOwl
      ? `Ambush. Deal ${hitInfo.hits} hits (${hitInfo.hits}/7). +1 Hit per play.`
      : hitInfo.featherBonusHits > 0
        ? `${card.def.description} (${hitInfo.hits} Hits)`
        : card.def.description

    return `
      <div class="card-head">
        <span class="card-cost">${card.def.cost}</span>
        ${card.def.stage === 2 ? `<span class="stage2-badge">STAGE 2 ${GameIcon('star', 10)}</span>` : `<span class="card-slot">${card.def.partSlot}</span>`}
        <span class="card-class">${card.def.axieClass}</span>
      </div>
      ${card.kept ? `<span class="kept-lock-badge">${GameIcon('lock', 10)} KEPT</span>` : ''}
      ${initialBadgeHtml}
      <div class="card-art-wrap">
        <img class="card-art" src="${assetUrl(card.def.artUrl)}" alt="${card.def.name}" draggable="false" />
      </div>
      <div class="card-name">${card.def.name}</div>
      <div class="card-stats">${stats.join(' ') || 'Skill'}</div>
      ${tagsHtml ? `<div class="card-tags">${tagsHtml}</div>` : ''}
      <div class="card-desc">${liveDesc}</div>
    `
  }

  private renderFanHand(engine: BattleEngine, viewSide: TeamSide, locked: boolean) {
    const hand = viewSide === 'player' ? engine.state.playerDeck.hand : engine.state.enemyDeck.hand
    this.els.handBar.innerHTML = ''
    const total = Math.max(1, hand.length)
    const mid = (total - 1) / 2
    const vw = window.visualViewport?.width ?? window.innerWidth
    const vh = window.visualViewport?.height ?? window.innerHeight
    const isPortrait = vh > vw
    const isCompactLandscape = !isPortrait && vh <= 480

    // Dynamically size & overlap cards so 5-8+ cards fit 100% inside both Portrait & Landscape trays with zero horizontal scroll
    const availW = isPortrait
      ? vw - 16
      : isCompactLandscape
        ? Math.max(260, vw - 290)
        : Math.min(vw - 320, 780)
    const cardW = isPortrait
      ? Math.max(66, Math.min(104, Math.floor((availW + (total - 1) * 14) / total)))
      : isCompactLandscape
        ? Math.max(76, Math.min(102, Math.floor((availW + (total - 1) * 12) / total)))
        : Math.max(92, Math.min(122, Math.floor((availW + (total - 1) * 10) / total)))
    const rawTotalW = total * cardW
    const overlap =
      rawTotalW > availW && total > 1
        ? Math.ceil((rawTotalW - availW) / (total - 1))
        : 0

    const isOrigins = engine.state.ruleset === 'origins'
    const keepCost = engine.getKeepCost(viewSide)
    const isInitialWindow =
      !locked && (engine.state.cardsPlayedThisTurn?.[viewSide] ?? 0) === 0

    hand.forEach((card, idx) => {
      const playable = !locked && engine.canPlayCard(viewSide, card.uid)
      const keepEligible =
        isOrigins &&
        !locked &&
        !card.kept &&
        !card.def.tags.includes('Retain') &&
        !card.def.tags.includes('Ethereal') &&
        !card.def.tags.includes('Unplayable') &&
        !card.def.tags.includes('Curse')
      const keepable = keepEligible && engine.canKeepCard(viewSide, card.uid)
      const color = AXIE_CLASSES[card.def.axieClass]?.color ?? '#d97706'
      const offset = idx - mid
      const angle = offset * (isPortrait ? 2.2 : 3.2)
      const archY = Math.abs(offset) * Math.abs(offset) * (isPortrait ? 1.4 : 2.2)

      const el = document.createElement('div')
      el.className = `card-tile fan-card${playable ? '' : ' is-disabled'}${card.def.stage === 2 ? ' is-stage2' : ''}${card.kept ? ' is-kept' : ''}`
      el.style.setProperty('--card-accent', color)
      el.style.setProperty('--fan-rot', `${angle}deg`)
      el.style.setProperty('--fan-y', `${archY}px`)
      el.style.setProperty('--fan-w', `${cardW}px`)
      el.style.marginLeft = idx === 0 ? '0px' : `${-overlap}px`
      el.innerHTML = this.createCardMarkup(card, isInitialWindow)

      if (keepEligible) {
        const keepBtn = document.createElement('button')
        keepBtn.type = 'button'
        keepBtn.className = `card-keep-btn${keepable ? '' : ' is-cant-keep'}`
        keepBtn.disabled = !keepable
        keepBtn.title = keepable
          ? `Keep card through End Turn (${keepCost} Energy Fragment${keepCost > 1 ? 's' : ''})`
          : `Need ${keepCost} Energy Fragment${keepCost > 1 ? 's' : ''} to Keep`
        keepBtn.innerHTML = `${GameIcon('lock', 10)} <span>${keepCost}</span>`
        keepBtn.addEventListener('pointerdown', (ev) => {
          ev.stopPropagation()
        })
        keepBtn.addEventListener('click', (ev) => {
          ev.stopPropagation()
          if (keepable) this.onKeepCard?.(card.uid)
        })
        el.appendChild(keepBtn)
      }

      el.addEventListener('pointerdown', (e) => {
        if (e.button !== 0 && e.pointerType === 'mouse') return
        this.onCardPointerDown(e, el, card, playable, keepable)
      })

      this.els.handBar.appendChild(el)
    })
  }

  private clearLongPress() {
    if (this.longPressTimer !== null) {
      clearTimeout(this.longPressTimer)
      this.longPressTimer = null
    }
  }

  private onCardPointerDown(
    e: PointerEvent,
    cardEl: HTMLElement,
    card: CardInstance,
    playable: boolean,
    keepable: boolean,
  ) {
    this.clearLongPress()
    this.longPressTriggered = false
    this.dragCard = card
    this.dragCardEl = cardEl
    this.dragCardPlayable = playable
    this.dragCardKeepable = keepable
    this.dragStart = { x: e.clientX, y: e.clientY }
    this.dragMoved = false

    this.longPressTimer = setTimeout(() => {
      this.longPressTimer = null
      if (!this.dragMoved && this.dragCard === card) {
        this.longPressTriggered = true
        this.cancelDrag()
        this.openInspect(card)
      }
    }, 380)

    if (!playable && !keepable) {
      const cleanup = () => {
        this.clearLongPress()
        window.removeEventListener('pointermove', onMoveUnplayable)
        window.removeEventListener('pointerup', onUp)
        window.removeEventListener('pointercancel', onCancelUnplayable)
      }
      const onMoveUnplayable = (mv: PointerEvent) => {
        if (Math.hypot(mv.clientX - this.dragStart.x, mv.clientY - this.dragStart.y) >= 10) {
          this.dragMoved = true
          this.clearLongPress()
        }
      }
      const onUp = (upEv: PointerEvent) => {
        cleanup()
        if (this.longPressTriggered) {
          this.longPressTriggered = false
          return
        }
        if (Math.hypot(upEv.clientX - this.dragStart.x, upEv.clientY - this.dragStart.y) < 10) {
          this.openInspect(card)
        }
        this.dragCard = null
        this.dragCardEl = null
      }
      const onCancelUnplayable = () => {
        cleanup()
        this.dragCard = null
        this.dragCardEl = null
      }
      window.addEventListener('pointermove', onMoveUnplayable)
      window.addEventListener('pointerup', onUp)
      window.addEventListener('pointercancel', onCancelUnplayable)
      return
    }

    try {
      cardEl.setPointerCapture(e.pointerId)
    } catch {
      /* ignore */
    }

    const onMove = (mv: PointerEvent) => this.onCardPointerMove(mv)
    const onUp = (up: PointerEvent) => {
      this.clearLongPress()
      cardEl.removeEventListener('pointermove', onMove)
      cardEl.removeEventListener('pointerup', onUp)
      cardEl.removeEventListener('pointercancel', onCancel)
      if (this.longPressTriggered) {
        this.longPressTriggered = false
        return
      }
      this.onCardPointerUp(up)
    }
    const onCancel = () => {
      this.clearLongPress()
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

  private isOverKeepDropZone(x: number, y: number): boolean {
    if (!this.dragCardKeepable || this.keepDropZoneEl.classList.contains('hidden')) return false
    const zRect = this.keepDropZoneEl.getBoundingClientRect()
    const orbRect = this.els.energyOrb.getBoundingClientRect()
    const pad = 16
    const inZone =
      x >= zRect.left - pad &&
      x <= zRect.right + pad &&
      y >= zRect.top - pad &&
      y <= zRect.bottom + pad
    const inOrb =
      x >= orbRect.left - pad &&
      x <= orbRect.right + pad &&
      y >= orbRect.top - pad &&
      y <= orbRect.bottom + pad
    return inZone || inOrb
  }

  private onCardPointerMove(e: PointerEvent) {
    if (!this.dragCard || !this.dragCardEl) return
    const dist = Math.hypot(e.clientX - this.dragStart.x, e.clientY - this.dragStart.y)
    if (!this.dragMoved && dist < 10) return

    this.clearLongPress()
    this.dragMoved = true
    this.startDragVisual(this.dragCard, this.dragCardEl, e.clientX, e.clientY)
    this.positionDragClone(e.clientX, e.clientY)

    const engine = this.engineRef()
    if (this.dragCardKeepable) {
      const kCost = engine.getKeepCost(this.currentViewSide)
      this.keepDropZoneEl.textContent = `🔒 DROP TO KEEP (${kCost} Frag)`
      this.keepDropZoneEl.classList.remove('hidden')
      const overKeep = this.isOverKeepDropZone(e.clientX, e.clientY)
      this.keepDropZoneEl.classList.toggle('is-hover', overKeep)
      if (overKeep) {
        this.arrow.stop()
        this.stageRef().highlightTargets(new Set())
        this.stageRef().highlightSummonSlots(null)
        this.stageRef().setArenaCastHighlight(false)
        return
      }
    }

    if (!this.dragCardPlayable) {
      return
    }

    const handTop = this.els.handBar.getBoundingClientRect().top
    const aboveHand = e.clientY < handTop - 14
    const stage = this.stageRef()
    const isSingleTarget =
      this.dragCard.def.targetType === 'enemy' ||
      this.dragCard.def.targetType === 'enemy_backdoor' ||
      this.dragCard.def.targetType === 'ally' ||
      this.dragCard.def.targetType === 'any'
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
        this.arrow.update(e.clientX, e.clientY - 24, false)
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
      this.arrow.update(e.clientX, e.clientY - 24, false)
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
      const now = Date.now()
      const isDoubleTapCurse =
        (card.def.id === 'curse-goo' || card.def.id === 'curse-blackmail') &&
        this.dragCardPlayable &&
        this.lastTapCardUid === card.uid &&
        now - this.lastTapAt < 420
      this.lastTapCardUid = card.uid
      this.lastTapAt = now
      if (isDoubleTapCurse) {
        this.lastTapCardUid = null
        this.onCastCard?.(card.uid)
        return
      }
      this.openInspect(card)
      return
    }

    if (this.dragCardKeepable && this.isOverKeepDropZone(e.clientX, e.clientY)) {
      this.cancelDrag()
      this.onKeepCard?.(card.uid)
      return
    }

    if (!this.dragCardPlayable) {
      this.cancelDrag()
      return
    }

    const handTop = this.els.handBar.getBoundingClientRect().top
    const aboveHand = e.clientY < handTop - 14
    const stage = this.stageRef()
    const engine = this.engineRef()
    const isSingleTarget =
      card.def.targetType === 'enemy' ||
      card.def.targetType === 'enemy_backdoor' ||
      card.def.targetType === 'ally' ||
      card.def.targetType === 'any'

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
      } else if (
        card.def.id === 'curse-goo' ||
        card.def.id === 'curse-blackmail' ||
        card.def.targetType === 'arena' ||
        card.def.targetType === 'none'
      ) {
        if (engine.canPlayCard(this.currentViewSide, card.uid)) {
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
    this.clearLongPress()
    this.arrow.stop()
    this.stageRef().highlightTargets(new Set())
    this.stageRef().highlightSummonSlots(null)
    this.stageRef().setArenaCastHighlight(false)
    this.dragClone?.remove()
    this.dragClone = null
    this.dragCardEl?.classList.remove('is-dragging-source')
    this.dragCardEl = null
    this.dragCard = null
    this.dragCardPlayable = false
    this.dragCardKeepable = false
    this.dragMoved = false
    this.keepDropZoneEl.classList.add('hidden')
    this.keepDropZoneEl.classList.remove('is-hover')
  }
}
