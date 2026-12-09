import { CLASS_CARDS } from './constants'
import { ORIGINS_PART_CARDS } from './originsCardsCatalog'
import { PART_SKIN_TO_ABILITY, getPartCardMeta } from './partCardArt'
import type { AxieClass, AxieComboSpec, CardDef, CustomAxieRecord, PartSlot, PartStagesMap } from './types'

export interface OriginsCardSpec {
  stage1: CardDef
  stage2: CardDef
}

export const ORIGINS_SLOTS: PartSlot[] = ['Eyes', 'Ears', 'Horn', 'Mouth', 'Back', 'Tail']

const PART_PREFIX_TO_CLASS: Record<string, AxieClass> = {
  aquatic: 'Aquatic',
  beast: 'Beast',
  bird: 'Bird',
  bug: 'Bug',
  plant: 'Plant',
  reptile: 'Reptile',
  mech: 'Mech',
  dawn: 'Dawn',
  dusk: 'Dusk',
}

function inferClass(partKey: string, fallback: AxieClass): AxieClass {
  const prefix = partKey.split('-')[0]?.toLowerCase() ?? ''
  return PART_PREFIX_TO_CLASS[prefix] ?? fallback
}

function ensureStage2Upgrade(stage1: CardDef, candidate: CardDef): CardDef {
  const hasStats = candidate.damage > 0 || candidate.shield > 0 || candidate.heal > 0
  const s1Stats = stage1.damage + stage1.shield + stage1.heal
  const s2Stats = candidate.damage + candidate.shield + candidate.heal

  const next: CardDef = {
    ...candidate,
    name: stage1.name,
    stage: 2,
    description: candidate.description.startsWith('★ Stage 2:')
      ? candidate.description
      : `★ Stage 2: ${candidate.description}`,
  }

  // Ensure Stage 2 strictly reflects higher stats whenever Stage 1 has numeric stats
  if (hasStats && s2Stats <= s1Stats) {
    next.damage =
      stage1.damage > 0 ? stage1.damage + Math.max(10, Math.round(stage1.damage * 0.15)) : 0
    next.shield =
      stage1.shield > 0 ? stage1.shield + Math.max(10, Math.round(stage1.shield * 0.15)) : 0
    next.heal = stage1.heal > 0 ? stage1.heal + Math.max(8, Math.round(stage1.heal * 0.15)) : 0
  }
  return next
}

export function makeStage2Variant(c: CardDef): CardDef {
  const hasStats = c.damage > 0 || c.shield > 0 || c.heal > 0
  const s2: CardDef = {
    ...c,
    stage: 2,
    damage: c.damage > 0 ? c.damage + Math.max(10, Math.round(c.damage * 0.15)) : 0,
    shield: c.shield > 0 ? c.shield + Math.max(10, Math.round(c.shield * 0.15)) : 0,
    heal: c.heal > 0 ? c.heal + Math.max(8, Math.round(c.heal * 0.15)) : 0,
    description: c.description.startsWith('★ Stage 2:')
      ? c.description
      : `★ Stage 2: ${c.description}`,
  }
  if (!hasStats && c.statusApply) {
    s2.statusApply = { ...c.statusApply, stacks: c.statusApply.stacks + 1 }
  } else if (!hasStats && !c.statusApply) {
    s2.drawCards = (c.drawCards ?? 0) + 1
  }
  return s2
}

export const ORIGINS_CLASS_CARDS: Record<AxieClass, OriginsCardSpec[]> = Object.fromEntries(
  (Object.keys(CLASS_CARDS) as AxieClass[]).map((cls) => [
    cls,
    CLASS_CARDS[cls].map((c) => ({
      stage1: { ...c, stage: 1 },
      stage2: makeStage2Variant(c),
    })),
  ]),
) as Record<AxieClass, OriginsCardSpec[]>

export function buildOriginsCardsForAxie(
  axieClass: AxieClass,
  combo?: AxieComboSpec,
  morph?: CustomAxieRecord['morph'],
  partStages?: PartStagesMap,
  morphs?: CustomAxieRecord['morphs'],
  awakened?: boolean,
): CardDef[] {
  const slotToPartKey: Record<PartSlot, string> = {
    Eyes: combo?.eyes ?? '',
    Ears: combo?.ears ?? '',
    Horn: combo?.horn ?? '',
    Mouth: combo?.mouth ?? '',
    Back: combo?.back ?? '',
    Tail: combo?.tail ?? '',
  }
  const activeMorphMap = new Map<PartSlot, NonNullable<CustomAxieRecord['morph']>>()
  if (morph && morph.battlesLeft > 0) {
    activeMorphMap.set(morph.slot, morph)
  }
  if (Array.isArray(morphs)) {
    for (const m of morphs) {
      if (m && m.battlesLeft > 0) activeMorphMap.set(m.slot, m)
    }
  }

  return ORIGINS_SLOTS.map((slot) => {
    const activeMorph = activeMorphMap.get(slot)
    const isMorphed = !!activeMorph
    const rawPartKey = isMorphed ? activeMorph!.morphedPartKey : slotToPartKey[slot]
    const cleanKey = (rawPartKey || '').replace(/-lv2$/i, '')
    const isStage2 =
      partStages?.[slot] === 2 ||
      !!awakened ||
      /-lv2$/i.test(rawPartKey || '') ||
      /^nas?-/i.test(rawPartKey || '')

    if (rawPartKey) {
      const slotLower = slot.toLowerCase()
      const abilityId =
        PART_SKIN_TO_ABILITY[`${slotLower}:${rawPartKey}`] ??
        PART_SKIN_TO_ABILITY[`${slotLower}:${cleanKey}`]
      const officialEntry = abilityId ? ORIGINS_PART_CARDS[abilityId] : undefined
      if (officialEntry) {
        return isStage2
          ? ensureStage2Upgrade(officialEntry.stage1, officialEntry.stage2)
          : { ...officialEntry.stage1, stage: 1 }
      }
    }

    const partClass = isMorphed
      ? activeMorph!.morphedClass
      : cleanKey
        ? inferClass(cleanKey, axieClass)
        : axieClass
    const pool =
      ORIGINS_CLASS_CARDS[partClass] ?? ORIGINS_CLASS_CARDS[axieClass] ?? ORIGINS_CLASS_CARDS.Aquatic
    const spec = pool.find((s) => s.stage1.partSlot === slot) ?? pool[0]
    let card = isStage2
      ? ensureStage2Upgrade(spec.stage1, spec.stage2)
      : { ...spec.stage1, stage: 1 as const }
    if (!isMorphed && cleanKey) {
      const meta = getPartCardMeta(slot.toLowerCase(), cleanKey)
      if (meta) {
        card = {
          ...card,
          name: meta.name,
          artUrl: meta.artUrl,
        }
      }
    }
    return card
  })
}
