export type GameIconName =
  | 'moonshard'
  | 'ticket'
  | 'flame'
  | 'sword'
  | 'shield'
  | 'heart'
  | 'apple'
  | 'berry'
  | 'sparkles'
  | 'star'
  | 'crown'
  | 'skull'
  | 'trophy'
  | 'gear'
  | 'save'
  | 'user'
  | 'back'
  | 'close'
  | 'edit'
  | 'copy'
  | 'trash'
  | 'upload'
  | 'download'
  | 'dice'
  | 'shop'
  | 'book'
  | 'leaf'
  | 'egg'
  | 'map'
  | 'lab'
  | 'teams'
  | 'play'
  | 'gamepad'
  | 'music'
  | 'volume'
  | 'mute'
  | 'scroll'
  | 'lock'
  | 'check'
  | 'chest'
  | 'target'
  | 'bolt'
  | 'dna'
  | 'butterfly'
  | 'chevron-left'
  | 'chevron-right'

export function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

const ICON_PATHS: Record<GameIconName, string> = {
  moonshard: '<path d="M15.5 3.5a8.5 8.5 0 1 0 5 15.4A7 7 0 0 1 15.5 3.5z" fill="#fde047" stroke="#b45309" stroke-width="1.6" stroke-linejoin="round"/>',
  ticket: '<path d="M3 8a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-2a2 2 0 0 0 0-4V8z" fill="#38bdf8" stroke="#0369a1" stroke-width="1.6"/><path d="M9 6v12" stroke="#0369a1" stroke-width="1.5" stroke-dasharray="2 2"/>',
  flame: '<path d="M12 2.5c2.5 3 5 5.6 5 9.2a5 5 0 1 1-10 0c0-2.3 1.2-4.3 2.5-5.7.2 1.6 1 2.5 2 2.7-.4-2.2.1-4.3.5-6.2z" fill="#fb923c" stroke="#9a3412" stroke-width="1.5" stroke-linejoin="round"/>',
  sword: '<path d="M19 3l-6 6m-2 2l-6 6m1 1l-2 2m11-11l3-3m-6 6l3 3m-7 1l-3-3" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>',
  shield: '<path d="M12 3l7 3v5.5c0 4.6-3 7.9-7 9.5-4-1.6-7-4.9-7-9.5V6l7-3z" fill="#38bdf8" fill-opacity="0.25" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/>',
  heart: '<path d="M12 20s-7-4.4-8.5-8.5A4.7 4.7 0 0 1 12 6.8a4.7 4.7 0 0 1 8.5 4.7C19 15.6 12 20 12 20z" fill="#fb7185" stroke="#be123c" stroke-width="1.5" stroke-linejoin="round"/>',
  apple: '<path d="M12 7c2.5-2 6-.5 6 4.5 0 4.2-2.6 8.5-6 8.5s-6-4.3-6-8.5C6 6.5 9.5 5 12 7z" fill="#f43f5e" stroke="#881337" stroke-width="1.5"/><path d="M12 7c0-2 1.4-3.5 3-4" stroke="#4ade80" stroke-width="1.8" stroke-linecap="round"/>',
  berry: '<circle cx="12" cy="13" r="6" fill="#6366f1" stroke="#312e81" stroke-width="1.6"/><path d="M9.5 6.5L12 8l2.5-1.5" stroke="#4ade80" stroke-width="1.8" stroke-linecap="round"/>',
  sparkles: '<path d="M12 3l1.7 4.3L18 9l-4.3 1.7L12 15l-1.7-4.3L6 9l4.3-1.7L12 3zM18.5 15l.9 2.1 2.1.9-2.1.9-.9 2.1-.9-2.1-2.1-.9 2.1-.9.9-2.1z" fill="#fde047" stroke="#ca8a04" stroke-width="1.2" stroke-linejoin="round"/>',
  star: '<path d="M12 3l2.6 5.4 6 .9-4.3 4.2 1 6-5.3-2.8-5.3 2.8 1-6L3.4 9.3l6-.9L12 3z" fill="#fbbf24" stroke="#b45309" stroke-width="1.5" stroke-linejoin="round"/>',
  crown: '<path d="M3 17h18l-1.5-9-4.5 4-3-6-3 6-4.5-4L3 17z" fill="#fbbf24" stroke="#92400e" stroke-width="1.6" stroke-linejoin="round"/>',
  skull: '<path d="M12 3a7 7 0 0 0-7 7c0 2.6 1.4 4.8 3.5 6v2.5h7V16c2.1-1.2 3.5-3.4 3.5-6a7 7 0 0 0-7-7z" fill="#f8fafc" stroke="#334155" stroke-width="1.6"/><circle cx="9.5" cy="10.5" r="1.4" fill="#0f172a"/><circle cx="14.5" cy="10.5" r="1.4" fill="#0f172a"/>',
  trophy: '<path d="M7 4h10v5a5 5 0 0 1-10 0V4zM7 6H4v2a3 3 0 0 0 3 3M17 6h3v2a3 3 0 0 1-3 3M12 14v4M8 20h8" fill="#fbbf24" fill-opacity="0.25" stroke="#fbbf24" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
  gear: '<circle cx="12" cy="12" r="3.2" stroke="currentColor" stroke-width="2"/><path d="M12 2.5v2.3M12 19.2v2.3M4.9 4.9l1.6 1.6M17.5 17.5l1.6 1.6M2.5 12h2.3M19.2 12h2.3M4.9 19.1l1.6-1.6M17.5 6.5l1.6-1.6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  save: '<path d="M5 3h11l3 3v13a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z" fill="currentColor" fill-opacity="0.16" stroke="currentColor" stroke-width="1.8"/><path d="M8 3v5h7V3M7 21v-6h10v6" stroke="currentColor" stroke-width="1.7"/>',
  user: '<circle cx="12" cy="8" r="4" fill="currentColor" fill-opacity="0.2" stroke="currentColor" stroke-width="1.8"/><path d="M4.5 20a7.5 7.5 0 0 1 15 0" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
  back: '<path d="M15 5l-7 7 7 7" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>',
  close: '<path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"/>',
  edit: '<path d="M15.5 4.5l4 4L8 20H4v-4L15.5 4.5z" fill="currentColor" fill-opacity="0.15" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>',
  copy: '<rect x="8" y="8" width="11" height="12" rx="2" stroke="currentColor" stroke-width="1.8"/><path d="M15 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h3" stroke="currentColor" stroke-width="1.8"/>',
  trash: '<path d="M4 6h16M9 6V4h6v2M7 6l1 14h8l1-14" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
  upload: '<path d="M12 16V4m0 0l-4 4m4-4l4 4M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>',
  download: '<path d="M12 4v12m0 0l-4-4m4 4l4-4M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>',
  dice: '<rect x="4" y="4" width="16" height="16" rx="3.5" fill="currentColor" fill-opacity="0.15" stroke="currentColor" stroke-width="1.8"/><circle cx="9" cy="9" r="1.3" fill="currentColor"/><circle cx="15" cy="9" r="1.3" fill="currentColor"/><circle cx="12" cy="12" r="1.3" fill="currentColor"/><circle cx="9" cy="15" r="1.3" fill="currentColor"/><circle cx="15" cy="15" r="1.3" fill="currentColor"/>',
  shop: '<path d="M4 9l1.5-5h13L20 9v2a2.5 2.5 0 0 1-5 0 2.5 2.5 0 0 1-5 0 2.5 2.5 0 0 1-5 0V9zM5 13v7h14v-7" fill="currentColor" fill-opacity="0.15" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>',
  book: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H12v17H6.5A2.5 2.5 0 0 0 4 22V5.5zM20 5.5A2.5 2.5 0 0 0 17.5 3H12v17h5.5a2.5 2.5 0 0 1 2.5 2.5V5.5z" fill="currentColor" fill-opacity="0.15" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>',
  leaf: '<path d="M19 4C11 4 5 10 5 18c0 .5.4 1 1 1 8 0 14-6 14-14 0-.6-.4-1-1-1z" fill="#4ade80" fill-opacity="0.3" stroke="#22c55e" stroke-width="1.8"/><path d="M5 19l9-9" stroke="#22c55e" stroke-width="1.6" stroke-linecap="round"/>',
  egg: '<path d="M12 3c3.8 0 6.5 5.4 6.5 10a6.5 6.5 0 1 1-13 0c0-4.6 2.7-10 6.5-10z" fill="#fef3c7" fill-opacity="0.25" stroke="#fde047" stroke-width="1.8"/>',
  map: '<path d="M3 6l6-2.5 6 2.5 6-2.5v14.5l-6 2.5-6-2.5-6 2.5V6z" fill="currentColor" fill-opacity="0.14" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>',
  lab: '<path d="M9 3h6M10 3v5l-5.2 9.2A2 2 0 0 0 6.5 20h11a2 2 0 0 0 1.7-2.8L14 8V3" fill="currentColor" fill-opacity="0.15" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
  teams: '<circle cx="9" cy="8" r="3" stroke="currentColor" stroke-width="1.8"/><circle cx="16" cy="9.5" r="2.5" stroke="currentColor" stroke-width="1.8"/><path d="M3.5 19a5.5 5.5 0 0 1 11 0M14 19a4.5 4.5 0 0 1 6.5-3.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
  play: '<path d="M7 4.5l12 7.5-12 7.5V4.5z" fill="currentColor" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>',
  gamepad: '<rect x="3" y="7" width="18" height="10" rx="4.5" fill="currentColor" fill-opacity="0.16" stroke="currentColor" stroke-width="1.8"/><path d="M8 10v4M6 12h4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><circle cx="15.5" cy="11" r="1" fill="currentColor"/><circle cx="17.5" cy="13" r="1" fill="currentColor"/>',
  music: '<path d="M9 17V6l10-2v11" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><circle cx="7" cy="17.5" r="2.5" stroke="currentColor" stroke-width="1.8"/><circle cx="17" cy="15.5" r="2.5" stroke="currentColor" stroke-width="1.8"/>',
  volume: '<path d="M4 10h4l5-4v12l-5-4H4v-4z" fill="currentColor" fill-opacity="0.2" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
  mute: '<path d="M4 10h4l5-4v12l-5-4H4v-4z" fill="currentColor" fill-opacity="0.2" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M16 9l5 6M21 9l-5 6" stroke="#fb7185" stroke-width="2" stroke-linecap="round"/>',
  scroll: '<path d="M6 4h11a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM8 9h7M8 13h7M8 17h4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
  lock: '<rect x="5" y="10" width="14" height="10" rx="2.5" fill="currentColor" fill-opacity="0.16" stroke="currentColor" stroke-width="1.8"/><path d="M8 10V7a4 4 0 0 1 8 0v3" stroke="currentColor" stroke-width="1.8"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>',
  chest: '<rect x="3" y="8" width="18" height="12" rx="2.5" fill="#b45309" fill-opacity="0.35" stroke="#fbbf24" stroke-width="1.8"/><path d="M3 12h18M12 10v4" stroke="#fde047" stroke-width="1.8" stroke-linecap="round"/>',
  target: '<circle cx="12" cy="12" r="8.5" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="12" r="4.5" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="12" r="1.5" fill="currentColor"/>',
  bolt: '<path d="M13 2L4.5 13H11l-1 9 8.5-11H12l1-9z" fill="#fde047" stroke="#ca8a04" stroke-width="1.4" stroke-linejoin="round"/>',
  dna: '<path d="M7 4c0 4 10 4 10 8s-10 4-10 8M17 4c0 4-10 4-10 8s10 4 10 8" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
  butterfly: '<path d="M12 7v10M12 11C8 6 3 6.5 4 11c.5 2.5 3.5 3.5 8 1M12 11c4-5 9-4.5 8 0-.5 2.5-3.5 3.5-8 1" fill="#c084fc" fill-opacity="0.3" stroke="#d8b4fe" stroke-width="1.6" stroke-linejoin="round"/>',
  'chevron-left': '<path d="M15 5l-7 7 7 7" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>',
  'chevron-right': '<path d="M9 5l7 7-7 7" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>',
}

export function GameIcon(name: GameIconName, size = 16, extraClass = ''): string {
  const path = ICON_PATHS[name] ?? ''
  return `<svg class="gi ${extraClass}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" aria-hidden="true">${path}</svg>`
}

export function GameBadge(text: string, variant: 'gold' | 'wood' | 'sky' | 'danger' = 'wood', icon?: GameIconName): string {
  return `<span class="g-badge g-badge-${variant}">${icon ? GameIcon(icon, 14) : ''}<span>${text}</span></span>`
}

export function GameButton(opts: {
  id?: string
  label: string
  variant?: 'primary' | 'gold' | 'wood' | 'danger' | 'glass'
  icon?: GameIconName
  extraClass?: string
  attrs?: string
}): string {
  const v = opts.variant ?? 'wood'
  return `<button type="button" ${opts.id ? `id="${opts.id}"` : ''} class="g-btn g-btn-${v} ${opts.extraClass ?? ''}" ${opts.attrs ?? ''}>${opts.icon ? GameIcon(opts.icon, 16) : ''}<span>${opts.label}</span></button>`
}

export function GamePanel(content: string, extraClass = ''): string {
  return `<div class="g-panel ${extraClass}">${content}</div>`
}

export function GameModal(opts: { id: string; title: string; body: string; closeId?: string; hidden?: boolean; cardClass?: string }): string {
  return `
    <div id="${opts.id}" class="pile-modal g-modal-backdrop ${opts.hidden !== false ? 'hidden' : ''}">
      <div class="wood-modal-card g-panel ${opts.cardClass ?? ''}">
        <div class="pile-modal-head">
          <h3>${opts.title}</h3>
          <button type="button" ${opts.closeId ? `id="${opts.closeId}"` : ''} class="g-btn g-btn-wood g-btn-sm">${GameIcon('close', 15)}</button>
        </div>
        ${opts.body}
      </div>
    </div>
  `
}

export function TopHudBar(leftHtml: string, rightHtml: string, extraClass = ''): string {
  return `<header class="g-top-hud ${extraClass}"><div class="g-hud-group">${leftHtml}</div><div class="g-hud-group">${rightHtml}</div></header>`
}
