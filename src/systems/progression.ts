import { RUNES_CATALOG, sortRunesByRarity, type OriginsRune } from '../data/runes'
import type { AxieClass, RosterStore } from '../engine'
import type { SanctuaryStore } from '../meta/sanctuary'

export interface RuneUnlockProgress {
  highestTowerFloor: number
  maxBondByClass: Partial<Record<AxieClass, number>>
  highestBondAny: number
  sandbox: boolean
}

export function buildRuneUnlockProgress(opts: {
  highestTowerFloor: number
  roster?: RosterStore
  sanctuary?: SanctuaryStore
  sandbox: boolean
}): RuneUnlockProgress {
  const maxBondByClass: Partial<Record<AxieClass, number>> = {}
  let highestBondAny = 1
  if (opts.roster && opts.sanctuary) {
    for (const rec of opts.roster.list()) {
      const lv = opts.sanctuary.getBondLevel(rec.id)
      if (lv > highestBondAny) highestBondAny = lv
      const prev = maxBondByClass[rec.axieClass] ?? 0
      if (lv > prev) maxBondByClass[rec.axieClass] = lv
    }
  }
  return {
    highestTowerFloor: Math.max(0, Math.floor(opts.highestTowerFloor)),
    maxBondByClass,
    highestBondAny,
    sandbox: opts.sandbox,
  }
}

export function isRuneUnlocked(rune: OriginsRune, progress: RuneUnlockProgress): boolean {
  if (progress.sandbox) return true
  const c = rune.unlockCondition
  if (c.type === 'starter') return true
  if (c.type === 'tower') return progress.highestTowerFloor >= c.floor
  if (c.type === 'class_bond') {
    return (progress.maxBondByClass[c.axieClass] ?? 0) >= c.bondLevel
  }
  if (c.type === 'any_bond') {
    return progress.highestBondAny >= c.bondLevel
  }
  return false
}

export function getUnlockedRuneIds(progress: RuneUnlockProgress): string[] {
  return RUNES_CATALOG.filter((r) => isRuneUnlocked(r, progress)).map((r) => r.id)
}

export function getRunesUnlockedAtTowerFloor(floor: number): OriginsRune[] {
  return sortRunesByRarity(
    RUNES_CATALOG.filter((r) => r.unlockCondition.type === 'tower' && r.unlockCondition.floor === floor),
  )
}

export function getUpcomingTowerRuneUnlocks(fromFloor: number, limit = 3): OriginsRune[] {
  return RUNES_CATALOG.filter(
    (r) => r.unlockCondition.type === 'tower' && r.unlockCondition.floor >= fromFloor,
  )
    .sort((a, b) => {
      const fa = a.unlockCondition.type === 'tower' ? a.unlockCondition.floor : 999
      const fb = b.unlockCondition.type === 'tower' ? b.unlockCondition.floor : 999
      return fa - fb
    })
    .slice(0, limit)
}

export function getClassBondRuneMilestones(axieClass: AxieClass): OriginsRune[] {
  return RUNES_CATALOG.filter(
    (r) =>
      (r.unlockCondition.type === 'class_bond' && r.unlockCondition.axieClass === axieClass) ||
      r.unlockCondition.type === 'any_bond',
  ).sort((a, b) => {
    const ba =
      a.unlockCondition.type === 'class_bond' || a.unlockCondition.type === 'any_bond'
        ? a.unlockCondition.bondLevel
        : 999
    const bb =
      b.unlockCondition.type === 'class_bond' || b.unlockCondition.type === 'any_bond'
        ? b.unlockCondition.bondLevel
        : 999
    return ba - bb
  })
}

export function evaluateNewlyUnlockedRunes(
  previouslyUnlockedIds: Set<string>,
  progress: RuneUnlockProgress,
): OriginsRune[] {
  const newly: OriginsRune[] = []
  for (const rune of RUNES_CATALOG) {
    if (!previouslyUnlockedIds.has(rune.id) && isRuneUnlocked(rune, progress)) {
      previouslyUnlockedIds.add(rune.id)
      newly.push(rune)
    }
  }
  return newly
}
