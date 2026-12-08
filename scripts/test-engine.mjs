import assert from 'node:assert'
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const PROJECT_ROOT = path.resolve(__dirname, '..')
const OUT_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'origins-engine-test-'))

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
      '--skipLibCheck',
    ],
    { cwd: PROJECT_ROOT, stdio: 'pipe' },
  )

  const require = createRequire(import.meta.url)
  const {
    RUNES_CATALOG,
    CHARMS_CATALOG,
    calculateAxiePP,
    validateTeamLoadout,
    getRuneById,
    getCharmById,
    BattleEngine,
    chooseNextAiMove,
    createStarterTeams,
  } = require(path.join(OUT_DIR, 'index.js'))

  // 1. Catalog counts & class coverage
  assert(RUNES_CATALOG.length >= 24, `Expected >=24 Runes, got ${RUNES_CATALOG.length}`)
  assert(CHARMS_CATALOG.length >= 24, `Expected >=24 Charms, got ${CHARMS_CATALOG.length}`)
  const runeClasses = new Set(RUNES_CATALOG.map((r) => r.cls))
  for (const cls of ['Neutral', 'Beast', 'Aquatic', 'Plant', 'Bird', 'Bug', 'Reptile', 'Mech', 'Dawn', 'Dusk']) {
    assert(runeClasses.has(cls), `Missing Rune class: ${cls}`)
  }

  // 2. PP calculation (9-15 PP)
  const pureBeastPP = calculateAxiePP({
    axieClass: 'Beast',
    combo: {
      body: 'body-normal',
      eyes: 'beast-02',
      ears: 'beast-02',
      horn: 'beast-02',
      mouth: 'beast-02',
      back: 'beast-02',
      tail: 'beast-02',
      colorVariant: 0,
    },
  })
  assert.strictEqual(pureBeastPP.totalPP, 15)
  const offClassPP = calculateAxiePP({
    axieClass: 'Beast',
    combo: {
      body: 'body-normal',
      eyes: 'aquatic-02',
      ears: 'plant-02',
      horn: 'bird-02',
      mouth: 'bug-02',
      back: 'reptile-02',
      tail: 'aquatic-04',
      colorVariant: 0,
    },
  })
  assert.strictEqual(offClassPP.totalPP, 9)

  // 3. Loadout validation (class mismatch, uniquePerTeam, PP cap)
  const { playerTeam } = createStarterTeams()
  const validRes = validateTeamLoadout(playerTeam)
  assert.strictEqual(validRes.valid, true, `Starter team should be valid: ${validRes.errors.join('; ')}`)

  const badTeam = structuredClone(playerTeam)
  badTeam[0].rune = { id: 'endless-anger', name: 'Endless Anger', axieClass: 'Beast', description: '' }
  badTeam[1].charms = [
    getCharmById('vampiric-fang'),
    getCharmById('vampiric-fang'),
    getCharmById('mech-servo'),
    getCharmById('dusk-sigil'),
    getCharmById('dawn-halo'),
    getCharmById('reptile-scale'),
  ].map((c) => ({ id: c.id, name: c.name, axieClass: c.cls, description: c.desc }))
  const badRes = validateTeamLoadout(badTeam)
  assert.strictEqual(badRes.valid, false, 'Invalid team should fail validation')
  assert(badRes.errors.length >= 3, 'Expected multiple validation errors')

  // 4. Asymmetric Energy Ramp (P1 1->2->3, P2 2->2->3 + Energy Shard) + Rune hooks
  const engine = new BattleEngine(2026)
  assert.strictEqual(engine.state.playerMaxEnergy, 1, 'P1 Turn 1 energy must be 1')
  assert.strictEqual(engine.state.enemyMaxEnergy, 2, 'P2 Turn 1 energy must be 2')
  assert(
    engine.state.enemyDeck.hand.some((c) => c.def.id === 'token-energy-shard'),
    'P2 Turn 1 hand must contain Energy Shard',
  )

  // Verify Leafy Shield / Endless Anger battle start & turn start hooks
  assert(
    engine.state.playerTeam[1].statuses.some((s) => s.id === 'rage'),
    'Endless Anger should grant Rage at battle start',
  )
  assert(
    engine.state.playerTeam[0].statuses.some((s) => s.id === 'bubble'),
    'Heart of Ocean should grant Bubble at turn start',
  )

  // 5. Full AI vs AI simulation to completion
  const aiEngine = new BattleEngine(424242)
  let turns = 0
  let totalCardsPlayed = 0
  let secretsTriggered = 0
  let burstsTriggered = 0

  while (!aiEngine.state.winner && turns < 40) {
    turns++
    const side = aiEngine.state.activeTeam
    while (true) {
      const move = chooseNextAiMove(aiEngine, side)
      if (!move) break
      const res = aiEngine.playCard(side, move.cardUid, move.targetId)
      totalCardsPlayed++
      secretsTriggered += res.secretsTriggered.length
      if (res.energyBurstTriggered) burstsTriggered++
      if (aiEngine.state.winner) break
    }
    if (!aiEngine.state.winner) {
      aiEngine.endTurn(side)
    }
  }

  assert(aiEngine.state.winner === 'player' || aiEngine.state.winner === 'enemy', 'AI vs AI must finish')
  assert(totalCardsPlayed > 10, 'AI vs AI must play cards')
  assert(burstsTriggered > 0, 'Energy Burst must trigger during match')

  // Verify getRuneById works
  assert(getRuneById('thorn-bark')?.onTakeHit, 'Thorn Bark must have onTakeHit hook')

  // 6. Origins Mode tactical positioning & Summons vs Classic Mode
  const { createSummonUnit, getValidBoardTargets } = require(path.join(OUT_DIR, 'board.js'))
  const originsEngine = new BattleEngine(9090, undefined, 'origins')
  assert.strictEqual(originsEngine.state.ruleset, 'origins')
  const enemyTrunk = createSummonUnit('trunk', 'enemy', 'sum-test-trunk')
  originsEngine.state.enemySummons.push(enemyTrunk)
  const frontTargets = getValidBoardTargets(
    'origins',
    { targetType: 'enemy' },
    originsEngine.state.playerTeam,
    originsEngine.state.enemyTeam,
    originsEngine.state.enemySummons,
    originsEngine.state.playerTeam[0],
  )
  assert.strictEqual(frontTargets.length, 1)
  assert.strictEqual(frontTargets[0].kind, 'summon', 'Origins front-row attack must target Front Summon first')

  const backdoorTargets = getValidBoardTargets(
    'origins',
    { targetType: 'enemy_backdoor' },
    originsEngine.state.playerTeam,
    originsEngine.state.enemyTeam,
    originsEngine.state.enemySummons,
    originsEngine.state.playerTeam[0],
  )
  assert.strictEqual(backdoorTargets[0].unit.slot, 2, 'Backdoor/Snipe must target Back Axie (slot 2)')

  const aoeTargets = getValidBoardTargets(
    'origins',
    { targetType: 'all_enemies' },
    originsEngine.state.playerTeam,
    originsEngine.state.enemyTeam,
    originsEngine.state.enemySummons,
    originsEngine.state.playerTeam[0],
  )
  assert.strictEqual(aoeTargets.length, 4, 'Origins AoE must hit all 3 enemy Axies + Summon')

  const classicTargets = getValidBoardTargets(
    'classic',
    { targetType: 'enemy' },
    originsEngine.state.playerTeam,
    originsEngine.state.enemyTeam,
    originsEngine.state.enemySummons,
    originsEngine.state.playerTeam[0],
  )
  assert.strictEqual(classicTargets.length, 3, 'Classic Mode must allow free targeting of all 3 enemy Axies')

  // Verify free Summon placement via slot:front / slot:back override
  const summonCard = originsEngine.state.playerDeck.hand.find((c) => c.def.summon)
    ?? originsEngine.state.playerDeck.drawPile.find((c) => c.def.summon)
  if (summonCard) {
    if (!originsEngine.state.playerDeck.hand.includes(summonCard)) {
      originsEngine.state.playerDeck.hand.push(summonCard)
    }
    originsEngine.state.playerEnergy = Math.max(originsEngine.state.playerEnergy, summonCard.def.cost)
    const chosenSlot = summonCard.def.summon.slot === 'front' ? 'back' : 'front'
    assert.strictEqual(originsEngine.canPlayCard('player', summonCard.uid, `slot:${chosenSlot}`), true)
    const playRes = originsEngine.playCard('player', summonCard.uid, `slot:${chosenSlot}`)
    assert.strictEqual(playRes.summoned?.slot, chosenSlot, 'Summon must spawn in player-chosen slot')
  }

  // 7. Phase 7: All 14 Preset Teams simulation + Randomizer + Archetype checks
  const {
    TEAM_PRESETS,
    buildPresetBattleTeam,
    randomizeTeam,
    toAxieUnit,
    addUnitStatusStacks,
    tryTriggerFuryForm,
    tryDetonateBubbleBomb,
    applyOriginsHeal,
  } = require(path.join(OUT_DIR, 'index.js'))

  assert.strictEqual(TEAM_PRESETS.length, 14, `Expected 14 presets, got ${TEAM_PRESETS.length}`)

  // Verify Pure & Chaos Randomizer produce PP/Rune/Charm legal teams
  for (const rMode of ['pure', 'chaos']) {
    const rndRecords = randomizeTeam(rMode)
    const rndUnits = rndRecords.map((r, i) => toAxieUnit(r, 'player', i))
    const rndVal = validateTeamLoadout(rndUnits)
    assert.strictEqual(rndVal.valid, true, `Randomizer (${rMode}) failed validation: ${rndVal.errors.join('; ')}`)
  }

  // Simulate matches across ALL 14 Preset Teams
  for (let i = 0; i < TEAM_PRESETS.length; i++) {
    const p1 = TEAM_PRESETS[i]
    const p2 = TEAM_PRESETS[(i + 1) % TEAM_PRESETS.length]
    const sim = new BattleEngine(
      7000 + i,
      {
        playerTeam: buildPresetBattleTeam(p1, 'player'),
        enemyTeam: buildPresetBattleTeam(p2, 'enemy'),
      },
      'origins',
    )
    let simTurns = 0
    while (!sim.state.winner && simTurns < 40) {
      simTurns++
      const s = sim.state.activeTeam
      while (true) {
        const mv = chooseNextAiMove(sim, s)
        if (!mv) break
        sim.playCard(s, mv.cardUid, mv.targetId)
        if (sim.state.winner) break
      }
      if (!sim.state.winner) sim.endTurn(s)
    }
    assert(sim.state.winner === 'player' || sim.state.winner === 'enemy', `Preset ${p1.id} match did not finish`)
  }

  // Verify Fury Form, Bubble Bomb, Leaf Excess Heal->Shield
  const archTest = new BattleEngine(555, undefined, 'origins')
  const front = archTest.state.playerTeam[0]
  front.statuses.push({ id: 'rage', name: 'Rage', stacks: 10, kind: 'buff' })
  const energyBefore = archTest.state.playerEnergy
  assert.strictEqual(tryTriggerFuryForm(front, 'player', archTest.state), true)
  assert.strictEqual(archTest.state.playerEnergy, energyBefore + 1, 'Fury Form must grant +1 Energy')

  addUnitStatusStacks(front, 'bubble', 'Bubble', 3, 'buff')
  const bombDmg = tryDetonateBubbleBomb(front, archTest.state.enemyTeam)
  assert(bombDmg > 0, 'Bubble Bomb must deal AoE damage at 3+ stacks')

  addUnitStatusStacks(front, 'leaf', 'Leaf', 1, 'buff')
  front.hp = front.maxHp - 5
  const shieldBefore = front.shield
  const healRes = applyOriginsHeal(front, 25)
  assert.strictEqual(healRes.healed, 5)
  assert.strictEqual(healRes.shieldFromExcess, 20)
  assert.strictEqual(front.shield, shieldBefore + 20)

  // 8. Phase 8: Progression, Sandbox 1337, Sanctuary AFK Harvest, 5-Slot Shop, 10-Battle Meta Morph
  execFileSync(
    process.execPath,
    [
      path.resolve(PROJECT_ROOT, 'node_modules/typescript/bin/tsc'),
      path.resolve(PROJECT_ROOT, 'src/meta/index.ts'),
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
  process.env.NODE_PATH = path.resolve(PROJECT_ROOT, 'node_modules')
  require('node:module').Module._initPaths()
  const {
    GachaStore,
    ProgressionStore,
    SanctuaryStore,
    SSR_PITY_THRESHOLD,
    SALVAGE_RARE_SHARDS,
    BANNER_CONFIG,
    getSsrRate,
    generateFiveShopSlots,
    isPureCombo,
    applyPartMorph,
    decrementBattleMorphs,
    EXCLUSIVE_STARTER_NAMES,
  } = require(path.join(OUT_DIR, 'meta/index.js'))
  const { RosterStore, buildCardsForCombo } = require(path.join(OUT_DIR, 'engine/index.js'))

  const testRoster = new RosterStore()
  const testGacha = new GachaStore()
  const testProg = new ProgressionStore()
  assert.strictEqual(testGacha.wallet.shards, 300, 'Progression starter shards must be 300')
  assert.strictEqual(testGacha.wallet.tickets, 2, 'Progression starter tickets must be 2')
  assert.strictEqual(testProg.isSandbox(), false)
  assert.strictEqual(testProg.getMaxSanctuarySlots(), 3)
  assert.strictEqual(testRoster.list().length, 1, 'Initial roster must start with 1 randomized beginner Axie')
  const starterAxie = testRoster.list()[0]
  assert(
    ['Beast', 'Plant', 'Bird'].includes(starterAxie.axieClass),
    `Beginner Axie class must be Beast, Plant, or Bird (got ${starterAxie.axieClass})`,
  )
  assert.strictEqual(testRoster.buildBattleTeams().playerTeam.length, 1, 'Initial Home/Battle team must have 1 Axie')

  // Verify 5-Slot Shop guarantees across 5 rolls
  for (let roll = 0; roll < 5; roll++) {
    const slots = generateFiveShopSlots()
    assert.strictEqual(slots.length, 5)
    assert.strictEqual(slots[1].kind, 'pure')
    assert.strictEqual(isPureCombo(slots[1].record.axieClass, slots[1].record.combo), true, 'Shop Slot 2 must be Pure')
    assert.strictEqual(slots[4].kind, 'collectible')
    assert.strictEqual(isPureCombo(slots[4].record.axieClass, slots[4].record.combo), false, 'Shop Slot 5 must NOT be Pure')
    for (const s of slots) {
      assert(!EXCLUSIVE_STARTER_NAMES.has(s.record.name.toLowerCase()), 'Shop must exclude Mission-exclusive Starters')
    }
  }

  // Verify 10-battle Meta Morph countdown & auto-revert
  const targetAxie = testRoster.list()[0]
  assert.strictEqual(applyPartMorph(testRoster, targetAxie.id, 'Horn', 'bird-06', testGacha, false), true)
  const morphedRec = testRoster.get(targetAxie.id)
  assert.strictEqual(morphedRec.morph.battlesLeft, 10)
  const morphedCards = buildCardsForCombo(morphedRec.axieClass, morphedRec.combo, morphedRec.morph)
  assert.strictEqual(morphedCards.find((c) => c.partSlot === 'Horn').axieClass, 'Bird')
  for (let b = 0; b < 10; b++) {
    decrementBattleMorphs(testRoster, [targetAxie.id])
  }
  assert.strictEqual(testRoster.get(targetAxie.id).morph, null, 'Meta Morph must revert after 10 battles')

  // Verify Sandbox 1337 toggle unlocks all 19 Starters + 8 Sanctuary slots + Sanctuary 8x AFK harvest
  const sb = testProg.trySetSandboxCode('1337', testRoster)
  assert.strictEqual(sb.ok && sb.enabled, true)
  assert.strictEqual(testProg.getMaxSanctuarySlots(), 8)
  assert(testRoster.list().length >= 19, 'Sandbox 1337 must unlock all 19 Starters')

  const testSanc = new SanctuaryStore(testRoster)
  const pureEight = testRoster.list().filter((r) => r.axieClass === 'Beast' || r.axieClass === 'Plant' || r.axieClass === 'Aquatic').slice(0, 8)
  testSanc.data.sanctuaryIds = pureEight.map((r) => r.id)
  pureEight.forEach((r) => {
    testSanc.petsForTest = testSanc.ensurePet(r.id)
    testSanc.petsForTest.happiness = 85
  })
  const afk12h = testSanc.previewAfkHarvest(testRoster, testSanc.data.lastCollectedAt + 12 * 3_600_000)
  assert.strictEqual(afk12h.ratePerHour, 6, '8 happy standard Axies must earn 6.0 Moonshards/hr')
  assert.strictEqual(afk12h.claimableShards, 72, '12h cap at 6.0/hr must yield 72 Moonshards')

  // 9. Phase 9: PvE Chimera Adventure (4 Chapters, 16 Nodes, Intent Planning & Execution)
  const {
    PVE_CHAPTERS,
    ALL_PVE_NODES,
    PveAdventureStore,
    buildPveEnemyUnits,
    planChimeraIntents,
    executeSingleChimeraIntent,
  } = require(path.join(OUT_DIR, 'engine/index.js'))

  assert.strictEqual(PVE_CHAPTERS.length, 4)
  assert.strictEqual(ALL_PVE_NODES.length, 16)
  const bossNode = ALL_PVE_NODES[15]
  const pveTestEngine = new BattleEngine(
    999,
    { playerTeam: testRoster.buildBattleTeams().playerTeam, enemyTeam: buildPveEnemyUnits(bossNode) },
    'origins',
  )
  const intents = planChimeraIntents(pveTestEngine, bossNode)
  assert.strictEqual(intents.length, bossNode.enemies.length)
  for (const it of intents) {
    const out = executeSingleChimeraIntent(pveTestEngine, it)
    assert(out && out.log.length > 0, 'Chimera intent execution must produce outcome log')
  }
  const pveStoreTest = new PveAdventureStore()
  assert.strictEqual(pveStoreTest.isNodeUnlocked('ch1-1', false), true)
  assert.strictEqual(pveStoreTest.isNodeUnlocked('ch4-4', false), false)
  assert.strictEqual(pveStoreTest.isNodeUnlocked('ch4-4', true), true, 'Sandbox 1337 must unlock all PvE nodes')

  // 10. Phase 10: Summon Altar Gacha (100-pull SSR pity, soft pity @ 75, 100/150 costs, 10x Epic+ guarantee, Battle rewards)
  assert.strictEqual(SSR_PITY_THRESHOLD, 100)
  assert.strictEqual(SALVAGE_RARE_SHARDS, 25)
  assert.strictEqual(BANNER_CONFIG['lunacia-standard'].singleCost, 100)
  assert.strictEqual(BANNER_CONFIG['mystic-secret'].singleCost, 150)
  assert.strictEqual(getSsrRate('lunacia-standard', 0), 0.015)
  assert.strictEqual(getSsrRate('mystic-secret', 0), 0.02)
  assert(getSsrRate('lunacia-standard', 74) > 0.015, 'Soft pity must activate at pull 75')
  assert.strictEqual(getSsrRate('lunacia-standard', 99), 1, '100th pull must be 100% SSR')

  const winRew = testGacha.recordBattleReward(true)
  const lossRew = testGacha.recordBattleReward(false)
  assert.strictEqual(winRew.shards, 25)
  assert.strictEqual(lossRew.shards, 10)

  const shardsBeforeSandboxPull = testGacha.wallet.shards
  const tenPull = testGacha.pull('mystic-secret', 10, testRoster, true)
  assert.strictEqual(tenPull.length, 10)
  assert.strictEqual(testGacha.wallet.shards, shardsBeforeSandboxPull, 'Sandbox pull must not consume shards')
  assert(tenPull.some((p) => p.rarity === 'Epic' || p.rarity === 'SSR'), '10x pull must guarantee Epic+ or SSR')
  for (const p of tenPull) {
    assert(!EXCLUSIVE_STARTER_NAMES.has(p.record.name.toLowerCase()), 'Gacha must never drop Mission-exclusive Starters')
  }

  console.log(
    '[test:engine] PASS',
    JSON.stringify({
      runes: RUNES_CATALOG.length,
      charms: CHARMS_CATALOG.length,
      purePP: pureBeastPP.totalPP,
      offClassPP: offClassPP.totalPP,
      aiMatchTurns: aiEngine.state.turn,
      aiMatchWinner: aiEngine.state.winner,
      totalCardsPlayed,
      secretsTriggered,
      burstsTriggered,
      bloodmoonActive: aiEngine.state.bloodmoon.active,
    }),
  )
} finally {
  fs.rmSync(OUT_DIR, { recursive: true, force: true })
}
