import { AXIE_CLASSES, type BattleEngine, type CardInstance, type TeamSide } from '../engine'
import type { GameMode } from '../net'
import { BGM_TRACKS, type LayerMode } from '../renderer'

export type HudElements = {
  pixiHost: HTMLElement
  overlayCanvas: HTMLCanvasElement
  bgImg: HTMLImageElement
  handBar: HTMLElement
  endTurnBtn: HTMLButtonElement
  layerSelect: HTMLSelectElement
  bgSelect: HTMLSelectElement
  bgmSelect: HTMLSelectElement
  bgmToggleBtn: HTMLButtonElement
  arenaCycleBtn: HTMLButtonElement
  bossBtn: HTMLButtonElement
  muteCheckbox: HTMLInputElement
  energyOrb: HTMLElement
  burstPips: HTMLElement
  burstPill: HTMLElement
  turnPill: HTMLElement
  bloodmoonBanner: HTMLElement
  bloodmoonPill: HTMLElement
  drawBtn: HTMLButtonElement
  discardBtn: HTMLButtonElement
  banishBtn: HTMLButtonElement
  unitsPanel: HTMLElement
  logBox: HTMLElement
  resultOverlay: HTMLElement
  resultBannerHost: HTMLElement
  resultTitle: HTMLElement
  resultSubtitle: HTMLElement
  resultReward: HTMLElement
  rematchBtn: HTMLButtonElement
  pileModal: HTMLElement
  pileModalTitle: HTMLElement
  pileModalList: HTMLElement
  pileModalClose: HTMLButtonElement
  modeSoloBtn: HTMLButtonElement
  modePassBtn: HTMLButtonElement
  modeLanBtn: HTMLButtonElement
  modeBadge: HTMLElement
  handoffOverlay: HTMLElement
  handoffTitle: HTMLElement
  handoffReadyBtn: HTMLButtonElement
  labTabRoot: HTMLElement
  teamsTabRoot: HTMLElement
  gachaTabRoot: HTMLElement
}

export const ARENA_BACKGROUNDS = [
  { label: 'Stage 1 · Sunlit Meadow', file: 'stages/stage_01.webp' },
  { label: 'Stage 2 · Emerald Forest', file: 'stages/stage_02.webp' },
  { label: 'Stage 3 · Tidepool Reef', file: 'stages/stage_03.webp' },
  { label: 'Stage 4 · Autumn Shrine', file: 'stages/stage_04.webp' },
  { label: 'Stage 5 · Lava Caldera', file: 'stages/stage_05.webp' },
  { label: 'Stage 6 · Crystal Cavern', file: 'stages/stage_06.webp' },
  { label: 'Stage 7 · Sky Sanctuary', file: 'stages/stage_07.webp' },
  { label: 'Stage 8 · Moonlit Sakura', file: 'stages/stage_08.webp' },
  { label: 'Stage 9 · Frostpeak Ridge', file: 'stages/stage_09.webp' },
  { label: 'Stage 10 · Crimson Eclipse', file: 'stages/stage_10.webp' },
  { label: 'Aquatic Arena', file: 'class/bg-aquatic.jpg' },
  { label: 'Beast Arena', file: 'class/bg-beast.jpg' },
  { label: 'Bird Arena', file: 'class/bg-bird.jpg' },
  { label: 'Bug Arena', file: 'class/bg-bug.jpg' },
  { label: 'Plant Arena', file: 'class/bg-plant.jpg' },
  { label: 'Reptile Arena', file: 'class/bg-reptile.jpg' },
  { label: 'Mech Arena', file: 'class/bg-mech.jpg' },
  { label: 'Dawn Arena', file: 'class/bg-dawn.jpg' },
  { label: 'Dusk Arena', file: 'class/bg-dusk.jpg' },
  { label: 'Autumn 24', file: 'events/autumn24/autumn24_bg.png' },
  { label: 'Halloween 24', file: 'events/halloween24/halloween24_bg.png' },
  { label: 'Lunar New Year', file: 'events/lunar/BG_BattleScene_back.png' },
  { label: 'Summer Ranked', file: 'events/summer24-rank/rank-bg.png' },
]

export class StageHud {
  readonly els: HudElements
  onCardClick?: (cardUid: string, cardEl: HTMLElement) => void

  constructor(private root: HTMLElement) {
    this.root.innerHTML = `
      <header class="topbar">
        <div class="brand">
          <span id="mode-badge" class="brand-badge">Solo vs AI</span>
          <h1>Axie Infinity: Origins — Vibeathon Edition</h1>
        </div>
        <div class="mode-switcher" role="group" aria-label="Game Mode">
          <button id="mode-solo-btn" type="button" class="mode-btn is-active">Solo vs AI</button>
          <button id="mode-pass-btn" type="button" class="mode-btn">Pass &amp; Play (2P)</button>
          <button id="mode-lan-btn" type="button" class="mode-btn">LAN P2P</button>
        </div>
        <nav class="tabs">
          <button type="button" class="tab-btn is-active" data-tab="battle">Battle Arena</button>
          <button type="button" class="tab-btn" data-tab="lab">Creature Lab</button>
          <button type="button" class="tab-btn" data-tab="teams">Teams &amp; Roster</button>
          <button type="button" class="tab-btn" data-tab="gacha">Offline Gacha</button>
        </nav>
      </header>

      <main id="tab-battle" class="main-shell">
        <section class="stage-col">
          <div class="arena-card">
            <img id="arena-bg" class="arena-bg" src="/assets/backgrounds/stages/stage_01.webp" alt="Origins Arena" />
            <div id="pixi-host" class="arena-layer"></div>
            <canvas id="vfx-overlay" class="arena-layer arena-overlay"></canvas>

            <div id="bloodmoon-banner" class="bloodmoon-banner hidden">
              BLOODMOON CURSE ACTIVE — All Axies lose HP every turn!
            </div>

            <div class="hud-overlay-top">
              <div class="top-pills">
                <span id="turn-pill" class="pill">Turn 1 · Your Turn</span>
                <span id="bloodmoon-pill" class="pill">Bloodmoon T10</span>
              </div>
              <div class="burst-wrap">
                <span id="burst-pill" class="pill">Burst 0/5 (Lv 0)</span>
              </div>
            </div>

            <div class="hud-overlay-bottom">
              <div class="energy-cluster">
                <div id="energy-orb" class="energy-orb">1/1<small>Energy</small></div>
                <div id="burst-pips" class="burst-pips" title="Energy Burst (5 fragments = +1 Energy & Draw 1)">
                  <span class="burst-pip"></span>
                  <span class="burst-pip"></span>
                  <span class="burst-pip"></span>
                  <span class="burst-pip"></span>
                  <span class="burst-pip"></span>
                </div>
              </div>
              <div class="piles-bar">
                <button id="draw-btn" type="button" class="pile-btn">Draw 13</button>
                <button id="discard-btn" type="button" class="pile-btn">Discard 0</button>
                <button id="banish-btn" type="button" class="pile-btn">Banish 0</button>
                <button id="end-turn-btn" type="button" class="btn-end-turn">End Turn</button>
              </div>
            </div>

            <div id="handoff-overlay" class="handoff-overlay hidden">
              <div class="handoff-card">
                <h2 id="handoff-title">Pass device to Player 2</h2>
                <p>Active hand &amp; Secret traps are hidden for privacy.</p>
                <button id="handoff-ready-btn" type="button" class="btn-primary">Tap Ready</button>
              </div>
            </div>

            <div id="result-overlay" class="result-overlay hidden">
              <div class="result-card">
                <div id="result-banner-host" class="result-banner-host"></div>
                <h2 id="result-title">VICTORY!</h2>
                <p id="result-subtitle">All enemy Axies defeated.</p>
                <p id="result-reward" class="result-reward"></p>
                <button id="rematch-btn" type="button" class="btn-primary">Rematch</button>
              </div>
            </div>
          </div>

          <div id="hand-bar" class="hand-bar"></div>
        </section>

        <aside class="sidebar">
          <div class="mini-controls">
            <label>
              Arena
              <select id="bg-select">
                ${ARENA_BACKGROUNDS.map((b) => `<option value="${b.file}">${b.label}</option>`).join('')}
              </select>
            </label>
            <button id="arena-cycle-btn" type="button" class="mini-btn" title="Cycle Arena">Next Arena</button>
            <label>
              VFX
              <select id="layer-select">
                <option value="dom">DOM Additive</option>
                <option value="pixi">Pixi ADD</option>
              </select>
            </label>
            <label>
              BGM
              <select id="bgm-select">
                ${BGM_TRACKS.map((t) => `<option value="${t.id}">${t.label}</option>`).join('')}
              </select>
            </label>
            <button id="bgm-toggle-btn" type="button" class="mini-btn">BGM: Off</button>
            <button id="boss-btn" type="button" class="mini-btn is-boss">Chimera Boss</button>
            <label class="mute-lbl">
              <input id="mute-box" type="checkbox" /> Mute SFX
            </label>
          </div>

          <h2>3v3 Combatants</h2>
          <div id="units-panel" class="unit-list"></div>

          <h2>Combat Log</h2>
          <div id="log-box" class="log-box"></div>
        </aside>
      </main>

      <section id="tab-lab" class="tab-panel hidden"></section>

      <section id="tab-teams" class="tab-panel hidden"></section>

      <section id="tab-gacha" class="tab-panel hidden"></section>

      <div id="pile-modal" class="pile-modal hidden">
        <div class="pile-modal-card">
          <div class="pile-modal-head">
            <h3 id="pile-modal-title">Pile</h3>
            <button id="pile-modal-close" type="button">Close</button>
          </div>
          <div id="pile-modal-list" class="pile-modal-list"></div>
        </div>
      </div>
    `

    this.els = {
      pixiHost: this.q('#pixi-host'),
      overlayCanvas: this.q('#vfx-overlay'),
      bgImg: this.q('#arena-bg'),
      handBar: this.q('#hand-bar'),
      endTurnBtn: this.q('#end-turn-btn'),
      layerSelect: this.q('#layer-select'),
      bgSelect: this.q('#bg-select'),
      bgmSelect: this.q('#bgm-select'),
      bgmToggleBtn: this.q('#bgm-toggle-btn'),
      arenaCycleBtn: this.q('#arena-cycle-btn'),
      bossBtn: this.q('#boss-btn'),
      muteCheckbox: this.q('#mute-box'),
      energyOrb: this.q('#energy-orb'),
      burstPips: this.q('#burst-pips'),
      burstPill: this.q('#burst-pill'),
      turnPill: this.q('#turn-pill'),
      bloodmoonBanner: this.q('#bloodmoon-banner'),
      bloodmoonPill: this.q('#bloodmoon-pill'),
      drawBtn: this.q('#draw-btn'),
      discardBtn: this.q('#discard-btn'),
      banishBtn: this.q('#banish-btn'),
      unitsPanel: this.q('#units-panel'),
      logBox: this.q('#log-box'),
      resultOverlay: this.q('#result-overlay'),
      resultBannerHost: this.q('#result-banner-host'),
      resultTitle: this.q('#result-title'),
      resultSubtitle: this.q('#result-subtitle'),
      resultReward: this.q('#result-reward'),
      rematchBtn: this.q('#rematch-btn'),
      pileModal: this.q('#pile-modal'),
      pileModalTitle: this.q('#pile-modal-title'),
      pileModalList: this.q('#pile-modal-list'),
      pileModalClose: this.q('#pile-modal-close'),
      modeSoloBtn: this.q('#mode-solo-btn'),
      modePassBtn: this.q('#mode-pass-btn'),
      modeLanBtn: this.q('#mode-lan-btn'),
      modeBadge: this.q('#mode-badge'),
      handoffOverlay: this.q('#handoff-overlay'),
      handoffTitle: this.q('#handoff-title'),
      handoffReadyBtn: this.q('#handoff-ready-btn'),
      labTabRoot: this.q('#tab-lab'),
      teamsTabRoot: this.q('#tab-teams'),
      gachaTabRoot: this.q('#tab-gacha'),
    }

    this.wireTabs()
    this.els.pileModalClose.addEventListener('click', () => {
      this.els.pileModal.classList.add('hidden')
    })
  }

  private q<T extends HTMLElement>(selector: string): T {
    const el = this.root.querySelector<T>(selector)
    if (!el) throw new Error(`Missing HUD element: ${selector}`)
    return el
  }

  switchTab(target: 'battle' | 'lab' | 'teams' | 'gacha') {
    const buttons = Array.from(this.root.querySelectorAll<HTMLButtonElement>('.tab-btn'))
    const panels: Record<string, HTMLElement> = {
      battle: this.q('#tab-battle'),
      lab: this.q('#tab-lab'),
      teams: this.q('#tab-teams'),
      gacha: this.q('#tab-gacha'),
    }
    buttons.forEach((b) => b.classList.toggle('is-active', b.dataset.tab === target))
    Object.entries(panels).forEach(([key, el]) => {
      el.classList.toggle('hidden', key !== target)
    })
  }

  private wireTabs() {
    const buttons = Array.from(this.root.querySelectorAll<HTMLButtonElement>('.tab-btn'))
    buttons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = (btn.dataset.tab || 'battle') as 'battle' | 'lab' | 'teams' | 'gacha'
        this.switchTab(target)
      })
    })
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

  setModeUI(mode: GameMode, lanLabel?: string) {
    this.els.modeSoloBtn.classList.toggle('is-active', mode === 'solo-ai')
    this.els.modePassBtn.classList.toggle('is-active', mode === 'pass-and-play')
    this.els.modeLanBtn.classList.toggle('is-active', mode === 'lan-p2p')
    this.els.modeBadge.textContent =
      mode === 'solo-ai'
        ? 'Solo vs AI'
        : mode === 'pass-and-play'
          ? 'Pass & Play (2P)'
          : lanLabel || 'LAN P2P'
  }

  showHandoff(nextSide: TeamSide | null) {
    if (!nextSide) {
      this.els.handoffOverlay.classList.add('hidden')
      return
    }
    this.els.handoffTitle.textContent = `Pass device to ${nextSide === 'player' ? 'Player 1' : 'Player 2'}`
    this.els.handoffOverlay.classList.remove('hidden')
  }

  syncEngineState(
    engine: BattleEngine,
    selectedCardUid: string | null,
    busy = false,
    viewSide: TeamSide = 'player',
    options: { hideHand?: boolean; canAct?: boolean } = {},
  ) {
    const s = engine.state
    const isP1View = viewSide === 'player'
    const energy = isP1View ? s.playerEnergy : s.enemyEnergy
    const maxEnergy = isP1View ? s.playerMaxEnergy : s.enemyMaxEnergy
    const burst = isP1View ? s.playerBurst : s.enemyBurst
    const deck = isP1View ? s.playerDeck : s.enemyDeck

    this.els.energyOrb.innerHTML = `${energy}/${maxEnergy}<small>Energy</small>`
    this.els.burstPill.textContent = `Burst ${burst.fragments}/${burst.maxFragments} (Lv ${burst.level})`
    const pips = Array.from(this.els.burstPips.querySelectorAll('.burst-pip'))
    pips.forEach((pip, idx) => {
      pip.classList.toggle('is-lit', idx < burst.fragments)
    })

    const canAct = options.canAct ?? (s.activeTeam === viewSide && !s.winner)
    const phaseLabel =
      s.winner
        ? s.winner === 'player'
          ? 'Player 1 Wins'
          : 'Player 2 Wins'
        : s.activeTeam === 'player'
          ? 'Player 1 Turn'
          : 'Player 2 Turn'
    this.els.turnPill.textContent = `Turn ${s.turn} · ${phaseLabel}`

    this.els.bloodmoonBanner.classList.toggle('hidden', !s.bloodmoon.active)
    this.els.bloodmoonBanner.textContent = `BLOODMOON CURSE ACTIVE (Turn ${s.turn}) — -${s.bloodmoon.damagePerTurn}% Max HP to all Axies!`
    this.els.bloodmoonPill.textContent = s.bloodmoon.active
      ? `BLOODMOON -${s.bloodmoon.damagePerTurn}% HP`
      : `Bloodmoon T${s.bloodmoon.startsAtTurn}`
    this.els.bloodmoonPill.classList.toggle('is-danger', s.bloodmoon.active)

    this.els.drawBtn.innerHTML = `<img class="pile-ico" src="/pve-ui/InBattle/card.png" alt="" /> Draw ${deck.drawPile.length}`
    this.els.discardBtn.innerHTML = `<img class="pile-ico" src="/pve-ui/InBattle/discarded_card.png" alt="" /> Discard ${deck.discardPile.length}`
    this.els.banishBtn.innerHTML = `<img class="pile-ico" src="/pve-ui/InBattle/banish.png" alt="" /> Banish ${deck.banishPile.length}`

    this.els.endTurnBtn.disabled = busy || !canAct || !!options.hideHand || !!s.winner

    if (s.winner) {
      this.els.resultOverlay.classList.remove('hidden')
      this.els.resultTitle.textContent = s.winner === viewSide ? 'VICTORY!' : 'DEFEAT'
      this.els.resultSubtitle.textContent = `${s.winner === 'player' ? 'Player 1' : 'Player 2'} won in ${s.turn} turns!`
    } else {
      this.els.resultOverlay.classList.add('hidden')
    }

    const allUnits = [...s.playerTeam, ...s.enemyTeam]
    this.els.unitsPanel.innerHTML = allUnits
      .map(
        (u) => `
        <div class="unit-row ${u.hp <= 0 ? 'is-ko' : ''}">
          <span><strong>${u.team === 'player' ? 'P' : 'E'}${u.slot + 1}</strong> ${u.name} (${u.axieClass})</span>
          <span>${u.hp > 0 ? `HP ${u.hp}/${u.maxHp}` : 'KO'}${u.shield > 0 ? ` · 🛡️${u.shield}` : ''}</span>
        </div>
      `,
      )
      .join('')

    if (options.hideHand) {
      this.els.handBar.innerHTML = '<div class="hand-hidden-msg">Hand hidden during device handoff…</div>'
    } else {
      this.renderHand(engine, viewSide, selectedCardUid, busy || !canAct)
    }
  }

  private renderHand(
    engine: BattleEngine,
    viewSide: TeamSide,
    selectedCardUid: string | null,
    locked: boolean,
  ) {
    const hand = viewSide === 'player' ? engine.state.playerDeck.hand : engine.state.enemyDeck.hand
    this.els.handBar.innerHTML = ''

    for (const card of hand) {
      const playable = !locked && engine.canPlayCard(viewSide, card.uid)
      const isSelected = selectedCardUid === card.uid
      const color = AXIE_CLASSES[card.def.axieClass]?.color ?? '#38bdf8'

      const btn = document.createElement('button')
      btn.type = 'button'
      btn.className = `card-tile${isSelected ? ' is-selected' : ''}${playable ? '' : ' is-disabled'}`
      btn.style.setProperty('--card-accent', color)
      btn.dataset.uid = card.uid

      const stats: string[] = []
      if (card.def.damage > 0) stats.push(`⚔️${card.def.damage}`)
      if (card.def.shield > 0) stats.push(`🛡️${card.def.shield}`)
      if (card.def.heal > 0) stats.push(`💚${card.def.heal}`)

      const tagsHtml = card.def.tags
        .map((t) => `<span class="card-tag">${t}</span>`)
        .join('')

      btn.innerHTML = `
        <div class="card-head">
          <span class="card-cost">${card.def.cost}</span>
          <span class="card-slot">${card.def.partSlot}</span>
          <span class="card-class">${card.def.axieClass}</span>
        </div>
        <div class="card-art-wrap">
          <img class="card-art" src="${card.def.artUrl}" alt="${card.def.name}" loading="lazy" />
        </div>
        <div class="card-name">${card.def.name}</div>
        <div class="card-stats">${stats.join(' ') || 'Skill'}</div>
        ${tagsHtml ? `<div class="card-tags">${tagsHtml}</div>` : ''}
        <div class="card-desc">${card.def.description}</div>
      `

      btn.addEventListener('click', () => {
        if (!playable) return
        this.onCardClick?.(card.uid, btn)
      })
      this.els.handBar.appendChild(btn)
    }
  }

  getSelectedLayer(): LayerMode {
    return this.els.layerSelect.value === 'pixi' ? 'pixi' : 'dom'
  }

  appendLog(line: string) {
    const row = document.createElement('div')
    row.textContent = `[${new Date().toLocaleTimeString()}] ${line}`
    this.els.logBox.prepend(row)
  }
}
