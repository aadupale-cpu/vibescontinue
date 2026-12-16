import {
  AXIE_CLASSES,
  NIGHTMARE_ACCESSORIES,
  NIGHTMARE_BODY_KEY,
  TEAM_PRESETS,
  applyPresetToRoster,
  applyRandomTeamToRoster,
  buildCardsForCombo,
  computeOriginsAxieHp,
  countNightmareParts,
  getAxieCollectibleTier,
  getNightmareEvolutionChance,
  getRuneById,
  getShinyNightmareChance,
  hasUnlockedNightmareAccessories,
  isNightmareEligiblePart,
  validateTeamLoadout,
  type AxieClass,
  type BattleRuleset,
  type GridPosIndex,
  type NightmareAccessoryId,
  type PartSlot,
  type PresetCategory,
  type RosterStore,
  type TeamSide,
} from '../engine'
import { assetUrl } from '../loader/AssetLoader'
import { renderAxiePreviewDataUrl } from '../renderer'
import { GameIcon, escapeHtml } from './gamePrimitives'
import {
  META_MORPH_COST,
  applyClassMorph,
  applyPartMorph,
  getActiveMorphs,
  type GachaStore,
  type ProgressionStore,
  type SanctuaryStore,
} from '../meta'
import {
  DAILY_BOND_XP_CAP,
  MAX_BOND_LEVEL,
  NIGHTMARE_BODY_HARD_PITY,
  buildRuneUnlockProgress,
  canStartPartEvolution,
  claimPartEvolution,
  countEvolvedParts,
  devolveAxiePart,
  formatRemainingTime,
  getClassBondRuneMilestones,
  getGateForIncubation,
  getNextEvolutionGate,
  getSpeedUpShardCost,
  isEvolutionReadyToClaim,
  isRuneUnlocked,
  sandboxForcePartVariant,
  sandboxMaxBondAndEvolveAll,
  sandboxToggleNightmareBody,
  speedUpPartEvolution,
  startPartEvolution,
  xpToNextBondLevel,
} from '../systems'
import { PARTS_BY_SLOT, getBodyDisplayName, getPartDisplayName, type MixerSlot } from '../renderer/mixerCatalog'
import { openPartPickerSheet, renderPartButtonInner } from './partPickerSheet'
import { renderGeneScannerHtml } from './geneScannerPanel'

export class TeamsView {
  private selectedSlot: { side: TeamSide; slot: 0 | 1 | 2 } | null = null
  private selectedPad: { side: TeamSide; pos: GridPosIndex } | null = null
  private activeSide: TeamSide = 'player'
  private bottomTab: 'roster' | 'presets' = 'roster'
  private presetTab: PresetCategory = 's19-meta'
  private previewRuleset: BattleRuleset = 'origins'
  private randomMode: 'pure' | 'chaos' = 'pure'
  private morphTargetId: string | null = null
  private evoTargetId: string | null = null
  private evoModalTab: 'evo' | 'genes' = 'evo'
  private previewCache = new Map<string, string>()
  private previewToken = 0

  onLaunchBattle?: () => void
  onEditInLab?: (axieId: string) => void
  onBalanceChanged?: () => void

  constructor(
    private root: HTMLElement,
    private store: RosterStore,
    private gacha?: GachaStore,
    private progression?: ProgressionStore,
    private sanctuary?: SanctuaryStore,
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

    const calcTeamHp = (ids: [string, string, string]) =>
      ids.reduce((sum, id) => {
        const rec = id ? this.store.get(id) : undefined
        if (!rec) return sum
        if (this.previewRuleset === 'classic') {
          return sum + (AXIE_CLASSES[rec.axieClass]?.baseHp ?? 310)
        }
        return sum + computeOriginsAxieHp(rec).battleTotalHp
      }, 0)

    const activeIds = this.activeSide === 'player' ? p1Ids : p2Ids
    const activeTeam = this.activeSide === 'player' ? playerTeam : enemyTeam
    const activeVal = this.activeSide === 'player' ? p1Val : p2Val
    const activeSet = new Set(activeIds.filter(Boolean))

    this.root.innerHTML = `
      <div class="teams-shell">
        <section class="teams-arena-zone">
          <img class="teams-arena-bg" src="${assetUrl('/backgrounds/stages/stage_01.webp')}" alt="" />
          <div class="teams-arena-top">
            <div class="teams-side-pills">
              <button type="button" class="wood-pill${this.activeSide === 'player' ? ' is-active' : ''}" data-teams-side="player">P1 Squad</button>
              <button type="button" class="wood-pill${this.activeSide === 'enemy' ? ' is-active' : ''}" data-teams-side="enemy">P2 / AI</button>
            </div>
            <div class="teams-side-pills">
              <button type="button" class="wood-pill${this.previewRuleset === 'origins' ? ' is-active' : ''}" data-teams-mode="origins">Origins</button>
              <button type="button" class="wood-pill${this.previewRuleset === 'classic' ? ' is-active' : ''}" data-teams-mode="classic">Classic</button>
            </div>
            <span class="g-badge">${GameIcon('heart', 13)}<span>${calcTeamHp(activeIds)}</span></span>
            <button id="teams-launch-btn" type="button" class="g-btn g-btn-primary g-btn-sm">${GameIcon('sword', 14)}<span>FIGHT!</span></button>
          </div>

          <div class="teams-val-strip ${this.previewRuleset === 'classic' || activeVal.valid ? 'is-ok' : 'is-err'}">
            ${
              this.previewRuleset === 'classic'
                ? 'Classic: 4 cards/Axie · No Runes/Charms'
                : activeVal.valid
                  ? 'Origins Squad Ready · Tap pedestal to select/swap'
                  : activeVal.errors.join(' | ')
            }
          </div>

          <div class="teams-pedestal-stage">
            ${([2, 1, 0] as const)
              .map((slot) => {
                const slotLabel = slot === 0 ? 'Front' : slot === 1 ? 'Mid' : 'Back'
                const selectedId = activeIds[slot]
                const rec = selectedId ? this.store.get(selectedId) : undefined
                const unit = activeTeam.find((u) => u.slot === slot)
                const rune = rec?.runeId ? getRuneById(rec.runeId) : undefined
                const pp = unit ? activeVal.ppByAxie[unit.id] : { used: 0, max: 15 }
                const isPicked = this.selectedSlot?.side === this.activeSide && this.selectedSlot?.slot === slot
                const cachedUrl = rec ? this.previewCache.get(rec.id) : undefined
                return `
                  <div class="team-pedestal teams-stage-pedestal${isPicked ? ' is-picked' : ''}" data-side="${this.activeSide}" data-slot="${slot}" draggable="true">
                    <div class="teams-ped-head">
                      <strong>${slotLabel}</strong>
                      <span class="g-badge">${pp.used}/${pp.max} PP</span>
                    </div>
                    <div class="teams-ped-sprite">
                      ${
                        rec
                          ? `<img class="teams-ped-img${cachedUrl ? ' is-loaded' : ''}" data-axie-preview="${rec.id}" ${cachedUrl ? `src="${cachedUrl}"` : ''} alt="${escapeHtml(rec.name)}" />`
                          : `<span class="teams-ped-empty">Tap Roster to Assign</span>`
                      }
                    </div>
                    <div class="teams-ped-foot">
                      <strong>${rec ? escapeHtml(rec.name) : 'Empty'}</strong>
                      <small>${rec ? `${rec.axieClass}${rune ? ` · ${rune.name}` : ''}` : 'Slot'}</small>
                      <div class="pedestal-order-btns">
                        ${slot > 0 ? `<button type="button" class="wood-pill slot-swap-btn" data-side="${this.activeSide}" data-slot="${slot}" data-dir="-1">◀</button>` : ''}
                        ${slot < 2 ? `<button type="button" class="wood-pill slot-swap-btn" data-side="${this.activeSide}" data-slot="${slot}" data-dir="1">▶</button>` : ''}
                      </div>
                    </div>
                  </div>
                `
              })
              .join('')}
          </div>
        </section>

        <section class="teams-tray-zone">
          <div class="teams-tray-head">
            <div class="teams-side-pills">
              <button type="button" class="wood-pill${this.bottomTab === 'roster' ? ' is-active' : ''}" data-teams-tab="roster">My Roster (${records.length})</button>
              <button type="button" class="wood-pill${this.bottomTab === 'presets' ? ' is-active' : ''}" data-teams-tab="presets">Meta Presets</button>
            </div>
            <div class="random-team-controls">
              <button type="button" id="rand-mode-toggle" class="wood-pill">${this.randomMode === 'pure' ? 'Pure' : 'Chaos'}</button>
              <button type="button" id="rand-team-p1" class="g-btn g-btn-gold g-btn-sm">${GameIcon('dice', 14)}<span>Rand P1</span></button>
              <button type="button" id="rand-team-p2" class="g-btn g-btn-wood g-btn-sm">${GameIcon('dice', 14)}<span>P2</span></button>
            </div>
          </div>

          <div class="teams-tray-scroll">
            ${
              this.bottomTab === 'roster'
                ? `
                <div class="roster-grid">
                  ${records
                    .map((r) => {
                      const pet = this.sanctuary?.ensurePet(r.id)
                      const evCount = countEvolvedParts(r.partStages)
                      const readyClaim = pet ? isEvolutionReadyToClaim(pet.evolvingPart) : false
                      const inSquad = activeSet.has(r.id)
                      const cachedUrl = this.previewCache.get(r.id)
                      return `
                        <div class="roster-card${inSquad ? ' is-in-squad' : ''}" data-roster-id="${r.id}" draggable="true" style="border-top:3px solid ${AXIE_CLASSES[r.axieClass]?.color ?? '#f59e0b'}">
                          <div class="roster-card-head">
                            <strong>${escapeHtml(r.name)}</strong>
                            <span>${r.axieClass}${inSquad ? ' · IN SQUAD' : ''}</span>
                          </div>
                          <div class="roster-mini-row">
                            <img class="roster-mini-img${cachedUrl ? ' is-loaded' : ''}" data-axie-preview="${r.id}" ${cachedUrl ? `src="${cachedUrl}"` : ''} alt="" />
                            <div class="roster-mini-meta">
                              <small>${getBodyDisplayName(r.combo.body)} · ★ ${evCount}/6</small>
                              <small>${getPartDisplayName('horn', r.combo.horn)} · ${getPartDisplayName('back', r.combo.back)}</small>
                            </div>
                          </div>
                          <div class="roster-card-actions">
                            <button type="button" class="g-btn g-btn-primary g-btn-sm roster-assign-btn" data-id="${r.id}">Assign</button>
                            <button type="button" class="wood-pill roster-edit-btn" data-id="${r.id}">Lab</button>
                            <button type="button" class="wood-pill roster-morph-btn" data-id="${r.id}">${GameIcon('butterfly', 13)}</button>
                            ${
                              this.sanctuary
                                ? `<button type="button" class="${readyClaim ? 'glossy-btn is-claim-glow' : 'wood-pill'} roster-evo-btn" data-id="${r.id}">${readyClaim ? 'Claim S2' : `★ ${evCount}/6`}</button>`
                                : ''
                            }
                            ${r.starterAxieId ? `<button type="button" class="wood-pill roster-awaken-btn" data-id="${r.id}">${r.awakened ? 'S1' : 'Awaken'}</button>` : ''}
                          </div>
                        </div>
                      `
                    })
                    .join('')}
                </div>
              `
                : `
                <div class="preset-panel">
                  <div class="preset-tabs" style="margin-bottom:8px">
                    <button type="button" class="wood-pill${this.presetTab === 's19-meta' ? ' is-active' : ''}" data-preset-tab="s19-meta">S19 Elite 4 Meta (6)</button>
                    <button type="button" class="wood-pill${this.presetTab === 'pure-archetype' ? ' is-active' : ''}" data-preset-tab="pure-archetype">Pure-Type Archetypes (8)</button>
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
              `
            }
          </div>
        </section>

        <div id="teams-evo-modal" class="pile-modal ${this.evoTargetId ? '' : 'hidden'}">
          <div class="wood-modal-card">
            <div class="pile-modal-head">
              <h3>★ Stage 2 Part Evolution</h3>
              <button type="button" id="teams-evo-close-btn" class="wood-pill">Close</button>
            </div>
            <div id="teams-evo-body" class="codex-list"></div>
          </div>
        </div>
        <div id="teams-morph-modal" class="pile-modal ${this.morphTargetId ? '' : 'hidden'}">
          <div class="wood-modal-card">
            <div class="pile-modal-head">
              <h3>${GameIcon('butterfly', 15)} 10-Battle Meta Morph (${this.progression?.isSandbox() ? 'Free' : `${META_MORPH_COST}`})</h3>
              <button type="button" id="morph-close-btn" class="wood-pill">Close</button>
            </div>
            <div id="morph-modal-body"></div>
          </div>
        </div>
      </div>
    `

    this.root.querySelectorAll<HTMLButtonElement>('[data-teams-side]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.activeSide = btn.dataset.teamsSide === 'enemy' ? 'enemy' : 'player'
        this.selectedSlot = null
        this.render()
      })
    })
    this.root.querySelectorAll<HTMLButtonElement>('[data-teams-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.bottomTab = btn.dataset.teamsTab === 'presets' ? 'presets' : 'roster'
        this.render()
      })
    })

    const tok = ++this.previewToken
    for (const r of records) {
      if (this.previewCache.has(r.id)) continue
      void renderAxiePreviewDataUrl(r).then((url) => {
        if (!url || tok !== this.previewToken) return
        this.previewCache.set(r.id, url)
        this.root.querySelectorAll<HTMLImageElement>(`img[data-axie-preview="${r.id}"]`).forEach((img) => {
          img.src = url
          img.classList.add('is-loaded')
        })
      })
    }

    this.root.querySelectorAll<HTMLSelectElement>('.team-slot-select').forEach((sel) => {
      sel.addEventListener('change', () => {
        const side = sel.dataset.side as TeamSide
        const slot = Number(sel.dataset.slot) as 0 | 1 | 2
        this.store.setTeamSlot(side, slot, sel.value)
        this.render()
      })
    })

    this.root.querySelectorAll<HTMLElement>('.formation-pad').forEach((pad) => {
      pad.addEventListener('dragstart', (e) => {
        const side = pad.dataset.side as TeamSide
        const slot = pad.dataset.slot
        if (!slot) return
        e.dataTransfer?.setData('application/x-axie-pad', JSON.stringify({ side, slot: Number(slot) }))
      })
      pad.addEventListener('dragover', (e) => e.preventDefault())
      pad.addEventListener('drop', (e) => {
        e.preventDefault()
        const side = pad.dataset.side as TeamSide
        const pos = Number(pad.dataset.pos) as GridPosIndex
        const raw = e.dataTransfer?.getData('application/x-axie-pad')
        if (!raw) return
        try {
          const parsed = JSON.parse(raw) as { side: TeamSide; slot: 0 | 1 | 2 }
          if (parsed.side === side) {
            this.store.setTeamSlotPosition(side, parsed.slot, pos)
            this.selectedPad = null
            this.render()
          }
        } catch {
          /* ignore */
        }
      })
      pad.addEventListener('click', () => {
        const side = pad.dataset.side as TeamSide
        const pos = Number(pad.dataset.pos) as GridPosIndex
        const slotStr = pad.dataset.slot
        if (this.selectedPad && this.selectedPad.side === side) {
          const prevPos = this.selectedPad.pos
          if (prevPos !== pos) {
            const positions = this.store.getTeamPositions(side)
            const ids = this.store.getTeamIds(side)
            const movingSlot = positions.findIndex((p, idx) => p === prevPos && !!ids[idx])
            if (movingSlot >= 0) {
              this.store.setTeamSlotPosition(side, movingSlot as 0 | 1 | 2, pos)
              this.selectedPad = null
              this.render()
              return
            }
          }
          this.selectedPad = null
          this.render()
          return
        }
        if (slotStr) {
          this.selectedPad = { side, pos }
          this.render()
        }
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
        const target = this.selectedSlot ?? { side: this.activeSide, slot: 0 as const }
        this.store.setTeamSlot(target.side, target.slot, id)
        this.selectedSlot = null
        this.render()
      })
    })

    this.root.querySelectorAll<HTMLButtonElement>('[data-teams-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.previewRuleset = btn.dataset.teamsMode === 'classic' ? 'classic' : 'origins'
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

    this.root.querySelectorAll<HTMLButtonElement>('.roster-evo-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!btn.dataset.id) return
        this.evoTargetId = btn.dataset.id
        this.renderEvoModal()
        this.root.querySelector('#teams-evo-modal')?.classList.remove('hidden')
      })
    })

    this.root.querySelector('#teams-evo-close-btn')?.addEventListener('click', () => {
      this.evoTargetId = null
      this.root.querySelector('#teams-evo-modal')?.classList.add('hidden')
    })

    if (this.evoTargetId) {
      this.renderEvoModal()
    }
  }

  private renderEvoModal() {
    const body = this.root.querySelector<HTMLElement>('#teams-evo-body')
    if (!body || !this.evoTargetId || !this.sanctuary || !this.gacha) return
    const rec = this.store.get(this.evoTargetId)
    if (!rec) return
    const pet = this.sanctuary.ensurePet(rec.id)
    const sandbox = !!this.progression?.isSandbox()
    const evolvedCount = countEvolvedParts(rec.partStages)
    const nextGate = getNextEvolutionGate(evolvedCount)
    const nextXp = xpToNextBondLevel(pet.bondLevel)
    const xpPct =
      pet.bondLevel >= MAX_BOND_LEVEL
        ? 100
        : Math.min(100, Math.round((pet.bondXp / Math.max(1, nextXp)) * 100))
    const ev = pet.evolvingPart
    const evReady = isEvolutionReadyToClaim(ev)
    const incGate = getGateForIncubation(rec.partStages)
    const speedCost = ev ? (sandbox ? 0 : getSpeedUpShardCost(ev, incGate.shardCost)) : 0
    const slots: PartSlot[] = ['Eyes', 'Ears', 'Horn', 'Mouth', 'Back', 'Tail']
    const bondProgress = buildRuneUnlockProgress({
      highestTowerFloor: 0,
      roster: this.store,
      sanctuary: this.sanctuary,
      sandbox,
    })
    const bondMystics = getClassBondRuneMilestones(rec.axieClass)

    const incHtml = ev
      ? evReady
        ? `
          <div class="evo-inc-card is-ready">
            <div>
              <strong>★ ${ev.slot} Stage 2 Ready!</strong>
              <small>Tap Claim to finalize Stage 2 stats &amp; art.</small>
            </div>
            <button type="button" id="teams-evo-claim-btn" class="glossy-btn is-claim-glow">★ Claim Stage 2</button>
          </div>
        `
        : `
          <div class="evo-inc-card">
            <div>
              <strong>⏳ Incubating ${ev.slot} → Stage 2</strong>
              <small>Remaining: ${formatRemainingTime(ev.endsAt)}</small>
            </div>
            <button type="button" id="teams-evo-speedup-btn" class="wood-pill is-speedup-btn">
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
    const ALL_CLASSES: AxieClass[] = ['Aquatic', 'Beast', 'Bird', 'Bug', 'Plant', 'Reptile', 'Mech', 'Dawn', 'Dusk']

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
    const fmtDiff = (slotIdx: number, isS2: boolean) => {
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
      <div class="evo-drawer-tabs">
        <button type="button" class="wood-pill teams-evo-tab${this.evoModalTab === 'evo' ? ' is-active' : ''}" data-tevotab="evo">★ Stage 2 Evolution</button>
        <button type="button" class="wood-pill teams-evo-tab${this.evoModalTab === 'genes' ? ' is-active' : ''}" data-tevotab="genes">🧬 Gene Scanner</button>
      </div>
      ${
        this.evoModalTab === 'genes'
          ? renderGeneScannerHtml(rec, pet.bondLevel, sandbox, this.store)
          : `
      <div class="evo-section">
        <div class="evo-bond-header">
          <strong>${rec.name} (${rec.classMorph ? `${rec.axieClass}→${rec.classMorph}` : rec.axieClass})</strong>
          <div class="sanc-card-badges">
            <span class="bond-lv-badge">Bond Lv ${pet.bondLevel}/${MAX_BOND_LEVEL}</span>
            <span class="daily-cap-pill">${pet.dailyBondXpEarned}/${DAILY_BOND_XP_CAP} today</span>
          </div>
        </div>
        <div class="collectible-perk-banner">
          <span class="collectible-tier-pill">${tierPerks.badgeIcon} ${tierPerks.label}</span>
          <span>❤️ <b>${hpInfo.battleTotalHp} HP</b> (400${hpInfo.collectibleHp ? `+${hpInfo.collectibleHp} Col` : ''}${hpInfo.stage2Hp ? `+${hpInfo.stage2Hp} S2` : ''}${hpInfo.charmHp ? `+${hpInfo.charmHp} Charm` : ''}${hpInfo.runeHp ? `+${hpInfo.runeHp} Rune` : ''})</span>
          <span>Morphs: <b>${activeMorphs.length}/${tierPerks.maxMorphSlots}</b></span>
          <span>AFK: <b>+${Math.round(tierPerks.sanctuaryAfkBonus * 100)}%</b></span>
          ${hasNmBody ? '<span class="nm-badge-inline">🔥 Nightmare Body</span>' : `<span class="daily-cap-pill">NM Body Pity: ${rec.nightmareDevolutions ?? 0}/${NIGHTMARE_BODY_HARD_PITY}</span>`}
        </div>
        <div class="nm-odds-strip">
          <span>🔥 Wings of Nightmare Odds: <b>${nmChancePct}%</b> (Bond Lv ${pet.bondLevel})</span>
          <span>✨ Shiny: <b>${shinyChancePct}%</b>${hasNmBody ? ' (Body Boost!)' : ''}</span>
          <span>🔥 Flames: <b>${sandbox ? '∞' : darkFlames}</b></span>
        </div>
        <div class="bond-xp-bar-wrap">
          <div class="bond-xp-bar-fill" style="width:${xpPct}%"></div>
          <span class="bond-xp-bar-text">${pet.bondLevel >= MAX_BOND_LEVEL ? 'MAX BOND LV 60' : `${pet.bondXp} / ${nextXp} XP`}</span>
        </div>
        <small class="evo-next-gate">
          ${
            nextGate
              ? `Next Stage 2 (${nextGate.step}/6): Requires Bond Lv ${nextGate.minBondLevel} &amp; ${nextGate.shardCost} 🌙 (${nextGate.durationHours}h)`
              : '★ All 6 Parts Evolved to Stage 2!'
          }
        </small>
        <div class="bond-rune-track">
          ${bondMystics
            .slice(0, 4)
            .map((r) => {
              const ok = isRuneUnlocked(r, bondProgress)
              return `<span class="rune-milestone-chip is-mystic${ok ? ' is-unlocked' : ' is-locked'}">${ok ? '✓' : '🔒'} ${r.name} (${r.unlockCondition.label})</span>`
            })
            .join('')}
        </div>
        ${
          sandbox
            ? `
            <div class="evo-sandbox-bar">
              <button type="button" id="teams-evo-sandbox-btn" class="wood-pill is-stage2-btn">🧪 Max Lv60 &amp; Stage 2</button>
              <button type="button" id="teams-evo-sb-nm" class="wood-pill nm-sandbox-btn">🔥 Force Nightmare</button>
              <button type="button" id="teams-evo-sb-shiny" class="wood-pill shiny-sandbox-btn">✨ Force Shiny</button>
              <button type="button" id="teams-evo-sb-body" class="wood-pill">${hasNmBody ? '🖤 Body: Nightmare ✓' : '🖤 Toggle NM Body'}</button>
              <button type="button" id="teams-evo-sb-flames" class="wood-pill">+5 🔥 Flames</button>
            </div>
            `
            : ''
        }
        ${incHtml}
        <div class="evo-slots-grid">
          ${slots
            .map((slot, slotIdx) => {
              const slotLower = slot.toLowerCase() as 'eyes' | 'ears' | 'horn' | 'mouth' | 'back' | 'tail'
              const curStage = rec.awakened || rec.partStages?.[slot] === 2 ? 2 : 1
              const variant = rec.partVariants?.[slot] ?? 'normal'
              const eligible = isNightmareEligiblePart(slot, rec.combo[slotLower])
              const chk = canStartPartEvolution({
                rec,
                slot,
                bondLevel: pet.bondLevel,
                evolvingPart: ev,
                shards: this.gacha!.wallet.shards,
                sandbox,
              })
              const variantBadge =
                variant === 'shiny_nightmare'
                  ? '<span class="shiny-nm-badge">✨ Shiny NM</span>'
                  : variant === 'nightmare'
                    ? '<span class="nm-badge-inline">🔥 Nightmare</span>'
                    : eligible
                      ? '<span class="nm-elig-pill">🌙 NM-Eligible</span>'
                      : ''
              const lbl =
                curStage === 2
                  ? '★ Stage 2'
                  : ev?.slot === slot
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
                    ${fmtDiff(slotIdx, curStage === 2)}
                  </div>
                  <div class="evo-slot-actions">
                    <button type="button" class="wood-pill teams-evo-part-btn${curStage === 2 ? ' is-stage2-btn' : ''}" data-slot="${slot}" ${!chk.ok ? 'disabled' : ''}>
                      ${lbl}
                    </button>
                    ${
                      curStage === 2
                        ? `<button type="button" class="wood-pill teams-devolve-btn" data-slot="${slot}" title="Spend 1 Dark Flame to devolve to Stage 1 (${variant !== 'normal' ? '15% Nightmare Body chance, 5-pity' : 're-roll Stage 2'})">🔥 Devolve</button>`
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
            <strong>Nightmare Accessories (${nmCounts.total}/2 NM Parts)</strong>
            <small>${accUnlocked ? 'Unlocked ✓' : 'Evolve 2+ Nightmare parts to unlock'}</small>
          </div>
          <div class="nm-acc-row">
            <button type="button" class="wood-pill teams-nm-acc-btn${!rec.nightmareAccessory ? ' is-stage2-btn' : ''}" data-acc="" ${!accUnlocked ? 'disabled' : ''}>None</button>
            ${NIGHTMARE_ACCESSORIES.map(
              (acc) => `
              <button type="button" class="wood-pill teams-nm-acc-btn${rec.nightmareAccessory === acc.id ? ' is-stage2-btn' : ''}" data-acc="${acc.id}" ${!accUnlocked ? 'disabled' : ''} title="${acc.desc}">
                ${acc.icon} ${acc.name}
              </button>
            `,
            ).join('')}
          </div>
        </div>

        ${
          tierPerks.canClassMorph || sandbox
            ? `
            <label class="settings-row">
              <span>👑 Mystic Class Morph (Battle)</span>
              <select id="teams-class-morph-sel">
                <option value="">Base (${rec.axieClass})</option>
                ${ALL_CLASSES.map((c) => `<option value="${c}" ${rec.classMorph === c ? 'selected' : ''}>${c}</option>`).join('')}
              </select>
            </label>
            `
            : ''
        }
        <small id="teams-evo-msg" class="ruleset-hint"></small>
      </div>
      `
      }
    `

    body.querySelectorAll<HTMLButtonElement>('.teams-evo-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.evoModalTab = btn.dataset.tevotab === 'genes' ? 'genes' : 'evo'
        this.renderEvoModal()
      })
    })
    if (this.evoModalTab === 'genes') return

    const msgEl = body.querySelector<HTMLElement>('#teams-evo-msg')!
    body.querySelector('#teams-evo-sandbox-btn')?.addEventListener('click', () => {
      sandboxMaxBondAndEvolveAll({
        roster: this.store,
        axieId: rec.id,
        pet,
        savePet: () => this.sanctuary!.save(),
      })
      this.render()
    })
    body.querySelector('#teams-evo-sb-nm')?.addEventListener('click', () => {
      for (const s of slots) {
        sandboxForcePartVariant({ roster: this.store, axieId: rec.id, slot: s, variant: 'nightmare' })
      }
      this.render()
    })
    body.querySelector('#teams-evo-sb-shiny')?.addEventListener('click', () => {
      for (const s of slots) {
        sandboxForcePartVariant({ roster: this.store, axieId: rec.id, slot: s, variant: 'shiny_nightmare' })
      }
      this.render()
    })
    body.querySelector('#teams-evo-sb-body')?.addEventListener('click', () => {
      sandboxToggleNightmareBody({ roster: this.store, axieId: rec.id })
      this.render()
    })
    body.querySelector('#teams-evo-sb-flames')?.addEventListener('click', () => {
      this.gacha!.addDarkFlames(5)
      this.onBalanceChanged?.()
      this.render()
    })
    body.querySelectorAll<HTMLButtonElement>('.teams-devolve-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const slot = btn.dataset.slot as PartSlot
        const res = devolveAxiePart({
          roster: this.store,
          axieId: rec.id,
          slot,
          darkFlames: this.gacha!.wallet.darkFlames ?? 0,
          spendDarkFlame: () => this.gacha!.spendDarkFlame(sandbox),
          sandbox,
        })
        if (res.ok) {
          this.onBalanceChanged?.()
          this.render()
          const nextMsg = this.root.querySelector<HTMLElement>('#teams-evo-msg')
          if (nextMsg) nextMsg.textContent = res.message
        } else {
          msgEl.textContent = res.message
        }
      })
    })
    body.querySelectorAll<HTMLButtonElement>('.teams-nm-acc-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const val = (btn.dataset.acc || null) as NightmareAccessoryId | null
        const fresh = this.store.get(rec.id)
        if (!fresh) return
        this.store.upsert({ ...fresh, nightmareAccessory: val })
        this.render()
      })
    })
    body.querySelector<HTMLSelectElement>('#teams-class-morph-sel')?.addEventListener('change', (ev) => {
      const cls = ((ev.target as HTMLSelectElement).value || null) as AxieClass | null
      applyClassMorph(this.store, rec.id, cls, sandbox)
      this.render()
    })
    body.querySelector('#teams-evo-claim-btn')?.addEventListener('click', () => {
      const res = claimPartEvolution({
        roster: this.store,
        axieId: rec.id,
        pet,
        savePet: () => this.sanctuary!.save(),
      })
      if (res.ok) {
        this.render()
        const nextMsg = this.root.querySelector<HTMLElement>('#teams-evo-msg')
        if (nextMsg) nextMsg.textContent = res.message
      } else {
        msgEl.textContent = res.message
      }
    })
    body.querySelector('#teams-evo-speedup-btn')?.addEventListener('click', () => {
      const res = speedUpPartEvolution({
        roster: this.store,
        axieId: rec.id,
        pet,
        savePet: () => this.sanctuary!.save(),
        shards: this.gacha!.wallet.shards,
        spendShards: (n) => this.gacha!.spendShards(n, sandbox),
        sandbox,
      })
      if (res.ok) {
        this.onBalanceChanged?.()
        this.render()
        const nextMsg = this.root.querySelector<HTMLElement>('#teams-evo-msg')
        if (nextMsg) nextMsg.textContent = res.message
      } else {
        msgEl.textContent = res.message
      }
    })
    body.querySelectorAll<HTMLButtonElement>('.teams-evo-part-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const slot = btn.dataset.slot as PartSlot
        const res = startPartEvolution({
          roster: this.store,
          axieId: rec.id,
          slot,
          pet,
          savePet: () => this.sanctuary!.save(),
          shards: this.gacha!.wallet.shards,
          spendShards: (n) => this.gacha!.spendShards(n, sandbox),
          sandbox,
        })
        if (res.ok) {
          this.onBalanceChanged?.()
          this.render()
        } else {
          msgEl.textContent = res.message
        }
      })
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
      <div class="settings-row">
        <span>Target Part</span>
        <button type="button" id="morph-part-btn" class="part-picker-btn"></button>
      </div>
      <button type="button" id="morph-confirm-btn" class="glossy-btn is-play">
        Apply Meta Morph (${this.progression?.isSandbox() ? 'Free (1337)' : `${META_MORPH_COST} 🌙`})
      </button>
    `
    const slotSel = body.querySelector<HTMLSelectElement>('#morph-slot-select')!
    const partBtn = body.querySelector<HTMLButtonElement>('#morph-part-btn')!
    let selectedPart = PARTS_BY_SLOT[slotSel.value.toLowerCase() as MixerSlot].find((p) => !p.collectibleTag)?.value ?? ''
    const syncMorphBtn = () => {
      const s = slotSel.value.toLowerCase() as MixerSlot
      partBtn.innerHTML = renderPartButtonInner(s, selectedPart)
    }
    slotSel.addEventListener('change', () => {
      const s = slotSel.value.toLowerCase() as MixerSlot
      selectedPart = PARTS_BY_SLOT[s].find((p) => !p.collectibleTag)?.value ?? ''
      syncMorphBtn()
    })
    partBtn.addEventListener('click', () => {
      const s = slotSel.value.toLowerCase() as MixerSlot
      openPartPickerSheet({
        slot: s,
        currentValue: selectedPart,
        excludeCollectibles: true,
        onSelect: (val) => {
          selectedPart = val
          syncMorphBtn()
        },
      })
    })
    syncMorphBtn()

    body.querySelector('#morph-confirm-btn')?.addEventListener('click', () => {
      if (!this.gacha || !selectedPart) return
      const ok = applyPartMorph(
        this.store,
        rec.id,
        slotSel.value as PartSlot,
        selectedPart,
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
