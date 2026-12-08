import { inferPartClass, type PartSlot, type RosterStore } from '../engine'
import type { GachaStore } from './gacha'

export const META_MORPH_COST = 80
export const META_MORPH_BATTLES = 10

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
  if (!gacha.spendShards(META_MORPH_COST, sandboxMode)) return false
  const morphedClass = inferPartClass(morphedPartKey, rec.axieClass)
  rec.morph = {
    slot,
    morphedPartKey,
    morphedClass,
    battlesLeft: META_MORPH_BATTLES,
  }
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
    if (!rec?.morph) continue
    rec.morph.battlesLeft -= 1
    if (rec.morph.battlesLeft <= 0) {
      rec.morph = null
      reverted.push(rec.name)
    }
    roster.upsert(rec)
  }
  return reverted
}
