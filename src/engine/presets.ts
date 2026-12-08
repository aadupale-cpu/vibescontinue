import { AXIE_CLASSES } from './constants'
import { CHARMS_CATALOG, RUNES_CATALOG, calculateAxiePP } from './runesCharms'
import { toAxieUnit, type RosterStore } from './rosterStore'
import type { AxieClass, AxieComboSpec, CustomAxieRecord, PartSlot, TeamSide } from './types'

export type PresetCategory = 's19-meta' | 'pure-archetype'

export interface TeamPresetDef {
  id: string
  name: string
  category: PresetCategory
  desc: string
  members: Array<{
    name: string
    axieClass: AxieClass
    combo: AxieComboSpec
    runeId: string | null
    charmIds: string[]
  }>
}

function makeCombo(
  body: string,
  clsPrefix: string,
  colorVariant: number,
  overrides: Partial<AxieComboSpec> = {},
): AxieComboSpec {
  return {
    body,
    eyes: `${clsPrefix}-02`,
    ears: `${clsPrefix}-04`,
    horn: `${clsPrefix}-06`,
    mouth: `${clsPrefix}-02`,
    back: `${clsPrefix}-08`,
    tail: `${clsPrefix}-10`,
    colorVariant,
    ...overrides,
  }
}

export const TEAM_PRESETS: TeamPresetDef[] = [
  {
    id: 's19-healing-pulse',
    name: 'S19 Healing Pulse Sustain',
    category: 's19-meta',
    desc: 'Silence Whisper + Regenerator + Guard sustain with excess-heal Shield.',
    members: [
      {
        name: 'S19 Plant Guard',
        axieClass: 'Plant',
        combo: makeCombo('body-sumo', 'plant', 7),
        runeId: 'leafy-shield',
        charmIds: ['plant-bark-plate', 'mystic-scroll'],
      },
      {
        name: 'S19 Pulse Dawn',
        axieClass: 'Dawn',
        combo: makeCombo('body-mystic-normal', 'dawn', 43, {
          eyes: 'bird-02',
          ears: 'plant-02',
          horn: 'aquatic-02',
          mouth: 'plant-04',
          back: 'plant-06',
          tail: 'aquatic-04',
        }),
        runeId: 'healing-pulse',
        charmIds: ['dawn-halo', 'sturdy-shell'],
      },
      {
        name: 'S19 Regen Reptile',
        axieClass: 'Reptile',
        combo: makeCombo('body-normal', 'reptile', 24),
        runeId: 'heart-of-valor',
        charmIds: ['reptile-scale', 'mystic-scroll'],
      },
    ],
  },
  {
    id: 's19-greedy-leech-rice',
    name: 'S19 Greedy Leech Rice',
    category: 's19-meta',
    desc: 'Triple-Carry Rice + Greedy Leech lifesteal and relentless attack tempo.',
    members: [
      {
        name: 'Rice Bruiser',
        axieClass: 'Beast',
        combo: makeCombo('body-fuzzy', 'beast', 2),
        runeId: 'greedy-leech',
        charmIds: ['rice-pouch', 'beast-fury-claw'],
      },
      {
        name: 'Leech Aqua',
        axieClass: 'Aquatic',
        combo: makeCombo('body-normal', 'aquatic', 14),
        runeId: 'blood-pact',
        charmIds: ['rice-pouch', 'power-spike'],
      },
      {
        name: 'Leech Mech',
        axieClass: 'Mech',
        combo: makeCombo('body-spiky', 'beast', 54, { ears: 'bug-02', mouth: 'bug-04', tail: 'bug-06' }),
        runeId: 'overclock-core',
        charmIds: ['rice-pouch', 'power-spike'],
      },
    ],
  },
  {
    id: 's19-navaga-taunt',
    name: 'S19 Navaga Taunt Protect',
    category: 's19-meta',
    desc: 'Navaga backline carry shielded by Pumpkin + Taunt + Guardian Angel.',
    members: [
      {
        name: 'Pumpkin Guardian',
        axieClass: 'Plant',
        combo: makeCombo('body-sumo', 'plant', 8),
        runeId: 'guardian-angel',
        charmIds: ['taunt-badge', 'plant-bark-plate'],
      },
      {
        name: 'Sponge Anchor',
        axieClass: 'Aquatic',
        combo: makeCombo('body-normal', 'aquatic', 15),
        runeId: 'heart-of-ocean',
        charmIds: ['aqua-pearl', 'sturdy-shell'],
      },
      {
        name: 'Navaga Carry',
        axieClass: 'Beast',
        combo: makeCombo('body-fuzzy', 'beast', 3),
        runeId: 'endless-anger',
        charmIds: ['beast-fury-claw', 'power-spike'],
      },
    ],
  },
  {
    id: 's19-tiny-fan-burst',
    name: 'S19 Tiny Fan Energy Burst',
    category: 's19-meta',
    desc: '3-class Tiny Fan fragment-burst nuke cycling +1 Energy & Draw 1 loops.',
    members: [
      {
        name: 'Burst Aqua',
        axieClass: 'Aquatic',
        combo: makeCombo('body-normal', 'aquatic', 16),
        runeId: 'way-of-neutral',
        charmIds: ['tiny-fan-charm', 'energy-crystal'],
      },
      {
        name: 'Burst Bird',
        axieClass: 'Bird',
        combo: makeCombo('body-normal', 'bird', 31),
        runeId: 'swift-wing',
        charmIds: ['tiny-fan-charm', 'bird-quill'],
      },
      {
        name: 'Burst Beast',
        axieClass: 'Beast',
        combo: makeCombo('body-fuzzy', 'beast', 4),
        runeId: 'savagery',
        charmIds: ['tiny-fan-charm', 'beast-fury-claw'],
      },
    ],
  },
  {
    id: 's19-metamorphosis-fighter',
    name: 'S19 Metamorphosis Fighter',
    category: 's19-meta',
    desc: 'Metamorphosis + Sturdy Fighter frontline backed by Plant Guard.',
    members: [
      {
        name: 'Plant Guard',
        axieClass: 'Plant',
        combo: makeCombo('body-sumo', 'plant', 9),
        runeId: 'thorn-bark',
        charmIds: ['plant-bark-plate', 'mystic-scroll'],
      },
      {
        name: 'Sturdy Fighter',
        axieClass: 'Reptile',
        combo: makeCombo('body-normal', 'reptile', 25),
        runeId: 'sturdy-fighter',
        charmIds: ['reptile-scale', 'reptile-fang'],
      },
      {
        name: 'Metamorphosis Bug',
        axieClass: 'Bug',
        combo: makeCombo('body-normal', 'bug', 19),
        runeId: 'metamorphosis',
        charmIds: ['bug-mandible', 'power-spike'],
      },
    ],
  },
  {
    id: 's19-toxic-poison',
    name: 'S19 Toxic Poison',
    category: 's19-meta',
    desc: 'Grass Snake + Green Thorns + Gila + Small Frill +50% Poison amplification.',
    members: [
      {
        name: 'Thorns Plant',
        axieClass: 'Plant',
        combo: makeCombo('body-sumo', 'plant', 10),
        runeId: 'thorn-bark',
        charmIds: ['plant-spore-sac', 'plant-bark-plate'],
      },
      {
        name: 'Gila Reptile',
        axieClass: 'Reptile',
        combo: makeCombo('body-normal', 'reptile', 26),
        runeId: 'venom-spores',
        charmIds: ['reptile-fang', 'sturdy-shell'],
      },
      {
        name: 'Toxic Dusk',
        axieClass: 'Dusk',
        combo: makeCombo('body-agamo', 'reptile', 48, { ears: 'aquatic-02', mouth: 'aquatic-04', tail: 'aquatic-08' }),
        runeId: 'dusk-thorns',
        charmIds: ['dusk-wisp', 'power-spike'],
      },
    ],
  },
  {
    id: 'pure-beast-nut',
    name: 'Pure Beast — Nut Cracker',
    category: 'pure-archetype',
    desc: 'Every Nut Cracker played permanently buffs all team Nut Crackers (+15 Atk).',
    members: [
      {
        name: 'Nut Tank',
        axieClass: 'Beast',
        combo: makeCombo('body-fuzzy', 'beast', 1),
        runeId: 'pangolin-scale',
        charmIds: ['beast-fury-claw', 'sturdy-shell'],
      },
      {
        name: 'Nut Mid',
        axieClass: 'Beast',
        combo: makeCombo('body-fuzzy', 'beast', 2),
        runeId: 'savagery',
        charmIds: ['beast-fury-claw', 'power-spike'],
      },
      {
        name: 'Nut Finisher',
        axieClass: 'Beast',
        combo: makeCombo('body-fuzzy', 'beast', 3),
        runeId: 'endless-anger',
        charmIds: ['beast-fury-claw', 'vampiric-fang'],
      },
    ],
  },
  {
    id: 'pure-beast-bug-bleed',
    name: 'Pure Beast/Bug — Bleed & Fury',
    category: 'pure-archetype',
    desc: 'Punishes every enemy card play with 15 Bleed dmg while racing to Fury Form.',
    members: [
      {
        name: 'Bleed Bug',
        axieClass: 'Bug',
        combo: makeCombo('body-normal', 'bug', 18),
        runeId: 'toxic-sting',
        charmIds: ['bug-mandible', 'bug-carapace'],
      },
      {
        name: 'Fury Beast',
        axieClass: 'Beast',
        combo: makeCombo('body-fuzzy', 'beast', 4),
        runeId: 'endless-anger',
        charmIds: ['beast-bleed-edge', 'beast-fury-claw'],
      },
      {
        name: 'Serrated Beast',
        axieClass: 'Beast',
        combo: makeCombo('body-fuzzy', 'beast', 5),
        runeId: 'savagery',
        charmIds: ['beast-bleed-edge', 'power-spike'],
      },
    ],
  },
  {
    id: 'pure-bird-owl',
    name: 'Pure Bird — Triple Owl Feather AoE',
    category: 'pure-archetype',
    desc: 'Stacks Feather (+6 Atk each), generates 0-cost Feather Daggers & Backdoor snipes.',
    members: [
      {
        name: 'Owl Lead',
        axieClass: 'Bird',
        combo: makeCombo('body-normal', 'bird', 30),
        runeId: 'razor-feather',
        charmIds: ['bird-quill', 'sturdy-shell'],
      },
      {
        name: 'Owl Mid',
        axieClass: 'Bird',
        combo: makeCombo('body-normal', 'bird', 31),
        runeId: 'razor-feather',
        charmIds: ['bird-feather-charm', 'bird-quill'],
      },
      {
        name: 'Owl Sweeper',
        axieClass: 'Bird',
        combo: makeCombo('body-normal', 'bird', 32),
        runeId: 'swift-wing',
        charmIds: ['bird-quill', 'power-spike'],
      },
    ],
  },
  {
    id: 'pure-bug-curse',
    name: 'Pure Bug — Goo & Jinx Curse',
    category: 'pure-archetype',
    desc: 'Floods enemy deck with Goo/Jinx/Daze Curses & scales payoff damage.',
    members: [
      {
        name: 'Curse Tank',
        axieClass: 'Bug',
        combo: makeCombo('body-normal', 'bug', 17),
        runeId: 'chitin-guard',
        charmIds: ['bug-carapace', 'sturdy-shell'],
      },
      {
        name: 'Hex Bug',
        axieClass: 'Bug',
        combo: makeCombo('body-normal', 'bug', 18),
        runeId: 'toxic-sting',
        charmIds: ['bug-mandible', 'power-spike'],
      },
      {
        name: 'Swarm Bug',
        axieClass: 'Bug',
        combo: makeCombo('body-normal', 'bug', 19),
        runeId: 'metamorphosis',
        charmIds: ['bug-mandible', 'energy-crystal'],
      },
    ],
  },
  {
    id: 'pure-plant-summon',
    name: 'Pure Plant — Mavis & Trunk Summon Leaf',
    category: 'pure-archetype',
    desc: 'Deploys Tree Stump Taunt tanks & Clover/Mavis Summons with Leaf Shield.',
    members: [
      {
        name: 'Trunk Bulwark',
        axieClass: 'Plant',
        combo: makeCombo('body-sumo', 'plant', 7),
        runeId: 'guardian-angel',
        charmIds: ['plant-bark-plate', 'taunt-badge'],
      },
      {
        name: 'Clover Mid',
        axieClass: 'Plant',
        combo: makeCombo('body-sumo', 'plant', 8),
        runeId: 'leafy-shield',
        charmIds: ['mystic-scroll', 'retain-tag'],
      },
      {
        name: 'Blossom Back',
        axieClass: 'Plant',
        combo: makeCombo('body-sumo', 'plant', 9),
        runeId: 'healing-force',
        charmIds: ['plant-spore-sac', 'mystic-scroll'],
      },
    ],
  },
  {
    id: 'pure-aquatic-bubble',
    name: 'Pure Aquatic — Bubble Bomb',
    category: 'pure-archetype',
    desc: 'Stacks Bubble (-10 dmg taken) and detonates 35 AoE Bubble Bombs at 3 stacks.',
    members: [
      {
        name: 'Bubble Tank',
        axieClass: 'Aquatic',
        combo: makeCombo('body-normal', 'aquatic', 14),
        runeId: 'heart-of-ocean',
        charmIds: ['aqua-bubble-orb', 'aqua-pearl'],
      },
      {
        name: 'Tidal Mid',
        axieClass: 'Aquatic',
        combo: makeCombo('body-normal', 'aquatic', 15),
        runeId: 'tidal-force',
        charmIds: ['aqua-pearl', 'power-spike'],
      },
      {
        name: 'Nimo Carry',
        axieClass: 'Aquatic',
        combo: makeCombo('body-normal', 'aquatic', 16),
        runeId: 'slippery-skin',
        charmIds: ['power-spike', 'energy-crystal'],
      },
    ],
  },
  {
    id: 'pure-reptile-topaz',
    name: 'Pure Reptile/Dusk — Topaz Banish',
    category: 'pure-archetype',
    desc: 'Feeds the Banish pile to scale Topaz finishers (+10 dmg per Banished card).',
    members: [
      {
        name: 'Gecko Front',
        axieClass: 'Reptile',
        combo: makeCombo('body-normal', 'reptile', 24),
        runeId: 'scaly-armor',
        charmIds: ['reptile-scale', 'mystic-scroll'],
      },
      {
        name: 'Gila Mid',
        axieClass: 'Reptile',
        combo: makeCombo('body-normal', 'reptile', 25),
        runeId: 'venom-spores',
        charmIds: ['reptile-fang', 'topaz-gem'],
      },
      {
        name: 'Topaz Dusk',
        axieClass: 'Dusk',
        combo: makeCombo('body-agamo', 'reptile', 48, { ears: 'aquatic-02', mouth: 'aquatic-04', tail: 'aquatic-08' }),
        runeId: 'shadow-ward',
        charmIds: ['dusk-wisp', 'power-spike'],
      },
    ],
  },
  {
    id: 'secret-trio',
    name: 'Secret Trio — Mech / Dawn / Dusk',
    category: 'pure-archetype',
    desc: 'All 3 secret classes with Mystic bodies, Overdrive, Solar Aura & Shadow Ward.',
    members: [
      {
        name: 'Mech Overdrive',
        axieClass: 'Mech',
        combo: makeCombo('body-spiky', 'beast', 54, { ears: 'bug-02', mouth: 'bug-04', tail: 'bug-06' }),
        runeId: 'overclock-core',
        charmIds: ['mech-servo', 'mech-alloy'],
      },
      {
        name: 'Dusk Hex',
        axieClass: 'Dusk',
        combo: makeCombo('body-agamo', 'reptile', 48, { ears: 'aquatic-02', mouth: 'aquatic-04', tail: 'aquatic-08' }),
        runeId: 'shadow-ward',
        charmIds: ['dusk-wisp', 'dusk-sigil'],
      },
      {
        name: 'Dawn Radiant',
        axieClass: 'Dawn',
        combo: makeCombo('body-mystic-normal', 'bird', 43, { ears: 'plant-02', horn: 'aquatic-02', back: 'plant-04' }),
        runeId: 'radiant-spirit',
        charmIds: ['dawn-halo', 'dawn-prism'],
      },
    ],
  },
]

const ALL_CLASSES: AxieClass[] = Object.keys(AXIE_CLASSES) as AxieClass[]
const STANDARD_CLASSES: AxieClass[] = ['Aquatic', 'Beast', 'Bird', 'Bug', 'Plant', 'Reptile']
const CLASS_BODIES: Record<AxieClass, string> = {
  Aquatic: 'body-normal',
  Beast: 'body-fuzzy',
  Bird: 'body-normal',
  Bug: 'body-normal',
  Plant: 'body-sumo',
  Reptile: 'body-normal',
  Mech: 'body-spiky',
  Dawn: 'body-mystic-normal',
  Dusk: 'body-agamo',
}
const CLASS_COLORS: Record<AxieClass, number> = {
  Aquatic: 14,
  Beast: 2,
  Bird: 31,
  Bug: 18,
  Plant: 7,
  Reptile: 24,
  Mech: 54,
  Dawn: 43,
  Dusk: 48,
}

function pick<T>(arr: T[], rng: () => number): T {
  return arr[Math.floor(rng() * arr.length)]
}

export function randomizeTeam(
  mode: 'pure' | 'chaos',
  rng: () => number = Math.random,
): CustomAxieRecord[] {
  const usedUniqueRunes = new Set<string>()
  const usedUniqueCharms = new Set<string>()
  const pureCls = pick(STANDARD_CLASSES, rng)
  const now = Date.now()

  return [0, 1, 2].map((idx) => {
    const axieClass = mode === 'pure' ? pureCls : pick(ALL_CLASSES, rng)
    const partClasses: AxieClass[] =
      mode === 'pure'
        ? [axieClass, axieClass, axieClass, axieClass, axieClass, axieClass]
        : [0, 1, 2, 3, 4, 5].map(() =>
            rng() < 0.55 ? axieClass : pick(STANDARD_CLASSES, rng),
          )
    const prefix = (c: AxieClass) =>
      c === 'Mech' ? 'beast' : c === 'Dawn' ? 'bird' : c === 'Dusk' ? 'reptile' : c.toLowerCase()

    const combo: AxieComboSpec = {
      body: CLASS_BODIES[axieClass] ?? 'body-normal',
      eyes: `${prefix(partClasses[0])}-02`,
      ears: `${prefix(partClasses[1])}-04`,
      horn: `${prefix(partClasses[2])}-06`,
      mouth: `${prefix(partClasses[3])}-02`,
      back: `${prefix(partClasses[4])}-08`,
      tail: `${prefix(partClasses[5])}-10`,
      colorVariant: CLASS_COLORS[axieClass] ?? 14,
    }

    const legalRunes = RUNES_CATALOG.filter(
      (r) =>
        (r.cls === 'Neutral' || r.cls === axieClass) &&
        (!r.uniquePerTeam || !usedUniqueRunes.has(r.id)),
    )
    const rune = legalRunes.length > 0 ? pick(legalRunes, rng) : null
    if (rune?.uniquePerTeam) usedUniqueRunes.add(rune.id)

    const ppBudget = calculateAxiePP({ axieClass, combo }).totalPP
    let ppUsed = 0
    const charmIds: string[] = []
    const usedAxieCharms = new Set<string>()
    const slots: PartSlot[] = ['Eyes', 'Ears', 'Horn', 'Mouth', 'Back', 'Tail']
    const cardCharms: Partial<Record<PartSlot, string | null>> = {}

    for (const slot of slots) {
      const legalCharms = CHARMS_CATALOG.filter(
        (c) =>
          (c.cls === 'Neutral' || c.cls === axieClass) &&
          ppUsed + c.ppCost <= ppBudget &&
          (!c.uniquePerAxie || !usedAxieCharms.has(c.id)) &&
          (!c.uniquePerTeam || !usedUniqueCharms.has(c.id)),
      )
      if (legalCharms.length === 0 || rng() < 0.35) continue
      const picked = pick(legalCharms, rng)
      charmIds.push(picked.id)
      cardCharms[slot] = picked.id
      ppUsed += picked.ppCost
      if (picked.uniquePerAxie) usedAxieCharms.add(picked.id)
      if (picked.uniquePerTeam) usedUniqueCharms.add(picked.id)
    }

    return {
      id: `rnd-${mode}-${now}-${idx}`,
      name: `${mode === 'pure' ? 'Pure' : 'Chaos'} ${axieClass} #${idx + 1}`,
      axieClass,
      combo,
      runeId: rune?.id ?? null,
      charmIds,
      cardCharms,
      createdAt: now + idx,
    }
  })
}

export function applyPresetToRoster(
  roster: RosterStore,
  presetId: string,
  side: TeamSide = 'player',
): TeamPresetDef | null {
  const preset = TEAM_PRESETS.find((p) => p.id === presetId)
  if (!preset) return null
  const now = Date.now()
  preset.members.forEach((m, idx) => {
    const id = `preset-${preset.id}-${idx}`
    roster.upsert({
      id,
      name: m.name,
      axieClass: m.axieClass,
      combo: { ...m.combo },
      runeId: m.runeId,
      charmIds: [...m.charmIds],
      createdAt: now + idx,
    })
    roster.setTeamSlot(side, idx as 0 | 1 | 2, id)
  })
  return preset
}

export function applyRandomTeamToRoster(
  roster: RosterStore,
  mode: 'pure' | 'chaos',
  side: TeamSide = 'player',
): CustomAxieRecord[] {
  const team = randomizeTeam(mode)
  team.forEach((rec, idx) => {
    roster.upsert(rec)
    roster.setTeamSlot(side, idx as 0 | 1 | 2, rec.id)
  })
  return team
}

export function buildPresetBattleTeam(preset: TeamPresetDef, side: TeamSide = 'player') {
  return preset.members.map((m, idx) =>
    toAxieUnit(
      {
        id: `sim-${preset.id}-${idx}`,
        name: m.name,
        axieClass: m.axieClass,
        combo: m.combo,
        runeId: m.runeId,
        charmIds: m.charmIds,
        createdAt: 0,
      },
      side,
      idx as 0 | 1 | 2,
    ),
  )
}
