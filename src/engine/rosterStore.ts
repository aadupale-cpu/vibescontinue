import { AXIE_CLASSES, CHARMS, ORIGINS_BASE_HP, RUNES, STAGE2_PART_HP_BONUS } from './constants'
import { getAxieCollectibleTier } from '../data/collectibles'
import { ensureAxieGenes } from '../systems/genetics'
import { buildClassicCardsForAxie } from './cardsClassic'
import { buildOriginsCardsForAxie, ORIGINS_SLOTS } from './cardsOrigins'
import { getStarterCardsForAxie } from './starterCards'
import { getCharmById, getRuneById } from './runesCharms'
import type {
  AxieClass,
  AxieComboSpec,
  AxieUnit,
  BattleRuleset,
  CardDef,
  CharmDef,
  CustomAxieRecord,
  GridPosIndex,
  PartStagesMap,
  RuneDef,
  TeamSide,
} from './types'

const STORAGE_KEY = 'vibeathon-origins-roster-v2'

const PART_PREFIX_TO_CLASS: Record<string, AxieClass> = {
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

export function inferPartClass(partKey: string, fallbackClass: AxieClass): AxieClass {
  const prefix = partKey.split('-')[0]?.toLowerCase() ?? ''
  return PART_PREFIX_TO_CLASS[prefix] ?? fallbackClass
}

export interface OriginsHpBreakdown {
  baseHp: number
  collectibleHp: number
  stage2Count: number
  stage2Hp: number
  charmHp: number
  runeHp: number
  /** Exact unit maxHp before battle-start Rune hooks (Base 400 + Collectible + Stage 2 + Charms). */
  totalHp: number
  /** Full in-battle HP once battle-start HP Runes (Sturdy Fighter +50 / Leaf Cloak +45) activate. */
  battleTotalHp: number
}

const RUNE_BATTLE_START_HP: Record<string, number> = {
  'sturdy-fighter': 50,
  'leaf-cloak': 45,
}

export function computeOriginsAxieHp(
  record: Pick<
    CustomAxieRecord,
    'axieClass' | 'combo' | 'partStages' | 'partVariants' | 'awakened' | 'rarity' | 'charmIds' | 'cardCharms' | 'runeId'
  >,
): OriginsHpBreakdown {
  const baseHp = ORIGINS_BASE_HP
  const collectiblePerks = getAxieCollectibleTier(record as CustomAxieRecord)
  const collectibleHp = collectiblePerks.hpBonus

  let stage2Count = 0
  for (const slot of ORIGINS_SLOTS) {
    const slotKey = slot.toLowerCase() as 'eyes' | 'ears' | 'horn' | 'mouth' | 'back' | 'tail'
    const partVal = record.combo?.[slotKey] ?? ''
    if (
      record.awakened ||
      record.partStages?.[slot] === 2 ||
      /-lv2$/i.test(partVal) ||
      /^nas?-/i.test(partVal)
    ) {
      stage2Count += 1
    }
  }
  const stage2Hp = stage2Count * STAGE2_PART_HP_BONUS

  const cardCharmIds = record.cardCharms
    ? Object.values(record.cardCharms).filter((v): v is string => !!v)
    : []
  const allCharmIds = cardCharmIds.length > 0 ? cardCharmIds : (record.charmIds ?? [])
  let charmHp = 0
  for (const id of allCharmIds) {
    const cat = getCharmById(id)
    if (cat?.modifiers.hpBonus) {
      charmHp += cat.modifiers.hpBonus
    } else if (id === 'sturdy-shell') {
      charmHp += 15
    }
  }

  const runeHp = record.runeId ? (RUNE_BATTLE_START_HP[record.runeId] ?? 0) : 0
  const totalHp = baseHp + collectibleHp + stage2Hp + charmHp
  return {
    baseHp,
    collectibleHp,
    stage2Count,
    stage2Hp,
    charmHp,
    runeHp,
    totalHp,
    battleTotalHp: totalHp + runeHp,
  }
}

export function buildCardsForCombo(
  axieClass: AxieClass,
  combo?: AxieComboSpec,
  morph?: CustomAxieRecord['morph'],
  partStages?: PartStagesMap,
  ruleset: BattleRuleset = 'origins',
  morphs?: CustomAxieRecord['morphs'],
  awakened?: boolean,
  starterAxieId?: number,
): CardDef[] {
  if (starterAxieId != null) {
    const starterCards = getStarterCardsForAxie(starterAxieId, ruleset, {
      partStages,
      awakened,
      morph,
      morphs,
    })
    if (starterCards) return starterCards
  }
  if (ruleset === 'classic') {
    return buildClassicCardsForAxie(axieClass, combo)
  }
  return buildOriginsCardsForAxie(axieClass, combo, morph, partStages, morphs, awakened)
}

export function buildDeckForTeam(
  team: AxieUnit[],
  ruleset: BattleRuleset,
): Array<{ ownerAxieId: string; def: CardDef }> {
  const deck: Array<{ ownerAxieId: string; def: CardDef }> = []
  for (const unit of team) {
    const starterCards =
      unit.starterAxieId != null
        ? getStarterCardsForAxie(unit.starterAxieId, ruleset, {
            partStages: unit.partStages,
            awakened: unit.awakened,
            morph: unit.morph,
            morphs: unit.morphs,
          })
        : null
    const cards =
      starterCards ??
      (ruleset === 'classic'
        ? buildClassicCardsForAxie(unit.axieClass, unit.combo)
        : buildOriginsCardsForAxie(
            unit.axieClass,
            unit.combo,
            unit.morph,
            unit.partStages,
            unit.morphs,
            unit.awakened,
          ))
    for (const def of cards) {
      deck.push({ ownerAxieId: unit.id, def })
    }
  }
  return deck
}

export function toAxieUnit(
  record: CustomAxieRecord,
  team: TeamSide,
  slot: 0 | 1 | 2,
  posIndex?: GridPosIndex,
  ruleset: BattleRuleset = 'origins',
): AxieUnit {
  const resolveCharm = (id: string): CharmDef | undefined => {
    const cat = getCharmById(id)
    if (cat) {
      return { id: cat.id, name: cat.name, axieClass: cat.cls, description: cat.desc }
    }
    return CHARMS[id]
  }

  const cardCharmIds = record.cardCharms
    ? Object.values(record.cardCharms).filter((v): v is string => !!v)
    : []
  const allCharmIds = cardCharmIds.length > 0 ? cardCharmIds : record.charmIds
  const charms = allCharmIds.map(resolveCharm).filter((c): c is CharmDef => !!c)

  const collectiblePerks = getAxieCollectibleTier(record)
  const effectiveClass =
    collectiblePerks.canClassMorph && record.classMorph ? record.classMorph : record.axieClass

  const originsHp = computeOriginsAxieHp(record)
  const maxHp =
    ruleset === 'classic'
      ? (AXIE_CLASSES[record.axieClass]?.baseHp ?? 310)
      : originsHp.totalHp

  const effectivePartStages: PartStagesMap | undefined = record.awakened
    ? { Eyes: 2, Ears: 2, Horn: 2, Mouth: 2, Back: 2, Tail: 2, ...(record.partStages ?? {}) }
    : record.partStages
      ? { ...record.partStages }
      : undefined

  let rune: RuneDef | null = null
  if (record.runeId) {
    const catRune = getRuneById(record.runeId)
    if (catRune) {
      rune = {
        id: catRune.id,
        name: catRune.name,
        axieClass: catRune.cls,
        description: catRune.desc,
      }
    } else {
      rune = RUNES[record.runeId] ?? null
    }
  }

  const statuses: AxieUnit['statuses'] = []

  return {
    id: `${team === 'player' ? 'p' : 'e'}-${['front', 'mid', 'back'][slot]}-${record.id}`,
    name: record.name,
    axieClass: effectiveClass,
    genes: '',
    combo: { ...record.combo },
    starterAxieId: record.starterAxieId,
    awakened: record.awakened,
    partStages: effectivePartStages,
    partVariants: record.partVariants ? { ...record.partVariants } : undefined,
    nightmareAccessory: record.nightmareAccessory ?? null,
    morph: record.morph ? { ...record.morph } : null,
    morphs: record.morphs ? record.morphs.map((m) => ({ ...m })) : undefined,
    classMorph: record.classMorph ?? null,
    team,
    slot,
    posIndex,
    hp: maxHp,
    maxHp,
    charmHpApplied: ruleset === 'origins',
    shield: 0,
    rune,
    charms,
    cardCharms: record.cardCharms ? { ...record.cardCharms } : undefined,
    statuses,
    secrets: [],
    powers: [],
  }
}

function pickRandom<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)]
}

const BEGINNER_CLASSES: AxieClass[] = ['Beast', 'Plant', 'Bird']
const BEGINNER_PART_CLASSES = ['beast', 'plant', 'bird', 'aquatic', 'bug', 'reptile'] as const
const BEGINNER_PART_NUMS = ['02', '04', '06', '08', '10', '12'] as const
const BEGINNER_BODIES = ['body-normal', 'body-fuzzy', 'body-sumo', 'body-curly', 'body-spiky'] as const
const BEGINNER_COLORS: Record<'Beast' | 'Plant' | 'Bird', readonly number[]> = {
  Beast: [1, 2, 3, 4, 5, 6],
  Plant: [7, 8, 9, 10, 11, 12],
  Bird: [30, 31, 32, 33, 34, 35],
}
const BEGINNER_RUNES: Record<'Beast' | 'Plant' | 'Bird', string> = {
  Beast: 'savagery',
  Plant: 'leafy-shield',
  Bird: 'razor-feather',
}

export function createRandomBeginnerAxie(): CustomAxieRecord {
  const axieClass = pickRandom(BEGINNER_CLASSES) as 'Beast' | 'Plant' | 'Bird'
  const randPart = () => `${pickRandom(BEGINNER_PART_CLASSES)}-${pickRandom(BEGINNER_PART_NUMS)}`
  const rec: CustomAxieRecord = {
    id: `beginner-${axieClass.toLowerCase()}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    name: `${axieClass} Buddy`,
    axieClass,
    combo: {
      body: pickRandom(BEGINNER_BODIES),
      eyes: randPart(),
      ears: randPart(),
      horn: randPart(),
      mouth: randPart(),
      back: randPart(),
      tail: randPart(),
      colorVariant: pickRandom(BEGINNER_COLORS[axieClass]),
    },
    runeId: BEGINNER_RUNES[axieClass],
    charmIds: [],
    parentIds: null,
    breedCount: 0,
    createdAt: Date.now(),
  }
  ensureAxieGenes(rec)
  return rec
}

function defaultSeeds(): CustomAxieRecord[] {
  return [createRandomBeginnerAxie()]
}

const DEFAULT_GRID_POSITIONS: [GridPosIndex, GridPosIndex, GridPosIndex] = [1, 0, 4]

type PersistedPayload = {
  records: CustomAxieRecord[]
  playerTeamIds: [string, string, string]
  enemyTeamIds: [string, string, string]
  playerPositions?: [GridPosIndex, GridPosIndex, GridPosIndex]
  enemyPositions?: [GridPosIndex, GridPosIndex, GridPosIndex]
}

export class RosterStore {
  private data: PersistedPayload

  constructor() {
    this.data = this.load()
  }

  private getStorage(): Storage | null {
    try {
      return typeof globalThis.localStorage !== 'undefined' ? globalThis.localStorage : null
    } catch {
      return null
    }
  }

  private load(): PersistedPayload {
    const store = this.getStorage()
    if (store) {
      const raw = store.getItem(STORAGE_KEY)
      if (raw) {
        try {
          const parsed = JSON.parse(raw) as PersistedPayload
          if (Array.isArray(parsed.records) && parsed.records.length >= 1) {
            for (const rec of parsed.records) {
              ensureAxieGenes(rec)
            }
            return parsed
          }
        } catch {
          /* fall back to seeds */
        }
      }
    }
    const seeds = defaultSeeds()
    const payload: PersistedPayload = {
      records: seeds,
      playerTeamIds: [seeds[0].id, '', ''],
      enemyTeamIds: [seeds[0].id, '', ''],
      playerPositions: [...DEFAULT_GRID_POSITIONS],
      enemyPositions: [...DEFAULT_GRID_POSITIONS],
    }
    this.save(payload)
    return payload
  }

  save(payload = this.data) {
    this.data = payload
    const store = this.getStorage()
    if (store) {
      store.setItem(STORAGE_KEY, JSON.stringify(payload))
    }
  }

  list(): CustomAxieRecord[] {
    return [...this.data.records]
  }

  get(id: string): CustomAxieRecord | undefined {
    return this.data.records.find((r) => r.id === id)
  }

  upsert(record: CustomAxieRecord): CustomAxieRecord {
    const copy: CustomAxieRecord = {
      ...record,
      combo: { ...record.combo },
      charmIds: [...record.charmIds],
      partStages: record.partStages ? { ...record.partStages } : undefined,
      partVariants: record.partVariants ? { ...record.partVariants } : undefined,
      morphs: record.morphs ? record.morphs.map((m) => ({ ...m })) : undefined,
      genes: record.genes
        ? {
            eyes: { ...record.genes.eyes },
            ears: { ...record.genes.ears },
            horn: { ...record.genes.horn },
            mouth: { ...record.genes.mouth },
            back: { ...record.genes.back },
            tail: { ...record.genes.tail },
            bodyShape: { ...record.genes.bodyShape },
            color: { ...record.genes.color },
          }
        : undefined,
      parentIds: record.parentIds ? [record.parentIds[0], record.parentIds[1]] : null,
      breedCount: typeof record.breedCount === 'number' ? record.breedCount : 0,
    }
    ensureAxieGenes(copy)
    const idx = this.data.records.findIndex((r) => r.id === copy.id)
    if (idx >= 0) {
      this.data.records[idx] = copy
    } else {
      this.data.records.push(copy)
      const pEmpty = this.data.playerTeamIds.findIndex((id) => !id)
      if (pEmpty >= 0 && !this.data.playerTeamIds.includes(copy.id)) {
        this.data.playerTeamIds[pEmpty] = copy.id
      }
      const eEmpty = this.data.enemyTeamIds.findIndex((id) => !id)
      if (eEmpty >= 0 && !this.data.enemyTeamIds.includes(copy.id)) {
        this.data.enemyTeamIds[eEmpty] = copy.id
      }
    }
    this.save()
    return copy
  }

  clone(id: string): CustomAxieRecord | null {
    const orig = this.get(id)
    if (!orig) return null
    const cloned: CustomAxieRecord = {
      ...orig,
      id: `axie-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      name: `${orig.name} Copy`,
      combo: { ...orig.combo },
      charmIds: [...orig.charmIds],
      createdAt: Date.now(),
    }
    this.data.records.push(cloned)
    this.save()
    return cloned
  }

  remove(id: string): boolean {
    if (this.data.records.length <= 1) return false
    const before = this.data.records.length
    this.data.records = this.data.records.filter((r) => r.id !== id)
    if (this.data.records.length === before) return false

    const fallbackId = this.data.records[0].id
    this.data.playerTeamIds = this.data.playerTeamIds.map((tid) =>
      tid === id ? fallbackId : tid,
    ) as [string, string, string]
    this.data.enemyTeamIds = this.data.enemyTeamIds.map((tid) =>
      tid === id ? fallbackId : tid,
    ) as [string, string, string]
    this.save()
    return true
  }

  getTeamIds(side: TeamSide): [string, string, string] {
    return side === 'player' ? [...this.data.playerTeamIds] : [...this.data.enemyTeamIds]
  }

  getTeamPositions(side: TeamSide): [GridPosIndex, GridPosIndex, GridPosIndex] {
    const raw = side === 'player' ? this.data.playerPositions : this.data.enemyPositions
    if (Array.isArray(raw) && raw.length === 3) {
      return [...raw] as [GridPosIndex, GridPosIndex, GridPosIndex]
    }
    return [...DEFAULT_GRID_POSITIONS]
  }

  setTeamSlotPosition(side: TeamSide, slot: 0 | 1 | 2, posIndex: GridPosIndex) {
    const cur = this.getTeamPositions(side)
    const prevPos = cur[slot]
    if (prevPos === posIndex) return
    const otherSlot = cur.findIndex((p, idx) => idx !== slot && p === posIndex)
    if (otherSlot >= 0) {
      cur[otherSlot] = prevPos
    }
    cur[slot] = posIndex
    if (side === 'player') this.data.playerPositions = cur
    else this.data.enemyPositions = cur
    this.save()
  }

  setTeamSlot(side: TeamSide, slot: 0 | 1 | 2, axieId: string) {
    if (axieId && !this.get(axieId)) return
    const arr = side === 'player' ? this.data.playerTeamIds : this.data.enemyTeamIds
    if (!axieId && arr.filter(Boolean).length <= 1) return
    arr[slot] = axieId
    this.save()
  }

  swapTeamSlots(side: TeamSide, slotA: 0 | 1 | 2, slotB: 0 | 1 | 2) {
    if (slotA === slotB) return
    const arr = side === 'player' ? this.data.playerTeamIds : this.data.enemyTeamIds
    ;[arr[slotA], arr[slotB]] = [arr[slotB], arr[slotA]]
    this.save()
  }

  buildBattleTeams(): { playerTeam: AxieUnit[]; enemyTeam: AxieUnit[] } {
    const resolve = (
      ids: [string, string, string],
      positions: [GridPosIndex, GridPosIndex, GridPosIndex],
      side: TeamSide,
    ): AxieUnit[] => {
      const units: AxieUnit[] = []
      const seen = new Set<string>()
      ids.forEach((id, i) => {
        if (!id || seen.has(id)) return
        const rec = this.get(id)
        if (!rec) return
        seen.add(id)
        units.push(toAxieUnit(rec, side, i as 0 | 1 | 2, positions[i] ?? DEFAULT_GRID_POSITIONS[i]))
      })
      if (units.length === 0 && this.data.records[0]) {
        units.push(toAxieUnit(this.data.records[0], side, 0, positions[0] ?? 1))
      }
      return units
    }
    return {
      playerTeam: resolve(this.data.playerTeamIds, this.getTeamPositions('player'), 'player'),
      enemyTeam: resolve(this.data.enemyTeamIds, this.getTeamPositions('enemy'), 'enemy'),
    }
  }

  exportJson(): string {
    return JSON.stringify(this.data, null, 2)
  }

  importJson(raw: string): number {
    const parsed = JSON.parse(raw) as Partial<PersistedPayload> | CustomAxieRecord[]
    if (Array.isArray(parsed)) {
      if (parsed.length === 0) throw new Error('Empty roster array')
      this.data.records = parsed
      this.data.playerTeamIds = [
        parsed[0].id,
        parsed[1 % parsed.length].id,
        parsed[2 % parsed.length].id,
      ]
      this.data.enemyTeamIds = [
        parsed[3 % parsed.length].id,
        parsed[4 % parsed.length].id,
        parsed[5 % parsed.length].id,
      ]
      this.save()
      return parsed.length
    }
    if (!Array.isArray(parsed.records) || parsed.records.length === 0) {
      throw new Error('Invalid roster JSON format')
    }
    this.data = {
      records: parsed.records,
      playerTeamIds: parsed.playerTeamIds ?? [
        parsed.records[0].id,
        parsed.records[1 % parsed.records.length].id,
        parsed.records[2 % parsed.records.length].id,
      ],
      enemyTeamIds: parsed.enemyTeamIds ?? [
        parsed.records[3 % parsed.records.length].id,
        parsed.records[4 % parsed.records.length].id,
        parsed.records[5 % parsed.records.length].id,
      ],
    }
    this.save()
    return this.data.records.length
  }
}
