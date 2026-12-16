import { Application, Graphics } from 'pixi.js'
import type { Spine } from 'pixi-spine'
import { assetUrl } from '../loader/AssetLoader'
import {
  CHARMS_CATALOG,
  RUNES_CATALOG,
  getRankedFloorReward,
  getRankedTier,
  type AxieUnit,
  type BattleRuleset,
  type RankedTowerStore,
  type RosterStore,
} from '../engine'
import { getUpcomingTowerRuneUnlocks } from '../systems'
import type { GachaStore } from '../meta'
import type { GameMode } from '../net'
import { BGM_TRACKS, createAxieSpineFromCombo, createStarterDisplay, IDLE, playAnim } from '../renderer'
import { ARENA_BACKGROUNDS } from './stageHud'
import { GameIcon } from './gamePrimitives'

export class LobbyView {
  private app: Application
  private pedestalHost: HTMLElement
  private shadow = new Graphics()
  private spines: Spine[] = []
  private teamLoadToken = 0
  private resizeObserver?: ResizeObserver

  private shardsEl!: HTMLElement
  private ticketsEl!: HTMLElement
  private modeBadgeEl!: HTMLElement
  private codexModal!: HTMLElement
  private codexList!: HTMLElement
  private playModal!: HTMLElement
  private settingsModal!: HTMLElement
  private selectedArenaFile = ARENA_BACKGROUNDS[0].file
  private selectedRuleset: BattleRuleset = 'origins'
  private selectedArenaIdx = 0
  private selectedBgmIdx = 0
  private playFormationSwapIdx: 0 | 1 | 2 | null = null

  onPlay?: (arenaFile?: string, ruleset?: BattleRuleset) => void
  onStartRanked?: (floor: number, arenaFile?: string, ruleset?: BattleRuleset) => void
  onBoss?: () => void
  onOpenAdventure?: () => void
  onOpenLab?: () => void
  onOpenTeams?: () => void
  onOpenGacha?: () => void
  onOpenSanctuary?: () => void
  onOpenShop?: () => void
  onOpenProfiles?: () => void
  onSaveGame?: () => { ok: boolean; message: string }
  onSelectMode?: (mode: GameMode) => void
  onAudioSettings?: (opts: { bgmEnabled?: boolean; bgmTrack?: string; bgmVol?: number; sfxVol?: number; sfxMuted?: boolean }) => void
  onSandboxCode?: (code: string) => { ok: boolean; enabled: boolean }
  isSandbox?: () => boolean = () => false

  constructor(
    private root: HTMLElement,
    private roster: RosterStore,
    private gacha: GachaStore,
    private ranked?: RankedTowerStore,
  ) {
    this.root.innerHTML = this.template()
    this.pedestalHost = this.q('#lobby-pixi-host')
    this.app = new Application({
      resizeTo: this.pedestalHost,
      backgroundAlpha: 0,
      antialias: true,
      resolution: Math.min(2, window.devicePixelRatio || 1),
      autoDensity: true,
    })
    this.pedestalHost.appendChild(this.app.view as HTMLCanvasElement)
    this.app.stage.addChild(this.shadow)
    this.app.renderer.on('resize', () => this.layoutTeam())
    this.resizeObserver = new ResizeObserver(() => this.resizeNow())
    this.resizeObserver.observe(this.pedestalHost)

    this.bind()
    this.refreshResources()
    void this.refreshTeam()
  }

  private q<T extends HTMLElement>(sel: string): T {
    const el = this.root.querySelector<T>(sel)
    if (!el) throw new Error(`Missing LobbyView element: ${sel}`)
    return el
  }

  private template(): string {
    const curArena = ARENA_BACKGROUNDS[this.selectedArenaIdx] ?? ARENA_BACKGROUNDS[0]
    const curBgm = BGM_TRACKS[this.selectedBgmIdx] ?? BGM_TRACKS[0]
    return `
      <div class="lobby-screen">
        <img class="lobby-bg" src="${assetUrl('/backgrounds/stages/stage_01.webp')}" alt="Lunacia Meadow" />
        <div id="lobby-pixi-host" class="lobby-pixi-host"></div>

        <header class="lobby-hud-top">
          <div class="lobby-hud-left">
            <button type="button" id="lobby-profile-btn" class="lobby-profile-pill" title="Switch or Create Save Profile">
              ${GameIcon('crown', 18)}
              <div class="lobby-profile-meta">
                <strong id="lobby-profile-name">Profile</strong>
                <small id="lobby-mode-badge">Solo vs AI</small>
              </div>
            </button>
            <span id="lobby-sandbox-badge" class="g-badge g-badge-gold hidden">${GameIcon('gear', 13)}<span>SANDBOX</span></span>
          </div>

          <div class="lobby-hud-right">
            <span id="lobby-shards" class="g-badge">${GameIcon('moonshard', 15)}<span>300</span></span>
            <span id="lobby-tickets" class="g-badge">${GameIcon('ticket', 15)}<span>2</span></span>
            <button type="button" id="lobby-save-btn" class="g-btn g-btn-gold g-btn-sm save-btn-pill" title="Save all Axies &amp; Progress">${GameIcon('save', 15)}</button>
            <button type="button" id="lobby-settings-btn" class="g-btn g-btn-glass g-btn-sm" title="Audio &amp; Settings">${GameIcon('gear', 15)}</button>
          </div>
        </header>

        <nav class="lobby-side-rail" aria-label="Quick Menu">
          <button type="button" class="lobby-rail-item" id="lobby-btn-shop">
            <div class="lobby-rail-circle">${GameIcon('shop', 20)}</div>
            <span>Shop</span>
          </button>
          <button type="button" class="lobby-rail-item" id="lobby-btn-codex">
            <div class="lobby-rail-circle">${GameIcon('book', 20)}</div>
            <span>Codex</span>
          </button>
          <button type="button" class="lobby-rail-item" id="lobby-btn-sanctuary">
            <div class="lobby-rail-circle">${GameIcon('leaf', 20)}</div>
            <span>Sanctuary</span>
          </button>
          <button type="button" class="lobby-rail-item" id="lobby-btn-gacha">
            <div class="lobby-rail-circle">${GameIcon('egg', 20)}</div>
            <span>Summon</span>
          </button>
        </nav>

        <footer class="lobby-bottom-dock">
          <div class="lobby-nav-group">
            <button type="button" class="g-btn g-btn-wood" id="lobby-btn-teams">${GameIcon('teams', 16)}<span>Teams</span></button>
            <button type="button" class="g-btn g-btn-wood" id="lobby-btn-lab">${GameIcon('lab', 16)}<span>Lab</span></button>
            <button type="button" class="g-btn g-btn-wood" id="lobby-btn-adventure">${GameIcon('map', 16)}<span>Adventure</span></button>
          </div>

          <div class="lobby-play-cluster">
            <div class="lobby-mode-pills">
              <button type="button" class="wood-pill is-active" data-mode="solo-ai">Solo</button>
              <button type="button" class="wood-pill" data-mode="pass-and-play">2P</button>
              <button type="button" class="wood-pill" data-mode="lan-p2p">LAN</button>
            </div>
            <button type="button" id="lobby-boss-btn" class="g-btn g-btn-danger">${GameIcon('skull', 16)}<span>Boss</span></button>
            <button type="button" id="lobby-play-btn" class="g-btn g-btn-primary lobby-play-cta">${GameIcon('play', 20)}<span>PLAY</span></button>
          </div>
        </footer>

        <div id="codex-modal" class="pile-modal hidden">
          <div class="wood-modal-card">
            <div class="pile-modal-head">
              <h3>Maxed Runes (24) &amp; Charms (24) Codex</h3>
              <button id="codex-close-btn" type="button" class="wood-pill">Close</button>
            </div>
            <div class="codex-tabs">
              <button type="button" class="wood-pill is-active" data-codex="runes">Runes (24)</button>
              <button type="button" class="wood-pill" data-codex="charms">Charms (24)</button>
            </div>
            <div id="codex-list" class="codex-list"></div>
          </div>
        </div>
        <div id="play-modal" class="pile-modal hidden">
          <div class="wood-modal-card">
            <div class="pile-modal-head">
              <h3>Select Arena &amp; Launch</h3>
              <button id="play-modal-close" type="button" class="wood-pill">Close</button>
            </div>
            <div class="settings-row">
              <span>Battle Ruleset</span>
              <div class="ruleset-toggle" role="group" aria-label="Battle Ruleset">
                <button type="button" class="wood-pill is-active" data-ruleset="origins">Origins Mode</button>
                <button type="button" class="wood-pill" data-ruleset="classic">Classic Mode</button>
              </div>
            </div>
            <small id="play-ruleset-hint" class="ruleset-hint">
              Origins: Front/Mid/Back targeting, Backdoor Snipe &amp; Official Summons (Trunk, Mavis, Clover, Robin).
            </small>
            <div class="play-formation-block">
              <div class="play-formation-head">
                <span>Squad Formation (Front → Back)</span>
                <small>Tap or ◀▶ to reorder</small>
              </div>
              <div id="play-formation-list" class="play-formation-list"></div>
            </div>
            <div class="play-arena-carousel">
              <button type="button" id="play-arena-prev" class="g-btn g-btn-wood g-btn-sm">${GameIcon('chevron-left', 15)}</button>
              <strong id="play-arena-label">${curArena.label}</strong>
              <button type="button" id="play-arena-next" class="g-btn g-btn-wood g-btn-sm">${GameIcon('chevron-right', 15)}</button>
            </div>
            <img id="play-arena-preview" class="play-arena-preview" src="${assetUrl(`/backgrounds/${curArena.file}`)}" alt="Arena Preview" />
            <div class="ranked-climb-box">
              <div class="ranked-climb-head">
                <strong>${GameIcon('trophy', 15)} Ranked Climb (100 Floors)</strong>
                <span id="ranked-tier-badge" class="ranked-tier-pill">Boar · F1</span>
              </div>
              <small id="ranked-meta-text">Best: F1 · Reward: +30</small>
              <div id="ranked-rune-milestones" class="ranked-rune-milestones"></div>
              <div class="ranked-climb-row">
                <div id="ranked-sandbox-jump" class="pedestal-order-btns hidden">
                  <input id="ranked-jump-input" type="number" min="1" max="100" value="1" style="width:62px" />
                  <button type="button" id="ranked-jump-btn" class="wood-pill">Jump</button>
                </div>
                <button id="play-ranked-btn" type="button" class="glossy-btn is-play">Fight Floor</button>
              </div>
            </div>
            <div class="play-modal-actions">
              <button id="play-adventure-btn" type="button" class="wood-pill">${GameIcon('map', 14)} PvE Adventure</button>
              <button id="play-start-btn" type="button" class="glossy-btn is-play">Start Battle</button>
            </div>
          </div>
        </div>

        <div id="settings-modal" class="pile-modal hidden">
          <div class="wood-modal-card">
            <div class="pile-modal-head">
              <h3>Audio &amp; Settings</h3>
              <button id="settings-close-btn" type="button" class="wood-pill">Close</button>
            </div>
            <label class="settings-row">
              <span>Background Music (BGM)</span>
              <input id="set-bgm-on" type="checkbox" />
            </label>
            <div class="settings-row">
              <span>BGM Track</span>
              <div class="pedestal-order-btns">
                <button type="button" id="set-bgm-prev" class="g-btn g-btn-wood g-btn-sm">${GameIcon('chevron-left', 14)}</button>
                <strong id="set-bgm-label" style="min-width:110px;text-align:center;font-size:12px">${curBgm.label}</strong>
                <button type="button" id="set-bgm-next" class="g-btn g-btn-wood g-btn-sm">${GameIcon('chevron-right', 14)}</button>
              </div>
            </div>
            <label class="settings-row">
              <span>BGM Volume</span>
              <input id="set-bgm-vol" type="range" min="0" max="1" step="0.05" value="0.35" />
            </label>
            <label class="settings-row">
              <span>Mute SFX</span>
              <input id="set-sfx-mute" type="checkbox" />
            </label>
            <label class="settings-row">
              <span>SFX Volume</span>
              <input id="set-sfx-vol" type="range" min="0" max="1" step="0.05" value="0.75" />
            </label>
            <div class="settings-row">
              <span>Developer / Sandbox</span>
              <button type="button" id="set-sandbox-toggle" class="wood-pill">Enter Code</button>
            </div>
            <div id="set-sandbox-drawer" class="settings-row hidden">
              <input id="set-sandbox-code" type="text" placeholder="Enter code…" style="width:110px" />
              <button type="button" id="set-sandbox-apply" class="wood-pill">Apply</button>
            </div>
            <small id="set-sandbox-status" class="ruleset-hint"></small>
          </div>
        </div>
      </div>
    `
  }

  private bind() {
    this.shardsEl = this.q('#lobby-shards')
    this.ticketsEl = this.q('#lobby-tickets')
    this.modeBadgeEl = this.q('#lobby-mode-badge')
    this.codexModal = this.q('#codex-modal')
    this.codexList = this.q('#codex-list')
    this.playModal = this.q('#play-modal')
    this.settingsModal = this.q('#settings-modal')

    const arenaPreview = this.q<HTMLImageElement>('#play-arena-preview')
    const arenaLabel = this.q('#play-arena-label')
    const stepArena = (delta: -1 | 1) => {
      this.selectedArenaIdx = (this.selectedArenaIdx + delta + ARENA_BACKGROUNDS.length) % ARENA_BACKGROUNDS.length
      const item = ARENA_BACKGROUNDS[this.selectedArenaIdx]
      this.selectedArenaFile = item.file
      arenaLabel.textContent = item.label
      arenaPreview.src = assetUrl(`/backgrounds/${item.file}`)
    }
    this.q('#play-arena-prev').addEventListener('click', () => stepArena(-1))
    this.q('#play-arena-next').addEventListener('click', () => stepArena(1))

    this.q('#lobby-play-btn').addEventListener('click', () => {
      this.playFormationSwapIdx = null
      this.renderPlayFormation()
      this.renderRankedBox()
      this.playModal.classList.remove('hidden')
    })
    this.q('#ranked-jump-btn').addEventListener('click', () => {
      if (!this.ranked || !this.isSandbox?.()) return
      const v = Number(this.q<HTMLInputElement>('#ranked-jump-input').value)
      this.ranked.setCurrentFloor(v)
      this.renderRankedBox()
    })
    this.q('#play-ranked-btn').addEventListener('click', () => {
      const floor = this.ranked?.state.currentFloor ?? 1
      this.playModal.classList.add('hidden')
      this.onStartRanked?.(floor, this.selectedArenaFile, this.selectedRuleset)
    })
    this.q('#play-modal-close').addEventListener('click', () => {
      this.playModal.classList.add('hidden')
    })
    this.q('#play-start-btn').addEventListener('click', () => {
      this.playModal.classList.add('hidden')
      this.onPlay?.(this.selectedArenaFile, this.selectedRuleset)
    })

    const rulesetHint = this.q('#play-ruleset-hint')
    this.root.querySelectorAll<HTMLButtonElement>('[data-ruleset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const next = btn.dataset.ruleset === 'classic' ? 'classic' : 'origins'
        this.selectedRuleset = next
        this.root.querySelectorAll<HTMLButtonElement>('[data-ruleset]').forEach((b) =>
          b.classList.toggle('is-active', b === btn),
        )
        rulesetHint.textContent =
          next === 'origins'
            ? 'Origins: Front/Mid/Back targeting, Backdoor Snipe & Official Summons (Trunk, Mavis, Clover, Robin).'
            : 'Classic: Free enemy targeting, no Summon slots.'
      })
    })

    this.q('#lobby-settings-btn').addEventListener('click', () => {
      this.settingsModal.classList.remove('hidden')
    })
    this.q('#settings-close-btn').addEventListener('click', () => {
      this.settingsModal.classList.add('hidden')
    })

    const bgmOn = this.q<HTMLInputElement>('#set-bgm-on')
    const bgmLabel = this.q('#set-bgm-label')
    const bgmVol = this.q<HTMLInputElement>('#set-bgm-vol')
    const sfxMute = this.q<HTMLInputElement>('#set-sfx-mute')
    const sfxVol = this.q<HTMLInputElement>('#set-sfx-vol')

    const stepBgm = (delta: -1 | 1) => {
      this.selectedBgmIdx = (this.selectedBgmIdx + delta + BGM_TRACKS.length) % BGM_TRACKS.length
      const t = BGM_TRACKS[this.selectedBgmIdx]
      bgmLabel.textContent = t.label
      this.onAudioSettings?.({ bgmTrack: t.id })
    }
    this.q('#set-bgm-prev').addEventListener('click', () => stepBgm(-1))
    this.q('#set-bgm-next').addEventListener('click', () => stepBgm(1))

    bgmOn.addEventListener('change', () => this.onAudioSettings?.({ bgmEnabled: bgmOn.checked }))
    bgmVol.addEventListener('input', () => this.onAudioSettings?.({ bgmVol: Number(bgmVol.value) }))
    sfxMute.addEventListener('change', () => this.onAudioSettings?.({ sfxMuted: sfxMute.checked }))
    sfxVol.addEventListener('input', () => this.onAudioSettings?.({ sfxVol: Number(sfxVol.value) }))

    this.q('#set-sandbox-toggle').addEventListener('click', () => {
      this.q('#set-sandbox-drawer').classList.toggle('hidden')
    })

    this.q('#lobby-boss-btn').addEventListener('click', () => this.onBoss?.())
    this.q('#lobby-btn-adventure').addEventListener('click', () => this.onOpenAdventure?.())
    this.q('#play-adventure-btn').addEventListener('click', () => {
      this.playModal.classList.add('hidden')
      this.onOpenAdventure?.()
    })
    this.q('#lobby-btn-lab').addEventListener('click', () => this.onOpenLab?.())
    this.q('#lobby-btn-teams').addEventListener('click', () => this.onOpenTeams?.())
    this.q('#lobby-btn-sanctuary').addEventListener('click', () => this.onOpenSanctuary?.())
    this.q('#lobby-btn-shop').addEventListener('click', () => this.onOpenShop?.())
    this.q('#lobby-btn-gacha').addEventListener('click', () => this.onOpenGacha?.())
    this.q('#lobby-profile-btn').addEventListener('click', () => this.onOpenProfiles?.())
    this.q('#lobby-save-btn').addEventListener('click', () => {
      const btn = this.q<HTMLButtonElement>('#lobby-save-btn')
      this.onSaveGame?.()
      btn.innerHTML = GameIcon('check', 15)
      btn.classList.add('is-saved-flash')
      setTimeout(() => {
        btn.innerHTML = GameIcon('save', 15)
        btn.classList.remove('is-saved-flash')
      }, 1800)
    })

    this.q('#set-sandbox-apply').addEventListener('click', () => {
      const code = this.q<HTMLInputElement>('#set-sandbox-code').value
      const res = this.onSandboxCode?.(code)
      const st = this.q('#set-sandbox-status')
      if (res?.ok) {
        st.textContent = res.enabled
          ? '🛠️ Sandbox Mode ACTIVE (Unlimited resources, Lab Save, All Starters & Presets unlocked).'
          : 'Progression Mode restored.'
      } else {
        st.textContent = 'Invalid code.'
      }
      this.refreshResources()
    })
    this.q('#lobby-btn-codex').addEventListener('click', () => {
      this.renderCodex('runes')
      this.codexModal.classList.remove('hidden')
    })
    this.q('#codex-close-btn').addEventListener('click', () => {
      this.codexModal.classList.add('hidden')
    })

    this.root.querySelectorAll<HTMLButtonElement>('[data-codex]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.root.querySelectorAll('[data-codex]').forEach((b) =>
          b.classList.toggle('is-active', b === btn),
        )
        this.renderCodex(btn.dataset.codex === 'charms' ? 'charms' : 'runes')
      })
    })

    this.root.querySelectorAll<HTMLButtonElement>('[data-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const mode = btn.dataset.mode as GameMode
        this.onSelectMode?.(mode)
      })
    })
  }

  private renderCodex(tab: 'runes' | 'charms') {
    if (tab === 'runes') {
      this.codexList.className = 'codex-tile-grid'
      this.codexList.innerHTML = RUNES_CATALOG.map(
        (r) => `
        <div class="codex-tile is-${r.rarity.toLowerCase()}" title="${r.desc}">
          <span class="codex-tile-cls">${r.cls}</span>
          <strong>${r.name}</strong>
          <small>${r.rarity}${r.uniquePerTeam ? ' · Solo' : ''}</small>
        </div>
      `,
      ).join('')
    } else {
      this.codexList.className = 'codex-tile-grid'
      this.codexList.innerHTML = CHARMS_CATALOG.map(
        (c) => `
        <div class="codex-tile is-rare" title="${c.desc}">
          <span class="codex-tile-cls">${c.cls}</span>
          <strong>${c.name}</strong>
          <small>${c.ppCost} PP · ${c.cardTypes}</small>
        </div>
      `,
      ).join('')
    }
  }

  private renderRankedBox() {
    if (!this.ranked) return
    const cur = this.ranked.state.currentFloor
    const best = this.ranked.state.bestFloor
    const tier = getRankedTier(cur)
    const rew = getRankedFloorReward(cur)
    const badge = this.q('#ranked-tier-badge')
    badge.textContent = `${tier.name} · F${cur}/100`
    badge.style.background = tier.color
    badge.style.color = '#ffffff'
    this.q('#ranked-meta-text').textContent =
      `Best: F${best} · First Clear: +${rew.shards} 🌙${rew.tickets > 0 ? ` +${rew.tickets} 🎫` : ''}`
    const upcomingRunes = getUpcomingTowerRuneUnlocks(cur, 3)
    const milestonesEl = this.q('#ranked-rune-milestones')
    milestonesEl.innerHTML =
      upcomingRunes.length > 0
        ? upcomingRunes
            .map((r) => {
              const fl = r.unlockCondition.type === 'tower' ? r.unlockCondition.floor : 0
              const isNow = fl === cur
              return `<span class="rune-milestone-chip is-${r.rarity.toLowerCase()}${isNow ? ' is-now' : ''}">◆ F${fl}: ${r.name} (${r.cls})</span>`
            })
            .join('')
        : '<span class="rune-milestone-chip is-epic">★ All Tower Runes Cleared!</span>'
    this.q('#play-ranked-btn').textContent = `🏆 Fight Floor ${cur}`
    const jumpWrap = this.q('#ranked-sandbox-jump')
    jumpWrap.classList.toggle('hidden', !this.isSandbox?.())
    this.q<HTMLInputElement>('#ranked-jump-input').value = String(cur)
  }

  private renderPlayFormation() {
    const listEl = this.q('#play-formation-list')
    const { playerTeam } = this.roster.buildBattleTeams()
    const labels = ['Front', 'Mid', 'Back'] as const
    listEl.innerHTML = ([0, 1, 2] as const)
      .map((slot) => {
        const u = playerTeam.find((unit) => unit.slot === slot)
        const picked = this.playFormationSwapIdx === slot
        return `
          <div class="play-form-slot${picked ? ' is-picked' : ''}" data-form-slot="${slot}" draggable="true">
            <div class="play-form-top">
              <strong>${labels[slot]}</strong>
              <div class="pedestal-order-btns">
                ${slot > 0 ? `<button type="button" class="wood-pill slot-swap-btn" data-form-move="${slot}" data-dir="-1">◀</button>` : ''}
                ${slot < 2 ? `<button type="button" class="wood-pill slot-swap-btn" data-form-move="${slot}" data-dir="1">▶</button>` : ''}
              </div>
            </div>
            <span class="play-form-name">${u ? u.name : 'Empty Slot'}</span>
            <small>${u ? `${u.axieClass} · ${u.maxHp} HP` : 'Buy more in Shop'}</small>
          </div>
        `
      })
      .join('')

    listEl.querySelectorAll<HTMLElement>('[data-form-slot]').forEach((card) => {
      card.addEventListener('dragstart', (e) => {
        e.dataTransfer?.setData('text/plain', card.dataset.formSlot ?? '0')
      })
      card.addEventListener('dragover', (e) => e.preventDefault())
      card.addEventListener('drop', (e) => {
        e.preventDefault()
        const from = Number(e.dataTransfer?.getData('text/plain')) as 0 | 1 | 2
        const to = Number(card.dataset.formSlot) as 0 | 1 | 2
        if (!Number.isNaN(from) && from !== to) {
          this.roster.swapTeamSlots('player', from, to)
          this.playFormationSwapIdx = null
          this.renderPlayFormation()
          void this.refreshTeam()
        }
      })
      card.addEventListener('click', (e) => {
        if ((e.target as HTMLElement).tagName === 'BUTTON') return
        const slot = Number(card.dataset.formSlot) as 0 | 1 | 2
        if (this.playFormationSwapIdx !== null && this.playFormationSwapIdx !== slot) {
          this.roster.swapTeamSlots('player', this.playFormationSwapIdx, slot)
          this.playFormationSwapIdx = null
          this.renderPlayFormation()
          void this.refreshTeam()
          return
        }
        this.playFormationSwapIdx = this.playFormationSwapIdx === slot ? null : slot
        this.renderPlayFormation()
      })
    })

    listEl.querySelectorAll<HTMLButtonElement>('[data-form-move]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation()
        const slot = Number(btn.dataset.formMove) as 0 | 1 | 2
        const dir = Number(btn.dataset.dir)
        const target = (slot + dir) as 0 | 1 | 2
        if (target >= 0 && target <= 2) {
          this.roster.swapTeamSlots('player', slot, target)
          this.playFormationSwapIdx = null
          this.renderPlayFormation()
          void this.refreshTeam()
        }
      })
    })
  }

  setModeUI(mode: GameMode, lanLabel?: string, ruleset?: BattleRuleset) {
    this.root.querySelectorAll<HTMLButtonElement>('[data-mode]').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.mode === mode)
    })
    const modeLabel =
      mode === 'solo-ai'
        ? 'Solo vs AI'
        : mode === 'pass-and-play'
          ? 'Pass & Play (2P)'
          : lanLabel || 'LAN P2P'
    const ruleTag = (ruleset ?? this.selectedRuleset) === 'origins' ? 'Origins' : 'Classic'
    this.modeBadgeEl.textContent = `${modeLabel} · ${ruleTag}`
  }

  setProfileName(name: string) {
    this.q('#lobby-profile-name').textContent = name
  }

  refreshResources() {
    const sandbox = this.isSandbox?.() ?? false
    this.shardsEl.innerHTML = `${GameIcon('moonshard', 15)}<span>${sandbox ? '∞' : this.gacha.wallet.shards}</span>`
    this.ticketsEl.innerHTML = `${GameIcon('ticket', 15)}<span>${sandbox ? '∞' : this.gacha.wallet.tickets}</span>`
    this.q('#lobby-sandbox-badge').classList.toggle('hidden', !sandbox)
  }

  async refreshTeam() {
    const token = ++this.teamLoadToken
    const { playerTeam } = this.roster.buildBattleTeams()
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

    const applySpines = (built: Spine[]) => {
      if (token !== this.teamLoadToken) {
        built.forEach((s) => s.destroy())
        return
      }
      for (const s of this.spines) {
        this.app.stage.removeChild(s as never)
        s.destroy()
      }
      this.spines = built
      for (const s of this.spines) {
        this.app.stage.addChild(s as never)
        playAnim(s, IDLE, true)
      }
      this.layoutTeam()
    }

    const fastBuilt = await Promise.all(
      playerTeam.map((u: AxieUnit) =>
        u.starterAxieId
          ? createStarterDisplay(u.starterAxieId, !!u.awakened).catch(() =>
              createAxieSpineFromCombo(u.combo ?? fallbackCombo, {
                preferLocalFast: true,
                partStages: u.partStages,
                partVariants: u.partVariants,
              }),
            )
          : createAxieSpineFromCombo(u.combo ?? fallbackCombo, {
              preferLocalFast: true,
              partStages: u.partStages,
              partVariants: u.partVariants,
            }),
      ),
    )
    applySpines(fastBuilt)

    if (navigator.onLine && playerTeam.some((u) => !u.starterAxieId)) {
      void Promise.all(
        playerTeam.map((u: AxieUnit) =>
          u.starterAxieId
            ? createStarterDisplay(u.starterAxieId, !!u.awakened).catch(() =>
                createAxieSpineFromCombo(u.combo ?? fallbackCombo, {
                  preferLocalFast: false,
                  partStages: u.partStages,
                  partVariants: u.partVariants,
                }),
              )
            : createAxieSpineFromCombo(u.combo ?? fallbackCombo, {
                preferLocalFast: false,
                partStages: u.partStages,
                partVariants: u.partVariants,
              }),
        ),
      )
        .then((hdBuilt) => applySpines(hdBuilt))
        .catch(() => {})
    }
  }

  resizeNow() {
    const w = this.pedestalHost.clientWidth || window.innerWidth
    const h = this.pedestalHost.clientHeight || window.innerHeight
    if (w > 0 && h > 0) {
      this.app.renderer.resize(w, h)
    }
    this.layoutTeam()
  }

  private layoutTeam() {
    const w = Math.max(320, this.pedestalHost.clientWidth || this.app.screen.width || window.innerWidth)
    const h = Math.max(240, this.pedestalHost.clientHeight || this.app.screen.height || window.innerHeight)
    const isPortrait = h > w
    const scale = Math.max(
      0.08,
      isPortrait ? Math.min(0.16, (w * 0.28) / 875) : Math.min(0.2, (w * 0.18) / 875),
    )
    const slots = isPortrait
      ? [
          { x: w * 0.5, y: h * 0.52 },
          { x: w * 0.26, y: h * 0.59 },
          { x: w * 0.74, y: h * 0.59 },
        ]
      : [
          { x: w * 0.5, y: h * 0.64 },
          { x: w * 0.34, y: h * 0.69 },
          { x: w * 0.66, y: h * 0.69 },
        ]

    this.shadow.clear()
    this.spines.forEach((s, idx) => {
      const pos = slots[idx] ?? slots[0]
      s.scale.set(-scale, scale)
      s.position.set(pos.x, pos.y)
      this.shadow.beginFill(0x000000, 0.38)
      this.shadow.drawEllipse(pos.x, pos.y + 4, 52, 14)
      this.shadow.endFill()
    })
  }
}
