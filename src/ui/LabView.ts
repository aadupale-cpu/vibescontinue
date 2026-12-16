import { Application, Graphics } from 'pixi.js'
import { GameIcon, escapeHtml } from './gamePrimitives'
import type { Spine } from 'pixi-spine'
import { assetUrl } from '../loader/AssetLoader'
import {
  AXIE_CLASSES,
  CHARMS_CATALOG,
  RUNES_CATALOG,
  buildCardsForCombo,
  calculateAxiePP,
  computeOriginsAxieHp,
  getCharmById,
  type AxieClass,
  type BattleRuleset,
  type CardDef,
  type CustomAxieRecord,
  type OriginsCharm,
  type PartSlot,
  type RosterStore,
} from '../engine'
import {
  BODIES,
  CLASS_INFO,
  COLLECTIBLE_PRESETS,
  IDLE,
  LAB_ANIMATIONS,
  PARTS_BY_SLOT,
  createAxieSpineFromCombo,
  getColorsForClass,
  playAnim,
  type MixerSlot,
} from '../renderer'
import { openPartPickerSheet, renderPartButtonInner } from './partPickerSheet'

const SLOT_LABELS: { key: MixerSlot; label: string }[] = [
  { key: 'eyes', label: 'Eyes (Skill / Secret / Power)' },
  { key: 'ears', label: 'Ears (Skill / Secret / Power)' },
  { key: 'horn', label: 'Horn (Core)' },
  { key: 'mouth', label: 'Mouth (Core)' },
  { key: 'back', label: 'Back (Core)' },
  { key: 'tail', label: 'Tail (Core)' },
]

const CLASS_ICON_FILE: Record<AxieClass, string> = {
  Aquatic: 'aquatic.png',
  Beast: 'beast.png',
  Bird: 'bird.png',
  Bug: 'bug.png',
  Plant: 'plant.png',
  Reptile: 'reptile.png',
  Mech: 'hidden_1.png',
  Dawn: 'hidden_2.png',
  Dusk: 'hidden_3.png',
}

export class LabView {
  private app: Application
  private previewHost: HTMLElement
  private shadow = new Graphics()
  private spine: Spine | null = null
  private current: CustomAxieRecord
  private renderSeq = 0
  private debounceTimer?: ReturnType<typeof setTimeout>
  private resizeObserver?: ResizeObserver
  private activeMobileTab: 'class' | 'body' | 'parts' | 'gear' | 'cards' = 'class'
  private deckPreviewMode: BattleRuleset = 'origins'

  private nameInput!: HTMLInputElement
  private classGrid!: HTMLElement
  private bodyPills!: HTMLElement
  private colorRow!: HTMLElement
  private partButtons = new Map<MixerSlot, HTMLButtonElement>()
  private runeGridEl!: HTMLElement
  private ppMeterEl!: HTMLElement
  private deckPreview!: HTMLElement
  private statusEl!: HTMLElement
  private importBox!: HTMLTextAreaElement
  private charmModal!: HTMLElement
  private charmModalTitle!: HTMLElement
  private charmModalList!: HTMLElement

  onRosterChanged?: () => void
  canSaveToRoster: () => boolean = () => true

  constructor(
    private root: HTMLElement,
    private store: RosterStore,
  ) {
    const first = this.store.list()[0]
    this.current = {
      ...first,
      combo: { ...first.combo },
      charmIds: [...first.charmIds],
      cardCharms: { ...(first.cardCharms ?? {}) },
    }

    this.root.innerHTML = this.template()
    this.previewHost = this.q('#lab-pixi-host')
    this.app = new Application({
      resizeTo: this.previewHost,
      backgroundAlpha: 0,
      antialias: true,
      resolution: Math.min(2, window.devicePixelRatio || 1),
      autoDensity: true,
    })
    this.previewHost.appendChild(this.app.view as HTMLCanvasElement)
    this.app.stage.addChild(this.shadow)
    this.app.renderer.on('resize', () => this.layoutSpine())
    this.resizeObserver = new ResizeObserver(() => this.resizeNow())
    this.resizeObserver.observe(this.previewHost)

    this.bindElements()
    this.renderSavedList()
    this.renderClassButtons()
    this.renderColorSwatches()
    this.renderRuneOptions()
    this.syncControlsFromCurrent()
    this.renderDeckPreview()
    this.refreshSpine()
  }

  private q<T extends HTMLElement>(sel: string): T {
    const el = this.root.querySelector<T>(sel)
    if (!el) throw new Error(`Missing LabView element: ${sel}`)
    return el
  }

  private template(): string {
    return `
      <div class="lab-dressing-room">
        <section class="lab-pinned-stage">
          <div class="lab-stage-pedestal-glow"></div>
          <div id="lab-pixi-host" class="lab-pixi-host"></div>

          <div class="lab-stage-top">
            <div class="lab-name-cluster">
              <span id="lab-name-badge" class="g-badge">${escapeHtml(this.current.name)}</span>
              <button type="button" id="lab-rename-open-btn" class="g-btn g-btn-wood g-btn-sm" title="Rename Axie">${GameIcon('edit', 14)}</button>
              <button type="button" id="lab-save-btn" class="g-btn g-btn-gold g-btn-sm">${GameIcon('save', 14)}<span>Save</span></button>
            </div>
            <button type="button" id="lab-tools-open-btn" class="g-btn g-btn-glass g-btn-sm" title="Axie Tools &amp; JSON">${GameIcon('gear', 16)}</button>
          </div>

          <button type="button" id="lab-prev-axie" class="g-btn g-btn-glass g-btn-sm lab-stage-arrow is-left" aria-label="Previous Axie">${GameIcon('chevron-left', 18)}</button>
          <button type="button" id="lab-next-axie" class="g-btn g-btn-glass g-btn-sm lab-stage-arrow is-right" aria-label="Next Axie">${GameIcon('chevron-right', 18)}</button>

          <div class="lab-stage-bottom">
            <div class="lab-anim-bar">
              ${LAB_ANIMATIONS.map(
                (a) => `<button type="button" class="lab-anim-btn wood-pill" data-anim="${a.id}">${a.label}</button>`,
              ).join('')}
            </div>
            <div id="lab-status" class="lab-status">Loading Spine preview…</div>
          </div>
        </section>

        <section class="lab-drawer">
          <div class="lab-drawer-tabs">
            <button type="button" class="wood-pill is-active" data-labtab="class">${GameIcon('star', 14)}<span>Class</span></button>
            <button type="button" class="wood-pill" data-labtab="body">${GameIcon('dna', 14)}<span>Body</span></button>
            <button type="button" class="wood-pill" data-labtab="parts">${GameIcon('lab', 14)}<span>Parts</span></button>
            <button type="button" class="wood-pill" data-labtab="gear">${GameIcon('shield', 14)}<span>Runes</span></button>
            <button type="button" class="wood-pill" data-labtab="cards">${GameIcon('book', 14)}<span>Cards</span></button>
          </div>

          <div class="lab-drawer-body">
            <div class="lab-panel-group is-active" data-panel="class">
              <div class="lab-section">
                <h4>Class (9 Classes incl. Mech / Dawn / Dusk)</h4>
                <div id="lab-class-grid" class="lab-class-grid"></div>
              </div>
            </div>

            <div class="lab-panel-group" data-panel="body">
              <div class="lab-section">
                <h4>Body (12 Bodies)</h4>
                <div id="lab-body-pills" class="lab-body-pills"></div>
              </div>
              <div class="lab-section">
                <h4>Color Palette</h4>
                <div id="lab-color-row" class="lab-color-row"></div>
              </div>
            </div>

            <div class="lab-panel-group" data-panel="parts">
              <div class="lab-section lab-parts-grid">
                ${SLOT_LABELS.map(({ key, label }) => {
                  const capSlot = (key.charAt(0).toUpperCase() + key.slice(1)) as PartSlot
                  return `
                  <div class="lab-part-field">
                    <div class="lab-part-head">
                      <span class="lab-part-label">${label}</span>
                      <button type="button" id="lab-stage-btn-${key}" class="wood-pill stage-toggle-btn" data-slot="${capSlot}">S1</button>
                    </div>
                    <button type="button" id="lab-part-btn-${key}" class="part-picker-btn" data-slot="${key}"></button>
                  </div>
                `
                }).join('')}
              </div>
            </div>

            <div class="lab-panel-group" data-panel="gear">
              <div class="lab-section">
                <div class="lab-pp-head">
                  <h4>Equipped Rune (Max 1 · Class-Matched)</h4>
                  <span id="lab-pp-meter" class="wood-plaque">PP: 0 / 15</span>
                </div>
                <div id="lab-rune-grid" class="lab-rune-grid"></div>
              </div>
            </div>

            <div class="lab-panel-group" data-panel="cards">
              <div class="lab-deck-section">
                <div class="lab-pp-head">
                  <h3 id="lab-deck-title">6-Card Origins Deck (Tap card for Charm)</h3>
                  <div class="ruleset-toggle">
                    <button type="button" class="wood-pill is-active" data-labdeckmode="origins">Origins (6)</button>
                    <button type="button" class="wood-pill" data-labdeckmode="classic">Classic (4)</button>
                  </div>
                </div>
                <div id="lab-deck-preview" class="lab-deck-preview"></div>
              </div>
            </div>
          </div>
        </section>
      </div>

      <div id="lab-rename-modal" class="pile-modal hidden">
        <div class="wood-modal-card">
          <div class="pile-modal-head">
            <h3>Rename Axie</h3>
            <button type="button" id="lab-rename-close" class="wood-pill">Close</button>
          </div>
          <input id="lab-name-input" type="text" maxlength="28" class="cg-input" placeholder="Axie Name…" />
          <button type="button" id="lab-rename-confirm" class="glossy-btn is-play">Apply Name</button>
        </div>
      </div>

      <div id="lab-tools-modal" class="pile-modal hidden">
        <div class="wood-modal-card">
          <div class="pile-modal-head">
            <h3>Axie Tools &amp; Roster JSON</h3>
            <button type="button" id="lab-tools-close" class="wood-pill">Close</button>
          </div>
          <div class="lab-crud-btns">
            <button type="button" id="lab-clone-btn" class="wood-pill">${GameIcon('copy', 14)} Clone</button>
            <button type="button" id="lab-delete-btn" class="wood-pill">${GameIcon('trash', 14)} Delete</button>
            <button type="button" id="lab-rand-btn" class="wood-pill">${GameIcon('dice', 14)} Randomize</button>
          </div>
          <div class="lab-presets-bar">
            <span>Collectible Sets:</span>
            ${Object.keys(COLLECTIBLE_PRESETS)
              .map((p) => `<button type="button" class="lab-preset-btn wood-pill" data-preset="${p}">${p}</button>`)
              .join('')}
          </div>
          <div class="lab-io-row">
            <button type="button" id="lab-export-btn" class="wood-pill">${GameIcon('download', 14)} Export JSON</button>
            <button type="button" id="lab-import-btn" class="wood-pill">${GameIcon('upload', 14)} Import JSON</button>
          </div>
          <textarea id="lab-io-text" rows="3" placeholder="Paste roster JSON here to import, or click Export JSON…"></textarea>
        </div>
      </div>

      <div id="lab-charm-modal" class="pile-modal hidden">
        <div class="wood-modal-card">
          <div class="pile-modal-head">
            <h3 id="lab-charm-title">Select Charm</h3>
            <button id="lab-charm-close" type="button" class="wood-pill">Close</button>
          </div>
          <div id="lab-charm-list" class="codex-list"></div>
        </div>
      </div>
    `
  }

  private bindElements() {
    this.nameInput = this.q('#lab-name-input')
    this.classGrid = this.q('#lab-class-grid')
    this.bodyPills = this.q('#lab-body-pills')
    this.colorRow = this.q('#lab-color-row')
    this.runeGridEl = this.q('#lab-rune-grid')
    this.ppMeterEl = this.q('#lab-pp-meter')
    this.deckPreview = this.q('#lab-deck-preview')
    this.statusEl = this.q('#lab-status')
    this.importBox = this.q('#lab-io-text')
    this.charmModal = this.q('#lab-charm-modal')
    this.charmModalTitle = this.q('#lab-charm-title')
    this.charmModalList = this.q('#lab-charm-list')

    this.q('#lab-charm-close').addEventListener('click', () => {
      this.charmModal.classList.add('hidden')
    })
    this.q('#lab-rename-open-btn').addEventListener('click', () => {
      this.nameInput.value = this.current.name
      this.q('#lab-rename-modal').classList.remove('hidden')
    })
    this.q('#lab-rename-close').addEventListener('click', () => {
      this.q('#lab-rename-modal').classList.add('hidden')
    })
    this.q('#lab-rename-confirm').addEventListener('click', () => {
      this.current.name = this.nameInput.value.trim() || 'Custom Axie'
      this.renderSavedList()
      this.q('#lab-rename-modal').classList.add('hidden')
    })
    this.q('#lab-tools-open-btn').addEventListener('click', () => {
      this.q('#lab-tools-modal').classList.remove('hidden')
    })
    this.q('#lab-tools-close').addEventListener('click', () => {
      this.q('#lab-tools-modal').classList.add('hidden')
    })

    const stepAxie = (delta: -1 | 1) => {
      const items = this.store.list()
      if (items.length <= 1) return
      const curIdx = Math.max(0, items.findIndex((r) => r.id === this.current.id))
      const next = items[(curIdx + delta + items.length) % items.length]
      if (next) this.loadRecord(next)
    }
    this.q('#lab-prev-axie').addEventListener('click', () => stepAxie(-1))
    this.q('#lab-next-axie').addEventListener('click', () => stepAxie(1))

    this.root.querySelectorAll<HTMLButtonElement>('[data-labtab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.activeMobileTab = btn.dataset.labtab as 'class' | 'body' | 'parts' | 'gear' | 'cards'
        this.root.querySelectorAll('[data-labtab]').forEach((b) =>
          b.classList.toggle('is-active', b === btn),
        )
        this.root.querySelectorAll<HTMLElement>('.lab-panel-group').forEach((g) => {
          g.classList.toggle('is-active', g.dataset.panel === this.activeMobileTab)
        })
      })
    })

    this.root.querySelectorAll<HTMLButtonElement>('[data-labdeckmode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.deckPreviewMode = btn.dataset.labdeckmode === 'classic' ? 'classic' : 'origins'
        this.root.querySelectorAll('[data-labdeckmode]').forEach((b) =>
          b.classList.toggle('is-active', b === btn),
        )
        this.renderDeckPreview()
      })
    })

    for (const { key } of SLOT_LABELS) {
      const btn = this.q<HTMLButtonElement>(`#lab-part-btn-${key}`)
      this.partButtons.set(key, btn)
      btn.addEventListener('click', () => {
        openPartPickerSheet({
          slot: key,
          currentValue: this.current.combo[key],
          onSelect: (val) => {
            this.current.combo[key] = val
            this.syncControlsFromCurrent()
            this.renderDeckPreview()
            this.refreshSpine()
          },
        })
      })
      const capSlot = (key.charAt(0).toUpperCase() + key.slice(1)) as PartSlot
      const stageBtn = this.q<HTMLButtonElement>(`#lab-stage-btn-${key}`)
      stageBtn.addEventListener('click', () => {
        const curStage = this.current.partStages?.[capSlot] === 2 ? 2 : 1
        this.current.partStages = {
          ...(this.current.partStages ?? {}),
          [capSlot]: curStage === 2 ? 1 : 2,
        }
        this.syncControlsFromCurrent()
        this.renderDeckPreview()
        this.refreshSpine()
      })
    }

    this.renderBodyPills()

    this.nameInput.addEventListener('input', () => {
      this.current.name = this.nameInput.value.trim() || 'Custom Axie'
      this.renderSavedList()
    })

    this.q('#lab-save-btn').addEventListener('click', () => {
      const nextName = this.nameInput.value.trim() || 'Custom Axie'
      this.current.name = nextName
      if (!this.canSaveToRoster()) {
        const existing = this.store.get(this.current.id)
        if (existing) {
          this.store.upsert({ ...existing, name: nextName })
          this.renderSavedList()
          this.statusEl.textContent = `Renamed Axie to "${nextName}" (part edits locked to Sandbox 1337)`
          this.onRosterChanged?.()
          return
        }
        this.statusEl.textContent =
          '🔒 Preview Only — Unlock Axies via Shop, Tamagotchi Missions, or Summon Altar (Code 1337 in Settings).'
        return
      }
      this.store.upsert(this.current)
      this.renderSavedList()
      this.statusEl.textContent = `Saved "${this.current.name}"`
      this.onRosterChanged?.()
    })

    this.q('#lab-clone-btn').addEventListener('click', () => {
      if (!this.canSaveToRoster()) {
        this.statusEl.textContent =
          '🔒 Preview Only — Enter Sandbox Code 1337 in Settings to clone/save.'
        return
      }
      this.store.upsert(this.current)
      const cloned = this.store.clone(this.current.id)
      if (cloned) {
        this.loadRecord(cloned)
        this.renderSavedList()
        this.statusEl.textContent = `Cloned "${cloned.name}"`
        this.onRosterChanged?.()
      }
    })

    this.q('#lab-delete-btn').addEventListener('click', () => {
      if (this.store.remove(this.current.id)) {
        const next = this.store.list()[0]
        if (next) this.loadRecord(next)
        this.renderSavedList()
        this.statusEl.textContent = 'Deleted Axie from roster'
        this.onRosterChanged?.()
      } else {
        this.statusEl.textContent = 'Keep at least 3 Axies in roster'
      }
    })

    this.root.querySelectorAll<HTMLButtonElement>('.lab-anim-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const anim = LAB_ANIMATIONS.find((a) => a.id === btn.dataset.anim)
        if (!anim || !this.spine) return
        playAnim(this.spine, [...anim.anims], anim.loop)
        if (!anim.loop) {
          this.spine.state?.addAnimation(0, IDLE, true, 0)
        }
      })
    })

    this.root.querySelectorAll<HTMLButtonElement>('.lab-preset-btn[data-preset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const preset = COLLECTIBLE_PRESETS[btn.dataset.preset || '']
        if (!preset) return
        Object.assign(this.current.combo, preset)
        this.syncControlsFromCurrent()
        this.renderDeckPreview()
        this.refreshSpine()
      })
    })

    this.q('#lab-rand-btn').addEventListener('click', () => {
      const rand = <T>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)]
      const cls = rand(CLASS_INFO).id
      this.current.axieClass = cls
      const colors = getColorsForClass(cls)
      this.current.combo = {
        body: rand(BODIES).value,
        eyes: rand(PARTS_BY_SLOT.eyes).value,
        ears: rand(PARTS_BY_SLOT.ears).value,
        horn: rand(PARTS_BY_SLOT.horn).value,
        mouth: rand(PARTS_BY_SLOT.mouth).value,
        back: rand(PARTS_BY_SLOT.back).value,
        tail: rand(PARTS_BY_SLOT.tail).value,
        colorVariant: rand(colors).index,
      }
      this.renderClassButtons()
      this.renderColorSwatches()
      this.renderRuneOptions()
      this.syncControlsFromCurrent()
      this.renderDeckPreview()
      this.refreshSpine()
    })

    this.q('#lab-export-btn').addEventListener('click', () => {
      this.importBox.value = this.store.exportJson()
      this.statusEl.textContent = 'Exported roster JSON'
    })

    this.q('#lab-import-btn').addEventListener('click', () => {
      try {
        const count = this.store.importJson(this.importBox.value)
        this.renderSavedList()
        const first = this.store.list()[0]
        if (first) this.loadRecord(first)
        this.statusEl.textContent = `Imported ${count} Axies`
        this.onRosterChanged?.()
      } catch (err) {
        this.statusEl.textContent = `Import failed: ${err instanceof Error ? err.message : String(err)}`
      }
    })
  }

  loadRecord(rec: CustomAxieRecord) {
    this.current = {
      ...rec,
      combo: { ...rec.combo },
      charmIds: [...rec.charmIds],
      cardCharms: { ...(rec.cardCharms ?? {}) },
    }
    this.renderSavedList()
    this.renderClassButtons()
    this.renderColorSwatches()
    this.renderRuneOptions()
    this.syncControlsFromCurrent()
    this.renderDeckPreview()
    this.refreshSpine()
  }

  private renderSavedList() {
    this.q('#lab-name-badge').textContent = `${this.current.name} · ${this.current.axieClass}`
  }

  private renderClassButtons() {
    this.classGrid.innerHTML = CLASS_INFO.map(
      (c) => `
      <button type="button" class="lab-class-btn${this.current.axieClass === c.id ? ' is-on' : ''}" data-class="${c.id}" style="--cls-color:${c.color}">
        <img class="cls-png-ico" src="${assetUrl(`/assets/axie-class-icon/${CLASS_ICON_FILE[c.id]}`)}" alt="" />
        <span>${c.label}</span>
        ${c.hiddenCode ? `<small>${c.hiddenCode}</small>` : ''}
      </button>
    `,
    ).join('')

    this.classGrid.querySelectorAll<HTMLButtonElement>('.lab-class-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const cls = btn.dataset.class as AxieClass
        this.current.axieClass = cls
        const colors = getColorsForClass(cls)
        if (colors.length > 0) {
          this.current.combo.colorVariant = colors[0].index
        }
        this.renderClassButtons()
        this.renderColorSwatches()
        this.renderRuneOptions()
        this.renderDeckPreview()
        this.refreshSpine()
      })
    })
  }

  private renderRuneOptions() {
    const eligible = RUNES_CATALOG.filter(
      (r) => r.cls === 'Neutral' || r.cls === this.current.axieClass,
    )
    if (!eligible.some((r) => r.id === this.current.runeId)) {
      this.current.runeId = null
    }
    this.runeGridEl.innerHTML = [
      `<button type="button" class="lab-rune-tile${!this.current.runeId ? ' is-on' : ''}" data-rune-id=""><strong>None</strong><small>No Rune equipped</small></button>`,
      ...eligible.map(
        (r) => `
          <button type="button" class="lab-rune-tile is-${r.rarity.toLowerCase()}${this.current.runeId === r.id ? ' is-on' : ''}" data-rune-id="${r.id}">
            <strong>${r.name}</strong>
            <small>${r.cls} · ${r.rarity}</small>
          </button>
        `,
      ),
    ].join('')
    this.runeGridEl.querySelectorAll<HTMLButtonElement>('.lab-rune-tile').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.current.runeId = btn.dataset.runeId || null
        this.renderRuneOptions()
        this.renderDeckPreview()
      })
    })
  }

  private renderColorSwatches() {
    const colors = getColorsForClass(this.current.axieClass)
    this.colorRow.innerHTML = colors
      .map(
        (c) => `
      <button type="button" class="color-swatch${this.current.combo.colorVariant === c.index ? ' is-on' : ''}" data-idx="${c.index}" title="${c.key}" style="background:linear-gradient(135deg,${c.primaryHex},${c.shadedHex})"></button>
    `,
      )
      .join('')

    this.colorRow.querySelectorAll<HTMLButtonElement>('.color-swatch').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.current.combo.colorVariant = Number(btn.dataset.idx)
        this.renderColorSwatches()
        this.refreshSpine()
      })
    })
  }

  private renderBodyPills() {
    this.bodyPills.innerHTML = BODIES.map(
      (b) => `
      <button type="button" class="wood-pill lab-body-pill${this.current.combo.body === b.value ? ' is-active' : ''}" data-body="${b.value}">
        ${b.label.replace(/ \((Standard|Collectible)\)$/, '')}${b.collectible ? ' ✨' : ''}
      </button>
    `,
    ).join('')
    this.bodyPills.querySelectorAll<HTMLButtonElement>('.lab-body-pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.current.combo.body = btn.dataset.body ?? 'body-normal'
        this.renderBodyPills()
        this.renderDeckPreview()
        this.refreshSpine()
      })
    })
  }

  private syncControlsFromCurrent() {
    this.nameInput.value = this.current.name
    this.renderBodyPills()
    for (const { key } of SLOT_LABELS) {
      const btn = this.partButtons.get(key)
      if (btn) btn.innerHTML = renderPartButtonInner(key, this.current.combo[key])
      const capSlot = (key.charAt(0).toUpperCase() + key.slice(1)) as PartSlot
      const stBtn = this.q<HTMLButtonElement>(`#lab-stage-btn-${key}`)
      const isS2 = this.current.partStages?.[capSlot] === 2
      stBtn.textContent = isS2 ? '★ Stage 2' : 'Stage 1'
      stBtn.classList.toggle('is-stage2-btn', isS2)
    }
    this.renderRuneOptions()
  }

  private getUsedPP(): number {
    const map = this.current.cardCharms ?? {}
    return Object.values(map).reduce((sum, id) => {
      if (!id) return sum
      return sum + (getCharmById(id)?.ppCost ?? 0)
    }, 0)
  }

  private getCardCharmType(card: CardDef): 'attack' | 'skill' | 'secret' {
    if (card.damage > 0) return 'attack'
    if (card.tags.includes('Secret')) return 'secret'
    return 'skill'
  }

  private openCharmPicker(card: CardDef) {
    const slot = card.partSlot
    const { totalPP } = calculateAxiePP({ axieClass: this.current.axieClass, combo: this.current.combo })
    const map = this.current.cardCharms ?? {}
    const currentId = map[slot] ?? null
    const currentCost = currentId ? getCharmById(currentId)?.ppCost ?? 0 : 0
    const remainingPP = totalPP - (this.getUsedPP() - currentCost)
    const cardType = this.getCardCharmType(card)

    const usedUniqueOnAxie = new Set(
      Object.entries(map)
        .filter(([k, v]) => k !== slot && !!v)
        .map(([, v]) => v as string),
    )

    const eligible = CHARMS_CATALOG.filter((ch: OriginsCharm) => {
      if (ch.cls !== 'Neutral' && ch.cls !== card.axieClass) return false
      if (ch.cardTypes !== 'any' && ch.cardTypes !== cardType) return false
      return true
    })

    this.charmModalTitle.textContent = `${card.name} (${slot}) · Budget ${remainingPP} PP`
    this.charmModalList.innerHTML = [
      `<button type="button" class="codex-item charm-pick-btn" data-charm="">
        <div class="codex-item-head"><strong>None (Remove Charm)</strong><span>0 PP</span></div>
      </button>`,
      ...eligible.map((ch) => {
        const overPP = ch.ppCost > remainingPP
        const dupUnique = ch.uniquePerAxie && usedUniqueOnAxie.has(ch.id)
        const disabled = overPP || dupUnique
        const reason = overPP ? 'Over PP' : dupUnique ? 'Unique on Axie' : ''
        return `
          <button type="button" class="codex-item charm-pick-btn${currentId === ch.id ? ' is-selected-charm' : ''}" data-charm="${ch.id}" ${disabled ? 'disabled' : ''}>
            <div class="codex-item-head">
              <strong>${ch.name}</strong>
              <span>${ch.cls} · ${ch.ppCost} PP${reason ? ` · ${reason}` : ''}</span>
            </div>
            <small>${ch.desc}</small>
          </button>
        `
      }),
    ].join('')

    this.charmModalList.querySelectorAll<HTMLButtonElement>('.charm-pick-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const picked = btn.dataset.charm || null
        if (!this.current.cardCharms) this.current.cardCharms = {}
        this.current.cardCharms[slot] = picked
        this.current.charmIds = Object.values(this.current.cardCharms).filter((v): v is string => !!v)
        this.charmModal.classList.add('hidden')
        this.renderDeckPreview()
      })
    })

    this.charmModal.classList.remove('hidden')
  }

  private renderDeckPreview() {
    const isClassic = this.deckPreviewMode === 'classic'
    const hpInfo = computeOriginsAxieHp(this.current)
    const classicHp = AXIE_CLASSES[this.current.axieClass]?.baseHp ?? 310
    const titleEl = this.root.querySelector<HTMLElement>('#lab-deck-title')
    if (titleEl) {
      if (isClassic) {
        titleEl.textContent = `4-Card Classic v2 Deck · ❤️ ${classicHp} HP (${this.current.axieClass})`
      } else {
        const hpParts = [`400 Base`]
        if (hpInfo.collectibleHp > 0) hpParts.push(`+${hpInfo.collectibleHp} Col`)
        if (hpInfo.stage2Hp > 0) hpParts.push(`+${hpInfo.stage2Hp} S2 (${hpInfo.stage2Count}/6)`)
        if (hpInfo.charmHp > 0) hpParts.push(`+${hpInfo.charmHp} Charm`)
        if (hpInfo.runeHp > 0) hpParts.push(`+${hpInfo.runeHp} Rune`)
        titleEl.textContent = `6-Card Origins · ❤️ ${hpInfo.battleTotalHp} HP (${hpParts.join(' · ')})`
      }
    }
    const cards = buildCardsForCombo(
      this.current.axieClass,
      this.current.combo,
      this.current.morph,
      this.current.partStages,
      this.deckPreviewMode,
      this.current.morphs,
      this.current.awakened,
      this.current.starterAxieId,
    )
    const stage1Baseline = isClassic
      ? []
      : buildCardsForCombo(
          this.current.axieClass,
          this.current.combo,
          this.current.morph,
          undefined,
          'origins',
          this.current.morphs,
          false,
          this.current.starterAxieId,
        )
    const { totalPP } = calculateAxiePP({ axieClass: this.current.axieClass, combo: this.current.combo })
    const usedPP = this.getUsedPP()
    this.ppMeterEl.textContent = isClassic
      ? `Classic HP: ${classicHp}`
      : `❤️ ${hpInfo.battleTotalHp} HP · PP: ${usedPP}/${totalPP}`
    this.ppMeterEl.classList.toggle('is-over-pp', !isClassic && usedPP > totalPP)

    this.deckPreview.innerHTML = ''
    cards.forEach((c, idx) => {
      const color = AXIE_CLASSES[c.axieClass]?.color ?? '#f59e0b'
      const charmId = isClassic ? undefined : this.current.cardCharms?.[c.partSlot as PartSlot]
      const charm = charmId ? getCharmById(charmId) : undefined
      const isS2 = !isClassic && c.stage === 2
      const baseCard = stage1Baseline[idx]

      const statPills: string[] = []
      const fmtStat = (icon: string, val: number, baseVal: number, charmBonus = 0) => {
        const total = val + charmBonus
        const s2Diff = isS2 && baseCard ? val - baseVal : 0
        const extra =
          s2Diff > 0 && charmBonus > 0
            ? ` (+${s2Diff} S2, +${charmBonus})`
            : s2Diff > 0
              ? ` (+${s2Diff})`
              : charmBonus > 0
                ? ` (+${charmBonus})`
                : ''
        return `<span class="lab-stat-pill${s2Diff > 0 ? ' is-boosted' : ''}">${icon}${total}${extra}</span>`
      }
      if (c.damage > 0) {
        statPills.push(fmtStat('⚔️', c.damage, baseCard?.damage ?? c.damage, charm?.modifiers.atkBonus ?? 0))
      }
      if (c.shield > 0) {
        statPills.push(fmtStat('🛡️', c.shield, baseCard?.shield ?? c.shield, charm?.modifiers.shdBonus ?? 0))
      }
      if (c.heal > 0) {
        statPills.push(fmtStat('💚', c.heal, baseCard?.heal ?? c.heal, charm?.modifiers.healBonus ?? 0))
      }
      if (statPills.length === 0) {
        statPills.push(`<span class="lab-stat-pill">${isS2 ? '✨ Stage 2 Skill' : 'Skill'}</span>`)
      }

      const btn = document.createElement('button')
      btn.type = 'button'
      btn.className = `lab-card-mini${isS2 ? ' is-stage2' : ''}`
      btn.style.borderTopColor = color
      btn.innerHTML = `
        <div class="lab-card-mini-head">
          <span class="card-cost">${c.cost}</span>
          ${isS2 ? '<span class="stage2-badge">STAGE 2 ★</span>' : `<span>${c.partSlot}</span>`}
        </div>
        <img class="lab-card-art" src="${assetUrl(c.artUrl)}" alt="" />
        <strong>${c.name}</strong>
        <div class="lab-card-stats">${statPills.join('')}</div>
        <small>${c.axieClass}${!isClassic && c.tags.length ? ` · ${c.tags.join(', ')}` : ''}</small>
        <p>${c.description}</p>
        ${
          isClassic
            ? '<div class="lab-charm-slot">Classic v2 (No Runes/Charms)</div>'
            : `<div class="lab-charm-slot">${charm ? `✦ ${charm.name} (${charm.ppCost} PP)` : '+ Tap to equip Charm'}</div>`
        }
      `
      if (!isClassic) btn.addEventListener('click', () => this.openCharmPicker(c))
      this.deckPreview.appendChild(btn)
    })
  }

  resizeNow() {
    const w = this.previewHost.clientWidth || 320
    const h = this.previewHost.clientHeight || 240
    if (w > 0 && h > 0) {
      this.app.renderer.resize(w, h)
    }
    this.layoutSpine()
  }

  private layoutSpine() {
    const w = Math.max(240, this.previewHost.clientWidth || this.app.screen.width)
    const h = Math.max(180, this.previewHost.clientHeight || this.app.screen.height)
    const cx = w / 2
    const gy = h * 0.78

    this.shadow.clear()
    this.shadow.beginFill(0x000000, 0.38)
    this.shadow.drawEllipse(cx, gy + 4, 58, 16)
    this.shadow.endFill()

    if (this.spine) {
      const scale = Math.max(0.1, Math.min(0.24, (w * 0.34) / 875))
      this.spine.scale.set(-scale, scale)
      this.spine.position.set(cx, gy)
    }
  }

  private mountSpine(next: Spine, tintHex?: string) {
    if (this.spine) {
      this.app.stage.removeChild(this.spine as never)
      this.spine.destroy({ children: true, texture: false, baseTexture: false })
    }
    this.spine = next
    if (tintHex) {
      const parsed = Number.parseInt(tintHex.replace('#', ''), 16)
      if (!Number.isNaN(parsed)) this.spine.tint = parsed
    } else {
      this.spine.tint = 0xffffff
    }
    this.app.stage.addChild(this.spine as never)
    this.layoutSpine()
  }

  refreshSpine() {
    if (this.debounceTimer) clearTimeout(this.debounceTimer)
    this.debounceTimer = setTimeout(() => {
      void this.runHybridPreview()
    }, 60)
  }

  private async runHybridPreview() {
    const seq = ++this.renderSeq
    const comboSnap = { ...this.current.combo }
    const stagesSnap = this.current.partStages ? { ...this.current.partStages } : undefined

    try {
      const fastSpine = await createAxieSpineFromCombo(comboSnap, {
        preferLocalFast: true,
        partStages: stagesSnap,
      })
      if (seq !== this.renderSeq) {
        fastSpine.destroy({ children: true, texture: false, baseTexture: false })
        return
      }
      this.mountSpine(fastSpine)
      this.statusEl.textContent = `${this.current.name} · ${this.current.axieClass} (${comboSnap.body})`

      if (navigator.onLine) {
        const hdSpine = await createAxieSpineFromCombo(comboSnap, {
          preferLocalFast: false,
          partStages: stagesSnap,
        })
        if (seq !== this.renderSeq) {
          hdSpine.destroy({ children: true, texture: false, baseTexture: false })
          return
        }
        this.mountSpine(hdSpine)
      }
    } catch (err) {
      if (seq === this.renderSeq) {
        this.statusEl.textContent = `Spine error: ${err instanceof Error ? err.message : String(err)}`
      }
    }
  }
}
