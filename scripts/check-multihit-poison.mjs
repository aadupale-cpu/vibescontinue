import assert from 'node:assert'
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const PROJECT_ROOT = path.resolve(__dirname, '..')
const OUT_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'origins-multihit-check-'))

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
    FEATHER_DAGGER_CARD,
    createStarterTeams,
    addUnitStatus,
    getStatusStacks,
  } = require(path.join(ENG_DIR, 'index.js'))

  // 1. Audit all 13 named multi-hit & AoE cards for accurate hits + hitTargetMode
  const expectedAudit = [
    ['bird-tail-04', 'Feather Fan', 3, 'single'],
    ['bird-eyes-08', 'Little Owl', 2, 'single'],
    ['bird-ears-06', 'Little Owl', 2, 'single'],
    ['bird-mouth-10', 'Little Owl', 2, 'single'],
    ['bird-horn-06', 'Trump', 4, 'single'],
    ['bird-horn-10', 'Wing Horn', 4, 'randomEnemy'],
    ['bird-back-12', 'Tri Feather', 3, 'randomEnemy'],
    ['reptile-back-04', 'Tri Spikes', 3, 'randomEnemy'],
    ['bug-tail-04', 'Twin Tail', 1, 'single'],
    ['beast-back-12', 'Furball', 2, 'single'],
    ['reptile-mouth-04', 'Kotaro', 2, 'randomEnemy'],
    ['beast-horn-08', 'Pocky', 2, 'single'],
    ['aquatic-back-12', 'Perch', 1, 'aoeAllEnemies'],
    ['bug-ears-12', 'Earwing', 1, 'aoeAllEnemies'],
  ]
  for (const [id, name, hits, mode] of expectedAudit) {
    const c = ORIGINS_PART_CARDS[id]?.stage1
    assert(c, `Missing card ${id}`)
    assert.strictEqual(c.name, name, `Name mismatch for ${id}`)
    assert.strictEqual(c.hits, hits, `${name} (${id}) expected hits=${hits}, got ${c.hits}`)
    assert.strictEqual(
      c.hitTargetMode,
      mode,
      `${name} (${id}) expected hitTargetMode=${mode}, got ${c.hitTargetMode}`,
    )
  }
  assert.strictEqual(FEATHER_DAGGER_CARD.hits, 2, 'Feather Dagger must have hits=2')
  assert.strictEqual(FEATHER_DAGGER_CARD.hitTargetMode, 'single')

  const makeCleanEngine = (seed) => {
    const teams = createStarterTeams()
    for (const u of [...teams.playerTeam, ...teams.enemyTeam]) {
      u.rune = null
      u.charms = []
      u.statuses = []
      u.hp = 600
      u.maxHp = 600
      u.shield = 0
    }
    const eng = new BattleEngine(seed, teams, 'origins')
    eng.state.playerEnergy = 20
    eng.state.playerDeck.hand = []
    return eng
  }

  // 2. Little Owl: Ambush, 2 base hits + littleOwlBonusHits (up to +5 -> 7 max hits) + mid-volley Taunt re-roll
  const owlEng = makeCleanEngine(101)
  const owlAttacker = owlEng.state.playerTeam[0]
  const owlDef = ORIGINS_PART_CARDS['bird-mouth-10'].stage1
  assert(owlDef.tags.includes('Ambush'), 'Little Owl must carry Ambush tag')
  assert.strictEqual(owlDef.targetType, 'enemy_backdoor')

  const observedOwlHits = []
  for (let cast = 0; cast < 7; cast++) {
    for (const e of owlEng.state.enemyTeam) {
      e.hp = 600
      e.shield = 0
      e.statuses = []
    }
    const uid = `owl-${cast}`
    owlEng.state.playerDeck.hand.push({ uid, def: owlDef, ownerAxieId: owlAttacker.id })
    const res = owlEng.playCard('player', uid, owlEng.state.enemyTeam[2].id)
    observedOwlHits.push(res.hitSteps.length)
  }
  assert.deepStrictEqual(
    observedOwlHits,
    [2, 3, 4, 5, 6, 7, 7],
    `Little Owl must ramp 2->3->4->5->6->7->7, got ${JSON.stringify(observedOwlHits)}`,
  )
  assert.strictEqual(owlAttacker.littleOwlBonusHits, 5, 'littleOwlBonusHits must cap at 5')

  // Mid-volley re-roll respecting Taunt: primary backdoor dies on hit 1, remaining hits MUST hit Taunted enemy!
  owlEng.state.enemyTeam[2].hp = 20 // dies on hit 1
  owlEng.state.enemyTeam[0].hp = 400
  owlEng.state.enemyTeam[1].hp = 400
  owlEng.state.enemyTeam[1].statuses = [{ id: 'taunt', name: 'Taunt', stacks: 2, kind: 'buff' }]
  owlEng.state.playerDeck.hand.push({ uid: 'owl-reroll', def: owlDef, ownerAxieId: owlAttacker.id })
  const rerollRes = owlEng.playCard('player', 'owl-reroll', owlEng.state.enemyTeam[2].id)
  assert.strictEqual(rerollRes.hitSteps.length, 7, 'Capped Little Owl must still fire all 7 hits')
  assert.strictEqual(rerollRes.hitSteps[0].targetId, owlEng.state.enemyTeam[2].id)
  assert.strictEqual(rerollRes.hitSteps[0].ko, true)
  for (let h = 1; h < rerollRes.hitSteps.length; h++) {
    assert.strictEqual(
      rerollRes.hitSteps[h].targetId,
      owlEng.state.enemyTeam[1].id,
      `Mid-volley re-roll hit #${h + 1} must respect Taunt on enemyTeam[1]`,
    )
  }

  // 3. Feather Fan: 3 base hits + up to 3 Feather consumed -> 6 max hits
  const fanEng = makeCleanEngine(202)
  const fanAttacker = fanEng.state.playerTeam[0]
  const fanDef = ORIGINS_PART_CARDS['bird-tail-04'].stage1
  assert(fanDef.tags.includes('Ambush'), 'Feather Fan must carry Ambush tag')
  fanEng.state.playerDeck.hand.push({ uid: 'fan-0', def: fanDef, ownerAxieId: fanAttacker.id })
  const fan0Res = fanEng.playCard('player', 'fan-0', fanEng.state.enemyTeam[2].id)
  assert.strictEqual(fan0Res.hitSteps.length, 3, 'Feather Fan with 0 Feather must deal 3 hits')

  addUnitStatus(fanAttacker, { id: 'feather', name: 'Feather', stacks: 5, kind: 'buff' })
  fanEng.state.playerDeck.hand.push({ uid: 'fan-3', def: fanDef, ownerAxieId: fanAttacker.id })
  const fan3Res = fanEng.playCard('player', 'fan-3', fanEng.state.enemyTeam[2].id)
  assert.strictEqual(fan3Res.hitSteps.length, 6, 'Feather Fan with 5 Feather must consume 3 and deal 6 hits')
  assert.strictEqual(getStatusStacks(fanAttacker, 'feather'), 2, 'Feather Fan must leave 5-3=2 Feather')

  // 4. Wing Horn: 4 random hits, respects Taunt + re-rolls on mid-volley death, adds Feather Dagger on kill or <50% HP
  const whEng = makeCleanEngine(303)
  const whAttacker = whEng.state.playerTeam[0]
  const whDef = ORIGINS_PART_CARDS['bird-horn-10'].stage1
  assert(whDef.description.includes('< 50% HP'), `Wing Horn description must preserve '< 50% HP': ${whDef.description}`)
  // Enemy 0 has Taunt and 25 HP (dies on hit 1 -> KO dagger!), Enemies 1 & 2 are at 200/600 HP (<50% HP -> dagger on every hit!)
  whEng.state.enemyTeam[0].hp = 25
  whEng.state.enemyTeam[0].statuses = [{ id: 'taunt', name: 'Taunt', stacks: 2, kind: 'buff' }]
  whEng.state.enemyTeam[1].hp = 200
  whEng.state.enemyTeam[2].hp = 200
  whEng.state.playerDeck.hand.push({ uid: 'wh-1', def: whDef, ownerAxieId: whAttacker.id })
  const whRes = whEng.playCard('player', 'wh-1', whEng.state.enemyTeam[0].id)
  assert.strictEqual(whRes.hitSteps.length, 4, 'Wing Horn must fire 4 hits')
  assert.strictEqual(whRes.hitSteps[0].targetId, whEng.state.enemyTeam[0].id, 'Hit 1 must respect Taunt')
  assert.strictEqual(whRes.hitSteps[0].ko, true, 'Hit 1 must KO 25 HP Taunt target')
  assert(
    whRes.hitSteps.slice(1).every((s) => s.targetId !== whEng.state.enemyTeam[0].id),
    'Remaining Wing Horn hits must re-roll living enemies after Taunt target dies',
  )
  const daggersInHand = whEng.state.playerDeck.hand.filter((c) => c.def.id === 'token-feather-dagger')
  assert.strictEqual(daggersInHand.length, 4, 'Wing Horn must add 4 Feather Daggers (1 KO + 3 hits on <50% HP targets)')
  assert.strictEqual(whRes.daggersAdded, 4)

  // Verify Wing Horn adds 0 Feather Daggers when all targets are healthy (>50% HP) and none die
  const whHealthyEng = makeCleanEngine(304)
  const whHealthyAtk = whHealthyEng.state.playerTeam[0]
  whHealthyEng.state.playerDeck.hand.push({ uid: 'wh-healthy', def: whDef, ownerAxieId: whHealthyAtk.id })
  const whHealthyRes = whHealthyEng.playCard('player', 'wh-healthy', whHealthyEng.state.enemyTeam[0].id)
  assert.strictEqual(whHealthyRes.hitSteps.length, 4)
  assert.strictEqual(whHealthyRes.daggersAdded ?? 0, 0, 'Wing Horn must add 0 Feather Daggers vs healthy (>50% HP) non-KO targets')

  // 5. Poison apply + onTurnStart tick (-3X Pure DMG ignoring Shield + X -> X-1 decrement + poisonTicks event)
  const poiEng = makeCleanEngine(404)
  const poiAttacker = poiEng.state.playerTeam[0]
  const yamDef = ORIGINS_PART_CARDS['plant-tail-08'].stage1
  poiEng.state.enemyTeam[0].shield = 120
  poiEng.state.playerDeck.hand.push({ uid: 'yam-1', def: yamDef, ownerAxieId: poiAttacker.id })
  const yamRes = poiEng.playCard('player', 'yam-1', poiEng.state.enemyTeam[0].id)
  assert.strictEqual(yamRes.poisonAppliedTargetIds?.length, 3, 'Yam AoE must report Poison applied to all 3 enemies')
  const hpBeforePoisonTick = poiEng.state.enemyTeam[0].hp
  const stacksBeforeTick = getStatusStacks(poiEng.state.enemyTeam[0], 'poison')
  assert.strictEqual(stacksBeforeTick, 3)

  const endRes = poiEng.endTurn('player')
  assert.strictEqual(endRes.poisonTicks.length, 3, 'endTurn must emit 3 PoisonTickEvents at enemy turn start')
  const tick0 = endRes.poisonTicks.find((t) => t.unitId === poiEng.state.enemyTeam[0].id)
  assert(tick0, 'Expected PoisonTickEvent for enemy 0')
  assert.strictEqual(tick0.damage, 9, '3 Poison stacks must deal 3*3 = 9 Pure HP damage')
  assert.strictEqual(tick0.stacksBefore, 3)
  assert.strictEqual(tick0.stacksAfter, 2)
  assert.strictEqual(poiEng.state.enemyTeam[0].hp, hpBeforePoisonTick - 9, 'Poison tick must bypass Shield and deal Pure HP loss')
  assert.strictEqual(getStatusStacks(poiEng.state.enemyTeam[0], 'poison'), 2, 'Poison stacks must decrement 3 -> 2')

  console.log(
    '[check-multihit-poison] PASS',
    JSON.stringify({
      auditedCards: expectedAudit.length + 1,
      littleOwlRamp: observedOwlHits,
      featherFanHits: { zeroFeather: fan0Res.hitSteps.length, threeFeather: fan3Res.hitSteps.length },
      wingHorn: { hits: whRes.hitSteps.length, daggersOnTrigger: whRes.daggersAdded, daggersOnHealthy: whHealthyRes.daggersAdded ?? 0 },
      poisonTick: { damage: tick0.damage, stacks: `${tick0.stacksBefore}->${tick0.stacksAfter}` },
    }),
  )
} finally {
  fs.rmSync(OUT_DIR, { recursive: true, force: true })
}
