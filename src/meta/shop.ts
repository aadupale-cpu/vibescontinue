import {
  CHARMS_CATALOG,
  RUNES_CATALOG,
  inferPartClass,
  type AxieClass,
  type AxieComboSpec,
  type CustomAxieRecord,
  type PartSlot,
  type RosterStore,
} from '../engine'
import {
  BODIES,
  COLLECTIBLE_PRESETS,
  PARTS_BY_SLOT,
  getColorsForClass,
  type MixerSlot,
} from '../renderer/mixerCatalog'
import { DARK_FLAME_SHOP_COST } from '../systems/devolution'
import { ensureAxieGenes } from '../systems/genetics'
import type { GachaStore } from './gacha'
import { EXCLUSIVE_STARTER_NAMES } from './starters'

export type ShopSlotKind = 'hybrid' | 'pure' | 'collectible'

export interface ShopSlotItem {
  slotIndex: 0 | 1 | 2 | 3 | 4
  kind: ShopSlotKind
  label: string
  price: number
  sold: boolean
  record: CustomAxieRecord
}

export interface ShopState {
  dateKey: string
  refreshCount: number
  items: ShopSlotItem[]
}

const STORAGE_KEY = 'vibeathon-origins-shop-v1'
export const SHOP_REFRESH_COST = 50
const STANDARD_CLASSES: AxieClass[] = ['Aquatic', 'Beast', 'Bird', 'Bug', 'Plant', 'Reptile']
const ALL_CLASSES: AxieClass[] = [...STANDARD_CLASSES, 'Mech', 'Dawn', 'Dusk']
const COLLECTIBLE_BODIES = BODIES.filter((b) => b.collectible)

function todayKey(): string {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)]
}

function partFor(slot: PartSlot, cls: AxieClass): string {
  const mSlot = slot.toLowerCase() as MixerSlot
  const clsLower = cls.toLowerCase()
  const list = PARTS_BY_SLOT[mSlot].filter((p) => !p.collectibleTag && p.partClass.toLowerCase() === clsLower)
  if (list.length > 0) return pick(list).value
  const std = PARTS_BY_SLOT[mSlot].filter((p) => !p.collectibleTag)
  return pick(std).value
}

export function isPureCombo(axieClass: AxieClass, combo: AxieComboSpec): boolean {
  const keys = [combo.eyes, combo.ears, combo.horn, combo.mouth, combo.back, combo.tail]
  return keys.every((k) => inferPartClass(k, axieClass) === axieClass)
}

function pickLegalRune(cls: AxieClass): string {
  const legal = RUNES_CATALOG.filter((r) => r.cls === 'Neutral' || r.cls === cls)
  return pick(legal).id
}

function pickLegalCharms(cls: AxieClass): string[] {
  const legal = CHARMS_CATALOG.filter((c) => c.cls === 'Neutral' || c.cls === cls)
  return [pick(legal).id]
}

function makeSafeName(prefix: string, cls: AxieClass, slotIdx: number): string {
  const base = `${prefix} ${cls} #${Math.floor(10 + Math.random() * 89)}-${slotIdx + 1}`
  return EXCLUSIVE_STARTER_NAMES.has(base.toLowerCase()) ? `Lunacia ${cls} #${slotIdx + 10}` : base
}

function buildHybridAxie(slotIndex: 0 | 2 | 3): CustomAxieRecord {
  const axieClass = pick(ALL_CLASSES)
  const colors = getColorsForClass(axieClass)
  const offClass = pick(STANDARD_CLASSES.filter((c) => c !== axieClass))
  const combo: AxieComboSpec = {
    body: pick(BODIES.filter((b) => !b.collectible)).value,
    eyes: partFor('Eyes', axieClass),
    ears: partFor('Ears', offClass),
    horn: partFor('Horn', axieClass),
    mouth: partFor('Mouth', pick(STANDARD_CLASSES)),
    back: partFor('Back', axieClass),
    tail: partFor('Tail', offClass),
    colorVariant: pick(colors).index,
  }
  const rec: CustomAxieRecord = {
    id: `shop-hyb-${Date.now().toString(36)}-${slotIndex}-${Math.random().toString(36).slice(2, 5)}`,
    name: makeSafeName('Hybrid', axieClass, slotIndex),
    axieClass,
    combo,
    runeId: pickLegalRune(axieClass),
    charmIds: pickLegalCharms(axieClass),
    rarity: 'Rare',
    parentIds: null,
    breedCount: 0,
    createdAt: Date.now() + slotIndex,
  }
  ensureAxieGenes(rec)
  return rec
}

function buildPureAxie(): CustomAxieRecord {
  const axieClass = pick(STANDARD_CLASSES)
  const colors = getColorsForClass(axieClass)
  const combo: AxieComboSpec = {
    body: axieClass === 'Beast' ? 'body-fuzzy' : axieClass === 'Plant' ? 'body-sumo' : 'body-normal',
    eyes: partFor('Eyes', axieClass),
    ears: partFor('Ears', axieClass),
    horn: partFor('Horn', axieClass),
    mouth: partFor('Mouth', axieClass),
    back: partFor('Back', axieClass),
    tail: partFor('Tail', axieClass),
    colorVariant: pick(colors).index,
  }
  const rec: CustomAxieRecord = {
    id: `shop-pure-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
    name: makeSafeName('Pure', axieClass, 1),
    axieClass,
    combo,
    runeId: pickLegalRune(axieClass),
    charmIds: pickLegalCharms(axieClass),
    rarity: 'Epic',
    parentIds: null,
    breedCount: 0,
    createdAt: Date.now() + 1,
  }
  ensureAxieGenes(rec)
  return rec
}

function buildCollectibleNonPureAxie(): CustomAxieRecord {
  const axieClass = pick(['Mech', 'Dawn', 'Dusk', 'Aquatic', 'Beast'] as AxieClass[])
  const colors = getColorsForClass(axieClass)
  const presetEntries = Object.entries(COLLECTIBLE_PRESETS)
  const [presetKey, presetParts] = pick(presetEntries)
  const offA = pick(STANDARD_CLASSES.filter((c) => c !== axieClass))
  const offB = pick(STANDARD_CLASSES.filter((c) => c !== axieClass && c !== offA))

  const combo: AxieComboSpec = {
    body: pick(COLLECTIBLE_BODIES).value,
    eyes: presetParts.eyes ?? partFor('Eyes', offA),
    ears: partFor('Ears', offA),
    horn: presetParts.horn ?? partFor('Horn', offB),
    mouth: partFor('Mouth', offB),
    back: presetParts.back ?? partFor('Back', offA),
    tail: presetParts.tail ?? partFor('Tail', offB),
    colorVariant: pick(colors).index,
  }

  // Strictly guarantee NOT a Pure-Type
  if (isPureCombo(axieClass, combo)) {
    combo.ears = partFor('Ears', offA)
    combo.mouth = partFor('Mouth', offB)
  }

  const rec: CustomAxieRecord = {
    id: `shop-mystic-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
    name: makeSafeName(presetKey, axieClass, 4),
    axieClass,
    combo,
    runeId: pickLegalRune(axieClass),
    charmIds: pickLegalCharms(axieClass),
    rarity: 'SSR',
    parentIds: null,
    breedCount: 0,
    createdAt: Date.now() + 4,
  }
  ensureAxieGenes(rec)
  return rec
}

export function generateFiveShopSlots(): ShopSlotItem[] {
  return [
    { slotIndex: 0, kind: 'hybrid', label: 'Hybrid Axie', price: 120, sold: false, record: buildHybridAxie(0) },
    { slotIndex: 1, kind: 'pure', label: 'Pure-Type Axie', price: 260, sold: false, record: buildPureAxie() },
    { slotIndex: 2, kind: 'hybrid', label: 'Hybrid Axie', price: 120, sold: false, record: buildHybridAxie(2) },
    { slotIndex: 3, kind: 'hybrid', label: 'Hybrid Axie', price: 120, sold: false, record: buildHybridAxie(3) },
    {
      slotIndex: 4,
      kind: 'collectible',
      label: 'Mystic / Collectible (Mixed)',
      price: 450,
      sold: false,
      record: buildCollectibleNonPureAxie(),
    },
  ]
}

export class ShopStore {
  state: ShopState

  constructor() {
    this.state = this.load()
  }

  private getStorage(): Storage | null {
    try {
      return typeof globalThis.localStorage !== 'undefined' ? globalThis.localStorage : null
    } catch {
      return null
    }
  }

  private load(): ShopState {
    const today = todayKey()
    const store = this.getStorage()
    if (store) {
      const raw = store.getItem(STORAGE_KEY)
      if (raw) {
        try {
          const parsed = JSON.parse(raw) as ShopState
          if (parsed.dateKey === today && Array.isArray(parsed.items) && parsed.items.length === 5) {
            return parsed
          }
        } catch {
          /* regenerate */
        }
      }
    }
    const fresh: ShopState = { dateKey: today, refreshCount: 0, items: generateFiveShopSlots() }
    this.save(fresh)
    return fresh
  }

  save(state = this.state) {
    this.state = state
    const store = this.getStorage()
    if (store) {
      store.setItem(STORAGE_KEY, JSON.stringify(state))
    }
  }

  manualRefresh(gacha: GachaStore, sandboxMode: boolean): boolean {
    if (!gacha.spendShards(SHOP_REFRESH_COST, sandboxMode)) return false
    this.state = {
      dateKey: todayKey(),
      refreshCount: this.state.refreshCount + 1,
      items: generateFiveShopSlots(),
    }
    this.save()
    return true
  }

  buySlot(
    slotIndex: number,
    gacha: GachaStore,
    roster: RosterStore,
    sandboxMode: boolean,
  ): ShopSlotItem | null {
    const item = this.state.items[slotIndex]
    if (!item || item.sold) return null
    if (!gacha.spendShards(item.price, sandboxMode)) return null
    item.sold = true
    roster.upsert(item.record)
    this.save()
    return item
  }

  buyDarkFlame(gacha: GachaStore, sandboxMode: boolean): boolean {
    if (!gacha.spendShards(DARK_FLAME_SHOP_COST, sandboxMode)) return false
    gacha.addDarkFlames(1)
    return true
  }
}
