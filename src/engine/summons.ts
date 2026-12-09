import { SUMMON_REGISTRY, getSummonRegistryEntry } from '../data/summons'
import { addUnitStatus } from './statuses'
import type {
  AxieUnit,
  BattleState,
  CardInstance,
  SummonDef,
  SummonId,
  SummonSlot,
  SummonUnit,
  TeamSide,
} from './types'

export const SUMMON_CATALOG: Record<SummonId, SummonDef> = SUMMON_REGISTRY

export interface SummonTurnEvent {
  summonId: string
  targetId: string
  kind: 'shield' | 'damage' | 'heal' | 'buff'
  amount: number
  text: string
}

export function createSummonUnit(
  id: SummonId,
  team: TeamSide,
  uid: string,
  slotOverride?: SummonSlot,
  maxHpOverride?: number,
): SummonUnit {
  const def = getSummonRegistryEntry(id)
  const resolvedMaxHp =
    typeof maxHpOverride === 'number' && maxHpOverride > 0
      ? Math.round(maxHpOverride)
      : def.maxHp
  return {
    id: uid,
    summonId: def.id,
    name: def.name,
    team,
    slot: slotOverride ?? def.slot,
    hp: resolvedMaxHp,
    maxHp: resolvedMaxHp,
    shield: 0,
    taunt: def.taunt,
    assetFolder: def.assetFolder,
    assetBase: def.assetBase,
    statuses: def.taunt
      ? [{ id: 'taunt', name: 'Taunt', stacks: 1, kind: 'buff' }]
      : [],
    ...(id === 'robin' ? { deathAoEDmg: 0, robinDmg: 0 } : {}),
    ...(id === 'clover' ? { cloverGrantsLeft: 4 } : {}),
  }
}

export function onAlliedHitSummonHooks(allySummons: SummonUnit[]): void {
  for (const s of allySummons) {
    if (s.hp <= 0) continue
    if (s.summonId === 'robin') {
      const next = Math.min(90, (s.robinDmg ?? s.deathAoEDmg ?? 0) + 3)
      s.robinDmg = next
      s.deathAoEDmg = next
    }
  }
}

export function triggerSummonDeathHook(
  summon: SummonUnit,
  _allyTeam: AxieUnit[],
  enemyTeam: AxieUnit[],
): { logs: string[]; events: SummonTurnEvent[] } {
  const logs: string[] = []
  const events: SummonTurnEvent[] = []
  if (summon.summonId === 'robin') {
    const boomDmg = Math.min(90, summon.robinDmg ?? summon.deathAoEDmg ?? 0)
    if (boomDmg > 0) {
      for (const foe of enemyTeam) {
        if (foe.hp <= 0) continue
        const blk = Math.min(foe.shield, boomDmg)
        foe.shield = Math.max(0, foe.shield - blk)
        const dealt = Math.max(0, boomDmg - blk)
        foe.hp = Math.max(0, foe.hp - dealt)
        events.push({
          summonId: summon.id,
          targetId: foe.id,
          kind: 'damage',
          amount: dealt,
          text: `-${dealt} 💥`,
        })
      }
      logs.push(`🐦 ${summon.name} exploded on death for ${boomDmg} AoE DMG!`)
    } else {
      logs.push(`🐦 ${summon.name} fainted (0 robinDmg).`)
    }
  }
  return { logs, events }
}

/**
 * Turn-start summon lifecycle (runs post-draw):
 * - Clover: grants +1–2 Leaf to random living allies (max 4 grants total).
 * - Mavis: reduces 1 random Attack card in hand by 1 Energy (min 0).
 */
export function runStartOfTurnSummons(
  side: TeamSide,
  state: BattleState,
  rng: () => number = Math.random,
): { logs: string[]; events: SummonTurnEvent[] } {
  const logs: string[] = []
  const events: SummonTurnEvent[] = []
  if (state.ruleset !== 'origins') return { logs, events }

  const mySummons = (side === 'player' ? state.playerSummons : state.enemySummons).filter(
    (s) => s.hp > 0,
  )
  const myAxies = (side === 'player' ? state.playerTeam : state.enemyTeam).filter((u) => u.hp > 0)
  const deck = side === 'player' ? state.playerDeck : state.enemyDeck

  for (const summon of mySummons) {
    if (summon.summonId === 'clover' && myAxies.length > 0) {
      const grantsLeft = summon.cloverGrantsLeft ?? 4
      if (grantsLeft > 0) {
        const ally = myAxies[Math.floor(rng() * myAxies.length)]
        const leafAmt = rng() < 0.5 ? 1 : 2
        addUnitStatus(ally, { id: 'leaf', name: 'Leaf', stacks: leafAmt, kind: 'buff' })
        summon.cloverGrantsLeft = grantsLeft - 1
        logs.push(
          `🍀 ${summon.name} granted +${leafAmt} Leaf to ${ally.name} (${summon.cloverGrantsLeft} grants left).`,
        )
        events.push({
          summonId: summon.id,
          targetId: ally.id,
          kind: 'buff',
          amount: leafAmt,
          text: `+${leafAmt} 🍃`,
        })
      }
    } else if (summon.summonId === 'mavis') {
      const candidates: CardInstance[] = deck.hand.filter((c) => c.def.damage > 0 && c.def.cost > 0)
      if (candidates.length > 0) {
        const picked = candidates[Math.floor(rng() * candidates.length)]
        picked.def = { ...picked.def, cost: Math.max(0, picked.def.cost - 1) }
        logs.push(`🐦 ${summon.name} reduced ${picked.def.name} cost by 1⚡!`)
        events.push({
          summonId: summon.id,
          targetId: picked.ownerAxieId ?? myAxies[0]?.id ?? summon.id,
          kind: 'buff',
          amount: 1,
          text: `-1⚡ ${picked.def.name}`,
        })
      }
    }
  }

  return { logs, events }
}

/**
 * Turn-end summon lifecycle:
 * - Mushroom (Shiitake): heals ALL living allied Axies for mushroom.maxHp (routed through applyHeal),
 *   then loses Math.round(mushroom.maxHp * 0.35) HP (dies if <= 0).
 * - Mavis: loses 8 HP.
 * - Little Robin: loses 8 HP, explodes on death for robinDmg AoE DMG.
 * - Trunk: persists with Taunt while alive.
 */
export function runEndOfTurnSummons(
  side: TeamSide,
  state: BattleState,
  applyHeal?: (target: AxieUnit, amount: number) => { healed: number },
): { logs: string[]; events: SummonTurnEvent[] } {
  const logs: string[] = []
  const events: SummonTurnEvent[] = []
  if (state.ruleset !== 'origins') return { logs, events }

  const mySummons = (side === 'player' ? state.playerSummons : state.enemySummons).filter(
    (s) => s.hp > 0,
  )
  const myAxies = (side === 'player' ? state.playerTeam : state.enemyTeam).filter((u) => u.hp > 0)
  const enemySide: TeamSide = side === 'player' ? 'enemy' : 'player'
  const enemyAxies = (enemySide === 'player' ? state.playerTeam : state.enemyTeam).filter(
    (u) => u.hp > 0,
  )

  for (const summon of mySummons) {
    if (summon.summonId === 'mushroom') {
      const healAmt = summon.maxHp
      for (const ally of myAxies) {
        if (ally.hp <= 0) continue
        let healed = 0
        if (applyHeal) {
          healed = applyHeal(ally, healAmt).healed
        } else {
          const before = ally.hp
          ally.hp = Math.min(ally.maxHp, ally.hp + healAmt)
          healed = ally.hp - before
        }
        events.push({
          summonId: summon.id,
          targetId: ally.id,
          kind: 'heal',
          amount: healed,
          text: healed > 0 ? `+${healed} 🍄` : '0 🍄',
        })
      }
      const decay = Math.round(summon.maxHp * 0.35)
      summon.hp = Math.max(0, summon.hp - decay)
      logs.push(
        `🍄 ${summon.name} healed all allies for ${healAmt} HP and lost ${decay} HP (${summon.hp}/${summon.maxHp} left).`,
      )
    } else if (summon.summonId === 'mavis') {
      summon.hp = Math.max(0, summon.hp - 8)
      logs.push(`🐦 ${summon.name} lost 8 HP (${summon.hp}/${summon.maxHp} left).`)
    } else if (summon.summonId === 'robin') {
      summon.hp = Math.max(0, summon.hp - 8)
      const dmgVal = summon.robinDmg ?? summon.deathAoEDmg ?? 0
      logs.push(
        `🐦 ${summon.name} lost 8 HP (${summon.hp}/${summon.maxHp} left, boom ${dmgVal}).`,
      )
      if (summon.hp === 0) {
        const deathRes = triggerSummonDeathHook(summon, myAxies, enemyAxies)
        logs.push(...deathRes.logs)
        events.push(...deathRes.events)
      }
    }
  }

  state.playerSummons = state.playerSummons.filter((s) => s.hp > 0)
  state.enemySummons = state.enemySummons.filter((s) => s.hp > 0)

  return { logs, events }
}
