import type {
  CustomAxieRecord,
  PartSlot,
  PartStage,
  PartStagesMap,
  PartVariant,
  PartVariantsMap,
  RosterStore,
} from '../engine'
import {
  NIGHTMARE_BODY_KEY,
  getDefaultNightmareEligibleForSlot,
  getNightmareEvolutionChance,
  getShinyNightmareChance,
  isNightmareEligiblePart,
} from '../data/collectibles'
import type { AxieBondState, EvolvingPartState } from './bond'

export interface Stage2EvolutionGate {
  step: 1 | 2 | 3 | 4 | 5 | 6
  minBondLevel: number
  shardCost: number
  durationHours: number
}

export const STAGE2_EVOLUTION_GATES: readonly Stage2EvolutionGate[] = [
  { step: 1, minBondLevel: 10, shardCost: 150, durationHours: 12 },
  { step: 2, minBondLevel: 20, shardCost: 275, durationHours: 24 },
  { step: 3, minBondLevel: 30, shardCost: 450, durationHours: 36 },
  { step: 4, minBondLevel: 40, shardCost: 675, durationHours: 48 },
  { step: 5, minBondLevel: 50, shardCost: 950, durationHours: 72 },
  { step: 6, minBondLevel: 60, shardCost: 1300, durationHours: 96 },
] as const

const ALL_PART_SLOTS: PartSlot[] = ['Eyes', 'Ears', 'Horn', 'Mouth', 'Back', 'Tail']

export function countEvolvedParts(partStages?: PartStagesMap): number {
  if (!partStages) return 0
  return ALL_PART_SLOTS.reduce((sum, s) => sum + (partStages[s] === 2 ? 1 : 0), 0)
}

export function getNextEvolutionGate(evolvedCount: number): Stage2EvolutionGate | null {
  if (evolvedCount >= STAGE2_EVOLUTION_GATES.length) return null
  const idx = Math.max(0, Math.min(STAGE2_EVOLUTION_GATES.length - 1, Math.floor(evolvedCount)))
  return STAGE2_EVOLUTION_GATES[idx]
}

export function getGateForIncubation(partStages?: PartStagesMap): Stage2EvolutionGate {
  const count = countEvolvedParts(partStages)
  return getNextEvolutionGate(count) ?? STAGE2_EVOLUTION_GATES[STAGE2_EVOLUTION_GATES.length - 1]
}

export function isEvolutionReadyToClaim(
  evolvingPart: EvolvingPartState | null | undefined,
  now = Date.now(),
): boolean {
  return !!evolvingPart && now >= evolvingPart.endsAt
}

export function getSpeedUpShardCost(
  evolvingPart: EvolvingPartState,
  baseShardCost: number,
  now = Date.now(),
): number {
  const totalMs = Math.max(1, evolvingPart.endsAt - evolvingPart.startedAt)
  const remainingMs = Math.max(0, evolvingPart.endsAt - now)
  if (remainingMs <= 0) return 0
  // Starts at 2x base Moonshard cost and prorates cleanly as remaining time drops
  return Math.max(1, Math.ceil(baseShardCost * 2 * (remainingMs / totalMs)))
}

export function canStartPartEvolution(opts: {
  rec: CustomAxieRecord
  slot: PartSlot
  bondLevel: number
  evolvingPart: EvolvingPartState | null
  shards: number
  sandbox: boolean
}): { ok: boolean; gate: Stage2EvolutionGate | null; reason?: string } {
  const curStage: PartStage = opts.rec.partStages?.[opts.slot] === 2 ? 2 : 1
  const evolvedCount = countEvolvedParts(opts.rec.partStages)
  const gate = getNextEvolutionGate(evolvedCount)
  if (curStage === 2) {
    return { ok: false, gate, reason: 'Already Stage 2' }
  }
  if (!gate) {
    return { ok: false, gate: null, reason: 'All 6 parts Stage 2' }
  }
  if (opts.sandbox) {
    return { ok: true, gate }
  }
  if (opts.evolvingPart) {
    return {
      ok: false,
      gate,
      reason: `Incubating ${opts.evolvingPart.slot} (1 at a time)`,
    }
  }
  if (opts.bondLevel < gate.minBondLevel) {
    return { ok: false, gate, reason: `Requires Bond Lv ${gate.minBondLevel}` }
  }
  if (opts.shards < gate.shardCost) {
    return { ok: false, gate, reason: `Requires ${gate.shardCost} 🌙` }
  }
  return { ok: true, gate }
}

export function startPartEvolution(opts: {
  roster: RosterStore
  axieId: string
  slot: PartSlot
  pet: AxieBondState
  savePet: () => void
  shards: number
  spendShards: (amount: number) => boolean
  sandbox: boolean
  now?: number
}): { ok: boolean; instant?: boolean; gate?: Stage2EvolutionGate; message: string } {
  const now = opts.now ?? Date.now()
  const rec = opts.roster.get(opts.axieId)
  if (!rec) return { ok: false, message: 'Axie not found' }

  const chk = canStartPartEvolution({
    rec,
    slot: opts.slot,
    bondLevel: opts.pet.bondLevel,
    evolvingPart: opts.pet.evolvingPart,
    shards: opts.shards,
    sandbox: opts.sandbox,
  })
  if (!chk.ok || !chk.gate) {
    return { ok: false, message: chk.reason ?? 'Cannot evolve part' }
  }

  if (opts.sandbox) {
    const nextStages: PartStagesMap = { ...(rec.partStages ?? {}), [opts.slot]: 2 }
    opts.roster.upsert({
      ...rec,
      partStages: nextStages,
      awakened: rec.starterAxieId ? true : rec.awakened,
    })
    if (opts.pet.evolvingPart?.slot === opts.slot) {
      opts.pet.evolvingPart = null
      opts.savePet()
    }
    return {
      ok: true,
      instant: true,
      gate: chk.gate,
      message: `[1337] Instantly evolved ${rec.name}'s ${opts.slot} to ★ Stage 2!`,
    }
  }

  if (!opts.spendShards(chk.gate.shardCost)) {
    return { ok: false, message: `Requires ${chk.gate.shardCost} 🌙` }
  }

  const durationMs = chk.gate.durationHours * 3_600_000
  opts.pet.evolvingPart = {
    slot: opts.slot,
    startedAt: now,
    endsAt: now + durationMs,
  }
  opts.savePet()

  return {
    ok: true,
    instant: false,
    gate: chk.gate,
    message: `Started ${rec.name}'s ${opts.slot} Stage 2 incubation (${chk.gate.durationHours}h · -${chk.gate.shardCost} 🌙)!`,
  }
}

export function rollPartEvolutionVariant(opts: {
  rec: CustomAxieRecord
  slot: PartSlot
  bondLevel: number
  rng?: () => number
}): PartVariant {
  const slotLower = opts.slot.toLowerCase() as 'eyes' | 'ears' | 'horn' | 'mouth' | 'back' | 'tail'
  const baseKey = opts.rec.combo?.[slotLower] ?? ''
  if (!isNightmareEligiblePart(opts.slot, baseKey)) return 'normal'
  const rng = opts.rng ?? Math.random
  const nmChance = getNightmareEvolutionChance(opts.bondLevel)
  if (rng() >= nmChance) return 'normal'
  const hasNmBody = opts.rec.combo.body === NIGHTMARE_BODY_KEY
  const shinyChance = getShinyNightmareChance(hasNmBody)
  return rng() < shinyChance ? 'shiny_nightmare' : 'nightmare'
}

export function speedUpPartEvolution(opts: {
  roster: RosterStore
  axieId: string
  pet: AxieBondState
  savePet: () => void
  shards: number
  spendShards: (amount: number) => boolean
  sandbox: boolean
  now?: number
  rng?: () => number
}): { ok: boolean; cost: number; rolledVariant?: PartVariant; message: string } {
  const now = opts.now ?? Date.now()
  const rec = opts.roster.get(opts.axieId)
  if (!rec) return { ok: false, cost: 0, message: 'Axie not found' }
  const ev = opts.pet.evolvingPart
  if (!ev) return { ok: false, cost: 0, message: 'No part currently incubating' }

  const gate = getGateForIncubation(rec.partStages)
  const cost = opts.sandbox ? 0 : getSpeedUpShardCost(ev, gate.shardCost, now)
  if (cost > 0 && (opts.shards < cost || !opts.spendShards(cost))) {
    return { ok: false, cost, message: `Speed Up requires ${cost} 🌙` }
  }

  const rolledVariant = rollPartEvolutionVariant({
    rec,
    slot: ev.slot,
    bondLevel: opts.pet.bondLevel,
    rng: opts.rng,
  })
  const nextStages: PartStagesMap = { ...(rec.partStages ?? {}), [ev.slot]: 2 }
  const nextVariants: PartVariantsMap = { ...(rec.partVariants ?? {}), [ev.slot]: rolledVariant }
  opts.roster.upsert({
    ...rec,
    partStages: nextStages,
    partVariants: nextVariants,
    awakened: rec.starterAxieId ? true : rec.awakened,
  })
  opts.pet.evolvingPart = null
  opts.savePet()

  const variantTag =
    rolledVariant === 'shiny_nightmare'
      ? ' ✨ SHINY NIGHTMARE!!'
      : rolledVariant === 'nightmare'
        ? ' 🔥 NIGHTMARE!'
        : ''
  return {
    ok: true,
    cost,
    rolledVariant,
    message: `⚡ Sped up! ${rec.name}'s ${ev.slot} is now ★ Stage 2${variantTag}!`,
  }
}

export function claimPartEvolution(opts: {
  roster: RosterStore
  axieId: string
  pet: AxieBondState
  savePet: () => void
  now?: number
  rng?: () => number
}): { ok: boolean; slot?: PartSlot; rolledVariant?: PartVariant; message: string } {
  const now = opts.now ?? Date.now()
  const rec = opts.roster.get(opts.axieId)
  if (!rec) return { ok: false, message: 'Axie not found' }
  const ev = opts.pet.evolvingPart
  if (!ev) return { ok: false, message: 'No part incubating' }
  if (now < ev.endsAt) {
    return { ok: false, message: 'Incubation still in progress' }
  }

  const rolledVariant = rollPartEvolutionVariant({
    rec,
    slot: ev.slot,
    bondLevel: opts.pet.bondLevel,
    rng: opts.rng,
  })
  const nextStages: PartStagesMap = { ...(rec.partStages ?? {}), [ev.slot]: 2 }
  const nextVariants: PartVariantsMap = { ...(rec.partVariants ?? {}), [ev.slot]: rolledVariant }
  opts.roster.upsert({
    ...rec,
    partStages: nextStages,
    partVariants: nextVariants,
    awakened: rec.starterAxieId ? true : rec.awakened,
  })
  opts.pet.evolvingPart = null
  opts.savePet()

  const variantTag =
    rolledVariant === 'shiny_nightmare'
      ? ' ✨ SHINY NIGHTMARE!!'
      : rolledVariant === 'nightmare'
        ? ' 🔥 NIGHTMARE!'
        : ''
  return {
    ok: true,
    slot: ev.slot,
    rolledVariant,
    message: `★ Claimed Stage 2! ${rec.name}'s ${ev.slot} evolved${variantTag}!`,
  }
}

export function sandboxForcePartVariant(opts: {
  roster: RosterStore
  axieId: string
  slot: PartSlot
  variant: PartVariant
}): { ok: boolean; message: string } {
  const rec = opts.roster.get(opts.axieId)
  if (!rec) return { ok: false, message: 'Axie not found' }
  const slotLower = opts.slot.toLowerCase() as 'eyes' | 'ears' | 'horn' | 'mouth' | 'back' | 'tail'
  let partKey = rec.combo[slotLower]
  if (opts.variant !== 'normal' && !isNightmareEligiblePart(opts.slot, partKey)) {
    partKey = getDefaultNightmareEligibleForSlot(opts.slot, rec.axieClass).basePartKey
  }
  opts.roster.upsert({
    ...rec,
    combo: { ...rec.combo, [slotLower]: partKey },
    partStages: { ...(rec.partStages ?? {}), [opts.slot]: 2 },
    partVariants: { ...(rec.partVariants ?? {}), [opts.slot]: opts.variant },
  })
  const label =
    opts.variant === 'shiny_nightmare'
      ? '✨ Shiny Nightmare'
      : opts.variant === 'nightmare'
        ? '🔥 Nightmare'
        : '★ Normal Stage 2'
  return { ok: true, message: `[1337] Forced ${rec.name}'s ${opts.slot} to ${label}!` }
}

export function sandboxToggleNightmareBody(opts: {
  roster: RosterStore
  axieId: string
}): { ok: boolean; hasNightmareBody: boolean; message: string } {
  const rec = opts.roster.get(opts.axieId)
  if (!rec) return { ok: false, hasNightmareBody: false, message: 'Axie not found' }
  const nextIsNm = rec.combo.body !== NIGHTMARE_BODY_KEY
  opts.roster.upsert({
    ...rec,
    combo: { ...rec.combo, body: nextIsNm ? NIGHTMARE_BODY_KEY : 'body-normal' },
  })
  return {
    ok: true,
    hasNightmareBody: nextIsNm,
    message: nextIsNm
      ? `[1337] Awakened 🔥 Nightmare Body on ${rec.name}!`
      : `[1337] Reset ${rec.name}'s body to Normal.`,
  }
}

export function sandboxMaxBondAndEvolveAll(opts: {
  roster: RosterStore
  axieId: string
  pet: AxieBondState
  savePet: () => void
}): { ok: boolean; message: string } {
  const rec = opts.roster.get(opts.axieId)
  if (!rec) return { ok: false, message: 'Axie not found' }
  opts.pet.bondLevel = 60
  opts.pet.bondXp = 0
  opts.pet.evolvingPart = null
  opts.savePet()
  opts.roster.upsert({
    ...rec,
    partStages: {
      Eyes: 2,
      Ears: 2,
      Horn: 2,
      Mouth: 2,
      Back: 2,
      Tail: 2,
    },
    awakened: rec.starterAxieId ? true : rec.awakened,
  })
  return {
    ok: true,
    message: `[1337] ${rec.name} maxed to Bond Lv 60 & all 6 parts ★ Stage 2!`,
  }
}
