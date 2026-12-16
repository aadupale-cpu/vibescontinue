import type { BattleEngine } from './combat'
import { addUnitStatusStacks } from './originsArchetypes'
import type { AxieClass, AxieUnit, StatusId } from './types'

export type PveIntentKind =
  | 'AttackMelee'
  | 'AttackRanged'
  | 'StrongAttack'
  | 'ModerateDefend'
  | 'StrongDefend'
  | 'Debuff'
  | 'AttackAndDebuff'
  | 'AttackAndDefend'
  | 'DangerousAction'

export interface PveMoveDef {
  name: string
  intent: PveIntentKind
  damage: number
  shield: number
  aoe?: boolean
  status?: { id: StatusId; name: string; stacks: number }
  vfxId: string
}

export interface PveIntent {
  unitId: string
  chimeraName: string
  kind: PveIntentKind
  iconFile: string
  move: PveMoveDef
  label: string
}

export interface PveChimeraMember {
  chimeraId: string
  name: string
  axieClass: AxieClass
  hp: number
  moves: PveMoveDef[]
}

export interface PveNodeDef {
  id: string
  chapter: 1 | 2 | 3 | 4
  order: number
  title: string
  subtitle: string
  boss?: boolean
  arenaBg: string
  firstClearShards: number
  firstClearTickets: number
  repeatShards: number
  enemies: PveChimeraMember[]
}

export interface PveChapterDef {
  chapter: 1 | 2 | 3 | 4
  title: string
  subtitle: string
  nodes: PveNodeDef[]
}

const SLIME_MOVES: PveMoveDef[] = [
  { name: 'Slime Tackle', intent: 'AttackMelee', damage: 32, shield: 0, vfxId: 'aquatic_gore' },
  { name: 'Goo Shell', intent: 'ModerateDefend', damage: 0, shield: 35, vfxId: 'aquatic_cast' },
  {
    name: 'Sticky Spit',
    intent: 'AttackAndDebuff',
    damage: 28,
    shield: 0,
    status: { id: 'weak', name: 'Weak', stacks: 1 },
    vfxId: 'aquatic_projectile',
  },
]

const WOLF_MOVES: PveMoveDef[] = [
  { name: 'Savage Bite', intent: 'AttackMelee', damage: 44, shield: 0, vfxId: 'beast_bite' },
  {
    name: 'Rending Claw',
    intent: 'AttackAndDebuff',
    damage: 38,
    shield: 0,
    status: { id: 'bleed', name: 'Bleed', stacks: 2 },
    vfxId: 'beast_slash',
  },
  { name: 'Alpha Howl', intent: 'StrongAttack', damage: 58, shield: 15, vfxId: 'beast_smash' },
]

const TREANT_BEAR_MOVES: PveMoveDef[] = [
  { name: 'Root Smash', intent: 'AttackMelee', damage: 48, shield: 0, vfxId: 'plant_smash' },
  {
    name: 'Slumber Bark',
    intent: 'StrongDefend',
    damage: 0,
    shield: 55,
    status: { id: 'fragile', name: 'Fragile', stacks: 1 },
    vfxId: 'ChimeraSleepShieldTreant',
  },
  {
    name: 'Spore Sleep',
    intent: 'Debuff',
    damage: 30,
    shield: 0,
    status: { id: 'poison', name: 'Poison', stacks: 3 },
    vfxId: 'ChimeraApplySleep',
  },
]

const DRYAD_BOSS_MOVES: PveMoveDef[] = [
  { name: 'Arcane Thorn', intent: 'AttackRanged', damage: 55, shield: 0, vfxId: 'plant_projectile' },
  { name: 'Verdant Aegis', intent: 'AttackAndDefend', damage: 45, shield: 45, vfxId: 'plant_cast' },
  {
    name: 'Chimera Cataclysm',
    intent: 'DangerousAction',
    damage: 42,
    shield: 0,
    aoe: true,
    status: { id: 'weak', name: 'Weak', stacks: 2 },
    vfxId: 'plant_smash',
  },
]

export const PVE_CHAPTERS: PveChapterDef[] = [
  {
    chapter: 1,
    title: 'Chapter 1: Lunacia Slimes',
    subtitle: 'Clear the meadow outskirts of mutated slimes.',
    nodes: [
      {
        id: 'ch1-1',
        chapter: 1,
        order: 1,
        title: '1-1 · Meadow Slime',
        subtitle: 'A bouncy frontline slime.',
        arenaBg: 'stages/stage_01.webp',
        firstClearShards: 80,
        firstClearTickets: 1,
        repeatShards: 25,
        enemies: [{ chimeraId: 'slime', name: 'Meadow Slime', axieClass: 'Plant', hp: 220, moves: SLIME_MOVES }],
      },
      {
        id: 'ch1-2',
        chapter: 1,
        order: 2,
        title: '1-2 · Aqua Slime Duo',
        subtitle: 'Attacker & Defender slime pair.',
        arenaBg: 'stages/stage_03.webp',
        firstClearShards: 90,
        firstClearTickets: 0,
        repeatShards: 30,
        enemies: [
          { chimeraId: 'aqua-slime-def', name: 'Aqua Shell Slime', axieClass: 'Aquatic', hp: 250, moves: SLIME_MOVES },
          { chimeraId: 'aqua-slime-atk', name: 'Aqua Spike Slime', axieClass: 'Aquatic', hp: 230, moves: SLIME_MOVES },
        ],
      },
      {
        id: 'ch1-3',
        chapter: 1,
        order: 3,
        title: '1-3 · Forest Slime Trio',
        subtitle: 'Three slimes with healing spores.',
        arenaBg: 'stages/stage_02.webp',
        firstClearShards: 100,
        firstClearTickets: 0,
        repeatShards: 35,
        enemies: [
          { chimeraId: 'forest-slime-fighter', name: 'Forest Fighter', axieClass: 'Plant', hp: 240, moves: SLIME_MOVES },
          { chimeraId: 'forest-slime-flower', name: 'Spore Slime', axieClass: 'Plant', hp: 220, moves: SLIME_MOVES },
          { chimeraId: 'aqua-slime-sup', name: 'Tide Supporter', axieClass: 'Aquatic', hp: 210, moves: SLIME_MOVES },
        ],
      },
      {
        id: 'ch1-4',
        chapter: 1,
        order: 4,
        title: '1-4 · King Aqua Slime (Boss)',
        subtitle: 'Chapter 1 Boss — watch for Dangerous AoE!',
        boss: true,
        arenaBg: 'stages/stage_03.webp',
        firstClearShards: 160,
        firstClearTickets: 1,
        repeatShards: 45,
        enemies: [
          { chimeraId: 'aqua-slime-boss', name: 'King Aqua Slime', axieClass: 'Aquatic', hp: 380, moves: DRYAD_BOSS_MOVES },
          { chimeraId: 'aqua-slime-atk', name: 'Royal Guard Slime', axieClass: 'Aquatic', hp: 230, moves: SLIME_MOVES },
        ],
      },
    ],
  },
  {
    chapter: 2,
    title: 'Chapter 2: Pack of Wolves',
    subtitle: 'Feral wolves wielding Bleed & Savage Bite.',
    nodes: [
      {
        id: 'ch2-1',
        chapter: 2,
        order: 5,
        title: '2-1 · Gray Wolf Scout',
        subtitle: 'Fast Bleed ambusher.',
        arenaBg: 'stages/stage_02.webp',
        firstClearShards: 100,
        firstClearTickets: 0,
        repeatShards: 35,
        enemies: [
          { chimeraId: 'gray-wolf', name: 'Gray Wolf', axieClass: 'Beast', hp: 280, moves: WOLF_MOVES },
          { chimeraId: 'slime', name: 'Pack Slime', axieClass: 'Plant', hp: 220, moves: SLIME_MOVES },
        ],
      },
      {
        id: 'ch2-2',
        chapter: 2,
        order: 6,
        title: '2-2 · River Wolf Pack',
        subtitle: 'Twin Aquatic & Gray wolves.',
        arenaBg: 'stages/stage_04.webp',
        firstClearShards: 110,
        firstClearTickets: 0,
        repeatShards: 40,
        enemies: [
          { chimeraId: 'aqua-wolf', name: 'Aqua Wolf', axieClass: 'Aquatic', hp: 290, moves: WOLF_MOVES },
          { chimeraId: 'gray-wolf', name: 'Timber Wolf', axieClass: 'Beast', hp: 270, moves: WOLF_MOVES },
        ],
      },
      {
        id: 'ch2-3',
        chapter: 2,
        order: 7,
        title: '2-3 · Alpha Wolf Ambush',
        subtitle: 'Alpha Wolf leads the hunt.',
        arenaBg: 'stages/stage_08.webp',
        firstClearShards: 120,
        firstClearTickets: 0,
        repeatShards: 45,
        enemies: [
          { chimeraId: 'alpha-wolf', name: 'Alpha Wolf', axieClass: 'Beast', hp: 340, moves: WOLF_MOVES },
          { chimeraId: 'aqua-wolf', name: 'Tidal Wolf', axieClass: 'Aquatic', hp: 280, moves: WOLF_MOVES },
        ],
      },
      {
        id: 'ch2-4',
        chapter: 2,
        order: 8,
        title: '2-4 · Tidal Alpha & Werewolf (Boss)',
        subtitle: 'Chapter 2 Boss — heavy Bleed pressure.',
        boss: true,
        arenaBg: 'stages/stage_05.webp',
        firstClearShards: 180,
        firstClearTickets: 1,
        repeatShards: 55,
        enemies: [
          { chimeraId: 'aqua-alpha-wolf', name: 'Tidal Alpha', axieClass: 'Aquatic', hp: 380, moves: WOLF_MOVES },
          { chimeraId: 'werewolf', name: 'Werewolf', axieClass: 'Beast', hp: 360, moves: DRYAD_BOSS_MOVES },
          { chimeraId: 'aqua-wolf', name: 'Pack Hound', axieClass: 'Aquatic', hp: 250, moves: WOLF_MOVES },
        ],
      },
    ],
  },
  {
    chapter: 3,
    title: 'Chapter 3: Bears & Treants',
    subtitle: 'Armored forest titans with Slumber Bark & Poison.',
    nodes: [
      {
        id: 'ch3-1',
        chapter: 3,
        order: 9,
        title: '3-1 · Treant Sentinel',
        subtitle: 'Ancient bark tank.',
        arenaBg: 'stages/stage_04.webp',
        firstClearShards: 120,
        firstClearTickets: 0,
        repeatShards: 45,
        enemies: [
          { chimeraId: 'treant', name: 'Treant', axieClass: 'Plant', hp: 350, moves: TREANT_BEAR_MOVES },
          { chimeraId: 'forest-slime-fighter', name: 'Forest Slime', axieClass: 'Plant', hp: 250, moves: SLIME_MOVES },
        ],
      },
      {
        id: 'ch3-2',
        chapter: 3,
        order: 10,
        title: '3-2 · Treant Phalanx',
        subtitle: 'Double Treant shield wall.',
        arenaBg: 'stages/stage_06.webp',
        firstClearShards: 130,
        firstClearTickets: 0,
        repeatShards: 50,
        enemies: [
          { chimeraId: 'treant-fighter', name: 'Treant Fighter', axieClass: 'Plant', hp: 380, moves: TREANT_BEAR_MOVES },
          { chimeraId: 'treant', name: 'Elder Treant', axieClass: 'Plant', hp: 340, moves: TREANT_BEAR_MOVES },
        ],
      },
      {
        id: 'ch3-3',
        chapter: 3,
        order: 11,
        title: "3-3 · Mama Bear's Den",
        subtitle: 'Mommy Bear & forest allies.',
        arenaBg: 'stages/stage_07.webp',
        firstClearShards: 140,
        firstClearTickets: 0,
        repeatShards: 55,
        enemies: [
          { chimeraId: 'mommy-bear', name: 'Mommy Bear', axieClass: 'Beast', hp: 410, moves: WOLF_MOVES },
          { chimeraId: 'gray-wolf', name: 'Den Wolf', axieClass: 'Beast', hp: 280, moves: WOLF_MOVES },
          { chimeraId: 'forest-slime-flower', name: 'Den Slime', axieClass: 'Plant', hp: 250, moves: SLIME_MOVES },
        ],
      },
      {
        id: 'ch3-4',
        chapter: 3,
        order: 12,
        title: '3-4 · Papa Bear & Flowering Treant (Boss)',
        subtitle: 'Chapter 3 Boss — massive HP & Shield.',
        boss: true,
        arenaBg: 'stages/stage_08.webp',
        firstClearShards: 220,
        firstClearTickets: 1,
        repeatShards: 65,
        enemies: [
          { chimeraId: 'daddy-bear', name: 'Daddy Bear', axieClass: 'Beast', hp: 460, moves: DRYAD_BOSS_MOVES },
          { chimeraId: 'flowering-treant', name: 'Flowering Treant', axieClass: 'Plant', hp: 390, moves: TREANT_BEAR_MOVES },
        ],
      },
    ],
  },
  {
    chapter: 4,
    title: 'Chapter 4: Ancient Dryad Citadel',
    subtitle: 'Elite Dryad Rangers, Mages, and the Final Chimera Lord.',
    nodes: [
      {
        id: 'ch4-1',
        chapter: 4,
        order: 13,
        title: '4-1 · Dryad Vanguard',
        subtitle: 'Nature Protection Dryad.',
        arenaBg: 'stages/stage_07.webp',
        firstClearShards: 150,
        firstClearTickets: 0,
        repeatShards: 60,
        enemies: [
          { chimeraId: 'dryad-fighter', name: 'Dryad Fighter', axieClass: 'Plant', hp: 400, moves: TREANT_BEAR_MOVES },
          { chimeraId: 'treant-fighter', name: 'Citadel Treant', axieClass: 'Plant', hp: 370, moves: TREANT_BEAR_MOVES },
        ],
      },
      {
        id: 'ch4-2',
        chapter: 4,
        order: 14,
        title: '4-2 · Dryad Snipers',
        subtitle: 'Backline ranged volley.',
        arenaBg: 'stages/stage_09.webp',
        firstClearShards: 160,
        firstClearTickets: 0,
        repeatShards: 65,
        enemies: [
          { chimeraId: 'dryad-fighter', name: 'Dryad Warden', axieClass: 'Plant', hp: 410, moves: TREANT_BEAR_MOVES },
          { chimeraId: 'dryad-ranger', name: 'Dryad Ranger', axieClass: 'Bird', hp: 380, moves: DRYAD_BOSS_MOVES },
        ],
      },
      {
        id: 'ch4-3',
        chapter: 4,
        order: 15,
        title: '4-3 · Arcane Dryads',
        subtitle: 'Riddler Mage + Ranger + Treant.',
        arenaBg: 'stages/stage_05.webp',
        firstClearShards: 180,
        firstClearTickets: 1,
        repeatShards: 70,
        enemies: [
          { chimeraId: 'flowering-treant', name: 'Sacred Treant', axieClass: 'Plant', hp: 380, moves: TREANT_BEAR_MOVES },
          { chimeraId: 'dryad-ranger', name: 'Elite Ranger', axieClass: 'Bird', hp: 360, moves: DRYAD_BOSS_MOVES },
          { chimeraId: 'dryad-mage', name: 'Dryad Mage', axieClass: 'Dusk', hp: 400, moves: DRYAD_BOSS_MOVES },
        ],
      },
      {
        id: 'ch4-4',
        chapter: 4,
        order: 16,
        title: '4-4 · Ancient Dryad Lord (Final Boss)',
        subtitle: 'Final Boss — Conquer Lunacia Adventure!',
        boss: true,
        arenaBg: 'stages/stage_10.webp',
        firstClearShards: 320,
        firstClearTickets: 2,
        repeatShards: 90,
        enemies: [
          { chimeraId: 'daddy-bear', name: 'Citadel Titan', axieClass: 'Beast', hp: 450, moves: TREANT_BEAR_MOVES },
          { chimeraId: 'werewolf', name: 'Werewolf Lord', axieClass: 'Beast', hp: 440, moves: WOLF_MOVES },
          { chimeraId: 'dryad-mage', name: 'Ancient Dryad', axieClass: 'Dusk', hp: 480, moves: DRYAD_BOSS_MOVES },
        ],
      },
    ],
  },
]

export const ALL_PVE_NODES: PveNodeDef[] = PVE_CHAPTERS.flatMap((c) => c.nodes)

export function buildPveEnemyUnits(node: PveNodeDef): AxieUnit[] {
  return node.enemies.map((m, idx) => ({
    id: `pve-${node.id}-${idx}-${m.chimeraId}`,
    name: m.name,
    axieClass: m.axieClass,
    genes: '',
    chimeraId: m.chimeraId,
    team: 'enemy',
    slot: (idx as 0 | 1 | 2),
    hp: m.hp,
    maxHp: m.hp,
    shield: 0,
    rune: null,
    charms: [],
    statuses: [],
    secrets: [],
    powers: [],
  }))
}

export function planChimeraIntents(engine: BattleEngine, node: PveNodeDef): PveIntent[] {
  const intents: PveIntent[] = []
  const alive = engine.state.enemyTeam.filter((u) => u.hp > 0)
  for (const u of alive) {
    const member = node.enemies[u.slot] ?? node.enemies[0]
    const move = member.moves[(engine.state.turn + u.slot) % member.moves.length]
    const label =
      move.damage > 0 && move.shield > 0
        ? `⚔️${move.damage} 🛡️${move.shield}`
        : move.damage > 0
          ? `${move.aoe ? 'AoE ' : ''}⚔️${move.damage}`
          : move.shield > 0
            ? `🛡️${move.shield}`
            : move.status
              ? `${move.status.name}`
              : 'Special'
    intents.push({
      unitId: u.id,
      chimeraName: u.name,
      kind: move.intent,
      iconFile: `${move.intent}.png`,
      move,
      label,
    })
  }
  return intents
}

export interface ChimeraActionOutcome {
  attackerId: string
  targetId: string
  vfxId: string
  damageDealt: number
  shieldGained: number
  log: string
}

export function executeSingleChimeraIntent(
  engine: BattleEngine,
  intent: PveIntent,
): ChimeraActionOutcome | null {
  const attacker = engine.state.enemyTeam.find((u) => u.id === intent.unitId && u.hp > 0)
  if (!attacker) return null

  const move = intent.move
  if (move.shield > 0) {
    attacker.shield += move.shield
  }

  const frontSummon = engine.state.playerSummons.find((s) => s.hp > 0 && (s.slot === 'front' || s.taunt))
  const alivePlayers = [...engine.state.playerTeam].filter((u) => u.hp > 0).sort((a, b) => a.slot - b.slot)

  let totalDealt = 0
  let primaryTargetId = attacker.id

  if (move.damage > 0 && alivePlayers.length > 0) {
    if (move.aoe) {
      primaryTargetId = alivePlayers[0].id
      for (const p of alivePlayers) {
        const blk = Math.min(p.shield, move.damage)
        p.shield = Math.max(0, p.shield - blk)
        const dealt = Math.max(0, move.damage - blk)
        p.hp = Math.max(0, p.hp - dealt)
        totalDealt += dealt
        if (move.status && p.hp > 0) {
          addUnitStatusStacks(p, move.status.id, move.status.name, move.status.stacks, 'debuff')
        }
      }
    } else if (frontSummon) {
      primaryTargetId = frontSummon.id
      const blk = Math.min(frontSummon.shield, move.damage)
      frontSummon.shield = Math.max(0, frontSummon.shield - blk)
      const dealt = Math.max(0, move.damage - blk)
      frontSummon.hp = Math.max(0, frontSummon.hp - dealt)
      totalDealt = dealt
      engine.state.playerSummons = engine.state.playerSummons.filter((s) => s.hp > 0)
    } else {
      const target = alivePlayers[0]
      primaryTargetId = target.id
      const blk = Math.min(target.shield, move.damage)
      target.shield = Math.max(0, target.shield - blk)
      const dealt = Math.max(0, move.damage - blk)
      target.hp = Math.max(0, target.hp - dealt)
      totalDealt = dealt
      if (move.status && target.hp > 0) {
        addUnitStatusStacks(target, move.status.id, move.status.name, move.status.stacks, 'debuff')
      }
    }
  } else if (move.status && alivePlayers[0]) {
    primaryTargetId = alivePlayers[0].id
    addUnitStatusStacks(alivePlayers[0], move.status.id, move.status.name, move.status.stacks, 'debuff')
  }

  // Re-evaluate winner if all player Axies fell
  if (!engine.state.playerTeam.some((u) => u.hp > 0)) {
    engine.state.winner = 'enemy'
    engine.state.phase = 'defeat'
  }

  return {
    attackerId: attacker.id,
    targetId: primaryTargetId,
    vfxId: move.vfxId,
    damageDealt: totalDealt,
    shieldGained: move.shield,
    log: `${attacker.name} used ${move.name}${totalDealt > 0 ? ` (${totalDealt} dmg)` : move.shield > 0 ? ` (+${move.shield} Shield)` : ''}`,
  }
}

export interface PveProgressPayload {
  clearedNodes: Record<string, { stars: 1 | 2 | 3; clears: number }>
}

const PVE_STORAGE_KEY = 'vibeathon-origins-pve-v1'

export class PveAdventureStore {
  data: PveProgressPayload

  constructor() {
    this.data = this.load()
  }

  private getStorage(): Storage | null {
    try {
      return typeof globalThis.localStorage !== 'undefined' ? globalThis.localStorage : null
    } catch {
      return null
    }
  }

  private load(): PveProgressPayload {
    const store = this.getStorage()
    if (store) {
      const raw = store.getItem(PVE_STORAGE_KEY)
      if (raw) {
        try {
          const parsed = JSON.parse(raw) as PveProgressPayload
          if (parsed && typeof parsed.clearedNodes === 'object') {
            return parsed
          }
        } catch {
          /* default */
        }
      }
    }
    return { clearedNodes: {} }
  }

  private save() {
    const store = this.getStorage()
    if (store) {
      store.setItem(PVE_STORAGE_KEY, JSON.stringify(this.data))
    }
  }

  isNodeUnlocked(nodeId: string, sandboxMode: boolean): boolean {
    if (sandboxMode) return true
    const idx = ALL_PVE_NODES.findIndex((n) => n.id === nodeId)
    if (idx <= 0) return true
    const prev = ALL_PVE_NODES[idx - 1]
    return !!this.data.clearedNodes[prev.id]
  }

  recordClear(nodeId: string, stars: 1 | 2 | 3): { shards: number; tickets: number; firstClear: boolean } {
    const node = ALL_PVE_NODES.find((n) => n.id === nodeId)
    if (!node) return { shards: 0, tickets: 0, firstClear: false }
    const existing = this.data.clearedNodes[nodeId]
    const firstClear = !existing
    this.data.clearedNodes[nodeId] = {
      stars: existing ? (Math.max(existing.stars, stars) as 1 | 2 | 3) : stars,
      clears: (existing?.clears ?? 0) + 1,
    }
    this.save()
    return {
      shards: firstClear ? node.firstClearShards : node.repeatShards,
      tickets: firstClear ? node.firstClearTickets : 0,
      firstClear,
    }
  }
}
