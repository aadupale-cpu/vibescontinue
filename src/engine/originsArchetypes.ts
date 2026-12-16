import type { AxieUnit, BattleState, CardDef, StatusId, TeamDeckState, TeamSide } from './types'

export function getStacks(unit: AxieUnit, id: StatusId): number {
  return unit.statuses.find((s) => s.id === id)?.stacks ?? 0
}

export function addUnitStatusStacks(
  unit: AxieUnit,
  id: StatusId,
  name: string,
  stacks: number,
  kind: 'buff' | 'debuff',
) {
  const existing = unit.statuses.find((s) => s.id === id)
  if (existing) {
    existing.stacks += stacks
  } else {
    unit.statuses.push({ id, name, stacks, kind })
  }
}

export function decayUnitStatus(unit: AxieUnit, id: StatusId, amount = 1) {
  const existing = unit.statuses.find((s) => s.id === id)
  if (!existing) return
  existing.stacks -= amount
  if (existing.stacks <= 0) {
    unit.statuses = unit.statuses.filter((s) => s.id !== id)
  }
}

export function countDeckCurses(deck: TeamDeckState): number {
  const isCurse = (c: { def: CardDef }) => c.def.tags.includes('Curse')
  return (
    deck.drawPile.filter(isCurse).length +
    deck.hand.filter(isCurse).length +
    deck.discardPile.filter(isCurse).length
  )
}

export function computeArchetypeBonusDamage(
  attacker: AxieUnit,
  card: CardDef,
  side: TeamSide,
  state: BattleState,
): number {
  let bonus = 0
  // Two-Type Feather System: Orange Feather (max 20) adds flat bonus DMG to all attacks
  const orangeFeather = getStacks(attacker, 'orange_feather')
  if (orangeFeather > 0) bonus += orangeFeather

  if (card.nutScale || card.name.toLowerCase().includes('nut')) {
    bonus += side === 'player' ? state.nutBonus.player : state.nutBonus.enemy
  }
  if (card.banishScalePerCard) {
    const deck = side === 'player' ? state.playerDeck : state.enemyDeck
    bonus += deck.banishPile.length * card.banishScalePerCard
  }
  if (card.cursePayoffPerCard) {
    const enemyDeck = side === 'player' ? state.enemyDeck : state.playerDeck
    bonus += countDeckCurses(enemyDeck) * card.cursePayoffPerCard
  }
  return bonus
}

export function triggerBleedOnCardPlay(unit: AxieUnit): number {
  const bleed = getStacks(unit, 'bleed')
  if (bleed <= 0 || unit.hp <= 0) return 0
  const prevHp = unit.hp
  const dmg = 12
  unit.hp = Math.max(0, unit.hp - dmg)
  const lost = prevHp - unit.hp
  if (lost > 0) {
    unit.bleedTriggeredThisTurn = true
  }
  return lost
}

export function tryTriggerFuryForm(
  unit: AxieUnit,
  side: TeamSide,
  state: BattleState,
): boolean {
  const rage = getStacks(unit, 'rage')
  if (rage < 10) return false
  unit.statuses = unit.statuses.filter((s) => s.id !== 'rage')
  addUnitStatusStacks(unit, 'fury', 'Fury', 2, 'buff')
  if (side === 'player') state.playerEnergy += 1
  else state.enemyEnergy += 1
  return true
}

export function tryDetonateBubbleBomb(
  owner: AxieUnit,
  enemiesAlive: AxieUnit[],
): number {
  const bubble = getStacks(owner, 'bubble')
  if (bubble < 3) return 0
  decayUnitStatus(owner, 'bubble', 3)
  const bombBase = owner.rune?.id === 'bombshell-maker' ? 50 : 35
  let totalDealt = 0
  for (const enemy of enemiesAlive) {
    if (enemy.hp <= 0) continue
    const blocked = Math.min(enemy.shield, bombBase)
    enemy.shield = Math.max(0, enemy.shield - blocked)
    const dmg = Math.max(0, bombBase - blocked)
    enemy.hp = Math.max(0, enemy.hp - dmg)
    totalDealt += dmg
  }
  return totalDealt
}

export function applyOriginsHeal(
  unit: AxieUnit,
  amount: number,
): { healed: number; overheal: number; shieldFromExcess: number } {
  if (unit.hp <= 0 || amount <= 0) return { healed: 0, overheal: 0, shieldFromExcess: 0 }
  if (getStacks(unit, 'heal_block') > 0) return { healed: 0, overheal: 0, shieldFromExcess: 0 }
  const doubtMult = getStacks(unit, 'doubt') > 0 ? 0.8 : 1
  const effectiveAmount = Math.max(0, Math.round(amount * doubtMult))
  const before = unit.hp
  unit.hp = Math.min(unit.maxHp, unit.hp + effectiveAmount)
  const healed = unit.hp - before
  const excess = Math.max(0, effectiveAmount - healed)
  const convertsExcess = unit.rune?.id === 'leafy-shield'
  let shieldFromExcess = 0
  if (excess > 0 && convertsExcess) {
    unit.shield += excess
    shieldFromExcess = excess
  }
  return { healed, overheal: excess, shieldFromExcess }
}
