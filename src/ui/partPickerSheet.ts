import { assetUrl } from '../loader/AssetLoader'
import { getPartCardMeta } from '../engine'
import { PARTS_BY_SLOT, getPartDisplayName, type MixerSlot } from '../renderer'

const CLASS_FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'aquatic', label: 'Aquatic' },
  { key: 'beast', label: 'Beast' },
  { key: 'plant', label: 'Plant' },
  { key: 'bird', label: 'Bird' },
  { key: 'bug', label: 'Bug' },
  { key: 'reptile', label: 'Reptile' },
  { key: 'collectible', label: '✨ Collectible' },
] as const

export function getClassIconUrl(clsLower: string): string {
  const c = clsLower.toLowerCase()
  if (c === 'mech') return assetUrl('/assets/axie-class-icon/hidden_1.png')
  if (c === 'dawn') return assetUrl('/assets/axie-class-icon/hidden_2.png')
  if (c === 'dusk') return assetUrl('/assets/axie-class-icon/hidden_3.png')
  return assetUrl(`/assets/axie-class-icon/${c}.png`)
}

export function renderPartButtonInner(slot: MixerSlot, skinValue: string): string {
  const meta = getPartCardMeta(slot, skinValue)
  const displayName = meta?.name ?? getPartDisplayName(slot, skinValue)
  const partCls = (meta?.partClass ?? skinValue.split('-')[0] ?? 'aquatic').toLowerCase()
  const art = assetUrl(meta?.artUrl ?? `/assets/axie-part-icon/${partCls}-${slot}.png`)
  const clsIcon = getClassIconUrl(partCls)
  const cost = meta?.cost ?? 1
  return `
    <img class="part-btn-thumb" src="${art}" alt="${displayName}" />
    <span class="part-btn-name">${displayName}</span>
    <img class="part-btn-cls" src="${clsIcon}" alt="${partCls}" />
    <span class="part-btn-cost">${cost}⚡</span>
  `
}

export function openPartPickerSheet(opts: {
  slot: MixerSlot
  currentValue: string
  excludeCollectibles?: boolean
  onSelect: (skinValue: string) => void
}) {
  const { slot, currentValue, excludeCollectibles, onSelect } = opts
  document.querySelector('.part-picker-backdrop')?.remove()

  const backdrop = document.createElement('div')
  backdrop.className = 'part-picker-backdrop'
  let activeFilter = 'all'

  const allParts = PARTS_BY_SLOT[slot].filter(
    (p) => !excludeCollectibles || !p.collectibleTag,
  )

  const renderRows = () => {
    const filtered = allParts.filter((p) => {
      if (activeFilter === 'all') return true
      if (activeFilter === 'collectible') return !!p.collectibleTag
      return p.partClass.toLowerCase() === activeFilter
    })
    const listEl = backdrop.querySelector<HTMLElement>('.part-picker-list')
    if (!listEl) return
    listEl.innerHTML = filtered
      .map((p) => {
        const meta = getPartCardMeta(slot, p.value)
        const name = meta?.name ?? getPartDisplayName(slot, p.value)
        const clsLower = (meta?.partClass ?? p.partClass).toLowerCase()
        const art = assetUrl(meta?.artUrl ?? `/assets/axie-part-icon/${clsLower}-${slot}.png`)
        const clsIcon = getClassIconUrl(clsLower)
        const cost = meta?.cost ?? 1
        const desc = meta?.description ?? `${name} (${p.partClass})`
        const isCurrent = p.value === currentValue
        return `
          <button type="button" class="part-picker-row${isCurrent ? ' is-current' : ''}" data-val="${p.value}">
            <img class="part-row-art" src="${art}" alt="${name}" loading="lazy" />
            <div class="part-row-info">
              <div class="part-row-title">
                <strong>${name}</strong>
                ${p.collectibleTag ? `<span class="part-row-tag">✨ ${p.collectibleTag}</span>` : ''}
              </div>
              <small class="part-row-desc">${desc}</small>
            </div>
            <div class="part-row-meta">
              <img class="part-row-cls" src="${clsIcon}" alt="${p.partClass}" />
              <span class="part-row-cost">${cost}⚡</span>
            </div>
          </button>
        `
      })
      .join('')

    listEl.querySelectorAll<HTMLButtonElement>('.part-picker-row').forEach((row) => {
      row.addEventListener('click', () => {
        const val = row.dataset.val
        if (val) onSelect(val)
        backdrop.remove()
      })
    })
  }

  backdrop.innerHTML = `
    <div class="part-picker-sheet" role="dialog" aria-label="Select ${slot} part">
      <div class="pile-modal-head">
        <h3>Select ${slot.toUpperCase()} Part</h3>
        <button type="button" class="wood-pill part-picker-close">Close</button>
      </div>
      <div class="part-picker-filters">
        ${CLASS_FILTERS.filter((f) => !excludeCollectibles || f.key !== 'collectible')
          .map(
            (f) =>
              `<button type="button" class="wood-pill part-filter-chip${f.key === 'all' ? ' is-active' : ''}" data-filter="${f.key}">${f.label}</button>`,
          )
          .join('')}
      </div>
      <div class="part-picker-list"></div>
    </div>
  `

  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) backdrop.remove()
  })
  backdrop.querySelector('.part-picker-close')?.addEventListener('click', () => backdrop.remove())
  backdrop.querySelectorAll<HTMLButtonElement>('.part-filter-chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      activeFilter = chip.dataset.filter ?? 'all'
      backdrop
        .querySelectorAll('.part-filter-chip')
        .forEach((c) => c.classList.toggle('is-active', c === chip))
      renderRows()
    })
  })

  document.body.appendChild(backdrop)
  renderRows()
}
