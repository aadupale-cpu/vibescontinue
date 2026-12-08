import { Application, Graphics } from 'pixi.js'
import type { Spine } from 'pixi-spine'
import { assetUrl } from '../loader/AssetLoader'
import {
  AXIE_CLASSES,
  CHARMS_CATALOG,
  RUNES_CATALOG,
  buildCardsForCombo,
  calculateAxiePP,
  getCharmById,
  type AxieClass,
  type CardDef,
  type CustomAxieRecord,
  type OriginsCharm,
  type PartSlot,
  type RosterStore,
} from '../engine'
import {
  ALL_COLORS,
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
  private activeMobileTab: 'parts' | 'gear' | 'roster' = 'parts'

  private savedSelect!: HTMLSelectElement
  private nameInput!: HTMLInputElement
  private classGrid!: HTMLElement
  private colorRow!: HTMLElement
  private bodySelect!: HTMLSelectElement
  private partSelects = new Map<MixerSlot, HTMLSelectElement>()
  private runeSelect!: HTMLSelectElement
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
      <div class="lab-layout">
        <div class="lab-preview-col">
          <div class="lab-stage-card">
            <div id="lab-pixi-host" class="lab-pixi-host"></div>
            <div id="lab-status" class="lab-status">Loading Spine preview…</div>
          </div>

          <div class="lab-anim-bar">
            ${LAB_ANIMATIONS.map(
              (a) =>
                `<button type="button" class="lab-anim-btn wood-pill" data-anim="${a.id}">${a.label}</button>`,
            ).join('')}
          </div>

          <div class="lab-presets-bar">
            <span>Collectible Sets:</span>
            ${Object.keys(COLLECTIBLE_PRESETS)
              .map(
                (p) =>
                  `<button type="button" class="lab-preset-btn wood-pill" data-preset="${p}">${p}</button>`,
              )
              .join('')}
            <button type="button" id="lab-rand-btn" class="lab-preset-btn wood-pill">Randomize</button>
          </div>

          <div class="lab-mobile-tabs">
            <button type="button" class="wood-pill is-active" data-labtab="parts">Class &amp; Parts</button>
            <button type="button" class="wood-pill" data-labtab="gear">Rune &amp; Charms</button>
            <button type="button" class="wood-pill" data-labtab="roster">Roster &amp; IO</button>
          </div>
        </div>

        <div class="lab-controls-col">
          <div class="lab-panel-group" data-panel="roster">
            <div class="lab-toolbar">
              <label>Saved Axie <select id="lab-saved-select"></select></label>
              <label>Name <input id="lab-name-input" type="text" maxlength="28" /></label>
              <div class="lab-crud-btns">
                <button type="button" id="lab-save-btn" class="glossy-btn is-play lan-sm-btn">Save</button>
                <button type="button" id="lab-clone-btn" class="wood-pill">Clone</button>
                <button type="button" id="lab-delete-btn" class="wood-pill">Delete</button>
              </div>
            </div>

            <div class="lab-section">
              <h4>Export / Import Roster JSON</h4>
              <div class="lab-io-row">
                <button type="button" id="lab-export-btn" class="wood-pill">Export JSON</button>
                <button type="button" id="lab-import-btn" class="wood-pill">Import JSON</button>
              </div>
              <textarea id="lab-io-text" rows="2" placeholder="Paste roster JSON here to import, or click Export JSON…"></textarea>
            </div>
          </div>

          <div class="lab-panel-group is-active" data-panel="parts">
            <div class="lab-section">
              <h4>Class (9 Classes incl. Mech / Dawn / Dusk)</h4>
              <div id="lab-class-grid" class="lab-class-grid"></div>
            </div>

            <div class="lab-section">
              <h4>Color Palette</h4>
              <div id="lab-color-row" class="lab-color-row"></div>
            </div>

            <div class="lab-section lab-parts-grid">
              <label>
                Body (12 Bodies)
                <select id="lab-body-select">
                  ${BODIES.map((b) => `<option value="${b.value}">${b.label}</option>`).join('')}
                </select>
              </label>
              ${SLOT_LABELS.map(
                ({ key, label }) => `
                <label>
                  ${label}
                  <select id="lab-part-${key}">
                    ${PARTS_BY_SLOT[key]
                      .map((p) => `<option value="${p.value}">${p.label}</option>`)
                      .join('')}
                  </select>
                </label>
              `,
              ).join('')}
            </div>
          </div>

          <div class="lab-panel-group" data-panel="gear">
            <div class="lab-section">
              <div class="lab-pp-head">
                <h4>1 Rune &amp; Per-Card Charms</h4>
                <span id="lab-pp-meter" class="wood-plaque">PP: 0 / 15</span>
              </div>
              <label>
                Equipped Rune (Max 1 · Class-Matched)
                <select id="lab-rune-select"></select>
              </label>
            </div>

            <div class="lab-deck-section">
              <h3>6-Card Origins Deck (Tap any card to equip Charm)</h3>
              <div id="lab-deck-preview" class="lab-deck-preview"></div>
            </div>
          </div>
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
    this.savedSelect = this.q('#lab-saved-select')
    this.nameInput = this.q('#lab-name-input')
    this.classGrid = this.q('#lab-class-grid')
    this.colorRow = this.q('#lab-color-row')
    this.bodySelect = this.q('#lab-body-select')
    this.runeSelect = this.q('#lab-rune-select')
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

    // Portrait mobile tab switcher
    this.root.querySelectorAll<HTMLButtonElement>('[data-labtab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.activeMobileTab = btn.dataset.labtab as 'parts' | 'gear' | 'roster'
        this.root.querySelectorAll('[data-labtab]').forEach((b) =>
          b.classList.toggle('is-active', b === btn),
        )
        this.root.querySelectorAll<HTMLElement>('.lab-panel-group').forEach((g) => {
          g.classList.toggle('is-active', g.dataset.panel === this.activeMobileTab)
        })
      })
    })

    for (const { key } of SLOT_LABELS) {
      const sel = this.q<HTMLSelectElement>(`#lab-part-${key}`)
      this.partSelects.set(key, sel)
      sel.addEventListener('change', () => {
        this.current.combo[key] = sel.value
        this.renderDeckPreview()
        this.refreshSpine()
      })
    }

    this.bodySelect.addEventListener('change', () => {
      this.current.combo.body = this.bodySelect.value
      this.refreshSpine()
    })

    this.nameInput.addEventListener('input', () => {
      this.current.name = this.nameInput.value.trim() || 'Custom Axie'
    })

    this.runeSelect.addEventListener('change', () => {
      this.current.runeId = this.runeSelect.value || null
    })

    this.savedSelect.addEventListener('change', () => {
      const rec = this.store.get(this.savedSelect.value)
      if (rec) this.loadRecord(rec)
    })

    this.q('#lab-save-btn').addEventListener('click', () => {
      if (!this.canSaveToRoster()) {
        this.statusEl.textContent =
          '🔒 Preview Only — Unlock Axies via Shop, Tamagotchi Missions, or Summon Altar (Code 1337 in Settings).'
        return
      }
      this.current.name = this.nameInput.value.trim() || 'Custom Axie'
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
    const items = this.store.list()
    this.savedSelect.innerHTML = items
      .map((r) => `<option value="${r.id}">${r.name} (${r.axieClass})</option>`)
      .join('')
    this.savedSelect.value = this.current.id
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
    this.runeSelect.innerHTML = [
      '<option value="">None</option>',
      ...eligible.map(
        (r) =>
          `<option value="${r.id}">[${r.cls} · ${r.rarity}${r.uniquePerTeam ? ' · Unique' : ''}] ${r.name} — ${r.desc}</option>`,
      ),
    ].join('')
    if (eligible.some((r) => r.id === this.current.runeId)) {
      this.runeSelect.value = this.current.runeId!
    } else {
      this.current.runeId = null
      this.runeSelect.value = ''
    }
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

  private syncControlsFromCurrent() {
    this.nameInput.value = this.current.name
    this.bodySelect.value = this.current.combo.body
    for (const { key } of SLOT_LABELS) {
      const sel = this.partSelects.get(key)
      if (sel) sel.value = this.current.combo[key]
    }
    this.runeSelect.value = this.current.runeId ?? ''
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
    const cards = buildCardsForCombo(this.current.axieClass, this.current.combo)
    const { totalPP } = calculateAxiePP({ axieClass: this.current.axieClass, combo: this.current.combo })
    const usedPP = this.getUsedPP()
    this.ppMeterEl.textContent = `PP: ${usedPP} / ${totalPP}`
    this.ppMeterEl.classList.toggle('is-over-pp', usedPP > totalPP)

    this.deckPreview.innerHTML = ''
    for (const c of cards) {
      const color = AXIE_CLASSES[c.axieClass]?.color ?? '#f59e0b'
      const charmId = this.current.cardCharms?.[c.partSlot as PartSlot]
      const charm = charmId ? getCharmById(charmId) : undefined

      const btn = document.createElement('button')
      btn.type = 'button'
      btn.className = 'lab-card-mini'
      btn.style.borderTopColor = color
      btn.innerHTML = `
        <div class="lab-card-mini-head">
          <span class="card-cost">${c.cost}</span>
          <span>${c.partSlot}</span>
        </div>
        <img class="lab-card-art" src="${assetUrl(c.artUrl)}" alt="" />
        <strong>${c.name}</strong>
        <small>${c.axieClass}${c.tags.length ? ` · ${c.tags.join(', ')}` : ''}</small>
        <p>${c.description}</p>
        <div class="lab-charm-slot">${charm ? `✦ ${charm.name} (${charm.ppCost} PP)` : '+ Tap to equip Charm'}</div>
      `
      btn.addEventListener('click', () => this.openCharmPicker(c))
      this.deckPreview.appendChild(btn)
    }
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
      this.spine.destroy()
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
    const colorOpt = ALL_COLORS.find((c) => c.index === comboSnap.colorVariant)

    try {
      const fastSpine = await createAxieSpineFromCombo(comboSnap, { preferLocalFast: true })
      if (seq !== this.renderSeq) {
        fastSpine.destroy()
        return
      }
      this.mountSpine(fastSpine, colorOpt?.primaryHex)
      this.statusEl.textContent = `${this.current.name} · ${this.current.axieClass} (${comboSnap.body})`

      if (navigator.onLine) {
        const hdSpine = await createAxieSpineFromCombo(comboSnap, { preferLocalFast: false })
        if (seq !== this.renderSeq) {
          hdSpine.destroy()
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
