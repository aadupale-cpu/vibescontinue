import { countNightmareParts, getAxieCollectibleTier } from '../data/collectibles'
import {
  DECORATIONS_CATALOG,
  getDecorById,
  type BiomeId,
  type DecorItemDef,
  type PlacedDecor,
} from '../data/decorations'
import type { AxieClass, CustomAxieRecord } from '../engine/types'

export const BIOME_IDS: readonly BiomeId[] = ['meadow', 'lagoon', 'ruins'] as const
export const MAX_BIOMES = 3
export const MAX_AXIES_PER_BIOME = 3
export const INITIAL_MEADOW_SLOTS = 2
export const INITIAL_SANCTUARY_SLOTS = 2
export const MAX_SANCTUARY_SLOTS = 9
export const MAX_SANCTUARY_AXIES = 9
export const MAX_DECOR_PER_BIOME = 10
export const MAX_COMFORT_SCORE = 100
export const MAX_COMFORT_DECAY_REDUCTION = 0.25
export const MAX_COMFORT_AFK_SHARD_BONUS = 0.15
export const BIOME_AFFINITY_BOND_BONUS = 0.1

/**
 * 0.67 🌙/hr per happy Axie (2.0 🌙/hr per full 3-Axie Biome -> 6.0 🌙/hr across all 9 happy Axies, 12h bank cap).
 */
export const BASE_SHARDS_PER_HAPPY_AXIE_HR = 0.67
export const EXACT_SHARDS_PER_HAPPY_AXIE_HR = 2 / 3
export const SANCTUARY_AFK_CAP_HOURS = 12

export const MEADOW_SLOT3_UNLOCK = {
  minRankedFloor: 10,
  shardCost: 120,
  summary: 'Clear Ranked Floor 10 + 120 🌙',
} as const

export interface BiomeDef {
  id: BiomeId
  name: string
  shortName: string
  icon: string
  defaultWallpaper: string
  affinityClasses: readonly AxieClass[]
  affinityIncludesNightmare?: boolean
  affinityLabel: string
  unlockedByDefault: boolean
  unlockFloor: number
  unlockShards: number
  unlockSummary: string
}

export const BIOME_DEFS: Record<BiomeId, BiomeDef> = {
  meadow: {
    id: 'meadow',
    name: 'Lunacian Meadow',
    shortName: 'Meadow',
    icon: '🌿',
    defaultWallpaper: '/backgrounds/class/bg-plant.jpg',
    affinityClasses: ['Plant', 'Beast', 'Bird'],
    affinityLabel: '+10% Bond XP: Plant, Beast, Bird',
    unlockedByDefault: true,
    unlockFloor: 0,
    unlockShards: 0,
    unlockSummary: 'Unlocked at start (2 slots; 3rd slot at Tower F10 + 120 🌙)',
  },
  lagoon: {
    id: 'lagoon',
    name: 'Coral Lagoon',
    shortName: 'Lagoon',
    icon: '🐚',
    defaultWallpaper: '/backgrounds/class/bg-aquatic.jpg',
    affinityClasses: ['Aquatic', 'Reptile', 'Dawn'],
    affinityLabel: '+10% Bond XP: Aquatic, Reptile, Dawn',
    unlockedByDefault: false,
    unlockFloor: 25,
    unlockShards: 300,
    unlockSummary: 'Clear Ranked Floor 25 + 300 🌙 (3 Axie slots)',
  },
  ruins: {
    id: 'ruins',
    name: 'Ancient Ruins',
    shortName: 'Ruins',
    icon: '🏛️',
    defaultWallpaper: '/backgrounds/class/bg-dusk.jpg',
    affinityClasses: ['Bug', 'Mech', 'Dusk'],
    affinityIncludesNightmare: true,
    affinityLabel: '+10% Bond XP: Bug, Mech, Dusk & Nightmare',
    unlockedByDefault: false,
    unlockFloor: 50,
    unlockShards: 600,
    unlockSummary: 'Clear Ranked Floor 50 + 600 🌙 (3 Axie slots)',
  },
}

export function getBiomeDef(id: BiomeId): BiomeDef {
  return BIOME_DEFS[id] ?? BIOME_DEFS.meadow
}

export function hasBiomeBondAffinity(
  biomeId: BiomeId | null | undefined,
  rec: Pick<CustomAxieRecord, 'axieClass' | 'combo' | 'partVariants' | 'rarity' | 'awakened'> | undefined,
): boolean {
  if (!biomeId || !rec) return false
  const def = getBiomeDef(biomeId)
  if (def.affinityClasses.includes(rec.axieClass)) return true
  if (def.affinityIncludesNightmare) {
    const nmParts = countNightmareParts(rec.partVariants, rec.combo)
    if (nmParts.total > 0) return true
    const tier = getAxieCollectibleTier(rec as CustomAxieRecord)
    if (tier.tier === 'nightmare' || tier.tier === 'shiny_nightmare') return true
    if ((rec.combo?.body || '').toLowerCase() === 'body-nightmare') return true
  }
  return false
}

export function getBiomeBondXpMultiplier(
  biomeId: BiomeId | null | undefined,
  rec: Pick<CustomAxieRecord, 'axieClass' | 'combo' | 'partVariants' | 'rarity' | 'awakened'> | undefined,
): number {
  return hasBiomeBondAffinity(biomeId, rec) ? 1 + BIOME_AFFINITY_BOND_BONUS : 1.0
}

export interface BiomeComfortSummary {
  score: number
  uniqueCount: number
  placedCount: number
  /** 1.0 at 0 Comfort down to 0.75 (-25% slower Hunger/Happiness decay) at 100 Comfort. */
  decayMult: number
  /** 1.0 at 0 Comfort up to 1.15 (+15% AFK Moonshards) at 100 Comfort. */
  afkShardMult: number
  decayReductionPct: number
  afkBonusPct: number
}

export function computeBiomeComfort(placed: readonly PlacedDecor[]): BiomeComfortSummary {
  const seen = new Set<string>()
  let score = 0
  for (const item of placed) {
    if (seen.has(item.itemId)) continue
    seen.add(item.itemId)
    const def = getDecorById(item.itemId)
    if (def) score += def.comfort
  }
  const clamped = Math.min(MAX_COMFORT_SCORE, Math.max(0, score))
  const ratio = clamped / MAX_COMFORT_SCORE
  const decayReduction = ratio * MAX_COMFORT_DECAY_REDUCTION
  const afkBonus = ratio * MAX_COMFORT_AFK_SHARD_BONUS
  return {
    score: clamped,
    uniqueCount: seen.size,
    placedCount: placed.length,
    decayMult: Number((1 - decayReduction).toFixed(4)),
    afkShardMult: Number((1 + afkBonus).toFixed(4)),
    decayReductionPct: Math.round(decayReduction * 100),
    afkBonusPct: Math.round(afkBonus * 100),
  }
}

export interface SanctuaryUnlockContext {
  highestRankedFloorCleared: number
  shards: number
  sandbox: boolean
}

export interface UnlockGateStatus {
  alreadyUnlocked: boolean
  floorMet: boolean
  shardsMet: boolean
  canUnlock: boolean
  missingReasons: string[]
  requiredFloor: number
  shardCost: number
}

export function checkMeadowSlot3Unlock(
  meadowMaxSlots: number,
  ctx: SanctuaryUnlockContext,
): UnlockGateStatus {
  if (meadowMaxSlots >= MAX_AXIES_PER_BIOME) {
    return {
      alreadyUnlocked: true,
      floorMet: true,
      shardsMet: true,
      canUnlock: false,
      missingReasons: [],
      requiredFloor: MEADOW_SLOT3_UNLOCK.minRankedFloor,
      shardCost: MEADOW_SLOT3_UNLOCK.shardCost,
    }
  }
  if (ctx.sandbox) {
    return {
      alreadyUnlocked: false,
      floorMet: true,
      shardsMet: true,
      canUnlock: true,
      missingReasons: [],
      requiredFloor: MEADOW_SLOT3_UNLOCK.minRankedFloor,
      shardCost: 0,
    }
  }
  const missingReasons: string[] = []
  const floorMet = ctx.highestRankedFloorCleared >= MEADOW_SLOT3_UNLOCK.minRankedFloor
  if (!floorMet) {
    missingReasons.push(
      `Clear Ranked Floor ${MEADOW_SLOT3_UNLOCK.minRankedFloor} (best: ${ctx.highestRankedFloorCleared})`,
    )
  }
  const shardsMet = ctx.shards >= MEADOW_SLOT3_UNLOCK.shardCost
  if (!shardsMet) {
    missingReasons.push(`Need ${MEADOW_SLOT3_UNLOCK.shardCost} 🌙 (have ${ctx.shards} 🌙)`)
  }
  return {
    alreadyUnlocked: false,
    floorMet,
    shardsMet,
    canUnlock: floorMet && shardsMet,
    missingReasons,
    requiredFloor: MEADOW_SLOT3_UNLOCK.minRankedFloor,
    shardCost: MEADOW_SLOT3_UNLOCK.shardCost,
  }
}

export function checkBiomeUnlock(
  biomeId: BiomeId,
  unlockedBiomes: readonly BiomeId[],
  ctx: SanctuaryUnlockContext,
): UnlockGateStatus {
  const def = getBiomeDef(biomeId)
  if (def.unlockedByDefault || unlockedBiomes.includes(biomeId)) {
    return {
      alreadyUnlocked: true,
      floorMet: true,
      shardsMet: true,
      canUnlock: false,
      missingReasons: [],
      requiredFloor: def.unlockFloor,
      shardCost: def.unlockShards,
    }
  }
  if (ctx.sandbox) {
    return {
      alreadyUnlocked: false,
      floorMet: true,
      shardsMet: true,
      canUnlock: true,
      missingReasons: [],
      requiredFloor: def.unlockFloor,
      shardCost: 0,
    }
  }
  const missingReasons: string[] = []
  const floorMet = ctx.highestRankedFloorCleared >= def.unlockFloor
  if (!floorMet) {
    missingReasons.push(`Clear Ranked Floor ${def.unlockFloor} (best: ${ctx.highestRankedFloorCleared})`)
  }
  const shardsMet = ctx.shards >= def.unlockShards
  if (!shardsMet) {
    missingReasons.push(`Need ${def.unlockShards} 🌙 (have ${ctx.shards} 🌙)`)
  }
  return {
    alreadyUnlocked: false,
    floorMet,
    shardsMet,
    canUnlock: floorMet && shardsMet,
    missingReasons,
    requiredFloor: def.unlockFloor,
    shardCost: def.unlockShards,
  }
}

export interface DecorMilestoneContext {
  highestRankedFloorCleared: number
  maxBondLevel: number
  maxNightmarePartsOnAnyAxie: number
  sandbox: boolean
}

export function isDecorMilestoneMet(
  item: DecorItemDef,
  ctx: DecorMilestoneContext,
): boolean {
  if (ctx.sandbox || item.starter) return true
  if (!item.milestone) return false
  if (item.milestone.kind === 'towerFloor') {
    return ctx.highestRankedFloorCleared >= item.milestone.floor
  }
  if (item.milestone.kind === 'bondLevel') {
    return ctx.maxBondLevel >= item.milestone.level
  }
  if (item.milestone.kind === 'nightmareParts') {
    return ctx.maxNightmarePartsOnAnyAxie >= item.milestone.count
  }
  return false
}

export function isDecorOwned(
  item: DecorItemDef,
  ownedDecorIds: readonly string[],
  ctx: DecorMilestoneContext,
): boolean {
  if (ctx.sandbox || item.starter) return true
  if (ownedDecorIds.includes(item.id)) return true
  return isDecorMilestoneMet(item, ctx)
}

export function getAllOwnedDecorItems(
  ownedDecorIds: readonly string[],
  ctx: DecorMilestoneContext,
): DecorItemDef[] {
  return DECORATIONS_CATALOG.filter((item) => isDecorOwned(item, ownedDecorIds, ctx))
}
