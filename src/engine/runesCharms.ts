import type { AxieClass, AxieComboSpec, AxieUnit } from './types'
import {
  RUNES_CATALOG,
  RUNE_RARITY_ORDER,
  getRuneById,
  runeHasExecutableHook,
  sortRunesByRarity,
  type OriginsRune,
  type RuneAfterAttackContext,
  type RuneAttackContext,
  type RuneCardContext,
  type RuneHealContext,
  type RuneHitContext,
  type RuneHookContext,
  type RuneRarity,
  type RuneSummonContext,
  type RuneUnlockCondition,
} from '../data/runes'
import {
  CHARMS_CATALOG,
  charmHasExecutableHook,
  getCharmById,
  type CharmCardType,
  type CharmHookContext,
  type OriginsCharm,
} from '../data/charms'

export {
  RUNES_CATALOG,
  RUNE_RARITY_ORDER,
  getRuneById,
  runeHasExecutableHook,
  sortRunesByRarity,
  CHARMS_CATALOG,
  charmHasExecutableHook,
  getCharmById,
}
export type {
  OriginsRune,
  RuneAfterAttackContext,
  RuneAttackContext,
  RuneCardContext,
  RuneHealContext,
  RuneHitContext,
  RuneHookContext,
  RuneRarity,
  RuneSummonContext,
  RuneUnlockCondition,
  CharmCardType,
  CharmHookContext,
  OriginsCharm,
}

export interface AxiePPBreakdown {
  totalPP: number
  classPP: number
  neutralPP: number
}

export function calculateAxiePP(axie: {
  axieClass: AxieClass
  combo?: AxieComboSpec
}): AxiePPBreakdown {
  const baseNeutral = 3
  if (!axie.combo) {
    return { totalPP: 15, classPP: 12, neutralPP: baseNeutral }
  }
  const partKeys = [
    axie.combo.eyes,
    axie.combo.ears,
    axie.combo.horn,
    axie.combo.mouth,
    axie.combo.back,
    axie.combo.tail,
  ]
  const clsLower = axie.axieClass.toLowerCase()
  let classPP = 0
  let offClassPP = 0
  for (const key of partKeys) {
    const prefix = key.split('-')[0]?.toLowerCase() ?? ''
    if (prefix === clsLower) classPP += 2
    else offClassPP += 1
  }
  const neutralPP = baseNeutral + offClassPP
  const totalPP = Math.min(15, Math.max(9, classPP + neutralPP))
  return { totalPP, classPP, neutralPP }
}

export interface LoadoutValidationResult {
  valid: boolean
  errors: string[]
  ppByAxie: Record<string, { used: number; max: number }>
}

export function validateTeamLoadout(team: AxieUnit[]): LoadoutValidationResult {
  const errors: string[] = []
  const ppByAxie: Record<string, { used: number; max: number }> = {}
  const teamRunesSeen = new Set<string>()
  const teamCharmsSeen = new Set<string>()

  for (const unit of team) {
    // 1. Validate Rune (max 1, class match, uniquePerTeam / Solo)
    if (unit.rune) {
      const catalogRune = getRuneById(unit.rune.id)
      const runeCls = catalogRune?.cls ?? unit.rune.axieClass
      if (runeCls !== 'Neutral' && runeCls !== unit.axieClass) {
        errors.push(`${unit.name}: Rune "${unit.rune.name}" (${runeCls}) cannot be equipped on ${unit.axieClass}`)
      }
      if (catalogRune?.uniquePerTeam) {
        if (teamRunesSeen.has(catalogRune.id)) {
          errors.push(`Team: Solo Rune "${unit.rune.name}" equipped more than once`)
        }
        teamRunesSeen.add(catalogRune.id)
      }
    }

    // 2. Validate Charms (class match, uniquePerAxie, uniquePerTeam, PP cap 15 max)
    const { totalPP } = calculateAxiePP(unit)
    let usedPP = 0
    const axieCharmsSeen = new Set<string>()

    for (const ch of unit.charms) {
      const catCharm = getCharmById(ch.id)
      const charmCls = catCharm?.cls ?? ch.axieClass
      const canonicalId = catCharm?.id ?? ch.id
      if (charmCls !== 'Neutral' && charmCls !== unit.axieClass) {
        errors.push(`${unit.name}: Charm "${ch.name}" (${charmCls}) cannot be equipped on ${unit.axieClass}`)
      }
      if (catCharm?.uniquePerAxie && axieCharmsSeen.has(canonicalId)) {
        errors.push(`${unit.name}: Unique Charm "${ch.name}" equipped twice on same Axie`)
      }
      axieCharmsSeen.add(canonicalId)

      if (catCharm?.uniquePerTeam) {
        if (teamCharmsSeen.has(canonicalId)) {
          errors.push(`Team: Solo Charm "${ch.name}" equipped more than once on team`)
        }
        teamCharmsSeen.add(canonicalId)
      }
      usedPP += catCharm?.ppCost ?? 1
    }

    if (usedPP > totalPP) {
      errors.push(`${unit.name}: Charm PP (${usedPP}) exceeds limit (${totalPP} PP)`)
    }
    ppByAxie[unit.id] = { used: usedPP, max: totalPP }
  }

  return { valid: errors.length === 0, errors, ppByAxie }
}
