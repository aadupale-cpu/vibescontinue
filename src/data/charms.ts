import type { AxieClass, AxieUnit, CardDef, CardKeyword, CardStatusApply, StatusEffect, SummonUnit } from '../engine/types'
import type { RuneRarity } from './runes'

export type CharmCardType = 'attack' | 'skill' | 'secret' | 'power' | 'non-multihit' | 'any'

export interface CharmHookContext {
  attacker: AxieUnit
  allies: AxieUnit[]
  enemies: AxieUnit[]
  alliedSummons: SummonUnit[]
  card: CardDef
  target?: AxieUnit
  damageBonus: number
  damageMult: number
  shieldBonus: number
  shieldMult: number
  healBonus: number
  healMult: number
  addStatus: (target: AxieUnit, effect: StatusEffect) => void
  grantShield: (target: AxieUnit, amount: number) => void
  healUnit: (target: AxieUnit, amount: number) => void
  dealPureDamage: (target: AxieUnit, amount: number) => void
  drawCards: (count: number) => void
  gainFragments: (amount: number) => void
  cleanseDebuffs: (target: AxieUnit, count: number) => void
  rng?: () => number
}

export interface OriginsCharm {
  id: string
  name: string
  cls: AxieClass | 'Neutral'
  rarity: RuneRarity
  ppCost: 1 | 2 | 3 | 4 | 5
  cardTypes: CharmCardType
  uniquePerAxie: boolean
  uniquePerTeam: boolean
  desc: string
  modifiers: {
    atkBonus?: number
    shdBonus?: number
    healBonus?: number
    hpBonus?: number
    costDelta?: number
    statMult?: number
    addKeyword?: CardKeyword
    addStatus?: CardStatusApply
  }
  onCardPlay?: (ctx: CharmHookContext) => void
  onHitTarget?: (ctx: CharmHookContext) => void
}

const lowestHpAlly = (allies: AxieUnit[]) =>
  [...allies].filter((a) => a.hp > 0).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0]

export const CHARMS_CATALOG: OriginsCharm[] = [
  // ===================== STAT TIERS I–III (NEUTRAL) =====================
  {
    id: 'charm-power-1',
    name: 'Charm of Power I',
    cls: 'Neutral',
    rarity: 'Common',
    ppCost: 1,
    cardTypes: 'attack',
    uniquePerAxie: false,
    uniquePerTeam: false,
    desc: '+5 Attack DMG.',
    modifiers: { atkBonus: 5 },
    onCardPlay: (ctx) => {
      if (ctx.card.damage > 0) ctx.damageBonus += 5
    },
  },
  {
    id: 'charm-power-2',
    name: 'Charm of Power II',
    cls: 'Neutral',
    rarity: 'Rare',
    ppCost: 2,
    cardTypes: 'attack',
    uniquePerAxie: false,
    uniquePerTeam: false,
    desc: '+9 Attack DMG.',
    modifiers: { atkBonus: 9 },
    onCardPlay: (ctx) => {
      if (ctx.card.damage > 0) ctx.damageBonus += 9
    },
  },
  {
    id: 'charm-power-3',
    name: 'Charm of Power III',
    cls: 'Neutral',
    rarity: 'Epic',
    ppCost: 3,
    cardTypes: 'attack',
    uniquePerAxie: false,
    uniquePerTeam: false,
    desc: '+14 Attack DMG.',
    modifiers: { atkBonus: 14 },
    onCardPlay: (ctx) => {
      if (ctx.card.damage > 0) ctx.damageBonus += 14
    },
  },
  {
    id: 'charm-vitality-1',
    name: 'Charm of Vitality I',
    cls: 'Neutral',
    rarity: 'Common',
    ppCost: 1,
    cardTypes: 'any',
    uniquePerAxie: false,
    uniquePerTeam: false,
    desc: '+15 Max HP & +3 Heal on play.',
    modifiers: { hpBonus: 15, healBonus: 3 },
    onCardPlay: (ctx) => {
      if (ctx.card.heal > 0) ctx.healBonus += 3
    },
  },
  {
    id: 'charm-vitality-2',
    name: 'Charm of Vitality II',
    cls: 'Neutral',
    rarity: 'Rare',
    ppCost: 2,
    cardTypes: 'any',
    uniquePerAxie: false,
    uniquePerTeam: false,
    desc: '+28 Max HP & +6 Heal on play.',
    modifiers: { hpBonus: 28, healBonus: 6 },
    onCardPlay: (ctx) => {
      if (ctx.card.heal > 0) ctx.healBonus += 6
    },
  },
  {
    id: 'charm-vitality-3',
    name: 'Charm of Vitality III',
    cls: 'Neutral',
    rarity: 'Epic',
    ppCost: 3,
    cardTypes: 'any',
    uniquePerAxie: false,
    uniquePerTeam: false,
    desc: '+42 Max HP & +10 Heal on play.',
    modifiers: { hpBonus: 42, healBonus: 10 },
    onCardPlay: (ctx) => {
      if (ctx.card.heal > 0) ctx.healBonus += 10
    },
  },
  {
    id: 'charm-focus-1',
    name: 'Charm of Focus I',
    cls: 'Neutral',
    rarity: 'Common',
    ppCost: 1,
    cardTypes: 'skill',
    uniquePerAxie: false,
    uniquePerTeam: false,
    desc: '+6 Shield.',
    modifiers: { shdBonus: 6 },
    onCardPlay: (ctx) => {
      if (ctx.card.shield > 0) ctx.shieldBonus += 6
    },
  },
  {
    id: 'charm-focus-2',
    name: 'Charm of Focus II',
    cls: 'Neutral',
    rarity: 'Rare',
    ppCost: 2,
    cardTypes: 'skill',
    uniquePerAxie: false,
    uniquePerTeam: false,
    desc: '+11 Shield.',
    modifiers: { shdBonus: 11 },
    onCardPlay: (ctx) => {
      if (ctx.card.shield > 0) ctx.shieldBonus += 11
    },
  },
  {
    id: 'charm-focus-3',
    name: 'Charm of Focus III',
    cls: 'Neutral',
    rarity: 'Epic',
    ppCost: 3,
    cardTypes: 'skill',
    uniquePerAxie: false,
    uniquePerTeam: false,
    desc: '+17 Shield.',
    modifiers: { shdBonus: 17 },
    onCardPlay: (ctx) => {
      if (ctx.card.shield > 0) ctx.shieldBonus += 17
    },
  },
  {
    id: 'charm-endurance-1',
    name: 'Charm of Endurance I',
    cls: 'Neutral',
    rarity: 'Common',
    ppCost: 1,
    cardTypes: 'skill',
    uniquePerAxie: false,
    uniquePerTeam: false,
    desc: '+6 Heal & +6 Max HP.',
    modifiers: { healBonus: 6, hpBonus: 6 },
    onCardPlay: (ctx) => {
      if (ctx.card.heal > 0) ctx.healBonus += 6
    },
  },
  {
    id: 'charm-endurance-2',
    name: 'Charm of Endurance II',
    cls: 'Neutral',
    rarity: 'Rare',
    ppCost: 2,
    cardTypes: 'skill',
    uniquePerAxie: false,
    uniquePerTeam: false,
    desc: '+12 Heal & +12 Max HP.',
    modifiers: { healBonus: 12, hpBonus: 12 },
    onCardPlay: (ctx) => {
      if (ctx.card.heal > 0) ctx.healBonus += 12
    },
  },
  {
    id: 'charm-endurance-3',
    name: 'Charm of Endurance III',
    cls: 'Neutral',
    rarity: 'Epic',
    ppCost: 3,
    cardTypes: 'skill',
    uniquePerAxie: false,
    uniquePerTeam: false,
    desc: '+18 Heal & +18 Max HP.',
    modifiers: { healBonus: 18, hpBonus: 18 },
    onCardPlay: (ctx) => {
      if (ctx.card.heal > 0) ctx.healBonus += 18
    },
  },
  {
    id: 'charm-faith-1',
    name: 'Charm of Faith I',
    cls: 'Neutral',
    rarity: 'Common',
    ppCost: 1,
    cardTypes: 'any',
    uniquePerAxie: false,
    uniquePerTeam: false,
    desc: '+4 DMG / Shield / Heal.',
    modifiers: { atkBonus: 4, shdBonus: 4, healBonus: 4 },
    onCardPlay: (ctx) => {
      if (ctx.card.damage > 0) ctx.damageBonus += 4
      if (ctx.card.shield > 0) ctx.shieldBonus += 4
      if (ctx.card.heal > 0) ctx.healBonus += 4
    },
  },
  {
    id: 'charm-faith-2',
    name: 'Charm of Faith II',
    cls: 'Neutral',
    rarity: 'Rare',
    ppCost: 2,
    cardTypes: 'any',
    uniquePerAxie: false,
    uniquePerTeam: false,
    desc: '+8 DMG / Shield / Heal.',
    modifiers: { atkBonus: 8, shdBonus: 8, healBonus: 8 },
    onCardPlay: (ctx) => {
      if (ctx.card.damage > 0) ctx.damageBonus += 8
      if (ctx.card.shield > 0) ctx.shieldBonus += 8
      if (ctx.card.heal > 0) ctx.healBonus += 8
    },
  },
  {
    id: 'charm-faith-3',
    name: 'Charm of Faith III',
    cls: 'Neutral',
    rarity: 'Epic',
    ppCost: 3,
    cardTypes: 'any',
    uniquePerAxie: false,
    uniquePerTeam: false,
    desc: '+12 DMG / Shield / Heal.',
    modifiers: { atkBonus: 12, shdBonus: 12, healBonus: 12 },
    onCardPlay: (ctx) => {
      if (ctx.card.damage > 0) ctx.damageBonus += 12
      if (ctx.card.shield > 0) ctx.shieldBonus += 12
      if (ctx.card.heal > 0) ctx.healBonus += 12
    },
  },

  // ===================== MECHANICAL / SEASONAL NEUTRAL CHARMS =====================
  {
    id: 'pre-order-tag',
    name: 'Pre Order Tag',
    cls: 'Neutral',
    rarity: 'Epic',
    ppCost: 3,
    cardTypes: 'any',
    uniquePerAxie: true,
    uniquePerTeam: false,
    desc: 'Adds Innate to attached card (drawn on Turn 1).',
    modifiers: { addKeyword: 'Innate' },
    onCardPlay: (ctx) => {
      ctx.grantShield(ctx.attacker, 6)
    },
  },
  {
    id: 'scotch-tape',
    name: 'Scotch Tape',
    cls: 'Neutral',
    rarity: 'Mystic',
    ppCost: 5,
    cardTypes: 'any',
    uniquePerAxie: true,
    uniquePerTeam: false,
    desc: 'Adds Retain to attached card.',
    modifiers: { addKeyword: 'Retain' },
    onCardPlay: (ctx) => {
      ctx.grantShield(ctx.attacker, 8)
    },
  },
  {
    id: 'discount-coupon',
    name: 'Discount Coupon',
    cls: 'Neutral',
    rarity: 'Mystic',
    ppCost: 5,
    cardTypes: 'any',
    uniquePerAxie: true,
    uniquePerTeam: true,
    desc: '-1 Energy cost (min 0), adds Banish.',
    modifiers: { costDelta: -1, addKeyword: 'Banish' },
    onCardPlay: (ctx) => {
      ctx.gainFragments(1)
    },
  },
  {
    id: 'energy-drink-s',
    name: 'Energy Drink S',
    cls: 'Neutral',
    rarity: 'Epic',
    ppCost: 4,
    cardTypes: 'non-multihit',
    uniquePerAxie: true,
    uniquePerTeam: false,
    desc: 'Adds Banish; boosts card base DMG/Shield/Heal by +20%.',
    modifiers: { addKeyword: 'Banish', statMult: 1.2 },
    onCardPlay: (ctx) => {
      ctx.damageMult *= 1.2
      ctx.shieldMult *= 1.2
      ctx.healMult *= 1.2
    },
  },
  {
    id: 'energy-drink-m',
    name: 'Energy Drink M',
    cls: 'Neutral',
    rarity: 'Mystic',
    ppCost: 5,
    cardTypes: 'non-multihit',
    uniquePerAxie: true,
    uniquePerTeam: true,
    desc: 'Adds Banish; boosts card base DMG/Shield/Heal by +35%.',
    modifiers: { addKeyword: 'Banish', statMult: 1.35 },
    onCardPlay: (ctx) => {
      ctx.damageMult *= 1.35
      ctx.shieldMult *= 1.35
      ctx.healMult *= 1.35
    },
  },
  {
    id: 'novice-spell',
    name: 'Novice Spell',
    cls: 'Neutral',
    rarity: 'Rare',
    ppCost: 2,
    cardTypes: 'attack',
    uniquePerAxie: false,
    uniquePerTeam: false,
    desc: '+6 Attack DMG and apply 1 Fragile on hit.',
    modifiers: { atkBonus: 6 },
    onCardPlay: (ctx) => {
      if (ctx.card.damage > 0) ctx.damageBonus += 6
    },
    onHitTarget: (ctx) => {
      if (ctx.target) ctx.addStatus(ctx.target, { id: 'fragile', name: 'Fragile', stacks: 1, kind: 'debuff' })
    },
  },
  {
    id: 'deadly-spell',
    name: 'Deadly Spell',
    cls: 'Neutral',
    rarity: 'Epic',
    ppCost: 4,
    cardTypes: 'attack',
    uniquePerAxie: true,
    uniquePerTeam: false,
    desc: '+12 Attack DMG and apply 1 Bleed & 1 Vulnerable on hit.',
    modifiers: { atkBonus: 12 },
    onCardPlay: (ctx) => {
      if (ctx.card.damage > 0) ctx.damageBonus += 12
    },
    onHitTarget: (ctx) => {
      if (ctx.target) {
        ctx.addStatus(ctx.target, { id: 'bleed', name: 'Bleed', stacks: 1, kind: 'debuff' })
        ctx.addStatus(ctx.target, { id: 'vulnerable', name: 'Vulnerable', stacks: 1, kind: 'debuff' })
      }
    },
  },
  {
    id: 'white-sage',
    name: 'White Sage',
    cls: 'Neutral',
    rarity: 'Rare',
    ppCost: 3,
    cardTypes: 'skill',
    uniquePerAxie: false,
    uniquePerTeam: false,
    desc: 'Grants +1 Cleanser stack on play.',
    modifiers: {},
    onCardPlay: (ctx) => {
      ctx.addStatus(ctx.attacker, { id: 'cleanser', name: 'Cleanser', stacks: 1, kind: 'buff' })
    },
  },
  {
    id: 'black-sage',
    name: 'Black Sage',
    cls: 'Neutral',
    rarity: 'Epic',
    ppCost: 3,
    cardTypes: 'skill',
    uniquePerAxie: true,
    uniquePerTeam: false,
    desc: 'Cleanse 2 debuffs on play and gain +10 Shield.',
    modifiers: { shdBonus: 10 },
    onCardPlay: (ctx) => {
      ctx.cleanseDebuffs(ctx.attacker, 2)
      ctx.grantShield(ctx.attacker, 10)
    },
  },
  {
    id: 'blue-mirror',
    name: 'Blue Mirror',
    cls: 'Neutral',
    rarity: 'Epic',
    ppCost: 4,
    cardTypes: 'skill',
    uniquePerAxie: true,
    uniquePerTeam: false,
    desc: 'Copies 35% of this card’s Shield onto the lowest-HP ally.',
    modifiers: {},
    onCardPlay: (ctx) => {
      if (ctx.card.shield > 0) {
        const low = lowestHpAlly(ctx.allies)
        if (low) ctx.grantShield(low, Math.max(8, Math.round(ctx.card.shield * 0.35)))
      }
    },
  },
  {
    id: 'green-mirror',
    name: 'Green Mirror',
    cls: 'Neutral',
    rarity: 'Epic',
    ppCost: 4,
    cardTypes: 'skill',
    uniquePerAxie: true,
    uniquePerTeam: false,
    desc: 'Copies 35% of this card’s Heal onto the lowest-HP ally.',
    modifiers: {},
    onCardPlay: (ctx) => {
      if (ctx.card.heal > 0) {
        const low = lowestHpAlly(ctx.allies)
        if (low) ctx.healUnit(low, Math.max(8, Math.round(ctx.card.heal * 0.35)))
      }
    },
  },
  {
    id: 'last-gift',
    name: 'Last Gift',
    cls: 'Neutral',
    rarity: 'Rare',
    ppCost: 3,
    cardTypes: 'any',
    uniquePerAxie: true,
    uniquePerTeam: false,
    desc: 'On Banish card or when HP < 45%: gain 24 Shield, heal 18 HP & draw 1.',
    modifiers: {},
    onCardPlay: (ctx) => {
      if (ctx.card.tags.includes('Banish') || ctx.attacker.hp < ctx.attacker.maxHp * 0.45) {
        ctx.grantShield(ctx.attacker, 24)
        ctx.healUnit(ctx.attacker, 18)
        ctx.drawCards(1)
      }
    },
  },
  {
    id: 'rocket-stamp',
    name: 'Rocket Stamp',
    cls: 'Neutral',
    rarity: 'Epic',
    ppCost: 3,
    cardTypes: 'attack',
    uniquePerAxie: true,
    uniquePerTeam: false,
    desc: '+8 Attack DMG & gain +1 Energy Fragment on play.',
    modifiers: { atkBonus: 8 },
    onCardPlay: (ctx) => {
      if (ctx.card.damage > 0) ctx.damageBonus += 8
      ctx.gainFragments(1)
    },
  },
  {
    id: 'earth-stamp',
    name: 'Earth Stamp',
    cls: 'Neutral',
    rarity: 'Epic',
    ppCost: 3,
    cardTypes: 'skill',
    uniquePerAxie: true,
    uniquePerTeam: false,
    desc: '+16 Shield & gain +1 Energy Fragment on play.',
    modifiers: { shdBonus: 16 },
    onCardPlay: (ctx) => {
      ctx.grantShield(ctx.attacker, 16)
      ctx.gainFragments(1)
    },
  },
  {
    id: 'awaken-stamp-l',
    name: 'Awaken Stamp L',
    cls: 'Neutral',
    rarity: 'Mystic',
    ppCost: 4,
    cardTypes: 'any',
    uniquePerAxie: true,
    uniquePerTeam: false,
    desc: '+15% card stats (+25% on Stage 2 / Awakened cards) & +1 Fragment.',
    modifiers: { statMult: 1.15 },
    onCardPlay: (ctx) => {
      const mult = ctx.card.stage === 2 || ctx.attacker.awakened ? 1.25 : 1.15
      ctx.damageMult *= mult
      ctx.shieldMult *= mult
      ctx.healMult *= mult
      ctx.gainFragments(1)
    },
  },
  {
    id: 'wooden-idol',
    name: 'Wooden Idol',
    cls: 'Neutral',
    rarity: 'Epic',
    ppCost: 4,
    cardTypes: 'any',
    uniquePerAxie: true,
    uniquePerTeam: false,
    desc: '+15 Shield & heals all allied summons for +15 HP (+10 Shield per summon).',
    modifiers: { shdBonus: 15 },
    onCardPlay: (ctx) => {
      const sumCnt = ctx.alliedSummons.filter((s) => s.hp > 0).length
      ctx.grantShield(ctx.attacker, 15 + sumCnt * 10)
      for (const s of ctx.alliedSummons) {
        if (s.hp > 0) s.hp = Math.min(s.maxHp, s.hp + 15)
      }
    },
  },
  {
    id: 'energy-crystal',
    name: 'Energy Crystal',
    cls: 'Neutral',
    rarity: 'Rare',
    ppCost: 2,
    cardTypes: 'any',
    uniquePerAxie: true,
    uniquePerTeam: false,
    desc: '+1 starting Energy Burst fragment & +4 Shield on play.',
    modifiers: { shdBonus: 4 },
    onCardPlay: (ctx) => ctx.grantShield(ctx.attacker, 4),
  },
  {
    id: 'tiny-fan-charm',
    name: 'Tiny Fan Charm',
    cls: 'Neutral',
    rarity: 'Epic',
    ppCost: 3,
    cardTypes: 'any',
    uniquePerAxie: true,
    uniquePerTeam: false,
    desc: '+1 extra Energy Burst fragment when played.',
    modifiers: {},
    onCardPlay: (ctx) => ctx.gainFragments(1),
  },

  // ===================== CLASS-SPECIFIC CHARMS (ALL 9 CLASSES) =====================
  // Beast
  {
    id: 'mad-moon-mask',
    name: 'Mad Moon Mask',
    cls: 'Beast',
    rarity: 'Mystic',
    ppCost: 4,
    cardTypes: 'any',
    uniquePerAxie: true,
    uniquePerTeam: false,
    desc: 'Beast. Gain +2 Rage on play (accelerates Fury Form).',
    modifiers: {},
    onCardPlay: (ctx) => {
      ctx.addStatus(ctx.attacker, { id: 'rage', name: 'Rage', stacks: 2, kind: 'buff' })
    },
  },
  {
    id: 'mask-of-frenzy',
    name: 'Mask of Frenzy',
    cls: 'Beast',
    rarity: 'Mystic',
    ppCost: 4,
    cardTypes: 'any',
    uniquePerAxie: true,
    uniquePerTeam: true,
    desc: 'Beast (Solo). Grants +1 Rage to ALL living allies on play.',
    modifiers: {},
    onCardPlay: (ctx) => {
      for (const a of ctx.allies) {
        if (a.hp > 0) ctx.addStatus(a, { id: 'rage', name: 'Rage', stacks: 1, kind: 'buff' })
      }
    },
  },
  {
    id: 'hidden-razor',
    name: 'Hidden Razor',
    cls: 'Beast',
    rarity: 'Epic',
    ppCost: 3,
    cardTypes: 'attack',
    uniquePerAxie: true,
    uniquePerTeam: false,
    desc: 'Beast. Attacks apply 2 Bleed and +6 DMG.',
    modifiers: { atkBonus: 6 },
    onCardPlay: (ctx) => {
      if (ctx.card.damage > 0) ctx.damageBonus += 6
    },
    onHitTarget: (ctx) => {
      if (ctx.target) ctx.addStatus(ctx.target, { id: 'bleed', name: 'Bleed', stacks: 2, kind: 'debuff' })
    },
  },
  {
    id: 'beast-awaken-stamp',
    name: 'Beast Awaken Stamp',
    cls: 'Beast',
    rarity: 'Epic',
    ppCost: 3,
    cardTypes: 'attack',
    uniquePerAxie: true,
    uniquePerTeam: false,
    desc: 'Beast. +12% ATK (+20% if Stage 2) and +1 Rage.',
    modifiers: {},
    onCardPlay: (ctx) => {
      ctx.damageMult *= ctx.card.stage === 2 ? 1.2 : 1.12
      ctx.addStatus(ctx.attacker, { id: 'rage', name: 'Rage', stacks: 1, kind: 'buff' })
    },
  },

  // Aquatic
  {
    id: 'exploding-bombshell',
    name: 'Exploding Bombshell',
    cls: 'Aquatic',
    rarity: 'Mystic',
    ppCost: 4,
    cardTypes: 'any',
    uniquePerAxie: true,
    uniquePerTeam: false,
    desc: 'Aquatic. Grants +2 Bubble on play.',
    modifiers: {},
    onCardPlay: (ctx) => {
      ctx.addStatus(ctx.attacker, { id: 'bubble', name: 'Bubble', stacks: 2, kind: 'buff' })
    },
  },
  {
    id: 'paralyzing-jellyfish',
    name: 'Paralyzing JellyFish',
    cls: 'Aquatic',
    rarity: 'Mystic',
    ppCost: 4,
    cardTypes: 'attack',
    uniquePerAxie: true,
    uniquePerTeam: false,
    desc: 'Aquatic. Attacks apply 1 Weak & 25% chance to Stun.',
    modifiers: {},
    onHitTarget: (ctx) => {
      if (!ctx.target) return
      ctx.addStatus(ctx.target, { id: 'weak', name: 'Weak', stacks: 1, kind: 'debuff' })
      if ((ctx.rng?.() ?? Math.random()) < 0.25) {
        ctx.addStatus(ctx.target, { id: 'stunned', name: 'Stunned', stacks: 1, kind: 'debuff' })
      }
    },
  },
  {
    id: 'aquatic-awaken-stamp',
    name: 'Aquatic Awaken Stamp',
    cls: 'Aquatic',
    rarity: 'Epic',
    ppCost: 3,
    cardTypes: 'any',
    uniquePerAxie: true,
    uniquePerTeam: false,
    desc: 'Aquatic. +12% ATK/Shield (+20% if Stage 2) & +1 Bubble.',
    modifiers: {},
    onCardPlay: (ctx) => {
      const m = ctx.card.stage === 2 ? 1.2 : 1.12
      ctx.damageMult *= m
      ctx.shieldMult *= m
      ctx.addStatus(ctx.attacker, { id: 'bubble', name: 'Bubble', stacks: 1, kind: 'buff' })
    },
  },

  // Plant
  {
    id: 'red-sage',
    name: 'Red Sage',
    cls: 'Plant',
    rarity: 'Epic',
    ppCost: 4,
    cardTypes: 'skill',
    uniquePerAxie: true,
    uniquePerTeam: false,
    desc: 'Plant. +12 Heal, Cleanse 1 debuff & grant +1 Cleanser.',
    modifiers: { healBonus: 12 },
    onCardPlay: (ctx) => {
      ctx.healUnit(ctx.attacker, 12)
      ctx.cleanseDebuffs(ctx.attacker, 1)
      ctx.addStatus(ctx.attacker, { id: 'cleanser', name: 'Cleanser', stacks: 1, kind: 'buff' })
    },
  },
  {
    id: 'leafy-pot',
    name: 'Leafy Pot',
    cls: 'Plant',
    rarity: 'Mystic',
    ppCost: 4,
    cardTypes: 'any',
    uniquePerAxie: true,
    uniquePerTeam: false,
    desc: 'Plant. Grants +2 Leaf & +15% Heal.',
    modifiers: {},
    onCardPlay: (ctx) => {
      ctx.addStatus(ctx.attacker, { id: 'leaf', name: 'Leaf', stacks: 2, kind: 'buff' })
      ctx.healMult *= 1.15
    },
  },
  {
    id: 'plant-awaken-stamp',
    name: 'Plant Awaken Stamp',
    cls: 'Plant',
    rarity: 'Epic',
    ppCost: 3,
    cardTypes: 'any',
    uniquePerAxie: true,
    uniquePerTeam: false,
    desc: 'Plant. +15% Shield/Heal (+25% if Stage 2) & +1 Leaf.',
    modifiers: {},
    onCardPlay: (ctx) => {
      const m = ctx.card.stage === 2 ? 1.25 : 1.15
      ctx.shieldMult *= m
      ctx.healMult *= m
      ctx.addStatus(ctx.attacker, { id: 'leaf', name: 'Leaf', stacks: 1, kind: 'buff' })
    },
  },

  // Bird
  {
    id: 'storm-shuriken',
    name: 'Storm Shuriken',
    cls: 'Bird',
    rarity: 'Epic',
    ppCost: 4,
    cardTypes: 'attack',
    uniquePerAxie: true,
    uniquePerTeam: false,
    desc: 'Bird. Grants +2 Feather & deals 10 bonus DMG to all enemies.',
    modifiers: {},
    onCardPlay: (ctx) => {
      ctx.addStatus(ctx.attacker, { id: 'feather', name: 'Feather', stacks: 2, kind: 'buff' })
      for (const e of ctx.enemies) {
        if (e.hp > 0) ctx.dealPureDamage(e, 10)
      }
    },
  },
  {
    id: 'flamingo-hammer',
    name: 'Flamingo Hammer',
    cls: 'Bird',
    rarity: 'Mystic',
    ppCost: 4,
    cardTypes: 'attack',
    uniquePerAxie: true,
    uniquePerTeam: false,
    desc: 'Bird. +16 Attack DMG & splashes 12 AoE DMG to all enemies.',
    modifiers: { atkBonus: 16 },
    onCardPlay: (ctx) => {
      if (ctx.card.damage > 0) ctx.damageBonus += 16
      for (const e of ctx.enemies) {
        if (e.hp > 0) ctx.dealPureDamage(e, 12)
      }
    },
  },
  {
    id: 'bird-awaken-stamp',
    name: 'Bird Awaken Stamp',
    cls: 'Bird',
    rarity: 'Epic',
    ppCost: 3,
    cardTypes: 'attack',
    uniquePerAxie: true,
    uniquePerTeam: false,
    desc: 'Bird. +14% ATK (+22% if Stage 2) & +1 Feather.',
    modifiers: {},
    onCardPlay: (ctx) => {
      ctx.damageMult *= ctx.card.stage === 2 ? 1.22 : 1.14
      ctx.addStatus(ctx.attacker, { id: 'feather', name: 'Feather', stacks: 1, kind: 'buff' })
    },
  },

  // Bug
  {
    id: 'mantis-dagger',
    name: 'Mantis Dagger',
    cls: 'Bug',
    rarity: 'Rare',
    ppCost: 3,
    cardTypes: 'attack',
    uniquePerAxie: true,
    uniquePerTeam: false,
    desc: 'Bug. Attacks apply 2 Weak and +6 DMG.',
    modifiers: { atkBonus: 6 },
    onCardPlay: (ctx) => {
      if (ctx.card.damage > 0) ctx.damageBonus += 6
    },
    onHitTarget: (ctx) => {
      if (ctx.target) ctx.addStatus(ctx.target, { id: 'weak', name: 'Weak', stacks: 2, kind: 'debuff' })
    },
  },
  {
    id: 'lazy-snail',
    name: 'Lazy Snail',
    cls: 'Bug',
    rarity: 'Rare',
    ppCost: 3,
    cardTypes: 'skill',
    uniquePerAxie: true,
    uniquePerTeam: false,
    desc: 'Bug. +14 Shield & Draw 1 card.',
    modifiers: { shdBonus: 14 },
    onCardPlay: (ctx) => {
      ctx.grantShield(ctx.attacker, 14)
      ctx.drawCards(1)
    },
  },
  {
    id: 'tricksters-card',
    name: "Trickster's Card",
    cls: 'Bug',
    rarity: 'Epic',
    ppCost: 4,
    cardTypes: 'any',
    uniquePerAxie: true,
    uniquePerTeam: false,
    desc: 'Bug. Adds Innate & Draws 1 card on play.',
    modifiers: { addKeyword: 'Innate' },
    onCardPlay: (ctx) => {
      ctx.drawCards(1)
    },
  },
  {
    id: 'secret-cocoon',
    name: 'Secret Cocoon',
    cls: 'Bug',
    rarity: 'Mystic',
    ppCost: 4,
    cardTypes: 'any',
    uniquePerAxie: true,
    uniquePerTeam: false,
    desc: 'Bug. Grants +2 Cocoon & +16 Shield.',
    modifiers: { shdBonus: 16 },
    onCardPlay: (ctx) => {
      ctx.addStatus(ctx.attacker, { id: 'cocoon', name: 'Cocoon', stacks: 2, kind: 'buff' })
      ctx.grantShield(ctx.attacker, 16)
    },
  },

  // Reptile
  {
    id: 'gloves-of-infection',
    name: 'Gloves of Infection',
    cls: 'Reptile',
    rarity: 'Rare',
    ppCost: 3,
    cardTypes: 'attack',
    uniquePerAxie: true,
    uniquePerTeam: false,
    desc: 'Reptile. Attacks apply 2 Poison.',
    modifiers: {},
    onHitTarget: (ctx) => {
      if (ctx.target) ctx.addStatus(ctx.target, { id: 'poison', name: 'Poison', stacks: 2, kind: 'debuff' })
    },
  },
  {
    id: 'vipers-venom',
    name: "Viper's Venom",
    cls: 'Reptile',
    rarity: 'Mystic',
    ppCost: 4,
    cardTypes: 'attack',
    uniquePerAxie: true,
    uniquePerTeam: false,
    desc: 'Reptile. +8 Attack DMG & attacks apply 3 Poison.',
    modifiers: { atkBonus: 8 },
    onCardPlay: (ctx) => {
      if (ctx.card.damage > 0) ctx.damageBonus += 8
    },
    onHitTarget: (ctx) => {
      if (ctx.target) ctx.addStatus(ctx.target, { id: 'poison', name: 'Poison', stacks: 3, kind: 'debuff' })
    },
  },
  {
    id: 'reptile-awaken-stamp',
    name: 'Reptile Awaken Stamp',
    cls: 'Reptile',
    rarity: 'Epic',
    ppCost: 3,
    cardTypes: 'any',
    uniquePerAxie: true,
    uniquePerTeam: false,
    desc: 'Reptile. +14% Shield/ATK (+22% if Stage 2) & +1 Poison on hit.',
    modifiers: {},
    onCardPlay: (ctx) => {
      const m = ctx.card.stage === 2 ? 1.22 : 1.14
      ctx.damageMult *= m
      ctx.shieldMult *= m
    },
    onHitTarget: (ctx) => {
      if (ctx.target) ctx.addStatus(ctx.target, { id: 'poison', name: 'Poison', stacks: 1, kind: 'debuff' })
    },
  },

  // Mech
  {
    id: 'mech-servo',
    name: 'Mech Servo',
    cls: 'Mech',
    rarity: 'Epic',
    ppCost: 3,
    cardTypes: 'attack',
    uniquePerAxie: true,
    uniquePerTeam: false,
    desc: 'Mech. +15% Attack DMG & +10 Shield.',
    modifiers: { shdBonus: 10 },
    onCardPlay: (ctx) => {
      ctx.damageMult *= 1.15
      ctx.grantShield(ctx.attacker, 10)
    },
  },
  {
    id: 'mech-awaken-stamp',
    name: 'Mech Awaken Stamp',
    cls: 'Mech',
    rarity: 'Epic',
    ppCost: 3,
    cardTypes: 'any',
    uniquePerAxie: true,
    uniquePerTeam: false,
    desc: 'Mech. +16 Shield & +1 Energy Fragment.',
    modifiers: { shdBonus: 16 },
    onCardPlay: (ctx) => {
      ctx.grantShield(ctx.attacker, 16)
      ctx.gainFragments(1)
    },
  },

  // Dawn
  {
    id: 'dawn-halo',
    name: 'Dawn Halo',
    cls: 'Dawn',
    rarity: 'Epic',
    ppCost: 3,
    cardTypes: 'skill',
    uniquePerAxie: true,
    uniquePerTeam: false,
    desc: 'Dawn. +14 Heal & +1 Cleanser stack.',
    modifiers: { healBonus: 14 },
    onCardPlay: (ctx) => {
      ctx.healUnit(ctx.attacker, 14)
      ctx.addStatus(ctx.attacker, { id: 'cleanser', name: 'Cleanser', stacks: 1, kind: 'buff' })
    },
  },
  {
    id: 'dawn-awaken-stamp',
    name: 'Dawn Awaken Stamp',
    cls: 'Dawn',
    rarity: 'Epic',
    ppCost: 3,
    cardTypes: 'any',
    uniquePerAxie: true,
    uniquePerTeam: false,
    desc: 'Dawn. +14% Heal/ATK & +1 DMG Boost.',
    modifiers: {},
    onCardPlay: (ctx) => {
      ctx.damageMult *= 1.14
      ctx.healMult *= 1.14
      ctx.addStatus(ctx.attacker, { id: 'dmg_boost', name: 'DMG Boost', stacks: 1, kind: 'buff' })
    },
  },

  // Dusk
  {
    id: 'dusk-sigil',
    name: 'Dusk Sigil',
    cls: 'Dusk',
    rarity: 'Epic',
    ppCost: 3,
    cardTypes: 'attack',
    uniquePerAxie: true,
    uniquePerTeam: false,
    desc: 'Dusk. +12 Attack DMG & applies 1 Vulnerable.',
    modifiers: { atkBonus: 12 },
    onCardPlay: (ctx) => {
      if (ctx.card.damage > 0) ctx.damageBonus += 12
    },
    onHitTarget: (ctx) => {
      if (ctx.target) ctx.addStatus(ctx.target, { id: 'vulnerable', name: 'Vulnerable', stacks: 1, kind: 'debuff' })
    },
  },
  {
    id: 'dusk-awaken-stamp',
    name: 'Dusk Awaken Stamp',
    cls: 'Dusk',
    rarity: 'Epic',
    ppCost: 3,
    cardTypes: 'attack',
    uniquePerAxie: true,
    uniquePerTeam: false,
    desc: 'Dusk. +14% ATK & applies 1 Hex on hit.',
    modifiers: {},
    onCardPlay: (ctx) => {
      ctx.damageMult *= 1.14
    },
    onHitTarget: (ctx) => {
      if (ctx.target) ctx.addStatus(ctx.target, { id: 'hex', name: 'Hex', stacks: 1, kind: 'debuff' })
    },
  },
]

const LEGACY_CHARM_ALIASES: Record<string, string> = {
  'power-spike': 'charm-power-2',
  'sturdy-shell': 'charm-focus-2',
  'mystic-scroll': 'charm-endurance-2',
  'vampiric-fang': 'charm-vitality-2',
  'beast-fang': 'hidden-razor',
  'aqua-pearl': 'exploding-bombshell',
  'plant-sprout': 'leafy-pot',
  'bird-plume': 'storm-shuriken',
  'bug-shell': 'secret-cocoon',
  'reptile-scale': 'gloves-of-infection',
}

export function getCharmById(id: string | null | undefined): OriginsCharm | undefined {
  if (!id) return undefined
  const direct = CHARMS_CATALOG.find((c) => c.id === id)
  if (direct) return direct
  const mapped = LEGACY_CHARM_ALIASES[id]
  return mapped ? CHARMS_CATALOG.find((c) => c.id === mapped) : undefined
}

export function charmHasExecutableHook(charm: OriginsCharm): boolean {
  return !!(charm.onCardPlay || charm.onHitTarget)
}
