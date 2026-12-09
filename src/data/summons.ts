import type { SummonDef, SummonId } from '../engine/types'

/**
 * Strict registry mapping every official SummonId to its exact Spine folder & base name
 * under `public/assets/summoners/`. Never falls back to `trunk`.
 */
export const SUMMON_REGISTRY: Record<SummonId, SummonDef> = {
  mushroom: {
    id: 'mushroom',
    name: 'Mushroom',
    slot: 'front',
    maxHp: 24,
    taunt: false,
    assetFolder: 'mushroom',
    assetBase: 'Mushroom',
    description:
      'Shiitake summon (HP scales from Heal stat). End of turn: heals all living allies for its Max HP, then loses 35% Max HP.',
  },
  trunk: {
    id: 'trunk',
    name: 'Trunk',
    slot: 'front',
    maxHp: 75,
    taunt: true,
    assetFolder: 'trunk',
    assetBase: 'Trunk',
    description: 'Hollow summon (75 HP). Taunt active while alive.',
  },
  clover: {
    id: 'clover',
    name: 'Clover',
    slot: 'back',
    maxHp: 35,
    taunt: false,
    assetFolder: 'clover',
    assetBase: 'Clover',
    description: 'Clover summon (35 HP). Turn start: grants +1-2 Leaf to random allies (max 4 grants).',
  },
  mavis: {
    id: 'mavis',
    name: 'Mavis',
    slot: 'back',
    maxHp: 18,
    taunt: false,
    assetFolder: 'mavis',
    assetBase: 'Mavis',
    description: 'Mavis summon (18 HP). Turn start (post-draw): reduces 1 random Attack in hand by 1 Energy. End of turn: loses 8 HP.',
  },
  robin: {
    id: 'robin',
    name: 'Little Robin',
    slot: 'back',
    maxHp: 18,
    taunt: false,
    assetFolder: 'littlerobin',
    assetBase: 'LittleRobin',
    description: 'Little Robin summon (18 HP). Gains +3 death AoE DMG per allied hit (cap 90). End of turn: loses 8 HP.',
  },
  crab: {
    id: 'crab',
    name: 'Hermit Crab',
    slot: 'front',
    maxHp: 45,
    taunt: true,
    assetFolder: 'truefanhermitcrab',
    assetBase: 'TrueFanHermitCrab',
    description: 'Hermit Crab summon (45 HP, Taunt).',
  },
  fruitsloth: {
    id: 'fruitsloth',
    name: 'Fruit Sloth',
    slot: 'back',
    maxHp: 30,
    taunt: false,
    assetFolder: 'fruitsloth',
    assetBase: 'FruitSloth',
    description: 'Fruit Sloth summon (30 HP).',
  },
  sparrow: {
    id: 'sparrow',
    name: 'Sparrow',
    slot: 'back',
    maxHp: 20,
    taunt: false,
    assetFolder: 'sparrow',
    assetBase: 'Sparrow',
    description: 'Sparrow summon (20 HP).',
  },
}

export function getSummonRegistryEntry(id: SummonId): SummonDef {
  const entry = SUMMON_REGISTRY[id]
  if (!entry) {
    throw new Error(`Unknown summonId "${String(id)}" — no fallback allowed in SUMMON_REGISTRY`)
  }
  return entry
}
