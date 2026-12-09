import { countNightmareParts, getAxieCollectibleTier } from '../data/collectibles'
import type { BiomeId } from '../data/decorations'
import type {
  AxieClass,
  AxieComboSpec,
  AxieMendelianGenes,
  CustomAxieRecord,
  GeneAlleleTriad,
} from '../engine/types'
import { getLocalDateKey } from './bond'
import {
  GENE_PART_SLOTS,
  createSeededRng,
  ensureAxieGenes,
  hashString32,
  isCollectiblePartOrBody,
  isPureSixOfSix,
  normalizeStage1PartKey,
  type GenePartSlotKey,
} from './genetics'

export const MAX_BREED_COUNT = 7
export const DAILY_BIOME_BREED_CHANCE = 0.2
export const MIN_BREED_HUNGER = 50
export const MIN_BREED_HAPPINESS = 50
export const SECRET_CLASS_MUTATION_CHANCE = 0.33

export const MENDELIAN_D_WEIGHTS = {
  parentAD: 0.375,
  parentAR1: 0.09375,
  parentAR2: 0.03125,
  parentBD: 0.375,
  parentBR1: 0.09375,
  parentBR2: 0.03125,
} as const

export type EggRarityTier = 'common' | 'pure_secret' | 'collectible' | 'mystic_shiny'

export const EGG_HATCH_HOURS: Record<EggRarityTier, number> = {
  common: 1,
  pure_secret: 6,
  collectible: 12,
  mystic_shiny: 24,
}

export const EGG_RARITY_LABELS: Record<EggRarityTier, string> = {
  common: 'Common / Hybrid Egg (1h)',
  pure_secret: 'Pure / Secret Egg (6h)',
  collectible: 'Collectible Egg (12h)',
  mystic_shiny: 'Mystic / Shiny Egg (24h)',
}

export interface BiomeEgg {
  id: string
  biomeId: BiomeId
  parentAId: string
  parentBId: string
  parentAName: string
  parentBName: string
  offspringPreviewGeneSeed: number
  rarityTier: EggRarityTier
  laidAt: number
  hatchesAt: number
  xPct: number
  yPct: number
}

export interface BreedEligibilityResult {
  eligible: boolean
  reason?: string
}

export function areAxiesRelated(
  a: Pick<CustomAxieRecord, 'id' | 'parentIds'>,
  b: Pick<CustomAxieRecord, 'id' | 'parentIds'>,
): { related: boolean; reason?: string } {
  if (a.id === b.id) return { related: true, reason: 'Cannot breed an Axie with itself' }
  const pA = a.parentIds ?? null
  const pB = b.parentIds ?? null
  if (pA && (pA[0] === b.id || pA[1] === b.id)) {
    return { related: true, reason: 'Parent-child breeding is blocked' }
  }
  if (pB && (pB[0] === a.id || pB[1] === a.id)) {
    return { related: true, reason: 'Parent-child breeding is blocked' }
  }
  if (pA && pB) {
    if (pA[0] === pB[0] || pA[0] === pB[1] || pA[1] === pB[0] || pA[1] === pB[1]) {
      return { related: true, reason: 'Sibling breeding is blocked' }
    }
  }
  return { related: false }
}

export function canBreedPair(
  parentA: CustomAxieRecord,
  parentB: CustomAxieRecord,
  opts: { biomeA?: BiomeId | null; biomeB?: BiomeId | null } = {},
): BreedEligibilityResult {
  if (parentA.id === parentB.id) {
    return { eligible: false, reason: 'Parents must be two different Axies' }
  }
  if (opts.biomeA && opts.biomeB && opts.biomeA !== opts.biomeB) {
    return { eligible: false, reason: 'Both parents must be in the same Biome' }
  }
  if (parentA.starterAxieId || parentB.starterAxieId) {
    return { eligible: false, reason: 'Starter Axies cannot breed' }
  }
  if ((parentA.breedCount ?? 0) >= MAX_BREED_COUNT) {
    return { eligible: false, reason: `${parentA.name} reached max ${MAX_BREED_COUNT} breeds` }
  }
  if ((parentB.breedCount ?? 0) >= MAX_BREED_COUNT) {
    return { eligible: false, reason: `${parentB.name} reached max ${MAX_BREED_COUNT} breeds` }
  }
  const rel = areAxiesRelated(parentA, parentB)
  if (rel.related) {
    return { eligible: false, reason: rel.reason }
  }
  return { eligible: true }
}

const RARITY_RANK: Record<EggRarityTier, number> = {
  common: 0,
  pure_secret: 1,
  collectible: 2,
  mystic_shiny: 3,
}

export function classifyParentEggRarity(parent: CustomAxieRecord): EggRarityTier {
  const tier = getAxieCollectibleTier(parent)
  const nm = countNightmareParts(parent.partVariants, parent.combo)
  const body = (parent.combo?.body || '').toLowerCase()

  if (
    tier.tier === 'mystic' ||
    tier.tier === 'meo_origin' ||
    tier.tier === 'shiny_nightmare' ||
    nm.shiny > 0 ||
    body.includes('mystic') ||
    body.includes('agamo') ||
    body.includes('frosty')
  ) {
    return 'mystic_shiny'
  }

  if (
    tier.tier === 'nightmare' ||
    tier.tier === 'seasonal' ||
    nm.total > 0 ||
    body.includes('summer') ||
    body.includes('nightmare') ||
    isCollectiblePartOrBody(parent.combo.body)
  ) {
    return 'collectible'
  }

  if (
    parent.axieClass === 'Mech' ||
    parent.axieClass === 'Dawn' ||
    parent.axieClass === 'Dusk' ||
    isPureSixOfSix(parent.axieClass, parent.combo)
  ) {
    return 'pure_secret'
  }

  return 'common'
}

export function getEggRarityAndDuration(
  parentA: CustomAxieRecord,
  parentB: CustomAxieRecord,
): { rarityTier: EggRarityTier; durationHours: number; durationMs: number } {
  const rA = classifyParentEggRarity(parentA)
  const rB = classifyParentEggRarity(parentB)
  const highest = RARITY_RANK[rA] >= RARITY_RANK[rB] ? rA : rB
  const durationHours = EGG_HATCH_HOURS[highest]
  return {
    rarityTier: highest,
    durationHours,
    durationMs: durationHours * 3_600_000,
  }
}

interface WeightedToken<T> {
  tokenId: string
  value: T
  weightD: number
  weightR: number
}

function pickWeightedIndex<T>(items: readonly WeightedToken<T>[], key: 'weightD' | 'weightR', rng: () => number): number {
  const total = items.reduce((sum, it) => sum + it[key], 0)
  let roll = rng() * total
  for (let i = 0; i < items.length; i++) {
    roll -= items[i][key]
    if (roll <= 0) return i
  }
  return items.length - 1
}

/**
 * Mendelian triad inheritance for a single trait slot.
 * - D uses exact official Axie weights: 37.5% / 9.375% / 3.125% per parent.
 * - R1 and R2 draw sequentially from remaining unchosen parental tokens (weighted D > R1 > R2)
 *   without duplicating the exact same parent gene token.
 */
export function inheritGeneTriad<T>(
  triadA: GeneAlleleTriad<T>,
  triadB: GeneAlleleTriad<T>,
  rng: () => number,
): GeneAlleleTriad<T> {
  const pool: WeightedToken<T>[] = [
    { tokenId: 'A:d', value: triadA.d, weightD: MENDELIAN_D_WEIGHTS.parentAD, weightR: 0.5 },
    { tokenId: 'A:r1', value: triadA.r1, weightD: MENDELIAN_D_WEIGHTS.parentAR1, weightR: 0.32 },
    { tokenId: 'A:r2', value: triadA.r2, weightD: MENDELIAN_D_WEIGHTS.parentAR2, weightR: 0.18 },
    { tokenId: 'B:d', value: triadB.d, weightD: MENDELIAN_D_WEIGHTS.parentBD, weightR: 0.5 },
    { tokenId: 'B:r1', value: triadB.r1, weightD: MENDELIAN_D_WEIGHTS.parentBR1, weightR: 0.32 },
    { tokenId: 'B:r2', value: triadB.r2, weightD: MENDELIAN_D_WEIGHTS.parentBR2, weightR: 0.18 },
  ]

  const dIdx = pickWeightedIndex(pool, 'weightD', rng)
  const dVal = pool.splice(dIdx, 1)[0].value

  const r1Idx = pickWeightedIndex(pool, 'weightR', rng)
  const r1Val = pool.splice(r1Idx, 1)[0].value

  const r2Idx = pickWeightedIndex(pool, 'weightR', rng)
  const r2Val = pool.splice(r2Idx, 1)[0].value

  return { d: dVal, r1: r1Val, r2: r2Val }
}

/**
 * Checks whether a pair qualifies for an official 33% Purebred Secret Class Mutation:
 * - Pure Beast (6/6) + Pure Bug (6/6) -> 33% Mech
 * - Pure Plant (6/6) + Pure Bird (6/6) -> 33% Dawn
 * - Pure Reptile (6/6) + Pure Aquatic (6/6) -> 33% Dusk
 */
export function getPossibleSecretMutationClass(
  parentA: CustomAxieRecord,
  parentB: CustomAxieRecord,
): 'Mech' | 'Dawn' | 'Dusk' | null {
  const gA = ensureAxieGenes(parentA)
  const gB = ensureAxieGenes(parentB)
  if (!isPureSixOfSix(parentA.axieClass, gA) || !isPureSixOfSix(parentB.axieClass, gB)) {
    return null
  }
  const pair = new Set<AxieClass>([parentA.axieClass, parentB.axieClass])
  if (pair.has('Beast') && pair.has('Bug')) return 'Mech'
  if (pair.has('Plant') && pair.has('Bird')) return 'Dawn'
  if (pair.has('Reptile') && pair.has('Aquatic')) return 'Dusk'
  return null
}

const OFFSPRING_NAME_PREFIXES: Record<AxieClass, readonly string[]> = {
  Aquatic: ['Tide', 'Coral', 'Ripple', 'Pearl'],
  Beast: ['Ember', 'Claw', 'Roar', 'Fang'],
  Bird: ['Zephyr', 'Plume', 'Skye', 'Gale'],
  Bug: ['Chitin', 'Buzz', 'Spark', 'Amber'],
  Plant: ['Sprout', 'Petal', 'Moss', 'Bloom'],
  Reptile: ['Scale', 'Venom', 'Jade', 'Thorn'],
  Mech: ['Bolt', 'Gear', 'Servo', 'Nova'],
  Dawn: ['Lumen', 'Sol', 'Halo', 'Aura'],
  Dusk: ['Umbra', 'Vesper', 'Shade', 'Nyx'],
}

export interface BreedOffspringResult {
  ok: boolean
  reason?: string
  offspring?: CustomAxieRecord
  mutatedSecretClass?: 'Mech' | 'Dawn' | 'Dusk' | null
}

/**
 * Official Axie Breeding algorithm (`breedAxies(parentA, parentB)`).
 * Produces a Stage 1 newborn with Mendelian D/R1/R2 genetics, 33% purebred secret class mutations,
 * breedCount = 0, and parentIds = [parentA.id, parentB.id].
 */
export function breedAxies(
  parentA: CustomAxieRecord,
  parentB: CustomAxieRecord,
  opts: {
    rng?: () => number
    now?: number
    biomeA?: BiomeId | null
    biomeB?: BiomeId | null
    skipEligibilityCheck?: boolean
    offspringId?: string
  } = {},
): BreedOffspringResult {
  if (!opts.skipEligibilityCheck) {
    const check = canBreedPair(parentA, parentB, {
      biomeA: opts.biomeA,
      biomeB: opts.biomeB,
    })
    if (!check.eligible) {
      return { ok: false, reason: check.reason }
    }
  }

  const rng = opts.rng ?? Math.random
  const now = opts.now ?? Date.now()
  const gA = ensureAxieGenes(parentA)
  const gB = ensureAxieGenes(parentB)

  // 1. Class inheritance & 33% Purebred Secret Class Mutation
  const secretCandidate = getPossibleSecretMutationClass(parentA, parentB)
  let offspringClass: AxieClass
  let mutatedSecretClass: 'Mech' | 'Dawn' | 'Dusk' | null = null
  if (secretCandidate && rng() < SECRET_CLASS_MUTATION_CHANCE) {
    offspringClass = secretCandidate
    mutatedSecretClass = secretCandidate
  } else if (parentA.axieClass === parentB.axieClass) {
    offspringClass = parentA.axieClass
  } else {
    offspringClass = rng() < 0.5 ? parentA.axieClass : parentB.axieClass
  }

  // 2. Mendelian inheritance for all 6 parts + bodyShape + color
  const inheritedParts = {} as Record<GenePartSlotKey, GeneAlleleTriad<string>>
  for (const slot of GENE_PART_SLOTS) {
    const rawTriad = inheritGeneTriad(gA[slot], gB[slot], rng)
    inheritedParts[slot] = {
      d: normalizeStage1PartKey(rawTriad.d),
      r1: normalizeStage1PartKey(rawTriad.r1),
      r2: normalizeStage1PartKey(rawTriad.r2),
    }
  }
  const bodyTriad = inheritGeneTriad(gA.bodyShape, gB.bodyShape, rng)
  const colorTriad = inheritGeneTriad(gA.color, gB.color, rng)

  const genes: AxieMendelianGenes = {
    eyes: inheritedParts.eyes,
    ears: inheritedParts.ears,
    horn: inheritedParts.horn,
    mouth: inheritedParts.mouth,
    back: inheritedParts.back,
    tail: inheritedParts.tail,
    bodyShape: bodyTriad,
    color: colorTriad,
  }

  const combo: AxieComboSpec = {
    body: bodyTriad.d,
    eyes: inheritedParts.eyes.d,
    ears: inheritedParts.ears.d,
    horn: inheritedParts.horn.d,
    mouth: inheritedParts.mouth.d,
    back: inheritedParts.back.d,
    tail: inheritedParts.tail.d,
    colorVariant: colorTriad.d,
  }

  const pureOffspring = isPureSixOfSix(offspringClass, combo)
  const rarity: 'Rare' | 'Epic' | 'SSR' =
    mutatedSecretClass || isCollectiblePartOrBody(combo.body)
      ? 'SSR'
      : pureOffspring
        ? 'Epic'
        : 'Rare'

  const prefixes = OFFSPRING_NAME_PREFIXES[offspringClass] ?? OFFSPRING_NAME_PREFIXES.Beast
  const prefix = prefixes[Math.floor(rng() * prefixes.length) % prefixes.length]
  const suffixNum = Math.floor(10 + rng() * 89)
  const id =
    opts.offspringId ??
    `bred-${offspringClass.toLowerCase()}-${now.toString(36)}-${Math.floor(rng() * 1e6).toString(36)}`

  const offspring: CustomAxieRecord = {
    id,
    name: `${prefix} ${offspringClass} #${suffixNum}`,
    axieClass: offspringClass,
    combo,
    runeId: null,
    charmIds: [],
    rarity,
    // Newly hatched offspring ALWAYS start at Stage 1 parts, breedCount 0
    partStages: undefined,
    partVariants: undefined,
    genes,
    parentIds: [parentA.id, parentB.id],
    breedCount: 0,
    createdAt: now,
  }

  return { ok: true, offspring, mutatedSecretClass }
}

export function findEligiblePairsInBiome(
  biomeAxies: readonly CustomAxieRecord[],
  getPetVitals: (id: string) => { hunger: number; happiness: number },
  opts: { ignoreVitals?: boolean } = {},
): Array<[CustomAxieRecord, CustomAxieRecord]> {
  const pairs: Array<[CustomAxieRecord, CustomAxieRecord]> = []
  for (let i = 0; i < biomeAxies.length; i++) {
    for (let j = i + 1; j < biomeAxies.length; j++) {
      const a = biomeAxies[i]
      const b = biomeAxies[j]
      if (!canBreedPair(a, b).eligible) continue
      if (!opts.ignoreVitals) {
        const vA = getPetVitals(a.id)
        const vB = getPetVitals(b.id)
        if (
          vA.hunger < MIN_BREED_HUNGER ||
          vA.happiness < MIN_BREED_HAPPINESS ||
          vB.hunger < MIN_BREED_HUNGER ||
          vB.happiness < MIN_BREED_HAPPINESS
        ) {
          continue
        }
      }
      pairs.push([a, b])
    }
  }
  return pairs
}

export function createBiomeEgg(
  biomeId: BiomeId,
  parentA: CustomAxieRecord,
  parentB: CustomAxieRecord,
  opts: { now?: number; rng?: () => number; xPct?: number; yPct?: number } = {},
): BiomeEgg {
  const now = opts.now ?? Date.now()
  const rng = opts.rng ?? Math.random
  const { rarityTier, durationMs } = getEggRarityAndDuration(parentA, parentB)
  const seed = hashString32(`${biomeId}|${parentA.id}|${parentB.id}|${now}|${Math.floor(rng() * 1e9)}`)
  return {
    id: `egg-${biomeId}-${now.toString(36)}-${(seed % 9999).toString(36)}`,
    biomeId,
    parentAId: parentA.id,
    parentBId: parentB.id,
    parentAName: parentA.name,
    parentBName: parentB.name,
    offspringPreviewGeneSeed: seed,
    rarityTier,
    laidAt: now,
    hatchesAt: now + durationMs,
    xPct: opts.xPct ?? 50,
    yPct: opts.yPct ?? 78,
  }
}

export function isEggReadyToHatch(egg: BiomeEgg | null | undefined, now = Date.now()): boolean {
  if (!egg) return false
  return now >= egg.hatchesAt
}

export function rollDailyBiomeEgg(opts: {
  biomeId: BiomeId
  lastBreedRollDate: string | null
  activeEgg: BiomeEgg | null
  biomeAxies: readonly CustomAxieRecord[]
  getPetVitals: (id: string) => { hunger: number; happiness: number }
  now?: number
  rng?: () => number
  force?: boolean
}): {
  rolled: boolean
  dateKey: string
  egg: BiomeEgg | null
  pair: [CustomAxieRecord, CustomAxieRecord] | null
  reason?: string
} {
  const now = opts.now ?? Date.now()
  const rng = opts.rng ?? Math.random
  const today = getLocalDateKey(now)

  if (opts.activeEgg) {
    return {
      rolled: false,
      dateKey: opts.lastBreedRollDate ?? today,
      egg: null,
      pair: null,
      reason: 'Biome already has an incubating egg',
    }
  }
  if (!opts.force && opts.lastBreedRollDate === today) {
    return {
      rolled: false,
      dateKey: today,
      egg: null,
      pair: null,
      reason: 'Already rolled today',
    }
  }

  const pairs = findEligiblePairsInBiome(opts.biomeAxies, opts.getPetVitals, {
    ignoreVitals: !!opts.force,
  })
  if (pairs.length === 0) {
    return {
      rolled: false,
      dateKey: opts.force ? (opts.lastBreedRollDate ?? today) : today,
      egg: null,
      pair: null,
      reason: 'Need ≥ 2 eligible unrelated non-Starter Axies in this Biome (Hunger & Happy ≥ 50%)',
    }
  }

  if (!opts.force && rng() >= DAILY_BIOME_BREED_CHANCE) {
    return { rolled: true, dateKey: today, egg: null, pair: null }
  }

  const chosenPair = pairs[Math.floor(rng() * pairs.length) % pairs.length]
  const egg = createBiomeEgg(opts.biomeId, chosenPair[0], chosenPair[1], { now, rng })
  return { rolled: true, dateKey: today, egg, pair: chosenPair }
}

export function materializeOffspringFromEgg(
  egg: BiomeEgg,
  parentA: CustomAxieRecord,
  parentB: CustomAxieRecord,
  now = Date.now(),
): BreedOffspringResult {
  const seededRng = createSeededRng(egg.offspringPreviewGeneSeed)
  return breedAxies(parentA, parentB, {
    rng: seededRng,
    now,
    skipEligibilityCheck: true,
    offspringId: `bred-${egg.id}`,
  })
}
