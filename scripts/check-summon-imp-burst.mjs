import assert from 'node:assert'
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const PROJECT_ROOT = path.resolve(__dirname, '..')
const OUT_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'origins-summon-imp-burst-'))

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
    SUMMON_CATALOG,
    createStarterTeams,
    getStatusStacks,
    isInFuryForm,
  } = require(path.join(ENG_DIR, 'index.js'))

  // 1. Verify all 8 Summoner Spine files exist in public/assets/summoners/
  for (const [id, def] of Object.entries(SUMMON_CATALOG)) {
    for (const ext of ['.atlas', '.png', '.skel']) {
      const p = path.resolve(PROJECT_ROOT, `public/assets/summoners/${def.assetFolder}/${def.assetBase}${ext}`)
      assert(fs.existsSync(p), `Missing Summoner asset for ${id}: ${p}`)
    }
  }
  assert.strictEqual(SUMMON_CATALOG.mushroom.assetFolder, 'mushroom')
  assert.strictEqual(SUMMON_CATALOG.mushroom.assetBase, 'Mushroom')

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

  // 2. Shiitake spawns `mushroom` (Mushroom Spine key, NOT trunk), heals all living allies for mushroom.maxHp at turn end, and loses 35% Max HP
  const shiiEng = makeCleanEngine(501)
  const shiiDef = ORIGINS_PART_CARDS['plant-back-04'].stage1
  assert.strictEqual(shiiDef.name, 'Shiitake')
  assert.strictEqual(shiiDef.summon?.id, 'mushroom', 'Shiitake must map strictly to mushroom')
  shiiEng.state.playerTeam.forEach((u) => {
    u.hp = 200
    u.maxHp = 400
  })
  shiiEng.state.playerDeck.hand.push({
    uid: 'shii-1',
    def: shiiDef,
    ownerAxieId: shiiEng.state.playerTeam[0].id,
  })
  const shiiPlay = shiiEng.playCard('player', 'shii-1', shiiEng.state.playerTeam[0].id)
  assert.strictEqual(shiiPlay.summoned?.summonId, 'mushroom', 'Must spawn mushroom, never trunk')
  assert.strictEqual(shiiPlay.summoned?.assetFolder, 'mushroom')
  assert.strictEqual(shiiPlay.summoned?.assetBase, 'Mushroom')
  const mushMaxHp = shiiPlay.summoned.maxHp
  assert.strictEqual(mushMaxHp, shiiDef.heal, 'Mushroom maxHp must scale from Shiitake Heal stat')

  shiiEng.endTurn('player')
  for (const u of shiiEng.state.playerTeam) {
    assert.strictEqual(u.hp, 200 + mushMaxHp, `Living ally must heal for mushroom.maxHp (${mushMaxHp}) at turn end`)
  }
  const mushAfter = shiiEng.state.playerSummons.find((s) => s.summonId === 'mushroom')
  assert(mushAfter, 'Mushroom should survive first 35% decay')
  assert.strictEqual(
    mushAfter.hp,
    mushMaxHp - Math.round(mushMaxHp * 0.35),
    'Mushroom must lose Math.round(maxHp * 0.35) HP at turn end',
  )

  // 3. Imp (Beast Horn): 0 Rage -> base DMG, rage === 0, fury === false; In Fury -> +35 bonus DMG
  const impEng = makeCleanEngine(601)
  const impDef = ORIGINS_PART_CARDS['beast-horn-04'].stage1
  const beast = impEng.state.playerTeam[1]
  const enemy0 = impEng.state.enemyTeam[0]
  assert.strictEqual(impDef.name, 'Imp')
  assert.strictEqual(impDef.statusApply, undefined, 'Imp must NOT directly apply fury status')
  assert.strictEqual(impDef.furyBonusDamage, 35, 'Imp must have furyBonusDamage = 35')

  impEng.state.playerDeck.hand.push({ uid: 'imp-0', def: impDef, ownerAxieId: beast.id })
  const imp0Res = impEng.playCard('player', 'imp-0', enemy0.id)
  assert.strictEqual(imp0Res.targets[0].damageDealt, impDef.damage, 'Imp with 0 Rage must deal exact base DMG')
  assert.strictEqual(getStatusStacks(beast, 'rage'), 0, 'Imp must leave rage === 0')
  assert.strictEqual(isInFuryForm(beast), false, 'Imp must leave fury === false')

  // Now put Beast into Fury Form naturally via 10 Rage -> Imp deals (base + 35) * 1.5
  enemy0.hp = 400
  beast.statuses = [{ id: 'fury', name: 'Fury Form', stacks: 1, kind: 'buff' }]
  beast.furyActive = true
  impEng.state.playerDeck.hand.push({ uid: 'imp-fury', def: impDef, ownerAxieId: beast.id })
  const impFuryRes = impEng.playCard('player', 'imp-fury', enemy0.id)
  const expectedFuryDmg = Math.round((impDef.damage + 35) * 1.5)
  assert.strictEqual(
    impFuryRes.targets[0].damageDealt,
    expectedFuryDmg,
    `Imp in Fury Form must deal +35 bonus ATK (${expectedFuryDmg})`,
  )

  // 4. Energy Burst applies starting NEXT turn (Lv.1 -> +1E next turn, Lv.2 -> +1 Draw next turn)
  const ebEng = makeCleanEngine(701)
  ebEng.state.playerEnergy = 2
  ebEng.state.playerMaxEnergy = 2
  ebEng.state.playerBurst = { fragments: 5, maxFragments: 6, level: 0, burstReady: false }
  const atk1Def = {
    ...impDef,
    id: 'eb-ping',
    name: 'Ping',
    cost: 1,
    damage: 20,
    furyBonusDamage: undefined,
  }
  ebEng.state.playerDeck.hand = [{ uid: 'eb-1', def: atk1Def, ownerAxieId: ebEng.state.playerTeam[0].id }]
  const ebRes1 = ebEng.playCard('player', 'eb-1', ebEng.state.enemyTeam[0].id)
  assert.strictEqual(ebRes1.energyBurstTriggered, true, '5 + 1 = 6 fragments must trigger Burst Lv.1')
  assert.strictEqual(ebEng.state.playerBurst.level, 1)
  assert.strictEqual(ebEng.state.playerEnergy, 1, 'Current-turn energy must remain 2 - 1 = 1 (no +1 immediate energy)')
  assert.strictEqual(ebEng.state.playerDeck.hand.length, 0, 'Current-turn hand must NOT draw immediately')

  // End Turn 1 (1 unspent energy -> +2 frags -> 2/9) & Enemy Turn 1 -> P1 Turn 2 starts with base 2E + 1 Burst = 3E, 4 Draw
  ebEng.endTurn('player')
  ebEng.state.enemyEnergy = 0
  ebEng.endTurn('enemy')
  assert.strictEqual(ebEng.state.turnCount.player, 2)
  assert.strictEqual(ebEng.state.playerMaxEnergy, 3, 'Turn 2 must have base 2E + 1 Burst = 3E')
  assert.strictEqual(ebEng.state.playerEnergy, 3, 'Turn 2 must start with 3 Energy')
  assert.strictEqual(ebEng.state.playerDeck.hand.length, 4, 'Lv.1 Burst grants +0 extra draw (base 4)')

  // Trigger Burst Lv.2 mid-turn on Turn 2 -> no immediate draw, then Turn 3 starts with +1 Draw (4 + 1 = 5)!
  ebEng.state.playerBurst.fragments = 8
  ebEng.state.playerDeck.hand = [{ uid: 'eb-2', def: atk1Def, ownerAxieId: ebEng.state.playerTeam[0].id }]
  const ebRes2 = ebEng.playCard('player', 'eb-2', ebEng.state.enemyTeam[0].id)
  assert.strictEqual(ebRes2.energyBurstTriggered, true)
  assert.strictEqual(ebEng.state.playerBurst.level, 2)
  assert.strictEqual(ebEng.state.playerEnergy, 2, 'Current-turn energy must remain 3 - 1 = 2')
  assert.strictEqual(ebEng.state.playerDeck.hand.length, 0, 'Burst Lv.2 must NOT draw immediately')

  ebEng.endTurn('player')
  ebEng.state.enemyEnergy = 0
  ebEng.endTurn('enemy')
  assert.strictEqual(ebEng.state.turnCount.player, 3)
  assert.strictEqual(ebEng.state.playerEnergy, 4, 'Turn 3 must start with base 2E + 2 Burst = 4E')
  assert.strictEqual(ebEng.state.playerDeck.hand.length, 5, 'Turn 3 with Burst Lv.2 must draw base 4 + 1 = 5 cards')

  console.log(
    '[check-summon-imp-burst] PASS',
    JSON.stringify({
      summonersVerified: Object.keys(SUMMON_CATALOG).length,
      shiitake: { summonId: shiiPlay.summoned.summonId, maxHp: mushMaxHp, hpAfterDecay: mushAfter.hp },
      imp: { baseDmg: imp0Res.targets[0].damageDealt, furyDmg: impFuryRes.targets[0].damageDealt },
      energyBurst: { lv1NextTurnEnergy: 3, lv2NextTurnDraw: 5 },
    }),
  )
} finally {
  fs.rmSync(OUT_DIR, { recursive: true, force: true })
}
