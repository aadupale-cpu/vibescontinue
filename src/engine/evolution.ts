import { resolveNightmareOrStage2Skin } from '../data/collectibles'
import type { RosterStore } from './rosterStore'
import type {
  AxieComboSpec,
  CardDef,
  PartSlot,
  PartStage,
  PartStagesMap,
  PartVariant,
  PartVariantsMap,
} from './types'

export const EVOLUTION_SHARD_COST = 150
export const EVOLUTION_MIN_BOND_LEVEL = 10

export function resolveStage2Skin(
  slot: string,
  skinValue: string,
  variant?: PartVariant,
): string {
  if (!skinValue) return skinValue
  const capitalized = (slot.charAt(0).toUpperCase() + slot.slice(1).toLowerCase()) as PartSlot
  return resolveNightmareOrStage2Skin(capitalized, skinValue, variant)
}

export function applyStage2ToCombo(
  combo: AxieComboSpec,
  partStages?: PartStagesMap,
  partVariants?: PartVariantsMap,
): AxieComboSpec {
  if (!partStages) return combo
  return {
    ...combo,
    eyes:
      partStages.Eyes === 2
        ? resolveStage2Skin('Eyes', combo.eyes, partVariants?.Eyes)
        : combo.eyes,
    ears:
      partStages.Ears === 2
        ? resolveStage2Skin('Ears', combo.ears, partVariants?.Ears)
        : combo.ears,
    horn:
      partStages.Horn === 2
        ? resolveStage2Skin('Horn', combo.horn, partVariants?.Horn)
        : combo.horn,
    mouth:
      partStages.Mouth === 2
        ? resolveStage2Skin('Mouth', combo.mouth, partVariants?.Mouth)
        : combo.mouth,
    back:
      partStages.Back === 2
        ? resolveStage2Skin('Back', combo.back, partVariants?.Back)
        : combo.back,
    tail:
      partStages.Tail === 2
        ? resolveStage2Skin('Tail', combo.tail, partVariants?.Tail)
        : combo.tail,
  }
}

export function upgradeCardToStage2(card: CardDef): CardDef {
  const upgraded: CardDef = {
    ...card,
    stage: 2,
    damage: card.damage > 0 ? Math.round(card.damage * 1.15) : 0,
    shield: card.shield > 0 ? Math.round(card.shield * 1.15) : 0,
    heal: card.heal > 0 ? Math.round(card.heal * 1.15) : 0,
    description: card.description.startsWith('★ Stage 2:')
      ? card.description
      : `★ Stage 2: ${card.description}`,
  }
  if (
    card.damage === 0 &&
    card.shield === 0 &&
    card.heal === 0 &&
    card.statusApply
  ) {
    upgraded.statusApply = {
      ...card.statusApply,
      stacks: card.statusApply.stacks + 1,
    }
  }
  return upgraded
}

export function canEvolvePart(opts: {
  currentStage: PartStage
  bondLevel: number
  shards: number
  sandbox: boolean
}): { ok: boolean; reason?: string } {
  if (opts.currentStage === 2) {
    return { ok: false, reason: 'Already Stage 2' }
  }
  if (opts.sandbox) {
    return { ok: true }
  }
  if (opts.bondLevel < EVOLUTION_MIN_BOND_LEVEL) {
    return { ok: false, reason: `Requires Sanctuary Bond Lv ${EVOLUTION_MIN_BOND_LEVEL}` }
  }
  if (opts.shards < EVOLUTION_SHARD_COST) {
    return { ok: false, reason: `Requires ${EVOLUTION_SHARD_COST} 🌙` }
  }
  return { ok: true }
}

export function evolveAxiePart(opts: {
  roster: RosterStore
  axieId: string
  slot: PartSlot
  bondLevel: number
  shards: number
  spendShards: (n: number) => boolean
  sandbox: boolean
}): { ok: boolean; message: string } {
  const rec = opts.roster.get(opts.axieId)
  if (!rec) return { ok: false, message: 'Axie not found' }
  const curStage: PartStage = rec.partStages?.[opts.slot] === 2 ? 2 : 1
  const check = canEvolvePart({
    currentStage: curStage,
    bondLevel: opts.bondLevel,
    shards: opts.shards,
    sandbox: opts.sandbox,
  })
  if (!check.ok) {
    return { ok: false, message: check.reason ?? 'Cannot evolve' }
  }
  if (!opts.sandbox && !opts.spendShards(EVOLUTION_SHARD_COST)) {
    return { ok: false, message: `Requires ${EVOLUTION_SHARD_COST} 🌙` }
  }
  const nextStages: PartStagesMap = { ...(rec.partStages ?? {}), [opts.slot]: 2 }
  opts.roster.upsert({
    ...rec,
    partStages: nextStages,
    awakened: rec.starterAxieId ? true : rec.awakened,
  })
  return {
    ok: true,
    message: `Evolved ${rec.name}'s ${opts.slot} to ★ Stage 2!`,
  }
}
