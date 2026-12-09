import type { PartSlot, PartStagesMap, PartVariantsMap, RosterStore } from '../engine'
import { NIGHTMARE_BODY_KEY } from '../data/collectibles'

export const DARK_FLAME_SHOP_COST = 200
export const DARK_FLAME_TOWER_FLOORS = [50, 75, 100] as const
export const NIGHTMARE_BODY_AWAKEN_CHANCE = 0.15
export const NIGHTMARE_BODY_HARD_PITY = 5

export interface DevolutionResult {
  ok: boolean
  wasNightmare: boolean
  nightmareBodyAwakened: boolean
  pityTriggered: boolean
  nightmareDevolutions: number
  message: string
}

export function devolveAxiePart(opts: {
  roster: RosterStore
  axieId: string
  slot: PartSlot
  darkFlames: number
  spendDarkFlame: () => boolean
  sandbox: boolean
  rng?: () => number
}): DevolutionResult {
  const rec = opts.roster.get(opts.axieId)
  if (!rec) {
    return {
      ok: false,
      wasNightmare: false,
      nightmareBodyAwakened: false,
      pityTriggered: false,
      nightmareDevolutions: 0,
      message: 'Axie not found',
    }
  }
  if (rec.partStages?.[opts.slot] !== 2) {
    return {
      ok: false,
      wasNightmare: false,
      nightmareBodyAwakened: false,
      pityTriggered: false,
      nightmareDevolutions: rec.nightmareDevolutions ?? 0,
      message: `${opts.slot} is already Stage 1`,
    }
  }
  if (!opts.sandbox && (opts.darkFlames < 1 || !opts.spendDarkFlame())) {
    return {
      ok: false,
      wasNightmare: false,
      nightmareBodyAwakened: false,
      pityTriggered: false,
      nightmareDevolutions: rec.nightmareDevolutions ?? 0,
      message: `Requires 1 🔥 Dark Flame (Buy in Shop for ${DARK_FLAME_SHOP_COST} 🌙 or clear Tower F50/F75/F100)`,
    }
  }

  const prevVariant = rec.partVariants?.[opts.slot] ?? 'normal'
  const wasNightmare = prevVariant === 'nightmare' || prevVariant === 'shiny_nightmare'
  const nextStages: PartStagesMap = { ...(rec.partStages ?? {}), [opts.slot]: 1 }
  const nextVariants: PartVariantsMap = { ...(rec.partVariants ?? {}), [opts.slot]: 'normal' }

  let nightmareDevolutions = rec.nightmareDevolutions ?? 0
  let nightmareBodyAwakened = false
  let pityTriggered = false
  let nextBody = rec.combo.body

  if (wasNightmare && nextBody !== NIGHTMARE_BODY_KEY) {
    nightmareDevolutions += 1
    const roll = (opts.rng ?? Math.random)()
    if (nightmareDevolutions >= NIGHTMARE_BODY_HARD_PITY) {
      pityTriggered = true
      nightmareBodyAwakened = true
      nextBody = NIGHTMARE_BODY_KEY
    } else if (roll < NIGHTMARE_BODY_AWAKEN_CHANCE) {
      nightmareBodyAwakened = true
      nextBody = NIGHTMARE_BODY_KEY
    }
  }

  opts.roster.upsert({
    ...rec,
    combo: { ...rec.combo, body: nextBody },
    partStages: nextStages,
    partVariants: nextVariants,
    nightmareDevolutions,
  })

  if (nightmareBodyAwakened) {
    return {
      ok: true,
      wasNightmare,
      nightmareBodyAwakened: true,
      pityTriggered,
      nightmareDevolutions,
      message: `🔥 AWAKENED NIGHTMARE BODY on ${rec.name}!${pityTriggered ? ' (5/5 Pity!)' : ''} Future Shiny Nightmare odds boosted 1% → 5%!`,
    }
  }

  return {
    ok: true,
    wasNightmare,
    nightmareBodyAwakened: false,
    pityTriggered: false,
    nightmareDevolutions,
    message: wasNightmare
      ? `🔥 Devolved Nightmare ${opts.slot} → Stage 1 (Nightmare Body pity: ${nightmareDevolutions}/${NIGHTMARE_BODY_HARD_PITY}).`
      : `🔥 Devolved ${rec.name}'s ${opts.slot} → Stage 1.`,
  }
}
