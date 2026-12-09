import { AXIE_CLASSES, type RosterStore } from '../engine'
import { SHOP_REFRESH_COST, type GachaStore, type ProgressionStore, type ShopStore } from '../meta'
import { DARK_FLAME_SHOP_COST } from '../systems'
import { getBodyDisplayName, getPartDisplayName, renderAxiePreviewDataUrl } from '../renderer'

export class ShopView {
  private previewToken = 0
  onBalanceChanged?: () => void

  constructor(
    private root: HTMLElement,
    private shop: ShopStore,
    private gacha: GachaStore,
    private roster: RosterStore,
    private progression: ProgressionStore,
  ) {
    this.render()
  }

  render() {
    const sandbox = this.progression.isSandbox()
    const shardsLabel = sandbox ? '∞' : `${this.gacha.wallet.shards}`
    const darkFlames = this.gacha.wallet.darkFlames ?? 0
    const items = this.shop.state.items

    this.root.innerHTML = `
      <div class="shop-layout">
        <div class="shop-header">
          <div>
            <h2>Daily Rotating Axie Shop</h2>
            <p>Refreshes daily (${this.shop.state.dateKey}). Guaranteed: 3 Hybrids, 1 Pure-Type, 1 Mystic/Collectible (Mixed).</p>
          </div>
          <div class="shop-wallet-bar">
            <span class="res-pill">🌙 ${shardsLabel}</span>
            <span class="res-pill is-dark-flame-pill">🔥 ${darkFlames} Dark Flame${darkFlames === 1 ? '' : 's'}</span>
            <button type="button" id="shop-refresh-btn" class="wood-pill">
              🔄 Refresh (${sandbox ? 'Free' : `${SHOP_REFRESH_COST} 🌙`})
            </button>
          </div>
        </div>

        <div class="shop-consumable-bar">
          <div class="shop-consumable-info">
            <span class="shop-consumable-icon">🔥</span>
            <div>
              <strong>Dark Flame <small class="nm-badge-inline">Wings of Nightmare</small></strong>
              <p>Devolve a Stage 2 part back to Stage 1 to re-roll Nightmare / Shiny Nightmare. Devolving Nightmare parts has a 15% chance (5-pity) to awaken the Nightmare Body! Also awarded at Tower F50, F75, &amp; F100.</p>
            </div>
          </div>
          <button type="button" id="shop-buy-darkflame-btn" class="glossy-btn is-play shop-df-btn">
            Buy 🔥 Dark Flame · ${sandbox ? 'Free (1337)' : `${DARK_FLAME_SHOP_COST} 🌙`}
          </button>
        </div>

        <div class="shop-grid">
          ${items
            .map((item) => {
              const color = AXIE_CLASSES[item.record.axieClass]?.color ?? '#f59e0b'
              const priceText = sandbox ? 'Free (1337)' : `${item.price} 🌙`
              return `
                <div class="shop-card${item.sold ? ' is-sold' : ''}" style="border-top:4px solid ${color}">
                  <div class="shop-card-top">
                    <span class="wood-pill">${item.label}</span>
                    <strong>${item.record.axieClass}</strong>
                  </div>
                  <div class="axie-preview-box">
                    <img class="axie-preview-img" data-shop-preview="${item.slotIndex}" alt="${item.record.name}" />
                  </div>
                  <h3>${item.record.name}</h3>
                  <small>Body: ${getBodyDisplayName(item.record.combo.body)}</small>
                  <small>${getPartDisplayName('eyes', item.record.combo.eyes)} · ${getPartDisplayName('ears', item.record.combo.ears)} · ${getPartDisplayName('horn', item.record.combo.horn)}</small>
                  <small>${getPartDisplayName('mouth', item.record.combo.mouth)} · ${getPartDisplayName('back', item.record.combo.back)} · ${getPartDisplayName('tail', item.record.combo.tail)}</small>
                  <button type="button" class="glossy-btn is-play shop-buy-btn" data-slot="${item.slotIndex}" ${item.sold ? 'disabled' : ''}>
                    ${item.sold ? 'Sold' : `Buy · ${priceText}`}
                  </button>
                </div>
              `
            })
            .join('')}
        </div>
      </div>
    `

    this.root.querySelector('#shop-refresh-btn')?.addEventListener('click', () => {
      if (this.shop.manualRefresh(this.gacha, sandbox)) {
        this.onBalanceChanged?.()
        this.render()
      }
    })
    this.root.querySelector('#shop-buy-darkflame-btn')?.addEventListener('click', () => {
      if (this.shop.buyDarkFlame(this.gacha, sandbox)) {
        this.onBalanceChanged?.()
        this.render()
      }
    })

    this.root.querySelectorAll<HTMLButtonElement>('.shop-buy-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.slot)
        const bought = this.shop.buySlot(idx, this.gacha, this.roster, sandbox)
        if (bought) {
          this.onBalanceChanged?.()
          this.render()
        }
      })
    })

    const token = ++this.previewToken
    for (const item of items) {
      void renderAxiePreviewDataUrl(item.record).then((url) => {
        if (!url || token !== this.previewToken) return
        const img = this.root.querySelector<HTMLImageElement>(
          `img[data-shop-preview="${item.slotIndex}"]`,
        )
        if (img) {
          img.src = url
          img.classList.add('is-loaded')
        }
      })
    }
  }
}
