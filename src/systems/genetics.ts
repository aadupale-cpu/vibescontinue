import { PART_SKIN_TO_ABILITY, getPartCardMeta } from '../engine/partCardArt'
import type {
  AxieClass,
  AxieComboSpec,
  AxieMendelianGenes,
  CustomAxieRecord,
  GeneAlleleTriad,
} from '../engine/types'

export const GENE_SCANNER_MIN_BOND_LEVEL = 10

export type GenePartSlotKey = 'eyes' | 'ears' | 'horn' | 'mouth' | 'back' | 'tail'

export const GENE_PART_SLOTS: readonly GenePartSlotKey[] = [
  'eyes',
  'ears',
  'horn',
  'mouth',
  'back',
  'tail',
] as const

const BASE_CLASSES = ['aquatic', 'beast', 'bird', 'bug', 'plant', 'reptile'] as const
type BaseClassLower = (typeof BASE_CLASSES)[number]

const STANDARD_BODIES = [
  'body-normal',
  'body-fuzzy',
  'body-sumo',
  'body-curly',
  'body-spiky',
  'body-wetdog',
] as const

const COLOR_POOL_BY_CLASS: Record<AxieClass, readonly number[]> = {
  Beast: [1, 2, 3, 4, 5, 6],
  Plant: [7, 8, 9, 10, 11, 12],
  Aquatic: [13, 14, 15, 16, 17, 18],
  Reptile: [19, 20, 21, 22, 23, 24],
  Bug: [25, 26, 27, 28, 29],
  Bird: [30, 31, 32, 33, 34, 35],
  Mech: [36, 37, 38],
  Dawn: [39, 40, 41],
  Dusk: [42, 43, 44],
}

const PREFIX_TO_CLASS: Record<string, AxieClass> = {
  aquatic: 'Aquatic',
  beast: 'Beast',
  bird: 'Bird',
  bug: 'Bug',
  plant: 'Plant',
  reptile: 'Reptile',
  mech: 'Mech',
  dawn: 'Dawn',
  dusk: 'Dusk',
}

/**
 * Deterministic PRNG (Mulberry32) seeded from a 32-bit unsigned integer.
 */
export function createSeededRng(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function hashString32(input: string): number {
  let h = 2166136261 >>> 0
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i)
    h = Math.imul(h, 16777619) >>> 0
  }
  return h >>> 0
}

/**
 * Valid Stage 1 standard part keys per slot & base class, derived directly from PART_SKIN_TO_ABILITY
 * so every generated recessive part renders cleanly in @axieinfinity/mixer and has an official card.
 */
const VALID_STD_PARTS: Record<GenePartSlotKey, Record<BaseClassLower, string[]>> = (() => {
  const table = {} as Record<GenePartSlotKey, Record<BaseClassLower, string[]>>
  for (const slot of GENE_PART_SLOTS) {
    table[slot] = {
      aquatic: [],
      beast: [],
      bird: [],
      bug: [],
      plant: [],
      reptile: [],
    }
  }
  for (const key of Object.keys(PART_SKIN_TO_ABILITY)) {
    const [slotRaw, skin] = key.split(':')
    if (!slotRaw || !skin) continue
    if (!GENE_PART_SLOTS.includes(slotRaw as GenePartSlotKey)) continue
    const m = skin.match(/^(aquatic|beast|bird|bug|plant|reptile)-(\d{2})$/)
    if (!m) continue
    const cls = m[1] as BaseClassLower
    const slot = slotRaw as GenePartSlotKey
    if (!table[slot][cls].includes(skin)) {
      table[slot][cls].push(skin)
    }
  }
  for (const slot of GENE_PART_SLOTS) {
    for (const cls of BASE_CLASSES) {
      table[slot][cls].sort()
      if (table[slot][cls].length === 0) {
        table[slot][cls] = [`${cls}-02`, `${cls}-04`, `${cls}-08`, `${cls}-10`]
      }
    }
  }
  return table
})()

export function normalizeStage1PartKey(raw: string): string {
  return (raw || '').replace(/-lv2$/i, '').trim()
}

export function inferGenePartClass(partKey: string, fallback: AxieClass): AxieClass {
  const clean = normalizeStage1PartKey(partKey).toLowerCase()
  const prefix = clean.split('-')[0] ?? ''
  if (PREFIX_TO_CLASS[prefix]) return PREFIX_TO_CLASS[prefix]
  return fallback
}

function mapToBaseClassLower(cls: AxieClass, rng: () => number): BaseClassLower {
  const lower = cls.toLowerCase()
  if ((BASE_CLASSES as readonly string[]).includes(lower)) {
    return lower as BaseClassLower
  }
  if (cls === 'Mech') return rng() < 0.5 ? 'beast' : 'bug'
  if (cls === 'Dawn') return rng() < 0.5 ? 'plant' : 'bird'
  return rng() < 0.5 ? 'reptile' : 'aquatic'
}

export function isCollectiblePartOrBody(value: string): boolean {
  const v = (value || '').toLowerCase()
  return (
    v.includes('mystic') ||
    v.includes('summer') ||
    v.includes('xmas') ||
    v.includes('japan') ||
    v.includes('agamo') ||
    v.includes('frosty') ||
    v.includes('nightmare') ||
    v.includes('shiny') ||
    /^nas?-/i.test(v)
  )
}

/**
 * Checks whether all 6 expressed Dominant (D) parts belong to the Axie's own class.
 */
export function isPureSixOfSix(
  axieClass: AxieClass,
  comboOrGenes: AxieComboSpec | AxieMendelianGenes,
): boolean {
  const isGenes = typeof (comboOrGenes as AxieMendelianGenes).eyes === 'object'
  for (const slot of GENE_PART_SLOTS) {
    const partVal = isGenes
      ? (comboOrGenes as AxieMendelianGenes)[slot].d
      : (comboOrGenes as AxieComboSpec)[slot]
    const inferred = inferGenePartClass(partVal, axieClass)
    if (inferred !== axieClass) return false
  }
  return true
}

function pickFrom<T>(arr: readonly T[], rng: () => number): T {
  return arr[Math.floor(rng() * arr.length) % arr.length]
}

function rollRecessivePart(
  slot: GenePartSlotKey,
  preferredClass: BaseClassLower,
  sameClassProb: number,
  exclude: string[],
  rng: () => number,
): string {
  const chosenClass: BaseClassLower =
    rng() < sameClassProb
      ? preferredClass
      : pickFrom(
          BASE_CLASSES.filter((c) => c !== preferredClass),
          rng,
        )
  const pool = VALID_STD_PARTS[slot][chosenClass]
  const filtered = pool.filter((p) => !exclude.includes(p))
  return pickFrom(filtered.length > 0 ? filtered : pool, rng)
}

/**
 * Deterministically generates a full Mendelian genotype (D, R1, R2) for an Axie record.
 * - Pure 6/6 Axies bias R1/R2 strongly toward same-class parts.
 * - Collectible/Mystic Axies preserve special tags in D and roll class recessives for R1/R2.
 * - Hybrid Axies seed realistic mixed recessives.
 */
export function generateAxieGenes(
  record: Pick<CustomAxieRecord, 'id' | 'axieClass' | 'combo' | 'rarity'>,
): AxieMendelianGenes {
  const seed = hashString32(
    `${record.id}|${record.axieClass}|${record.combo.body}|${record.combo.eyes}|${record.combo.ears}|${record.combo.horn}|${record.combo.mouth}|${record.combo.back}|${record.combo.tail}|${record.combo.colorVariant}`,
  )
  const rng = createSeededRng(seed)

  const pure = isPureSixOfSix(record.axieClass, record.combo)
  const isCollectible =
    isCollectiblePartOrBody(record.combo.body) ||
    GENE_PART_SLOTS.some((s) => isCollectiblePartOrBody(record.combo[s]))

  const r1SameProb = pure ? 0.88 : isCollectible ? 0.72 : 0.55
  const r2SameProb = pure ? 0.78 : isCollectible ? 0.58 : 0.4

  const makePartTriad = (slot: GenePartSlotKey): GeneAlleleTriad<string> => {
    const d = normalizeStage1PartKey(record.combo[slot]) || `${mapToBaseClassLower(record.axieClass, rng)}-02`
    const dClass = isCollectiblePartOrBody(d)
      ? mapToBaseClassLower(record.axieClass, rng)
      : mapToBaseClassLower(inferGenePartClass(d, record.axieClass), rng)
    const r1 = rollRecessivePart(slot, dClass, r1SameProb, [d], rng)
    const r2 = rollRecessivePart(slot, dClass, r2SameProb, [d, r1], rng)
    return { d, r1, r2 }
  }

  const bodyD = record.combo.body || 'body-normal'
  const bodyR1 = pickFrom(
    STANDARD_BODIES.filter((b) => b !== bodyD),
    rng,
  )
  const bodyR2 = pickFrom(
    STANDARD_BODIES.filter((b) => b !== bodyD && b !== bodyR1),
    rng,
  )

  const colorPool = COLOR_POOL_BY_CLASS[record.axieClass] ?? COLOR_POOL_BY_CLASS.Beast
  const colorD = typeof record.combo.colorVariant === 'number' ? record.combo.colorVariant : colorPool[0]
  const colorR1 = pickFrom(colorPool, rng)
  const otherColors = COLOR_POOL_BY_CLASS[
    pickFrom(['Beast', 'Plant', 'Aquatic', 'Bird', 'Bug', 'Reptile'] as const, rng)
  ]
  const colorR2 = rng() < r2SameProb ? pickFrom(colorPool, rng) : pickFrom(otherColors, rng)

  return {
    eyes: makePartTriad('eyes'),
    ears: makePartTriad('ears'),
    horn: makePartTriad('horn'),
    mouth: makePartTriad('mouth'),
    back: makePartTriad('back'),
    tail: makePartTriad('tail'),
    bodyShape: { d: bodyD, r1: bodyR1, r2: bodyR2 },
    color: { d: colorD, r1: colorR1, r2: colorR2 },
  }
}

export function ensureAxieGenes(record: CustomAxieRecord): AxieMendelianGenes {
  if (
    record.genes &&
    record.genes.eyes?.d &&
    record.genes.ears?.d &&
    record.genes.horn?.d &&
    record.genes.mouth?.d &&
    record.genes.back?.d &&
    record.genes.tail?.d &&
    record.genes.bodyShape?.d &&
    typeof record.genes.color?.d === 'number'
  ) {
    return record.genes
  }
  const generated = generateAxieGenes(record)
  record.genes = generated
  if (record.parentIds === undefined) record.parentIds = null
  if (typeof record.breedCount !== 'number') record.breedCount = 0
  return generated
}

export function canViewRecessiveGenes(bondLevel: number, sandbox = false): boolean {
  return sandbox || bondLevel >= GENE_SCANNER_MIN_BOND_LEVEL
}

export function formatGenePartLabel(
  slot: GenePartSlotKey,
  partKey: string,
  fallbackClass: AxieClass,
): { name: string; cls: AxieClass } {
  const clean = normalizeStage1PartKey(partKey)
  const meta = getPartCardMeta(slot, clean)
  const cls = inferGenePartClass(clean, fallbackClass)
  if (meta) {
    return { name: meta.name, cls: (meta.partClass as AxieClass) || cls }
  }
  return { name: clean, cls }
}
