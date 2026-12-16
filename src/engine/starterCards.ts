import { buildOriginsCardsForAxie, makeStage2Variant } from './cardsOrigins'
import type {
  AxieClass,
  BattleRuleset,
  CardDef,
  CustomAxieRecord,
  PartSlot,
  PartStagesMap,
} from './types'

function iconUrl(cls: 'aquatic' | 'beast' | 'bird' | 'bug' | 'plant' | 'reptile', slot: PartSlot): string {
  return `/assets/axie-part-icon/${cls}-${slot.toLowerCase()}.png`
}

function card(
  id: string,
  name: string,
  axieClass: AxieClass,
  partSlot: PartSlot,
  artUrl: string,
  opts: Partial<CardDef> & Pick<CardDef, 'cost' | 'description'>,
): CardDef {
  return {
    id,
    name,
    axieClass,
    partSlot,
    artUrl,
    stage: 1,
    damage: 0,
    shield: 0,
    heal: 0,
    vfxId: `${axieClass.toLowerCase()}_cast`,
    targetType: 'enemy',
    hits: 1,
    hitTargetMode: 'single',
    tags: [],
    ...opts,
  }
}

/**
 * Dedicated 6-card Starter Axie kits for all 19 Starter Axies in src/meta/starters.ts.
 * Every card uses verified offline part-icon / part-card artwork from public/asset-manifest.json.
 */
export const STARTER_CARD_KITS: Record<number, CardDef[]> = {
  // 1: Buba (Beast — Rage & Fury)
  1: [
    card('starter-1-eyes', 'Sparky', 'Beast', 'Eyes', iconUrl('beast', 'Eyes'), {
      cost: 1,
      targetType: 'all_allies',
      vfxId: 'beast_cast',
      description: 'Apply +1 Rage to all allied Axies.',
      statusApply: { id: 'rage', name: 'Rage', stacks: 1, kind: 'buff', target: 'self' },
    }),
    card('starter-1-ears', 'Foxy', 'Beast', 'Ears', iconUrl('beast', 'Ears'), {
      cost: 1,
      damage: 45,
      targetType: 'enemy',
      vfxId: 'beast_bite',
      description: 'Deal 45 DMG and gain +2 Rage.',
      statusApply: { id: 'rage', name: 'Rage', stacks: 2, kind: 'buff', target: 'self' },
    }),
    card('starter-1-horn', 'Persimmon', 'Plant', 'Horn', iconUrl('plant', 'Horn'), {
      cost: 1,
      damage: 55,
      targetType: 'enemy',
      vfxId: 'beast_smash',
      description: 'Deal 55 DMG and gain +1 Rage.',
      statusApply: { id: 'rage', name: 'Rage', stacks: 1, kind: 'buff', target: 'self' },
    }),
    card('starter-1-mouth', 'Foxy Bite', 'Beast', 'Mouth', iconUrl('beast', 'Mouth'), {
      cost: 1,
      damage: 50,
      targetType: 'enemy',
      vfxId: 'beast_bite',
      description: 'Deal 50 DMG and gain +2 Rage.',
      statusApply: { id: 'rage', name: 'Rage', stacks: 2, kind: 'buff', target: 'self' },
    }),
    card('starter-1-back', 'Forest Hero', 'Plant', 'Back', iconUrl('plant', 'Back'), {
      cost: 1,
      shield: 35,
      targetType: 'self',
      vfxId: 'plant_cast',
      description: 'Gain 35 Shield. Power: +6 ATK when this Axie attacks.',
      tags: ['Power'],
      powerEffect: { id: 'forest-hero', name: 'Forest Hero', bonusDamage: 6 },
    }),
    card('starter-1-tail', 'Buba Brush', 'Beast', 'Tail', iconUrl('beast', 'Tail'), {
      cost: 2,
      damage: 110,
      targetType: 'enemy',
      vfxId: 'beast_slash',
      tags: ['Retain'],
      furyBonusDamage: 45,
      description: 'Retain. Deal 110 DMG (+45 bonus DMG in Fury Form).',
    }),
  ],

  // 2: Olek (Plant — Leaf & Bulwark)
  2: [
    card('starter-2-eyes', 'Risky Trunk', 'Plant', 'Eyes', iconUrl('plant', 'Eyes'), {
      cost: 1,
      shield: 50,
      targetType: 'all_allies',
      vfxId: 'plant_cast',
      description: 'Grant 50 Shield to all allies.',
    }),
    card('starter-2-ears', 'Hidden Ears', 'Reptile', 'Ears', iconUrl('reptile', 'Ears'), {
      cost: 1,
      shield: 45,
      targetType: 'self',
      vfxId: 'plant_cast',
      tags: ['Retain'],
      bulwarkGrant: 1,
      description: 'Retain. Gain 45 Shield and +1 Bulwark.',
    }),
    card('starter-2-horn', 'Rusty Helm', 'Mech', 'Horn', iconUrl('beast', 'Horn'), {
      cost: 1,
      shield: 65,
      targetType: 'ally',
      vfxId: 'plant_cast',
      description: 'Grant 65 Shield to target ally.',
    }),
    card('starter-2-mouth', 'Beetroot', 'Plant', 'Mouth', iconUrl('plant', 'Mouth'), {
      cost: 1,
      damage: 25,
      hits: 3,
      hitTargetMode: 'randomEnemy',
      targetType: 'enemy',
      vfxId: 'plant_smash',
      description: 'Randomly deal 3 hits of 25 DMG.',
    }),
    card('starter-2-back', 'Succulent', 'Plant', 'Back', iconUrl('plant', 'Back'), {
      cost: 1,
      heal: 45,
      targetType: 'ally',
      vfxId: 'plant_cast',
      description: 'Heal target ally 45 HP and apply +1 Leaf.',
      statusApply: { id: 'leaf', name: 'Leaf', stacks: 1, kind: 'buff', target: 'target' },
    }),
    card('starter-2-tail', 'Sprout', 'Plant', 'Tail', iconUrl('plant', 'Tail'), {
      cost: 1,
      heal: 30,
      targetType: 'all_allies',
      vfxId: 'plant_cast',
      description: 'Heal all allies 30 HP and apply +1 Leaf.',
      statusApply: { id: 'leaf', name: 'Leaf', stacks: 1, kind: 'buff', target: 'self' },
    }),
  ],

  // 3: Puffy (Aquatic — Bubble, Multi-hit & Fragments)
  3: [
    card('starter-3-eyes', 'Baby', 'Aquatic', 'Eyes', iconUrl('aquatic', 'Eyes'), {
      cost: 0,
      shield: 25,
      targetType: 'ally',
      vfxId: 'aquatic_cast',
      gainFragments: 1,
      description: 'Grant 25 Shield to an ally and gain +1 Energy Fragment.',
    }),
    card('starter-3-ears', 'Little Crab', 'Aquatic', 'Ears', iconUrl('aquatic', 'Ears'), {
      cost: 1,
      damage: 30,
      hits: 2,
      hitTargetMode: 'randomEnemy',
      targetType: 'enemy',
      vfxId: 'aquatic_gore',
      description: 'Randomly deal 2 hits of 30 DMG and gain +1 Bubble.',
      statusApply: { id: 'bubble', name: 'Bubble', stacks: 1, kind: 'buff', target: 'self' },
    }),
    card('starter-3-horn', 'Jellytacle', 'Aquatic', 'Horn', iconUrl('aquatic', 'Horn'), {
      cost: 1,
      damage: 30,
      hits: 2,
      hitTargetMode: 'randomEnemy',
      targetType: 'enemy',
      vfxId: 'aquatic_gore',
      description: 'Randomly deal 2 hits of 30 DMG and gain +1 Bubble.',
      statusApply: { id: 'bubble', name: 'Bubble', stacks: 1, kind: 'buff', target: 'self' },
    }),
    card('starter-3-mouth', 'Puff Snipe', 'Beast', 'Mouth', iconUrl('beast', 'Mouth'), {
      cost: 1,
      damage: 65,
      targetType: 'enemy_backdoor',
      vfxId: 'aquatic_projectile',
      tags: ['Ambush'],
      description: 'Ambush. Deal 65 DMG to the furthest enemy.',
    }),
    card('starter-3-back', 'Tiny Dino', 'Reptile', 'Back', iconUrl('reptile', 'Back'), {
      cost: 1,
      shield: 50,
      targetType: 'self',
      vfxId: 'aquatic_cast',
      tags: ['Retain'],
      gainFragments: 1,
      description: 'Retain. Gain 50 Shield and +1 Energy Fragment.',
    }),
    card('starter-3-tail', 'Puff', 'Aquatic', 'Tail', iconUrl('aquatic', 'Tail'), {
      cost: 1,
      damage: 35,
      hits: 2,
      hitTargetMode: 'randomEnemy',
      targetType: 'enemy',
      vfxId: 'aquatic_throw',
      spendRemainingEnergy: true,
      description: 'Spend remaining Energy. Randomly deal 2+ hits of 35 DMG.',
    }),
  ],

  // 5: Tripp (Beast — Nut Cracker)
  5: [
    card('starter-5-eyes', 'Nut Cracker Eyes', 'Beast', 'Eyes', iconUrl('beast', 'Eyes'), {
      cost: 1,
      damage: 55,
      targetType: 'enemy',
      vfxId: 'beast_smash',
      tags: ['Retain'],
      nutScale: true,
      description: 'Retain. Deal 55 DMG (+Nut Cracker bonus).',
    }),
    card('starter-5-ears', 'Nut Cracker Ears', 'Beast', 'Ears', iconUrl('beast', 'Ears'), {
      cost: 1,
      damage: 60,
      targetType: 'enemy',
      vfxId: 'beast_bite',
      nutScale: true,
      description: 'Deal 60 DMG. Nut Cracker cards gain +10 ATK.',
    }),
    card('starter-5-horn', 'Acorn Cap', 'Plant', 'Horn', iconUrl('plant', 'Horn'), {
      cost: 1,
      shield: 45,
      drawCards: 1,
      bulwarkGrant: 1,
      targetType: 'self',
      vfxId: 'plant_cast',
      description: 'Gain 45 Shield, +1 Bulwark, and Draw 1 card.',
    }),
    card('starter-5-mouth', 'Nut Cracker', 'Beast', 'Mouth', '/assets/axie-part-cards/beast-mouth-02.png', {
      cost: 1,
      damage: 65,
      targetType: 'enemy',
      vfxId: 'beast_bite',
      nutScale: true,
      description: 'Deal 65 DMG. Nut Cracker cards gain +10 ATK.',
    }),
    card('starter-5-back', 'Nutdha Statue', 'Dawn', 'Back', iconUrl('bird', 'Back'), {
      cost: 1,
      heal: 50,
      targetType: 'ally',
      vfxId: 'bird_cast',
      nutScale: true,
      description: 'Heal target ally 50 HP (+Nut Cracker bonus).',
    }),
    card('starter-5-tail', 'Nut Cracker Tail', 'Beast', 'Tail', '/assets/axie-part-cards/beast-tail-10.png', {
      cost: 1,
      damage: 65,
      targetType: 'enemy',
      vfxId: 'beast_slash',
      nutScale: true,
      description: 'Deal 65 DMG. Nut Cracker cards gain +10 ATK.',
    }),
  ],

  // 7: Venoki (Reptile — Poison)
  7: [
    card('starter-7-eyes', 'Punky', 'Reptile', 'Eyes', iconUrl('reptile', 'Eyes'), {
      cost: 0,
      damage: 25,
      targetType: 'enemy',
      vfxId: 'reptile_cast',
      tags: ['Innate'],
      statusApply: { id: 'poison', name: 'Poison', stacks: 2, kind: 'debuff', target: 'target' },
      description: 'Innate. Deal 25 DMG and apply 2 Poison.',
    }),
    card('starter-7-ears', 'Venom Nail', 'Reptile', 'Ears', iconUrl('reptile', 'Ears'), {
      cost: 1,
      damage: 45,
      targetType: 'enemy',
      vfxId: 'reptile_slash',
      statusApply: { id: 'poison', name: 'Poison', stacks: 3, kind: 'debuff', target: 'target' },
      description: 'Deal 45 DMG and apply 3 Poison.',
    }),
    card('starter-7-horn', 'Poison Tube', 'Reptile', 'Horn', iconUrl('reptile', 'Horn'), {
      cost: 1,
      damage: 50,
      poisonScale: 2,
      targetType: 'enemy',
      vfxId: 'reptile_projectile',
      description: 'Deal 50 DMG (+2 DMG per Poison on target).',
    }),
    card('starter-7-mouth', 'Chemical Fang', 'Reptile', 'Mouth', iconUrl('reptile', 'Mouth'), {
      cost: 1,
      damage: 45,
      heal: 25,
      targetType: 'enemy',
      vfxId: 'reptile_bite',
      statusApply: { id: 'poison', name: 'Poison', stacks: 2, kind: 'debuff', target: 'target' },
      description: 'Deal 45 DMG, heal 25 HP, and apply 2 Poison.',
    }),
    card('starter-7-back', 'Death Shroom', 'Plant', 'Back', iconUrl('plant', 'Back'), {
      cost: 1,
      shield: 45,
      targetType: 'enemy',
      vfxId: 'plant_cast',
      statusApply: { id: 'poison', name: 'Poison', stacks: 3, kind: 'debuff', target: 'target' },
      description: 'Gain 45 Shield and apply 3 Poison to target enemy.',
    }),
    card('starter-7-tail', 'Centipede', 'Bug', 'Tail', iconUrl('bug', 'Tail'), {
      cost: 1,
      damage: 45,
      targetType: 'enemy',
      vfxId: 'bug_slash',
      statusApply: { id: 'poison', name: 'Poison', stacks: 3, kind: 'debuff', target: 'target' },
      description: 'Deal 45 DMG and apply 3 Poison.',
    }),
  ],

  // 11: Shillin (Bug — Shield Shatter & Fragile)
  11: [
    card('starter-11-eyes', 'Ladybug Goggles', 'Bug', 'Eyes', iconUrl('bug', 'Eyes'), {
      cost: 1,
      shield: 65,
      targetType: 'ally',
      vfxId: 'bug_cast',
      tags: ['Initial'],
      description: 'Initial: Grant 65 Shield to an ally.',
    }),
    card('starter-11-ears', 'Termites', 'Bug', 'Ears', iconUrl('bug', 'Ears'), {
      cost: 1,
      shield: 45,
      targetType: 'ally',
      vfxId: 'bug_cast',
      statusApply: { id: 'taunt', name: 'Taunt', stacks: 2, kind: 'buff', target: 'target' },
      description: 'Grant 45 Shield and +2 Taunt to target ally.',
    }),
    card('starter-11-horn', 'Shocker', 'Mech', 'Horn', iconUrl('beast', 'Horn'), {
      cost: 1,
      damage: 55,
      targetType: 'enemy',
      vfxId: 'bug_smash',
      statusApply: { id: 'fragile', name: 'Fragile', stacks: 2, kind: 'debuff', target: 'target' },
      description: 'Deal 55 DMG and apply 2 Fragile.',
    }),
    card('starter-11-mouth', 'Nose Drill', 'Bug', 'Mouth', iconUrl('bug', 'Mouth'), {
      cost: 1,
      damage: 65,
      targetType: 'enemy',
      vfxId: 'bug_bite',
      description: 'Deal 65 DMG (+50% vs Shielded targets).',
    }),
    card('starter-11-back', 'Paper Wing', 'Bird', 'Back', iconUrl('bird', 'Back'), {
      cost: 0,
      drawCards: 1,
      targetType: 'self',
      vfxId: 'bird_cast',
      tags: ['Banish'],
      description: 'Draw 1 card. Banish.',
    }),
    card('starter-11-tail', 'Shield Shattering', 'Bug', 'Tail', iconUrl('bug', 'Tail'), {
      cost: 1,
      damage: 70,
      targetType: 'enemy',
      vfxId: 'bug_slash',
      tags: ['Retain'],
      description: 'Retain. Deal 70 DMG.',
    }),
  ],

  // 12: Momo (Bird — Multi-Hit & Feather Dagger)
  12: [
    card('starter-12-eyes', 'Concentrate', 'Bird', 'Eyes', iconUrl('bird', 'Eyes'), {
      cost: 0,
      drawCards: 1,
      targetType: 'self',
      vfxId: 'bird_cast',
      tags: ['Innate'],
      statusApply: { id: 'feather', name: 'Feather', stacks: 1, kind: 'buff', target: 'self' },
      description: 'Innate. Gain +1 Feather and Draw 1 card.',
    }),
    card('starter-12-ears', 'Brimstone', 'Bug', 'Ears', iconUrl('bug', 'Ears'), {
      cost: 1,
      damage: 50,
      drawCards: 1,
      targetType: 'enemy',
      vfxId: 'bird_projectile',
      description: 'Deal 50 DMG and Draw 1 card.',
    }),
    card('starter-12-horn', 'Big Sister', 'Bird', 'Horn', iconUrl('bird', 'Horn'), {
      cost: 1,
      damage: 45,
      generateFeatherDaggers: 1,
      targetType: 'enemy',
      vfxId: 'bird_slash',
      description: 'Deal 45 DMG and add 1 Feather Dagger to hand.',
    }),
    card('starter-12-mouth', 'Feathery Dart', 'Bird', 'Mouth', iconUrl('bird', 'Mouth'), {
      cost: 1,
      damage: 22,
      hits: 3,
      hitTargetMode: 'single',
      targetType: 'enemy_backdoor',
      vfxId: 'bird_projectile',
      tags: ['Ambush'],
      description: 'Ambush. Deal 3 hits of 22 DMG.',
    }),
    card('starter-12-back', 'Lil Bro', 'Bird', 'Back', iconUrl('bird', 'Back'), {
      cost: 1,
      damage: 22,
      hits: 3,
      hitTargetMode: 'randomEnemy',
      generateFeatherDaggers: 1,
      targetType: 'enemy',
      vfxId: 'bird_projectile',
      description: 'Randomly deal 3 hits of 22 DMG. Add 1 Feather Dagger.',
    }),
    card('starter-12-tail', 'Death Shower', 'Bird', 'Tail', iconUrl('bird', 'Tail'), {
      cost: 2,
      damage: 24,
      hits: 5,
      hitTargetMode: 'randomEnemy',
      targetType: 'enemy',
      vfxId: 'bird_projectile',
      tags: ['Ambush'],
      description: 'Ambush. Randomly deal 5 hits of 24 DMG.',
    }),
  ],

  // 14: Temujin (Dawn — Fear & Curse Payoff)
  14: [
    card('starter-14-eyes', 'Radiant Darkness', 'Dawn', 'Eyes', iconUrl('bird', 'Eyes'), {
      cost: 1,
      damage: 55,
      targetType: 'enemy',
      vfxId: 'bird_cast',
      statusApply: { id: 'fear', name: 'Fear', stacks: 1, kind: 'debuff', target: 'target' },
      description: 'Deal 55 DMG and apply 1 Fear.',
    }),
    card('starter-14-ears', 'Harmonious Silence', 'Dawn', 'Ears', iconUrl('bird', 'Ears'), {
      cost: 1,
      heal: 55,
      targetType: 'ally',
      vfxId: 'bird_cast',
      description: 'Heal target ally 55 HP.',
    }),
    card('starter-14-horn', 'Small Yak', 'Beast', 'Horn', iconUrl('beast', 'Horn'), {
      cost: 1,
      damage: 65,
      targetType: 'enemy',
      vfxId: 'beast_smash',
      description: 'Deal 65 DMG (+50% vs Fear).',
    }),
    card('starter-14-mouth', 'Shishi', 'Beast', 'Mouth', iconUrl('beast', 'Mouth'), {
      cost: 1,
      damage: 40,
      targetType: 'all_enemies',
      vfxId: 'beast_bite',
      statusApply: { id: 'fear', name: 'Fear', stacks: 2, kind: 'debuff', target: 'target' },
      description: 'Attack all enemies for 40 DMG and apply 2 Fear.',
    }),
    card('starter-14-back', 'White Gourd', 'Dawn', 'Back', iconUrl('bird', 'Back'), {
      cost: 1,
      heal: 45,
      shield: 25,
      targetType: 'ally',
      vfxId: 'bird_cast',
      description: 'Heal ally 45 HP and grant 25 Shield.',
    }),
    card('starter-14-tail', 'Black Gourd', 'Dusk', 'Tail', iconUrl('reptile', 'Tail'), {
      cost: 1,
      damage: 55,
      reverseHealOnEnemy: true,
      targetType: 'enemy',
      vfxId: 'reptile_cast',
      description: 'Deal 55 DMG and apply Reverse Heal pressure.',
    }),
  ],

  // 15: Shufen (Dusk — Weak & Ambush)
  15: [
    card('starter-15-eyes', 'Fulu', 'Dusk', 'Eyes', iconUrl('reptile', 'Eyes'), {
      cost: 0,
      shield: 35,
      targetType: 'ally',
      vfxId: 'reptile_cast',
      tags: ['Innate'],
      description: 'Innate. Grant 35 Shield to an ally.',
    }),
    card('starter-15-ears', 'Maggot Ears', 'Bug', 'Ears', iconUrl('bug', 'Ears'), {
      cost: 1,
      damage: 55,
      targetType: 'enemy',
      vfxId: 'bug_bite',
      statusApply: { id: 'weak', name: 'Weak', stacks: 2, kind: 'debuff', target: 'target' },
      description: 'Deal 55 DMG and apply 2 Weak.',
    }),
    card('starter-15-horn', 'Darksea Jellyfish', 'Aquatic', 'Horn', iconUrl('aquatic', 'Horn'), {
      cost: 1,
      shield: 50,
      targetType: 'ally',
      vfxId: 'aquatic_cast',
      statusApply: { id: 'weak', name: 'Weak', stacks: 2, kind: 'debuff', target: 'target' },
      description: 'Grant 50 Shield to an ally.',
    }),
    card('starter-15-mouth', 'Maggot', 'Bug', 'Mouth', iconUrl('bug', 'Mouth'), {
      cost: 1,
      damage: 60,
      targetType: 'enemy',
      vfxId: 'bug_bite',
      description: 'Deal 60 DMG.',
    }),
    card('starter-15-back', 'Greedy Urn', 'Dusk', 'Back', iconUrl('reptile', 'Back'), {
      cost: 1,
      shield: 45,
      drawCards: 1,
      targetType: 'self',
      vfxId: 'reptile_cast',
      tags: ['Retain'],
      description: 'Retain. Gain 45 Shield and Draw 1 card.',
    }),
    card('starter-15-tail', 'Tadpole', 'Aquatic', 'Tail', '/assets/axie-part-cards/aquatic-tail-06.png', {
      cost: 1,
      damage: 55,
      targetType: 'enemy_backdoor',
      vfxId: 'aquatic_throw',
      tags: ['Ambush', 'Initial'],
      description: 'Ambush. Initial: Deal 55 DMG.',
    }),
  ],

  // 16: Ena (Plant — Leaf & Heal)
  16: [
    card('starter-16-eyes', 'Papi', 'Plant', 'Eyes', iconUrl('plant', 'Eyes'), {
      cost: 1,
      heal: 45,
      targetType: 'ally',
      vfxId: 'plant_cast',
      tags: ['Retain'],
      statusApply: { id: 'leaf', name: 'Leaf', stacks: 2, kind: 'buff', target: 'target' },
      description: 'Retain. Heal ally 45 HP and apply +2 Leaf.',
    }),
    card('starter-16-ears', 'Sakura', 'Plant', 'Ears', iconUrl('plant', 'Ears'), {
      cost: 1,
      heal: 35,
      targetType: 'ally',
      vfxId: 'plant_cast',
      tags: ['Innate', 'Power'],
      powerEffect: { id: 'sakura', name: 'Sakura', turnStartHeal: 12 },
      description: 'Innate. Power: Heal ally 35 HP and +12 HP each turn.',
    }),
    card('starter-16-horn', 'Mandarine', 'Plant', 'Horn', iconUrl('plant', 'Horn'), {
      cost: 1,
      heal: 55,
      reverseHealOnEnemy: true,
      targetType: 'any',
      vfxId: 'plant_cast',
      description: 'Target Ally or Enemy: Heal 55 HP or Reverse Heal DMG.',
    }),
    card('starter-16-mouth', 'Cub', 'Beast', 'Mouth', iconUrl('beast', 'Mouth'), {
      cost: 0,
      shield: 25,
      drawCards: 1,
      targetType: 'self',
      vfxId: 'beast_cast',
      tags: ['Retain'],
      description: 'Retain. Gain 25 Shield and Draw 1 card.',
    }),
    card('starter-16-back', 'Magic Sack', 'Dawn', 'Back', iconUrl('bird', 'Back'), {
      cost: 1,
      shield: 45,
      drawCards: 1,
      targetType: 'self',
      vfxId: 'bird_cast',
      tags: ['Retain'],
      description: 'Retain. Gain 45 Shield and Draw 1 card.',
    }),
    card('starter-16-tail', 'Aegis Talisman', 'Dawn', 'Tail', iconUrl('bird', 'Tail'), {
      cost: 1,
      shield: 50,
      bulwarkGrant: 1,
      targetType: 'ally',
      vfxId: 'bird_cast',
      description: 'Grant 50 Shield and +1 Bulwark to target ally.',
    }),
  ],

  // 17: Pomodoro (Bug — Cleanse, Shield & Bulwark)
  17: [
    card('starter-17-eyes', 'Passion', 'Bird', 'Eyes', iconUrl('bird', 'Eyes'), {
      cost: 0,
      cleanse: 3,
      heal: 25,
      targetType: 'ally',
      vfxId: 'bird_cast',
      description: 'Cleanse 3 debuffs from target ally and heal 25 HP.',
    }),
    card('starter-17-ears', 'Leaf Bug Ears', 'Bug', 'Ears', iconUrl('bug', 'Ears'), {
      cost: 1,
      shield: 50,
      bulwarkGrant: 1,
      targetType: 'ally',
      vfxId: 'bug_cast',
      tags: ['Retain'],
      description: 'Retain. Grant 50 Shield and +1 Bulwark to an ally.',
    }),
    card('starter-17-horn', 'Lost Dream', 'Mech', 'Horn', iconUrl('beast', 'Horn'), {
      cost: 1,
      shield: 55,
      bulwarkGrant: 1,
      targetType: 'ally',
      vfxId: 'bug_cast',
      description: 'Grant 55 Shield and +1 Bulwark to target ally.',
    }),
    card('starter-17-mouth', 'Platypus', 'Beast', 'Mouth', iconUrl('beast', 'Mouth'), {
      cost: 1,
      shield: 45,
      targetType: 'all_allies',
      vfxId: 'beast_cast',
      tags: ['Retain'],
      description: 'Retain. Grant 45 Shield to all allies.',
    }),
    card('starter-17-back', 'Village Hero', 'Mech', 'Back', iconUrl('beast', 'Back'), {
      cost: 1,
      shield: 40,
      targetType: 'self',
      vfxId: 'bug_cast',
      tags: ['Power'],
      powerEffect: { id: 'village-hero', name: 'Village Hero', turnStartShield: 15 },
      description: 'Power: Gain 40 Shield (+15 Shield at turn start).',
    }),
    card('starter-17-tail', 'Leaf Bug', 'Bug', 'Tail', iconUrl('bug', 'Tail'), {
      cost: 1,
      shield: 50,
      bulwarkGrant: 1,
      targetType: 'ally',
      vfxId: 'bug_cast',
      tags: ['Retain'],
      description: 'Retain. Grant 50 Shield and +1 Bulwark to an ally.',
    }),
  ],

  // 18: Machito (Reptile — Bulwark, Taunt & Thorns)
  18: [
    card('starter-18-eyes', 'Scar', 'Reptile', 'Eyes', iconUrl('reptile', 'Eyes'), {
      cost: 0,
      shield: 30,
      drawCards: 1,
      targetType: 'self',
      vfxId: 'reptile_cast',
      tags: ['Initial'],
      description: 'Initial: Gain 30 Shield and Draw 1 card.',
    }),
    card('starter-18-ears', 'Curved Spine', 'Reptile', 'Ears', iconUrl('reptile', 'Ears'), {
      cost: 1,
      shield: 55,
      bulwarkGrant: 1,
      targetType: 'ally',
      vfxId: 'reptile_cast',
      description: 'Grant 55 Shield and +1 Bulwark to an ally.',
    }),
    card('starter-18-horn', 'Bumpy', 'Reptile', 'Horn', '/assets/axie-part-cards/reptile-horn-12.png', {
      cost: 1,
      shield: 65,
      targetType: 'ally',
      vfxId: 'reptile_cast',
      tags: ['Innate'],
      description: 'Innate. Grant 65 Shield to an ally.',
    }),
    card('starter-18-mouth', 'Tiny Dino', 'Reptile', 'Mouth', iconUrl('reptile', 'Mouth'), {
      cost: 1,
      damage: 65,
      targetType: 'enemy',
      vfxId: 'reptile_bite',
      tags: ['Retain'],
      description: 'Retain. Deal 65 DMG.',
    }),
    card('starter-18-back', 'Croc', 'Reptile', 'Back', '/assets/axie-part-cards/reptile-back-12.png', {
      cost: 1,
      shield: 60,
      bulwarkGrant: 1,
      targetType: 'ally',
      vfxId: 'reptile_cast',
      description: 'Grant 60 Shield and +1 Bulwark to an ally.',
    }),
    card('starter-18-tail', 'Maraca', 'Dusk', 'Tail', iconUrl('reptile', 'Tail'), {
      cost: 1,
      shield: 50,
      targetType: 'self',
      vfxId: 'reptile_cast',
      tags: ['Innate'],
      statusApply: { id: 'taunt', name: 'Taunt', stacks: 2, kind: 'buff', target: 'self' },
      description: 'Innate. Gain 50 Shield and +2 Taunt.',
    }),
  ],

  // 19: Hope (Beast — Rage & Heal)
  19: [
    card('starter-19-eyes', 'Sobby', 'Beast', 'Eyes', iconUrl('beast', 'Eyes'), {
      cost: 1,
      damage: 45,
      targetType: 'enemy',
      vfxId: 'beast_cast',
      statusApply: { id: 'rage', name: 'Rage', stacks: 2, kind: 'buff', target: 'self' },
      description: 'Deal 45 DMG and gain +2 Rage.',
    }),
    card('starter-19-ears', 'Innocent Lamb', 'Beast', 'Ears', iconUrl('beast', 'Ears'), {
      cost: 0,
      drawCards: 1,
      targetType: 'self',
      vfxId: 'beast_cast',
      tags: ['Banish'],
      description: 'Draw 1 card. Banish.',
    }),
    card('starter-19-horn', 'Lump', 'Beast', 'Horn', iconUrl('beast', 'Horn'), {
      cost: 1,
      shield: 50,
      bulwarkGrant: 1,
      targetType: 'ally',
      vfxId: 'beast_cast',
      description: 'Grant 50 Shield and +1 Bulwark to an ally.',
    }),
    card('starter-19-mouth', 'Sniffle', 'Beast', 'Mouth', iconUrl('beast', 'Mouth'), {
      cost: 1,
      damage: 55,
      targetType: 'enemy',
      vfxId: 'beast_bite',
      statusApply: { id: 'rage', name: 'Rage', stacks: 2, kind: 'buff', target: 'self' },
      description: 'Deal 55 DMG and gain +2 Rage.',
    }),
    card('starter-19-back', 'Rubber Duckling', 'Bird', 'Back', iconUrl('bird', 'Back'), {
      cost: 1,
      heal: 55,
      targetType: 'ally',
      vfxId: 'bird_cast',
      tags: ['Retain'],
      description: 'Retain. Heal target ally 55 HP.',
    }),
    card('starter-19-tail', 'Mainspring', 'Mech', 'Tail', iconUrl('beast', 'Tail'), {
      cost: 1,
      damage: 32,
      hits: 2,
      hitTargetMode: 'randomEnemy',
      gainFragments: 1,
      targetType: 'enemy',
      vfxId: 'beast_slash',
      tags: ['Retain'],
      description: 'Retain. Randomly deal 2 hits of 32 DMG and gain +1 Fragment.',
    }),
  ],

  // 20: Bard (Plant — Summoner)
  20: [
    card('starter-20-eyes', 'Grand Finale', 'Dusk', 'Eyes', iconUrl('reptile', 'Eyes'), {
      cost: 1,
      damage: 75,
      targetType: 'enemy',
      vfxId: 'plant_smash',
      tags: ['Retain'],
      description: 'Retain. Deal 75 DMG.',
    }),
    card('starter-20-ears', 'Greenwood Rhythm', 'Plant', 'Ears', iconUrl('plant', 'Ears'), {
      cost: 1,
      heal: 30,
      targetType: 'arena',
      vfxId: 'plant_cast',
      summon: { id: 'fruitsloth', slot: 'back' },
      description: 'Summon a Fruit Sloth to Back slot.',
    }),
    card('starter-20-horn', 'Ballad Of The Shore', 'Plant', 'Horn', iconUrl('plant', 'Horn'), {
      cost: 1,
      shield: 30,
      targetType: 'arena',
      vfxId: 'plant_cast',
      summon: { id: 'crab', slot: 'front' },
      description: 'Summon a Hermit Crab to Front slot.',
    }),
    card('starter-20-mouth', 'Buddy Chorus', 'Dawn', 'Mouth', iconUrl('bird', 'Mouth'), {
      cost: 1,
      damage: 32,
      hits: 2,
      hitTargetMode: 'randomEnemy',
      targetType: 'enemy',
      vfxId: 'bird_projectile',
      description: 'Randomly deal 2 hits of 32 DMG.',
    }),
    card('starter-20-back', 'Feather Melody', 'Bird', 'Back', iconUrl('bird', 'Back'), {
      cost: 1,
      damage: 25,
      targetType: 'arena',
      vfxId: 'bird_cast',
      summon: { id: 'sparrow', slot: 'back' },
      description: 'Summon a Sparrow to Back slot.',
    }),
    card('starter-20-tail', 'Tropical Guardian', 'Plant', 'Tail', iconUrl('plant', 'Tail'), {
      cost: 1,
      heal: 35,
      shield: 35,
      targetType: 'all_allies',
      vfxId: 'plant_cast',
      tags: ['Retain'],
      description: 'Retain. Heal 35 HP and grant 35 Shield to all allies.',
    }),
  ],

  // 21: Xia (Beast — Rage & Shield)
  21: [
    card('starter-21-eyes', 'Hard-boiled', 'Reptile', 'Eyes', iconUrl('reptile', 'Eyes'), {
      cost: 1,
      shield: 45,
      targetType: 'self',
      vfxId: 'beast_cast',
      tags: ['Power'],
      powerEffect: { id: 'hard-boiled', name: 'Hard-boiled', bonusDamage: 8 },
      description: 'Power: Gain 45 Shield and +8 Attack DMG.',
    }),
    card('starter-21-ears', 'Belieber', 'Beast', 'Ears', iconUrl('beast', 'Ears'), {
      cost: 1,
      damage: 34,
      hits: 2,
      hitTargetMode: 'single',
      targetType: 'enemy',
      vfxId: 'beast_bite',
      description: 'Deal 2 hits of 34 DMG.',
    }),
    card('starter-21-horn', 'Rocky Skull', 'Beast', 'Horn', iconUrl('beast', 'Horn'), {
      cost: 1,
      damage: 45,
      targetType: 'all_allies',
      vfxId: 'beast_smash',
      statusApply: { id: 'rage', name: 'Rage', stacks: 1, kind: 'buff', target: 'self' },
      description: 'Apply +1 Rage to all allies.',
    }),
    card('starter-21-mouth', 'Hazelnut', 'Plant', 'Mouth', iconUrl('plant', 'Mouth'), {
      cost: 1,
      shield: 50,
      bulwarkGrant: 1,
      targetType: 'ally',
      vfxId: 'plant_cast',
      description: 'Grant 50 Shield and +1 Bulwark to an ally.',
    }),
    card('starter-21-back', 'Pangolin Slayer', 'Beast', 'Back', iconUrl('beast', 'Back'), {
      cost: 1,
      damage: 40,
      shield: 25,
      targetType: 'all_enemies',
      vfxId: 'beast_slash',
      description: 'Attack all enemies for 40 DMG and gain 25 Shield.',
    }),
    card('starter-21-tail', 'Pangolin', 'Beast', 'Tail', iconUrl('beast', 'Tail'), {
      cost: 1,
      damage: 40,
      shield: 25,
      targetType: 'all_enemies',
      vfxId: 'beast_slash',
      description: 'Attack all enemies for 40 DMG and gain 25 Shield.',
    }),
  ],

  // 22: Bing (Beast — Puppy Rage & Heal)
  22: [
    card('starter-22-eyes', 'Puppy Eyes', 'Beast', 'Eyes', iconUrl('beast', 'Eyes'), {
      cost: 1,
      purify: 1,
      targetType: 'ally',
      vfxId: 'beast_cast',
      statusApply: { id: 'rage', name: 'Rage', stacks: 1, kind: 'buff', target: 'target' },
      description: 'Grant +1 Rage to an ally and Purify 1 Curse.',
    }),
    card('starter-22-ears', 'Puppy Ears', 'Beast', 'Ears', iconUrl('beast', 'Ears'), {
      cost: 1,
      heal: 30,
      targetType: 'all_allies',
      vfxId: 'beast_cast',
      description: 'Heal all allies 30 HP.',
    }),
    card('starter-22-horn', 'Toy Ball', 'Beast', 'Horn', iconUrl('beast', 'Horn'), {
      cost: 1,
      damage: 55,
      targetType: 'enemy',
      vfxId: 'beast_smash',
      statusApply: { id: 'taunt', name: 'Taunt', stacks: 2, kind: 'debuff', target: 'target' },
      description: 'Deal 55 DMG and apply 2 Taunt to target enemy.',
    }),
    card('starter-22-mouth', 'Puppy', 'Beast', 'Mouth', iconUrl('beast', 'Mouth'), {
      cost: 1,
      damage: 50,
      targetType: 'enemy',
      vfxId: 'beast_bite',
      statusApply: { id: 'rage', name: 'Rage', stacks: 1, kind: 'buff', target: 'self' },
      description: 'Deal 50 DMG and gain +1 Rage.',
    }),
    card('starter-22-back', 'Cone Shell', 'Plant', 'Back', iconUrl('plant', 'Back'), {
      cost: 1,
      shield: 60,
      targetType: 'ally',
      vfxId: 'plant_cast',
      description: 'Grant 60 Shield to target ally.',
    }),
    card('starter-22-tail', 'Shiba', 'Beast', 'Tail', '/assets/axie-part-cards/beast-tail-06.png', {
      cost: 1,
      damage: 50,
      targetType: 'all_allies',
      vfxId: 'beast_slash',
      statusApply: { id: 'rage', name: 'Rage', stacks: 1, kind: 'buff', target: 'self' },
      description: 'Apply +1 Rage to all allied Axies.',
    }),
  ],

  // 23: Noir (Aquatic — Bubble AoE & Bulwark)
  23: [
    card('starter-23-eyes', 'Cold Fish', 'Aquatic', 'Eyes', iconUrl('aquatic', 'Eyes'), {
      cost: 1,
      shield: 50,
      targetType: 'ally',
      vfxId: 'aquatic_cast',
      tags: ['Innate'],
      description: 'Innate. Grant 50 Shield to target ally.',
    }),
    card('starter-23-ears', 'Gill', 'Aquatic', 'Ears', iconUrl('aquatic', 'Ears'), {
      cost: 1,
      damage: 40,
      targetType: 'all_enemies',
      vfxId: 'aquatic_gore',
      statusApply: { id: 'bubble', name: 'Bubble', stacks: 1, kind: 'buff', target: 'self' },
      description: 'Attack all enemies for 40 DMG and gain +1 Bubble.',
    }),
    card('starter-23-horn', 'Beast Bun', 'Beast', 'Horn', iconUrl('beast', 'Horn'), {
      cost: 1,
      damage: 55,
      targetType: 'enemy_backdoor',
      vfxId: 'beast_smash',
      tags: ['Ambush'],
      statusApply: { id: 'taunt', name: 'Taunt', stacks: 2, kind: 'buff', target: 'self' },
      description: 'Ambush. Deal 55 DMG and gain +2 Taunt.',
    }),
    card('starter-23-mouth', 'Ranchu', 'Aquatic', 'Mouth', iconUrl('aquatic', 'Mouth'), {
      cost: 1,
      damage: 42,
      targetType: 'all_enemies',
      vfxId: 'aquatic_gore',
      statusApply: { id: 'bubble', name: 'Bubble', stacks: 1, kind: 'buff', target: 'self' },
      description: 'Attack all enemies for 42 DMG and gain +1 Bubble.',
    }),
    card('starter-23-back', 'Sponge', 'Aquatic', 'Back', '/assets/axie-part-cards/aquatic-back-08.png', {
      cost: 1,
      shield: 45,
      bulwarkGrant: 1,
      targetType: 'all_allies',
      vfxId: 'aquatic_cast',
      tags: ['Retain'],
      description: 'Retain. Grant 45 Shield to all allies and +1 Bulwark.',
    }),
    card('starter-23-tail', 'Oranda', 'Aquatic', 'Tail', iconUrl('aquatic', 'Tail'), {
      cost: 1,
      shield: 50,
      bulwarkGrant: 1,
      targetType: 'ally',
      vfxId: 'aquatic_cast',
      description: 'Grant 50 Shield and +1 Bulwark to target ally.',
    }),
  ],

  // 24: Rouge (Aquatic — Bubble & Dispel)
  24: [
    card('starter-24-eyes', 'Kind Fish', 'Aquatic', 'Eyes', iconUrl('aquatic', 'Eyes'), {
      cost: 0,
      shield: 25,
      targetType: 'ally',
      vfxId: 'aquatic_cast',
      statusApply: { id: 'bubble', name: 'Bubble', stacks: 1, kind: 'buff', target: 'target' },
      description: 'Grant 25 Shield and +1 Bubble to an ally.',
    }),
    card('starter-24-ears', 'Gill', 'Aquatic', 'Ears', iconUrl('aquatic', 'Ears'), {
      cost: 1,
      damage: 40,
      targetType: 'all_enemies',
      vfxId: 'aquatic_gore',
      statusApply: { id: 'bubble', name: 'Bubble', stacks: 1, kind: 'buff', target: 'self' },
      description: 'Attack all enemies for 40 DMG and gain +1 Bubble.',
    }),
    card('starter-24-horn', 'Lotus', 'Plant', 'Horn', iconUrl('plant', 'Horn'), {
      cost: 1,
      damage: 65,
      targetType: 'enemy',
      vfxId: 'plant_smash',
      description: 'Deal 65 DMG.',
    }),
    card('starter-24-mouth', 'Ranchu', 'Aquatic', 'Mouth', iconUrl('aquatic', 'Mouth'), {
      cost: 1,
      damage: 42,
      targetType: 'all_enemies',
      vfxId: 'aquatic_gore',
      statusApply: { id: 'bubble', name: 'Bubble', stacks: 1, kind: 'buff', target: 'self' },
      description: 'Attack all enemies for 42 DMG and gain +1 Bubble.',
    }),
    card('starter-24-back', 'Sponge', 'Aquatic', 'Back', '/assets/axie-part-cards/aquatic-back-08.png', {
      cost: 1,
      shield: 45,
      bulwarkGrant: 1,
      targetType: 'all_allies',
      vfxId: 'aquatic_cast',
      tags: ['Retain'],
      description: 'Retain. Grant 45 Shield to all allies and +1 Bulwark.',
    }),
    card('starter-24-tail', 'Eye Wing', 'Bug', 'Tail', iconUrl('bug', 'Tail'), {
      cost: 1,
      damage: 50,
      dispelStacks: 3,
      targetType: 'enemy',
      vfxId: 'bug_slash',
      description: 'Deal 50 DMG and Dispel 3 buffs from target.',
    }),
  ],

  // 25: Mít (Plant — Sleep, Meditate & Bulwark)
  25: [
    card('starter-25-eyes', 'Daydreaming', 'Beast', 'Eyes', iconUrl('beast', 'Eyes'), {
      cost: 1,
      heal: 45,
      targetType: 'ally',
      vfxId: 'plant_cast',
      description: 'Heal target ally 45 HP.',
    }),
    card('starter-25-ears', 'Turnip', 'Plant', 'Ears', iconUrl('plant', 'Ears'), {
      cost: 1,
      damage: 28,
      hits: 2,
      hitTargetMode: 'randomEnemy',
      turnipRocketTurns: 2,
      targetType: 'enemy',
      vfxId: 'plant_projectile',
      tags: ['Initial'],
      description: 'Initial: Randomly deal 2 hits of 28 DMG and arm Turnip Rocket.',
    }),
    card('starter-25-horn', 'Dream Eater', 'Dusk', 'Horn', iconUrl('reptile', 'Horn'), {
      cost: 1,
      shield: 45,
      targetType: 'ally',
      vfxId: 'plant_cast',
      tags: ['Innate'],
      statusApply: { id: 'meditate', name: 'Meditate', stacks: 2, kind: 'buff', target: 'target' },
      description: 'Innate. Grant 45 Shield and 2 Meditate to an ally.',
    }),
    card('starter-25-mouth', 'Kidney Bean', 'Plant', 'Mouth', iconUrl('plant', 'Mouth'), {
      cost: 1,
      damage: 50,
      heal: 20,
      targetType: 'enemy',
      vfxId: 'plant_bite',
      description: 'Deal 50 DMG and heal self 20 HP.',
    }),
    card('starter-25-back', 'Meadow Blanket', 'Plant', 'Back', iconUrl('plant', 'Back'), {
      cost: 1,
      damage: 55,
      targetType: 'enemy',
      vfxId: 'plant_smash',
      statusApply: { id: 'sleep', name: 'Sleep', stacks: 1, kind: 'debuff', target: 'target' },
      description: 'Deal 55 DMG and apply 1 Sleep.',
    }),
    card('starter-25-tail', 'Drowsy Moss', 'Plant', 'Tail', iconUrl('plant', 'Tail'), {
      cost: 1,
      shield: 50,
      bulwarkGrant: 1,
      targetType: 'ally',
      vfxId: 'plant_cast',
      description: 'Grant 50 Shield and +1 Bulwark to an ally.',
    }),
  ],
}

export function getStarterCardsForAxie(
  starterAxieId: number,
  ruleset: BattleRuleset = 'origins',
  opts?: {
    partStages?: PartStagesMap
    awakened?: boolean
    morph?: CustomAxieRecord['morph']
    morphs?: CustomAxieRecord['morphs']
  },
): CardDef[] | null {
  const kit = STARTER_CARD_KITS[starterAxieId]
  if (!kit) return null

  if (ruleset === 'classic') {
    const classicSlots = new Set<PartSlot>(['Horn', 'Mouth', 'Back', 'Tail'])
    return kit
      .filter((c) => classicSlots.has(c.partSlot))
      .map((c) => ({
        ...c,
        stage: 1,
        tags: [...c.tags],
      }))
  }

  const activeMorphMap = new Map<PartSlot, NonNullable<CustomAxieRecord['morph']>>()
  if (opts?.morph && opts.morph.battlesLeft > 0) {
    activeMorphMap.set(opts.morph.slot, opts.morph)
  }
  if (Array.isArray(opts?.morphs)) {
    for (const m of opts.morphs) {
      if (m && m.battlesLeft > 0) activeMorphMap.set(m.slot, m)
    }
  }

  const morphedFallback =
    activeMorphMap.size > 0
      ? buildOriginsCardsForAxie(
          kit[0]?.axieClass ?? 'Beast',
          undefined,
          opts?.morph,
          opts?.partStages,
          opts?.morphs,
          opts?.awakened,
        )
      : null

  return kit.map((base, idx) => {
    const morphed = activeMorphMap.get(base.partSlot)
    if (morphed && morphedFallback?.[idx]) {
      return morphedFallback[idx]
    }
    const isStage2 = opts?.partStages?.[base.partSlot] === 2 || !!opts?.awakened
    const cloned: CardDef = {
      ...base,
      tags: [...base.tags],
      ...(base.statusApply ? { statusApply: { ...base.statusApply } } : {}),
      ...(base.powerEffect ? { powerEffect: { ...base.powerEffect } } : {}),
      ...(base.summon ? { summon: { ...base.summon } } : {}),
    }
    return isStage2 ? makeStage2Variant(cloned) : { ...cloned, stage: 1 }
  })
}
