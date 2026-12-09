import { AXIE_CLASSES } from './constants'
import { TEAM_PRESETS } from './presets'
import { toAxieUnit } from './rosterStore'
import { CHARMS_CATALOG, RUNES_CATALOG } from './runesCharms'
import type { AxieClass, AxieUnit, CustomAxieRecord, GridPosIndex, PartSlot } from './types'

const STORAGE_KEY = 'vibeathon-origins-ranked-v1'

export interface RankedState {
  currentFloor: number
  bestFloor: number
  clearedFloors: number[]
}

export interface RankedTierInfo {
  name: 'Boar' | 'Wolf' | 'Bear' | 'Tiger' | 'Dragon' | 'Challenger'
  color: string
}

export function getRankedTier(floor: number): RankedTierInfo {
  if (floor <= 15) return { name: 'Boar', color: '#a16207' }
  if (floor <= 30) return { name: 'Wolf', color: '#64748b' }
  if (floor <= 50) return { name: 'Bear', color: '#b45309' }
  if (floor <= 70) return { name: 'Tiger', color: '#ea580c' }
  if (floor <= 85) return { name: 'Dragon', color: '#dc2626' }
  return { name: 'Challenger', color: '#7c3aed' }
}

export function getRankedFloorReward(floor: number): { shards: number; tickets: number } {
  const isBoss = floor % 10 === 0
  const shards = 30 + Math.floor(floor / 2) + (isBoss ? 50 : 0)
  return { shards, tickets: isBoss ? 1 : 0 }
}

function seededRand(seed: number): () => number {
  let s = (seed * 1664525 + 1013904223) >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 4294967296
  }
}

const ALL_CLASSES: AxieClass[] = [
  'Aquatic',
  'Beast',
  'Bird',
  'Bug',
  'Plant',
  'Reptile',
  'Mech',
  'Dawn',
  'Dusk',
]

const BASE_CLASSES: AxieClass[] = ['Aquatic', 'Beast', 'Bird', 'Bug', 'Plant', 'Reptile']

const PART_NUMS = ['02', '04', '06', '08', '10', '12']

function makeFloorRecord(
  floor: number,
  idx: number,
  axieClass: AxieClass,
  rng: () => number,
  name: string,
  runeId: string | null,
  charmIds: string[],
): CustomAxieRecord {
  const pick = <T>(arr: T[]) => arr[Math.floor(rng() * arr.length)]
  const pCls = () =>
    (BASE_CLASSES.includes(axieClass) ? axieClass : pick(BASE_CLASSES)).toLowerCase()
  const part = () => `${pCls()}-${pick(PART_NUMS)}`
  const cardCharms: Partial<Record<PartSlot, string | null>> = {}
  const slots: PartSlot[] = ['Eyes', 'Ears', 'Horn', 'Mouth', 'Back', 'Tail']
  charmIds.forEach((cid, i) => {
    if (slots[i]) cardCharms[slots[i]] = cid
  })
  return {
    id: `ranked-f${floor}-${idx}`,
    name,
    axieClass,
    combo: {
      body: 'body-normal',
      eyes: part(),
      ears: part(),
      horn: part(),
      mouth: part(),
      back: part(),
      tail: part(),
      colorVariant: Math.floor(rng() * 12),
    },
    runeId,
    charmIds,
    cardCharms,
    createdAt: 0,
  }
}

export function buildRankedFloorEnemyTeam(floor: number): AxieUnit[] {
  const clamped = Math.max(1, Math.min(100, Math.floor(floor)))
  const rng = seededRand(clamped * 7919)
  const pick = <T>(arr: T[]) => arr[Math.floor(rng() * arr.length)]
  const positions: [GridPosIndex, GridPosIndex, GridPosIndex] = [1, 0, 4]
  const hpBonus = Math.floor(clamped * 1.4)

  if (clamped <= 20) {
    return ([0, 1, 2] as const).map((slot) => {
      const cls = pick(BASE_CLASSES)
      const rec = makeFloorRecord(clamped, slot, cls, rng, `F${clamped} ${cls}`, null, [])
      const u = toAxieUnit(rec, 'enemy', slot, positions[slot])
      u.maxHp = Math.max(240, (AXIE_CLASSES[cls]?.baseHp ?? 300) - 40 + clamped * 2)
      u.hp = u.maxHp
      return u
    })
  }

  if (clamped <= 45) {
    const cls = pick(BASE_CLASSES)
    const eligibleRunes = RUNES_CATALOG.filter((r) => r.cls === cls || r.cls === 'Neutral')
    const lightCharm = CHARMS_CATALOG.find((c) => c.ppCost <= 2)?.id ?? 'power-spike'
    return ([0, 1, 2] as const).map((slot) => {
      const uCls = slot === 0 ? 'Plant' : cls
      const rune = eligibleRunes[slot % eligibleRunes.length]?.id ?? null
      const rec = makeFloorRecord(clamped, slot, uCls, rng, `F${clamped} ${uCls}`, rune, [lightCharm])
      const u = toAxieUnit(rec, 'enemy', slot, positions[slot])
      u.maxHp += hpBonus
      u.hp = u.maxHp
      return u
    })
  }

  const presetPool =
    clamped <= 75
      ? TEAM_PRESETS.filter((p) => p.category === 'pure-archetype')
      : TEAM_PRESETS.filter((p) => p.category === 's19-meta')
  const preset = presetPool[(clamped - 1) % presetPool.length] ?? TEAM_PRESETS[0]

  return preset.members.slice(0, 3).map((ax, i) => {
    const slot = i as 0 | 1 | 2
    const slots: PartSlot[] = ['Eyes', 'Ears', 'Horn', 'Mouth', 'Back', 'Tail']
    const cardCharms: Partial<Record<PartSlot, string | null>> = {}
    ax.charmIds.forEach((cid, idx) => {
      if (slots[idx]) cardCharms[slots[idx]] = cid
    })
    const rec: CustomAxieRecord = {
      id: `ranked-f${clamped}-${slot}-${ax.name}`,
      name: clamped % 10 === 0 && slot === 0 ? `★ ${ax.name} (F${clamped})` : ax.name,
      axieClass: ax.axieClass ?? ALL_CLASSES[slot],
      combo: { ...ax.combo },
      runeId: ax.runeId,
      charmIds: [...ax.charmIds],
      cardCharms,
      createdAt: 0,
    }
    const u = toAxieUnit(rec, 'enemy', slot, positions[slot])
    u.maxHp += hpBonus
    u.hp = u.maxHp
    return u
  })
}

export class RankedTowerStore {
  state: RankedState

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

  private load(): RankedState {
    const store = this.getStorage()
    if (store) {
      const raw = store.getItem(STORAGE_KEY)
      if (raw) {
        try {
          const parsed = JSON.parse(raw) as Partial<RankedState>
          return {
            currentFloor: Math.max(1, Math.min(100, Number(parsed.currentFloor) || 1)),
            bestFloor: Math.max(1, Math.min(100, Number(parsed.bestFloor) || 1)),
            clearedFloors: Array.isArray(parsed.clearedFloors) ? parsed.clearedFloors : [],
          }
        } catch {
          /* ignore */
        }
      }
    }
    return { currentFloor: 1, bestFloor: 1, clearedFloors: [] }
  }

  save() {
    const store = this.getStorage()
    if (store) store.setItem(STORAGE_KEY, JSON.stringify(this.state))
  }

  setCurrentFloor(floor: number) {
    this.state.currentFloor = Math.max(1, Math.min(100, Math.floor(floor)))
    this.save()
  }

  recordFloorClear(floor: number): { firstClear: boolean; shards: number; tickets: number } {
    const f = Math.max(1, Math.min(100, Math.floor(floor)))
    const firstClear = !this.state.clearedFloors.includes(f)
    if (firstClear) {
      this.state.clearedFloors.push(f)
    }
    const nextFloor = Math.min(100, f + 1)
    if (nextFloor > this.state.bestFloor) {
      this.state.bestFloor = nextFloor
    }
    if (f >= this.state.currentFloor && f < 100) {
      this.state.currentFloor = f + 1
    }
    this.save()
    return firstClear ? { firstClear: true, ...getRankedFloorReward(f) } : { firstClear: false, shards: 0, tickets: 0 }
  }
}
