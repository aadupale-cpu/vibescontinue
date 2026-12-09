import assert from 'node:assert'
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const PROJECT_ROOT = path.resolve(__dirname, '..')
const OUT_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'origins-turnip-bulwark-spear-'))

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

  // 1. Turnip & Turnip Rocket (S1: 15 Shield / 45 Heal -> 30 Rocket DMG, 4 turns, +1 Bulwark; prioritizes enemy Summons first)
  const trEng = makeCleanEngine(901)
  const turnipS1 = ORIGINS_PART_CARDS['plant-back-02'].stage1
  const turnipS2 = ORIGINS_PART_CARDS['plant-back-02'].stage2
  assert.strictEqual(turnipS1.shield, 15)
  assert.strictEqual(turnipS1.heal, 45)
  assert.strictEqual(turnipS2.shield, 20)
  assert.strictEqual(turnipS2.heal, 50)
  assert.strictEqual(turnipS1.bulwarkGrant, 1)
  assert.strictEqual(turnipS1.turnipRocketTurns, 4)
  assert.strictEqual(turnipS2.turnipRocketTurns, 5)

  const p0 = trEng.state.playerTeam[0]
  p0.hp = 300
  const enemySum = createSummonUnit('mavis', 'enemy', 'sum-target-mavis', 'back')
  enemySum.hp = 50
  enemySum.maxHp = 50
  trEng.state.enemySummons.push(enemySum)
  trEng.state.playerDeck.hand = [{ uid: 'trn-1', def: turnipS1, ownerAxieId: p0.id }]
  trEng.playCard('player', 'trn-1', p0.id)

  assert.strictEqual(p0.shield, 15, 'Turnip S1 must grant 15 Shield')
  assert.strictEqual(p0.hp, 345, 'Turnip S1 must heal 45 HP')
  assert.strictEqual(getStatusStacks(p0, 'bulwark'), 1, 'Turnip must grant +1 Bulwark')
  assert.strictEqual(getStatusStacks(p0, 'turnip_rocket'), 4, 'Turnip S1 must grant 4 turns of Turnip Rocket')
  assert.strictEqual(p0.turnipRocket?.dmg, 30, 'Turnip Rocket DMG must be Math.round((15+45)/2) = 30')

  const trEnd = trEng.endTurn('player')
  assert.strictEqual(trEnd.turnipRocketEvents.length, 1, 'Turnip Rocket must fire at owner onTurnEnd')
  assert.strictEqual(
    trEnd.turnipRocketEvents[0].targetId,
    enemySum.id,
    'Turnip Rocket must prioritize enemy Summons first',
  )
  assert.strictEqual(enemySum.hp, 20, 'Turnip Rocket must deal 30 DMG to enemy Summon (50 -> 20)')
  assert.strictEqual(getStatusStacks(p0, 'turnip_rocket'), 3, 'Turnip Rocket must decrement 4 -> 3 after firing')

  // 2. Bulwark grants on Snake Jar / Unko + trigger BEFORE Shield drop
  const bwEng = makeCleanEngine(902)
  const snakeJar = ORIGINS_PART_CARDS['reptile-tail-08'].stage1
  const unko = ORIGINS_PART_CARDS['reptile-horn-02'].stage1
  const bp0 = bwEng.state.playerTeam[0]
  bwEng.state.playerDeck.hand = [
    { uid: 'sj-1', def: snakeJar, ownerAxieId: bp0.id },
    { uid: 'uk-1', def: unko, ownerAxieId: bp0.id },
  ]
  bwEng.playCard('player', 'sj-1', bp0.id)
  bwEng.playCard('player', 'uk-1', bp0.id)
  assert.strictEqual(getStatusStacks(bp0, 'bulwark'), 2, 'Snake Jar + Unko must stack Bulwark to 2')
  assert.strictEqual(bp0.shield, 130, 'Snake Jar (65) + Unko (65) = 130 Shield')

  bwEng.endTurn('player')
  assert.strictEqual(bp0.shield, 130, 'Player Shield must persist through enemy turn until player turn starts')
  const enemyHpsBeforeBw = bwEng.state.enemyTeam.map((e) => e.hp)
  const endEnemyRes = bwEng.endTurn('enemy')
  const expectedBwDmg = Math.round(130 * 0.05 * 2) // 13
  assert(endEnemyRes.bulwarkEvents.length === 3, 'Bulwark must emit events for all 3 enemies')
  for (let i = 0; i < 3; i++) {
    assert.strictEqual(bwEng.state.enemyTeam[i].hp, enemyHpsBeforeBw[i] - expectedBwDmg)
  }
  assert.strictEqual(bp0.shield, 0, 'Player Shield must clear AFTER Bulwark fires')

  // 3. Feather Spear deck scaling: 2 + extraSpears (3 Spears -> 4 Feather, 6 Spears -> 7 Feather)
  const spEng = makeCleanEngine(903)
  const featherSpear = ORIGINS_PART_CARDS['bird-horn-12'].stage1
  const bambooSpear = ORIGINS_PART_CARDS['plant-horn-02'].stage1
  const scalySpear = ORIGINS_PART_CARDS['reptile-horn-04'].stage1
  assert(featherSpear.tags.includes('Spear'), 'Feather Spear must carry Spear tag')
  assert(bambooSpear.tags.includes('Spear'), 'Bamboo Spear must carry Spear tag')
  assert(scalySpear.tags.includes('Spear'), 'Scaly Spear must carry Spear tag')

  const spCaster = spEng.state.playerTeam[0]
  spEng.state.playerDeck.drawPile = [
    { uid: 'sp-d1', def: bambooSpear, ownerAxieId: spCaster.id },
    { uid: 'sp-d2', def: scalySpear, ownerAxieId: spCaster.id },
  ]
  spEng.state.playerDeck.discardPile = []
  spEng.state.playerDeck.hand = [
    { uid: 'sp-h1', def: featherSpear, ownerAxieId: spCaster.id },
  ]
  spEng.playCard('player', 'sp-h1', spEng.state.enemyTeam[0].id)
  assert.strictEqual(
    getStatusStacks(spCaster, 'feather'),
    4,
    '3 total Spears in deck -> 2 + 2 = 4 Feather',
  )

  // 6 total Spears -> 2 + 5 = 7 Feather
  spCaster.statuses = []
  spEng.state.playerDeck.discardPile = []
  spEng.state.playerDeck.drawPile.push(
    { uid: 'sp-d3', def: featherSpear, ownerAxieId: spCaster.id },
    { uid: 'sp-d4', def: bambooSpear, ownerAxieId: spCaster.id },
    { uid: 'sp-d5', def: scalySpear, ownerAxieId: spCaster.id },
  )
  spEng.state.playerDeck.hand = [
    { uid: 'sp-h2', def: featherSpear, ownerAxieId: spCaster.id },
  ]
  spEng.playCard('player', 'sp-h2', spEng.state.enemyTeam[0].id)
  assert.strictEqual(
    getStatusStacks(spCaster, 'feather'),
    7,
    '6 total Spears in deck -> 2 + 5 = 7 Feather',
  )

  console.log(
    '[check-turnip-bulwark-spear] PASS',
    JSON.stringify({
      turnipRocket: { s1Dmg: p0.turnipRocket?.dmg ?? 30, target: 'summon', turnsLeft: getStatusStacks(p0, 'turnip_rocket') },
      bulwark: { stacks: getStatusStacks(bp0, 'bulwark'), dmgPerEnemy: expectedBwDmg },
      featherSpear: { threeSpears: 4, sixSpears: 7 },
    }),
  )
} finally {
  fs.rmSync(OUT_DIR, { recursive: true, force: true })
}
