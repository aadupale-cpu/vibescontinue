import assert from 'node:assert'
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const PROJECT_ROOT = path.resolve(__dirname, '..')
const OUT_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'origins-pass-check-'))

try {
  execFileSync(
    process.execPath,
    [
      path.resolve(PROJECT_ROOT, 'node_modules/typescript/bin/tsc'),
      path.resolve(PROJECT_ROOT, 'src/engine/index.ts'),
      '--outDir',
      OUT_DIR,
      '--module',
      'commonjs',
      '--target',
      'ES2022',
      '--moduleResolution',
      'node',
      '--esModuleInterop',
      '--resolveJsonModule',
      '--skipLibCheck',
    ],
    { cwd: PROJECT_ROOT, stdio: 'pipe' },
  )

  const require = createRequire(import.meta.url)
  const ENG_DIR = fs.existsSync(path.join(OUT_DIR, 'engine/index.js'))
    ? path.join(OUT_DIR, 'engine')
    : OUT_DIR
  const {
    BattleEngine,
    ORIGINS_PART_CARDS,
    createStarterTeams,
    createSummonUnit,
    getAllLivingEnemyUnits,
    getValidBoardTargets,
    getStatusStacks,
  } = require(path.join(ENG_DIR, 'index.js'))

  const makeCleanEngine = (seed) => {
    const teams = createStarterTeams()
    for (const u of [...teams.playerTeam, ...teams.enemyTeam]) {
      u.rune = null
      u.charms = []
      u.statuses = []
      u.hp = 400
      u.maxHp = 400
      u.shield = 0
    }
    const eng = new BattleEngine(seed, teams, 'origins')
    eng.state.playerEnergy = 10
    eng.state.playerDeck.hand = []
    return eng
  }

  // 1. Initial modifier: captured BEFORE cardsPlayedThisTurn += 1 (works on Turn 2+, not just round 1)
  const initEng = makeCleanEngine(801)
  initEng.endTurn('player')
  initEng.endTurn('enemy')
  assert.strictEqual(initEng.state.turn, 2)
  assert.strictEqual(initEng.state.cardsPlayedThisTurn.player, 0)
  const cactusDef = ORIGINS_PART_CARDS['plant-horn-10'].stage1
  const p0 = initEng.state.playerTeam[0]
  const e0 = initEng.state.enemyTeam[0]
  e0.hp = 400
  e0.shield = 0
  initEng.state.playerDeck.hand = [
    { uid: 'cac-1', def: cactusDef, ownerAxieId: p0.id },
    { uid: 'cac-2', def: cactusDef, ownerAxieId: p0.id },
  ]
  const cac1Res = initEng.playCard('player', 'cac-1', e0.id)
  assert.strictEqual(cac1Res.targets[0].damageDealt, cactusDef.damage + 15, 'Initial Cactus on Turn 2 must deal +15 DMG')
  assert.strictEqual(getStatusStacks(p0, 'taunt'), 2, 'Initial Cactus must apply 2 Taunt to self')
  assert.strictEqual(initEng.state.cardsPlayedThisTurn.player, 1)

  e0.hp = 400
  p0.statuses = []
  const cac2Res = initEng.playCard('player', 'cac-2', e0.id)
  assert.strictEqual(cac2Res.targets[0].damageDealt, cactusDef.damage, 'Non-Initial Cactus must deal base DMG only')
  assert.strictEqual(getStatusStacks(p0, 'taunt'), 0, 'Non-Initial Cactus must NOT apply Taunt')

  // 2. Spear scaling (countDeckCards across draw + hand + discard, excluding self) & ally-buffing loop
  const spearEng = makeCleanEngine(802)
  const bambooDef = ORIGINS_PART_CARDS['plant-horn-02'].stage1
  const featherSpearDef = ORIGINS_PART_CARDS['bird-horn-12'].stage1
  const sp0 = spearEng.state.playerTeam[0]
  const sp1 = spearEng.state.playerTeam[1]
  spearEng.state.playerDeck.drawPile = [{ uid: 'sp-draw', def: featherSpearDef, ownerAxieId: sp1.id }]
  spearEng.state.playerDeck.discardPile = [{ uid: 'sp-disc', def: bambooDef, ownerAxieId: sp0.id }]
  spearEng.state.playerDeck.hand = [{ uid: 'sp-hand', def: bambooDef, ownerAxieId: sp0.id }]
  assert.strictEqual(
    spearEng.countDeckCards('player', (c) => /spear/i.test(c.def.name), 'sp-hand'),
    2,
    'countDeckCards must count all non-Banished Spear copies in draw + hand + discard excluding self',
  )
  spearEng.playCard('player', 'sp-hand', spearEng.state.enemyTeam[0].id)
  assert.strictEqual(getStatusStacks(sp0, 'leaf'), 3, 'Bamboo Spear must grant 1 + 2 = 3 Leaf to sp0')
  assert.strictEqual(getStatusStacks(sp1, 'leaf'), 3, 'Bamboo Spear must grant 1 + 2 = 3 Leaf to allied Spear owner sp1')

  // Ally-buffing card ("to allied Axies"): Granma's Fan / Zen must buff ALL living allies
  const allyEng = makeCleanEngine(803)
  const granmaDef = ORIGINS_PART_CARDS['bird-tail-10'].stage1
  allyEng.state.playerDeck.hand = [{ uid: 'gf-1', def: granmaDef, ownerAxieId: allyEng.state.playerTeam[0].id }]
  allyEng.playCard('player', 'gf-1', allyEng.state.enemyTeam[0].id)
  for (const ally of allyEng.state.playerTeam) {
    assert.strictEqual(getStatusStacks(ally, 'feather'), 1, `Granma's Fan must grant Feather to all living allies (${ally.id})`)
  }

  // 3. 6-Position & Ambush Summon Targeting
  const tgtEng = makeCleanEngine(804)
  const frontSum = createSummonUnit('trunk', 'enemy', 'sum-front', 'front')
  const backSum = createSummonUnit('mavis', 'enemy', 'sum-back', 'back')
  const ranked = getAllLivingEnemyUnits(tgtEng.state.enemyTeam, [frontSum, backSum])
  assert.strictEqual(ranked.length, 5)
  assert.strictEqual(ranked[0].target.unit.id, 'sum-front', 'Front summon must have lowest depthRank (-1)')
  assert.strictEqual(ranked[4].target.unit.id, 'sum-back', 'Back summon must have highest depthRank (6)')

  const ambushCard = ORIGINS_PART_CARDS['bird-horn-06'].stage1 // Trump (Ambush)
  const ambushTargets = getValidBoardTargets(
    'origins',
    ambushCard,
    tgtEng.state.playerTeam,
    tgtEng.state.enemyTeam,
    [frontSum, backSum],
    tgtEng.state.playerTeam[0],
  )
  assert(ambushTargets.some((t) => t.unit.id === 'sum-back'), 'Ambush must be able to target back Summon')
  assert(ambushTargets.some((t) => t.unit.id === 'sum-front'), 'Ambush must be able to target front Summon')

  // 4. Reverse Heal Pure DMG (bypasses Shield completely, including Healing Pulse 35% splash)
  const revEng = makeCleanEngine(805)
  revEng.state.playerTeam[0].rune = { id: 'healing-pulse', name: 'Healing Pulse', axieClass: 'Plant', description: '' }
  revEng.state.enemyTeam[0].shield = 200
  revEng.state.enemyTeam[1].shield = 200
  const swDef = ORIGINS_PART_CARDS['plant-mouth-10'].stage1
  revEng.state.playerDeck.hand = [{ uid: 'sw-pure', def: swDef, ownerAxieId: revEng.state.playerTeam[0].id }]
  const swRes = revEng.playCard('player', 'sw-pure', revEng.state.enemyTeam[0].id)
  assert.strictEqual(revEng.state.enemyTeam[0].hp, 400 - 55, 'Reverse Heal must deal Pure DMG bypassing 200 Shield')
  assert.strictEqual(revEng.state.enemyTeam[0].shield, 200, 'Reverse Heal must leave target Shield untouched')
  assert.strictEqual(swRes.targets[0].pureDamageDealt, 55)
  assert.strictEqual(revEng.state.enemyTeam[1].hp, 400 - Math.round(55 * 0.35), 'Healing Pulse splash must bypass 200 Shield')
  assert.strictEqual(revEng.state.enemyTeam[1].shield, 200)

  console.log('[check-initial-spear-targeting-pure] PASS')
} finally {
  fs.rmSync(OUT_DIR, { recursive: true, force: true })
}
