import type {
  AxieClass,
  CustomAxieRecord,
  NightmareAccessoryId,
  PartSlot,
  PartVariant,
  PartVariantsMap,
} from '../engine/types'

export interface NightmarePartEntry {
  slot: PartSlot
  basePartKey: string
  axieClass: AxieClass
  nightmareSkin: 'na-1' | 'na-2' | 'na-3' | 'na-4'
  shinyNightmareSkin: 'nas-1' | 'nas-2' | 'nas-3' | 'nas-4'
  label: string
}

/**
 * All 24 official Wings of Nightmare eligible base parts verified directly from
 * @axieinfinity/mixer@1.4.9 (axie-2d-v3-stuff-genes.json skinsLv2 -> na-1..4 / nas-1..4).
 */
export const NIGHTMARE_ELIGIBLE_PARTS: readonly NightmarePartEntry[] = [
  // Beast (4)
  { slot: 'Eyes', basePartKey: 'beast-04', axieClass: 'Beast', nightmareSkin: 'na-4', shinyNightmareSkin: 'nas-4', label: 'Puppy' },
  { slot: 'Mouth', basePartKey: 'beast-04', axieClass: 'Beast', nightmareSkin: 'na-4', shinyNightmareSkin: 'nas-4', label: 'Goda' },
  { slot: 'Back', basePartKey: 'beast-06', axieClass: 'Beast', nightmareSkin: 'na-4', shinyNightmareSkin: 'nas-4', label: 'Hero' },
  { slot: 'Tail', basePartKey: 'beast-04', axieClass: 'Beast', nightmareSkin: 'na-4', shinyNightmareSkin: 'nas-4', label: 'Rice' },
  // Bug (4)
  { slot: 'Ears', basePartKey: 'bug-06', axieClass: 'Bug', nightmareSkin: 'na-2', shinyNightmareSkin: 'nas-2', label: 'Leaf Bug' },
  { slot: 'Horn', basePartKey: 'bug-04', axieClass: 'Bug', nightmareSkin: 'na-2', shinyNightmareSkin: 'nas-2', label: 'Antenna' },
  { slot: 'Mouth', basePartKey: 'bug-04', axieClass: 'Bug', nightmareSkin: 'na-1', shinyNightmareSkin: 'nas-1', label: 'Pincer' },
  { slot: 'Tail', basePartKey: 'bug-04', axieClass: 'Bug', nightmareSkin: 'na-1', shinyNightmareSkin: 'nas-1', label: 'Twin Tail' },
  // Aquatic (4)
  { slot: 'Eyes', basePartKey: 'aquatic-04', axieClass: 'Aquatic', nightmareSkin: 'na-2', shinyNightmareSkin: 'nas-2', label: 'Clear' },
  { slot: 'Mouth', basePartKey: 'aquatic-04', axieClass: 'Aquatic', nightmareSkin: 'na-2', shinyNightmareSkin: 'nas-2', label: 'Catfish' },
  { slot: 'Back', basePartKey: 'aquatic-06', axieClass: 'Aquatic', nightmareSkin: 'na-2', shinyNightmareSkin: 'nas-2', label: 'Sponge' },
  { slot: 'Tail', basePartKey: 'aquatic-04', axieClass: 'Aquatic', nightmareSkin: 'na-2', shinyNightmareSkin: 'nas-2', label: 'Nimo' },
  // Bird (4)
  { slot: 'Ears', basePartKey: 'bird-04', axieClass: 'Bird', nightmareSkin: 'na-3', shinyNightmareSkin: 'nas-3', label: 'Early Bird' },
  { slot: 'Horn', basePartKey: 'bird-06', axieClass: 'Bird', nightmareSkin: 'na-4', shinyNightmareSkin: 'nas-4', label: 'Kestrel' },
  { slot: 'Mouth', basePartKey: 'bird-04', axieClass: 'Bird', nightmareSkin: 'na-3', shinyNightmareSkin: 'nas-3', label: 'Peace Maker' },
  { slot: 'Tail', basePartKey: 'bird-06', axieClass: 'Bird', nightmareSkin: 'na-3', shinyNightmareSkin: 'nas-3', label: 'Feather Fan' },
  // Reptile (4)
  { slot: 'Eyes', basePartKey: 'reptile-04', axieClass: 'Reptile', nightmareSkin: 'na-3', shinyNightmareSkin: 'nas-3', label: 'Tricky' },
  { slot: 'Ears', basePartKey: 'reptile-04', axieClass: 'Reptile', nightmareSkin: 'na-4', shinyNightmareSkin: 'nas-4', label: 'Friezard' },
  { slot: 'Horn', basePartKey: 'reptile-06', axieClass: 'Reptile', nightmareSkin: 'na-3', shinyNightmareSkin: 'nas-3', label: 'Scaly Spear' },
  { slot: 'Back', basePartKey: 'reptile-06', axieClass: 'Reptile', nightmareSkin: 'na-3', shinyNightmareSkin: 'nas-3', label: 'Green Thorns' },
  // Plant (4)
  { slot: 'Eyes', basePartKey: 'plant-04', axieClass: 'Plant', nightmareSkin: 'na-1', shinyNightmareSkin: 'nas-1', label: 'Confused' },
  { slot: 'Ears', basePartKey: 'plant-04', axieClass: 'Plant', nightmareSkin: 'na-1', shinyNightmareSkin: 'nas-1', label: 'Clover' },
  { slot: 'Horn', basePartKey: 'plant-06', axieClass: 'Plant', nightmareSkin: 'na-1', shinyNightmareSkin: 'nas-1', label: 'Cactus' },
  { slot: 'Back', basePartKey: 'plant-06', axieClass: 'Plant', nightmareSkin: 'na-1', shinyNightmareSkin: 'nas-1', label: 'Bidens' },
] as const

export const NIGHTMARE_BODY_KEY = 'body-nightmare'
export const NIGHTMARE_ACCESSORY_UNLOCK_COUNT = 2

export interface NightmareAccessoryDef {
  id: NightmareAccessoryId
  name: string
  icon: string
  slotLabel: string
  desc: string
}

export const NIGHTMARE_ACCESSORIES: readonly NightmareAccessoryDef[] = [
  {
    id: 'bloodmaw',
    name: 'Bloodmaw',
    icon: '🩸',
    slotLabel: 'Crest',
    desc: 'Crimson nightmare maw crest unlocked after evolving 2+ Nightmare parts.',
  },
  {
    id: 'eyewyrm',
    name: 'Eyewyrm',
    icon: '👁️',
    slotLabel: 'Companion',
    desc: 'Floating abyssal optic wyrm unlocked after evolving 2+ Nightmare parts.',
  },
  {
    id: 'nightbloom',
    name: 'Nightbloom',
    icon: '🥀',
    slotLabel: 'Halo',
    desc: 'Obsidian dark-petal halo unlocked after evolving 2+ Nightmare parts.',
  },
] as const

export function getNightmareAccessoryById(
  id: NightmareAccessoryId | null | undefined,
): NightmareAccessoryDef | undefined {
  if (!id) return undefined
  return NIGHTMARE_ACCESSORIES.find((a) => a.id === id)
}

function normalizeBasePartKey(rawKey: string): string {
  return (rawKey || '').replace(/-lv2$/i, '').toLowerCase()
}

export function getNightmarePartEntry(
  slot: PartSlot,
  partKey: string,
): NightmarePartEntry | undefined {
  const clean = normalizeBasePartKey(partKey)
  return NIGHTMARE_ELIGIBLE_PARTS.find(
    (e) => e.slot === slot && e.basePartKey === clean,
  )
}

export function isNightmareEligiblePart(slot: PartSlot, partKey: string): boolean {
  return !!getNightmarePartEntry(slot, partKey)
}

export function getDefaultNightmareEligibleForSlot(
  slot: PartSlot,
  preferredClass?: AxieClass,
): NightmarePartEntry {
  if (preferredClass) {
    const clsMatch = NIGHTMARE_ELIGIBLE_PARTS.find(
      (e) => e.slot === slot && e.axieClass === preferredClass,
    )
    if (clsMatch) return clsMatch
  }
  return NIGHTMARE_ELIGIBLE_PARTS.find((e) => e.slot === slot) ?? NIGHTMARE_ELIGIBLE_PARTS[0]
}

/**
 * Official Nightmare Evolution Chance scaling with Sanctuary Bond Level:
 * 10% at Bond Lv 10 linearly up to 35% at Bond Lv 60.
 */
export function getNightmareEvolutionChance(bondLevel: number): number {
  const clamped = Math.max(10, Math.min(60, Math.floor(bondLevel)))
  const t = (clamped - 10) / 50
  return Math.round((0.1 + t * 0.25) * 1000) / 1000
}

/**
 * Shiny Nightmare chance when Nightmare hits:
 * 1% base, or 5% if the Axie has awakened the Nightmare Body (`body-nightmare`).
 */
export function getShinyNightmareChance(hasNightmareBody: boolean): number {
  return hasNightmareBody ? 0.05 : 0.01
}

export function countNightmareParts(
  partVariants?: PartVariantsMap,
  combo?: CustomAxieRecord['combo'],
): { total: number; shiny: number } {
  let total = 0
  let shiny = 0
  const slots: PartSlot[] = ['Eyes', 'Ears', 'Horn', 'Mouth', 'Back', 'Tail']
  for (const s of slots) {
    const v = partVariants?.[s]
    const raw = combo?.[s.toLowerCase() as keyof CustomAxieRecord['combo']]
    const rawStr = typeof raw === 'string' ? raw.toLowerCase() : ''
    if (v === 'shiny_nightmare' || rawStr.startsWith('nas-')) {
      total++
      shiny++
    } else if (v === 'nightmare' || rawStr.startsWith('na-')) {
      total++
    }
  }
  return { total, shiny }
}

export function hasUnlockedNightmareAccessories(
  rec: Pick<CustomAxieRecord, 'partVariants' | 'combo'>,
  sandbox = false,
): boolean {
  if (sandbox) return true
  return countNightmareParts(rec.partVariants, rec.combo).total >= NIGHTMARE_ACCESSORY_UNLOCK_COUNT
}

export type CollectibleTierId =
  | 'standard'
  | 'seasonal'
  | 'nightmare'
  | 'shiny_nightmare'
  | 'meo_origin'
  | 'mystic'

export interface CollectibleTierPerks {
  tier: CollectibleTierId
  label: string
  badgeIcon: string
  maxMorphSlots: number
  hpBonus: number
  sanctuaryAfkBonus: number // e.g. 0.15 = +15%
  canClassMorph: boolean
}

export const COLLECTIBLE_TIER_PERKS: Record<CollectibleTierId, CollectibleTierPerks> = {
  standard: {
    tier: 'standard',
    label: 'Standard',
    badgeIcon: '●',
    maxMorphSlots: 1,
    hpBonus: 0,
    sanctuaryAfkBonus: 0,
    canClassMorph: false,
  },
  seasonal: {
    tier: 'seasonal',
    label: 'Seasonal (Summer/Xmas/JP)',
    badgeIcon: '🌸',
    maxMorphSlots: 2,
    hpBonus: 5,
    sanctuaryAfkBonus: 0.1,
    canClassMorph: false,
  },
  nightmare: {
    tier: 'nightmare',
    label: 'Nightmare',
    badgeIcon: '🔥',
    maxMorphSlots: 3,
    hpBonus: 10,
    sanctuaryAfkBonus: 0.15,
    canClassMorph: false,
  },
  shiny_nightmare: {
    tier: 'shiny_nightmare',
    label: 'Shiny Collectible',
    badgeIcon: '✨',
    maxMorphSlots: 4,
    hpBonus: 15,
    sanctuaryAfkBonus: 0.25,
    canClassMorph: false,
  },
  meo_origin: {
    tier: 'meo_origin',
    label: 'MEO / Origin',
    badgeIcon: '💎',
    maxMorphSlots: 5,
    hpBonus: 15,
    sanctuaryAfkBonus: 0.3,
    canClassMorph: false,
  },
  mystic: {
    tier: 'mystic',
    label: 'Mystic',
    badgeIcon: '👑',
    maxMorphSlots: 6,
    hpBonus: 15,
    sanctuaryAfkBonus: 0.3,
    canClassMorph: true,
  },
}

export function getAxieCollectibleTier(
  rec: Pick<CustomAxieRecord, 'combo' | 'partVariants' | 'rarity'>,
): CollectibleTierPerks {
  const body = (rec.combo?.body ?? '').toLowerCase()
  const parts = [
    rec.combo?.eyes ?? '',
    rec.combo?.ears ?? '',
    rec.combo?.horn ?? '',
    rec.combo?.mouth ?? '',
    rec.combo?.back ?? '',
    rec.combo?.tail ?? '',
  ].map((p) => p.toLowerCase())
  const nm = countNightmareParts(rec.partVariants, rec.combo)

  // Highest tier wins cleanly
  if (body.includes('mystic') || parts.some((p) => p.includes('mystic'))) {
    return COLLECTIBLE_TIER_PERKS.mystic
  }
  if (
    body === 'body-agamo' ||
    body === 'body-bigyak' ||
    parts.some((p) => p.startsWith('agamo-'))
  ) {
    return COLLECTIBLE_TIER_PERKS.meo_origin
  }
  if (nm.shiny > 0 || parts.some((p) => p.startsWith('summer-as'))) {
    return COLLECTIBLE_TIER_PERKS.shiny_nightmare
  }
  if (nm.total > 0 || body === NIGHTMARE_BODY_KEY) {
    return COLLECTIBLE_TIER_PERKS.nightmare
  }
  if (
    body === 'body-summer' ||
    body === 'body-frosty' ||
    parts.some(
      (p) => p.startsWith('summer-') || p.startsWith('xmas-') || p.startsWith('japan-'),
    )
  ) {
    return COLLECTIBLE_TIER_PERKS.seasonal
  }
  return COLLECTIBLE_TIER_PERKS.standard
}

export function resolveNightmareOrStage2Skin(
  slot: PartSlot,
  basePartKey: string,
  variant?: PartVariant,
): string {
  const clean = normalizeBasePartKey(basePartKey)
  if (!clean) return basePartKey
  if (variant === 'shiny_nightmare') {
    const entry = getNightmarePartEntry(slot, clean)
    if (entry) return entry.shinyNightmareSkin
  }
  if (variant === 'nightmare') {
    const entry = getNightmarePartEntry(slot, clean)
    if (entry) return entry.nightmareSkin
  }
  if (clean.startsWith('na-') || clean.startsWith('nas-')) return clean
  return clean.endsWith('-lv2') ? clean : `${clean}-lv2`
}
