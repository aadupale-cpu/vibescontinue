import type {
  AxieUnit,
  BattleRuleset,
  CardDef,
  SummonUnit,
} from './types'

export type CombatTarget =
  | { kind: 'axie'; unit: AxieUnit }
  | { kind: 'summon'; unit: SummonUnit }

export function getUnitPosIndex(u: AxieUnit): 0 | 1 | 2 | 3 | 4 | 5 {
  if (typeof u.posIndex === 'number' && u.posIndex >= 0 && u.posIndex <= 5) {
    return u.posIndex as 0 | 1 | 2 | 3 | 4 | 5
  }
  return ([1, 0, 4][u.slot] ?? 1) as 0 | 1 | 2 | 3 | 4 | 5
}

export function isFrontCol(u: AxieUnit): boolean {
  return getUnitPosIndex(u) <= 2
}

export function isBackCol(u: AxieUnit): boolean {
  return getUnitPosIndex(u) >= 3
}

export function sortBySlotAsc(units: AxieUnit[]): AxieUnit[] {
  return [...units].sort((a, b) => getUnitPosIndex(a) - getUnitPosIndex(b))
}

export function sortBySlotDesc(units: AxieUnit[]): AxieUnit[] {
  return [...units].sort((a, b) => getUnitPosIndex(b) - getUnitPosIndex(a))
}

export interface RankedEnemyTarget {
  target: CombatTarget
  depthRank: number
  hasTaunt: boolean
  isStealthed: boolean
}

/**
 * Combines all living enemy Axies (6 formation slots) AND living Summons
 * with their front-to-back depth rank:
 *   front summon = -1, front col Axies = 0..2, back col Axies = 3..5, back summon = 6.
 */
export function getAllLivingEnemyUnits(
  enemiesAlive: AxieUnit[],
  enemySummonsAlive: SummonUnit[],
): RankedEnemyTarget[] {
  const list: RankedEnemyTarget[] = []
  for (const s of enemySummonsAlive) {
    if (s.hp <= 0) continue
    list.push({
      target: { kind: 'summon', unit: s },
      depthRank: s.slot === 'front' ? -1 : 6,
      hasTaunt: s.taunt || s.statuses.some((st) => st.id === 'taunt' && st.stacks > 0),
      isStealthed: false,
    })
  }
  for (const u of enemiesAlive) {
    if (u.hp <= 0) continue
    list.push({
      target: { kind: 'axie', unit: u },
      depthRank: getUnitPosIndex(u),
      hasTaunt: u.statuses.some((st) => st.id === 'taunt' && st.stacks > 0),
      isStealthed: u.statuses.some((st) => st.id === 'stealth' && st.stacks > 0),
    })
  }
  return list.sort((a, b) => a.depthRank - b.depthRank)
}

export function isAmbushCard(card: Pick<CardDef, 'targetType' | 'tags' | 'description'>): boolean {
  return (
    card.targetType === 'enemy_backdoor' ||
    card.tags?.includes('Ambush') ||
    /\bAmbush\b/i.test(card.description ?? '')
  )
}

export function getValidBoardTargets(
  ruleset: BattleRuleset,
  card: CardDef,
  alliesAlive: AxieUnit[],
  enemiesAlive: AxieUnit[],
  enemySummonsAlive: SummonUnit[],
  owner?: AxieUnit,
): CombatTarget[] {
  switch (card.targetType) {
    case 'none':
    case 'arena':
      return []
    case 'self':
      return owner ? [{ kind: 'axie', unit: owner }] : []
    case 'ally':
    case 'all_allies':
      return sortBySlotAsc(alliesAlive).map((unit) => ({ kind: 'axie', unit }))
    case 'any':
      return [
        ...sortBySlotAsc(alliesAlive).map((unit) => ({ kind: 'axie' as const, unit })),
        ...sortBySlotAsc(enemiesAlive).map((unit) => ({ kind: 'axie' as const, unit })),
      ]
    case 'all_enemies': {
      const list: CombatTarget[] = sortBySlotAsc(enemiesAlive).map((unit) => ({ kind: 'axie', unit }))
      if (ruleset === 'origins') {
        for (const s of enemySummonsAlive) {
          if (s.hp > 0) list.push({ kind: 'summon', unit: s })
        }
      }
      return list
    }
    case 'enemy_backdoor': {
      const ranked = getAllLivingEnemyUnits(enemiesAlive, ruleset === 'origins' ? enemySummonsAlive : [])
      if (ranked.length === 0) return []
      const nonStealth = ranked.filter((r) => !r.isStealthed)
      const pool = nonStealth.length > 0 ? nonStealth : ranked

      // Ambush: allow targeting either closest OR furthest living enemy unit (Axie OR Summon),
      // plus any Taunted unit (placed after furthest so default backdoor picks furthest unless Taunt is chosen).
      const ambush = isAmbushCard(card)
      if (ambush && ruleset === 'origins') {
        const minRank = pool[0].depthRank
        const maxRank = pool[pool.length - 1].depthRank
        const closest = pool.filter(
          (r) => r.depthRank === minRank || (minRank >= 0 && r.depthRank <= 2),
        )
        const furthest = pool.filter(
          (r) => r.depthRank === maxRank || (r.depthRank >= 3 && maxRank <= 5),
        )
        const taunted = pool.filter((r) => r.hasTaunt)
        const seen = new Set<string>()
        const combined: CombatTarget[] = []
        for (const r of [...[...furthest].reverse(), ...taunted, ...closest]) {
          if (!seen.has(r.target.unit.id)) {
            seen.add(r.target.unit.id)
            combined.push(r.target)
          }
        }
        return combined
      }

      // Non-ambush backdoor: furthest column/summon first
      const backSummons = pool.filter((r) => r.target.kind === 'summon' && r.depthRank === 6)
      if (backSummons.length > 0) return backSummons.map((r) => r.target)
      const backCol = pool.filter((r) => r.target.kind === 'axie' && r.depthRank >= 3 && r.depthRank <= 5).reverse()
      if (backCol.length > 0) return backCol.map((r) => r.target)
      return [...pool].reverse().map((r) => r.target)
    }
    case 'enemy': {
      if (ruleset === 'classic') {
        return sortBySlotAsc(enemiesAlive).map((unit) => ({ kind: 'axie', unit }))
      }
      const ranked = getAllLivingEnemyUnits(enemiesAlive, enemySummonsAlive)
      if (ranked.length === 0) return []
      const frontSummon = ranked.find((r) => r.target.kind === 'summon' && r.depthRank === -1)
      if (frontSummon) {
        return [frontSummon.target]
      }
      const nonStealth = ranked.filter((r) => !r.isStealthed)
      const pool = nonStealth.length > 0 ? nonStealth : ranked

      const taunted = pool.filter((r) => r.hasTaunt)
      if (taunted.length > 0) {
        return [taunted[0].target]
      }
      const frontCol = pool.filter((r) => r.target.kind === 'axie' && r.depthRank >= 0 && r.depthRank <= 2)
      if (frontCol.length > 0) {
        return frontCol.map((r) => r.target)
      }
      const backCol = pool.filter((r) => r.target.kind === 'axie' && r.depthRank >= 3 && r.depthRank <= 5)
      if (backCol.length > 0) {
        return backCol.map((r) => r.target)
      }
      return pool.map((r) => r.target)
    }
  }
}

export function resolveBoardTargets(
  ruleset: BattleRuleset,
  card: CardDef,
  targetId: string | undefined,
  alliesAlive: AxieUnit[],
  enemiesAlive: AxieUnit[],
  enemySummonsAlive: SummonUnit[],
  owner: AxieUnit,
): CombatTarget[] {
  const valid = getValidBoardTargets(ruleset, card, alliesAlive, enemiesAlive, enemySummonsAlive, owner)
  if (valid.length === 0) return []
  if (card.targetType === 'all_enemies' || card.targetType === 'all_allies' || card.targetType === 'self') {
    return valid
  }
  const picked = valid.find((t) => t.unit.id === targetId) ?? valid[0]
  return picked ? [picked] : []
}
