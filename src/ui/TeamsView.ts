import {
  AXIE_CLASSES,
  TEAM_PRESETS,
  applyPresetToRoster,
  applyRandomTeamToRoster,
  getRuneById,
  validateTeamLoadout,
  type PartSlot,
  type PresetCategory,
  type RosterStore,
  type TeamSide,
} from '../engine'
import { META_MORPH_COST, applyPartMorph, type GachaStore, type ProgressionStore } from '../meta'
import { PARTS_BY_SLOT, getBodyDisplayName, getPartDisplayName, type MixerSlot } from '../renderer/mixerCatalog'

export class TeamsView {
  private selectedSlot: { side: TeamSide; slot: 0 | 1 | 2 } | null = null
  private presetTab: PresetCategory = 's19-meta'
  private randomMode: 'pure' | 'chaos' = 'pure'
  private morphTargetId: string | null = null

  onLaunchBattle?: () => void
  onEditInLab?: (axieId: string) => void
  onBalanceChanged?: () => void

  constructor(
    private root: HTMLElement,
    private store: RosterStore,
    private gacha?: GachaStore,
    private progression?: ProgressionStore,
  ) {
    this.render()
  }

  render() {
    const records = this.store.list()
    const { playerTeam, enemyTeam } = this.store.buildBattleTeams()
    const p1Ids = this.store.getTeamIds('player')
    const p2Ids = this.store.getTeamIds('enemy')

    const p1Val = validateTeamLoadout(playerTeam)
    const p2Val = validateTeamLoadout(enemyTeam)

    const calcTeamHp = (team: typeof playerTeam) => team.reduce((sum, u) => sum + u.maxHp, 0)

    const renderTeamColumn = (
      side: TeamSide,
      title: string,
      ids: [string, string, string],
      team: typeof playerTeam,
      val: typeof p1Val,
    ) => `
      <div class="team-col-card">
        <div class="team-col-head">
          <h3>${title}</h3>
          <span class="wood-plaque">HP: ${calcTeamHp(team)}</span>
        </div>

        <div class="team-val-banner ${val.valid ? 'is-ok' : 'is-err'}">
          ${val.valid ? '✓ Loadout Valid (Runes, Charms & PP)' : `⚠ ${val.errors.join(' | ')}`}
        </div>

        <div class="team-pedestals">
          ${(['Front', 'Mid', 'Back'] as const)
            .map((slotLabel, idx) => {
              const slot = idx as 0 | 1 | 2
              const selectedId = ids[slot]
              const rec = selectedId ? this.store.get(selectedId) : undefined
              const unit = team.find((u) => u.slot === slot)
              const rune = rec?.runeId ? getRuneById(rec.runeId) : undefined
              const pp = unit ? val.ppByAxie[unit.id] : { used: 0, max: 15 }
              const isPicked = this.selectedSlot?.side === side && this.selectedSlot?.slot === slot

              return `
              <div class="team-pedestal${isPicked ? ' is-picked' : ''}" data-side="${side}" data-slot="${slot}" draggable="true">
                <div class="pedestal-head">
                  <strong>${slotLabel}</strong>
                  <div class="pedestal-order-btns">
                    ${slot > 0 ? `<button type="button" class="wood-pill slot-swap-btn" data-side="${side}" data-slot="${slot}" data-dir="-1" title="Move Forward">◀</button>` : ''}
                    ${slot < 2 ? `<button type="button" class="wood-pill slot-swap-btn" data-side="${side}" data-slot="${slot}" data-dir="1" title="Move Back">▶</button>` : ''}
                    <span class="wood-pill">${pp.used}/${pp.max} PP</span>
                  </div>
                </div>
                <select class="team-slot-select" data-side="${side}" data-slot="${slot}">
                  <option value="" ${!selectedId ? 'selected' : ''}>— Empty (Buy in Shop / Altar) —</option>
                  ${records
                    .map(
                      (r) =>
                        `<option value="${r.id}" ${r.id === selectedId ? 'selected' : ''}>${r.name} (${r.axieClass})</option>`,
                    )
                    .join('')}
                </select>
                <div class="team-slot-meta">
                  <span>${rec ? `HP ${unit?.maxHp ?? 310} · ${getBodyDisplayName(rec.combo.body)}` : 'Empty Slot'}</span>
                  <span>Rune: ${rune ? `${rune.name}${rune.uniquePerTeam ? ' (Unique)' : ''}` : 'None'}</span>
                </div>
              </div>
            `
            })
            .join('')}
        </div>
      </div>
    `

    this.root.innerHTML = `
      <div class="teams-layout">
        <div class="teams-header">
          <div>
            <h2>Teams &amp; Pedestal Builder</h2>
            <p>Drag/drop pedestals (or tap two pedestals / ◀▶) to swap Front/Mid/Back formation, or drop Roster cards to assign.</p>
          </div>
          <button id="teams-launch-btn" type="button" class="glossy-btn is-play">Launch Battle Arena</button>
        </div>

        <div class="teams-grid">
          ${renderTeamColumn('player', 'Player 1 Squad', p1Ids, playerTeam, p1Val)}
          ${renderTeamColumn('enemy', 'Player 2 / AI Squad', p2Ids, enemyTeam, p2Val)}
        </div>

        <div class="preset-panel">
          <div class="preset-panel-head">
            <div class="preset-tabs">
              <button type="button" class="wood-pill${this.presetTab === 's19-meta' ? ' is-active' : ''}" data-preset-tab="s19-meta">S19 Elite 4 Meta (6)</button>
              <button type="button" class="wood-pill${this.presetTab === 'pure-archetype' ? ' is-active' : ''}" data-preset-tab="pure-archetype">Pure-Type Archetypes (8)</button>
            </div>
            <div class="random-team-controls">
              <button type="button" id="rand-mode-toggle" class="wood-pill" title="Toggle Pure vs Chaos Randomizer">
                Mode: ${this.randomMode === 'pure' ? 'Pure Class' : 'Chaos Mix'}
              </button>
              <button type="button" id="rand-team-p1" class="glossy-btn">🎲 Randomize P1</button>
              <button type="button" id="rand-team-p2" class="wood-pill">🎲 Randomize P2</button>
            </div>
          </div>
          <div class="preset-grid">
            ${TEAM_PRESETS.filter((p) => p.category === this.presetTab)
              .map(
                (p) => `
              <div class="preset-card">
                <strong>${p.name}</strong>
                <small>${p.desc}</small>
                <div class="preset-actions">
                  <button type="button" class="wood-pill preset-load-btn" data-preset-id="${p.id}" data-side="player">Load P1</button>
                  <button type="button" class="wood-pill preset-load-btn" data-preset-id="${p.id}" data-side="enemy">Load P2</button>
                </div>
              </div>
            `,
              )
              .join('')}
          </div>
        </div>

        <div class="roster-section">
          <h3>Saved Axie Roster (${records.length}) — Tap to Assign or Edit</h3>
          <div class="roster-grid">
            ${records
              .map(
                (r) => `
              <div class="roster-card" data-roster-id="${r.id}" draggable="true" style="border-top:3px solid ${AXIE_CLASSES[r.axieClass]?.color ?? '#f59e0b'}">
                <div class="roster-card-head">
                  <strong>${r.name}</strong>
                  <span>${r.axieClass}</span>
                </div>
                <small>Body: ${getBodyDisplayName(r.combo.body)}${r.morph && r.morph.battlesLeft > 0 ? ` · 🦋 Morph ${r.morph.slot} (${r.morph.battlesLeft} left)` : ''}</small>
                <small>${getPartDisplayName('horn', r.combo.horn)} · ${getPartDisplayName('mouth', r.combo.mouth)} · ${getPartDisplayName('back', r.combo.back)}</small>
                <div class="roster-card-actions">
                  <button type="button" class="wood-pill roster-assign-btn" data-id="${r.id}">Assign</button>
                  <button type="button" class="wood-pill roster-edit-btn" data-id="${r.id}">Edit in Lab</button>
                  <button type="button" class="wood-pill roster-morph-btn" data-id="${r.id}">🦋 Morph</button>
                  ${r.starterAxieId ? `<button type="button" class="wood-pill roster-awaken-btn" data-id="${r.id}">${r.awakened ? '⭐ Stage 1' : '☆ Awaken'}</button>` : ''}
                </div>
              </div>
            `,
              )
              .join('')}
          </div>
        </div>
        <div id="teams-morph-modal" class="pile-modal ${this.morphTargetId ? '' : 'hidden'}">
          <div class="wood-modal-card">
            <div class="pile-modal-head">
              <h3>🦋 10-Battle Meta Morph (${this.progression?.isSandbox() ? 'Free' : `${META_MORPH_COST} 🌙`})</h3>
              <button type="button" id="morph-close-btn" class="wood-pill">Close</button>
            </div>
            <div id="morph-modal-body"></div>
          </div>
        </div>
      </div>
    `

    this.root.querySelectorAll<HTMLSelectElement>('.team-slot-select').forEach((sel) => {
      sel.addEventListener('change', () => {
        const side = sel.dataset.side as TeamSide
        const slot = Number(sel.dataset.slot) as 0 | 1 | 2
        this.store.setTeamSlot(side, slot, sel.value)
        this.render()
      })
    })

    // Tap pedestal to select target slot (or tap second pedestal on same side to swap), or drag/drop to swap/assign
    this.root.querySelectorAll<HTMLElement>('.team-pedestal').forEach((ped) => {
      ped.addEventListener('dragstart', (e) => {
        const side = ped.dataset.side as TeamSide
        const slot = ped.dataset.slot ?? '0'
        e.dataTransfer?.setData('application/x-axie-slot', JSON.stringify({ side, slot: Number(slot) }))
      })

      ped.addEventListener('click', (e) => {
        const tag = (e.target as HTMLElement).tagName
        if (tag === 'SELECT' || tag === 'BUTTON') return
        const side = ped.dataset.side as TeamSide
        const slot = Number(ped.dataset.slot) as 0 | 1 | 2
        if (this.selectedSlot && this.selectedSlot.side === side && this.selectedSlot.slot !== slot) {
          this.store.swapTeamSlots(side, this.selectedSlot.slot, slot)
          this.selectedSlot = null
          this.render()
          return
        }
        this.selectedSlot =
          this.selectedSlot?.side === side && this.selectedSlot?.slot === slot
            ? null
            : { side, slot }
        this.render()
      })

      ped.addEventListener('dragover', (e) => e.preventDefault())
      ped.addEventListener('drop', (e) => {
        e.preventDefault()
        const side = ped.dataset.side as TeamSide
        const slot = Number(ped.dataset.slot) as 0 | 1 | 2

        const slotPayload = e.dataTransfer?.getData('application/x-axie-slot')
        if (slotPayload) {
          try {
            const parsed = JSON.parse(slotPayload) as { side: TeamSide; slot: 0 | 1 | 2 }
            if (parsed.side === side && parsed.slot !== slot) {
              this.store.swapTeamSlots(side, parsed.slot, slot)
              this.selectedSlot = null
              this.render()
              return
            }
          } catch {
            /* ignore */
          }
        }

        const rosterId = e.dataTransfer?.getData('text/plain')
        if (!rosterId) return
        this.store.setTeamSlot(side, slot, rosterId)
        this.selectedSlot = null
        this.render()
      })
    })

    this.root.querySelectorAll<HTMLButtonElement>('.slot-swap-btn').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation()
        const side = btn.dataset.side as TeamSide
        const slot = Number(btn.dataset.slot) as 0 | 1 | 2
        const dir = Number(btn.dataset.dir)
        const target = (slot + dir) as 0 | 1 | 2
        if (target >= 0 && target <= 2) {
          this.store.swapTeamSlots(side, slot, target)
          this.selectedSlot = null
          this.render()
        }
      })
    })

    this.root.querySelectorAll<HTMLElement>('.roster-card').forEach((card) => {
      card.addEventListener('dragstart', (e) => {
        if (card.dataset.rosterId) {
          e.dataTransfer?.setData('text/plain', card.dataset.rosterId)
        }
      })
    })

    this.root.querySelectorAll<HTMLButtonElement>('.roster-assign-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.id
        if (!id) return
        const target = this.selectedSlot ?? { side: 'player' as TeamSide, slot: 0 as const }
        this.store.setTeamSlot(target.side, target.slot, id)
        this.selectedSlot = null
        this.render()
      })
    })

    this.root.querySelector('#teams-launch-btn')?.addEventListener('click', () => {
      this.onLaunchBattle?.()
    })

    this.root.querySelectorAll<HTMLButtonElement>('[data-preset-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.presetTab = btn.dataset.presetTab === 'pure-archetype' ? 'pure-archetype' : 's19-meta'
        this.render()
      })
    })

    this.root.querySelector('#rand-mode-toggle')?.addEventListener('click', () => {
      this.randomMode = this.randomMode === 'pure' ? 'chaos' : 'pure'
      this.render()
    })

    this.root.querySelector('#rand-team-p1')?.addEventListener('click', () => {
      applyRandomTeamToRoster(this.store, this.randomMode, 'player')
      this.render()
    })

    this.root.querySelector('#rand-team-p2')?.addEventListener('click', () => {
      applyRandomTeamToRoster(this.store, this.randomMode, 'enemy')
      this.render()
    })

    this.root.querySelectorAll<HTMLButtonElement>('.preset-load-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.presetId
        const side = (btn.dataset.side as TeamSide) || 'player'
        if (id) {
          applyPresetToRoster(this.store, id, side)
          this.render()
        }
      })
    })

    this.root.querySelectorAll<HTMLButtonElement>('.roster-edit-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (btn.dataset.id) this.onEditInLab?.(btn.dataset.id)
      })
    })

    this.root.querySelectorAll<HTMLButtonElement>('.roster-awaken-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const rec = btn.dataset.id ? this.store.get(btn.dataset.id) : undefined
        if (!rec) return
        rec.awakened = !rec.awakened
        this.store.upsert(rec)
        this.render()
      })
    })

    this.root.querySelectorAll<HTMLButtonElement>('.roster-morph-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!btn.dataset.id) return
        this.morphTargetId = btn.dataset.id
        this.renderMorphModal()
        this.root.querySelector('#teams-morph-modal')?.classList.remove('hidden')
      })
    })

    this.root.querySelector('#morph-close-btn')?.addEventListener('click', () => {
      this.morphTargetId = null
      this.root.querySelector('#teams-morph-modal')?.classList.add('hidden')
    })
  }

  private renderMorphModal() {
    const body = this.root.querySelector<HTMLElement>('#morph-modal-body')
    if (!body || !this.morphTargetId) return
    const rec = this.store.get(this.morphTargetId)
    if (!rec) return
    const slots: PartSlot[] = ['Eyes', 'Ears', 'Horn', 'Mouth', 'Back', 'Tail']
    body.innerHTML = `
      <p><strong>${rec.name}</strong> (${rec.axieClass}) — Morph any 1 part for 10 battles:</p>
      <label class="settings-row">
        <span>Part Slot</span>
        <select id="morph-slot-select">
          ${slots.map((s) => `<option value="${s}">${s}</option>`).join('')}
        </select>
      </label>
      <label class="settings-row">
        <span>Target Part</span>
        <select id="morph-part-select"></select>
      </label>
      <button type="button" id="morph-confirm-btn" class="glossy-btn is-play">
        Apply Meta Morph (${this.progression?.isSandbox() ? 'Free (1337)' : `${META_MORPH_COST} 🌙`})
      </button>
    `
    const slotSel = body.querySelector<HTMLSelectElement>('#morph-slot-select')!
    const partSel = body.querySelector<HTMLSelectElement>('#morph-part-select')!
    const fillParts = () => {
      const s = slotSel.value.toLowerCase() as MixerSlot
      partSel.innerHTML = PARTS_BY_SLOT[s]
        .filter((p) => !p.collectibleTag)
        .slice(0, 60)
        .map((p) => `<option value="${p.value}">${p.label} (${p.partClass})</option>`)
        .join('')
    }
    slotSel.addEventListener('change', fillParts)
    fillParts()

    body.querySelector('#morph-confirm-btn')?.addEventListener('click', () => {
      if (!this.gacha) return
      const ok = applyPartMorph(
        this.store,
        rec.id,
        slotSel.value as PartSlot,
        partSel.value,
        this.gacha,
        !!this.progression?.isSandbox(),
      )
      if (ok) {
        this.morphTargetId = null
        this.onBalanceChanged?.()
        this.render()
      }
    })
  }
}
