import type {
  AxieUnit,
  BattleRuleset,
  BattleState,
  CardDef,
  StatusEffect,
  SummonDef,
  SummonId,
  SummonSlot,
  SummonUnit,
  TeamSide,
} from './types'

export const SUMMON_CATALOG: Record<SummonId, SummonDef> = {
  trunk: {
    id: 'trunk',
    name: 'Tree Stump',
    slot: 'front',
    maxHp: 90,
    taunt: true,
    assetFolder: 'trunk',
    assetBase: 'Trunk',
    description: 'Taunt tank (90 HP). End of turn: grants +25 Shield to front-most ally.',
  },
  mavis: {
    id: 'mavis',
    name: 'Mavis',
    slot: 'back',
    maxHp: 55,
    taunt: false,
    assetFolder: 'mavis',
    assetBase: 'Mavis',
    description: 'Backline turret (55 HP). End of turn: fires 22 dmg Feather shot at front enemy & grants +1 Feather.',
  },
  clover: {
    id: 'clover',
    name: 'Clover',
    slot: 'back',
    maxHp: 60,
    taunt: false,
    assetFolder: 'clover',
    assetBase: 'Clover',
    description: 'Healer sprout (60 HP). End of turn: heals lowest-HP ally for 24 HP & grants +2 Leaf.',
  },
  robin: {
    id: 'robin',
    name: 'Robin',
    slot: 'back',
    maxHp: 55,
    taunt: false,
    assetFolder: 'littlerobin',
    assetBase: 'LittleRobin',
    description: 'Feather ally (55 HP). End of turn: grants +2 Feather stacks to all living allies.',
  },
}

export function createSummonUnit(
  id: SummonId,
  team: TeamSide,
  uid: string,
  slotOverride?: SummonSlot,
): SummonUnit {
  const def = SUMMON_CATALOG[id]
  return {
    id: uid,
    summonId: def.id,
    name: def.name,
    team,
    slot: slotOverride ?? def.slot,
    hp: def.maxHp,
    maxHp: def.maxHp,
    shield: 0,
    taunt: def.taunt,
    assetFolder: def.assetFolder,
    assetBase: def.assetBase,
    statuses: def.taunt
      ? [{ id: 'taunt', name: 'Taunt', stacks: 1, kind: 'buff' }]
      : [],
  }
}

export type CombatTarget =
  | { kind: 'axie'; unit: AxieUnit }
  | { kind: 'summon'; unit: SummonUnit }

function sortBySlotAsc(units: AxieUnit[]): AxieUnit[] {
  return [...units].sort((a, b) => a.slot - b.slot)
}

function sortBySlotDesc(units: AxieUnit[]): AxieUnit[] {
  return [...units].sort((a, b) => b.slot - a.slot)
}

function addUnitStatus(unit: AxieUnit, effect: StatusEffect) {
  const existing = unit.statuses.find((s) => s.id === effect.id)
  if (existing) {
    existing.stacks += effect.stacks
  } else {
    unit.statuses.push({ ...effect })
  }
}

export function getValidBoardTargets(
  ruleset: BattleRuleset,
  card: CardDef,
  alliesAlive: AxieUnit[],
  enemiesAlive: AxieUnit[],
  enemySummonsAlive: SummonUnit[],
  owner?: AxieUnit,
): CombatTarget[] {
  switch (card.targetType) {
    case 'self':
      return owner ? [{ kind: 'axie', unit: owner }] : []
    case 'ally':
    case 'all_allies':
      return sortBySlotAsc(alliesAlive).map((unit) => ({ kind: 'axie', unit }))
    case 'all_enemies': {
      const list: CombatTarget[] = sortBySlotAsc(enemiesAlive).map((unit) => ({ kind: 'axie', unit }))
      if (ruleset === 'origins') {
        for (const s of enemySummonsAlive) {
          list.push({ kind: 'summon', unit: s })
        }
      }
      return list
    }
    case 'enemy_backdoor': {
      const back = sortBySlotDesc(enemiesAlive)[0]
      return back ? [{ kind: 'axie', unit: back }] : []
    }
    case 'enemy': {
      if (ruleset === 'classic') {
        return sortBySlotAsc(enemiesAlive).map((unit) => ({ kind: 'axie', unit }))
      }
      const frontSummon =
        enemySummonsAlive.find((s) => s.slot === 'front') ??
        enemySummonsAlive.find((s) => s.taunt)
      if (frontSummon) {
        return [{ kind: 'summon', unit: frontSummon }]
      }
      const tauntedAxie = sortBySlotAsc(enemiesAlive).find((u) =>
        u.statuses.some((st) => st.id === 'taunt' && st.stacks > 0),
      )
      if (tauntedAxie) {
        return [{ kind: 'axie', unit: tauntedAxie }]
      }
      const frontAxie = sortBySlotAsc(enemiesAlive)[0]
      return frontAxie ? [{ kind: 'axie', unit: frontAxie }] : []
    }
  }
}

export function resolveBoardTargets(
  ruleset: BattleRuleset,
  card: CardDef,
  targetId: string | undefined,
  alliesAlive: AxieUnit[],
  enemiesAlive: AxieUnit[],
  enemySummonsAlive: SummonUnit[],
  owner: AxieUnit,
): CombatTarget[] {
  const valid = getValidBoardTargets(ruleset, card, alliesAlive, enemiesAlive, enemySummonsAlive, owner)
  if (valid.length === 0) return []
  if (card.targetType === 'all_enemies' || card.targetType === 'all_allies' || card.targetType === 'self') {
    return valid
  }
  const picked = valid.find((t) => t.unit.id === targetId) ?? valid[0]
  return picked ? [picked] : []
}

export interface SummonTurnEvent {
  summonId: string
  targetId: string
  kind: 'shield' | 'damage' | 'heal' | 'buff'
  amount: number
  text: string
}

export function runEndOfTurnSummons(
  side: TeamSide,
  state: BattleState,
): { logs: string[]; events: SummonTurnEvent[] } {
  const logs: string[] = []
  const events: SummonTurnEvent[] = []
  if (state.ruleset !== 'origins') return { logs, events }

  const mySummons = (side === 'player' ? state.playerSummons : state.enemySummons).filter((s) => s.hp > 0)
  const myAxies = sortBySlotAsc((side === 'player' ? state.playerTeam : state.enemyTeam).filter((u) => u.hp > 0))
  const enemySide: TeamSide = side === 'player' ? 'enemy' : 'player'
  const enemyAxies = sortBySlotAsc((enemySide === 'player' ? state.playerTeam : state.enemyTeam).filter((u) => u.hp > 0))
  const enemySummons = (enemySide === 'player' ? state.playerSummons : state.enemySummons).filter((s) => s.hp > 0)

  for (const summon of mySummons) {
    if (summon.summonId === 'trunk') {
      const frontAlly = myAxies[0]
      if (frontAlly) {
        frontAlly.shield += 25
        logs.push(`${summon.name} granted +25 Shield to ${frontAlly.name}.`)
        events.push({
          summonId: summon.id,
          targetId: frontAlly.id,
          kind: 'shield',
          amount: 25,
          text: '+25 🛡️',
        })
      }
    } else if (summon.summonId === 'mavis') {
      const targetSummon = enemySummons.find((s) => s.slot === 'front') ?? enemySummons.find((s) => s.taunt)
      const dmg = 22
      if (targetSummon) {
        targetSummon.hp = Math.max(0, targetSummon.hp - dmg)
        logs.push(`${summon.name} fired a Feather shot for ${dmg} dmg at ${targetSummon.name}.`)
        events.push({
          summonId: summon.id,
          targetId: targetSummon.id,
          kind: 'damage',
          amount: dmg,
          text: `-${dmg}`,
        })
      } else if (enemyAxies[0]) {
        const target = enemyAxies[0]
        const blocked = Math.min(target.shield, dmg)
        target.shield = Math.max(0, target.shield - blocked)
        const dealt = Math.max(0, dmg - blocked)
        target.hp = Math.max(0, target.hp - dealt)
        logs.push(`${summon.name} fired a Feather shot for ${dealt} dmg at ${target.name}.`)
        events.push({
          summonId: summon.id,
          targetId: target.id,
          kind: 'damage',
          amount: dealt,
          text: dealt > 0 ? `-${dealt}` : `Blocked ${blocked}`,
        })
      }
      if (myAxies[0]) {
        addUnitStatus(myAxies[0], { id: 'feather', name: 'Feather', stacks: 1, kind: 'buff' })
      }
    } else if (summon.summonId === 'clover') {
      const lowest = [...myAxies].sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0]
      if (lowest) {
        const before = lowest.hp
        lowest.hp = Math.min(lowest.maxHp, lowest.hp + 24)
        const healed = lowest.hp - before
        addUnitStatus(lowest, { id: 'leaf', name: 'Leaf', stacks: 2, kind: 'buff' })
        logs.push(`${summon.name} healed ${lowest.name} (+${healed} HP) & granted +2 Leaf.`)
        events.push({
          summonId: summon.id,
          targetId: lowest.id,
          kind: 'heal',
          amount: healed,
          text: healed > 0 ? `+${healed} 💚` : '+2 Leaf',
        })
      }
    } else if (summon.summonId === 'robin') {
      for (const ally of myAxies) {
        addUnitStatus(ally, { id: 'feather', name: 'Feather', stacks: 2, kind: 'buff' })
        events.push({
          summonId: summon.id,
          targetId: ally.id,
          kind: 'buff',
          amount: 2,
          text: '+2 Feather',
        })
      }
      if (myAxies.length > 0) {
        logs.push(`${summon.name} granted +2 Feather to all living allies.`)
      }
    }
  }

  state.playerSummons = state.playerSummons.filter((s) => s.hp > 0)
  state.enemySummons = state.enemySummons.filter((s) => s.hp > 0)

  return { logs, events }
}
