import type { AxieClass, AxieUnit, CardDef, StatusEffect, SummonId, SummonUnit, TeamSide } from '../engine/types'
import { getStatusStacks, isInFuryForm, removeStatus } from '../engine/statuses'

export type RuneRarity = 'Common' | 'Rare' | 'Epic' | 'Mystic'

export const RUNE_RARITY_ORDER: Record<RuneRarity, number> = {
  Common: 0,
  Rare: 1,
  Epic: 2,
  Mystic: 3,
}

export type RuneUnlockCondition =
  | { type: 'starter'; floor: 0; label: string }
  | { type: 'tower'; floor: number; label: string }
  | { type: 'class_bond'; axieClass: AxieClass; bondLevel: number; label: string }
  | { type: 'any_bond'; bondLevel: number; label: string }

export interface RuneHookContext {
  unit: AxieUnit
  side: TeamSide
  allies: AxieUnit[]
  enemies: AxieUnit[]
  alliedSummons: SummonUnit[]
  enemySummons: SummonUnit[]
  turn: number
  addStatus: (target: AxieUnit, effect: StatusEffect) => void
  grantShield: (target: AxieUnit, amount: number) => void
  healUnit: (target: AxieUnit, amount: number, opts?: { fromSplash?: boolean }) => { healed: number; overheal: number }
  dealPureDamage: (target: AxieUnit, amount: number) => number
  drawCards: (count: number) => void
  gainEnergy: (amount: number) => void
  gainFragments: (amount: number) => void
  consumeFragments: (maxAmount: number) => number
  stealFragments: (amount: number) => number
  destroyEnemyFragments: (amount: number) => number
  spawnSummon?: (id: SummonId, slot?: 'front' | 'back') => SummonUnit | null
  addCurseToEnemy?: (kind: 'goo' | 'jinx' | 'daze' | 'void' | 'confused' | 'burn', dest?: 'draw' | 'discard') => void
  addToolCardToHand?: (kind: 'energy-shard' | 'feather-dagger' | 'pure-water' | 'strawberry' | 'revenge') => void
  cleanseDebuffs?: (target: AxieUnit, count: number) => number
  log?: (msg: string) => void
  unspentEnergy?: number
  cardsPlayedThisTurn?: number
  rng?: () => number
}

export interface RuneCardContext extends RuneHookContext {
  card: CardDef
  damageBonus: number
  damageMult: number
  shieldBonus: number
  shieldMult: number
  healBonus: number
  healMult: number
}

export interface RuneAttackContext extends RuneHookContext {
  card: CardDef
  target: AxieUnit
  damageBonus: number
  damageMult: number
  ignoreShield: number
}

export interface RuneAfterAttackContext extends RuneHookContext {
  card: CardDef
  target: AxieUnit
  damageDealt: number
  shieldBlocked: number
  ko: boolean
}

export interface RuneHitContext extends RuneHookContext {
  attacker: AxieUnit
  incomingDamage: number
  damageReductionMult: number
  reflectedDamage: number
  lethalPrevented?: boolean
}

export interface RuneHealContext extends RuneHookContext {
  target: AxieUnit
  healedAmount: number
  overhealAmount: number
}

export interface RuneSummonContext extends RuneHookContext {
  summon: SummonUnit
}

export interface OriginsRune {
  id: string
  name: string
  cls: AxieClass | 'Neutral'
  rarity: RuneRarity
  uniquePerTeam: boolean
  unlockCondition: RuneUnlockCondition
  desc: string
  onBattleStart?: (ctx: RuneHookContext) => void
  onTurnStart?: (ctx: RuneHookContext) => void
  onCardPlay?: (ctx: RuneCardContext) => void
  onBeforeAttack?: (ctx: RuneAttackContext) => void
  onAfterAttack?: (ctx: RuneAfterAttackContext) => void
  onHit?: (ctx: RuneHitContext) => void
  onTakeHit?: (ctx: RuneHitContext) => void
  onHeal?: (ctx: RuneHealContext) => void
  onOverheal?: (ctx: RuneHealContext) => void
  onSummon?: (ctx: RuneSummonContext) => void
  onTurnEnd?: (ctx: RuneHookContext) => void
}

const highestHpEnemy = (enemies: AxieUnit[]) =>
  [...enemies].filter((e) => e.hp > 0).sort((a, b) => b.hp - a.hp)[0]

const lowestHpAlly = (allies: AxieUnit[]) =>
  [...allies].filter((a) => a.hp > 0).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0]

export const RUNES_CATALOG: OriginsRune[] = [
  // ===================== NEUTRAL =====================
  {
    id: 'leftover-potion',
    name: 'Leftover Potion',
    cls: 'Neutral',
    rarity: 'Common',
    uniquePerTeam: false,
    unlockCondition: { type: 'starter', floor: 0, label: 'Starter (Floor 0)' },
    desc: 'Turn end: heal 12 HP if you have unspent Energy, otherwise heal 6 HP.',
    onTurnEnd: (ctx) => {
      ctx.healUnit(ctx.unit, (ctx.unspentEnergy ?? 0) > 0 ? 12 : 6)
    },
  },
  {
    id: 'thick-shield',
    name: 'Thick Shield',
    cls: 'Neutral',
    rarity: 'Common',
    uniquePerTeam: false,
    unlockCondition: { type: 'starter', floor: 0, label: 'Starter (Floor 0)' },
    desc: 'Battle start: +15 Shield. Gain +15% Shield from cards.',
    onBattleStart: (ctx) => ctx.grantShield(ctx.unit, 15),
    onCardPlay: (ctx) => {
      if (ctx.card.shield > 0) ctx.shieldMult *= 1.15
    },
  },
  {
    id: 'rough-strike',
    name: 'Rough Strike',
    cls: 'Neutral',
    rarity: 'Common',
    uniquePerTeam: false,
    unlockCondition: { type: 'starter', floor: 0, label: 'Starter (Floor 0)' },
    desc: 'Attacks deal +10% DMG.',
    onBeforeAttack: (ctx) => {
      ctx.damageMult *= 1.1
    },
  },
  {
    id: 'mini-legion',
    name: 'Mini Legion',
    cls: 'Neutral',
    rarity: 'Common',
    uniquePerTeam: false,
    unlockCondition: { type: 'starter', floor: 0, label: 'Starter (Floor 0)' },
    desc: 'Allied summons gain +15 Max HP & +8 Shield on summon.',
    onSummon: (ctx) => {
      ctx.summon.maxHp += 15
      ctx.summon.hp += 15
      ctx.summon.shield += 8
    },
  },
  {
    id: 'pure-instinct',
    name: 'Pure Instinct',
    cls: 'Neutral',
    rarity: 'Common',
    uniquePerTeam: false,
    unlockCondition: { type: 'tower', floor: 6, label: 'Clear Tower F6' },
    desc: 'Attacks deal +12% DMG when playing a card matching this Axie’s class.',
    onBeforeAttack: (ctx) => {
      ctx.damageMult *= ctx.card.axieClass === ctx.unit.axieClass ? 1.12 : 1.05
    },
  },
  {
    id: 'pure-power',
    name: 'Pure Power',
    cls: 'Neutral',
    rarity: 'Common',
    uniquePerTeam: false,
    unlockCondition: { type: 'tower', floor: 10, label: 'Clear Tower F10' },
    desc: 'All Attacks deal +9 bonus DMG.',
    onCardPlay: (ctx) => {
      if (ctx.card.damage > 0) ctx.damageBonus += 9
    },
  },
  {
    id: 'pure-skill',
    name: 'Pure Skill',
    cls: 'Neutral',
    rarity: 'Common',
    uniquePerTeam: false,
    unlockCondition: { type: 'tower', floor: 14, label: 'Clear Tower F14' },
    desc: 'Skills grant +10 bonus Shield and +8 bonus Heal.',
    onCardPlay: (ctx) => {
      if (ctx.card.shield > 0) ctx.shieldBonus += 10
      if (ctx.card.heal > 0) ctx.healBonus += 8
    },
  },
  {
    id: 'energy-shard-rune',
    name: 'Energy Shard',
    cls: 'Neutral',
    rarity: 'Rare',
    uniquePerTeam: true,
    unlockCondition: { type: 'tower', floor: 20, label: 'Clear Tower F20' },
    desc: 'Solo. Battle start: add 1 Energy Shard to Hand and gain +1 Energy Fragment.',
    onBattleStart: (ctx) => {
      ctx.addToolCardToHand?.('energy-shard')
      ctx.gainFragments(1)
    },
  },
  {
    id: 'shady-exchange',
    name: 'Shady Exchange',
    cls: 'Neutral',
    rarity: 'Rare',
    uniquePerTeam: true,
    unlockCondition: { type: 'tower', floor: 36, label: 'Clear Tower F36' },
    desc: 'Solo. Odd turns: draw 1 extra card & gain 1 Energy Fragment, lose 6 HP.',
    onTurnStart: (ctx) => {
      if (ctx.turn % 2 === 1) {
        ctx.drawCards(1)
        ctx.gainFragments(1)
        ctx.dealPureDamage(ctx.unit, 6)
      }
    },
  },
  {
    id: 'sturdy-fighter',
    name: 'Sturdy Fighter',
    cls: 'Neutral',
    rarity: 'Epic',
    uniquePerTeam: true,
    unlockCondition: { type: 'tower', floor: 90, label: 'Clear Tower F90' },
    desc: 'Solo. Battle start: +50 Max HP & +25 Shield. Take -12% DMG while above 50% HP.',
    onBattleStart: (ctx) => {
      ctx.unit.maxHp += 50
      ctx.unit.hp += 50
      ctx.grantShield(ctx.unit, 25)
    },
    onHit: (ctx) => {
      if (ctx.unit.hp > ctx.unit.maxHp * 0.5) {
        ctx.damageReductionMult *= 0.88
      }
    },
  },
  {
    id: 'last-wish',
    name: 'Last Wish',
    cls: 'Neutral',
    rarity: 'Epic',
    uniquePerTeam: true,
    unlockCondition: { type: 'tower', floor: 95, label: 'Clear Tower F95' },
    desc: 'Solo. Once per battle below 30% HP: heal 55 HP, gain 40 Shield & draw 1 card.',
    onHit: (ctx) => {
      if (!ctx.unit.lastStandUsed && ctx.unit.hp > 0 && ctx.unit.hp - ctx.incomingDamage <= ctx.unit.maxHp * 0.3) {
        ctx.unit.lastStandUsed = true
        ctx.healUnit(ctx.unit, 55)
        ctx.grantShield(ctx.unit, 40)
        ctx.drawCards(1)
        ctx.log?.(`${ctx.unit.name}'s Last Wish triggered! (+55 HP, +40 Shield, Draw 1)`)
      }
    },
  },
  {
    id: 'lone-wolf',
    name: 'Lone Wolf',
    cls: 'Neutral',
    rarity: 'Epic',
    uniquePerTeam: true,
    unlockCondition: { type: 'tower', floor: 100, label: 'Clear Tower F100' },
    desc: 'Solo. When last Axie alive: +25% DMG; Turn end: +30 Shield & +2 Rage.',
    onBeforeAttack: (ctx) => {
      if (ctx.allies.filter((a) => a.hp > 0).length === 1) {
        ctx.damageMult *= 1.25
      }
    },
    onTurnEnd: (ctx) => {
      if (ctx.allies.filter((a) => a.hp > 0).length === 1) {
        ctx.grantShield(ctx.unit, 30)
        ctx.addStatus(ctx.unit, { id: 'rage', name: 'Rage', stacks: 2, kind: 'buff' })
      }
    },
  },
  {
    id: 'heart-of-valor',
    name: 'Heart of Valor',
    cls: 'Neutral',
    rarity: 'Mystic',
    uniquePerTeam: true,
    unlockCondition: { type: 'any_bond', bondLevel: 25, label: 'Any Axie Bond Lv 25' },
    desc: 'Solo. Turn start: heal all allies 12 HP and gain 1 Energy Fragment.',
    onTurnStart: (ctx) => {
      for (const a of ctx.allies) {
        if (a.hp > 0) ctx.healUnit(a, 12)
      }
      ctx.gainFragments(1)
    },
  },
  {
    id: 'overcharged-core',
    name: 'Overcharged Core',
    cls: 'Neutral',
    rarity: 'Mystic',
    uniquePerTeam: true,
    unlockCondition: { type: 'any_bond', bondLevel: 40, label: 'Any Axie Bond Lv 40' },
    desc: 'Solo. Turn start: gain 2 Energy Fragments and +10 Shield.',
    onTurnStart: (ctx) => {
      ctx.gainFragments(2)
      ctx.grantShield(ctx.unit, 10)
    },
  },
  {
    id: 'lunacia-ascendant',
    name: 'Lunacia Ascendant',
    cls: 'Neutral',
    rarity: 'Mystic',
    uniquePerTeam: true,
    unlockCondition: { type: 'any_bond', bondLevel: 55, label: 'Any Axie Bond Lv 55' },
    desc: 'Solo. +18% Attack/Shield/Heal on all cards and +1 Energy Fragment on Turn start.',
    onTurnStart: (ctx) => ctx.gainFragments(1),
    onCardPlay: (ctx) => {
      if (ctx.card.damage > 0) ctx.damageMult *= 1.18
      if (ctx.card.shield > 0) ctx.shieldMult *= 1.18
      if (ctx.card.heal > 0) ctx.healMult *= 1.18
    },
  },

  // ===================== BEAST =====================
  {
    id: 'way-of-beast',
    name: 'Way of Beast',
    cls: 'Beast',
    rarity: 'Common',
    uniquePerTeam: false,
    unlockCondition: { type: 'tower', floor: 5, label: 'Clear Tower F5' },
    desc: 'Beast cards deal +10% DMG and grant +10% Shield.',
    onCardPlay: (ctx) => {
      if (ctx.card.axieClass === 'Beast') {
        if (ctx.card.damage > 0) ctx.damageMult *= 1.1
        if (ctx.card.shield > 0) ctx.shieldMult *= 1.1
      }
    },
  },
  {
    id: 'pangolin-scale',
    name: 'Pangolin Scale',
    cls: 'Beast',
    rarity: 'Rare',
    uniquePerTeam: false,
    unlockCondition: { type: 'tower', floor: 18, label: 'Clear Tower F18' },
    desc: 'When hit, gain 14 Shield and reflect 6 DMG.',
    onHit: (ctx) => {
      ctx.grantShield(ctx.unit, 14)
      ctx.reflectedDamage += 6
    },
  },
  {
    id: 'dominant-predator',
    name: 'Dominant Predator',
    cls: 'Beast',
    rarity: 'Rare',
    uniquePerTeam: false,
    unlockCondition: { type: 'tower', floor: 30, label: 'Clear Tower F30' },
    desc: 'Attacks vs debuffed/bleeding targets deal +14 bonus DMG and heal 10 HP.',
    onAfterAttack: (ctx) => {
      if (ctx.target.statuses.some((s) => s.kind === 'debuff' && s.stacks > 0)) {
        ctx.dealPureDamage(ctx.target, 14)
        ctx.healUnit(ctx.unit, 10)
      }
    },
  },
  {
    id: 'reckless-hunter',
    name: 'Reckless Hunter',
    cls: 'Beast',
    rarity: 'Epic',
    uniquePerTeam: false,
    unlockCondition: { type: 'tower', floor: 54, label: 'Clear Tower F54' },
    desc: 'Attacks deal +18% DMG; lose 6 HP after attacking.',
    onBeforeAttack: (ctx) => {
      ctx.damageMult *= 1.18
    },
    onAfterAttack: (ctx) => {
      ctx.dealPureDamage(ctx.unit, 6)
    },
  },
  {
    id: 'glorious-mane',
    name: 'Glorious Mane',
    cls: 'Beast',
    rarity: 'Epic',
    uniquePerTeam: false,
    unlockCondition: { type: 'tower', floor: 72, label: 'Clear Tower F72' },
    desc: 'Turn start: gain +2 Rage and +12 Shield.',
    onTurnStart: (ctx) => {
      ctx.addStatus(ctx.unit, { id: 'rage', name: 'Rage', stacks: 2, kind: 'buff' })
      ctx.grantShield(ctx.unit, 12)
    },
  },
  {
    id: 'brutal-claw',
    name: 'Brutal Claw',
    cls: 'Beast',
    rarity: 'Mystic',
    uniquePerTeam: false,
    unlockCondition: { type: 'class_bond', axieClass: 'Beast', bondLevel: 15, label: 'Beast Bond Lv 15' },
    desc: 'Attacks apply 2 Bleed and deal +15% DMG against bleeding targets.',
    onBeforeAttack: (ctx) => {
      if (getStatusStacks(ctx.target, 'bleed') > 0) ctx.damageMult *= 1.15
    },
    onAfterAttack: (ctx) => {
      ctx.addStatus(ctx.target, { id: 'bleed', name: 'Bleed', stacks: 2, kind: 'debuff' })
    },
  },
  {
    id: 'counter-stance',
    name: 'Counter Stance',
    cls: 'Beast',
    rarity: 'Mystic',
    uniquePerTeam: true,
    unlockCondition: { type: 'class_bond', axieClass: 'Beast', bondLevel: 30, label: 'Beast Bond Lv 30' },
    desc: 'Solo. When hit, reflect 30% DMG and gain +2 Rage.',
    onHit: (ctx) => {
      ctx.reflectedDamage += Math.round(ctx.incomingDamage * 0.3)
      ctx.addStatus(ctx.unit, { id: 'rage', name: 'Rage', stacks: 2, kind: 'buff' })
    },
  },
  {
    id: 'endless-anger',
    name: 'Endless Anger',
    cls: 'Beast',
    rarity: 'Mystic',
    uniquePerTeam: true,
    unlockCondition: { type: 'class_bond', axieClass: 'Beast', bondLevel: 45, label: 'Beast Bond Lv 45' },
    desc: 'Solo. Turn start: +3 Rage. Rage grants +2 DMG/stack & removes bonus DMG taken. +15% DMG in Fury Form.',
    onTurnStart: (ctx) => {
      ctx.addStatus(ctx.unit, { id: 'rage', name: 'Rage', stacks: 3, kind: 'buff' })
    },
    onBeforeAttack: (ctx) => {
      // Rage +2/stack & Fury +15% are enforced in statuses.ts; ensure direct synergy is documented & active
      if (isInFuryForm(ctx.unit)) {
        ctx.damageBonus += 0
      }
    },
  },

  // ===================== AQUATIC =====================
  {
    id: 'way-of-aquatic',
    name: 'Way of Aquatic',
    cls: 'Aquatic',
    rarity: 'Common',
    uniquePerTeam: false,
    unlockCondition: { type: 'tower', floor: 7, label: 'Clear Tower F7' },
    desc: 'Aquatic cards deal +10% DMG and grant +10% Shield.',
    onCardPlay: (ctx) => {
      if (ctx.card.axieClass === 'Aquatic') {
        if (ctx.card.damage > 0) ctx.damageMult *= 1.1
        if (ctx.card.shield > 0) ctx.shieldMult *= 1.1
      }
    },
  },
  {
    id: 'blunt-teeth',
    name: 'Blunt Teeth',
    cls: 'Aquatic',
    rarity: 'Rare',
    uniquePerTeam: false,
    unlockCondition: { type: 'tower', floor: 22, label: 'Clear Tower F22' },
    desc: 'Turn start: +1 Bubble. When hit, reflect 10 DMG.',
    onTurnStart: (ctx) => ctx.addStatus(ctx.unit, { id: 'bubble', name: 'Bubble', stacks: 1, kind: 'buff' }),
    onHit: (ctx) => {
      ctx.reflectedDamage += 10
    },
  },
  {
    id: 'calcium-armor',
    name: 'Calcium Armor',
    cls: 'Aquatic',
    rarity: 'Epic',
    uniquePerTeam: false,
    unlockCondition: { type: 'tower', floor: 58, label: 'Clear Tower F58' },
    desc: 'Shield cards grant +18 bonus Shield and +1 Bubble.',
    onCardPlay: (ctx) => {
      if (ctx.card.shield > 0) {
        ctx.shieldBonus += 18
        ctx.addStatus(ctx.unit, { id: 'bubble', name: 'Bubble', stacks: 1, kind: 'buff' })
      }
    },
  },
  {
    id: 'heart-of-ocean',
    name: 'Heart of Ocean',
    cls: 'Aquatic',
    rarity: 'Mystic',
    uniquePerTeam: false,
    unlockCondition: { type: 'class_bond', axieClass: 'Aquatic', bondLevel: 15, label: 'Aquatic Bond Lv 15' },
    desc: 'Turn start: gain 2 Bubble and heal 10 HP.',
    onTurnStart: (ctx) => {
      ctx.addStatus(ctx.unit, { id: 'bubble', name: 'Bubble', stacks: 2, kind: 'buff' })
      ctx.healUnit(ctx.unit, 10)
    },
  },
  {
    id: 'bombshell-maker',
    name: 'Bombshell Maker',
    cls: 'Aquatic',
    rarity: 'Mystic',
    uniquePerTeam: true,
    unlockCondition: { type: 'class_bond', axieClass: 'Aquatic', bondLevel: 30, label: 'Aquatic Bond Lv 30' },
    desc: 'Solo. Turn start & Aquatic cards: +1 Bubble. Bubble Bomb detonates for +15 bonus AoE DMG.',
    onTurnStart: (ctx) => ctx.addStatus(ctx.unit, { id: 'bubble', name: 'Bubble', stacks: 1, kind: 'buff' }),
    onCardPlay: (ctx) => {
      if (ctx.card.axieClass === 'Aquatic') {
        ctx.addStatus(ctx.unit, { id: 'bubble', name: 'Bubble', stacks: 1, kind: 'buff' })
      }
    },
  },
  {
    id: 'bloodlust',
    name: 'Bloodlust',
    cls: 'Aquatic',
    rarity: 'Mystic',
    uniquePerTeam: true,
    unlockCondition: { type: 'class_bond', axieClass: 'Aquatic', bondLevel: 45, label: 'Aquatic Bond Lv 45' },
    desc: 'Solo. Turn start: +1 Cunning. +4% DMG per Cunning. Steal 20% of unblocked DMG as HP.',
    onTurnStart: (ctx) => {
      ctx.addStatus(ctx.unit, { id: 'cunning', name: 'Cunning', stacks: 1, kind: 'buff' })
    },
    onBeforeAttack: (ctx) => {
      const cunning = getStatusStacks(ctx.unit, 'cunning')
      if (cunning > 0) ctx.damageMult *= 1 + 0.04 * cunning
    },
    onAfterAttack: (ctx) => {
      if (ctx.damageDealt > 0) {
        const lifesteal = Math.max(1, Math.round(ctx.damageDealt * 0.2))
        ctx.healUnit(ctx.unit, lifesteal)
      }
    },
  },

  // ===================== PLANT =====================
  {
    id: 'way-of-plant',
    name: 'Way of Plant',
    cls: 'Plant',
    rarity: 'Common',
    uniquePerTeam: false,
    unlockCondition: { type: 'tower', floor: 8, label: 'Clear Tower F8' },
    desc: 'Plant cards grant +10% Shield and +10% Heal.',
    onCardPlay: (ctx) => {
      if (ctx.card.axieClass === 'Plant') {
        if (ctx.card.shield > 0) ctx.shieldMult *= 1.1
        if (ctx.card.heal > 0) ctx.healMult *= 1.1
      }
    },
  },
  {
    id: 'destiny-leaf',
    name: 'Destiny Leaf',
    cls: 'Plant',
    rarity: 'Rare',
    uniquePerTeam: false,
    unlockCondition: { type: 'tower', floor: 24, label: 'Clear Tower F24' },
    desc: 'Turn start: gain 2 Leaf.',
    onTurnStart: (ctx) => ctx.addStatus(ctx.unit, { id: 'leaf', name: 'Leaf', stacks: 2, kind: 'buff' }),
  },
  {
    id: 'leaf-cloak',
    name: 'Leaf Cloak',
    cls: 'Plant',
    rarity: 'Rare',
    uniquePerTeam: false,
    unlockCondition: { type: 'tower', floor: 38, label: 'Clear Tower F38' },
    desc: 'Whenever healed, also gain 50% of the heal as Shield.',
    onHeal: (ctx) => {
      if (ctx.healedAmount > 0) {
        ctx.grantShield(ctx.target, Math.round(ctx.healedAmount * 0.5))
      }
    },
  },
  {
    id: 'forest-aroma',
    name: 'Forest Aroma',
    cls: 'Plant',
    rarity: 'Epic',
    uniquePerTeam: false,
    unlockCondition: { type: 'tower', floor: 62, label: 'Clear Tower F62' },
    desc: 'Turn end: heal all allies 12 HP & cleanse 1 debuff on lowest-HP ally.',
    onTurnEnd: (ctx) => {
      for (const a of ctx.allies) {
        if (a.hp > 0) ctx.healUnit(a, 12, { fromSplash: true })
      }
      const low = lowestHpAlly(ctx.allies)
      if (low) ctx.cleanseDebuffs?.(low, 1)
    },
  },
  {
    id: 'gaias-embrace',
    name: "Gaia's Embrace",
    cls: 'Plant',
    rarity: 'Mystic',
    uniquePerTeam: true,
    unlockCondition: { type: 'class_bond', axieClass: 'Plant', bondLevel: 15, label: 'Plant Bond Lv 15' },
    desc: 'Solo. Battle start: +45 Max HP. Turn start: +15 Shield & 2 Leaf; +15% Heal.',
    onBattleStart: (ctx) => {
      ctx.unit.maxHp += 45
      ctx.unit.hp += 45
    },
    onTurnStart: (ctx) => {
      ctx.grantShield(ctx.unit, 15)
      ctx.addStatus(ctx.unit, { id: 'leaf', name: 'Leaf', stacks: 2, kind: 'buff' })
    },
    onCardPlay: (ctx) => {
      if (ctx.card.heal > 0) ctx.healMult *= 1.15
    },
  },
  {
    id: 'jungle-nightmare',
    name: 'Jungle Nightmare',
    cls: 'Plant',
    rarity: 'Mystic',
    uniquePerTeam: true,
    unlockCondition: { type: 'class_bond', axieClass: 'Plant', bondLevel: 30, label: 'Plant Bond Lv 30' },
    desc: 'Solo. When hit, apply 2 Poison & 1 Weak to attacker. Turn end: deal 12 DMG to poisoned enemies.',
    onHit: (ctx) => {
      ctx.addStatus(ctx.attacker, { id: 'poison', name: 'Poison', stacks: 2, kind: 'debuff' })
      ctx.addStatus(ctx.attacker, { id: 'weak', name: 'Weak', stacks: 1, kind: 'debuff' })
    },
    onTurnEnd: (ctx) => {
      for (const e of ctx.enemies) {
        if (e.hp > 0 && getStatusStacks(e, 'poison') > 0) {
          ctx.dealPureDamage(e, 12)
        }
      }
    },
  },
  {
    id: 'healing-pulse',
    name: 'Healing Pulse',
    cls: 'Plant',
    rarity: 'Mystic',
    uniquePerTeam: true,
    unlockCondition: { type: 'class_bond', axieClass: 'Plant', bondLevel: 45, label: 'Plant Bond Lv 45' },
    desc: 'Solo. Heals splash 35% to allies; 1.5x Overheal grants Shield to target and deals DMG to highest-HP enemy.',
    onHeal: (ctx) => {
      if (ctx.healedAmount > 0) {
        const splash = Math.max(1, Math.round(ctx.healedAmount * 0.35))
        for (const a of ctx.allies) {
          if (a.hp > 0 && a.id !== ctx.target.id) {
            ctx.healUnit(a, splash, { fromSplash: true })
          }
        }
      }
    },
    onOverheal: (ctx) => {
      if (ctx.overhealAmount > 0) {
        const val = Math.max(1, Math.round(ctx.overhealAmount * 1.5))
        ctx.grantShield(ctx.target, val)
        const topEnemy = highestHpEnemy(ctx.enemies)
        if (topEnemy) {
          ctx.dealPureDamage(topEnemy, val)
          ctx.log?.(`Healing Pulse: +${val} Shield & ${val} DMG to ${topEnemy.name}!`)
        }
      }
    },
  },

  // ===================== BIRD =====================
  {
    id: 'way-of-bird',
    name: 'Way of Bird',
    cls: 'Bird',
    rarity: 'Common',
    uniquePerTeam: false,
    unlockCondition: { type: 'tower', floor: 9, label: 'Clear Tower F9' },
    desc: 'Bird cards deal +10% DMG.',
    onCardPlay: (ctx) => {
      if (ctx.card.axieClass === 'Bird' && ctx.card.damage > 0) ctx.damageMult *= 1.1
    },
  },
  {
    id: 'energy-guru',
    name: 'Energy Guru',
    cls: 'Bird',
    rarity: 'Rare',
    uniquePerTeam: false,
    unlockCondition: { type: 'tower', floor: 26, label: 'Clear Tower F26' },
    desc: 'Turn start: +1 Energy Fragment. 0-cost cards deal +12 bonus DMG.',
    onTurnStart: (ctx) => ctx.gainFragments(1),
    onCardPlay: (ctx) => {
      if (ctx.card.cost === 0 && ctx.card.damage > 0) ctx.damageBonus += 12
    },
  },
  {
    id: 'feather-descend',
    name: 'Feather Descend',
    cls: 'Bird',
    rarity: 'Mystic',
    uniquePerTeam: true,
    unlockCondition: { type: 'class_bond', axieClass: 'Bird', bondLevel: 30, label: 'Bird Bond Lv 30' },
    desc: 'Solo. Turn start: +2 Feather. Once/turn at 10 Feather: consume 4 Feather & add 3 Feather Daggers (0-cost, 2-hit, Banish) to Hand.',
    onTurnStart: (ctx) => ctx.addStatus(ctx.unit, { id: 'feather', name: 'Feather', stacks: 2, kind: 'buff' }),
  },
  {
    id: 'sacred-feather',
    name: 'Sacred Feather',
    cls: 'Bird',
    rarity: 'Mystic',
    uniquePerTeam: true,
    unlockCondition: { type: 'class_bond', axieClass: 'Bird', bondLevel: 15, label: 'Bird Bond Lv 15' },
    desc: 'Solo. Once per battle, survive lethal DMG at 1 HP, gain +3 Feather & +30 Shield.',
    onHit: (ctx) => {
      if (!ctx.unit.sacredFeatherUsed && ctx.incomingDamage >= ctx.unit.hp + ctx.unit.shield) {
        ctx.unit.sacredFeatherUsed = true
        ctx.lethalPrevented = true
        ctx.unit.hp = Math.max(1, ctx.unit.hp)
        ctx.grantShield(ctx.unit, 30)
        ctx.addStatus(ctx.unit, { id: 'feather', name: 'Feather', stacks: 3, kind: 'buff' })
        ctx.log?.(`🪶 ${ctx.unit.name} triggered SACRED FEATHER! (Survived at 1 HP, +3 Feather)`)
      }
    },
  },
  {
    id: 'sky-harrier',
    name: 'Sky Harrier',
    cls: 'Bird',
    rarity: 'Mystic',
    uniquePerTeam: false,
    unlockCondition: { type: 'class_bond', axieClass: 'Bird', bondLevel: 15, label: 'Bird Bond Lv 15' },
    desc: 'Attacks gain +6% DMG per Feather stack and ignore 15 Shield.',
    onBeforeAttack: (ctx) => {
      const f = getStatusStacks(ctx.unit, 'feather')
      if (f > 0) ctx.damageMult *= 1 + f * 0.06
      ctx.ignoreShield += 15
    },
  },
  {
    id: 'flock-might',
    name: 'Flock Might',
    cls: 'Bird',
    rarity: 'Mystic',
    uniquePerTeam: true,
    unlockCondition: { type: 'class_bond', axieClass: 'Bird', bondLevel: 45, label: 'Bird Bond Lv 45' },
    desc: 'Solo. Odd rounds summon Little Robin+ or Mavis+. Summons +15% DMG per allied summon & +10 HP.',
    onTurnStart: (ctx) => {
      if (ctx.turn % 2 === 1 && ctx.spawnSummon) {
        const pick: SummonId = (ctx.rng?.() ?? Math.random()) < 0.5 ? 'robin' : 'mavis'
        const s = ctx.spawnSummon(pick, 'back')
        if (s) {
          s.maxHp += 10
          s.hp += 10
          ctx.log?.(`Flock Might summoned ${s.name}+!`)
        }
      }
    },
    onSummon: (ctx) => {
      ctx.summon.maxHp += 10
      ctx.summon.hp += 10
    },
    onBeforeAttack: (ctx) => {
      const aliveSummons = ctx.alliedSummons.filter((s) => s.hp > 0).length
      if (aliveSummons > 0) ctx.damageMult *= 1 + aliveSummons * 0.15
    },
  },

  // ===================== BUG =====================
  {
    id: 'way-of-bug',
    name: 'Way of Bug',
    cls: 'Bug',
    rarity: 'Common',
    uniquePerTeam: false,
    unlockCondition: { type: 'tower', floor: 11, label: 'Clear Tower F11' },
    desc: 'Bug cards deal +10% DMG and grant +10% Shield.',
    onCardPlay: (ctx) => {
      if (ctx.card.axieClass === 'Bug') {
        if (ctx.card.damage > 0) ctx.damageMult *= 1.1
        if (ctx.card.shield > 0) ctx.shieldMult *= 1.1
      }
    },
  },
  {
    id: 'blood-beetle',
    name: 'Blood Beetle',
    cls: 'Bug',
    rarity: 'Rare',
    uniquePerTeam: false,
    unlockCondition: { type: 'tower', floor: 28, label: 'Clear Tower F28' },
    desc: 'Attacks apply 1 Bleed and deal +8 DMG per debuff on target.',
    onBeforeAttack: (ctx) => {
      const debuffs = ctx.target.statuses.filter((s) => s.kind === 'debuff' && s.stacks > 0).length
      ctx.damageBonus += debuffs * 8
    },
    onAfterAttack: (ctx) => {
      ctx.addStatus(ctx.target, { id: 'bleed', name: 'Bleed', stacks: 1, kind: 'debuff' })
    },
  },
  {
    id: 'collect-and-protect',
    name: 'Collect & Protect',
    cls: 'Bug',
    rarity: 'Epic',
    uniquePerTeam: true,
    unlockCondition: { type: 'tower', floor: 70, label: 'Clear Tower F70' },
    desc: 'Solo. Odd rounds: +2 Cocoon to all allies & draw 1. Even rounds: +60 Shield.',
    onTurnStart: (ctx) => {
      if (ctx.turn % 2 === 1) {
        for (const a of ctx.allies) {
          if (a.hp > 0) ctx.addStatus(a, { id: 'cocoon', name: 'Cocoon', stacks: 2, kind: 'buff' })
        }
        ctx.drawCards(1)
      } else {
        ctx.grantShield(ctx.unit, 60)
      }
    },
  },
  {
    id: 'leech',
    name: 'Leech',
    cls: 'Bug',
    rarity: 'Mystic',
    uniquePerTeam: true,
    unlockCondition: { type: 'class_bond', axieClass: 'Bug', bondLevel: 15, label: 'Bug Bond Lv 15' },
    desc: 'Solo. Turn start: Steal 10–30 HP from closest enemy +2 Cocoon; >=15 HP +1 Cocoon to allies; >=20 HP +1 Cunning.',
    onTurnStart: (ctx) => {
      const closest = ctx.enemies.find((e) => e.hp > 0)
      if (!closest) return
      const roll = 10 + Math.floor((ctx.rng?.() ?? Math.random()) * 21) // 10..30
      const hasGreedy = ctx.allies.some((a) => a.hp > 0 && a.rune?.id === 'greedy-leech')
      const boost = hasGreedy ? (ctx.unit.rune?.id === 'greedy-leech' ? 1.35 : 1.25) : 1
      const stolen = ctx.dealPureDamage(closest, Math.round(roll * boost))
      ctx.healUnit(ctx.unit, stolen)
      ctx.addStatus(ctx.unit, { id: 'cocoon', name: 'Cocoon', stacks: 2, kind: 'buff' })
      if (stolen >= 15) {
        for (const a of ctx.allies) {
          if (a.hp > 0 && a.id !== ctx.unit.id) {
            ctx.addStatus(a, { id: 'cocoon', name: 'Cocoon', stacks: 1, kind: 'buff' })
          }
        }
      }
      if (stolen >= 20) {
        ctx.addStatus(ctx.unit, { id: 'cunning', name: 'Cunning', stacks: 1, kind: 'buff' })
      }
    },
  },
  {
    id: 'greedy-leech',
    name: 'Greedy Leech',
    cls: 'Bug',
    rarity: 'Mystic',
    uniquePerTeam: true,
    unlockCondition: { type: 'class_bond', axieClass: 'Bug', bondLevel: 30, label: 'Bug Bond Lv 30' },
    desc: 'Solo. Removes Alert from enemies; allied steals gain +25% HP (+35% for self).',
    onTurnStart: (ctx) => {
      for (const e of ctx.enemies) {
        removeStatus(e, 'alert')
      }
    },
    onAfterAttack: (ctx) => {
      if (ctx.damageDealt > 0) {
        ctx.healUnit(ctx.unit, Math.max(1, Math.round(ctx.damageDealt * 0.35)))
      }
    },
  },
  {
    id: 'metamorphosis',
    name: 'Metamorphosis',
    cls: 'Bug',
    rarity: 'Mystic',
    uniquePerTeam: true,
    unlockCondition: { type: 'class_bond', axieClass: 'Bug', bondLevel: 45, label: 'Bug Bond Lv 45' },
    desc: 'Solo. Turn start: +3 Cocoon & deal 8% current Shield per Cocoon to enemies. +3% Shield per Cocoon (+1% if >6).',
    onTurnStart: (ctx) => {
      ctx.addStatus(ctx.unit, { id: 'cocoon', name: 'Cocoon', stacks: 3, kind: 'buff' })
      const coc = getStatusStacks(ctx.unit, 'cocoon')
      const baseShd = Math.max(ctx.unit.shield, coc * 12)
      const dmg = Math.round(baseShd * 0.08 * coc)
      if (dmg > 0) {
        for (const e of ctx.enemies) {
          if (e.hp > 0) ctx.dealPureDamage(e, dmg)
        }
      }
    },
    onCardPlay: (ctx) => {
      if (ctx.card.shield > 0) {
        const coc = getStatusStacks(ctx.unit, 'cocoon')
        const perStack = coc > 6 ? 0.04 : 0.03
        ctx.shieldMult *= 1 + coc * perStack
      }
    },
  },

  // ===================== REPTILE =====================
  {
    id: 'way-of-reptile',
    name: 'Way of Reptile',
    cls: 'Reptile',
    rarity: 'Common',
    uniquePerTeam: false,
    unlockCondition: { type: 'tower', floor: 12, label: 'Clear Tower F12' },
    desc: 'Reptile cards grant +10% Shield and +10% DMG.',
    onCardPlay: (ctx) => {
      if (ctx.card.axieClass === 'Reptile') {
        if (ctx.card.shield > 0) ctx.shieldMult *= 1.1
        if (ctx.card.damage > 0) ctx.damageMult *= 1.1
      }
    },
  },
  {
    id: 'desert-protector',
    name: 'Desert Protector',
    cls: 'Reptile',
    rarity: 'Rare',
    uniquePerTeam: false,
    unlockCondition: { type: 'tower', floor: 32, label: 'Clear Tower F32' },
    desc: 'Turn start: gain 20 Shield (and 1 Taunt on odd rounds).',
    onTurnStart: (ctx) => {
      ctx.grantShield(ctx.unit, 20)
      if (ctx.turn % 2 === 1) {
        ctx.addStatus(ctx.unit, { id: 'taunt', name: 'Taunt', stacks: 1, kind: 'buff' })
      }
    },
  },
  {
    id: 'prehistoric-armor',
    name: 'Prehistoric Armor',
    cls: 'Reptile',
    rarity: 'Epic',
    uniquePerTeam: false,
    unlockCondition: { type: 'tower', floor: 74, label: 'Clear Tower F74' },
    desc: 'Turn start: +2 Spike. Take -15% DMG, reflect 14 DMG, and Spike triggers grant +3 bonus Bloodspike.',
    onTurnStart: (ctx) => ctx.addStatus(ctx.unit, { id: 'spike', name: 'Spike', stacks: 2, kind: 'buff' }),
    onHit: (ctx) => {
      ctx.damageReductionMult *= 0.85
      ctx.reflectedDamage += 14
    },
  },
  {
    id: 'venom-master',
    name: 'Venom Master',
    cls: 'Reptile',
    rarity: 'Mystic',
    uniquePerTeam: true,
    unlockCondition: { type: 'class_bond', axieClass: 'Reptile', bondLevel: 15, label: 'Reptile Bond Lv 15' },
    desc: 'Solo. Attacks apply 2 Poison; Poison ticks deal +50% DMG.',
    onAfterAttack: (ctx) => {
      ctx.addStatus(ctx.target, { id: 'poison', name: 'Poison', stacks: 2, kind: 'debuff' })
    },
  },
  {
    id: 'regenerator',
    name: 'Regenerator',
    cls: 'Reptile',
    rarity: 'Mystic',
    uniquePerTeam: true,
    unlockCondition: { type: 'class_bond', axieClass: 'Reptile', bondLevel: 30, label: 'Reptile Bond Lv 30' },
    desc: 'Solo. Turn end: heal 24 HP & cleanse 1 debuff if shielded, else heal 14 HP.',
    onTurnEnd: (ctx) => {
      if (ctx.unit.shield > 0) {
        ctx.healUnit(ctx.unit, 24)
        ctx.cleanseDebuffs?.(ctx.unit, 1)
      } else {
        ctx.healUnit(ctx.unit, 14)
      }
    },
  },
  {
    id: 'paralyzing-glare',
    name: 'Paralyzing Glare',
    cls: 'Reptile',
    rarity: 'Mystic',
    uniquePerTeam: true,
    unlockCondition: { type: 'class_bond', axieClass: 'Reptile', bondLevel: 45, label: 'Reptile Bond Lv 45' },
    desc: 'Solo. Attackers suffer 1 Weak & 1 Vulnerable; 30% chance to apply Stunned.',
    onHit: (ctx) => {
      ctx.addStatus(ctx.attacker, { id: 'weak', name: 'Weak', stacks: 1, kind: 'debuff' })
      ctx.addStatus(ctx.attacker, { id: 'vulnerable', name: 'Vulnerable', stacks: 1, kind: 'debuff' })
      if ((ctx.rng?.() ?? Math.random()) < 0.3) {
        ctx.addStatus(ctx.attacker, { id: 'stunned', name: 'Stunned', stacks: 1, kind: 'debuff' })
      }
    },
  },

  // ===================== MECH =====================
  {
    id: 'adaptive-program',
    name: 'Adaptive Program',
    cls: 'Mech',
    rarity: 'Common',
    uniquePerTeam: false,
    unlockCondition: { type: 'tower', floor: 13, label: 'Clear Tower F13' },
    desc: 'Turn start: +12 Shield. Attacks deal +8 bonus DMG.',
    onTurnStart: (ctx) => ctx.grantShield(ctx.unit, 12),
    onCardPlay: (ctx) => {
      if (ctx.card.damage > 0) ctx.damageBonus += 8
    },
  },
  {
    id: 'zap-armor',
    name: 'Zap Armor',
    cls: 'Mech',
    rarity: 'Rare',
    uniquePerTeam: false,
    unlockCondition: { type: 'tower', floor: 34, label: 'Clear Tower F34' },
    desc: 'When hit while shielded, reflect 18 pure DMG back to attacker.',
    onHit: (ctx) => {
      if (ctx.unit.shield > 0) ctx.reflectedDamage += 18
    },
  },
  {
    id: 'shield-backup',
    name: 'Shield Backup',
    cls: 'Mech',
    rarity: 'Epic',
    uniquePerTeam: false,
    unlockCondition: { type: 'tower', floor: 78, label: 'Clear Tower F78' },
    desc: 'Turn start: gain +28 Shield (+12 extra on even rounds).',
    onTurnStart: (ctx) => ctx.grantShield(ctx.unit, ctx.turn % 2 === 0 ? 40 : 28),
  },
  {
    id: 'rocket-barrage',
    name: 'Rocket Barrage',
    cls: 'Mech',
    rarity: 'Mystic',
    uniquePerTeam: true,
    unlockCondition: { type: 'class_bond', axieClass: 'Mech', bondLevel: 30, label: 'Mech Bond Lv 30' },
    desc: 'Solo. Turn end: fire rockets dealing 14 DMG per card played (min 20) to front enemy.',
    onTurnEnd: (ctx) => {
      const target = ctx.enemies.find((e) => e.hp > 0)
      if (!target) return
      const dmg = Math.max(20, (ctx.cardsPlayedThisTurn ?? 1) * 14)
      ctx.dealPureDamage(target, dmg)
      ctx.log?.(`Rocket Barrage blasted ${target.name} for ${dmg} DMG!`)
    },
  },
  {
    id: 'last-stand',
    name: 'Last Stand',
    cls: 'Mech',
    rarity: 'Mystic',
    uniquePerTeam: true,
    unlockCondition: { type: 'class_bond', axieClass: 'Mech', bondLevel: 45, label: 'Mech Bond Lv 45' },
    desc: 'Solo. Once per battle, survive lethal DMG at 1 HP, gain 80 Shield & +3 Rage.',
    onHit: (ctx) => {
      if (!ctx.unit.lastStandUsed && ctx.incomingDamage >= ctx.unit.hp + ctx.unit.shield) {
        ctx.unit.lastStandUsed = true
        ctx.lethalPrevented = true
        ctx.unit.hp = Math.max(1, ctx.unit.hp)
        ctx.grantShield(ctx.unit, 80)
        ctx.addStatus(ctx.unit, { id: 'rage', name: 'Rage', stacks: 3, kind: 'buff' })
        ctx.log?.(`⚡ ${ctx.unit.name} triggered LAST STAND! (+80 Shield, +3 Rage)`)
      }
    },
  },

  // ===================== DAWN =====================
  {
    id: 'arcane-protection',
    name: 'Arcane Protection',
    cls: 'Dawn',
    rarity: 'Common',
    uniquePerTeam: false,
    unlockCondition: { type: 'tower', floor: 15, label: 'Clear Tower F15' },
    desc: 'Battle start: +1 Cleanser & +20 Shield. Turn start: +10 Shield.',
    onBattleStart: (ctx) => {
      ctx.addStatus(ctx.unit, { id: 'cleanser', name: 'Cleanser', stacks: 1, kind: 'buff' })
      ctx.grantShield(ctx.unit, 20)
    },
    onTurnStart: (ctx) => ctx.grantShield(ctx.unit, 10),
  },
  {
    id: 'divine-ring',
    name: 'Divine Ring',
    cls: 'Dawn',
    rarity: 'Rare',
    uniquePerTeam: false,
    unlockCondition: { type: 'tower', floor: 42, label: 'Clear Tower F42' },
    desc: 'Turn start: heal lowest-HP ally 16 HP and grant them +14 Shield.',
    onTurnStart: (ctx) => {
      const low = lowestHpAlly(ctx.allies)
      if (low) {
        ctx.healUnit(low, 16)
        ctx.grantShield(low, 14)
      }
    },
  },
  {
    id: 'healing-force',
    name: 'Healing Force',
    cls: 'Dawn',
    rarity: 'Mystic',
    uniquePerTeam: true,
    unlockCondition: { type: 'class_bond', axieClass: 'Dawn', bondLevel: 15, label: 'Dawn Bond Lv 15' },
    desc: 'Solo. Allied summons -25% DMG taken. Turn start: deal 5 DMG/living ally to enemies & heal allies 4 HP/living unit.',
    onSummon: (ctx) => {
      ctx.summon.shield += Math.round(ctx.summon.maxHp * 0.25)
    },
    onTurnStart: (ctx) => {
      const livingAllies =
        ctx.allies.filter((a) => a.hp > 0).length + ctx.alliedSummons.filter((s) => s.hp > 0).length
      const livingAll =
        livingAllies +
        ctx.enemies.filter((e) => e.hp > 0).length +
        ctx.enemySummons.filter((s) => s.hp > 0).length
      const dmg = livingAllies * 5
      const heal = livingAll * 4
      for (const e of ctx.enemies) {
        if (e.hp > 0) ctx.dealPureDamage(e, dmg)
      }
      for (const a of ctx.allies) {
        if (a.hp > 0) ctx.healUnit(a, heal, { fromSplash: true })
      }
    },
  },
  {
    id: 'guardian-angel',
    name: 'Guardian Angel',
    cls: 'Dawn',
    rarity: 'Mystic',
    uniquePerTeam: true,
    unlockCondition: { type: 'class_bond', axieClass: 'Dawn', bondLevel: 30, label: 'Dawn Bond Lv 30' },
    desc: 'Solo. Once per battle, prevent lethal DMG on this Axie (restore to 60 HP, +40 Shield, +1 Cleanser).',
    onHit: (ctx) => {
      if (!ctx.unit.guardianAngelUsed && ctx.incomingDamage >= ctx.unit.hp + ctx.unit.shield) {
        ctx.unit.guardianAngelUsed = true
        ctx.lethalPrevented = true
        ctx.unit.hp = Math.min(ctx.unit.maxHp, Math.max(60, ctx.unit.hp))
        ctx.grantShield(ctx.unit, 40)
        ctx.addStatus(ctx.unit, { id: 'cleanser', name: 'Cleanser', stacks: 1, kind: 'buff' })
        ctx.log?.(`👼 Guardian Angel rescued ${ctx.unit.name}!`)
      }
    },
  },
  {
    id: 'celestial-might',
    name: 'Celestial Might',
    cls: 'Dawn',
    rarity: 'Mystic',
    uniquePerTeam: true,
    unlockCondition: { type: 'class_bond', axieClass: 'Dawn', bondLevel: 45, label: 'Dawn Bond Lv 45' },
    desc: 'Solo. Turn start: +1 Dmg Boost & +1 Energy Fragment; Attacks & Heals +15% on odd rounds.',
    onTurnStart: (ctx) => {
      ctx.addStatus(ctx.unit, { id: 'dmg_boost', name: 'DMG Boost', stacks: 1, kind: 'buff' })
      ctx.gainFragments(1)
    },
    onCardPlay: (ctx) => {
      if (ctx.turn % 2 === 1) {
        if (ctx.card.damage > 0) ctx.damageMult *= 1.15
        if (ctx.card.heal > 0) ctx.healMult *= 1.15
      }
    },
  },

  // ===================== DUSK =====================
  {
    id: 'dark-flame',
    name: 'Dark Flame',
    cls: 'Dusk',
    rarity: 'Rare',
    uniquePerTeam: false,
    unlockCondition: { type: 'tower', floor: 40, label: 'Clear Tower F40' },
    desc: 'Attacks deal +10 pure bonus DMG and apply 1 Fragile.',
    onAfterAttack: (ctx) => {
      ctx.dealPureDamage(ctx.target, 10)
      ctx.addStatus(ctx.target, { id: 'fragile', name: 'Fragile', stacks: 1, kind: 'debuff' })
    },
  },
  {
    id: 'cursed-ritual',
    name: 'Cursed Ritual',
    cls: 'Dusk',
    rarity: 'Rare',
    uniquePerTeam: false,
    unlockCondition: { type: 'tower', floor: 46, label: 'Clear Tower F46' },
    desc: 'Even turns: add 1 Goo Curse to Enemy Discard Pile and gain 14 Shield.',
    onTurnStart: (ctx) => {
      if (ctx.turn % 2 === 0) {
        ctx.addCurseToEnemy?.('goo', 'discard')
        ctx.grantShield(ctx.unit, 14)
      }
    },
  },
  {
    id: 'wicked-ward',
    name: 'Wicked Ward',
    cls: 'Dusk',
    rarity: 'Epic',
    uniquePerTeam: false,
    unlockCondition: { type: 'tower', floor: 82, label: 'Clear Tower F82' },
    desc: 'Battle start: +30 Shield. Attackers suffer 1 Weak & 1 Poison.',
    onBattleStart: (ctx) => ctx.grantShield(ctx.unit, 30),
    onHit: (ctx) => {
      ctx.addStatus(ctx.attacker, { id: 'weak', name: 'Weak', stacks: 1, kind: 'debuff' })
      ctx.addStatus(ctx.attacker, { id: 'poison', name: 'Poison', stacks: 1, kind: 'debuff' })
    },
  },
  {
    id: 'malediction',
    name: 'Malediction',
    cls: 'Dusk',
    rarity: 'Epic',
    uniquePerTeam: false,
    unlockCondition: { type: 'tower', floor: 86, label: 'Clear Tower F86' },
    desc: 'Attacks deal +10% DMG per debuff on target and apply 1 Hex.',
    onBeforeAttack: (ctx) => {
      const debuffs = ctx.target.statuses.filter((s) => s.kind === 'debuff' && s.stacks > 0).length
      if (debuffs > 0) ctx.damageMult *= 1 + debuffs * 0.1
    },
    onAfterAttack: (ctx) => {
      ctx.addStatus(ctx.target, { id: 'hex', name: 'Hex', stacks: 1, kind: 'debuff' })
    },
  },
  {
    id: 'fading-eclipse',
    name: 'Fading Eclipse',
    cls: 'Dusk',
    rarity: 'Mystic',
    uniquePerTeam: true,
    unlockCondition: { type: 'class_bond', axieClass: 'Dusk', bondLevel: 15, label: 'Dusk Bond Lv 15' },
    desc: 'Solo. Odd turns: gain 1 Stealth; deal +18% DMG while Stealthed.',
    onTurnStart: (ctx) => {
      if (ctx.turn % 2 === 1) {
        ctx.addStatus(ctx.unit, { id: 'stealth', name: 'Stealth', stacks: 1, kind: 'buff' })
      }
    },
    onBeforeAttack: (ctx) => {
      if (getStatusStacks(ctx.unit, 'stealth') > 0) ctx.damageMult *= 1.18
    },
  },
  {
    id: 'soul-eater',
    name: 'Soul Eater',
    cls: 'Dusk',
    rarity: 'Mystic',
    uniquePerTeam: true,
    unlockCondition: { type: 'class_bond', axieClass: 'Dusk', bondLevel: 30, label: 'Dusk Bond Lv 30' },
    desc: 'Solo. Heal 15% of attack DMG dealt. On enemy KO: heal all allies 40 HP & +1 Energy.',
    onAfterAttack: (ctx) => {
      if (ctx.damageDealt > 0) {
        ctx.healUnit(ctx.unit, Math.max(1, Math.round(ctx.damageDealt * 0.15)))
      }
      if (ctx.ko) {
        for (const a of ctx.allies) {
          if (a.hp > 0) ctx.healUnit(a, 40, { fromSplash: true })
        }
        ctx.gainEnergy(1)
        ctx.log?.(`Soul Eater feasted! (+40 HP to allies, +1 Energy)`)
      }
    },
  },
  {
    id: 'gloomy-dice',
    name: 'Gloomy Dice',
    cls: 'Dusk',
    rarity: 'Mystic',
    uniquePerTeam: true,
    unlockCondition: { type: 'class_bond', axieClass: 'Dusk', bondLevel: 45, label: 'Dusk Bond Lv 45' },
    desc: 'Solo. Turn start: apply 2 random debuffs (Weak/Vulnerable/Fragile/Poison/Fear) to enemies & gain +20 Shield or +2 Fragments.',
    onTurnStart: (ctx) => {
      const pool: StatusEffect[] = [
        { id: 'weak', name: 'Weak', stacks: 1, kind: 'debuff' },
        { id: 'vulnerable', name: 'Vulnerable', stacks: 1, kind: 'debuff' },
        { id: 'fragile', name: 'Fragile', stacks: 1, kind: 'debuff' },
        { id: 'poison', name: 'Poison', stacks: 2, kind: 'debuff' },
        { id: 'fear', name: 'Fear', stacks: 1, kind: 'debuff' },
      ]
      const aliveEnemies = ctx.enemies.filter((e) => e.hp > 0)
      for (let i = 0; i < 2 && aliveEnemies.length > 0; i++) {
        const t = aliveEnemies[Math.floor((ctx.rng?.() ?? Math.random()) * aliveEnemies.length)]
        const st = pool[Math.floor((ctx.rng?.() ?? Math.random()) * pool.length)]
        ctx.addStatus(t, st)
      }
      if ((ctx.rng?.() ?? Math.random()) < 0.5) {
        ctx.grantShield(ctx.unit, 20)
      } else {
        ctx.gainFragments(2)
      }
    },
  },
]

const LEGACY_RUNE_ALIASES: Record<string, string> = {
  'way-of-neutral': 'thick-shield',
  'blood-pact': 'pure-power',
  savagery: 'glorious-mane',
  'leafy-shield': 'leaf-cloak',
  'thorn-bark': 'jungle-nightmare',
  'overclock-core': 'adaptive-program',
  'radiant-spirit': 'divine-ring',
  'shadow-ward': 'wicked-ward',
  'venom-spores': 'venom-master',
  'dusk-thorns': 'wicked-ward',
  'feather-crest': 'feather-descend',
  'swarm-pact': 'collect-and-protect',
  'venom-fangs': 'venom-master',
}

export function getRuneById(id: string | null | undefined): OriginsRune | undefined {
  if (!id) return undefined
  const direct = RUNES_CATALOG.find((r) => r.id === id)
  if (direct) return direct
  const mapped = LEGACY_RUNE_ALIASES[id]
  return mapped ? RUNES_CATALOG.find((r) => r.id === mapped) : undefined
}

export function sortRunesByRarity(runes: OriginsRune[]): OriginsRune[] {
  return [...runes].sort((a, b) => {
    const rDiff = RUNE_RARITY_ORDER[a.rarity] - RUNE_RARITY_ORDER[b.rarity]
    if (rDiff !== 0) return rDiff
    return a.name.localeCompare(b.name)
  })
}

export function runeHasExecutableHook(rune: OriginsRune): boolean {
  return !!(
    rune.onBattleStart ||
    rune.onTurnStart ||
    rune.onCardPlay ||
    rune.onBeforeAttack ||
    rune.onAfterAttack ||
    rune.onHit ||
    rune.onTakeHit ||
    rune.onHeal ||
    rune.onOverheal ||
    rune.onSummon ||
    rune.onTurnEnd
  )
}
