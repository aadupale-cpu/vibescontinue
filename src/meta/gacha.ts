import { CHARMS, RUNES, type AxieClass, type CustomAxieRecord, type RosterStore } from '../engine'
import { BODIES, COLLECTIBLE_PRESETS, PARTS_BY_SLOT, getColorsForClass } from '../renderer/mixerCatalog'
import { ensureAxieGenes } from '../systems/genetics'
import { EXCLUSIVE_STARTER_NAMES } from './starters'

export type GachaBannerId = 'lunacia-standard' | 'mystic-secret'
export type GachaRarity = 'Rare' | 'Epic' | 'SSR'

export interface GachaWallet {
  shards: number
  tickets: number
  darkFlames: number
  pity: number
  totalPulls: number
}

export interface GachaPullResult {
  rarity: GachaRarity
  record: CustomAxieRecord
  bannerId: GachaBannerId
  isPity: boolean
}

const GACHA_STORAGE_KEY = 'vibeathon-origins-gacha-v1'
export const SSR_PITY_THRESHOLD = 100
export const SOFT_PITY_START = 75
export const SOFT_PITY_STEP = 0.04
export const SALVAGE_RARE_SHARDS = 25

export const BANNER_CONFIG: Record<
  GachaBannerId,
  { label: string; singleCost: number; baseSsrRate: number }
> = {
  'lunacia-standard': { label: 'Lunacia Standard', singleCost: 100, baseSsrRate: 0.015 },
  'mystic-secret': { label: 'Mystic & Secret', singleCost: 150, baseSsrRate: 0.02 },
}

export function getSsrRate(bannerId: GachaBannerId, currentPity: number): number {
  if (currentPity >= SSR_PITY_THRESHOLD - 1) return 1
  const base = BANNER_CONFIG[bannerId].baseSsrRate
  const pullNum = currentPity + 1
  if (pullNum >= SOFT_PITY_START) {
    return Math.min(1, base + (pullNum - SOFT_PITY_START + 1) * SOFT_PITY_STEP)
  }
  return base
}

const STANDARD_CLASSES: AxieClass[] = [
  'Aquatic',
  'Beast',
  'Plant',
  'Bird',
  'Bug',
  'Reptile',
  'Mech',
  'Dawn',
  'Dusk',
]

const SECRET_CLASSES: AxieClass[] = ['Mech', 'Dawn', 'Dusk', 'Aquatic', 'Beast']

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)]
}

export class GachaStore {
  wallet: GachaWallet

  constructor() {
    this.wallet = this.load()
  }

  private getStorage(): Storage | null {
    try {
      return typeof globalThis.localStorage !== 'undefined' ? globalThis.localStorage : null
    } catch {
      return null
    }
  }

  private load(): GachaWallet {
    const store = this.getStorage()
    if (store) {
      const raw = store.getItem(GACHA_STORAGE_KEY)
      if (raw) {
        try {
          const parsed = JSON.parse(raw) as Partial<GachaWallet>
          if (typeof parsed.shards === 'number' && typeof parsed.tickets === 'number') {
            return {
              shards: parsed.shards,
              tickets: parsed.tickets,
              darkFlames: typeof parsed.darkFlames === 'number' ? parsed.darkFlames : 0,
              pity: parsed.pity ?? 0,
              totalPulls: parsed.totalPulls ?? 0,
            }
          }
        } catch {
          /* fall back to starter stash */
        }
      }
    }
    const starter: GachaWallet = { shards: 300, tickets: 2, darkFlames: 0, pity: 0, totalPulls: 0 }
    this.save(starter)
    return starter
  }

  private save(wallet = this.wallet) {
    this.wallet = wallet
    const store = this.getStorage()
    if (store) {
      store.setItem(GACHA_STORAGE_KEY, JSON.stringify(wallet))
    }
  }

  addShards(amount: number) {
    if (amount <= 0) return
    this.wallet.shards += Math.round(amount)
    this.save()
  }

  spendShards(amount: number, sandboxMode = false): boolean {
    if (sandboxMode) return true
    if (this.wallet.shards < amount) return false
    this.wallet.shards -= amount
    this.save()
    return true
  }

  addDarkFlames(amount: number) {
    if (amount <= 0) return
    this.wallet.darkFlames = (this.wallet.darkFlames ?? 0) + Math.round(amount)
    this.save()
  }

  spendDarkFlame(sandboxMode = false): boolean {
    if (sandboxMode) return true
    if ((this.wallet.darkFlames ?? 0) < 1) return false
    this.wallet.darkFlames -= 1
    this.save()
    return true
  }

  recordBattleReward(won: boolean): { shards: number; tickets: number } {
    const shards = won ? 25 : 10
    const tickets = 0
    this.wallet.shards += shards
    this.save()
    return { shards, tickets }
  }

  getPullCost(bannerId: GachaBannerId, count: 1 | 10): { ticketsUsed: number; shardCost: number } {
    const ticketsUsed = Math.min(this.wallet.tickets, count)
    const rem = count - ticketsUsed
    const shardCost = rem * BANNER_CONFIG[bannerId].singleCost
    return { ticketsUsed, shardCost }
  }

  canAfford(bannerId: GachaBannerId, count: 1 | 10, sandboxMode = false): boolean {
    if (sandboxMode) return true
    if (this.wallet.tickets >= count) return true
    const { shardCost } = this.getPullCost(bannerId, count)
    return this.wallet.shards >= shardCost
  }

  pull(
    bannerId: GachaBannerId,
    count: 1 | 10,
    rosterStore: RosterStore,
    sandboxMode = false,
  ): GachaPullResult[] {
    if (!this.canAfford(bannerId, count, sandboxMode)) {
      throw new Error('Not enough Summon Tickets or Moonshards')
    }

    if (!sandboxMode) {
      const { ticketsUsed, shardCost } = this.getPullCost(bannerId, count)
      this.wallet.tickets -= ticketsUsed
      this.wallet.shards -= shardCost
    }

    const rolled: Array<{ rarity: GachaRarity; isPity: boolean }> = []
    for (let i = 0; i < count; i++) {
      const isPity = this.wallet.pity >= SSR_PITY_THRESHOLD - 1
      const ssrRate = getSsrRate(bannerId, this.wallet.pity)
      let rarity: GachaRarity
      if (isPity) {
        rarity = 'SSR'
      } else {
        const roll = Math.random()
        rarity = roll < ssrRate ? 'SSR' : roll < ssrRate + 0.18 ? 'Epic' : 'Rare'
      }

      if (rarity === 'SSR') {
        this.wallet.pity = 0
      } else {
        this.wallet.pity += 1
      }
      this.wallet.totalPulls += 1
      rolled.push({ rarity, isPity })
    }

    // Guarantee Epic/SR+ on every 10x pull
    if (count === 10 && !rolled.some((r) => r.rarity === 'Epic' || r.rarity === 'SSR')) {
      rolled[rolled.length - 1].rarity = 'Epic'
    }

    const results: GachaPullResult[] = rolled.map(({ rarity, isPity }) => {
      const record = this.hatchAxie(bannerId, rarity)
      rosterStore.upsert(record)
      return { rarity, record, bannerId, isPity }
    })

    this.save()
    return results
  }

  private hatchAxie(bannerId: GachaBannerId, rarity: GachaRarity): CustomAxieRecord {
    const axieClass =
      bannerId === 'mystic-secret' ? pick(SECRET_CLASSES) : pick(STANDARD_CLASSES)
    const colors = getColorsForClass(axieClass)
    const colorVariant = pick(colors).index

    const stdBodies = BODIES.filter((b) => !b.collectible).map((b) => b.value)
    const colBodies = BODIES.filter((b) => b.collectible).map((b) => b.value)
    const useCollectible =
      bannerId === 'mystic-secret' ? rarity !== 'Rare' : rarity === 'SSR'

    const body = useCollectible ? pick(colBodies) : pick(stdBodies)

    const pickPart = (slot: keyof typeof PARTS_BY_SLOT) => {
      const pool = PARTS_BY_SLOT[slot]
      const preferred = useCollectible
        ? pool.filter((p) => p.collectibleTag !== null)
        : pool.filter((p) => p.collectibleTag === null)
      return pick(preferred.length > 0 ? preferred : pool).value
    }

    const combo = {
      body,
      eyes: pickPart('eyes'),
      ears: pickPart('ears'),
      horn: pickPart('horn'),
      mouth: pickPart('mouth'),
      back: pickPart('back'),
      tail: pickPart('tail'),
      colorVariant,
    }

    if (rarity === 'SSR' && bannerId === 'mystic-secret') {
      const preset = pick(Object.values(COLLECTIBLE_PRESETS))
      Object.assign(combo, preset)
    }

    const runeKeys = Object.keys(RUNES)
    const charmKeys = Object.keys(CHARMS)
    const runeId = rarity === 'Rare' ? null : pick(runeKeys)
    const charmIds =
      rarity === 'SSR'
        ? [pick(charmKeys), pick(charmKeys)].filter((v, idx, a) => a.indexOf(v) === idx)
        : rarity === 'Epic'
          ? [pick(charmKeys)]
          : []

    const prefix = rarity === 'SSR' ? 'Mythic' : rarity === 'Epic' ? 'Radiant' : 'Lunacian'
    let name = `${prefix} ${axieClass}`
    if (EXCLUSIVE_STARTER_NAMES.has(name.toLowerCase())) {
      name = `Altar ${axieClass} #${Math.floor(10 + Math.random() * 89)}`
    }
    const rec: CustomAxieRecord = {
      id: `gacha-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      name,
      axieClass,
      combo,
      runeId,
      charmIds,
      rarity,
      parentIds: null,
      breedCount: 0,
      createdAt: Date.now(),
    }
    ensureAxieGenes(rec)
    return rec
  }

  salvageNonTeamRares(rosterStore: RosterStore): { salvaged: number; shardsGained: number } {
    const protectedIds = new Set([
      ...rosterStore.getTeamIds('player'),
      ...rosterStore.getTeamIds('enemy'),
    ])
    const candidates = rosterStore
      .list()
      .filter((r) => r.rarity === 'Rare' && !protectedIds.has(r.id))

    let salvaged = 0
    for (const c of candidates) {
      if (rosterStore.remove(c.id)) {
        salvaged += 1
      }
    }
    const shardsGained = salvaged * SALVAGE_RARE_SHARDS
    this.wallet.shards += shardsGained
    this.save()
    return { salvaged, shardsGained }
  }
}
