import type { AxieUnit, BattleState, StatusEffect, StatusId, TeamSide } from './types'

export const MAX_RAGE_STACKS = 10
export const BUBBLES_PER_BOMB = 4
export const MAX_FEATHER_STACKS = 10
export const MAX_ORANGE_FEATHER_STACKS = 20
export const MAX_LEAF_STACKS = 5
export const MAX_POISON_STACKS = 30
export const MAX_SPIKE_STACKS = 15
export const MAX_BLOODSPIKE_STACKS = 150
export const SPIKE_DMG_THRESHOLD = 45
export const MAX_BULWARK_STACKS = 10

export const DEBUFF_IDS = new Set<StatusId>([
  'bleed',
  'weak',
  'fragile',
  'vulnerable',
  'heal_block',
  'sleep',
  'fear',
  'poison',
  'stunned',
  'hex',
  'death_mark',
  'doubt',
  'disarmed',
  'silence',
])

export const TURN_DECAY_STATUS_IDS: readonly StatusId[] = [
  'weak',
  'vulnerable',
  'fragile',
  'doubt',
  'heal_block',
  'death_mark',
  'hex',
  'fear',
  'disarmed',
  'silence',
  'taunt',
  'stunned',
  'sleep',
  'meditate',
] as const

export interface StatusMetadataEntry {
  name: string
  iconFile: string
  kind: 'buff' | 'debuff'
  maxStacks?: number
  isTurnBased?: boolean
  undispellable?: boolean
  describe: (stacks: number, unit?: AxieUnit) => string
}

export const STATUS_METADATA: Record<StatusId, StatusMetadataEntry> = {
  rage: {
    name: 'Rage',
    iconFile: 'buff_rage.png',
    kind: 'buff',
    maxStacks: MAX_RAGE_STACKS,
    describe: (s, u) =>
      u?.rune?.id === 'endless-anger'
        ? `+${s * 2} Attack DMG (0 incoming penalty via Endless Anger). At 10: Fury Form.`
        : `+${s} Attack DMG, +${s} DMG taken when hit. At 10 on your turn: Fury Form.`,
  },
  fury: {
    name: 'Fury Form',
    iconFile: 'buff_fury.png',
    kind: 'buff',
    describe: (_s, u) =>
      u?.rune?.id === 'endless-anger'
        ? 'ACTIVE: +65% Attack DMG (+15% Endless Anger). Blocks Rage & Energy Fragments until turn end.'
        : 'ACTIVE: +50% Attack DMG until end of turn. Blocks Rage & Energy Fragments.',
  },
  bubble: {
    name: 'Bubble',
    iconFile: 'buff_bubble.png',
    kind: 'buff',
    maxStacks: BUBBLES_PER_BOMB,
    describe: (s) => `-${s * 3} incoming DMG, +${(s * 1.4).toFixed(1)}% target HP bonus ATK. At 4: converts to Bubble Bomb.`,
  },
  bubble_bomb: {
    name: 'Bubble Bomb',
    iconFile: 'buff_bubble_bomb.png',
    kind: 'buff',
    undispellable: true,
    describe: (s, u) => {
      const per = u?.rune?.id === 'bombshell-maker' ? 35 : 20
      return `Next Attack detonates all bombs for ${s * per} AoE DMG to all enemies.`
    },
  },
  feather: {
    name: 'Feather',
    iconFile: 'buff_feather.png',
    kind: 'buff',
    maxStacks: MAX_FEATHER_STACKS,
    describe: () => 'Allied attacks ramp Orange Feather (+1) on all feathered allies.',
  },
  orange_feather: {
    name: 'Orange Feather',
    iconFile: 'counter_feather_dmg.png',
    kind: 'buff',
    maxStacks: MAX_ORANGE_FEATHER_STACKS,
    undispellable: true,
    describe: (s) => `+${s} bonus Attack DMG on all attacks (resets if Base Feather hits 0).`,
  },
  leaf: {
    name: 'Leaf',
    iconFile: 'buff_leaf.png',
    kind: 'buff',
    maxStacks: MAX_LEAF_STACKS,
    describe: (s) => `Heals +${s * 4} HP at End of Turn without consuming stacks.`,
  },
  poison: {
    name: 'Poison',
    iconFile: 'debuff_poison.png',
    kind: 'debuff',
    maxStacks: MAX_POISON_STACKS,
    describe: (s) => `Deals ${s * 3} Pure HP loss at owner's Turn Start, then decays by 1.`,
  },
  spike: {
    name: 'Spike',
    iconFile: 'buff_spike.png',
    kind: 'buff',
    maxStacks: MAX_SPIKE_STACKS,
    describe: () => 'Every 45 DMG taken consumes 1 Spike → +5 Bloodspike & deals 5 DMG to front enemy.',
  },
  bloodspike: {
    name: 'Bloodspike',
    iconFile: 'buff_bloodspike.png',
    kind: 'buff',
    maxStacks: MAX_BLOODSPIKE_STACKS,
    undispellable: true,
    describe: (s) => `Undispellable. On death, deals ${s} Pure DMG to all living enemies.`,
  },
  bulwark: {
    name: 'Bulwark',
    iconFile: 'buff_bulwark.png',
    kind: 'buff',
    maxStacks: MAX_BULWARK_STACKS,
    describe: (s) => `Before Shields drop at enemy turn end, deals ${s * 5}% of total allied Shield to all enemies (-3 on ally death).`,
  },
  bleed: {
    name: 'Bleed',
    iconFile: 'debuff_bleed.png',
    kind: 'debuff',
    isTurnBased: true,
    describe: () =>
      'Lose 12 HP whenever this Axie plays a card. At end of turn, if this Axie did not lose HP from Bleed, -1 Bleed.',
  },
  weak: {
    name: 'Weak',
    iconFile: 'debuff_weak.png',
    kind: 'debuff',
    isTurnBased: true,
    describe: () => 'Deals -20% Attack DMG and grants -20% Shield.',
  },
  vulnerable: {
    name: 'Vulnerable',
    iconFile: 'debuff_vulnerable.png',
    kind: 'debuff',
    isTurnBased: true,
    describe: () => 'Takes +20% incoming Attack DMG.',
  },
  fragile: {
    name: 'Fragile',
    iconFile: 'debuff_fragile.png',
    kind: 'debuff',
    isTurnBased: true,
    describe: () => 'Gains -40% Shield from cards.',
  },
  doubt: {
    name: 'Doubt',
    iconFile: 'debuff_doubt.png',
    kind: 'debuff',
    isTurnBased: true,
    describe: () => 'Receives -20% Healing.',
  },
  heal_block: {
    name: 'Heal Block',
    iconFile: 'debuff_heal_block.png',
    kind: 'debuff',
    isTurnBased: true,
    describe: () => 'Cannot be healed.',
  },
  sleep: {
    name: 'Sleep',
    iconFile: 'debuff_sleep.png',
    kind: 'debuff',
    isTurnBased: true,
    describe: () => 'Cannot play cards; wakes immediately when hit.',
  },
  stunned: {
    name: 'Stun',
    iconFile: 'debuff_stunned.png',
    kind: 'debuff',
    isTurnBased: true,
    describe: () => 'Cannot play cards until Stun wears off.',
  },
  fear: {
    name: 'Fear',
    iconFile: 'debuff_fear.png',
    kind: 'debuff',
    maxStacks: 6,
    isTurnBased: true,
    describe: () =>
      '-20% Attack DMG. Whenever this Axie plays a card, shuffle 1 Confused into Draw Pile, then -1 Fear.',
  },
  hex: {
    name: 'Hex',
    iconFile: 'debuff_hex.png',
    kind: 'debuff',
    isTurnBased: true,
    describe: () => 'Whenever this Axie plays a non-Attack card, shuffle 1 Confused into Draw Pile.',
  },
  death_mark: {
    name: 'Death Mark',
    iconFile: 'debuff_death_mark.png',
    kind: 'debuff',
    isTurnBased: true,
    describe: () => 'Takes +13 bonus DMG per Energy spent by enemy Attacks.',
  },
  disarmed: {
    name: 'Disarmed',
    iconFile: 'debuff_disarmed.png',
    kind: 'debuff',
    isTurnBased: true,
    describe: () => 'Cannot play Attack cards.',
  },
  silence: {
    name: 'Silence',
    iconFile: 'debuff_silence.png',
    kind: 'debuff',
    isTurnBased: true,
    describe: () => 'Cannot play Skill or Power cards.',
  },
  taunt: {
    name: 'Taunt',
    iconFile: 'neutral_taunt.png',
    kind: 'buff',
    isTurnBased: true,
    describe: () => 'Forces enemy single-target Attacks onto this Axie.',
  },
  stealth: {
    name: 'Stealth',
    iconFile: 'buff_stealth.png',
    kind: 'buff',
    describe: () => 'Cannot be targeted while non-Stealthed allies live; breaks on card play.',
  },
  cocoon: {
    name: 'Cocoon',
    iconFile: 'buff_cocoon.png',
    kind: 'buff',
    describe: (s) => `+${s * 4} bonus Shield gained on Shield cards.`,
  },
  cunning: {
    name: 'Cunning',
    iconFile: 'buff_cunning.png',
    kind: 'buff',
    describe: (s) => `Boosts Cunning & Bloodlust Attack synergies (+${s * 4}% with Bloodlust).`,
  },
  cleanser: {
    name: 'Cleanser',
    iconFile: 'buff_cleanser.png',
    kind: 'buff',
    describe: (s) => `Intercepts and blocks the next ${s} incoming debuff(s).`,
  },
  alert: {
    name: 'Alert',
    iconFile: 'buff_alert.png',
    kind: 'buff',
    describe: () => 'Guards against Ambush & fragment steal triggers.',
  },
  dmg_boost: {
    name: 'DMG Boost',
    iconFile: 'buff_dmg_boost.png',
    kind: 'buff',
    describe: () => '+15% DMG on next Attack.',
  },
  healing_boost: {
    name: 'Healing Boost',
    iconFile: 'buff_healing_boost.png',
    kind: 'buff',
    describe: () => '+15% Healing received.',
  },
  shield_boost: {
    name: 'Shield Boost',
    iconFile: 'buff_shield_boost.png',
    kind: 'buff',
    describe: () => '+15% Shield gained.',
  },
  meditate: {
    name: 'Meditate',
    iconFile: 'buff_meditate.png',
    kind: 'buff',
    isTurnBased: true,
    describe: () => 'Wakes when hit for +3 Rage; if untouched until turn end, Cleanse 1 & +1 Energy.',
  },
  silence_whisper: {
    name: 'Silence Whisper',
    iconFile: 'buff_cleanser.png',
    kind: 'buff',
    maxStacks: 10,
    describe: (s) => `Negates ${s} incoming debuff / Death Mark / Poison / Bleed HP loss tick(s).`,
  },
  cuckoo: {
    name: 'Cuckoo',
    iconFile: 'buff_feather.png',
    kind: 'buff',
    maxStacks: 5,
    describe: (s) => `Consumes 1 stack to block incoming Sleep (${s} left).`,
  },
  good_luck: {
    name: 'Good Luck',
    iconFile: 'buff_cleanser.png',
    kind: 'buff',
    maxStacks: 5,
    describe: () => 'Favors beneficial random outcomes & triggers.',
  },
  turnip_rocket: {
    name: 'Turnip Rocket',
    iconFile: 'turnip_rocket.png',
    kind: 'buff',
    isTurnBased: true,
    describe: (s, u) =>
      `End of turn (${s}t left): fires a rocket at a random enemy (Summons first) for ${u?.turnipRocket?.dmg ?? 30} DMG.`,
  },
}

export function getStatusStacks(unit: AxieUnit, id: StatusId): number {
  return unit.statuses.find((s) => s.id === id)?.stacks ?? 0
}

export function isInFuryForm(unit: AxieUnit): boolean {
  return !!unit.furyActive || getStatusStacks(unit, 'fury') > 0
}

export function hasEndlessAnger(unit: AxieUnit): boolean {
  return unit.rune?.id === 'endless-anger'
}

export function removeStatus(unit: AxieUnit, id: StatusId): void {
  unit.statuses = unit.statuses.filter((s) => s.id !== id)
  if (id === 'fury') unit.furyActive = false
  if (id === 'feather') {
    // Official rule: if Base Feather ever reaches 0, immediately reset Orange Feather to 0
    unit.statuses = unit.statuses.filter((s) => s.id !== 'orange_feather')
  }
}

export function decayStatus(unit: AxieUnit, id: StatusId, amount = 1): void {
  const existing = unit.statuses.find((s) => s.id === id)
  if (!existing) return
  existing.stacks -= amount
  if (existing.stacks <= 0) {
    removeStatus(unit, id)
  }
}

export function addBubble(unit: AxieUnit, amount: number): { bombsCreated: number; remainderBubbles: number } {
  if (unit.hp <= 0 || amount <= 0) {
    return { bombsCreated: 0, remainderBubbles: getStatusStacks(unit, 'bubble') }
  }
  const cur = getStatusStacks(unit, 'bubble')
  let total = cur + amount
  let bombsCreated = 0
  while (total >= BUBBLES_PER_BOMB) {
    total -= BUBBLES_PER_BOMB
    bombsCreated += 1
  }
  if (total > 0) {
    const existing = unit.statuses.find((s) => s.id === 'bubble')
    if (existing) existing.stacks = total
    else unit.statuses.push({ id: 'bubble', name: 'Bubble', stacks: total, kind: 'buff' })
  } else {
    removeStatus(unit, 'bubble')
  }
  if (bombsCreated > 0) {
    const existingBomb = unit.statuses.find((s) => s.id === 'bubble_bomb')
    if (existingBomb) existingBomb.stacks += bombsCreated
    else unit.statuses.push({ id: 'bubble_bomb', name: 'Bubble Bomb', stacks: bombsCreated, kind: 'buff' })
  }
  return { bombsCreated, remainderBubbles: total }
}

export function addRage(unit: AxieUnit, amount: number): boolean {
  if (unit.hp <= 0 || amount <= 0) return false
  if (isInFuryForm(unit)) return false
  const existing = unit.statuses.find((s) => s.id === 'rage')
  if (existing) {
    existing.stacks = Math.min(MAX_RAGE_STACKS, existing.stacks + amount)
  } else {
    unit.statuses.push({
      id: 'rage',
      name: 'Rage',
      stacks: Math.min(MAX_RAGE_STACKS, amount),
      kind: 'buff',
    })
  }
  return true
}

export function addUnitStatus(
  unit: AxieUnit,
  effect: StatusEffect,
): {
  applied: boolean
  blockedByFury?: boolean
  blockedByCleanser?: boolean
  blockedByCuckoo?: boolean
  bombsCreated?: number
} {
  if (unit.hp <= 0 || effect.stacks <= 0) return { applied: false }

  if (effect.id === 'rage') {
    const ok = addRage(unit, effect.stacks)
    return ok ? { applied: true } : { applied: false, blockedByFury: true }
  }

  if (effect.id === 'bubble') {
    const res = addBubble(unit, effect.stacks)
    return { applied: true, bombsCreated: res.bombsCreated }
  }

  // Orange Feather cannot exist without Base Feather > 0
  if (effect.id === 'orange_feather' && getStatusStacks(unit, 'feather') <= 0) {
    return { applied: false }
  }

  // Cuckoo blocks Sleep 1:1 BEFORE Cleanser
  if (effect.id === 'sleep') {
    const cuckoo = getStatusStacks(unit, 'cuckoo')
    if (cuckoo > 0) {
      decayStatus(unit, 'cuckoo', 1)
      return { applied: false, blockedByCuckoo: true }
    }
  }

  // Cleanser intercepts incoming debuffs 1:1 BEFORE applying
  if (effect.kind === 'debuff' || DEBUFF_IDS.has(effect.id)) {
    const cleanser = getStatusStacks(unit, 'cleanser')
    if (cleanser > 0) {
      decayStatus(unit, 'cleanser', 1)
      return { applied: false, blockedByCleanser: true }
    }
  }

  const meta = STATUS_METADATA[effect.id]
  const cap = meta?.maxStacks
  const undispellable = effect.undispellable ?? meta?.undispellable
  const existing = unit.statuses.find((s) => s.id === effect.id)
  if (existing) {
    existing.stacks += effect.stacks
    if (cap !== undefined) existing.stacks = Math.min(cap, existing.stacks)
    if (undispellable) existing.undispellable = true
  } else {
    const stacks = cap !== undefined ? Math.min(cap, effect.stacks) : effect.stacks
    unit.statuses.push({
      ...effect,
      name: meta?.name ?? effect.name,
      stacks,
      ...(undispellable ? { undispellable: true } : {}),
    })
  }

  if (effect.id === 'fury') {
    unit.furyActive = true
  }
  return { applied: true }
}

export function getRageAttackBonus(unit: AxieUnit): number {
  const stacks = getStatusStacks(unit, 'rage')
  if (stacks <= 0) return 0
  return stacks * (hasEndlessAnger(unit) ? 2 : 1)
}

export function getRageIncomingPenalty(defender: AxieUnit): number {
  if (hasEndlessAnger(defender)) return 0
  return getStatusStacks(defender, 'rage')
}

export function getFuryDamageMultiplier(attacker: AxieUnit): number {
  if (!isInFuryForm(attacker)) return 1
  return hasEndlessAnger(attacker) ? 1.65 : 1.5
}

export function getBubbleIncomingReduction(defender: AxieUnit): number {
  return getStatusStacks(defender, 'bubble') * 3
}

export function getBubbleBonusAttackDamage(
  attacker: AxieUnit,
  target: AxieUnit,
  isAoeOrMultihit: boolean,
): number {
  const bubbles = getStatusStacks(attacker, 'bubble')
  if (bubbles <= 0 || target.hp <= 0) return 0
  const pctPerBubble = isAoeOrMultihit ? 0.007 : 0.014
  return Math.max(1, Math.round(target.hp * pctPerBubble * bubbles))
}

export function detonateBubbleBombs(
  attacker: AxieUnit,
  enemiesAlive: AxieUnit[],
): { bombsConsumed: number; dmgPerEnemy: number; totalDealt: number; damagedEnemies: Array<{ unit: AxieUnit; dealt: number }> } {
  const bombs = getStatusStacks(attacker, 'bubble_bomb')
  if (bombs <= 0) return { bombsConsumed: 0, dmgPerEnemy: 0, totalDealt: 0, damagedEnemies: [] }
  removeStatus(attacker, 'bubble_bomb')
  const perBomb = attacker.rune?.id === 'bombshell-maker' ? 35 : 20
  const dmgPerEnemy = bombs * perBomb
  let totalDealt = 0
  const damagedEnemies: Array<{ unit: AxieUnit; dealt: number }> = []
  for (const enemy of enemiesAlive) {
    if (enemy.hp <= 0) continue
    const blocked = Math.min(enemy.shield, dmgPerEnemy)
    enemy.shield = Math.max(0, enemy.shield - blocked)
    const dealt = Math.max(0, dmgPerEnemy - blocked)
    enemy.hp = Math.max(0, enemy.hp - dealt)
    totalDealt += dealt
    damagedEnemies.push({ unit: enemy, dealt })
  }
  return { bombsConsumed: bombs, dmgPerEnemy, totalDealt, damagedEnemies }
}

/**
 * Two-Type Feather System:
 * Whenever ANY allied Axie with Base Feather > 0 plays an Attack / deals an attack hit,
 * increment Orange Feather (+1, max 20) on EVERY living allied Axie with Base Feather > 0.
 */
export function rampOrangeFeatherOnAlliedAttack(attacker: AxieUnit, allies: AxieUnit[]): number {
  if (getStatusStacks(attacker, 'feather') <= 0) return 0
  let ramped = 0
  for (const ally of allies) {
    if (ally.hp <= 0) continue
    if (getStatusStacks(ally, 'feather') <= 0) continue
    const curOrange = getStatusStacks(ally, 'orange_feather')
    if (curOrange < MAX_ORANGE_FEATHER_STACKS) {
      addUnitStatus(ally, {
        id: 'orange_feather',
        name: 'Orange Feather',
        stacks: 1,
        kind: 'buff',
      })
      ramped += 1
    }
  }
  return ramped
}

export function tryTriggerFeatherDescend(
  unit: AxieUnit,
  addFeatherDaggerToHand: () => void,
): boolean {
  if (unit.hp <= 0 || unit.rune?.id !== 'feather-descend') return false
  if (unit.featherDescendUsedThisTurn) return false
  if (getStatusStacks(unit, 'feather') < MAX_FEATHER_STACKS) return false
  decayStatus(unit, 'feather', 4)
  unit.featherDescendUsedThisTurn = true
  for (let i = 0; i < 3; i++) {
    addFeatherDaggerToHand()
  }
  return true
}

export function processSpikeOnDamage(
  defender: AxieUnit,
  damageOrHpLoss: number,
  enemiesAlive: AxieUnit[],
): { triggers: number; bloodspikeAdded: number; frontDamageDealt: number; frontTargetId?: string } {
  if (damageOrHpLoss <= 0 || getStatusStacks(defender, 'spike') <= 0) {
    return { triggers: 0, bloodspikeAdded: 0, frontDamageDealt: 0 }
  }
  defender.spikeDmgAccumulator = (defender.spikeDmgAccumulator ?? 0) + damageOrHpLoss
  let triggers = 0
  let bloodspikeAdded = 0
  let frontDamageDealt = 0
  let frontTargetId: string | undefined

  while (defender.spikeDmgAccumulator >= SPIKE_DMG_THRESHOLD && getStatusStacks(defender, 'spike') > 0) {
    defender.spikeDmgAccumulator -= SPIKE_DMG_THRESHOLD
    decayStatus(defender, 'spike', 1)
    triggers += 1

    const bsGain = 5 + (defender.rune?.id === 'prehistoric-armor' ? 3 : 0)
    const beforeBs = getStatusStacks(defender, 'bloodspike')
    addUnitStatus(defender, {
      id: 'bloodspike',
      name: 'Bloodspike',
      stacks: bsGain,
      kind: 'buff',
      undispellable: true,
    })
    bloodspikeAdded += getStatusStacks(defender, 'bloodspike') - beforeBs

    const frontEnemy = enemiesAlive.find((e) => e.hp > 0)
    if (frontEnemy) {
      frontTargetId = frontEnemy.id
      const blk = Math.min(frontEnemy.shield, 5)
      frontEnemy.shield = Math.max(0, frontEnemy.shield - blk)
      const dealt = Math.max(0, 5 - blk)
      frontEnemy.hp = Math.max(0, frontEnemy.hp - dealt)
      frontDamageDealt += dealt
    }
  }

  return { triggers, bloodspikeAdded, frontDamageDealt, frontTargetId }
}

export function triggerBloodspikeOnDeath(
  deadUnit: AxieUnit,
  enemiesAlive: AxieUnit[],
): { damageDealt: number; bloodspikeAmount: number } {
  const bs = getStatusStacks(deadUnit, 'bloodspike')
  if (bs <= 0) return { damageDealt: 0, bloodspikeAmount: 0 }
  removeStatus(deadUnit, 'bloodspike')
  let total = 0
  for (const enemy of enemiesAlive) {
    if (enemy.hp <= 0) continue
    const before = enemy.hp
    enemy.hp = Math.max(0, enemy.hp - bs)
    total += before - enemy.hp
  }
  return { damageDealt: total, bloodspikeAmount: bs }
}

export function triggerBulwarkBeforeShieldDrop(
  defendingTeam: AxieUnit[],
  enemyTeam: AxieUnit[],
): {
  totalDamageDealt: number
  triggers: Array<{ unitId: string; unitName: string; dmg: number }>
  damagedEnemies: Array<{ unitId: string; dealt: number; blocked: number; ko: boolean }>
} {
  const livingAllies = defendingTeam.filter((u) => u.hp > 0)
  const totalAlliedShield = livingAllies.reduce((sum, u) => sum + Math.max(0, u.shield), 0)
  if (totalAlliedShield <= 0) {
    return { totalDamageDealt: 0, triggers: [], damagedEnemies: [] }
  }

  let totalDamageDealt = 0
  const triggers: Array<{ unitId: string; unitName: string; dmg: number }> = []
  const damagedEnemies: Array<{ unitId: string; dealt: number; blocked: number; ko: boolean }> = []
  for (const ally of livingAllies) {
    const bulwark = getStatusStacks(ally, 'bulwark')
    if (bulwark <= 0) continue
    const dmg = Math.round(totalAlliedShield * 0.05 * bulwark)
    if (dmg <= 0) continue
    triggers.push({ unitId: ally.id, unitName: ally.name, dmg })
    for (const enemy of enemyTeam) {
      if (enemy.hp <= 0) continue
      const blk = Math.min(enemy.shield, dmg)
      enemy.shield = Math.max(0, enemy.shield - blk)
      const dealt = Math.max(0, dmg - blk)
      enemy.hp = Math.max(0, enemy.hp - dealt)
      totalDamageDealt += dealt
      damagedEnemies.push({
        unitId: enemy.id,
        dealt,
        blocked: blk,
        ko: enemy.hp === 0,
      })
    }
  }
  return { totalDamageDealt, triggers, damagedEnemies }
}

export function reduceBulwarkOnAllyDeath(survivingAllies: AxieUnit[]): void {
  for (const ally of survivingAllies) {
    if (ally.hp <= 0) continue
    if (getStatusStacks(ally, 'bulwark') > 0) {
      decayStatus(ally, 'bulwark', 3)
    }
  }
}

export function tickPoisonAtTurnStart(
  team: AxieUnit[],
  enemyTeam: AxieUnit[],
): Array<{
  unit: AxieUnit
  dmg: number
  stacksBefore: number
  remaining: number
  negatedBySilenceWhisper?: boolean
}> {
  const hasPoisonAmp = enemyTeam.some(
    (u) =>
      u.hp > 0 &&
      (u.rune?.id === 'venom-master' ||
        u.rune?.id === 'venom-spores' ||
        u.rune?.id === 'dusk-thorns'),
  )
  const ticks: Array<{
    unit: AxieUnit
    dmg: number
    stacksBefore: number
    remaining: number
    negatedBySilenceWhisper?: boolean
  }> = []
  for (const unit of team) {
    if (unit.hp <= 0) continue
    const stacks = getStatusStacks(unit, 'poison')
    if (stacks <= 0) continue
    if (getStatusStacks(unit, 'silence_whisper') > 0) {
      decayStatus(unit, 'silence_whisper', 1)
      decayStatus(unit, 'poison', 1)
      ticks.push({
        unit,
        dmg: 0,
        stacksBefore: stacks,
        remaining: getStatusStacks(unit, 'poison'),
        negatedBySilenceWhisper: true,
      })
      continue
    }
    const dmg = hasPoisonAmp ? Math.round(stacks * 4.5) : stacks * 3
    unit.hp = Math.max(0, unit.hp - dmg)
    decayStatus(unit, 'poison', 1)
    ticks.push({
      unit,
      dmg,
      stacksBefore: stacks,
      remaining: getStatusStacks(unit, 'poison'),
    })
  }
  return ticks
}

export interface FuryTransformResult {
  triggered: boolean
  energyGained: number
  drewCard: boolean
  log?: string
}

export function tryTriggerFuryTransformation(
  unit: AxieUnit,
  side: TeamSide,
  state: BattleState,
  drawOneCard: () => void,
): FuryTransformResult {
  if (unit.hp <= 0) return { triggered: false, energyGained: 0, drewCard: false }
  if (state.activeTeam !== side) return { triggered: false, energyGained: 0, drewCard: false }
  if (isInFuryForm(unit)) return { triggered: false, energyGained: 0, drewCard: false }

  const rage = getStatusStacks(unit, 'rage')
  if (rage < MAX_RAGE_STACKS) {
    return { triggered: false, energyGained: 0, drewCard: false }
  }

  removeStatus(unit, 'rage')
  unit.statuses.push({ id: 'fury', name: 'Fury Form', stacks: 1, kind: 'buff' })
  unit.furyActive = true

  if (side === 'player') state.playerEnergy += 1
  else state.enemyEnergy += 1

  if (!state.furyDrawUsedThisTurn) state.furyDrawUsedThisTurn = {}
  let drewCard = false
  if (!unit.furyDrewThisTurn && !state.furyDrawUsedThisTurn[unit.id]) {
    unit.furyDrewThisTurn = true
    state.furyDrawUsedThisTurn[unit.id] = true
    drawOneCard()
    drewCard = true
  }

  return {
    triggered: true,
    energyGained: 1,
    drewCard,
    log: `🔥 ${unit.name} transformed into FURY FORM! (+1 Energy${drewCard ? ', Draw 1' : ''}, +${hasEndlessAnger(unit) ? 65 : 50}% Attack DMG)`,
  }
}

export function tickTurnEndStatuses(
  activeTeam: AxieUnit[],
  onMeditateExpire?: (unit: AxieUnit) => void,
): void {
  for (const unit of activeTeam) {
    if (unit.hp <= 0) continue
    const hadMeditate = getStatusStacks(unit, 'meditate')
    for (const id of TURN_DECAY_STATUS_IDS) {
      if (getStatusStacks(unit, id) > 0) {
        decayStatus(unit, id, 1)
      }
    }
    if (hadMeditate > 0 && getStatusStacks(unit, 'meditate') === 0) {
      onMeditateExpire?.(unit)
    }
    if (getStatusStacks(unit, 'bleed') > 0 && !unit.bleedTriggeredThisTurn) {
      decayStatus(unit, 'bleed', 1)
    }
    unit.bleedTriggeredThisTurn = false
    if (isInFuryForm(unit)) {
      removeStatus(unit, 'fury')
    }
    unit.furyActive = false
    unit.furyDrewThisTurn = false
    unit.featherDescendUsedThisTurn = false
  }
}

export function clearFuryFormAtTurnEnd(team: AxieUnit[]): void {
  for (const unit of team) {
    if (isInFuryForm(unit)) {
      removeStatus(unit, 'fury')
    }
    unit.furyActive = false
    unit.furyDrewThisTurn = false
  }
}

export function cleanseUnitDebuffs(unit: AxieUnit, count: number): number {
  let rem = Math.max(0, count)
  let removed = 0
  for (const st of unit.statuses) {
    if (rem <= 0) break
    if ((st.kind === 'debuff' || DEBUFF_IDS.has(st.id)) && !st.undispellable) {
      const cut = Math.min(st.stacks, rem)
      st.stacks -= cut
      rem -= cut
      removed += cut
    }
  }
  unit.statuses = unit.statuses.filter((s) => s.stacks > 0)
  return removed
}

export function dispelUnitBuffs(unit: AxieUnit, count: number): number {
  let rem = Math.max(0, count)
  let removed = 0
  let featherTouched = false
  for (const st of unit.statuses) {
    if (rem <= 0) break
    if (st.kind === 'buff' && !st.undispellable && st.stacks > 0) {
      const cut = Math.min(st.stacks, rem)
      st.stacks -= cut
      rem -= cut
      removed += cut
      if (st.id === 'feather') featherTouched = true
    }
  }
  unit.statuses = unit.statuses.filter((s) => s.stacks > 0)
  if (featherTouched && getStatusStacks(unit, 'feather') === 0) {
    removeStatus(unit, 'orange_feather')
  }
  return removed
}
