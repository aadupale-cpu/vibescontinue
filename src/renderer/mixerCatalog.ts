import GenesData from '@axieinfinity/mixer/dist/data/axie-2d-v3-stuff-genes.json'
import type { AxieClass, AxieComboSpec } from '../engine'
import { PART_CARD_NAMES } from './partCardNames'

export interface MixerColorOption {
  index: number
  key: string
  axieClass: string
  primaryHex: string
  shadedHex: string
}

export interface MixerBodyOption {
  value: string
  label: string
  collectible: boolean
}

export interface MixerPartOption {
  value: string
  label: string
  partClass: string
  collectibleTag: string | null
}

export type MixerSlot = 'eyes' | 'ears' | 'horn' | 'mouth' | 'back' | 'tail'

export const CLASS_INFO: {
  id: AxieClass
  label: string
  hiddenCode: string | null
  color: string
  svgIcon: string
}[] = [
  {
    id: 'Aquatic',
    label: 'Aquatic',
    hiddenCode: null,
    color: '#0ea5e9',
    svgIcon: '<svg viewBox="0 0 24 24" width="16" height="16"><path fill="currentColor" d="M12 2C9 7 5 10.5 5 15a7 7 0 0 0 14 0c0-4.5-4-8-7-13z"/></svg>',
  },
  {
    id: 'Beast',
    label: 'Beast',
    hiddenCode: null,
    color: '#f59e0b',
    svgIcon: '<svg viewBox="0 0 24 24" width="16" height="16"><path fill="currentColor" d="M5 17c0-4 3-7 7-7s7 3 7 7-3 4-7 4-7 0-7-4zm2-9a2 2 0 1 1 0-4 2 2 0 0 1 0 4zm10 0a2 2 0 1 1 0-4 2 2 0 0 1 0 4z"/></svg>',
  },
  {
    id: 'Plant',
    label: 'Plant',
    hiddenCode: null,
    color: '#22c55e',
    svgIcon: '<svg viewBox="0 0 24 24" width="16" height="16"><path fill="currentColor" d="M17 3C11 3 6 8 6 14c0 2 .6 3.8 1.6 5.3L19 7.9C18.5 5.1 17.8 3 17 3zm-5 10.4L8.6 17c1.5 1 3.3 1.5 5.4 1.5 4.4 0 7-2.8 7-7.5 0-1-.2-2-.5-2.9L12 13.4z"/></svg>',
  },
  {
    id: 'Bird',
    label: 'Bird',
    hiddenCode: null,
    color: '#ec4899',
    svgIcon: '<svg viewBox="0 0 24 24" width="16" height="16"><path fill="currentColor" d="M21 6c-3 1-5 1-7 0-3-1.5-7 0-9 4l-3 2 3 2c1 4 5 6 9 5 4-1 6-5 6-9l1-4z"/></svg>',
  },
  {
    id: 'Bug',
    label: 'Bug',
    hiddenCode: null,
    color: '#ef4444',
    svgIcon: '<svg viewBox="0 0 24 24" width="16" height="16"><path fill="currentColor" d="M12 4a4 4 0 0 1 4 4v1h3v2h-2v2h2v2h-2.1A5 5 0 0 1 7.1 15H5v-2h2v-2H5V9h3V8a4 4 0 0 1 4-4z"/></svg>',
  },
  {
    id: 'Reptile',
    label: 'Reptile',
    hiddenCode: null,
    color: '#a855f7',
    svgIcon: '<svg viewBox="0 0 24 24" width="16" height="16"><path fill="currentColor" d="M12 3l6 4v10l-6 4-6-4V7l6-4zm0 4.5L9 9.5v5l3 2 3-2v-5l-3-2z"/></svg>',
  },
  {
    id: 'Mech',
    label: 'Mech',
    hiddenCode: 'hidden_1',
    color: '#94a3b8',
    svgIcon: '<svg viewBox="0 0 24 24" width="16" height="16"><path fill="currentColor" d="M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zm9 3v2l-2.2.6a7 7 0 0 1-.8 1.9l1.2 1.9-1.4 1.4-1.9-1.2a7 7 0 0 1-1.9.8L13 21h-2l-.6-2.2a7 7 0 0 1-1.9-.8l-1.9 1.2-1.4-1.4 1.2-1.9a7 7 0 0 1-.8-1.9L3 13v-2l2.2-.6a7 7 0 0 1 .8-1.9L4.8 6.6l1.4-1.4 1.9 1.2a7 7 0 0 1 1.9-.8L11 3h2l.6 2.2a7 7 0 0 1 1.9.8l1.9-1.2 1.4 1.4-1.2 1.9a7 7 0 0 1 .8 1.9L21 11z"/></svg>',
  },
  {
    id: 'Dawn',
    label: 'Dawn',
    hiddenCode: 'hidden_2',
    color: '#fde047',
    svgIcon: '<svg viewBox="0 0 24 24" width="16" height="16"><path fill="currentColor" d="M12 3l2.2 4.6L19 9.8l-3.6 3.5.9 5-4.3-2.3-4.3 2.3.9-5L5 9.8l4.8-2.2L12 3z"/></svg>',
  },
  {
    id: 'Dusk',
    label: 'Dusk',
    hiddenCode: 'hidden_3',
    color: '#14b8a6',
    svgIcon: '<svg viewBox="0 0 24 24" width="16" height="16"><path fill="currentColor" d="M14.5 3a8.5 8.5 0 1 0 6.5 14A7 7 0 0 1 14.5 3z"/></svg>',
  },
]

export const BODIES: MixerBodyOption[] = [
  { value: 'body-normal', label: 'Normal (Standard)', collectible: false },
  { value: 'body-fuzzy', label: 'Fuzzy (Standard)', collectible: false },
  { value: 'body-spiky', label: 'Spiky (Standard)', collectible: false },
  { value: 'body-curly', label: 'Curly (Standard)', collectible: false },
  { value: 'body-wetdog', label: 'Wetdog (Standard)', collectible: false },
  { value: 'body-sumo', label: 'Sumo (Standard)', collectible: false },
  { value: 'body-bigyak', label: 'Bigyak (Standard)', collectible: false },
  { value: 'body-mystic-normal', label: 'Mystic Normal (Collectible)', collectible: true },
  { value: 'body-mystic-fuzzy', label: 'Mystic Fuzzy (Collectible)', collectible: true },
  { value: 'body-frosty', label: 'Frosty (Collectible)', collectible: true },
  { value: 'body-summer', label: 'Summer (Collectible)', collectible: true },
  { value: 'body-agamo', label: 'Agamo (Collectible)', collectible: true },
]

type RawColor = {
  index: number
  key: string
  class: string
  primary1: string
  shaded1: string
}

type RawPart = {
  class: string
  partType: MixerSlot
  partValue: number
  skins: string[]
}

export const ALL_COLORS: MixerColorOption[] = (GenesData.items.colors as RawColor[]).map((c) => ({
  index: c.index,
  key: c.key,
  axieClass: c.class,
  primaryHex: `#${c.primary1}`,
  shadedHex: `#${c.shaded1}`,
}))

export function getColorsForClass(axieClass: AxieClass): MixerColorOption[] {
  const lower = axieClass.toLowerCase()
  const matched = ALL_COLORS.filter((c) => c.axieClass === lower)
  const anyColors = ALL_COLORS.filter((c) => c.axieClass === 'any')
  return matched.length > 0 ? [...matched, ...anyColors] : ALL_COLORS.slice(0, 12)
}

function classifyCollectibleTag(skin: string): string | null {
  if (skin.includes('-mystic-')) return 'Mystic'
  if (skin.startsWith('japan-')) return 'Japan'
  if (skin.startsWith('xmas-')) return 'Xmas'
  if (skin.startsWith('summer-')) return 'Summer'
  if (skin.startsWith('agamo-')) return 'Agamo'
  return null
}

const PART_DISPLAY_MAP: Record<MixerSlot, Map<string, string>> = {
  eyes: new Map(),
  ears: new Map(),
  horn: new Map(),
  mouth: new Map(),
  back: new Map(),
  tail: new Map(),
}

function buildPartsBySlot(): Record<MixerSlot, MixerPartOption[]> {
  const map: Record<MixerSlot, MixerPartOption[]> = {
    eyes: [],
    ears: [],
    horn: [],
    mouth: [],
    back: [],
    tail: [],
  }
  const seen = new Set<string>()
  for (const p of GenesData.items.parts as RawPart[]) {
    const slot = p.partType
    if (!map[slot]) continue
    const abilityKey = `${p.class.toLowerCase()}-${slot}-${String(p.partValue).padStart(2, '0')}`
    const cardName = PART_CARD_NAMES[abilityKey]
    const clsName = p.class.charAt(0).toUpperCase() + p.class.slice(1)
    for (const skin of p.skins) {
      if (!skin || seen.has(`${slot}:${skin}`)) continue
      seen.add(`${slot}:${skin}`)
      const tag = classifyCollectibleTag(skin)
      const baseName = cardName ?? skin
      const shortDisplay = tag ? `[${tag}] ${baseName}` : baseName
      PART_DISPLAY_MAP[slot].set(skin, shortDisplay)
      map[slot].push({
        value: skin,
        label: tag ? `[${tag}] ${baseName} (${clsName})` : `${baseName} (${clsName})`,
        partClass: p.class,
        collectibleTag: tag,
      })
    }
  }
  return map
}

export const PARTS_BY_SLOT = buildPartsBySlot()

export function getPartDisplayName(slot: MixerSlot, skinValue: string): string {
  return PART_DISPLAY_MAP[slot]?.get(skinValue) ?? skinValue
}

export function getBodyDisplayName(bodyValue: string): string {
  const found = BODIES.find((b) => b.value === bodyValue)
  if (!found) return bodyValue
  return found.label.replace(/ \((Standard|Collectible)\)$/, '')
}

export const COLLECTIBLE_PRESETS: Record<string, Partial<AxieComboSpec>> = {
  Mystic: {
    body: 'body-mystic-normal',
    eyes: 'beast-mystic-02',
    ears: 'beast-mystic-02',
    horn: 'aquatic-mystic-02',
    mouth: 'plant-mystic-02',
    back: 'bird-mystic-02',
    tail: 'reptile-mystic-02',
  },
  Japan: {
    body: 'body-normal',
    eyes: 'japan-02',
    ears: 'japan-02',
    horn: 'japan-01',
    mouth: 'japan-01',
    back: 'japan-02',
    tail: 'japan-03',
  },
  Xmas: {
    body: 'body-frosty',
    eyes: 'xmas-01',
    ears: 'xmas-01',
    horn: 'xmas-01',
    mouth: 'xmas-02',
    back: 'xmas-02',
    tail: 'xmas-02',
  },
  Summer: {
    body: 'body-summer',
    eyes: 'summer-a',
    ears: 'summer-as',
    horn: 'summer-td',
    mouth: 'summer-a',
    back: 'summer-tc',
    tail: 'summer-as',
  },
  Agamo: {
    body: 'body-agamo',
    horn: 'agamo-01',
    back: 'agamo-00',
  },
}
