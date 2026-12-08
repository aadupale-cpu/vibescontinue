import type {
  AxieClass,
  AxieComboSpec,
  AxieUnit,
  CardDef,
  CardKeyword,
  CardStatusApply,
  StatusEffect,
} from './types'

export type RuneRarity = 'Common' | 'Rare' | 'Epic' | 'Mystic'
export type CharmCardType = 'attack' | 'skill' | 'secret' | 'any'

export interface RuneHookContext {
  unit: AxieUnit
  allies: AxieUnit[]
  enemies: AxieUnit[]
  turn: number
  addStatus: (target: AxieUnit, effect: StatusEffect) => void
  grantShield: (target: AxieUnit, amount: number) => void
  healUnit: (target: AxieUnit, amount: number) => void
  dealPureDamage: (target: AxieUnit, amount: number) => void
  drawCards: (count: number) => void
  gainEnergy: (amount: number) => void
}

export interface RuneCardContext extends RuneHookContext {
  card: CardDef
  damageBonus: number
  damageMult: number
  shieldBonus: number
  healBonus: number
}

export interface RuneHitContext extends RuneHookContext {
  attacker: AxieUnit
  incomingDamage: number
  reflectedDamage: number
}

export interface OriginsRune {
  id: string
  name: string
  cls: AxieClass | 'Neutral'
  rarity: RuneRarity
  uniquePerTeam: boolean
  desc: string
  onBattleStart?: (ctx: RuneHookContext) => void
  onTurnStart?: (ctx: RuneHookContext) => void
  onCardPlay?: (ctx: RuneCardContext) => void
  onTakeHit?: (ctx: RuneHitContext) => void
  onTurnEnd?: (ctx: RuneHookContext) => void
}

export interface OriginsCharm {
  id: string
  name: string
  cls: AxieClass | 'Neutral'
  ppCost: 1 | 2 | 3 | 4
  cardTypes: CharmCardType
  uniquePerAxie: boolean
  uniquePerTeam: boolean
  desc: string
  modifiers: {
    atkBonus?: number
    shdBonus?: number
    healBonus?: number
    hpBonus?: number
    addKeyword?: CardKeyword
    addStatus?: CardStatusApply
  }
}

export const RUNES_CATALOG: OriginsRune[] = [
  // Neutral (4)
  {
    id: 'way-of-neutral',
    name: 'Way of Balance',
    cls: 'Neutral',
    rarity: 'Common',
    uniquePerTeam: false,
    desc: 'Battle start: gain 20 Shield.',
    onBattleStart: ({ unit, grantShield }) => grantShield(unit, 20),
  },
  {
    id: 'heart-of-valor',
    name: 'Heart of Valor',
    cls: 'Neutral',
    rarity: 'Rare',
    uniquePerTeam: true,
    desc: 'Turn start: heal 10 HP.',
    onTurnStart: ({ unit, healUnit }) => healUnit(unit, 10),
  },
  {
    id: 'blood-pact',
    name: 'Blood Pact',
    cls: 'Neutral',
    rarity: 'Epic',
    uniquePerTeam: true,
    desc: 'All attacks deal +8 bonus damage.',
    onCardPlay: (ctx) => {
      if (ctx.card.damage > 0) ctx.damageBonus += 8
    },
  },
  {
    id: 'lone-wolf',
    name: 'Lone Wolf',
    cls: 'Neutral',
    rarity: 'Mystic',
    uniquePerTeam: true,
    desc: 'Turn end: if last Axie alive, gain 30 Shield & 1 Rage.',
    onTurnEnd: ({ unit, allies, grantShield, addStatus }) => {
      if (allies.filter((a) => a.hp > 0).length === 1) {
        grantShield(unit, 30)
        addStatus(unit, { id: 'rage', name: 'Rage', stacks: 1, kind: 'buff' })
      }
    },
  },
  // Beast (3)
  {
    id: 'endless-anger',
    name: 'Endless Anger',
    cls: 'Beast',
    rarity: 'Mystic',
    uniquePerTeam: true,
    desc: 'Battle start: gain 1 Rage. Attacks deal +10% damage.',
    onBattleStart: ({ unit, addStatus }) =>
      addStatus(unit, { id: 'rage', name: 'Rage', stacks: 1, kind: 'buff' }),
    onCardPlay: (ctx) => {
      if (ctx.card.damage > 0) ctx.damageMult *= 1.1
    },
  },
  {
    id: 'savagery',
    name: 'Savagery',
    cls: 'Beast',
    rarity: 'Epic',
    uniquePerTeam: false,
    desc: 'Turn start: gain 1 Rage.',
    onTurnStart: ({ unit, addStatus }) =>
      addStatus(unit, { id: 'rage', name: 'Rage', stacks: 1, kind: 'buff' }),
  },
  {
    id: 'pangolin-scale',
    name: 'Pangolin Scale',
    cls: 'Beast',
    rarity: 'Rare',
    uniquePerTeam: false,
    desc: 'When hit, gain 10 Shield.',
    onTakeHit: ({ unit, grantShield }) => grantShield(unit, 10),
  },
  // Aquatic (3)
  {
    id: 'heart-of-ocean',
    name: 'Heart of Ocean',
    cls: 'Aquatic',
    rarity: 'Mystic',
    uniquePerTeam: true,
    desc: 'Turn start: gain 1 Bubble (-10 incoming dmg).',
    onTurnStart: ({ unit, addStatus }) =>
      addStatus(unit, { id: 'bubble', name: 'Bubble', stacks: 1, kind: 'buff' }),
  },
  {
    id: 'tidal-force',
    name: 'Tidal Force',
    cls: 'Aquatic',
    rarity: 'Epic',
    uniquePerTeam: false,
    desc: 'On playing a Skill/Shield card, gain 1 Bubble.',
    onCardPlay: ({ unit, card, addStatus }) => {
      if (card.damage === 0 && card.shield > 0) {
        addStatus(unit, { id: 'bubble', name: 'Bubble', stacks: 1, kind: 'buff' })
      }
    },
  },
  {
    id: 'slippery-skin',
    name: 'Slippery Skin',
    cls: 'Aquatic',
    rarity: 'Rare',
    uniquePerTeam: false,
    desc: 'Battle start: gain 2 Bubble.',
    onBattleStart: ({ unit, addStatus }) =>
      addStatus(unit, { id: 'bubble', name: 'Bubble', stacks: 2, kind: 'buff' }),
  },
  // Plant (3)
  {
    id: 'leafy-shield',
    name: 'Leafy Shield',
    cls: 'Plant',
    rarity: 'Epic',
    uniquePerTeam: false,
    desc: 'Turn start: gain 15 Shield.',
    onTurnStart: ({ unit, grantShield }) => grantShield(unit, 15),
  },
  {
    id: 'healing-force',
    name: 'Healing Force',
    cls: 'Plant',
    rarity: 'Mystic',
    uniquePerTeam: true,
    desc: 'Turn end: heal the lowest-HP ally for 18 HP.',
    onTurnEnd: ({ allies, healUnit }) => {
      const alive = allies.filter((a) => a.hp > 0).sort((a, b) => a.hp - b.hp)
      if (alive[0]) healUnit(alive[0], 18)
    },
  },
  {
    id: 'thorn-bark',
    name: 'Thorn Bark',
    cls: 'Plant',
    rarity: 'Rare',
    uniquePerTeam: false,
    desc: 'When hit, reflect 12 pure damage to attacker.',
    onTakeHit: (ctx) => {
      ctx.reflectedDamage += 12
    },
  },
  // Bird (2)
  {
    id: 'razor-feather',
    name: 'Razor Feather',
    cls: 'Bird',
    rarity: 'Epic',
    uniquePerTeam: false,
    desc: 'Attacks deal +10 bonus damage.',
    onCardPlay: (ctx) => {
      if (ctx.card.damage > 0) ctx.damageBonus += 10
    },
  },
  {
    id: 'swift-wing',
    name: 'Swift Wing',
    cls: 'Bird',
    rarity: 'Mystic',
    uniquePerTeam: true,
    desc: 'Battle start: draw 1 extra card.',
    onBattleStart: ({ drawCards }) => drawCards(1),
  },
  // Bug (2)
  {
    id: 'chitin-guard',
    name: 'Chitin Guard',
    cls: 'Bug',
    rarity: 'Rare',
    uniquePerTeam: false,
    desc: 'Turn start: gain 12 Shield.',
    onTurnStart: ({ unit, grantShield }) => grantShield(unit, 12),
  },
  {
    id: 'toxic-sting',
    name: 'Toxic Sting',
    cls: 'Bug',
    rarity: 'Mystic',
    uniquePerTeam: true,
    desc: 'When hit, apply 1 Weak to the attacker.',
    onTakeHit: ({ attacker, addStatus }) =>
      addStatus(attacker, { id: 'weak', name: 'Weak', stacks: 1, kind: 'debuff' }),
  },
  // Reptile (2)
  {
    id: 'scaly-armor',
    name: 'Scaly Armor',
    cls: 'Reptile',
    rarity: 'Epic',
    uniquePerTeam: false,
    desc: 'All Shield cards grant +12 bonus Shield.',
    onCardPlay: (ctx) => {
      if (ctx.card.shield > 0) ctx.shieldBonus += 12
    },
  },
  {
    id: 'venom-spores',
    name: 'Venom Spores',
    cls: 'Reptile',
    rarity: 'Mystic',
    uniquePerTeam: true,
    desc: 'Turn end: apply 1 Poison to a random alive enemy.',
    onTurnEnd: ({ enemies, addStatus }) => {
      const alive = enemies.filter((e) => e.hp > 0)
      if (alive[0]) {
        addStatus(alive[0], { id: 'poison', name: 'Poison', stacks: 1, kind: 'debuff' })
      }
    },
  },
  // Mech (2)
  {
    id: 'overclock-core',
    name: 'Overclock Core',
    cls: 'Mech',
    rarity: 'Mystic',
    uniquePerTeam: true,
    desc: 'Attacks deal +12 bonus damage.',
    onCardPlay: (ctx) => {
      if (ctx.card.damage > 0) ctx.damageBonus += 12
    },
  },
  {
    id: 'nano-plating',
    name: 'Nano Plating',
    cls: 'Mech',
    rarity: 'Epic',
    uniquePerTeam: false,
    desc: 'Turn start: gain 12 Shield.',
    onTurnStart: ({ unit, grantShield }) => grantShield(unit, 12),
  },
  // Dawn (2)
  {
    id: 'radiant-spirit',
    name: 'Radiant Spirit',
    cls: 'Dawn',
    rarity: 'Mystic',
    uniquePerTeam: true,
    desc: 'Shields and Heals granted are +10 stronger.',
    onCardPlay: (ctx) => {
      if (ctx.card.shield > 0) ctx.shieldBonus += 10
      if (ctx.card.heal > 0) ctx.healBonus += 10
    },
  },
  {
    id: 'dawn-blessing',
    name: 'Dawn Blessing',
    cls: 'Dawn',
    rarity: 'Epic',
    uniquePerTeam: false,
    desc: 'Turn start: heal self 12 HP.',
    onTurnStart: ({ unit, healUnit }) => healUnit(unit, 12),
  },
  // Dusk (2)
  {
    id: 'shadow-ward',
    name: 'Shadow Ward',
    cls: 'Dusk',
    rarity: 'Mystic',
    uniquePerTeam: true,
    desc: 'Turn start: gain 14 Shield; when hit, reflect 8 dmg.',
    onTurnStart: ({ unit, grantShield }) => grantShield(unit, 14),
    onTakeHit: (ctx) => {
      ctx.reflectedDamage += 8
    },
  },
  {
    id: 'dusk-thorns',
    name: 'Dusk Thorns',
    cls: 'Dusk',
    rarity: 'Epic',
    uniquePerTeam: false,
    desc: 'When hit, reflect 10 dmg & apply 1 Poison.',
    onTakeHit: (ctx) => {
      ctx.reflectedDamage += 10
      ctx.addStatus(ctx.attacker, { id: 'poison', name: 'Poison', stacks: 1, kind: 'debuff' })
    },
  },
  // S19 Meta & Archetype Enablers (+5 -> 30 Runes total)
  {
    id: 'healing-pulse',
    name: 'Healing Pulse',
    cls: 'Neutral',
    rarity: 'Mystic',
    uniquePerTeam: true,
    desc: 'Turn end: heal all allies +12 HP (excess converts to Shield) & deal 12 AoE dmg.',
    onTurnEnd: ({ allies, enemies, healUnit, dealPureDamage }) => {
      for (const a of allies) {
        if (a.hp > 0) healUnit(a, 12)
      }
      for (const e of enemies) {
        if (e.hp > 0) dealPureDamage(e, 12)
      }
    },
  },
  {
    id: 'greedy-leech',
    name: 'Greedy Leech',
    cls: 'Neutral',
    rarity: 'Mystic',
    uniquePerTeam: true,
    desc: 'Attacks heal +12 HP and deal +6 bonus damage.',
    onCardPlay: (ctx) => {
      if (ctx.card.damage > 0) {
        ctx.damageBonus += 6
        ctx.healUnit(ctx.unit, 12)
      }
    },
  },
  {
    id: 'sturdy-fighter',
    name: 'Sturdy Fighter',
    cls: 'Neutral',
    rarity: 'Epic',
    uniquePerTeam: true,
    desc: 'Battle start: +35 Shield. Turn start: +10 Shield & +5 Attack dmg.',
    onBattleStart: ({ unit, grantShield }) => grantShield(unit, 35),
    onTurnStart: ({ unit, grantShield }) => grantShield(unit, 10),
    onCardPlay: (ctx) => {
      if (ctx.card.damage > 0) ctx.damageBonus += 5
    },
  },
  {
    id: 'metamorphosis',
    name: 'Metamorphosis',
    cls: 'Bug',
    rarity: 'Mystic',
    uniquePerTeam: true,
    desc: 'Turn start: gain +15 Shield & +10% Attack damage.',
    onTurnStart: ({ unit, grantShield }) => grantShield(unit, 15),
    onCardPlay: (ctx) => {
      if (ctx.card.damage > 0) ctx.damageMult *= 1.1
    },
  },
  {
    id: 'guardian-angel',
    name: 'Guardian Angel',
    cls: 'Plant',
    rarity: 'Mystic',
    uniquePerTeam: true,
    desc: 'Turn start: grant 18 Shield to lowest-HP ally & +1 Taunt.',
    onTurnStart: ({ allies, grantShield, addStatus }) => {
      const front = allies.filter((a) => a.hp > 0).sort((a, b) => a.slot - b.slot)[0]
      if (front) {
        grantShield(front, 18)
        addStatus(front, { id: 'taunt', name: 'Taunt', stacks: 1, kind: 'buff' })
      }
    },
  },
]

export const CHARMS_CATALOG: OriginsCharm[] = [
  // Neutral (6)
  {
    id: 'power-spike',
    name: 'Power Spike',
    cls: 'Neutral',
    ppCost: 2,
    cardTypes: 'attack',
    uniquePerAxie: false,
    uniquePerTeam: false,
    desc: '+8 Attack Damage on Attack cards.',
    modifiers: { atkBonus: 8 },
  },
  {
    id: 'sturdy-shell',
    name: 'Sturdy Shell',
    cls: 'Neutral',
    ppCost: 1,
    cardTypes: 'any',
    uniquePerAxie: true,
    uniquePerTeam: false,
    desc: '+20 Max HP at battle start.',
    modifiers: { hpBonus: 20 },
  },
  {
    id: 'mystic-scroll',
    name: 'Mystic Scroll',
    cls: 'Neutral',
    ppCost: 2,
    cardTypes: 'skill',
    uniquePerAxie: false,
    uniquePerTeam: false,
    desc: '+10 Shield on Skill/Defense cards.',
    modifiers: { shdBonus: 10 },
  },
  {
    id: 'vampiric-fang',
    name: 'Vampiric Fang',
    cls: 'Neutral',
    ppCost: 3,
    cardTypes: 'attack',
    uniquePerAxie: true,
    uniquePerTeam: true,
    desc: 'Heal +8 HP when playing an Attack card.',
    modifiers: { healBonus: 8 },
  },
  {
    id: 'energy-crystal',
    name: 'Energy Crystal',
    cls: 'Neutral',
    ppCost: 3,
    cardTypes: 'any',
    uniquePerAxie: true,
    uniquePerTeam: true,
    desc: '+1 starting Energy Burst fragment.',
    modifiers: {},
  },
  {
    id: 'retain-tag',
    name: 'Amber Seal',
    cls: 'Neutral',
    ppCost: 2,
    cardTypes: 'skill',
    uniquePerAxie: true,
    uniquePerTeam: false,
    desc: 'Adds Retain keyword to Skill cards.',
    modifiers: { addKeyword: 'Retain' },
  },
  // Beast (2)
  {
    id: 'beast-fury-claw',
    name: 'Fury Claw',
    cls: 'Beast',
    ppCost: 2,
    cardTypes: 'attack',
    uniquePerAxie: false,
    uniquePerTeam: false,
    desc: '+12 Attack Damage on Beast/Attack cards.',
    modifiers: { atkBonus: 12 },
  },
  {
    id: 'beast-bleed-edge',
    name: 'Serrated Edge',
    cls: 'Beast',
    ppCost: 3,
    cardTypes: 'attack',
    uniquePerAxie: true,
    uniquePerTeam: false,
    desc: 'Attack cards apply +1 Bleed.',
    modifiers: { addStatus: { id: 'bleed', name: 'Bleed', stacks: 1, kind: 'debuff', target: 'target' } },
  },
  // Aquatic (2)
  {
    id: 'aqua-pearl',
    name: 'Ocean Pearl',
    cls: 'Aquatic',
    ppCost: 2,
    cardTypes: 'skill',
    uniquePerAxie: false,
    uniquePerTeam: false,
    desc: '+14 Shield on Skill cards.',
    modifiers: { shdBonus: 14 },
  },
  {
    id: 'aqua-bubble-orb',
    name: 'Bubble Orb',
    cls: 'Aquatic',
    ppCost: 3,
    cardTypes: 'secret',
    uniquePerAxie: true,
    uniquePerTeam: false,
    desc: 'Secret/Skill cards grant +1 Bubble.',
    modifiers: { addStatus: { id: 'bubble', name: 'Bubble', stacks: 1, kind: 'buff', target: 'self' } },
  },
  // Plant (2)
  {
    id: 'plant-bark-plate',
    name: 'Iron Bark',
    cls: 'Plant',
    ppCost: 2,
    cardTypes: 'any',
    uniquePerAxie: true,
    uniquePerTeam: false,
    desc: '+30 Max HP & +6 Shield.',
    modifiers: { hpBonus: 30, shdBonus: 6 },
  },
  {
    id: 'plant-spore-sac',
    name: 'Spore Sac',
    cls: 'Plant',
    ppCost: 3,
    cardTypes: 'attack',
    uniquePerAxie: true,
    uniquePerTeam: false,
    desc: 'Attack cards apply +2 Poison.',
    modifiers: { addStatus: { id: 'poison', name: 'Poison', stacks: 2, kind: 'debuff', target: 'target' } },
  },
  // Bird (2)
  {
    id: 'bird-quill',
    name: 'Gale Quill',
    cls: 'Bird',
    ppCost: 2,
    cardTypes: 'attack',
    uniquePerAxie: false,
    uniquePerTeam: false,
    desc: '+11 Attack Damage.',
    modifiers: { atkBonus: 11 },
  },
  {
    id: 'bird-feather-charm',
    name: 'Sky Charm',
    cls: 'Bird',
    ppCost: 3,
    cardTypes: 'attack',
    uniquePerAxie: true,
    uniquePerTeam: false,
    desc: 'Attack cards apply +1 Fragile.',
    modifiers: { addStatus: { id: 'fragile', name: 'Fragile', stacks: 1, kind: 'debuff', target: 'target' } },
  },
  // Bug (2)
  {
    id: 'bug-mandible',
    name: 'Venom Mandible',
    cls: 'Bug',
    ppCost: 2,
    cardTypes: 'attack',
    uniquePerAxie: false,
    uniquePerTeam: false,
    desc: 'Attack cards apply +1 Weak.',
    modifiers: { addStatus: { id: 'weak', name: 'Weak', stacks: 1, kind: 'debuff', target: 'target' } },
  },
  {
    id: 'bug-carapace',
    name: 'Carapace Stud',
    cls: 'Bug',
    ppCost: 2,
    cardTypes: 'skill',
    uniquePerAxie: false,
    uniquePerTeam: false,
    desc: '+12 Shield on Skill cards.',
    modifiers: { shdBonus: 12 },
  },
  // Reptile (2)
  {
    id: 'reptile-scale',
    name: 'Obsidian Scale',
    cls: 'Reptile',
    ppCost: 3,
    cardTypes: 'any',
    uniquePerAxie: true,
    uniquePerTeam: false,
    desc: '+25 Max HP & +8 Shield.',
    modifiers: { hpBonus: 25, shdBonus: 8 },
  },
  {
    id: 'reptile-fang',
    name: 'Viper Fang',
    cls: 'Reptile',
    ppCost: 2,
    cardTypes: 'attack',
    uniquePerAxie: false,
    uniquePerTeam: false,
    desc: '+9 Attack Damage.',
    modifiers: { atkBonus: 9 },
  },
  // Mech (2)
  {
    id: 'mech-servo',
    name: 'Turbo Servo',
    cls: 'Mech',
    ppCost: 3,
    cardTypes: 'attack',
    uniquePerAxie: true,
    uniquePerTeam: false,
    desc: '+14 Attack Damage.',
    modifiers: { atkBonus: 14 },
  },
  {
    id: 'mech-alloy',
    name: 'Titanium Alloy',
    cls: 'Mech',
    ppCost: 2,
    cardTypes: 'skill',
    uniquePerAxie: false,
    uniquePerTeam: false,
    desc: '+14 Shield.',
    modifiers: { shdBonus: 14 },
  },
  // Dawn (2)
  {
    id: 'dawn-halo',
    name: 'Sun Halo',
    cls: 'Dawn',
    ppCost: 3,
    cardTypes: 'skill',
    uniquePerAxie: true,
    uniquePerTeam: false,
    desc: '+12 Heal & +10 Shield on Skill cards.',
    modifiers: { healBonus: 12, shdBonus: 10 },
  },
  {
    id: 'dawn-prism',
    name: 'Light Prism',
    cls: 'Dawn',
    ppCost: 2,
    cardTypes: 'attack',
    uniquePerAxie: false,
    uniquePerTeam: false,
    desc: '+10 Attack Damage.',
    modifiers: { atkBonus: 10 },
  },
  // Dusk (2)
  {
    id: 'dusk-sigil',
    name: 'Twilight Sigil',
    cls: 'Dusk',
    ppCost: 3,
    cardTypes: 'secret',
    uniquePerAxie: true,
    uniquePerTeam: true,
    desc: '+12 Shield & +10 Attack.',
    modifiers: { shdBonus: 12, atkBonus: 10 },
  },
  {
    id: 'dusk-wisp',
    name: 'Shadow Wisp',
    cls: 'Dusk',
    ppCost: 2,
    cardTypes: 'attack',
    uniquePerAxie: false,
    uniquePerTeam: false,
    desc: 'Attack cards apply +1 Poison.',
    modifiers: { addStatus: { id: 'poison', name: 'Poison', stacks: 1, kind: 'debuff', target: 'target' } },
  },
  // S19 & Archetype Per-Card Charms (+4 -> 28 Charms total)
  {
    id: 'tiny-fan-charm',
    name: 'Tiny Fan',
    cls: 'Neutral',
    ppCost: 3,
    cardTypes: 'any',
    uniquePerAxie: true,
    uniquePerTeam: false,
    desc: '+1 extra Energy Burst fragment when played.',
    modifiers: {},
  },
  {
    id: 'topaz-gem',
    name: 'Topaz Gem',
    cls: 'Neutral',
    ppCost: 3,
    cardTypes: 'attack',
    uniquePerAxie: true,
    uniquePerTeam: true,
    desc: '+12 Attack Damage & Banish synergy.',
    modifiers: { atkBonus: 12 },
  },
  {
    id: 'rice-pouch',
    name: 'Rice Pouch',
    cls: 'Neutral',
    ppCost: 2,
    cardTypes: 'attack',
    uniquePerAxie: false,
    uniquePerTeam: false,
    desc: '+6 Attack & +6 Heal (Leech pressure).',
    modifiers: { atkBonus: 6, healBonus: 6 },
  },
  {
    id: 'taunt-badge',
    name: 'Guardian Crest',
    cls: 'Plant',
    ppCost: 2,
    cardTypes: 'skill',
    uniquePerAxie: true,
    uniquePerTeam: false,
    desc: 'Skill cards grant +12 Shield & 1 Taunt.',
    modifiers: {
      shdBonus: 12,
      addStatus: { id: 'taunt', name: 'Taunt', stacks: 1, kind: 'buff', target: 'self' },
    },
  },
]

const RUNE_MAP = new Map<string, OriginsRune>(RUNES_CATALOG.map((r) => [r.id, r]))
const CHARM_MAP = new Map<string, OriginsCharm>(CHARMS_CATALOG.map((c) => [c.id, c]))

export function getRuneById(id: string | null | undefined): OriginsRune | undefined {
  if (!id) return undefined
  return RUNE_MAP.get(id)
}

export function getCharmById(id: string): OriginsCharm | undefined {
  return CHARM_MAP.get(id)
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
    // 1. Validate Rune (max 1, class match, uniquePerTeam)
    if (unit.rune) {
      const catalogRune = getRuneById(unit.rune.id)
      const runeCls = catalogRune?.cls ?? unit.rune.axieClass
      if (runeCls !== 'Neutral' && runeCls !== unit.axieClass) {
        errors.push(`${unit.name}: Rune "${unit.rune.name}" (${runeCls}) cannot be equipped on ${unit.axieClass}`)
      }
      if (catalogRune?.uniquePerTeam) {
        if (teamRunesSeen.has(unit.rune.id)) {
          errors.push(`Team: Unique Rune "${unit.rune.name}" equipped more than once`)
        }
        teamRunesSeen.add(unit.rune.id)
      }
    }

    // 2. Validate Charms (class match, uniquePerAxie, uniquePerTeam, PP cap)
    const { totalPP } = calculateAxiePP(unit)
    let usedPP = 0
    const axieCharmsSeen = new Set<string>()

    for (const ch of unit.charms) {
      const catCharm = getCharmById(ch.id)
      const charmCls = catCharm?.cls ?? ch.axieClass
      if (charmCls !== 'Neutral' && charmCls !== unit.axieClass) {
        errors.push(`${unit.name}: Charm "${ch.name}" (${charmCls}) cannot be equipped on ${unit.axieClass}`)
      }
      if (catCharm?.uniquePerAxie && axieCharmsSeen.has(ch.id)) {
        errors.push(`${unit.name}: Unique Charm "${ch.name}" equipped twice on same Axie`)
      }
      axieCharmsSeen.add(ch.id)

      if (catCharm?.uniquePerTeam) {
        if (teamCharmsSeen.has(ch.id)) {
          errors.push(`Team: Unique Charm "${ch.name}" equipped more than once on team`)
        }
        teamCharmsSeen.add(ch.id)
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
