import { getCharmById, type CharmCardType, type CharmHookContext, type OriginsCharm } from '../data/charms'
import type { AxieUnit, CardDef } from './types'

export function matchesCharmCardType(card: CardDef, req: CharmCardType): boolean {
  if (req === 'any') return true
  if (req === 'secret') return card.tags.includes('Secret')
  if (req === 'power') return card.tags.includes('Power')
  if (req === 'attack') return card.damage > 0
  if (req === 'skill') return card.damage === 0 && !card.tags.includes('Secret') && !card.tags.includes('Power')
  if (req === 'non-multihit') return !/(\d+)\s*hits|randomly\s+deal\s+[2-9]/i.test(card.description)
  return true
}

/**
 * Applies deck-building Charm card mutations (Innate, Retain, Banish, -1 Energy Cost)
 * when building an Axie's Origins deck.
 */
export function applyCharmModifiersToCard(card: CardDef, charmIds: string[]): CardDef {
  let next: CardDef = { ...card, tags: [...card.tags] }
  for (const cid of charmIds) {
    const ch = getCharmById(cid)
    if (!ch || !matchesCharmCardType(next, ch.cardTypes)) continue
    if (ch.modifiers.addKeyword && !next.tags.includes(ch.modifiers.addKeyword)) {
      next.tags.push(ch.modifiers.addKeyword)
    }
    if (typeof ch.modifiers.costDelta === 'number') {
      next.cost = Math.max(0, next.cost + ch.modifiers.costDelta)
    }
  }
  return next
}

export function getMatchingCharmsForCard(unit: AxieUnit, card: CardDef): OriginsCharm[] {
  const out: OriginsCharm[] = []
  const hasPerCardMap = unit.cardCharms && Object.values(unit.cardCharms).some(Boolean)
  if (hasPerCardMap) {
    const slotCharmId = unit.cardCharms?.[card.partSlot]
    if (slotCharmId) {
      const cat = getCharmById(slotCharmId)
      if (cat && matchesCharmCardType(card, cat.cardTypes)) {
        out.push(cat)
      }
    }
    return out
  }
  for (const ch of unit.charms) {
    const cat = getCharmById(ch.id)
    if (cat && matchesCharmCardType(card, cat.cardTypes)) {
      out.push(cat)
    }
  }
  return out
}

export function dispatchCharmsOnCardPlay(unit: AxieUnit, ctx: CharmHookContext): void {
  for (const ch of getMatchingCharmsForCard(unit, ctx.card)) {
    ch.onCardPlay?.(ctx)
  }
}

export function dispatchCharmsOnHitTarget(unit: AxieUnit, ctx: CharmHookContext): void {
  for (const ch of getMatchingCharmsForCard(unit, ctx.card)) {
    ch.onHitTarget?.(ctx)
  }
}
