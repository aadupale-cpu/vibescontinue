import { AXIE_CLASSES, type RosterStore } from '../engine'
import {
  BANNER_CONFIG,
  SALVAGE_RARE_SHARDS,
  SOFT_PITY_START,
  SSR_PITY_THRESHOLD,
  type GachaBannerId,
  type GachaPullResult,
  type GachaStore,
  type ProgressionStore,
} from '../meta'
import { getBodyDisplayName, getPartDisplayName, renderAxiePreviewDataUrl } from '../renderer'

export class GachaView {
  private activeBanner: GachaBannerId = 'mystic-secret'
  private previewToken = 0
  private walletEl!: HTMLElement
  private pityEl!: HTMLElement
  private pityFillEl!: HTMLElement
  private eggStageEl!: HTMLElement
  private eggIconEl!: HTMLElement
  private resultsEl!: HTMLElement
  private statusEl!: HTMLElement

  onRosterChanged?: () => void
  onBalanceChanged?: () => void
  onEditInLab?: (axieId: string) => void

  constructor(
    private root: HTMLElement,
    private gacha: GachaStore,
    private roster: RosterStore,
    private progression?: ProgressionStore,
  ) {
    this.root.innerHTML = this.template()
    this.bind()
    this.refresh()
  }

  private q<T extends HTMLElement>(sel: string): T {
    const el = this.root.querySelector<T>(sel)
    if (!el) throw new Error(`Missing GachaView element: ${sel}`)
    return el
  }

  private template(): string {
    return `
      <div class="gacha-layout">
        <div class="gacha-top-bar">
          <div>
            <h2>Offline Summon Altar</h2>
            <p>Hatch Axies offline using Moonshards &amp; Summon Tickets earned from battles.</p>
          </div>
          <div id="gacha-wallet" class="gacha-wallet"></div>
        </div>

        <div class="gacha-pity-bar">
          <span id="gacha-pity-text">SSR Pity: 0 / ${SSR_PITY_THRESHOLD}</span>
          <div class="pity-track"><div id="gacha-pity-fill" class="pity-fill"></div></div>
        </div>

        <div class="gacha-banners">
          <button type="button" class="banner-card" data-banner="lunacia-standard">
            <span class="banner-tag">100 🌙 · 1.5% SSR</span>
            <h3>Lunacia Standard</h3>
            <p>All 9 classes, standard bodies &amp; Runes. Guaranteed Epic+ on 10x; 100-pull SSR pity (soft pity pull ${SOFT_PITY_START}+).</p>
          </button>
          <button type="button" class="banner-card is-active" data-banner="mystic-secret">
            <span class="banner-tag is-gold">150 🌙 · 2.0% SSR</span>
            <h3>Mystic &amp; Secret</h3>
            <p>Boosted Mech / Dawn / Dusk + Collectible bodies &amp; Mystic/Japan/Xmas/Summer/Agamo parts.</p>
          </button>
        </div>

        <div class="gacha-actions">
          <button id="gacha-pull-1" type="button" class="glossy-btn is-play lan-sm-btn">Summon 1x (1 Ticket or 150 🌙)</button>
          <button id="gacha-pull-10" type="button" class="glossy-btn is-end-turn lan-sm-btn">Summon 10x (1500 🌙)</button>
          <button id="gacha-salvage" type="button" class="wood-pill">Salvage Non-Team Rares (+${SALVAGE_RARE_SHARDS} 🌙)</button>
        </div>

        <div id="gacha-status" class="gacha-status">Select a banner and summon!</div>

        <div id="gacha-egg-stage" class="gacha-egg-stage hidden">
          <div id="gacha-egg-burst" class="gacha-egg-burst"></div>
          <div id="gacha-egg-icon" class="gacha-egg">🥚</div>
          <span>Channeling Lunacia Altar…</span>
        </div>

        <div id="gacha-results" class="gacha-results-grid"></div>
      </div>
    `
  }

  private bind() {
    this.walletEl = this.q('#gacha-wallet')
    this.pityEl = this.q('#gacha-pity-text')
    this.pityFillEl = this.q('#gacha-pity-fill')
    this.eggStageEl = this.q('#gacha-egg-stage')
    this.eggIconEl = this.q('#gacha-egg-icon')
    this.resultsEl = this.q('#gacha-results')
    this.statusEl = this.q('#gacha-status')

    this.root.querySelectorAll<HTMLButtonElement>('.banner-card').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.activeBanner = btn.dataset.banner as GachaBannerId
        this.root.querySelectorAll('.banner-card').forEach((b) =>
          b.classList.toggle('is-active', b === btn),
        )
        this.refresh()
      })
    })

    this.q('#gacha-pull-1').addEventListener('click', () => void this.doPull(1))
    this.q('#gacha-pull-10').addEventListener('click', () => void this.doPull(10))
    this.q('#gacha-salvage').addEventListener('click', () => {
      const res = this.gacha.salvageNonTeamRares(this.roster)
      this.statusEl.textContent =
        res.salvaged > 0
          ? `Salvaged ${res.salvaged} non-team Rare Axie(s) for +${res.shardsGained} Moonshards!`
          : 'No non-team Rare Axies available to salvage.'
      this.refresh()
      this.onRosterChanged?.()
      this.onBalanceChanged?.()
    })
  }

  private async doPull(count: 1 | 10) {
    const sandbox = !!this.progression?.isSandbox()
    if (!this.gacha.canAfford(this.activeBanner, count, sandbox)) {
      this.statusEl.textContent = 'Insufficient Moonshards / Summon Tickets! Farm Sanctuary or win battles.'
      return
    }
    this.resultsEl.innerHTML = ''
    this.eggStageEl.classList.remove('hidden', 'burst-rare', 'burst-epic', 'burst-ssr')
    this.eggIconEl.textContent = '🥚'
    this.statusEl.textContent = `Summoning ${count}x from ${BANNER_CONFIG[this.activeBanner].label}…`

    await new Promise((r) => setTimeout(r, 420))
    const pulls = this.gacha.pull(this.activeBanner, count, this.roster, sandbox)
    const bestRarity = pulls.some((p) => p.rarity === 'SSR')
      ? 'ssr'
      : pulls.some((p) => p.rarity === 'Epic')
        ? 'epic'
        : 'rare'
    this.eggIconEl.textContent = bestRarity === 'ssr' ? '✨🐣✨' : bestRarity === 'epic' ? '🌟🐣' : '🐣'
    this.eggStageEl.classList.add(`burst-${bestRarity}`)
    await new Promise((r) => setTimeout(r, 450))
    this.eggStageEl.classList.add('hidden')

    this.renderResults(pulls)
    this.refresh()
    this.onRosterChanged?.()
    this.onBalanceChanged?.()
    const ssrCount = pulls.filter((p) => p.rarity === 'SSR').length
    this.statusEl.textContent = `Hatched ${pulls.length} Axie(s)!${ssrCount > 0 ? ` ★ ${ssrCount} SSR!` : ''}`
  }

  private renderResults(pulls: GachaPullResult[]) {
    this.resultsEl.innerHTML = pulls
      .map(
        (p) => `
      <div class="gacha-pull-card rarity-${p.rarity.toLowerCase()}" style="border-top:3px solid ${AXIE_CLASSES[p.record.axieClass]?.color ?? '#f59e0b'}">
        <div class="gacha-pull-head">
          <span class="rarity-badge rarity-${p.rarity.toLowerCase()}">${p.rarity}${p.isPity ? ' (PITY)' : ''}</span>
          <span>${p.record.axieClass}</span>
        </div>
        <div class="axie-preview-box">
          <img class="axie-preview-img" data-gacha-preview="${p.record.id}" alt="${p.record.name}" />
        </div>
        <strong>${p.record.name}</strong>
        <small>Body: ${getBodyDisplayName(p.record.combo.body)}</small>
        <small>${getPartDisplayName('horn', p.record.combo.horn)} · ${getPartDisplayName('back', p.record.combo.back)} · ${getPartDisplayName('tail', p.record.combo.tail)}</small>
        <button type="button" class="wood-pill roster-edit-btn" data-id="${p.record.id}">Inspect in Lab</button>
      </div>
    `,
      )
      .join('')

    this.resultsEl.querySelectorAll<HTMLButtonElement>('.roster-edit-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (btn.dataset.id) this.onEditInLab?.(btn.dataset.id)
      })
    })

    const token = ++this.previewToken
    for (const p of pulls) {
      void renderAxiePreviewDataUrl(p.record).then((url) => {
        if (!url || token !== this.previewToken) return
        const img = this.resultsEl.querySelector<HTMLImageElement>(
          `img[data-gacha-preview="${p.record.id}"]`,
        )
        if (img) {
          img.src = url
          img.classList.add('is-loaded')
        }
      })
    }
  }

  refresh() {
    const w = this.gacha.wallet
    const sandbox = !!this.progression?.isSandbox()
    const cost = BANNER_CONFIG[this.activeBanner].singleCost
    this.walletEl.innerHTML = `
      <span class="res-pill">🌙 ${sandbox ? '∞' : w.shards} Shards</span>
      <span class="res-pill">🎫 ${sandbox ? '∞' : w.tickets} Tickets</span>
    `
    this.q('#gacha-pull-1').textContent = sandbox
      ? 'Summon 1x (Free Sandbox)'
      : `Summon 1x (1 🎫 or ${cost} 🌙)`
    this.q('#gacha-pull-10').textContent = sandbox
      ? 'Summon 10x (Free Sandbox)'
      : `Summon 10x (${cost * 10} 🌙)`
    const softNote = w.pity + 1 >= SOFT_PITY_START ? ' · SOFT PITY ACTIVE!' : ''
    this.pityEl.textContent = `SSR Pity: ${w.pity} / ${SSR_PITY_THRESHOLD} (Total Pulls: ${w.totalPulls})${softNote}`
    this.pityFillEl.style.width = `${Math.min(100, (w.pity / SSR_PITY_THRESHOLD) * 100)}%`
  }
}
