import {
  getRuneById,
  type RuneAfterAttackContext,
  type RuneAttackContext,
  type RuneCardContext,
  type RuneHealContext,
  type RuneHitContext,
  type RuneHookContext,
  type RuneSummonContext,
} from '../data/runes'
import type { AxieUnit } from './types'

export function dispatchRuneLifecycle(
  unit: AxieUnit,
  hook: 'onBattleStart' | 'onTurnStart' | 'onTurnEnd',
  ctx: RuneHookContext,
): void {
  if (unit.hp <= 0 || !unit.rune) return
  const rune = getRuneById(unit.rune.id)
  rune?.[hook]?.(ctx)
}

export function dispatchRuneCardPlay(unit: AxieUnit, ctx: RuneCardContext): void {
  if (unit.hp <= 0 || !unit.rune) return
  const rune = getRuneById(unit.rune.id)
  rune?.onCardPlay?.(ctx)
}

export function dispatchRuneBeforeAttack(unit: AxieUnit, ctx: RuneAttackContext): void {
  if (unit.hp <= 0 || !unit.rune) return
  const rune = getRuneById(unit.rune.id)
  rune?.onBeforeAttack?.(ctx)
}

export function dispatchRuneAfterAttack(unit: AxieUnit, ctx: RuneAfterAttackContext): void {
  if (!unit.rune) return
  const rune = getRuneById(unit.rune.id)
  rune?.onAfterAttack?.(ctx)
}

export function dispatchRuneOnHit(defender: AxieUnit, ctx: RuneHitContext): void {
  if (defender.hp <= 0 || !defender.rune) return
  const rune = getRuneById(defender.rune.id)
  if (rune?.onHit) rune.onHit(ctx)
  else if (rune?.onTakeHit) rune.onTakeHit(ctx)
}

export function dispatchRuneOnHeal(
  healer: AxieUnit | undefined,
  target: AxieUnit,
  ctx: RuneHealContext,
): void {
  // Check both healer (e.g. Healing Pulse) and target (e.g. Leaf Cloak)
  const seen = new Set<string>()
  for (const owner of [healer, target]) {
    if (!owner || owner.hp <= 0 || !owner.rune || seen.has(owner.id)) continue
    seen.add(owner.id)
    const rune = getRuneById(owner.rune.id)
    if (ctx.healedAmount > 0) rune?.onHeal?.({ ...ctx, unit: owner })
    if (ctx.overhealAmount > 0) rune?.onOverheal?.({ ...ctx, unit: owner })
  }
}

export function dispatchRuneOnSummon(team: AxieUnit[], ctx: RuneSummonContext): void {
  for (const ally of team) {
    if (ally.hp <= 0 || !ally.rune) continue
    const rune = getRuneById(ally.rune.id)
    rune?.onSummon?.({ ...ctx, unit: ally })
  }
}
