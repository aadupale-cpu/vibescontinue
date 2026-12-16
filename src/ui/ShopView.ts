import { AXIE_CLASSES, type RosterStore } from '../engine'
import { SHOP_REFRESH_COST, type GachaStore, type ProgressionStore, type ShopStore } from '../meta'
import { DARK_FLAME_SHOP_COST } from '../systems'
import { getBodyDisplayName, getPartDisplayName, renderAxiePreviewDataUrl } from '../renderer'
import { GameIcon, escapeHtml } from './gamePrimitives'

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
      <div class="shop-bazaar-shell">
        <header class="shop-bazaar-head">
          <div class="shop-bazaar-title">
            <strong>Daily Axie Bazaar</strong>
            <small>Daily Rotation (${this.shop.state.dateKey}) · Swipe pedestals</small>
          </div>
          <div class="shop-wallet-bar">
            <span class="g-badge">${GameIcon('moonshard', 14)}<span>${shardsLabel}</span></span>
            <span class="g-badge">${GameIcon('flame', 14)}<span>${darkFlames}</span></span>
            <button type="button" id="shop-buy-darkflame-btn" class="g-btn g-btn-danger g-btn-sm">
              ${GameIcon('flame', 13)}<span>${sandbox ? 'Free' : `${DARK_FLAME_SHOP_COST}`}</span>
            </button>
            <button type="button" id="shop-refresh-btn" class="g-btn g-btn-wood g-btn-sm">
              ${GameIcon('dice', 13)}<span>${sandbox ? 'Free' : `${SHOP_REFRESH_COST}`}</span>
            </button>
          </div>
        </header>

        <div class="shop-bazaar-stage">
          ${items
            .map((item) => {
              const color = AXIE_CLASSES[item.record.axieClass]?.color ?? '#f59e0b'
              const priceText = sandbox ? 'Free' : `${item.price}`
              return `
                <article class="shop-pedestal-card${item.sold ? ' is-sold' : ''}" style="--cls-accent:${color}">
                  <div class="shop-ped-top">
                    <span class="g-badge">${item.label}</span>
                    <strong>${item.record.axieClass}</strong>
                  </div>
                  <div class="shop-ped-visual">
                    <div class="shop-ped-glow"></div>
                    <img class="axie-preview-img" data-shop-preview="${item.slotIndex}" alt="${escapeHtml(item.record.name)}" />
                    ${item.sold ? '<span class="shop-sold-stamp">SOLD</span>' : ''}
                  </div>
                  <div class="shop-ped-info">
                    <h3>${escapeHtml(item.record.name)}</h3>
                    <small>${getBodyDisplayName(item.record.combo.body)}</small>
                    <small>${getPartDisplayName('horn', item.record.combo.horn)} · ${getPartDisplayName('back', item.record.combo.back)} · ${getPartDisplayName('tail', item.record.combo.tail)}</small>
                  </div>
                  <button type="button" class="g-btn g-btn-gold shop-buy-btn" data-slot="${item.slotIndex}" ${item.sold ? 'disabled' : ''}>
                    ${item.sold ? 'Sold' : `${GameIcon('moonshard', 14)}<span>Buy · ${priceText}</span>`}
                  </button>
                </article>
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
