import {
  getAxieCollectibleTier,
  inferPartClass,
  type AxieClass,
  type CustomAxieRecord,
  type PartMorphState,
  type PartSlot,
  type RosterStore,
} from '../engine'
import type { GachaStore } from './gacha'

export const META_MORPH_COST = 80
export const META_MORPH_BATTLES = 10

export function getActiveMorphs(rec: CustomAxieRecord): PartMorphState[] {
  if (rec.morphs && rec.morphs.length > 0) return rec.morphs
  if (rec.morph) return [rec.morph]
  return []
}

export function getMaxMorphSlotsForAxie(rec: CustomAxieRecord): number {
  return getAxieCollectibleTier(rec).maxMorphSlots
}

export function applyPartMorph(
  roster: RosterStore,
  axieId: string,
  slot: PartSlot,
  morphedPartKey: string,
  gacha: GachaStore,
  sandboxMode: boolean,
): boolean {
  const rec = roster.get(axieId)
  if (!rec) return false
  const existing = getActiveMorphs(rec).map((m) => ({ ...m }))
  const maxSlots = getMaxMorphSlotsForAxie(rec)
  const existingIdx = existing.findIndex((m) => m.slot === slot)
  // Enforce Collectible Tier simultaneous morph slot cap (Standard: 1, Seasonal: 2, Nightmare: 3, Shiny: 4, MEO/Origin: 5, Mystic: 6)
  if (existingIdx < 0 && existing.length >= maxSlots && !sandboxMode) {
    return false
  }
  if (!gacha.spendShards(META_MORPH_COST, sandboxMode)) return false
  const morphedClass = inferPartClass(morphedPartKey, rec.axieClass)
  const nextEntry: PartMorphState = {
    slot,
    morphedPartKey,
    morphedClass,
    battlesLeft: META_MORPH_BATTLES,
  }
  if (existingIdx >= 0) {
    existing[existingIdx] = nextEntry
  } else if (existing.length < maxSlots) {
    existing.push(nextEntry)
  } else {
    existing[existing.length - 1] = nextEntry
  }
  rec.morphs = existing
  rec.morph = existing[0] ?? null
  roster.upsert(rec)
  return true
}

export function applyClassMorph(
  roster: RosterStore,
  axieId: string,
  targetClass: AxieClass | null,
  sandboxMode = false,
): boolean {
  const rec = roster.get(axieId)
  if (!rec) return false
  const perks = getAxieCollectibleTier(rec)
  if (!perks.canClassMorph && !sandboxMode) return false
  rec.classMorph = targetClass === rec.axieClass ? null : targetClass
  roster.upsert(rec)
  return true
}

export function decrementBattleMorphs(
  roster: RosterStore,
  axieIds: string[],
): string[] {
  const reverted: string[] = []
  for (const id of axieIds) {
    const rec = roster.get(id)
    if (!rec) continue
    const list = getActiveMorphs(rec)
    if (list.length === 0) continue
    const remaining: PartMorphState[] = []
    let anyExpired = false
    for (const m of list) {
      const nextLeft = m.battlesLeft - 1
      if (nextLeft > 0) {
        remaining.push({ ...m, battlesLeft: nextLeft })
      } else {
        anyExpired = true
      }
    }
    rec.morphs = remaining
    rec.morph = remaining[0] ?? null
    if (anyExpired) reverted.push(rec.name)
    roster.upsert(rec)
  }
  return reverted
}
