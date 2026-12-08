import { AXIE_CLASSES, CHARMS, CLASS_CARDS, RUNES } from './constants'
import { getCharmById, getRuneById } from './runesCharms'
import type {
  AxieClass,
  AxieComboSpec,
  AxieUnit,
  CardDef,
  CharmDef,
  CustomAxieRecord,
  PartSlot,
  RuneDef,
  TeamSide,
} from './types'

const STORAGE_KEY = 'vibeathon-origins-roster-v2'

const SLOT_ORDER: PartSlot[] = ['Eyes', 'Ears', 'Horn', 'Mouth', 'Back', 'Tail']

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

export function buildCardsForCombo(
  axieClass: AxieClass,
  combo?: AxieComboSpec,
  morph?: CustomAxieRecord['morph'],
): CardDef[] {
  if (!combo) {
    return [...(CLASS_CARDS[axieClass] ?? CLASS_CARDS.Aquatic)]
  }
  const slotToPartKey: Record<PartSlot, string> = {
    Eyes: combo.eyes,
    Ears: combo.ears,
    Horn: combo.horn,
    Mouth: combo.mouth,
    Back: combo.back,
    Tail: combo.tail,
  }
  return SLOT_ORDER.map((slot) => {
    const partClass =
      morph && morph.slot === slot && morph.battlesLeft > 0
        ? morph.morphedClass
        : inferPartClass(slotToPartKey[slot], axieClass)
    const pool = CLASS_CARDS[partClass] ?? CLASS_CARDS[axieClass] ?? CLASS_CARDS.Aquatic
    return pool.find((c) => c.partSlot === slot) ?? pool[0]
  })
}

export function toAxieUnit(
  record: CustomAxieRecord,
  team: TeamSide,
  slot: 0 | 1 | 2,
): AxieUnit {
  const baseHp = AXIE_CLASSES[record.axieClass]?.baseHp ?? 310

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

  const hpBonus = charms.some((c) => c.id === 'sturdy-shell') ? 15 : 0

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

  const statuses =
    rune?.id === 'endless-anger'
      ? [{ id: 'rage' as const, name: 'Rage', stacks: 1, kind: 'buff' as const }]
      : []

  return {
    id: `${team === 'player' ? 'p' : 'e'}-${['front', 'mid', 'back'][slot]}-${record.id}`,
    name: record.name,
    axieClass: record.axieClass,
    genes: '',
    combo: { ...record.combo },
    starterAxieId: record.starterAxieId,
    awakened: record.awakened,
    morph: record.morph ? { ...record.morph } : null,
    team,
    slot,
    hp: baseHp + hpBonus,
    maxHp: baseHp + hpBonus,
    shield: 0,
    rune,
    charms,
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
  return {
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
    createdAt: Date.now(),
  }
}

function defaultSeeds(): CustomAxieRecord[] {
  return [createRandomBeginnerAxie()]
}

type PersistedPayload = {
  records: CustomAxieRecord[]
  playerTeamIds: [string, string, string]
  enemyTeamIds: [string, string, string]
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
    }
    this.save(payload)
    return payload
  }

  private save(payload = this.data) {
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
    }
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
    const resolve = (ids: [string, string, string], side: TeamSide): AxieUnit[] => {
      const units: AxieUnit[] = []
      const seen = new Set<string>()
      ids.forEach((id, i) => {
        if (!id || seen.has(id)) return
        const rec = this.get(id)
        if (!rec) return
        seen.add(id)
        units.push(toAxieUnit(rec, side, i as 0 | 1 | 2))
      })
      if (units.length === 0 && this.data.records[0]) {
        units.push(toAxieUnit(this.data.records[0], side, 0))
      }
      return units
    }
    return {
      playerTeam: resolve(this.data.playerTeamIds, 'player'),
      enemyTeam: resolve(this.data.enemyTeamIds, 'enemy'),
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
