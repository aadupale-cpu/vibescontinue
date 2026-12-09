import { ORIGINS_PART_CARDS } from './originsCardsCatalog'
import { PART_SKIN_TO_ABILITY, getCardArtByName, getPartCardMeta } from './partCardArt'
import type { AxieClass, AxieComboSpec, CardDef, PartSlot } from './types'

export const CLASSIC_SLOTS: PartSlot[] = ['Horn', 'Mouth', 'Back', 'Tail']

const PART_PREFIX_TO_CLASS: Record<string, AxieClass> = {
  aquatic: 'Aquatic',
  beast: 'Beast',
  bird: 'Bird',
  bug: 'Bug',
  plant: 'Plant',
  reptile: 'Reptile',
  mech: 'Mech',
  dawn: 'Dawn',
  dusk: 'Dusk',
}

function inferClass(partKey: string, fallback: AxieClass): AxieClass {
  const prefix = partKey.split('-')[0]?.toLowerCase() ?? ''
  return PART_PREFIX_TO_CLASS[prefix] ?? fallback
}

function mkClassic(
  id: string,
  name: string,
  axieClass: AxieClass,
  partSlot: PartSlot,
  cost: number,
  damage: number,
  shield: number,
  description: string,
  extra: Partial<CardDef> = {},
): CardDef {
  return {
    id,
    name,
    axieClass,
    partSlot,
    artUrl: getCardArtByName(name, axieClass, partSlot),
    cost,
    damage,
    shield,
    heal: 0,
    vfxId: `${axieClass.toLowerCase()}_${damage > 0 ? 'slash' : 'cast'}`,
    targetType: damage > 0 ? 'enemy' : 'self',
    tags: [],
    description,
    ...extra,
  }
}

export const CLASSIC_CLASS_CARDS: Record<AxieClass, CardDef[]> = {
  Aquatic: [
    mkClassic('cl-aq-horn', 'Oranda', 'Aquatic', 'Horn', 1, 110, 30, 'Classic: High-damage horn strike (110 Atk / 30 Def).'),
    mkClassic('cl-aq-mouth', 'Risky Fish', 'Aquatic', 'Mouth', 1, 110, 30, 'Classic: Deal +20% vs Plant/Reptile/Dusk.', { vfxId: 'aquatic_bite' }),
    mkClassic('cl-aq-back', 'Sponge', 'Aquatic', 'Back', 1, 50, 100, 'Classic: High shield guard (100 Def).'),
    mkClassic('cl-aq-tail', 'Nimo', 'Aquatic', 'Tail', 0, 30, 0, 'Classic: 0-cost combo tail. Gain 1 Energy when chained.', { gainEnergy: 1 }),
  ],
  Beast: [
    mkClassic('cl-be-horn', 'Imp', 'Beast', 'Horn', 1, 80, 20, 'Classic: Gain 1 Energy on critical/high-damage combo.', { gainEnergy: 1 }),
    mkClassic('cl-be-mouth', 'Nut Cracker', 'Beast', 'Mouth', 1, 105, 30, 'Classic: +20% damage when chained with another Nut card.', { vfxId: 'beast_bite', nutScale: true }),
    mkClassic('cl-be-back', 'Ronin', 'Beast', 'Back', 1, 85, 0, 'Classic: Guaranteed Crit when combined with 2+ cards.'),
    mkClassic('cl-be-tail', 'Cottontail', 'Beast', 'Tail', 0, 0, 30, 'Classic: Gain 1 Energy.', { gainEnergy: 1, targetType: 'self' }),
  ],
  Bird: [
    mkClassic('cl-bi-horn', 'Eggshell', 'Bird', 'Horn', 1, 120, 0, 'Classic: High-burst aerial strike (120 Atk).'),
    mkClassic('cl-bi-mouth', 'Little Owl', 'Bird', 'Mouth', 1, 25, 0, 'Classic: Target fastest enemy (Backdoor).', { targetType: 'enemy_backdoor' }),
    mkClassic('cl-bi-back', 'Pigeon Post', 'Bird', 'Back', 1, 120, 10, 'Classic: Heavy 120 Atk winged strike.'),
    mkClassic('cl-bi-tail', 'Post Fight', 'Bird', 'Tail', 0, 120, 0, 'Classic: 0-cost 120 Atk finisher.'),
  ],
  Bug: [
    mkClassic('cl-bu-horn', 'Parasite', 'Bug', 'Horn', 1, 80, 50, 'Classic: Balanced attack & shield pressure.'),
    mkClassic('cl-bu-mouth', 'Cute Bunny', 'Bug', 'Mouth', 1, 100, 35, 'Classic: Inflict Fear / Stun pressure on combo.'),
    mkClassic('cl-bu-back', 'Scarab', 'Bug', 'Back', 1, 105, 45, 'Classic: Heavy shell slam (105 Atk / 45 Def).'),
    mkClassic('cl-bu-tail', 'Thorny Caterpillar', 'Bug', 'Tail', 1, 105, 30, 'Classic: 105 Atk + Weak pressure.'),
  ],
  Plant: [
    mkClassic('cl-pl-horn', 'Cactus', 'Plant', 'Horn', 1, 115, 40, 'Classic: Deal 120% damage if attacking last.'),
    mkClassic('cl-pl-mouth', 'Serious', 'Plant', 'Mouth', 1, 30, 30, 'Classic: Steal 1 Energy from opponent when comboed.', { gainEnergy: 1 }),
    mkClassic('cl-pl-back', 'Pumpkin', 'Plant', 'Back', 1, 0, 115, 'Classic: Draw 1 card if Shield does not break.', { drawCards: 1, targetType: 'self' }),
    mkClassic('cl-pl-tail', 'Carrot', 'Plant', 'Tail', 1, 70, 40, 'Classic: Gain 1 Energy if Shield breaks.', { gainEnergy: 1 }),
  ],
  Reptile: [
    mkClassic('cl-re-horn', 'Incisor', 'Reptile', 'Horn', 1, 100, 30, 'Classic: Fast tail-slash strike (100 Atk).'),
    mkClassic('cl-re-mouth', 'Tiny Turtle', 'Reptile', 'Mouth', 1, 75, 50, 'Classic: Classic Stun bite (75 Atk / 50 Def).'),
    mkClassic('cl-re-back', 'Bone Sail', 'Reptile', 'Back', 1, 80, 80, 'Classic: Balanced 80 Atk / 80 Def armor.'),
    mkClassic('cl-re-tail', 'Gila', 'Reptile', 'Tail', 1, 100, 55, 'Classic: Bonus damage vs Poisoned targets.'),
  ],
  Mech: [
    mkClassic('cl-me-horn', 'Pocky', 'Mech', 'Horn', 1, 115, 25, 'Classic: Mech precision strike (115 Atk).'),
    mkClassic('cl-me-mouth', 'Clamp', 'Mech', 'Mouth', 1, 95, 40, 'Classic: Steel jaw clamp (95 Atk / 40 Def).'),
    mkClassic('cl-me-back', 'Jaguar', 'Mech', 'Back', 1, 105, 45, 'Classic: Turbo armor smash (105 Atk / 45 Def).'),
    mkClassic('cl-me-tail', 'Gerbil', 'Mech', 'Tail', 1, 95, 30, 'Classic: Skip frontliner if 2+ cards chained.'),
  ],
  Dawn: [
    mkClassic('cl-da-horn', 'Wing Horn', 'Dawn', 'Horn', 1, 100, 20, 'Classic: Radiant backline pressure (100 Atk).'),
    mkClassic('cl-da-mouth', 'Peace Maker', 'Dawn', 'Mouth', 1, 115, 30, 'Classic: Apply Attack-down pressure.'),
    mkClassic('cl-da-back', 'Cupid', 'Dawn', 'Back', 1, 110, 20, 'Classic: High-burst light strike (110 Atk).'),
    mkClassic('cl-da-tail', 'Hare', 'Dawn', 'Tail', 1, 110, 30, 'Classic: Draw 1 card if faster than target.', { drawCards: 1 }),
  ],
  Dusk: [
    mkClassic('cl-du-horn', 'Lagging', 'Dusk', 'Horn', 0, 40, 20, 'Classic: 0-cost Speed-down strike.'),
    mkClassic('cl-du-mouth', 'Razor Bite', 'Dusk', 'Mouth', 1, 95, 55, 'Classic: Drain bite (95 Atk / 55 Def).'),
    mkClassic('cl-du-back', 'Green Thorns', 'Dusk', 'Back', 0, 20, 40, 'Classic: Apply 2 Poison when chained.', { statusApply: { id: 'poison', name: 'Poison', stacks: 2, kind: 'debuff', target: 'target' } }),
    mkClassic('cl-du-tail', 'Thorny Caterpillar', 'Dusk', 'Tail', 1, 105, 40, 'Classic: Heavy dusk tail lash (105 Atk / 40 Def).'),
  ],
}

export function getClassicClassAdvantage(attacker: AxieClass, defender: AxieClass): number {
  const group = (cls: AxieClass): 0 | 1 | 2 => {
    if (cls === 'Beast' || cls === 'Bug' || cls === 'Mech') return 0
    if (cls === 'Plant' || cls === 'Reptile' || cls === 'Dusk') return 1
    return 2 // Aquatic, Bird, Dawn
  }
  const a = group(attacker)
  const d = group(defender)
  if ((a === 0 && d === 1) || (a === 1 && d === 2) || (a === 2 && d === 0)) return 1.15
  if ((a === 1 && d === 0) || (a === 2 && d === 1) || (a === 0 && d === 2)) return 0.85
  return 1.0
}

export function buildClassicCardsForAxie(
  axieClass: AxieClass,
  combo?: AxieComboSpec,
): CardDef[] {
  const slotToKey: Record<PartSlot, string> = {
    Eyes: combo?.eyes ?? '',
    Ears: combo?.ears ?? '',
    Horn: combo?.horn ?? '',
    Mouth: combo?.mouth ?? '',
    Back: combo?.back ?? '',
    Tail: combo?.tail ?? '',
  }
  return CLASSIC_SLOTS.map((slot) => {
    const partKey = slotToKey[slot]
    const partClass = partKey ? inferClass(partKey, axieClass) : axieClass
    const pool = CLASSIC_CLASS_CARDS[partClass] ?? CLASSIC_CLASS_CARDS[axieClass] ?? CLASSIC_CLASS_CARDS.Aquatic
    const base = pool.find((c) => c.partSlot === slot) ?? pool[0]
    const abilityId = partKey ? PART_SKIN_TO_ABILITY[`${slot.toLowerCase()}:${partKey}`] : undefined
    const ref = abilityId ? ORIGINS_PART_CARDS[abilityId]?.stage1 : undefined
    const meta = partKey ? getPartCardMeta(slot.toLowerCase(), partKey) : null
    if (!ref) {
      return {
        ...base,
        name: meta ? meta.name : base.name,
        artUrl: meta ? meta.artUrl : base.artUrl,
        tags: [],
        stage: undefined,
        summon: undefined,
        secretEffect: undefined,
        powerEffect: undefined,
        burstFragments: undefined,
      }
    }
    const isZeroCost = ref.cost === 0
    const isDefense = ref.damage === 0 && (ref.shield > 0 || ref.heal > 0)
    const isBackdoor = ref.targetType === 'enemy_backdoor'
    const isPoison = ref.statusApply?.id === 'poison'
    const classicCost = isZeroCost ? 0 : 1
    const classicDmg = isZeroCost
      ? ref.damage > 0 || ref.name.toLowerCase() === 'nimo'
        ? 30
        : 0
      : isDefense
        ? 0
        : isBackdoor
          ? 85
          : ref.cost === 2
            ? 120
            : 105
    const classicShield = isZeroCost
      ? ref.name.toLowerCase() === 'cottontail'
        ? 30
        : 0
      : isDefense
        ? 110
        : ref.shield > 0
          ? 65
          : 30
    return {
      id: `cl-${ref.id}`,
      name: ref.name,
      axieClass: ref.axieClass,
      partSlot: slot,
      artUrl: ref.artUrl,
      cost: classicCost,
      damage: classicDmg,
      shield: classicShield,
      heal: 0,
      vfxId: ref.vfxId,
      targetType: classicDmg > 0 ? (isBackdoor ? 'enemy_backdoor' : 'enemy') : 'self',
      tags: [],
      gainEnergy: isZeroCost || ref.gainEnergy ? 1 : undefined,
      drawCards: ref.drawCards ? 1 : undefined,
      nutScale: ref.nutScale,
      statusApply: isPoison
        ? { id: 'poison', name: 'Poison', stacks: 2, kind: 'debuff', target: 'target' }
        : undefined,
      description: `Classic v2: ${classicDmg > 0 ? `${classicDmg} Atk` : ''}${classicDmg > 0 && classicShield > 0 ? ' / ' : ''}${classicShield > 0 ? `${classicShield} Def` : ''}${isZeroCost ? ' · +1 Energy' : ''}${isBackdoor ? ' · Backdoor' : ''}${isPoison ? ' · Apply 2 Poison' : ''}.`,
    }
  })
}
