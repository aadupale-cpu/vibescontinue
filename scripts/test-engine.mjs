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
    RUNES_CATALOG,
    CHARMS_CATALOG,
    calculateAxiePP,
    validateTeamLoadout,
    getRuneById,
    getCharmById,
    BattleEngine,
    chooseNextAiMove,
    createStarterTeams,
    buildDeckForTeam,
    buildOriginsCardsForAxie,
  } = require(path.join(ENG_DIR, 'index.js'))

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

  // 4. Official Origins Turn 1 Start (P1 1E / 3 cards / +1 Frag, P2 2E / 0 Frags) + Rune hooks
  const engine = new BattleEngine(2026)
  assert.strictEqual(engine.state.playerMaxEnergy, 1, 'P1 Turn 1 energy must be 1')
  assert.strictEqual(engine.state.playerDeck.hand.length, 3, 'P1 Turn 1 must draw 3 cards')
  assert.strictEqual(engine.state.enemyMaxEnergy, 2, 'P2 Turn 1 energy must be 2')
  assert.strictEqual(engine.state.playerBurst.maxFragments, 6, 'Burst Lv.0 threshold must be 6')
  assert(engine.state.playerBurst.fragments >= 1, 'P1 must start with >= 1 Energy Fragment')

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

  // Verify getRuneById works (including legacy alias thorn-bark -> jungle-nightmare)
  assert(
    getRuneById('thorn-bark')?.onHit || getRuneById('thorn-bark')?.onTakeHit,
    'Thorn Bark / Jungle Nightmare must have onHit hook',
  )

  // 6. Origins Mode tactical positioning & Summons vs Classic Mode
  const { createSummonUnit, getValidBoardTargets } = require(path.join(ENG_DIR, 'board.js'))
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
  } = require(path.join(ENG_DIR, 'index.js'))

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

  // Verify Fury Form, Bubble -> Bubble Bomb (4 -> 1 Bomb), and Origins Heal
  const archTest = new BattleEngine(555, undefined, 'origins')
  const front = archTest.state.playerTeam[0]
  front.statuses = [{ id: 'rage', name: 'Rage', stacks: 10, kind: 'buff' }]
  const energyBefore = archTest.state.playerEnergy
  assert.strictEqual(tryTriggerFuryForm(front, 'player', archTest.state), true)
  assert.strictEqual(archTest.state.playerEnergy, energyBefore + 1, 'Fury Form must grant +1 Energy')

  addUnitStatusStacks(front, 'bubble', 'Bubble', 4, 'buff')
  const bombDmg = tryDetonateBubbleBomb(front, archTest.state.enemyTeam)
  assert(bombDmg > 0, 'Bubble Bomb must deal AoE damage after converting 4 Bubbles into 1 Bubble Bomb')

  front.hp = front.maxHp - 5
  const healRes = applyOriginsHeal(front, 25)
  assert.strictEqual(healRes.healed, 5)
  assert.strictEqual(healRes.overheal, 20)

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
  assert.strictEqual(testProg.getMaxSanctuarySlots(), 2, 'New saves must start with 2 Sanctuary slots')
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

  // Verify Sandbox 1337 toggle unlocks all 19 Starters + 9 Sanctuary slots (3 Biomes x 3 Axies) + 6.0/hr AFK harvest
  const sb = testProg.trySetSandboxCode('1337', testRoster)
  assert.strictEqual(sb.ok && sb.enabled, true)
  assert.strictEqual(testProg.getMaxSanctuarySlots(), 9)
  assert(testRoster.list().length >= 19, 'Sandbox 1337 must unlock all 19 Starters')

  const testSanc = new SanctuaryStore(testRoster)
  const nineStd = testRoster
    .list()
    .filter((r) => ['Beast', 'Plant', 'Aquatic', 'Bird', 'Bug', 'Reptile'].includes(r.axieClass))
    .slice(0, 9)
  assert.strictEqual(nineStd.length, 9, 'Need 9 standard Axies to verify 3 Biomes x 3 Axies')
  testSanc.data.biomeAssignments = {
    meadow: nineStd.slice(0, 3).map((r) => r.id),
    lagoon: nineStd.slice(3, 6).map((r) => r.id),
    ruins: nineStd.slice(6, 9).map((r) => r.id),
  }
  testSanc.save()
  nineStd.forEach((r) => {
    const p = testSanc.ensurePet(r.id)
    p.happiness = 100
    p.hunger = 100
    p.lastDecayAt = testSanc.data.lastCollectedAt
  })
  const afk12h = testSanc.previewAfkHarvest(
    testRoster,
    testSanc.data.lastCollectedAt + 12 * 3_600_000,
    { sandbox: true },
  )
  assert.strictEqual(afk12h.axieCount, 9, 'All 9 deployed Axies across 3 Biomes must harvest AFK')
  assert.strictEqual(afk12h.ratePerHour, 6, '9 happy standard Axies must earn 6.0 Moonshards/hr')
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
  assert.strictEqual(pveStoreTest.isNodeUnlocked('ch1-2', false), false)
  pveStoreTest.recordClear('ch1-1', 3)
  assert.strictEqual(pveStoreTest.isNodeUnlocked('ch1-2', false), true, 'Clearing ch1-1 must unlock ch1-2')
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

  // Strict Classic vs Origins deck separation & Stage 2 evolution checks
  const { playerTeam: modeTestTeam } = createStarterTeams()
  const classicEntries = buildDeckForTeam(modeTestTeam, 'classic')
  assert.strictEqual(
    classicEntries.length,
    modeTestTeam.length * 4,
    'Classic deck must have strictly 4 cards per Axie',
  )
  for (const entry of classicEntries) {
    assert(
      entry.def.partSlot !== 'Eyes' && entry.def.partSlot !== 'Ears',
      `Classic deck must never contain Eyes/Ears card: ${entry.def.partSlot}`,
    )
    assert.strictEqual(entry.def.tags.length, 0, 'Classic cards must have 0 Origins keyword tags')
  }
  const classicEngine = new BattleEngine(42, undefined, 'classic')
  assert.strictEqual(classicEngine.state.ruleset, 'classic')
  for (const u of [...classicEngine.state.playerTeam, ...classicEngine.state.enemyTeam]) {
    assert.strictEqual(u.rune, null, 'Classic units must have no Runes')
    assert.strictEqual(u.charms.length, 0, 'Classic units must have no Charms')
  }

  const originsEntries = buildDeckForTeam(modeTestTeam, 'origins')
  assert.strictEqual(
    originsEntries.length,
    modeTestTeam.length * 6,
    'Origins deck must have strictly 6 cards per Axie',
  )
  const s1Cards = buildOriginsCardsForAxie('Aquatic', undefined, undefined, undefined)
  const s2Cards = buildOriginsCardsForAxie('Aquatic', undefined, undefined, {
    Eyes: 2,
    Ears: 2,
    Horn: 2,
    Mouth: 2,
    Back: 2,
    Tail: 2,
  })
  assert.strictEqual(s1Cards.length, 6)
  assert.strictEqual(s2Cards.length, 6)
  for (let i = 0; i < 6; i++) {
    assert.strictEqual(s2Cards[i].id, s1Cards[i].id, 'Stage 2 must preserve card id')
    assert.strictEqual(s2Cards[i].name, s1Cards[i].name, 'Stage 2 must preserve card name')
    assert.strictEqual(s2Cards[i].artUrl, s1Cards[i].artUrl, 'Stage 2 must preserve card artUrl')
    assert.strictEqual(s2Cards[i].stage, 2, 'Stage 2 card must have stage === 2')
    const statUp =
      s2Cards[i].damage > s1Cards[i].damage ||
      s2Cards[i].shield > s1Cards[i].shield ||
      s2Cards[i].heal > s1Cards[i].heal ||
      (s2Cards[i].drawCards ?? 0) > (s1Cards[i].drawCards ?? 0) ||
      (s2Cards[i].statusApply?.stacks ?? 0) > (s1Cards[i].statusApply?.stacks ?? 0)
    assert(statUp, `Stage 2 card ${s2Cards[i].name} must strictly increase stats or bonus effect`)
  }

  // Real official part-to-card effect assertions (Shiba, Cottontail, Nimo, Mavis)
  const shibaCombo = {
    body: 'body-normal',
    eyes: 'bird-02',
    ears: 'aquatic-02',
    horn: 'plant-02',
    mouth: 'beast-02',
    back: 'plant-06',
    tail: 'beast-06',
    colorVariant: 2,
  }
  const shibaDeck = buildOriginsCardsForAxie('Beast', shibaCombo)
  const shibaCard = shibaDeck.find((c) => c.partSlot === 'Tail')
  const mavisCard = shibaDeck.find((c) => c.partSlot === 'Eyes')
  const nutCard = shibaDeck.find((c) => c.partSlot === 'Mouth')
  assert.strictEqual(shibaCard.name, 'Shiba')
  assert.strictEqual(shibaCard.cost, 2, 'Shiba must be 2 Energy')
  assert(shibaCard.damage >= 100 && shibaCard.shield === 0, 'Shiba must be pure Attack + Rage, 0 Shield')
  assert.strictEqual(shibaCard.statusApply?.id, 'rage', 'Shiba must apply Rage')
  assert.strictEqual(mavisCard.name, 'Mavis')
  assert.strictEqual(mavisCard.summon?.id, 'mavis', 'Mavis must summon Mavis')
  assert.strictEqual(nutCard.name, 'Nut Cracker')
  assert.strictEqual(nutCard.shield, 0, 'Nut Cracker must have 0 Shield')

  const nimoDeck = buildOriginsCardsForAxie('Aquatic', { ...shibaCombo, tail: 'aquatic-04' })
  const nimoCard = nimoDeck.find((c) => c.partSlot === 'Tail')
  assert.strictEqual(nimoCard.name, 'Nimo')
  assert.strictEqual(nimoCard.cost, 0, 'Nimo must be 0 Energy')
  assert.strictEqual(nimoCard.damage, 0, 'Origins Nimo Tail is a Skill, 0 Attack')
  assert.strictEqual(nimoCard.artUrl, '/assets/axie-part-cards/aquatic-tail-04.png')
  assert(nimoCard.tags.includes('Banish'), 'Origins Nimo Tail must have Banish')

  const cottonDeck = buildOriginsCardsForAxie('Beast', { ...shibaCombo, tail: 'beast-02' })
  const cottonCard = cottonDeck.find((c) => c.partSlot === 'Tail')
  assert.strictEqual(cottonCard.name, 'Cottontail')
  assert.strictEqual(cottonCard.cost, 0, 'Cottontail must be 0 Energy')
  assert.strictEqual(cottonCard.damage, 0, 'Origins Cottontail is a Skill, 0 Attack')
  assert(cottonCard.heal > 0 && cottonCard.tags.includes('Retain'), 'Origins Cottontail must Heal + Retain')

  // Interactive card effects test: Unified PendingChoice (Scry, Seek, Discard, Banish, Copy, Peek Enemy Draw)
  const {
    ORIGINS_PART_CARDS,
    GOO_CURSE_CARD,
    BURN_CURSE_CARD,
    CONFUSED_CURSE_CARD,
    PURE_WATER_CARD,
    STRAWBERRY_CARD,
    REVENGE_CARD,
  } = require(path.join(ENG_DIR, 'index.js'))

  // 1. Audit ALL 192 Origins cards (Stage 1 + Stage 2) for ZERO stubbed/empty effects
  const allCatalogKeys = Object.keys(ORIGINS_PART_CARDS)
  assert.strictEqual(allCatalogKeys.length, 192, `Expected 192 Origins part cards, got ${allCatalogKeys.length}`)
  for (const key of allCatalogKeys) {
    for (const st of ['stage1', 'stage2']) {
      const c = ORIGINS_PART_CARDS[key][st]
      const hasLiveEffect =
        c.damage > 0 ||
        c.shield > 0 ||
        c.heal > 0 ||
        !!c.statusApply ||
        !!c.secretEffect ||
        !!c.powerEffect ||
        !!c.drawCards ||
        !!c.gainEnergy ||
        !!c.burstFragments ||
        !!c.cleanse ||
        !!c.summon ||
        !!c.addCurseToEnemy ||
        !!c.discardEnemyHand ||
        !!c.destroyEnemyFragments ||
        !!c.dispelStacks ||
        !!c.copyCardToHand ||
        !!c.cardInteraction ||
        !!c.generateFeatherDaggers ||
        !!c.generateToolCard
      assert(hasLiveEffect, `Empty/stubbed Origins card found: ${key}.${st} (${c.name})`)
    }
  }

  const intEngine = new BattleEngine(77, undefined, 'origins')
  intEngine.state.playerEnergy = 10
  const leadUnit = intEngine.state.playerTeam[0]
  const leadId = leadUnit.id
  const enemyLead = intEngine.state.enemyTeam[0]
  const enemyBack = intEngine.state.enemyTeam[1]

  // 2. Scry (Antenna): chosen card enters Hand, unchosen peeked cards enter Discard Pile
  intEngine.state.playerDeck.hand = intEngine.state.playerDeck.hand.slice(0, 3)
  const antennaUid = 'test-antenna'
  intEngine.state.playerDeck.hand.push({
    uid: antennaUid,
    def: ORIGINS_PART_CARDS['bug-horn-04'].stage1,
    ownerAxieId: leadId,
  })
  intEngine.playCard('player', antennaUid, leadId)
  assert(intEngine.state.pendingChoice, 'Antenna must open Scry pendingChoice')
  assert.strictEqual(intEngine.state.pendingChoice.type, 'scry')
  assert.strictEqual(intEngine.state.pendingChoice.options.length, 3, 'Antenna Scry 3 must expose 3 options')
  const chosenScryUid = intEngine.state.pendingChoice.options[0].uid
  const unchosenScryUids = intEngine.state.pendingChoice.options.slice(1).map((c) => c.uid)
  const discBeforeScry = intEngine.state.playerDeck.discardPile.length
  const discardCountBefore = intEngine.state.discardCount.player
  intEngine.resolvePendingChoice([chosenScryUid])
  assert.strictEqual(intEngine.state.pendingChoice, null, 'Scry must clear pendingChoice after confirm')
  assert(
    intEngine.state.playerDeck.hand.some((c) => c.uid === chosenScryUid),
    'Scry must move chosen card into Hand',
  )
  for (const u of unchosenScryUids) {
    assert(
      intEngine.state.playerDeck.discardPile.some((c) => c.uid === u),
      'Scry must move unchosen peeked cards into Discard Pile',
    )
  }
  assert.strictEqual(intEngine.state.playerDeck.discardPile.length, discBeforeScry + 2)
  assert.strictEqual(intEngine.state.discardCount.player, discardCountBefore + 2)

  // 3. Seek -> Hand (Hero)
  intEngine.state.playerDeck.hand = intEngine.state.playerDeck.hand.slice(0, 3)
  const heroUid = 'test-hero-seek'
  intEngine.state.playerDeck.hand.push({
    uid: heroUid,
    def: ORIGINS_PART_CARDS['beast-back-04'].stage1,
    ownerAxieId: leadId,
  })
  intEngine.playCard('player', heroUid, enemyLead.id)
  assert(intEngine.state.pendingChoice, 'Hero must open Seek pendingChoice')
  assert.strictEqual(intEngine.state.pendingChoice.type, 'seek')
  const soughtUid = intEngine.state.pendingChoice.options[0].uid
  intEngine.resolvePendingChoice([soughtUid])
  assert.strictEqual(intEngine.state.pendingChoice, null)
  assert(
    intEngine.state.playerDeck.hand.some((c) => c.uid === soughtUid),
    'Seek must move chosen card immediately into Hand',
  )

  // 4. Choose Discard (Nerdy): moves chosen hand cards to Discard, increments discardCount & Burst fragments
  const nerdyUid = 'test-nerdy'
  intEngine.state.playerDeck.hand.push({
    uid: nerdyUid,
    def: ORIGINS_PART_CARDS['bug-eyes-08'].stage1,
    ownerAxieId: leadId,
  })
  intEngine.state.playerBurst.fragments = 0
  const fragsBeforeDiscard = intEngine.state.playerBurst.fragments
  const dcBeforeNerdy = intEngine.state.discardCount.player
  intEngine.playCard('player', nerdyUid, leadId)
  assert(intEngine.state.pendingChoice && intEngine.state.pendingChoice.type === 'discard', 'Nerdy must open discard pendingChoice')
  const toDiscard = intEngine.state.pendingChoice.options.slice(0, 2).map((c) => c.uid)
  intEngine.resolvePendingChoice(toDiscard)
  assert.strictEqual(intEngine.state.pendingChoice, null)
  assert.strictEqual(intEngine.state.discardCount.player, dcBeforeNerdy + 2, 'Discard must increment discardCount')
  assert(intEngine.state.playerBurst.fragments >= fragsBeforeDiscard + 2, 'Discard must grant +1 Fragment per discarded card')

  // 5. Banish from Hand + Topaz Banish scaling
  intEngine.state.playerDeck.hand.push({
    uid: 'test-banish-trigger',
    def: {
      ...ORIGINS_PART_CARDS['reptile-eyes-10'].stage1,
      id: 'synthetic-banish-choice',
      damage: 0,
      targetType: 'self',
      cardInteraction: { kind: 'banish_from_hand', count: 1, minSelect: 1, maxSelect: 1 },
    },
    ownerAxieId: leadId,
  })
  const banishBefore = intEngine.state.playerDeck.banishPile.length
  intEngine.playCard('player', 'test-banish-trigger', leadId)
  assert(intEngine.state.pendingChoice && intEngine.state.pendingChoice.type === 'banish')
  const banishTargetUid = intEngine.state.pendingChoice.options[0].uid
  intEngine.resolvePendingChoice([banishTargetUid])
  assert.strictEqual(intEngine.state.playerDeck.banishPile.length, banishBefore + 1, 'Banish must move card to Banish Pile')
  // Now test Topaz scales off Banish Pile
  const topazDef = ORIGINS_PART_CARDS['reptile-eyes-10'].stage1
  assert(topazDef.banishScalePerCard >= 12, 'Topaz must have banishScalePerCard >= 12')
  enemyLead.hp = 400
  enemyLead.shield = 0
  enemyLead.statuses = []
  leadUnit.statuses = []
  const topazUid = 'test-topaz'
  intEngine.state.playerDeck.hand.push({ uid: topazUid, def: topazDef, ownerAxieId: leadId })
  const expectedTopazDmg = topazDef.damage + intEngine.state.playerDeck.banishPile.length * topazDef.banishScalePerCard
  const topazRes = intEngine.playCard('player', topazUid, enemyLead.id)
  assert.strictEqual(topazRes.targets[0].damageDealt, expectedTopazDmg, `Topaz must scale with Banish Pile (${expectedTopazDmg})`)

  // 6. Copy from Hand (Innocent Lamb)
  intEngine.state.playerDeck.hand = intEngine.state.playerDeck.hand.slice(0, 3)
  const lambUid = 'test-lamb'
  intEngine.state.playerDeck.hand.push({
    uid: lambUid,
    def: ORIGINS_PART_CARDS['beast-ears-06'].stage1,
    ownerAxieId: leadId,
  })
  intEngine.playCard('player', lambUid, leadId)
  assert(intEngine.state.pendingChoice && intEngine.state.pendingChoice.type === 'copy', 'Innocent Lamb must open copy pendingChoice')
  const copySource = intEngine.state.pendingChoice.options[0]
  const handCountBeforeCopy = intEngine.state.playerDeck.hand.length
  intEngine.resolvePendingChoice([copySource.uid])
  assert.strictEqual(intEngine.state.playerDeck.hand.length, handCountBeforeCopy + 1, 'Copy must duplicate selected card into Hand')

  // 7. Peek Enemy Draw (Parasite) + AI auto-resolve
  const parasiteUid = 'test-parasite'
  intEngine.state.playerDeck.hand.push({
    uid: parasiteUid,
    def: ORIGINS_PART_CARDS['bug-horn-10'].stage1,
    ownerAxieId: leadId,
  })
  intEngine.playCard('player', parasiteUid, enemyLead.id)
  assert(intEngine.state.pendingChoice, 'Parasite must open peek_enemy_draw pendingChoice')
  assert.strictEqual(intEngine.state.pendingChoice.type, 'peek_enemy_draw')
  const aiAutoRes = intEngine.autoResolveChoiceForAi()
  assert.strictEqual(intEngine.state.pendingChoice, null, 'AI auto-resolve must clear pendingChoice cleanly')
  assert(aiAutoRes.logs.length > 0)

  // 8. Curses: Goda -> Goo to Enemy Discard, Goo playable 1-cost Banish, Hot Butt -> Burn, Burn deals 8 AoE at EOT
  const godaUid = 'test-goda'
  const enemyDiscBefore = intEngine.state.enemyDeck.discardPile.length
  intEngine.state.playerDeck.hand.push({
    uid: godaUid,
    def: ORIGINS_PART_CARDS['beast-mouth-04'].stage1,
    ownerAxieId: leadId,
  })
  intEngine.playCard('player', godaUid, enemyLead.id)
  assert.strictEqual(intEngine.state.enemyDeck.discardPile.length, enemyDiscBefore + 1, 'Goda must add Goo to Enemy Discard Pile')
  assert.strictEqual(GOO_CURSE_CARD.cost, 0, 'Goo must be 0-cost playable Retain Curse card')
  assert(GOO_CURSE_CARD.tags.includes('Retain') && !GOO_CURSE_CARD.tags.includes('Unplayable'))
  assert(CONFUSED_CURSE_CARD.id === 'curse-confused' && BURN_CURSE_CARD.id === 'curse-burn')
  assert(PURE_WATER_CARD.id === 'token-pure-water' && STRAWBERRY_CARD.id === 'token-strawberry' && REVENGE_CARD.id === 'token-revenge')

  // 9. Status mechanics: Taunt & Stealth targeting, Sleep, Weak, Vulnerable, Heal Block, Fear, Burn EOT
  const statusEng = new BattleEngine(99, undefined, 'origins')
  statusEng.state.playerEnergy = 10
  const p0 = statusEng.state.playerTeam[0]
  const e0 = statusEng.state.enemyTeam[0]
  const e1 = statusEng.state.enemyTeam[1]
  e0.hp = 400; e0.shield = 0; e0.statuses = []
  e1.hp = 400; e1.shield = 0; e1.statuses = []
  p0.hp = 300; p0.maxHp = 400; p0.statuses = []

  const strikeDef = {
    id: 'test-strike',
    name: 'Strike',
    axieClass: 'Beast',
    partSlot: 'Horn',
    artUrl: '/assets/axie-part-cards/beast-horn-02.png',
    cost: 1,
    damage: 100,
    shield: 0,
    heal: 0,
    vfxId: 'beast_smash',
    targetType: 'enemy',
    tags: [],
    description: 'Deal 100 DMG.',
  }
  const healDef = {
    ...strikeDef,
    id: 'test-heal',
    name: 'Mend',
    damage: 0,
    heal: 50,
    targetType: 'ally',
  }

  // Stealth excludes e0 while e1 is alive; Taunt forces e1
  statusEng.state.playerDeck.hand.push({ uid: 'st-card', def: strikeDef, ownerAxieId: p0.id })
  e0.statuses = [{ id: 'stealth', name: 'Stealth', stacks: 1, kind: 'buff' }]
  const targetsWithStealth = statusEng.getValidTargets('player', 'st-card')
  assert(!targetsWithStealth.some((t) => t.id === e0.id), 'Stealth must exclude Stealthed Axie while non-Stealthed ally lives')
  assert(targetsWithStealth.some((t) => t.id === e1.id))

  e0.statuses = []
  e1.statuses = [{ id: 'taunt', name: 'Taunt', stacks: 2, kind: 'buff' }]
  const targetsWithTaunt = statusEng.getValidTargets('player', 'st-card')
  assert.strictEqual(targetsWithTaunt.length, 1)
  assert.strictEqual(targetsWithTaunt[0].id, e1.id, 'Taunt must restrict enemy targeting to Taunted Axie')

  // Sleep blocks canPlayCard
  p0.statuses = [{ id: 'sleep', name: 'Sleep', stacks: 1, kind: 'debuff' }]
  assert.strictEqual(statusEng.canPlayCard('player', 'st-card', e1.id), false, 'Sleep must block card play')
  p0.statuses = []

  // Vulnerable (+20% incoming dmg)
  e1.statuses = [{ id: 'vulnerable', name: 'Vulnerable', stacks: 1, kind: 'debuff' }]
  const vulnRes = statusEng.playCard('player', 'st-card', e1.id)
  assert.strictEqual(vulnRes.targets[0].damageDealt, 120, 'Vulnerable must increase incoming damage by +20%')

  // Weak (-20% outgoing dmg)
  e1.statuses = []
  p0.statuses = [{ id: 'weak', name: 'Weak', stacks: 1, kind: 'debuff' }]
  statusEng.state.playerDeck.hand.push({ uid: 'wk-card', def: strikeDef, ownerAxieId: p0.id })
  const weakRes = statusEng.playCard('player', 'wk-card', e0.id)
  assert.strictEqual(weakRes.targets[0].damageDealt, 80, 'Weak must reduce outgoing damage by -20%')

  // Fear (-20% outgoing dmg + adds Confused Curse to Discard)
  p0.statuses = [{ id: 'fear', name: 'Fear', stacks: 1, kind: 'debuff' }]
  statusEng.state.playerDeck.hand.push({ uid: 'fr-card', def: strikeDef, ownerAxieId: p0.id })
  const fearRes = statusEng.playCard('player', 'fr-card', e0.id)
  assert.strictEqual(fearRes.targets[0].damageDealt, 80, 'Fear must reduce outgoing attack damage by -20%')
  assert(
    statusEng.state.playerDeck.drawPile.some((c) => c.def.id === 'curse-confused'),
    'Fear must shuffle a Confused Curse into Draw Pile when playing a card',
  )

  // Heal Block prevents healing
  p0.hp = 200
  p0.statuses = [{ id: 'heal_block', name: 'Heal Block', stacks: 1, kind: 'debuff' }]
  statusEng.state.playerDeck.hand.push({ uid: 'hb-card', def: healDef, ownerAxieId: p0.id })
  const hbRes = statusEng.playCard('player', 'hb-card', p0.id)
  assert.strictEqual(hbRes.targets[0].healed, 0, 'Heal Block must prevent healing')
  assert.strictEqual(p0.hp, 200)

  // Burn Curse deals 8 DMG to all allies at end of turn then Fades (Exiles — NOT Banish)
  p0.statuses = []
  const hpBeforeBurn = statusEng.state.playerTeam.map((u) => u.hp)
  const banishBeforeBurn = statusEng.state.playerDeck.banishPile.length
  statusEng.state.playerDeck.hand.push({ uid: 'burn-eot', def: BURN_CURSE_CARD, ownerAxieId: null })
  statusEng.endTurn('player')
  statusEng.state.playerTeam.forEach((u, idx) => {
    if (hpBeforeBurn[idx] > 0) {
      assert.strictEqual(u.hp, Math.max(0, hpBeforeBurn[idx] - 8), 'Burn Curse must deal 8 HP to all allies at turn end')
    }
  })
  assert.strictEqual(
    statusEng.state.playerDeck.banishPile.length,
    banishBeforeBurn,
    'Burn Curse must Fade (Exile) cleanly without inflating Banish Pile',
  )
  assert(!statusEng.state.playerDeck.discardPile.some((c) => c.uid === 'burn-eot'))

  // 10. Official Origins Energy, Draw Ramp (T1-T4), Unspent Conversion, Escalating Burst & Keep
  const { ENERGY_BURST_THRESHOLDS } = require(path.join(ENG_DIR, 'index.js'))
  assert.deepStrictEqual([...ENERGY_BURST_THRESHOLDS], [6, 9, 12, 16, 20, 24])

  const cleanTeams = createStarterTeams()
  for (const u of [...cleanTeams.playerTeam, ...cleanTeams.enemyTeam]) {
    u.rune = null
    u.charms = []
    u.statuses = []
  }
  const rampEng = new BattleEngine(31415, cleanTeams, 'origins')

  // P1 T1: 1E, 3 draw, +1 starting fragment
  assert.strictEqual(rampEng.state.turnCount.player, 1)
  assert.strictEqual(rampEng.state.playerMaxEnergy, 1, 'P1 T1 energy must be 1')
  assert.strictEqual(rampEng.state.playerDeck.hand.length, 3, 'P1 T1 draw must be 3')
  assert.strictEqual(rampEng.state.playerBurst.fragments, 1, 'P1 must start with 1 fragment')
  assert.strictEqual(rampEng.state.enemyBurst.fragments, 0, 'P2 must start with 0 fragments')

  // Zero out energy & clear retain cards so we isolate base ramp turns 1-4 cleanly
  const clearHandToDiscard = (deck) => {
    while (deck.hand.length > 0) deck.discardPile.push(deck.hand.pop())
  }
  rampEng.state.playerEnergy = 0
  clearHandToDiscard(rampEng.state.playerDeck)
  rampEng.endTurn('player')

  // P2 T1: 2E, 4 draw
  assert.strictEqual(rampEng.state.turnCount.enemy, 1)
  assert.strictEqual(rampEng.state.enemyMaxEnergy, 2, 'P2 T1 energy must be 2')
  assert.strictEqual(rampEng.state.enemyDeck.hand.length, 4, 'P2 T1 draw must be 4')
  rampEng.state.enemyEnergy = 0
  clearHandToDiscard(rampEng.state.enemyDeck)
  rampEng.endTurn('enemy')

  // P1 T2: 2E, 4 draw
  assert.strictEqual(rampEng.state.turnCount.player, 2)
  assert.strictEqual(rampEng.state.playerMaxEnergy, 2, 'P1 T2 energy must be 2')
  assert.strictEqual(rampEng.state.playerDeck.hand.length, 4, 'P1 T2 draw must be 4')
  rampEng.state.playerEnergy = 0
  clearHandToDiscard(rampEng.state.playerDeck)
  rampEng.endTurn('player')

  // P2 T2: 3E, 4 draw
  assert.strictEqual(rampEng.state.turnCount.enemy, 2)
  assert.strictEqual(rampEng.state.enemyMaxEnergy, 3, 'P2 T2 energy must be 3')
  assert.strictEqual(rampEng.state.enemyDeck.hand.length, 4, 'P2 T2 draw must be 4')
  rampEng.state.enemyEnergy = 0
  clearHandToDiscard(rampEng.state.enemyDeck)
  rampEng.endTurn('enemy')

  // P1 T3: 2E, 4 draw
  assert.strictEqual(rampEng.state.turnCount.player, 3)
  assert.strictEqual(rampEng.state.playerMaxEnergy, 2, 'P1 T3 energy must be 2')
  assert.strictEqual(rampEng.state.playerDeck.hand.length, 4, 'P1 T3 draw must be 4')
  rampEng.state.playerEnergy = 0
  clearHandToDiscard(rampEng.state.playerDeck)
  rampEng.endTurn('player')

  // P2 T3: 3E, 4 draw
  assert.strictEqual(rampEng.state.turnCount.enemy, 3)
  assert.strictEqual(rampEng.state.enemyMaxEnergy, 3, 'P2 T3 energy must be 3')
  assert.strictEqual(rampEng.state.enemyDeck.hand.length, 4, 'P2 T3 draw must be 4')
  rampEng.state.enemyEnergy = 0
  clearHandToDiscard(rampEng.state.enemyDeck)
  rampEng.endTurn('enemy')

  // P1 T4: 3E, 5 draw
  assert.strictEqual(rampEng.state.turnCount.player, 4)
  assert.strictEqual(rampEng.state.playerMaxEnergy, 3, 'P1 T4 energy must be 3')
  assert.strictEqual(rampEng.state.playerDeck.hand.length, 5, 'P1 T4 draw must be 5')

  // Verify 0-cost card adds 0 fragments, and 1-cost card adds 1 fragment
  rampEng.state.playerBurst.fragments = 0
  const zeroCostDef = {
    ...strikeDef,
    id: 'test-zero-cost',
    name: 'Zero Ping',
    cost: 0,
    damage: 10,
  }
  const rp0 = rampEng.state.playerTeam[0]
  const re0 = rampEng.state.enemyTeam[0]
  re0.hp = 500
  rampEng.state.playerDeck.hand.push({ uid: 'zc-1', def: zeroCostDef, ownerAxieId: rp0.id })
  rampEng.playCard('player', 'zc-1', re0.id)
  assert.strictEqual(rampEng.state.playerBurst.fragments, 0, '0-cost card with no fragment effect must add 0 fragments')

  rampEng.state.playerDeck.hand.push({ uid: 'oc-1', def: strikeDef, ownerAxieId: rp0.id })
  rampEng.playCard('player', 'oc-1', re0.id)
  assert.strictEqual(rampEng.state.playerBurst.fragments, 1, '1-cost card must add 1 fragment')

  // Unspent Energy -> (unspent + 1) Fragments at End Turn (remaining 2E -> +3 fragments)
  assert.strictEqual(rampEng.state.playerEnergy, 2)
  clearHandToDiscard(rampEng.state.playerDeck)
  rampEng.endTurn('player')
  assert.strictEqual(rampEng.state.playerBurst.fragments, 4, '2 leftover Energy must convert into +3 fragments (1+3=4)')

  // P2 T4: 3E, 5 draw; leave 1E -> +2 fragments
  assert.strictEqual(rampEng.state.turnCount.enemy, 4)
  assert.strictEqual(rampEng.state.enemyMaxEnergy, 3, 'P2 T4 energy must be 3')
  assert.strictEqual(rampEng.state.enemyDeck.hand.length, 5, 'P2 T4 draw must be 5')
  rampEng.state.enemyBurst.fragments = 0
  rampEng.state.enemyEnergy = 1
  clearHandToDiscard(rampEng.state.enemyDeck)
  rampEng.endTurn('enemy')
  assert.strictEqual(rampEng.state.enemyBurst.fragments, 2, '1 leftover Energy must convert into +2 fragments')

  // Escalating Burst Thresholds [6, 9, 12, 16, 20, 24] + Overflow + Next-Turn Energy & Even-Level Draw
  clearHandToDiscard(rampEng.state.playerDeck)
  rampEng.state.playerBurst.fragments = 4
  const eBeforeBurst1 = rampEng.state.playerEnergy
  const b1 = rampEng.addEnergyFragments('player', 3) // 4 + 3 = 7 -> Lv.1, 1 overflow, next thresh 9, +1E/turn starting next turn, 0 immediate draw
  assert.strictEqual(b1.burstTriggered, true)
  assert.strictEqual(rampEng.state.playerBurst.level, 1)
  assert.strictEqual(rampEng.state.playerBurst.fragments, 1, 'Burst must preserve overflow fragments (7-6=1)')
  assert.strictEqual(rampEng.state.playerBurst.maxFragments, 9, 'Lv.1 threshold must escalate to 9')
  assert.strictEqual(rampEng.state.playerEnergy, eBeforeBurst1, 'Burst Lv.1 must NOT add immediate current-turn Energy')
  assert.strictEqual(rampEng.state.playerDeck.hand.length, 0, 'Burst Lv.1 must NOT draw immediate card')

  // Burst Lv.2 (even): threshold 9 -> next 12, +1E/turn + +1 Draw/turn starting next turn (no immediate draw)
  const handBeforeBurst2 = rampEng.state.playerDeck.hand.length
  const b2 = rampEng.addEnergyFragments('player', 8) // 1 + 8 = 9 -> Lv.2, 0 overflow, next thresh 12
  assert.strictEqual(b2.burstTriggered, true)
  assert.strictEqual(rampEng.state.playerBurst.level, 2)
  assert.strictEqual(rampEng.state.playerBurst.fragments, 0)
  assert.strictEqual(rampEng.state.playerBurst.maxFragments, 12, 'Lv.2 threshold must escalate to 12')
  assert.strictEqual(rampEng.state.playerDeck.hand.length, handBeforeBurst2, 'Burst Lv.2 must NOT draw immediate card')

  // Burst Lv.3 (odd): threshold 12 -> next 16, +1E/turn (no immediate draw)
  const b3 = rampEng.addEnergyFragments('player', 12)
  assert.strictEqual(b3.burstTriggered, true)
  assert.strictEqual(rampEng.state.playerBurst.level, 3)
  assert.strictEqual(rampEng.state.playerBurst.maxFragments, 16, 'Lv.3 threshold must escalate to 16')
  assert.strictEqual(rampEng.state.playerDeck.hand.length, handBeforeBurst2, 'Burst Lv.3 must NOT draw immediate card')

  // Verify permanent next-turn bonuses at Burst Lv.3 (Turn 4+ base = 3E, 5 Draw -> 3+3=6E, 5+floor(3/2)=6 Draw)
  rampEng.state.playerEnergy = 0
  clearHandToDiscard(rampEng.state.playerDeck)
  rampEng.endTurn('player')
  rampEng.state.enemyEnergy = 0
  clearHandToDiscard(rampEng.state.enemyDeck)
  rampEng.endTurn('enemy')
  assert.strictEqual(rampEng.state.playerMaxEnergy, 6, 'Burst Lv.3 on Turn 4+ must grant 3+3=6 Max Energy')
  assert.strictEqual(rampEng.state.playerDeck.hand.length, 6, 'Burst Lv.3 on Turn 4+ must draw 5+floor(3/2)=6 cards')

  // Keep mechanic: escalating fragment cost (1 -> 2 -> 3), survives End Turn, resets cost next turn
  rampEng.state.playerBurst.fragments = 6
  const keepCandidates = rampEng.state.playerDeck.hand.filter(
    (c) => !c.def.tags.includes('Retain') && !c.def.tags.includes('Ethereal') && !c.def.tags.includes('Curse'),
  )
  assert(keepCandidates.length >= 3, 'Need at least 3 non-Retain cards in hand to test Keep 1->2->3')
  assert.strictEqual(rampEng.getKeepCost('player'), 1)
  const k1 = rampEng.keepCard('player', keepCandidates[0].uid)
  assert.strictEqual(k1.ok, true)
  assert.strictEqual(k1.cost, 1)
  assert.strictEqual(rampEng.state.playerBurst.fragments, 5)
  assert.strictEqual(keepCandidates[0].kept, true)

  assert.strictEqual(rampEng.getKeepCost('player'), 2)
  const k2 = rampEng.keepCard('player', keepCandidates[1].uid)
  assert.strictEqual(k2.ok, true)
  assert.strictEqual(k2.cost, 2)
  assert.strictEqual(rampEng.state.playerBurst.fragments, 3)

  assert.strictEqual(rampEng.getKeepCost('player'), 3)
  const k3 = rampEng.keepCard('player', keepCandidates[2].uid)
  assert.strictEqual(k3.ok, true)
  assert.strictEqual(k3.cost, 3)
  assert.strictEqual(rampEng.state.playerBurst.fragments, 0)
  assert.strictEqual(rampEng.getKeepCost('player'), 4)

  const keptUids = [keepCandidates[0].uid, keepCandidates[1].uid, keepCandidates[2].uid]
  rampEng.state.playerEnergy = 0
  rampEng.endTurn('player')
  for (const uid of keptUids) {
    const stillInHand = rampEng.state.playerDeck.hand.find((c) => c.uid === uid)
    assert(stillInHand, `Kept card ${uid} must stay in hand through End Turn`)
    assert.strictEqual(stillInHand.kept, false, 'Kept flag must reset after surviving End Turn')
  }
  rampEng.state.enemyEnergy = 0
  rampEng.endTurn('enemy')
  assert.strictEqual(rampEng.getKeepCost('player'), 1, 'Keep cost must reset to 1 on next turn')

  // Steal & Consume Fragments test
  rampEng.state.enemyBurst.fragments = 3
  rampEng.state.playerBurst.fragments = 1
  const stolen = rampEng.stealEnergyFragments('player', 2)
  assert.strictEqual(stolen, 2)
  assert.strictEqual(rampEng.state.enemyBurst.fragments, 1)
  assert.strictEqual(rampEng.state.playerBurst.fragments, 3)
  const consumed = rampEng.consumeEnergyFragments('player', 2)
  assert.strictEqual(consumed, 2)
  assert.strictEqual(rampEng.state.playerBurst.fragments, 1)

  // 11. Sanctuary Bond XP Curve, Daily Cap, Neglect Decay, Escalating Stage 2 Gates & Slot Unlocks
  const SYS_DIR = path.join(OUT_DIR, '_systems')
  execFileSync(
    process.execPath,
    [
      path.resolve(PROJECT_ROOT, 'node_modules/typescript/bin/tsc'),
      path.resolve(PROJECT_ROOT, 'src/systems/index.ts'),
      '--outDir',
      SYS_DIR,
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
  const systems = require(path.join(SYS_DIR, 'systems/index.js'))

  // Bond XP curve & Lv 60 cap
  assert.strictEqual(systems.xpToNextBondLevel(1), Math.round(20 + 4.5 * 1 + 0.045 * 1))
  assert.strictEqual(systems.xpToNextBondLevel(10), Math.round(20 + 4.5 * 10 + 0.045 * 100))
  assert.strictEqual(systems.xpToNextBondLevel(60), 0, 'Lv 60 must be capped')

  // Daily 150 XP cap + next-day reset
  const day1 = new Date('2026-12-09T10:00:00').getTime()
  const day2 = new Date('2026-12-10T10:00:00').getTime()
  const bState = systems.createDefaultBondState(day1)
  const g1 = systems.grantBondXp(bState, 100, day1)
  assert.strictEqual(g1.gained, 100)
  assert.strictEqual(bState.dailyBondXpEarned, 100)
  const g2 = systems.grantBondXp(bState, 100, day1)
  assert.strictEqual(g2.gained, 50, 'Daily Bond XP cap must clamp at 150/day')
  assert.strictEqual(bState.dailyBondXpEarned, 150)
  const g3 = systems.grantBondXp(bState, 20, day2)
  assert.strictEqual(g3.gained, 20, 'Daily Bond XP cap must reset on new local date')
  assert.strictEqual(bState.dailyBondXpEarned, 20)

  // Neglect decay & multipliers (never reduces Bond Level)
  const lvBeforeDecay = bState.bondLevel
  const petMock = { hunger: 80, happiness: 80, lastDecayAt: day1 }
  systems.applyRealTimeNeglectDecay(petMock, day1 + 10 * 3_600_000) // 10h -> -40 hunger, -30 happiness
  assert.strictEqual(petMock.hunger, 40)
  assert.strictEqual(petMock.happiness, 50)
  assert.strictEqual(bState.bondLevel, lvBeforeDecay, 'Neglect must never reduce Bond Level')
  assert.strictEqual(systems.getNeglectMultipliers(75, 75).bondMult, 1.0)
  assert.strictEqual(systems.getNeglectMultipliers(25, 75).shardMult, 0.5)
  assert.strictEqual(systems.getNeglectMultipliers(25, 75).bondMult, 0.5)
  assert.strictEqual(systems.getNeglectMultipliers(5, 75).bondMult, 0)
  assert.strictEqual(systems.computeAfkBondXp(75, 75, 15), 36, 'AFK Bond XP must cap at 12h * 3 = 36 XP')
  assert.strictEqual(systems.computeAfkBondXp(55, 75, 10), 0, 'AFK Bond XP requires both Hunger & Happiness > 60%')

  // Escalating Stage 2 Evolution gates (1..6), incubation, 2x speed-up, claim & 1337 bypass
  assert.deepStrictEqual(
    systems.STAGE2_EVOLUTION_GATES.map((g) => [g.minBondLevel, g.shardCost, g.durationHours]),
    [
      [10, 150, 12],
      [20, 275, 24],
      [30, 450, 36],
      [40, 675, 48],
      [50, 950, 72],
      [60, 1300, 96],
    ],
  )
  const evoRoster = new RosterStore()
  const testAxie = evoRoster.list()[0]
  const evoPet = systems.createDefaultBondState(day1)
  evoPet.bondLevel = 9
  let shards = 500
  const spend = (n) => {
    if (shards < n) return false
    shards -= n
    return true
  }
  const failBond = systems.startPartEvolution({
    roster: evoRoster,
    axieId: testAxie.id,
    slot: 'Horn',
    pet: evoPet,
    savePet: () => {},
    shards,
    spendShards: spend,
    sandbox: false,
    now: day1,
  })
  assert.strictEqual(failBond.ok, false, '1st Stage 2 must require Bond Lv 10')
  evoPet.bondLevel = 10
  const start1 = systems.startPartEvolution({
    roster: evoRoster,
    axieId: testAxie.id,
    slot: 'Horn',
    pet: evoPet,
    savePet: () => {},
    shards,
    spendShards: spend,
    sandbox: false,
    now: day1,
  })
  assert.strictEqual(start1.ok, true)
  assert.strictEqual(shards, 350, '1st Stage 2 must cost 150 shards')
  assert(evoPet.evolvingPart && evoPet.evolvingPart.endsAt === day1 + 12 * 3_600_000)
  // Cannot incubate 2nd part simultaneously
  const failConcurrent = systems.startPartEvolution({
    roster: evoRoster,
    axieId: testAxie.id,
    slot: 'Tail',
    pet: evoPet,
    savePet: () => {},
    shards,
    spendShards: spend,
    sandbox: false,
    now: day1,
  })
  assert.strictEqual(failConcurrent.ok, false, 'Only 1 part can incubate at a time')
  // Speed up cost starts at 2x base cost (300) and prorates at halfway (150)
  assert.strictEqual(systems.getSpeedUpShardCost(evoPet.evolvingPart, 150, day1), 300)
  assert.strictEqual(systems.getSpeedUpShardCost(evoPet.evolvingPart, 150, day1 + 6 * 3_600_000), 150)
  // Claim once timer finishes
  const claimOk = systems.claimPartEvolution({
    roster: evoRoster,
    axieId: testAxie.id,
    pet: evoPet,
    savePet: () => {},
    now: day1 + 12 * 3_600_000,
  })
  assert.strictEqual(claimOk.ok, true)
  assert.strictEqual(evoRoster.get(testAxie.id).partStages.Horn, 2)
  assert.strictEqual(evoPet.evolvingPart, null)

  // 3-Biome × 3-Axie (Max 9) Sanctuary unlocks & 0.67 shards/hr scaling
  assert.strictEqual(systems.INITIAL_SANCTUARY_SLOTS, 2)
  assert.strictEqual(systems.MAX_SANCTUARY_AXIES, 9)
  assert.strictEqual(systems.MAX_AXIES_PER_BIOME, 3)
  assert.strictEqual(systems.BASE_SHARDS_PER_HAPPY_AXIE_HR, 0.67)
  const meadow3Blocked = systems.checkMeadowSlot3Unlock(2, {
    highestRankedFloorCleared: 5,
    shards: 200,
    sandbox: false,
  })
  assert.strictEqual(meadow3Blocked.canUnlock, false, 'Meadow Slot 3 requires Ranked Floor 10')
  const meadow3Ready = systems.checkMeadowSlot3Unlock(2, {
    highestRankedFloorCleared: 10,
    shards: 120,
    sandbox: false,
  })
  assert.strictEqual(meadow3Ready.canUnlock, true, 'Meadow Slot 3 unlocks at Tower F10 + 120 shards')
  const lagoonBlocked = systems.checkBiomeUnlock('lagoon', ['meadow'], {
    highestRankedFloorCleared: 20,
    shards: 300,
    sandbox: false,
  })
  assert.strictEqual(lagoonBlocked.canUnlock, false, 'Coral Lagoon requires Ranked Floor 25')
  const lagoonReady = systems.checkBiomeUnlock('lagoon', ['meadow'], {
    highestRankedFloorCleared: 25,
    shards: 300,
    sandbox: false,
  })
  assert.strictEqual(lagoonReady.canUnlock, true, 'Coral Lagoon unlocks at Tower F25 + 300 shards')
  const ruinsBlocked = systems.checkBiomeUnlock('ruins', ['meadow', 'lagoon'], {
    highestRankedFloorCleared: 49,
    shards: 600,
    sandbox: false,
  })
  assert.strictEqual(ruinsBlocked.canUnlock, false, 'Ancient Ruins requires Ranked Floor 50')
  const ruinsSandbox = systems.checkBiomeUnlock('ruins', ['meadow'], {
    highestRankedFloorCleared: 0,
    shards: 0,
    sandbox: true,
  })
  assert.strictEqual(ruinsSandbox.canUnlock, true, '1337 Sandbox bypasses all Biome gates')

  // 12. Full Runes & Charms Audit (0 stubs), Exact Rage->Fury Form + Endless Anger, VFX Assets, & Tower/Bond Unlocks
  const {
    runeHasExecutableHook,
    charmHasExecutableHook,
    isInFuryForm,
    getRageAttackBonus,
    getRageIncomingPenalty,
    getFuryDamageMultiplier,
    getStatusStacks,
    applyCharmModifiersToCard,
  } = require(path.join(ENG_DIR, 'index.js'))

  // 12a. Every Rune & Charm must have an executable hook (0 stubs) & cover all 9 classes + Neutral
  assert(RUNES_CATALOG.length >= 55, `Expected >=55 Runes, got ${RUNES_CATALOG.length}`)
  assert(CHARMS_CATALOG.length >= 50, `Expected >=50 Charms, got ${CHARMS_CATALOG.length}`)
  for (const r of RUNES_CATALOG) {
    assert(runeHasExecutableHook(r), `Rune has no executable hook: ${r.id} (${r.name})`)
    assert(r.unlockCondition && r.unlockCondition.label, `Rune missing unlockCondition: ${r.id}`)
  }
  for (const c of CHARMS_CATALOG) {
    assert(charmHasExecutableHook(c), `Charm has no executable hook: ${c.id} (${c.name})`)
  }
  const charmClasses = new Set(CHARMS_CATALOG.map((c) => c.cls))
  for (const cls of ['Neutral', 'Beast', 'Aquatic', 'Plant', 'Bird', 'Bug', 'Reptile', 'Mech', 'Dawn', 'Dusk']) {
    assert(charmClasses.has(cls), `Missing Charm class: ${cls}`)
  }

  // 12b. Verify Fury Form & Buff VFX + SFX files exist on disk
  for (const rel of [
    'public/assets/vfx/fury_form/clip.json',
    'public/assets/vfx/fury_form/atlas.png',
    'public/assets/vfx/fury_on_transfrom/clip.json',
    'public/assets/vfx/fury_on_transfrom/atlas.png',
    'public/assets/vfx/rage/clip.json',
    'public/assets/vfx/bubble_bomb/clip.json',
    'public/assets/sfx/morph_aura_burst.wav',
    'public/assets/sfx/power_awaken.wav',
    'public/assets/sfx/bubble_bomb.wav',
  ]) {
    assert(fs.existsSync(path.resolve(PROJECT_ROOT, rel)), `Missing VFX/SFX asset: ${rel}`)
  }

  // 12c. Exact Rage & Endless Anger -> Fury Form ("Super Saiyan") test
  const furyTeams = createStarterTeams()
  for (const u of [...furyTeams.playerTeam, ...furyTeams.enemyTeam]) {
    u.rune = null
    u.charms = []
    u.statuses = []
  }
  const beastUnit = furyTeams.playerTeam[1]
  beastUnit.rune = { id: 'endless-anger', name: 'Endless Anger', axieClass: 'Beast', description: '' }
  const furyEng = new BattleEngine(7777, furyTeams, 'origins')
  const liveBeast = furyEng.state.playerTeam[1]
  const liveDummy = furyEng.state.playerTeam[0]
  const liveEnemy = furyEng.state.enemyTeam[0]
  liveEnemy.hp = 500
  liveEnemy.shield = 0

  // Endless Anger grants +3 Rage at Turn 1 start
  assert.strictEqual(getStatusStacks(liveBeast, 'rage'), 3, 'Endless Anger must grant +3 Rage at turn start')
  assert.strictEqual(getRageAttackBonus(liveBeast), 6, 'Endless Anger Rage must grant +2 DMG/stack (3*2=6)')
  assert.strictEqual(getRageIncomingPenalty(liveBeast), 0, 'Endless Anger must remove Rage incoming DMG penalty')
  // Standard unit without Endless Anger: +1 DMG/stack & +1 incoming penalty/stack
  liveDummy.statuses = [{ id: 'rage', name: 'Rage', stacks: 4, kind: 'buff' }]
  assert.strictEqual(getRageAttackBonus(liveDummy), 4, 'Default Rage must grant +1 DMG/stack')
  assert.strictEqual(getRageIncomingPenalty(liveDummy), 4, 'Default Rage must add +1 incoming DMG/stack')

  // Push Endless Anger Beast to 10 Rage mid-turn -> triggers Fury Form (+1E, +1 Draw, +65% Attack DMG, blocks fragments & new Rage)
  liveBeast.statuses = [{ id: 'rage', name: 'Rage', stacks: 8, kind: 'buff' }]
  liveBeast.charms = [{ id: 'mad-moon-mask', name: 'Mad Moon Mask', axieClass: 'Beast', description: '' }]
  furyEng.state.playerEnergy = 3
  furyEng.state.playerBurst.fragments = 2
  furyEng.state.playerDeck.hand = furyEng.state.playerDeck.hand.slice(0, 2)
  const handBeforeFury = furyEng.state.playerDeck.hand.length
  const rageCardDef = {
    ...strikeDef,
    id: 'test-fury-trigger',
    name: 'Fury Trigger',
    axieClass: 'Beast',
    cost: 1,
    damage: 100,
  }
  furyEng.state.playerDeck.hand.push({ uid: 'ft-1', def: rageCardDef, ownerAxieId: liveBeast.id })
  const ftRes = furyEng.playCard('player', 'ft-1', liveEnemy.id)
  assert.strictEqual(isInFuryForm(liveBeast), true, 'Hitting 10 Rage on owner turn must enter Fury Form')
  assert.strictEqual(getStatusStacks(liveBeast, 'rage'), 0, 'Fury Form must consume all 10 Rage stacks')
  assert.strictEqual(furyEng.state.playerEnergy, 3, 'Spending 1E + Fury +1E must net 3E')
  assert.strictEqual(furyEng.state.playerDeck.hand.length, handBeforeFury + 1, 'Fury Form must draw 1 card')
  assert.strictEqual(getFuryDamageMultiplier(liveBeast), 1.65, 'Endless Anger Fury must deal 1.65x (+50% +15%)')
  assert.strictEqual(ftRes.targets[0].damageDealt, 165, 'Attack in Endless Anger Fury Form must deal 165 DMG')
  assert.strictEqual(furyEng.state.playerBurst.fragments, 2, 'Fury Form must block Energy Fragment generation')

  // Ending owner turn clears Fury Form
  furyEng.endTurn('player')
  assert.strictEqual(isInFuryForm(liveBeast), false, 'Fury Form must expire at end of owner turn')

  // 12d. Charm deck mutations (Pre Order Tag, Scotch Tape, Discount Coupon)
  const mutated = applyCharmModifiersToCard(strikeDef, ['pre-order-tag', 'scotch-tape', 'discount-coupon'])
  assert(mutated.tags.includes('Innate'), 'Pre Order Tag must add Innate')
  assert(mutated.tags.includes('Retain'), 'Scotch Tape must add Retain')
  assert(mutated.tags.includes('Banish'), 'Discount Coupon must add Banish')
  assert.strictEqual(mutated.cost, 0, 'Discount Coupon must reduce Energy cost by 1 (min 0)')

  // 12e. Rune Unlock Progression (Starter F0, Tower F5-100, Bond Mystics Lv 15/30/45, Sandbox 1337)
  const pStart = { highestTowerFloor: 0, maxBondByClass: {}, highestBondAny: 1, sandbox: false }
  assert.strictEqual(systems.isRuneUnlocked(getRuneById('leftover-potion'), pStart), true)
  assert.strictEqual(systems.isRuneUnlocked(getRuneById('pure-power'), pStart), false, 'Pure Power locked until F10')
  assert.strictEqual(
    systems.isRuneUnlocked(getRuneById('pure-power'), { ...pStart, highestTowerFloor: 10 }),
    true,
  )
  assert.strictEqual(
    systems.isRuneUnlocked(getRuneById('lone-wolf'), { ...pStart, highestTowerFloor: 99 }),
    false,
  )
  assert.strictEqual(
    systems.isRuneUnlocked(getRuneById('lone-wolf'), { ...pStart, highestTowerFloor: 100 }),
    true,
  )
  assert.strictEqual(
    systems.isRuneUnlocked(getRuneById('endless-anger'), { ...pStart, maxBondByClass: { Beast: 44 } }),
    false,
  )
  assert.strictEqual(
    systems.isRuneUnlocked(getRuneById('endless-anger'), { ...pStart, maxBondByClass: { Beast: 45 } }),
    true,
    'Endless Anger unlocks at Beast Bond Lv 45',
  )
  const pSandbox = { highestTowerFloor: 0, maxBondByClass: {}, highestBondAny: 1, sandbox: true }
  assert.strictEqual(
    systems.getUnlockedRuneIds(pSandbox).length,
    RUNES_CATALOG.length,
    '1337 Sandbox must unlock all Runes instantly',
  )

  // 13. Official Origins Status Fidelity Audit: Rage->Fury (Turns 1-5), Bubble->Bubble Bomb, Two-Type Feather, Leaf, Poison, Spike/Bloodspike, Bulwark, Cleanser/Meditate/Turn-Decay
  const {
    addBubble,
    addRage,
    addUnitStatus,
    dispelUnitBuffs,
    processSpikeOnDamage,
    STATUS_METADATA,
  } = require(path.join(ENG_DIR, 'index.js'))

  const addSt = (unit, id, stacks) => {
    const meta = STATUS_METADATA[id]
    return addUnitStatus(unit, {
      id,
      name: meta?.name ?? id,
      stacks,
      kind: meta?.kind ?? 'buff',
    })
  }

  // 13a. Endless Anger Turn 1 -> 5 exact Rage/Fury cycle (3 -> 6 -> 9 -> Fury -> 0)
  const eaTeams = createStarterTeams()
  for (const u of [...eaTeams.playerTeam, ...eaTeams.enemyTeam]) {
    u.rune = null
    u.charms = []
    u.statuses = []
    u.hp = 600
    u.maxHp = 600
  }
  eaTeams.playerTeam[1].rune = { id: 'endless-anger', name: 'Endless Anger', axieClass: 'Beast', description: '' }
  const eaEng = new BattleEngine(9001, eaTeams, 'origins')
  const eaBeast = eaEng.state.playerTeam[1]
  // Turn 1: 3 Rage, NOT Fury
  assert.strictEqual(getStatusStacks(eaBeast, 'rage'), 3, 'Endless Anger Turn 1 must start at 3 Rage')
  assert.strictEqual(isInFuryForm(eaBeast), false, 'Endless Anger Turn 1 must NOT be in Fury')
  // Turn 2: 6 Rage, NOT Fury
  eaEng.endTurn('player')
  eaEng.endTurn('enemy')
  assert.strictEqual(getStatusStacks(eaBeast, 'rage'), 6, 'Endless Anger Turn 2 must be at 6 Rage')
  assert.strictEqual(isInFuryForm(eaBeast), false, 'Endless Anger Turn 2 must NOT be in Fury')
  // Turn 3: 9 Rage, NOT Fury
  eaEng.endTurn('player')
  eaEng.endTurn('enemy')
  assert.strictEqual(getStatusStacks(eaBeast, 'rage'), 9, 'Endless Anger Turn 3 must be at 9 Rage')
  assert.strictEqual(isInFuryForm(eaBeast), false, 'Endless Anger Turn 3 must NOT be in Fury')
  // Turn 4: +3 -> 12 >= 10 -> enters Fury Form automatically at Turn 4 Start!
  eaEng.endTurn('player')
  const retainedBeforeT4 = eaEng.state.playerDeck.hand.length
  const burstBonusDrawT4 = Math.floor(eaEng.state.playerBurst.level / 2)
  eaEng.endTurn('enemy')
  assert.strictEqual(isInFuryForm(eaBeast), true, 'Endless Anger Turn 4 must enter Fury Form at 10+ Rage')
  assert.strictEqual(getStatusStacks(eaBeast, 'rage'), 0, 'Entering Fury Form must reset Rage to 0')
  assert.strictEqual(eaEng.state.playerEnergy, eaEng.state.playerMaxEnergy + 1, 'Fury Form must grant +1 Energy')
  assert.strictEqual(
    eaEng.state.playerDeck.hand.length,
    Math.min(10, retainedBeforeT4 + 5 + burstBonusDrawT4 + 1),
    'Turn 4 draw + Fury +1 Draw must match expected hand size',
  )
  // Cannot gain Rage while in Fury Form
  addRage(eaBeast, 5, 'player', eaEng.state)
  assert.strictEqual(getStatusStacks(eaBeast, 'rage'), 0, 'Cannot gain Rage while Fury Form is active')
  // Turn 4 End exits Fury with 0 Rage; Turn 5 Start adds +3 Rage cleanly (NOT Fury)
  eaEng.endTurn('player')
  assert.strictEqual(isInFuryForm(eaBeast), false, 'Fury Form must expire at Turn 4 end')
  assert.strictEqual(getStatusStacks(eaBeast, 'rage'), 0, 'Rage must be 0 after exiting Fury Form')
  eaEng.endTurn('enemy')
  assert.strictEqual(isInFuryForm(eaBeast), false, 'Turn 5 must NOT immediately re-enter Fury')
  assert.strictEqual(getStatusStacks(eaBeast, 'rage'), 3, 'Turn 5 must start fresh at 3 Rage from Endless Anger')

  // 13b. Bubble -> Bubble Bomb (5 Bubbles = 1 Bubble Bomb + 1 Bubble; Attack detonates for 20 AoE DMG & resets bubble_bomb=0)
  const bubTeams = createStarterTeams()
  for (const u of [...bubTeams.playerTeam, ...bubTeams.enemyTeam]) {
    u.rune = null; u.charms = []; u.statuses = []; u.hp = 400; u.maxHp = 400; u.shield = 0
  }
  const bubEng = new BattleEngine(9002, bubTeams, 'origins')
  const bubAttacker = bubEng.state.playerTeam[0]
  addBubble(bubAttacker, 5)
  assert.strictEqual(getStatusStacks(bubAttacker, 'bubble_bomb'), 1, '5 Bubbles must produce 1 Bubble Bomb')
  assert.strictEqual(getStatusStacks(bubAttacker, 'bubble'), 1, '5 Bubbles must leave 1 remainder Bubble')
  bubEng.state.playerEnergy = 5
  const eHpBeforeBomb = bubEng.state.enemyTeam.map((e) => e.hp)
  bubEng.state.playerDeck.hand.push({ uid: 'bb-atk', def: strikeDef, ownerAxieId: bubAttacker.id })
  bubEng.playCard('player', 'bb-atk', bubEng.state.enemyTeam[0].id)
  assert.strictEqual(getStatusStacks(bubAttacker, 'bubble_bomb'), 0, 'Playing an Attack card must consume all Bubble Bombs')
  // Enemies 1 and 2 were not the primary target -> must have taken exactly 20 AoE Bubble Bomb DMG
  assert.strictEqual(bubEng.state.enemyTeam[1].hp, eHpBeforeBomb[1] - 20, 'Bubble Bomb must deal 20 AoE DMG to enemy 2')
  assert.strictEqual(bubEng.state.enemyTeam[2].hp, eHpBeforeBomb[2] - 20, 'Bubble Bomb must deal 20 AoE DMG to enemy 3')

  // 13c. Two-Type Feather (Base Feather max 10, Orange Feather max 20, allied attack ramp, reset on Feather=0, Feather Descend)
  const fthTeams = createStarterTeams()
  for (const u of [...fthTeams.playerTeam, ...fthTeams.enemyTeam]) {
    u.rune = null; u.charms = []; u.statuses = []; u.hp = 500; u.maxHp = 500; u.shield = 0
  }
  fthTeams.playerTeam[2].rune = { id: 'feather-descend', name: 'Feather Descend', axieClass: 'Bird', description: '' }
  const fthEng = new BattleEngine(9003, fthTeams, 'origins')
  const fAlly0 = fthEng.state.playerTeam[0]
  const fAlly1 = fthEng.state.playerTeam[1]
  const fBird = fthEng.state.playerTeam[2]
  const fEnemy = fthEng.state.enemyTeam[0]
  addSt(fAlly0, 'feather', 3)
  addSt(fAlly1, 'feather', 2)
  assert.strictEqual(getStatusStacks(fBird, 'feather'), 2, 'Feather Descend must grant +2 Feather at turn start')
  fthEng.state.playerEnergy = 10
  fthEng.state.playerDeck.hand.push({ uid: 'fth-atk-1', def: strikeDef, ownerAxieId: fAlly0.id })
  const fAtk1 = fthEng.playCard('player', 'fth-atk-1', fEnemy.id)
  // Allied attack ramps orange_feather by +1 on ALL feathered allies BEFORE dmg calc -> +1 Orange Feather -> 101 DMG
  assert.strictEqual(getStatusStacks(fAlly0, 'orange_feather'), 1, 'Allied attack must ramp Orange Feather on attacker')
  assert.strictEqual(getStatusStacks(fAlly1, 'orange_feather'), 1, 'Allied attack must ramp Orange Feather on feathered ally')
  assert.strictEqual(getStatusStacks(fBird, 'orange_feather'), 1, 'Allied attack must ramp Orange Feather on feathered Bird')
  assert.strictEqual(getStatusStacks(fAlly0, 'feather'), 3, 'Normal attacks must NOT wipe Base Feather')
  assert.strictEqual(fAtk1.targets[0].damageDealt, 101, 'Orange Feather (+1) must add flat bonus Attack DMG')
  // Cap check at 20 Orange Feather
  addSt(fAlly0, 'orange_feather', 50)
  assert.strictEqual(getStatusStacks(fAlly0, 'orange_feather'), 20, 'Orange Feather must cap at 20')
  // If Base Feather reaches 0 (dispel), Orange Feather must immediately reset to 0
  fAlly0.statuses = fAlly0.statuses.filter((s) => s.id === 'feather' || s.id === 'orange_feather')
  dispelUnitBuffs(fAlly0, 3) // removes all 3 Base Feather stacks -> must also reset Orange Feather to 0
  assert.strictEqual(getStatusStacks(fAlly0, 'feather'), 0)
  assert.strictEqual(getStatusStacks(fAlly0, 'orange_feather'), 0, 'Orange Feather must reset to 0 when Base Feather hits 0')
  // Feather Descend: hitting 10 Base Feather consumes 4 -> adds 3 Feather Daggers to Hand once/turn
  fthEng.state.playerDeck.hand = []
  addSt(fBird, 'feather', 8) // 2 + 8 = 10 -> triggers on next card play or immediately on turn start
  fthEng.state.playerDeck.hand.push({ uid: 'fth-trigger', def: strikeDef, ownerAxieId: fBird.id })
  fthEng.playCard('player', 'fth-trigger', fEnemy.id)
  assert.strictEqual(getStatusStacks(fBird, 'feather'), 6, 'Feather Descend must consume 4 Base Feather at 10 stacks')
  const daggers = fthEng.state.playerDeck.hand.filter((c) => c.def.id === 'token-feather-dagger')
  assert.strictEqual(daggers.length, 3, 'Feather Descend must add 3 Feather Daggers to Hand')

  // 13d. Leaf Stacks (cap 5, heals 4*leaf at End Turn without consuming stacks, respects Doubt -20%)
  const leafTeams = createStarterTeams()
  for (const u of [...leafTeams.playerTeam, ...leafTeams.enemyTeam]) {
    u.rune = null; u.charms = []; u.statuses = []; u.hp = 300; u.maxHp = 500; u.shield = 0
  }
  const leafEng = new BattleEngine(9004, leafTeams, 'origins')
  const leafUnit = leafEng.state.playerTeam[0]
  addSt(leafUnit, 'leaf', 9)
  assert.strictEqual(getStatusStacks(leafUnit, 'leaf'), 5, 'Leaf must cap at 5 stacks')
  leafEng.endTurn('player')
  assert.strictEqual(leafUnit.hp, 320, '5 Leaf stacks must heal 4*5 = 20 HP at End Turn')
  assert.strictEqual(getStatusStacks(leafUnit, 'leaf'), 5, 'Leaf stacks must NOT be consumed at End Turn')
  // Test Doubt (-20% heal -> 16 HP)
  leafEng.endTurn('enemy')
  addSt(leafUnit, 'doubt', 1)
  leafEng.endTurn('player')
  assert.strictEqual(leafUnit.hp, 336, 'Leaf heal with Doubt (-20%) must heal 16 HP')
  assert.strictEqual(getStatusStacks(leafUnit, 'doubt'), 0, 'Turn-based Doubt must decay cleanly at End Turn')

  // 13e. Poison (cap 30, ticks 3*poison Pure HP ignoring Shield at OWNER Turn Start, decrements by 1)
  const poiTeams = createStarterTeams()
  for (const u of [...poiTeams.playerTeam, ...poiTeams.enemyTeam]) {
    u.rune = null; u.charms = []; u.statuses = []; u.hp = 400; u.maxHp = 400; u.shield = 0
  }
  const poiEng = new BattleEngine(9005, poiTeams, 'origins')
  const poiEnemy = poiEng.state.enemyTeam[0]
  poiEnemy.shield = 80
  addSt(poiEnemy, 'poison', 40)
  assert.strictEqual(getStatusStacks(poiEnemy, 'poison'), 30, 'Poison must cap at 30 stacks')
  poiEnemy.statuses = [{ id: 'poison', name: 'Poison', stacks: 6, kind: 'debuff' }]
  // Player turn has not ended yet -> enemy poison hasn't ticked
  assert.strictEqual(poiEnemy.hp, 400)
  // End player turn -> enemy Turn Start ticks Poison: 6*3 = 18 Pure HP (ignores 80 Shield) and decays 6 -> 5
  poiEng.endTurn('player')
  assert.strictEqual(poiEnemy.hp, 382, 'Poison must deal 3*stacks Pure HP loss ignoring Shield at owner Turn Start')
  assert.strictEqual(getStatusStacks(poiEnemy, 'poison'), 5, 'Poison must decrement by 1 after ticking')

  // 13f. Spike & Bloodspike (90 DMG w/ 4 Spike -> consumes 2 Spike, +10 Bloodspike, hits front enemy twice for 5 DMG, undispellable, death Pure AoE)
  const spkTeams = createStarterTeams()
  for (const u of [...spkTeams.playerTeam, ...spkTeams.enemyTeam]) {
    u.rune = null; u.charms = []; u.statuses = []; u.hp = 400; u.maxHp = 400; u.shield = 0
  }
  const spkEng = new BattleEngine(9006, spkTeams, 'origins')
  const spkUnit = spkEng.state.playerTeam[0]
  const spkFrontEnemy = spkEng.state.enemyTeam[0]
  addSt(spkUnit, 'spike', 4)
  const spkRes = processSpikeOnDamage(spkUnit, 90, spkEng.state.enemyTeam)
  assert.strictEqual(spkRes.triggers, 2, 'Taking 90 DMG with 4 Spike must trigger twice (2 * 45)')
  assert.strictEqual(getStatusStacks(spkUnit, 'spike'), 2, '2 Spike stacks must be consumed (4 -> 2)')
  assert.strictEqual(getStatusStacks(spkUnit, 'bloodspike'), 10, '2 Spike triggers must add 10 Bloodspike')
  assert.strictEqual(spkFrontEnemy.hp, 390, '2 Spike triggers must hit front enemy twice for 5 DMG (10 total)')
  // Bloodspike is undispellable
  dispelUnitBuffs(spkUnit, 5)
  assert.strictEqual(getStatusStacks(spkUnit, 'bloodspike'), 10, 'Bloodspike must be undispellable')
  // On death, Bloodspike deals Pure DMG to all living enemies
  spkUnit.hp = 10
  spkEng.endTurn('player')
  spkEng.state.enemyEnergy = 5
  spkEng.state.enemyDeck.hand.push({ uid: 'kill-spk', def: strikeDef, ownerAxieId: spkFrontEnemy.id })
  const enemyHpsPreDeath = spkEng.state.enemyTeam.map((e) => e.hp)
  spkEng.playCard('enemy', 'kill-spk', spkUnit.id)
  assert.strictEqual(spkUnit.hp, 0)
  // Note: taking 100 lethal dmg also triggers remaining 2 Spike -> +10 Bloodspike = 20 total if spike was still present,
  // but we dispelled spike above, so Bloodspike is exactly 10!
  for (let i = 0; i < 3; i++) {
    assert.strictEqual(
      spkEng.state.enemyTeam[i].hp,
      enemyHpsPreDeath[i] - 10,
      `Bloodspike death burst must deal 10 Pure DMG to enemy ${i}`,
    )
  }

  // 13g. Bulwark (fires BEFORE Shields drop at enemy turn end; loses 3 stacks on ally death)
  const bwTeams = createStarterTeams()
  for (const u of [...bwTeams.playerTeam, ...bwTeams.enemyTeam]) {
    u.rune = null; u.charms = []; u.statuses = []; u.hp = 400; u.maxHp = 400; u.shield = 0
  }
  const bwEng = new BattleEngine(9007, bwTeams, 'origins')
  const bwAlly0 = bwEng.state.playerTeam[0]
  const bwAlly1 = bwEng.state.playerTeam[1]
  bwAlly0.shield = 100
  bwAlly1.shield = 100 // totalAlliedShield = 200
  addSt(bwAlly0, 'bulwark', 4) // 200 * 0.05 * 4 = 40 AoE DMG
  bwEng.endTurn('player')
  // Now it is Enemy's turn. When Enemy ends turn, Player's Bulwark fires BEFORE Player's 200 Shield drops!
  const enemyHpsBeforeBw = bwEng.state.enemyTeam.map((e) => e.hp)
  bwEng.endTurn('enemy')
  for (let i = 0; i < 3; i++) {
    assert.strictEqual(
      bwEng.state.enemyTeam[i].hp,
      enemyHpsBeforeBw[i] - 40,
      `Bulwark must fire BEFORE Shields drop and deal 40 AoE DMG to enemy ${i}`,
    )
  }
  assert.strictEqual(bwAlly0.shield, 0, 'Allied Shields must drop AFTER Bulwark triggers')
  // Ally death reduces Bulwark by 3 on surviving allies
  bwAlly1.hp = 10
  bwEng.endTurn('player')
  bwEng.state.enemyEnergy = 5
  bwEng.state.enemyDeck.hand.push({ uid: 'kill-bw-ally', def: strikeDef, ownerAxieId: bwEng.state.enemyTeam[0].id })
  bwEng.playCard('enemy', 'kill-bw-ally', bwAlly1.id)
  assert.strictEqual(bwAlly1.hp, 0)
  assert.strictEqual(getStatusStacks(bwAlly0, 'bulwark'), 1, 'Ally death must reduce Bulwark by 3 (4 -> 1)')

  // 13h. Cleanser 1:1 intercept + Meditate (wake on hit +3 Rage vs untouched EOT Cleanse + +1 Energy) + STATUS_METADATA coverage
  const cmTeams = createStarterTeams()
  for (const u of [...cmTeams.playerTeam, ...cmTeams.enemyTeam]) {
    u.rune = null; u.charms = []; u.statuses = []; u.hp = 400; u.maxHp = 400; u.shield = 0
  }
  const cmEng = new BattleEngine(9008, cmTeams, 'origins')
  const cmUnit = cmEng.state.playerTeam[0]
  addSt(cmUnit, 'cleanser', 1)
  const blockedRes = addSt(cmUnit, 'weak', 2)
  assert.strictEqual(blockedRes.blockedByCleanser, true, 'Cleanser must intercept incoming debuff')
  assert.strictEqual(getStatusStacks(cmUnit, 'weak'), 0)
  assert.strictEqual(getStatusStacks(cmUnit, 'cleanser'), 0)
  // Meditate untouched expires at End Turn -> Cleanse 1 + +1 Energy next turn (immediate +1 Energy)
  addSt(cmUnit, 'weak', 2)
  addSt(cmUnit, 'meditate', 1)
  cmEng.endTurn('player')
  assert.strictEqual(getStatusStacks(cmUnit, 'meditate'), 0, 'Meditate must expire cleanly at End Turn')
  assert.strictEqual(getStatusStacks(cmUnit, 'weak'), 0, 'Untouched Meditate must cleanse a debuff on expiry')
  assert(STATUS_METADATA.orange_feather && STATUS_METADATA.bloodspike && STATUS_METADATA.bulwark && STATUS_METADATA.bubble_bomb)

  // 14. Silence Whisper (Ally + Reverse Heal + Healing Pulse + Initial Sleep), Cuckoo, Detect, Goo, Revenge, Power, beforeDeath, Fade/Degrade, Summon Death
  const { MAX_HAND_SIZE: TEST_MAX_HAND, REVENGE_CARDS_POOL } = require(path.join(ENG_DIR, 'index.js'))
  assert.strictEqual(TEST_MAX_HAND, 12, 'Official Origins max hand size must be 12')
  assert.strictEqual(REVENGE_CARDS_POOL.length, 5, 'Must have all 5 official Fallen Revenge Cards')

  // 14a. Silence Whisper on Ally -> Heal + 4 Silence Whisper (negates Bleed/Poison tick!)
  const swTeams = createStarterTeams()
  for (const u of [...swTeams.playerTeam, ...swTeams.enemyTeam]) {
    u.rune = null; u.charms = []; u.statuses = []; u.hp = 300; u.maxHp = 500; u.shield = 0
  }
  swTeams.playerTeam[0].rune = { id: 'healing-pulse', name: 'Healing Pulse', axieClass: 'Plant', description: '' }
  const swEng = new BattleEngine(9010, swTeams, 'origins')
  const swPlant = swEng.state.playerTeam[0]
  const swAlly = swEng.state.playerTeam[1]
  const swEnemy0 = swEng.state.enemyTeam[0]
  const swEnemy1 = swEng.state.enemyTeam[1]
  swEng.state.playerEnergy = 5
  const swDef = ORIGINS_PART_CARDS['plant-mouth-10'].stage1
  assert.strictEqual(swDef.targetType, 'any', 'Silence Whisper must be dual-target (any Ally or Enemy)')
  // Cast on Enemy FIRST (Initial!) -> Reverse Heal (55 DMG) + Healing Pulse 35% splash (19 DMG) + 2 Sleep on random enemy
  swEng.state.playerDeck.hand.push({ uid: 'sw-enemy', def: swDef, ownerAxieId: swPlant.id })
  const swEnemyRes = swEng.playCard('player', 'sw-enemy', swEnemy0.id)
  assert.strictEqual(swEnemy0.hp, 300 - 55, 'Silence Whisper on Enemy must Reverse Heal for 55 DMG')
  assert.strictEqual(swEnemy1.hp, 300 - Math.round(55 * 0.35), 'Healing Pulse must splash 35% Reverse Heal DMG to other enemies')
  const anyEnemyAsleep = swEng.state.enemyTeam.some((e) => getStatusStacks(e, 'sleep') >= 2)
  assert.strictEqual(anyEnemyAsleep, true, 'Initial Silence Whisper on Enemy must apply 2 Sleep to a random enemy')
  assert(swEnemyRes.targets[0].damageDealt === 55)

  // Cast on Ally -> Heal 55 + apply 4 Silence Whisper; Silence Whisper negates Poison tick!
  swEng.state.playerDeck.hand.push({ uid: 'sw-ally', def: swDef, ownerAxieId: swPlant.id })
  swEng.playCard('player', 'sw-ally', swAlly.id)
  assert.strictEqual(swAlly.hp, 355, 'Silence Whisper on Ally must Heal 55 HP')
  assert.strictEqual(getStatusStacks(swAlly, 'silence_whisper'), 4, 'Silence Whisper on Ally must apply 4 Silence Whisper stacks')
  addSt(swAlly, 'poison', 5)
  const hpBeforeNegatedPoison = swAlly.hp
  swEng.endTurn('player')
  swEng.endTurn('enemy')
  assert.strictEqual(swAlly.hp, hpBeforeNegatedPoison, 'Silence Whisper must negate Poison HP loss tick')
  assert.strictEqual(getStatusStacks(swAlly, 'silence_whisper'), 3, 'Negating Poison tick must consume 1 Silence Whisper')

  // 14b. Cuckoo blocks incoming Sleep 1:1
  addSt(swAlly, 'cuckoo', 1)
  const cuckooRes = addSt(swAlly, 'sleep', 2)
  assert.strictEqual(cuckooRes.blockedByCuckoo, true, 'Cuckoo must block Sleep')
  assert.strictEqual(getStatusStacks(swAlly, 'sleep'), 0)
  assert.strictEqual(getStatusStacks(swAlly, 'cuckoo'), 0)

  // 14c. Detect: N strips Secrets BEFORE damage & Secret trigger
  const detTeams = createStarterTeams()
  for (const u of [...detTeams.playerTeam, ...detTeams.enemyTeam]) {
    u.rune = null; u.charms = []; u.statuses = []; u.hp = 400; u.maxHp = 400; u.shield = 0
  }
  const detEng = new BattleEngine(9011, detTeams, 'origins')
  detEng.state.playerEnergy = 5
  const detAttacker = detEng.state.playerTeam[0]
  const detEnemy = detEng.state.enemyTeam[0]
  detEnemy.secrets.push({ id: 'sec-1', name: 'Trap', shieldOnHit: 50, reflectDamage: 30 })
  const detCardDef = { ...strikeDef, id: 'test-detect', name: 'Scanner', detect: 1, damage: 60 }
  detEng.state.playerDeck.hand.push({ uid: 'det-1', def: detCardDef, ownerAxieId: detAttacker.id })
  const detRes = detEng.playCard('player', 'det-1', detEnemy.id)
  assert.strictEqual(detEnemy.secrets.length, 0, 'Detect: 1 must strip enemy Secret before damage')
  assert.strictEqual(detRes.secretsTriggered.length, 0, 'Detected Secret must NOT trigger reflect/shield')
  assert.strictEqual(detEnemy.hp, 340, 'Full 60 DMG must land after Secret stripped')

  // 14d. Goo (0-cost, playable with ownerAxieId: null, Retain, on-draw discard+draw, on-play spend 1 Frag to Exile cleanly else Discard)
  const gooTeams = createStarterTeams()
  for (const u of [...gooTeams.playerTeam, ...gooTeams.enemyTeam]) {
    u.rune = null; u.charms = []; u.statuses = []
  }
  const gooEng = new BattleEngine(9012, gooTeams, 'origins')
  gooEng.state.playerEnergy = 0 // Must be playable even at 0 Energy!
  gooEng.state.playerBurst.fragments = 2
  const banishBeforeGoo = gooEng.state.playerDeck.banishPile.length
  const discBeforeGooPlay = gooEng.state.playerDeck.discardPile.length
  gooEng.state.playerDeck.hand.push({ uid: 'goo-exile', def: GOO_CURSE_CARD, ownerAxieId: null })
  assert.strictEqual(
    gooEng.canPlayCard('player', 'goo-exile'),
    true,
    'Goo must pass canPlayCard() at 0 Energy with ownerAxieId: null',
  )
  const gooExileRes = gooEng.playCard('player', 'goo-exile')
  assert.strictEqual(gooExileRes.gooOutcome, 'exiled')
  assert.strictEqual(gooEng.state.playerBurst.fragments, 1, 'Playing Goo with 2 Fragments must leave 1 Fragment')
  assert(!gooEng.state.playerDeck.hand.some((c) => c.uid === 'goo-exile'), 'Exiled Goo must not be in Hand')
  assert(!gooEng.state.playerDeck.discardPile.some((c) => c.uid === 'goo-exile'), 'Exiled Goo must not be in Discard')
  assert(!gooEng.state.playerDeck.drawPile.some((c) => c.uid === 'goo-exile'), 'Exiled Goo must not be in Draw')
  assert.strictEqual(gooEng.state.playerDeck.banishPile.length, banishBeforeGoo, 'Exiled Goo must NOT increment Banish Pile')
  assert.strictEqual(gooEng.state.playerDeck.discardPile.length, discBeforeGooPlay, 'Exiled Goo with Fragment must NOT go to Discard')
  // Playing Goo with 0 Fragments moves Goo to Discard Pile
  gooEng.state.playerBurst.fragments = 0
  gooEng.state.playerDeck.hand.push({ uid: 'goo-disc', def: GOO_CURSE_CARD, ownerAxieId: null })
  assert.strictEqual(gooEng.canPlayCard('player', 'goo-disc'), true)
  const gooDiscRes = gooEng.playCard('player', 'goo-disc')
  assert.strictEqual(gooDiscRes.gooOutcome, 'discarded')
  assert(gooEng.state.playerDeck.discardPile.some((c) => c.uid === 'goo-disc'), 'Goo played with 0 Fragments must go to Discard Pile')

  // 14d-2. Mid-turn Energy Burst Lv.1 applies starting NEXT turn (keeps current-turn Energy & Hand unchanged)
  const burstEng = new BattleEngine(9015, undefined, 'origins')
  for (const u of [...burstEng.state.playerTeam, ...burstEng.state.enemyTeam]) {
    u.rune = null; u.charms = []; u.statuses = []; u.hp = 500; u.maxHp = 500
  }
  burstEng.state.playerEnergy = 1
  burstEng.state.playerMaxEnergy = 1
  burstEng.state.playerBurst = { fragments: 5, maxFragments: 6, level: 0, burstReady: false }
  burstEng.state.playerDeck.hand = [
    { uid: 'burst-trigger-card', def: strikeDef, ownerAxieId: burstEng.state.playerTeam[0].id },
  ]
  const handBeforeBurst = burstEng.state.playerDeck.hand.length
  const burstPlayRes = burstEng.playCard('player', 'burst-trigger-card', burstEng.state.enemyTeam[0].id)
  assert.strictEqual(burstPlayRes.energyBurstTriggered, true, 'Reaching 6 Fragments mid-turn must trigger Energy Burst Lv.1')
  assert.strictEqual(burstEng.state.playerBurst.level, 1)
  assert.strictEqual(burstEng.state.playerMaxEnergy, 2, 'Energy Burst Lv.1 must permanently increase maxEnergy to 2')
  assert.strictEqual(
    burstEng.state.playerEnergy,
    0,
    'Spending 1E (1->0) + mid-turn Burst Lv.1 must keep current-turn Energy at 0',
  )
  assert.strictEqual(
    burstEng.state.playerDeck.hand.length,
    handBeforeBurst - 1,
    'Mid-turn Energy Burst Lv.1 must NOT draw immediately on the current turn',
  )

  // 14e. Revenge Cards on Draw when owner is dead + Power Card leaves cycle & clears on caster death + beforeDeath lethal prevention
  const revTeams = createStarterTeams()
  for (const u of [...revTeams.playerTeam, ...revTeams.enemyTeam]) {
    u.rune = null; u.charms = []; u.statuses = []; u.hp = 400; u.maxHp = 400; u.shield = 0
  }
  revTeams.playerTeam[0].rune = { id: 'sacred-feather', name: 'Sacred Feather', axieClass: 'Bird', description: '' }
  const revEng = new BattleEngine(9013, revTeams, 'origins')
  const revBird = revEng.state.playerTeam[0]
  const revDeadAlly = revEng.state.playerTeam[1]
  // Power card leaves deck cycle cleanly (neither Discard nor Banish)
  revEng.state.playerEnergy = 5
  const powDef = {
    ...strikeDef,
    id: 'test-sakura',
    name: 'Sakura',
    damage: 0,
    targetType: 'self',
    tags: ['Power'],
    powerEffect: { id: 'sakura', name: 'Sakura', turnStartHeal: 15 },
  }
  const bBeforePow = revEng.state.playerDeck.banishPile.length
  const dBeforePow = revEng.state.playerDeck.discardPile.length
  revEng.state.playerDeck.hand.push({ uid: 'pow-1', def: powDef, ownerAxieId: revDeadAlly.id })
  revEng.playCard('player', 'pow-1', revDeadAlly.id)
  assert.strictEqual(revDeadAlly.powers.length, 1, 'Power card must attach active Power to caster')
  assert.strictEqual(revEng.state.playerDeck.banishPile.length, bBeforePow, 'Power card leaves cycle cleanly without inflating Banish')
  assert.strictEqual(revEng.state.playerDeck.discardPile.length, dBeforePow, 'Power card leaves cycle cleanly without entering Discard')

  // Dead Axie's card transforms into Fallen's Revenge Card on draw, and Power clears on caster death
  revDeadAlly.hp = 0
  revDeadAlly.powers = []
  revEng.state.playerDeck.drawPile.unshift({ uid: 'dead-card-1', def: strikeDef, ownerAxieId: revDeadAlly.id })
  revEng.state.playerDeck.hand = []
  revEng.endTurn('player')
  revEng.endTurn('enemy')
  const drawnRevenge = revEng.state.playerDeck.hand.find((c) => c.uid === 'dead-card-1')
  assert(drawnRevenge && drawnRevenge.def.id.startsWith('revenge-'), 'Dead Axie card must transform into Fallen Revenge Card on draw')

  // beforeDeath: Sacred Feather saves revBird at 1 HP once per battle against lethal Poison!
  revBird.hp = 5
  addSt(revBird, 'poison', 10) // 30 lethal Pure HP loss at Turn Start
  revEng.endTurn('player')
  revEng.endTurn('enemy')
  assert.strictEqual(revBird.hp, 1, 'Sacred Feather beforeDeath must save unit at 1 HP against lethal Poison')
  assert.strictEqual(revBird.sacredFeatherUsed, true, 'Sacred Feather must be once per battle')
  assert(getStatusStacks(revBird, 'feather') >= 3, 'Sacred Feather rescue must grant +3 Feather')

  // 14f. Fade (Exiled at EOT) & Degrade (replaced with Confused at EOT)
  const fdEng = new BattleEngine(9014, undefined, 'origins')
  const bBeforeFd = fdEng.state.playerDeck.banishPile.length
  fdEng.state.playerDeck.hand = [
    { uid: 'fade-1', def: { ...strikeDef, tags: ['Fade'] }, ownerAxieId: fdEng.state.playerTeam[0].id },
    { uid: 'deg-1', def: { ...strikeDef, tags: ['Degrade'] }, ownerAxieId: fdEng.state.playerTeam[0].id },
  ]
  fdEng.endTurn('player')
  assert.strictEqual(fdEng.state.playerDeck.banishPile.length, bBeforeFd, 'Fade card must Exile cleanly at EOT')
  assert(!fdEng.state.playerDeck.discardPile.some((c) => c.uid === 'fade-1'), 'Fade card must NOT enter Discard')
  assert(
    fdEng.state.playerDeck.discardPile.some((c) => c.def.id === 'curse-confused'),
    'Degrade card must turn into Confused Curse in Discard at EOT',
  )

  // 14g. All 7 Official Curses Audit (Blackmail playable + hold->top of Draw; Confused/Jinx/Burn/Void Fade->Exile; Daze->Discard) & Purify priority (Draw -> Hand -> Discard)
  const {
    BLACKMAIL_CURSE_CARD,
    JINX_CURSE_CARD,
    DAZE_CURSE_CARD,
    VOID_CURSE_CARD,
  } = require(path.join(ENG_DIR, 'index.js'))

  // Verify exact Unplayable vs Playable flags across all 7 Curses
  assert(!GOO_CURSE_CARD.tags.includes('Unplayable') && GOO_CURSE_CARD.cost === 0)
  assert(!BLACKMAIL_CURSE_CARD.tags.includes('Unplayable') && BLACKMAIL_CURSE_CARD.cost === 0 && BLACKMAIL_CURSE_CARD.tags.includes('Exile'))
  for (const unp of [CONFUSED_CURSE_CARD, DAZE_CURSE_CARD, VOID_CURSE_CARD, BURN_CURSE_CARD, JINX_CURSE_CARD]) {
    assert(unp.tags.includes('Unplayable'), `${unp.name} must be Unplayable`)
  }
  for (const fader of [CONFUSED_CURSE_CARD, VOID_CURSE_CARD, BURN_CURSE_CARD, JINX_CURSE_CARD]) {
    assert(fader.tags.includes('Fade'), `${fader.name} must have Fade`)
  }
  assert(!DAZE_CURSE_CARD.tags.includes('Fade'), 'Daze must NOT have Fade')

  // Blackmail play: 0 Energy, ownerAxieId: null -> +2 Taunt on furthest (back-most) living ally + Exile
  const bmTeams = createStarterTeams()
  for (const u of [...bmTeams.playerTeam, ...bmTeams.enemyTeam]) {
    u.rune = null; u.charms = []; u.statuses = []; u.hp = 300; u.maxHp = 300; u.shield = 0
  }
  const bmEng = new BattleEngine(9016, bmTeams, 'origins')
  bmEng.state.playerEnergy = 0
  const backMostAlly = bmEng.state.playerTeam[2] // posIndex 4 (Back-Mid)
  const banishBeforeBm = bmEng.state.playerDeck.banishPile.length
  bmEng.state.playerDeck.hand.push({ uid: 'bm-play', def: BLACKMAIL_CURSE_CARD, ownerAxieId: null })
  assert.strictEqual(bmEng.canPlayCard('player', 'bm-play'), true, 'Blackmail must be playable at 0 Energy with ownerAxieId: null')
  const bmRes = bmEng.playCard('player', 'bm-play')
  assert.strictEqual(bmRes.blackmailTargetId, backMostAlly.id, 'Blackmail must target furthest living ally')
  assert.strictEqual(getStatusStacks(backMostAlly, 'taunt'), 2, 'Blackmail must apply 2 turns of Taunt to backline ally')
  assert.strictEqual(bmEng.state.playerDeck.banishPile.length, banishBeforeBm, 'Blackmail must Exile (never Banish)')
  assert(!bmEng.state.playerDeck.discardPile.some((c) => c.uid === 'bm-play'), 'Played Blackmail must NOT enter Discard')

  // Blackmail held unplayed at EOT -> moves to TOP of Draw Pile
  bmEng.state.playerDeck.hand = [
    { uid: 'bm-hold', def: BLACKMAIL_CURSE_CARD, ownerAxieId: null },
    { uid: 'jinx-eot', def: JINX_CURSE_CARD, ownerAxieId: null },
    { uid: 'daze-eot', def: DAZE_CURSE_CARD, ownerAxieId: null },
    { uid: 'void-eot', def: VOID_CURSE_CARD, ownerAxieId: null },
    { uid: 'conf-eot', def: CONFUSED_CURSE_CARD, ownerAxieId: null },
  ]
  const backHpBeforeJinx = backMostAlly.hp
  const banishBeforeEotCurses = bmEng.state.playerDeck.banishPile.length
  bmEng.endTurn('player')
  assert.strictEqual(bmEng.state.playerDeck.drawPile[0]?.uid, 'bm-hold', 'Unplayed Blackmail must move to TOP of Draw Pile at EOT')
  assert(backMostAlly.hp <= backHpBeforeJinx - 15, 'Jinx must deal 15 DMG to furthest ally at EOT')
  assert.strictEqual(bmEng.state.playerDeck.banishPile.length, banishBeforeEotCurses, 'Fading curses must Exile (never Banish)')
  assert(bmEng.state.playerDeck.discardPile.some((c) => c.uid === 'daze-eot'), 'Daze must discard at EOT and remain in cycle')
  assert(!bmEng.state.playerDeck.discardPile.some((c) => c.uid === 'void-eot' || c.uid === 'conf-eot' || c.uid === 'jinx-eot'))

  // Purify exact priority: Draw Pile -> Hand -> Discard Pile (Exile cleanly)
  const purEng = new BattleEngine(9017, undefined, 'origins')
  purEng.state.playerDeck.drawPile = [{ uid: 'c-draw', def: DAZE_CURSE_CARD, ownerAxieId: null }]
  purEng.state.playerDeck.hand = [{ uid: 'c-hand', def: GOO_CURSE_CARD, ownerAxieId: null }]
  purEng.state.playerDeck.discardPile = [{ uid: 'c-disc', def: VOID_CURSE_CARD, ownerAxieId: null }]
  const bBeforePur = purEng.state.playerDeck.banishPile.length
  assert.strictEqual(purEng.purifyCurses('player', 1), 1)
  assert.strictEqual(purEng.state.playerDeck.drawPile.length, 0, 'Purify #1 must Exile from Draw Pile first')
  assert.strictEqual(purEng.state.playerDeck.hand.length, 1)
  assert.strictEqual(purEng.purifyCurses('player', 1), 1)
  assert.strictEqual(purEng.state.playerDeck.hand.length, 0, 'Purify #2 must Exile from Hand second')
  assert.strictEqual(purEng.state.playerDeck.discardPile.length, 1)
  assert.strictEqual(purEng.purifyCurses('player', 1), 1)
  assert.strictEqual(purEng.state.playerDeck.discardPile.length, 0, 'Purify #3 must Exile from Discard Pile third')
  assert.strictEqual(purEng.state.playerDeck.banishPile.length, bBeforePur, 'Purify must Exile (never Banish)')

  // 15. Wings of Nightmare, Dark Flame Devolution (15% + 5-Pity Nightmare Body), & Collectible Tier Perks
  const {
    NIGHTMARE_ELIGIBLE_PARTS,
    NIGHTMARE_BODY_KEY,
    NIGHTMARE_ACCESSORIES,
    getNightmareEvolutionChance,
    getShinyNightmareChance,
    getAxieCollectibleTier,
    hasUnlockedNightmareAccessories,
    applyStage2ToCombo,
  } = require(path.join(ENG_DIR, 'index.js'))
  const { applyClassMorph, getActiveMorphs } = require(path.join(OUT_DIR, 'meta/index.js'))

  // 15a. Exactly 24 official Wings of Nightmare eligible parts across 6 slots
  assert.strictEqual(NIGHTMARE_ELIGIBLE_PARTS.length, 24, 'Must define all 24 official Wings of Nightmare parts')
  assert.strictEqual(NIGHTMARE_ACCESSORIES.length, 3, 'Must define Bloodmaw, Eyewyrm, Nightbloom accessories')
  assert.strictEqual(getNightmareEvolutionChance(10), 0.1, 'Nightmare chance at Bond Lv 10 must be 10%')
  assert.strictEqual(getNightmareEvolutionChance(60), 0.35, 'Nightmare chance at Bond Lv 60 must be 35%')
  assert.strictEqual(getShinyNightmareChance(false), 0.01, 'Base Shiny Nightmare chance must be 1%')
  assert.strictEqual(getShinyNightmareChance(true), 0.05, 'Nightmare Body must boost Shiny Nightmare chance to 5%')

  // 15b. Stage 2 combo resolution into na-1..4 / nas-1..4 skins
  const nmCombo = {
    body: 'body-normal',
    eyes: 'beast-04',
    ears: 'bug-06',
    horn: 'plant-06',
    mouth: 'aquatic-04',
    back: 'reptile-06',
    tail: 'bird-06',
    colorVariant: 0,
  }
  const resolvedNm = applyStage2ToCombo(
    nmCombo,
    { Eyes: 2, Ears: 2, Horn: 2 },
    { Eyes: 'nightmare', Ears: 'shiny_nightmare', Horn: 'normal' },
  )
  assert.strictEqual(resolvedNm.eyes, 'na-4', 'Nightmare beast-04 Eyes must resolve to na-4')
  assert.strictEqual(resolvedNm.ears, 'nas-2', 'Shiny Nightmare bug-06 Ears must resolve to nas-2')
  assert.strictEqual(resolvedNm.horn, 'plant-06-lv2', 'Normal Stage 2 plant-06 Horn must resolve to plant-06-lv2')

  // 15c. Dark Flame Devolution & 5-Devolution Hard Pity Nightmare Body awakening
  const devRoster = new RosterStore()
  const devGacha = new GachaStore()
  devGacha.addDarkFlames(5)
  const devAxie = devRoster.upsert({
    id: 'test-nm-devolve',
    name: 'Nightmare Tester',
    axieClass: 'Beast',
    combo: { ...nmCombo },
    runeId: null,
    charmIds: [],
    partStages: { Eyes: 2, Mouth: 2 },
    partVariants: { Eyes: 'nightmare', Mouth: 'nightmare' },
    createdAt: Date.now(),
  })
  assert.strictEqual(hasUnlockedNightmareAccessories(devAxie), true, '2+ Nightmare parts must unlock Nightmare Accessories')
  assert.strictEqual(getAxieCollectibleTier(devAxie).tier, 'nightmare')
  assert.strictEqual(getAxieCollectibleTier(devAxie).maxMorphSlots, 3, 'Nightmare Axie must support 3 Meta Morph slots')
  assert.strictEqual(getAxieCollectibleTier(devAxie).hpBonus, 10, 'Nightmare Axie must grant +10 Collectible HP')
  assert.strictEqual(getAxieCollectibleTier(devAxie).sanctuaryAfkBonus, 0.15, 'Nightmare Axie must grant +15% Sanctuary AFK')
  const nmUnit = toAxieUnit(devAxie, 'player', 0)
  assert.strictEqual(
    nmUnit.maxHp,
    420,
    'Origins Base (400) + Nightmare Collectible (+10 HP) + 2 Stage 2 Parts (+10 HP) must equal 420 HP',
  )
  // Verify Origins BattleEngine does NOT double-add Charm HP when unit comes from toAxieUnit
  const vitAxie = devRoster.upsert({
    id: 'test-vit-hp',
    name: 'Vitality Origins Test',
    axieClass: 'Bird',
    combo: { ...nmCombo },
    runeId: null,
    charmIds: ['charm-vitality-3'],
    cardCharms: { Eyes: 'charm-vitality-3' },
    partStages: { Horn: 2, Tail: 2, Back: 2 },
    createdAt: Date.now(),
  })
  const vitUnit = toAxieUnit(vitAxie, 'player', 0)
  assert.strictEqual(
    vitUnit.maxHp,
    457,
    'Bird Origins Base (400) + 3 Stage 2 parts (+15) + Vitality III (+42) must equal 457 HP',
  )
  const hpBattle = new BattleEngine(
    777,
    { playerTeam: [vitUnit], enemyTeam: [toAxieUnit(devAxie, 'enemy', 0)] },
    'origins',
  )
  assert.strictEqual(
    hpBattle.state.playerTeam[0].maxHp,
    457,
    'Origins Battle must not double-count Charm HP (exact 457 HP)',
  )
  // Verify Classic mode resets to Classic class HP (Bird = 280) with 0 Origins bonuses
  const classicHpBattle = new BattleEngine(
    778,
    { playerTeam: [vitUnit], enemyTeam: [toAxieUnit(devAxie, 'enemy', 0)] },
    'classic',
  )
  assert.strictEqual(
    classicHpBattle.state.playerTeam[0].maxHp,
    280,
    'Classic Battle must use Classic Bird HP (280) with zero Origins bonuses',
  )
  // Verify Stage 2 cards preserve card identity & strictly boost stats in Origins deck
  const s1Deck = buildCardsForCombo('Bird', vitAxie.combo, null, undefined, 'origins')
  const s2Deck = buildCardsForCombo('Bird', vitAxie.combo, null, vitAxie.partStages, 'origins')
  const hornS1 = s1Deck.find((c) => c.partSlot === 'Horn')
  const hornS2 = s2Deck.find((c) => c.partSlot === 'Horn')
  assert.strictEqual(hornS2.stage, 2)
  assert.strictEqual(hornS2.name, hornS1.name, 'Stage 2 card must preserve exact card identity/name')
  assert(
    hornS2.damage + hornS2.shield + hornS2.heal > hornS1.damage + hornS1.shield + hornS1.heal,
    'Stage 2 Horn must strictly increase card stats over Stage 1',
  )

  // Devolve 5 times with failing RNG (0.99) -> 5th devolution triggers Hard Pity Nightmare Body!
  for (let i = 1; i <= 5; i++) {
    const cur = devRoster.get(devAxie.id)
    devRoster.upsert({
      ...cur,
      partStages: { ...(cur.partStages ?? {}), Eyes: 2 },
      partVariants: { ...(cur.partVariants ?? {}), Eyes: 'nightmare' },
    })
    const dRes = systems.devolveAxiePart({
      roster: devRoster,
      axieId: devAxie.id,
      slot: 'Eyes',
      darkFlames: devGacha.wallet.darkFlames,
      spendDarkFlame: () => devGacha.spendDarkFlame(false),
      sandbox: false,
      rng: () => 0.99,
    })
    assert.strictEqual(dRes.ok, true)
    assert.strictEqual(dRes.nightmareDevolutions, i)
    if (i < 5) {
      assert.strictEqual(dRes.nightmareBodyAwakened, false)
    } else {
      assert.strictEqual(dRes.nightmareBodyAwakened, true, '5th Nightmare devolution must trigger hard pity Nightmare Body')
      assert.strictEqual(dRes.pityTriggered, true)
    }
  }
  assert.strictEqual(devRoster.get(devAxie.id).combo.body, NIGHTMARE_BODY_KEY, 'Awakened body must be body-nightmare')

  // 15d. Collectible Tier Morph Caps (Standard 1, Seasonal 2, Nightmare 3, Shiny 4, MEO 5, Mystic 6 + Class Morph)
  const mysticAxie = devRoster.upsert({
    id: 'test-mystic-tier',
    name: 'Mystic Sovereign',
    axieClass: 'Aquatic',
    combo: { ...nmCombo, body: 'body-mystic-normal' },
    runeId: null,
    charmIds: [],
    createdAt: Date.now(),
  })
  const mysticTier = getAxieCollectibleTier(mysticAxie)
  assert.strictEqual(mysticTier.tier, 'mystic')
  assert.strictEqual(mysticTier.maxMorphSlots, 6)
  assert.strictEqual(mysticTier.hpBonus, 15)
  assert.strictEqual(mysticTier.sanctuaryAfkBonus, 0.3)
  assert.strictEqual(mysticTier.canClassMorph, true)
  assert.strictEqual(applyClassMorph(devRoster, mysticAxie.id, 'Dawn', false), true, 'Mystic Axie must support Class Morph')
  assert.strictEqual(toAxieUnit(devRoster.get(mysticAxie.id), 'player', 0).axieClass, 'Dawn', 'Class Morph must override battle class')

  // Enforce Standard 1-slot cap vs Nightmare 3-slot cap
  const stdAxie = devRoster.upsert({
    id: 'test-std-morph',
    name: 'Standard Axie',
    axieClass: 'Plant',
    combo: { ...nmCombo },
    runeId: null,
    charmIds: [],
    createdAt: Date.now(),
  })
  devGacha.addShards(500)
  assert.strictEqual(applyPartMorph(devRoster, stdAxie.id, 'Eyes', 'beast-02', devGacha, false), true)
  assert.strictEqual(applyPartMorph(devRoster, stdAxie.id, 'Ears', 'beast-02', devGacha, false), false, 'Standard Axie capped at 1 morphed part')
  assert.strictEqual(getActiveMorphs(devRoster.get(stdAxie.id)).length, 1)

  // 16. 3-Biome × 3-Axie Sanctuary, Decorations, Comfort Score (-25% Decay & +15% AFK), & Collision Physics
  const PHYS_DIR = path.join(OUT_DIR, 'phys-out')
  execFileSync(
    process.execPath,
    [
      path.resolve(PROJECT_ROOT, 'node_modules/typescript/bin/tsc'),
      '--module',
      'commonjs',
      '--target',
      'ES2020',
      '--moduleResolution',
      'node',
      '--esModuleInterop',
      '--resolveJsonModule',
      '--skipLibCheck',
      '--outDir',
      PHYS_DIR,
      'src/ui/sanctuaryDecorPhysics.ts',
    ],
    { cwd: PROJECT_ROOT, stdio: 'pipe' },
  )
  const decorPhys = require(path.join(PHYS_DIR, 'ui/sanctuaryDecorPhysics.js'))

  // 16a. Catalog size (18-24 items across accessory, nature, toy) & verified official asset paths
  assert(
    systems.DECORATIONS_CATALOG.length >= 18 && systems.DECORATIONS_CATALOG.length <= 24,
    `Expected 18-24 decorations, got ${systems.DECORATIONS_CATALOG.length}`,
  )
  const cats = new Set(systems.DECORATIONS_CATALOG.map((d) => d.category))
  assert(cats.has('accessory') && cats.has('nature') && cats.has('toy'), 'All 3 decor categories required')
  for (const d of systems.DECORATIONS_CATALOG) {
    if (d.visual.kind === 'sprite' || d.visual.kind === 'badge-crest') {
      const p = path.join(PROJECT_ROOT, 'public/assets', d.visual.imagePath.replace(/^\//, ''))
      assert(fs.existsSync(p), `Missing decoration image asset: ${p}`)
    } else if (d.visual.kind === 'summon') {
      const p = path.join(PROJECT_ROOT, 'public/assets/summoners', d.visual.folder, `${d.visual.base}.png`)
      assert(fs.existsSync(p), `Missing summon prop asset: ${p}`)
    }
  }
  for (const wp of systems.BIOME_WALLPAPER_CATALOG) {
    const p = path.join(PROJECT_ROOT, 'public/assets', wp.bgPath.replace(/^\//, ''))
    assert(fs.existsSync(p), `Missing biome wallpaper asset: ${p}`)
  }

  // 16b. Biome +10% Bond XP affinity (Plant in Meadow, Aquatic in Lagoon, Nightmare Beast in Ruins)
  assert.strictEqual(systems.hasBiomeBondAffinity('meadow', stdAxie), true, 'Plant gets +10% in Meadow')
  assert.strictEqual(systems.hasBiomeBondAffinity('lagoon', stdAxie), false)
  assert.strictEqual(systems.hasBiomeBondAffinity('lagoon', mysticAxie), true, 'Aquatic gets +10% in Lagoon')
  assert.strictEqual(
    systems.hasBiomeBondAffinity('ruins', {
      axieClass: 'Beast',
      combo: { ...nmCombo, body: 'body-nightmare' },
      partVariants: {},
    }),
    true,
    'Nightmare Axie of any class gets +10% Bond XP in Ancient Ruins',
  )

  // 16c. Comfort Score (unique items only, max 100 -> -25% decay & +15% AFK Moonshards)
  const comfortItems = systems.DECORATIONS_CATALOG.slice(0, 10).map((d, i) => ({
    id: `c-${i}`,
    itemId: d.id,
    xPct: 20 + i * 6,
    yPct: 72,
    flipX: false,
    zLayer: 0,
  }))
  const fullComfort = systems.computeBiomeComfort(comfortItems)
  assert.strictEqual(fullComfort.score, 100, '10 unique decorations must cap Comfort at 100')
  assert.strictEqual(fullComfort.decayMult, 0.75, '100 Comfort must grant -25% decay (0.75x)')
  assert.strictEqual(fullComfort.afkShardMult, 1.15, '100 Comfort must grant +15% AFK Moonshards (1.15x)')

  // Verify duplicate items do not double-count Comfort
  const dupComfort = systems.computeBiomeComfort([
    { id: 'd1', itemId: 'prop-cozy-rug', xPct: 30, yPct: 70, flipX: false, zLayer: 0 },
    { id: 'd2', itemId: 'prop-cozy-rug', xPct: 60, yPct: 70, flipX: false, zLayer: 0 },
  ])
  assert.strictEqual(dupComfort.uniqueCount, 1)
  assert.strictEqual(dupComfort.score, 12, 'Duplicate items must only count once toward Comfort')

  // Verify Comfort -25% decay applied in applyRealTimeNeglectDecay
  const slowPet = { hunger: 80, happiness: 80, lastDecayAt: day1 }
  systems.applyRealTimeNeglectDecay(slowPet, day1 + 10 * 3_600_000, { decayMult: fullComfort.decayMult })
  assert.strictEqual(slowPet.hunger, 50, '10h decay at 0.75x = -30 hunger (80 -> 50)')
  assert.strictEqual(slowPet.happiness, 57.5, '10h decay at 0.75x = -22.5 happiness (80 -> 57.5)')

  // 16d. SanctuaryStore: 10-decor cap per Biome & Comfort +15% AFK boost on 3-Axie Biome (2.0 -> 2.30/hr)
  const bSanc = new SanctuaryStore(testRoster)
  const threeMeadow = nineStd.slice(0, 3)
  bSanc.data.biomeAssignments = {
    meadow: threeMeadow.map((r) => r.id),
    lagoon: [],
    ruins: [],
  }
  bSanc.data.meadowMaxSlots = 3
  bSanc.data.placedDecorByBiome = { meadow: [], lagoon: [], ruins: [] }
  bSanc.save()
  threeMeadow.forEach((r) => {
    const p = bSanc.ensurePet(r.id)
    p.happiness = 100
    p.hunger = 100
    p.lastDecayAt = bSanc.data.lastCollectedAt
  })
  const baseMeadowRate = bSanc.previewAfkHarvest(testRoster, bSanc.data.lastCollectedAt + 3_600_000).ratePerHour
  assert.strictEqual(baseMeadowRate, 2.0, 'Full 3-Axie Meadow at 0 Comfort must earn 2.0 🌙/hr')
  for (let i = 0; i < 10; i++) {
    const pr = bSanc.placeDecor('meadow', systems.DECORATIONS_CATALOG[i].id, 15 + i * 7, 74)
    assert.strictEqual(pr.ok, true, `Should place decor #${i + 1}/10`)
  }
  assert.strictEqual(
    bSanc.placeDecor('meadow', 'prop-berry-basket', 50, 80).ok,
    false,
    'Biome must enforce hard cap of 10 placed decorations',
  )
  const boostedMeadowRate = bSanc.previewAfkHarvest(testRoster, bSanc.data.lastCollectedAt + 3_600_000).ratePerHour
  assert.strictEqual(boostedMeadowRate, 2.3, '100 Comfort must boost 2.0 🌙/hr by +15% -> 2.3 🌙/hr')

  // 16e. Anti-Overlap (Solid blocks Solid, Walkable Cozy Rug allows Solid on top)
  const rugPlaced = { id: 'p-rug', itemId: 'prop-cozy-rug', xPct: 50, yPct: 75, flipX: false, zLayer: 0 }
  const lampPlaced = { id: 'p-lamp', itemId: 'prop-moonshard-lamp', xPct: 50, yPct: 75, flipX: false, zLayer: 0 }
  assert.strictEqual(
    decorPhys.checkDecorPlacementValid({ itemId: 'prop-moonshard-lamp', xPct: 50, yPct: 75 }, [rugPlaced]).valid,
    true,
    'Solid lamp must be allowed directly on top of walkable Cozy Rug',
  )
  assert.strictEqual(
    decorPhys.checkDecorPlacementValid({ itemId: 'prop-berry-basket', xPct: 51, yPct: 75 }, [lampPlaced]).valid,
    false,
    'Solid basket must NOT overlap solid Moonshard Lamp footprint',
  )
  assert.strictEqual(
    decorPhys.checkDecorPlacementValid({ itemId: 'prop-berry-basket', xPct: 50, yPct: 20 }, []).valid,
    false,
    'Props outside floor bounds must be rejected',
  )

  // 16f. Axie Roaming Ellipse Separation & Interactive Toy Ball Rolling Physics
  const ballPlaced = { id: 'p-ball', itemId: 'toy-bounce-ball', xPct: 50, yPct: 74, flipX: false, zLayer: 0 }
  const axieBody = {
    xPct: 52,
    yPct: 74,
    vxPct: -0.5,
    vyPct: 0.05,
    radiusXPct: 6,
    radiusYPct: 3.5,
  }
  const colRes = decorPhys.resolveAxieAgainstDecor(axieBody, [rugPlaced, ballPlaced])
  assert.strictEqual(colRes.collidedDecorIds.includes('p-rug'), false, 'Walkable rug must never block Axies')
  assert.strictEqual(colRes.collidedDecorIds.includes('p-ball'), true, 'Solid toy ball must separate Axie')
  assert.strictEqual(colRes.triggeredToys.length, 1, 'Bumping Bounce Ball must trigger interactive toy event')
  assert.strictEqual(colRes.triggeredToys[0].toyKind, 'ball')
  assert(axieBody.xPct > 58, `Axie must be pushed cleanly outside ball base ellipse (got xPct=${axieBody.xPct})`)

  const ballVel = { vxPct: -1.0, vyPct: 0.2 }
  const startBallX = ballPlaced.xPct
  assert.strictEqual(decorPhys.stepInteractiveBallPhysics(ballPlaced, ballVel, [ballPlaced], 1), true)
  assert(ballPlaced.xPct < startBallX, 'Bounce Ball must roll away when bumped')
  assert(Math.abs(ballVel.vxPct) < 1.0, 'Bounce Ball must decelerate smoothly with friction')

  // 17. Biome Breeding & Mendelian Genetics (D/R1/R2, 37.5/9.375/3.125, 33% Secret Mutations, Guards & 1h/6h/12h/24h Timers)
  const makePureRec = (id, cls, partPrefix, extra = {}) => {
    const r = {
      id,
      name: `Pure ${cls}`,
      axieClass: cls,
      combo: {
        body: 'body-normal',
        eyes: `${partPrefix}-02`,
        ears: `${partPrefix}-02`,
        horn: `${partPrefix}-02`,
        mouth: `${partPrefix}-02`,
        back: `${partPrefix}-02`,
        tail: `${partPrefix}-02`,
        colorVariant: 1,
      },
      runeId: null,
      charmIds: [],
      parentIds: null,
      breedCount: 0,
      createdAt: day1,
      ...extra,
    }
    systems.ensureAxieGenes(r)
    return r
  }

  // 17a. Deterministic Mendelian backfill & Bond Lv 10 Gene Scanner gate
  const genAxie = makePureRec('gen-det-1', 'Beast', 'beast')
  assert(genAxie.genes && genAxie.genes.eyes.d === 'beast-02' && genAxie.genes.eyes.r1 && genAxie.genes.eyes.r2)
  assert.strictEqual(systems.canViewRecessiveGenes(9, false), false, 'Gene Scanner locked below Bond Lv 10')
  assert.strictEqual(systems.canViewRecessiveGenes(10, false), true, 'Gene Scanner unlocks at Bond Lv 10')
  assert.strictEqual(systems.canViewRecessiveGenes(1, true), true, '1337 Sandbox always unlocks Gene Scanner')

  // 17b. Official 37.5% / 9.375% / 3.125% Mendelian D distribution check (12,000 trials)
  const mcRng = systems.createSeededRng(424242)
  const triadA = { d: 'A_D', r1: 'A_R1', r2: 'A_R2' }
  const triadB = { d: 'B_D', r1: 'B_R1', r2: 'B_R2' }
  const counts = { A_D: 0, A_R1: 0, A_R2: 0, B_D: 0, B_R1: 0, B_R2: 0 }
  const N_TRIALS = 12000
  for (let i = 0; i < N_TRIALS; i++) {
    const child = systems.inheritGeneTriad(triadA, triadB, mcRng)
    counts[child.d] += 1
    assert(
      child.d !== child.r1 && child.d !== child.r2 && child.r1 !== child.r2,
      'Mendelian triad must not duplicate the exact same parental gene token',
    )
  }
  const pct = (k) => counts[k] / N_TRIALS
  assert(Math.abs(pct('A_D') - 0.375) < 0.02, `Parent A D expected ~37.5%, got ${(pct('A_D') * 100).toFixed(2)}%`)
  assert(Math.abs(pct('B_D') - 0.375) < 0.02, `Parent B D expected ~37.5%, got ${(pct('B_D') * 100).toFixed(2)}%`)
  assert(Math.abs(pct('A_R1') - 0.09375) < 0.015, `Parent A R1 expected ~9.375%, got ${(pct('A_R1') * 100).toFixed(2)}%`)
  assert(Math.abs(pct('B_R1') - 0.09375) < 0.015, `Parent B R1 expected ~9.375%, got ${(pct('B_R1') * 100).toFixed(2)}%`)
  assert(Math.abs(pct('A_R2') - 0.03125) < 0.01, `Parent A R2 expected ~3.125%, got ${(pct('A_R2') * 100).toFixed(2)}%`)
  assert(Math.abs(pct('B_R2') - 0.03125) < 0.01, `Parent B R2 expected ~3.125%, got ${(pct('B_R2') * 100).toFixed(2)}%`)

  // 17c. 33% Purebred Secret Class Mutations (Beast+Bug->Mech, Plant+Bird->Dawn, Reptile+Aquatic->Dusk)
  const pBeast = makePureRec('pure-be', 'Beast', 'beast', { partStages: { Eyes: 2, Horn: 2 } })
  const pBug = makePureRec('pure-bu', 'Bug', 'bug', { partStages: { Back: 2 } })
  const pPlant = makePureRec('pure-pl', 'Plant', 'plant')
  const pBird = makePureRec('pure-bi', 'Bird', 'bird')
  const pReptile = makePureRec('pure-re', 'Reptile', 'reptile')
  const pAquatic = makePureRec('pure-aq', 'Aquatic', 'aquatic')

  assert.strictEqual(systems.getPossibleSecretMutationClass(pBeast, pBug), 'Mech')
  assert.strictEqual(systems.getPossibleSecretMutationClass(pPlant, pBird), 'Dawn')
  assert.strictEqual(systems.getPossibleSecretMutationClass(pReptile, pAquatic), 'Dusk')

  const mutRng = systems.createSeededRng(998877)
  let mechHits = 0
  let dawnHits = 0
  let duskHits = 0
  for (let i = 0; i < 3000; i++) {
    if (systems.breedAxies(pBeast, pBug, { rng: mutRng }).offspring.axieClass === 'Mech') mechHits++
    if (systems.breedAxies(pPlant, pBird, { rng: mutRng }).offspring.axieClass === 'Dawn') dawnHits++
    if (systems.breedAxies(pReptile, pAquatic, { rng: mutRng }).offspring.axieClass === 'Dusk') duskHits++
  }
  assert(Math.abs(mechHits / 3000 - 0.33) < 0.035, `Mech mutation expected ~33%, got ${(mechHits / 30).toFixed(1)}%`)
  assert(Math.abs(dawnHits / 3000 - 0.33) < 0.035, `Dawn mutation expected ~33%, got ${(dawnHits / 30).toFixed(1)}%`)
  assert(Math.abs(duskHits / 3000 - 0.33) < 0.035, `Dusk mutation expected ~33%, got ${(duskHits / 30).toFixed(1)}%`)

  // Newborn strictly starts at Stage 1 parts even when parents are Stage 2, breedCount = 0, parentIds set
  const child1 = systems.breedAxies(pBeast, pBug, { rng: systems.createSeededRng(111) }).offspring
  assert.strictEqual(child1.partStages, undefined, 'Newborn must start at Stage 1 parts')
  assert.strictEqual(child1.breedCount, 0)
  assert.deepStrictEqual(child1.parentIds, [pBeast.id, pBug.id])

  // 17d. Eligibility Guards (parent-child, siblings, starter, 7-breed cap, different Biomes)
  const child2 = systems.breedAxies(pBeast, pBug, { rng: systems.createSeededRng(222) }).offspring
  assert.strictEqual(systems.canBreedPair(pBeast, child1).eligible, false, 'Parent-child breeding must be blocked')
  assert.strictEqual(systems.canBreedPair(child1, child2).eligible, false, 'Sibling breeding must be blocked')
  assert.strictEqual(
    systems.canBreedPair(pBeast, pBug, { biomeA: 'meadow', biomeB: 'lagoon' }).eligible,
    false,
    'Parents in different Biomes cannot breed',
  )
  const starterParent = makePureRec('starter-par', 'Plant', 'plant', { starterAxieId: 1 })
  assert.strictEqual(systems.canBreedPair(starterParent, pBird).eligible, false, 'Starter Axies cannot breed')
  const maxedParent = makePureRec('maxed-par', 'Beast', 'beast', { breedCount: 7 })
  assert.strictEqual(systems.canBreedPair(maxedParent, pBug).eligible, false, '7-breed cap must block breeding')

  // 17e. Hatch Timers by Highest Parent Rarity (1h / 6h / 12h / 24h)
  const hybA = makePureRec('hyb-a', 'Beast', 'beast')
  hybA.combo.tail = 'plant-02'
  const hybB = makePureRec('hyb-b', 'Plant', 'plant')
  hybB.combo.horn = 'bird-02'
  const colSummer = makePureRec('col-sum', 'Aquatic', 'aquatic', {
    combo: { ...pAquatic.combo, body: 'body-summer' },
  })
  const mysParent = makePureRec('mys-par', 'Beast', 'beast', {
    combo: { ...pBeast.combo, body: 'body-mystic-normal' },
  })
  assert.strictEqual(systems.getEggRarityAndDuration(hybA, hybB).durationHours, 1, 'Common/Hybrid = 1h')
  assert.strictEqual(systems.getEggRarityAndDuration(hybA, pBeast).durationHours, 6, 'Pure 6/6 = 6h')
  assert.strictEqual(systems.getEggRarityAndDuration(hybA, colSummer).durationHours, 12, 'Collectible = 12h')
  assert.strictEqual(systems.getEggRarityAndDuration(hybA, mysParent).durationHours, 24, 'Mystic/Shiny = 24h')

  // 17f. Daily 20% Biome Roll, Parent breedCount++ & Free Time-Based Hatch into Roster + Egg Nest Collision
  const breedRoster = new RosterStore()
  const bParentA = breedRoster.upsert(makePureRec('b-par-a', 'Beast', 'beast'))
  const bParentB = breedRoster.upsert(makePureRec('b-par-b', 'Bug', 'bug'))
  const breedSanc = new SanctuaryStore(breedRoster)
  breedSanc.data.biomeAssignments = { meadow: [bParentA.id, bParentB.id], lagoon: [], ruins: [] }
  breedSanc.data.lastBreedRollDate = { meadow: null, lagoon: null, ruins: null }
  breedSanc.data.activeEggByBiome = { meadow: null, lagoon: null, ruins: null }
  breedSanc.save()
  for (const id of [bParentA.id, bParentB.id]) {
    const p = breedSanc.ensurePet(id, 0, day1)
    p.hunger = 80
    p.happiness = 80
    p.lastDecayAt = day1
  }
  const laid = breedSanc.checkDailyBiomeBreeding(breedRoster, { now: day1, rng: () => 0.05 })
  assert.strictEqual(laid.length, 1, 'Roll < 0.20 with 2 happy eligible Axies must lay 1 Egg')
  assert.strictEqual(breedRoster.get(bParentA.id).breedCount, 1, 'Parent A breedCount must increment to 1')
  assert.strictEqual(breedRoster.get(bParentB.id).breedCount, 1, 'Parent B breedCount must increment to 1')
  assert.strictEqual(breedSanc.hatchBiomeEgg('meadow', breedRoster, { now: day1 + 1000 }).ok, false, 'Cannot hatch before timer completes')
  const eggObst = { xPct: laid[0].xPct, yPct: laid[0].yPct, radiusXPct: 6.2, radiusYPct: 3.8 }
  const eggAxie = { xPct: laid[0].xPct + 1, yPct: laid[0].yPct, vxPct: -0.4, vyPct: 0, radiusXPct: 6, radiusYPct: 3.5 }
  const eggCol = decorPhys.resolveAxieAgainstDecor(eggAxie, [], eggObst)
  assert.strictEqual(eggCol.collidedDecorIds.includes('biome-egg'), true, 'Egg nest must have solid collision footprint')
  const hatchOk = breedSanc.hatchBiomeEgg('meadow', breedRoster, { now: laid[0].hatchesAt + 1000 })
  assert.strictEqual(hatchOk.ok, true, 'Egg must hatch free once hatchesAt is reached')
  assert.strictEqual(breedSanc.getActiveEgg('meadow'), null, 'Biome egg slot must clear after hatch')
  assert.strictEqual(breedSanc.getBondLevel(hatchOk.offspring.id), 1, 'Hatched Axie must start at Bond Lv 1')
  assert(breedRoster.get(hatchOk.offspring.id), 'Hatched Axie must be added to Roster')

  // 18. Energy Burst Edge-Case Verification (Confused no longer steals Frags, Fury-trigger play keeps Frags, PendingChoice Burst)
  const ebEng = new BattleEngine(202604, undefined, 'origins')
  ebEng.state.playerEnergy = 3
  ebEng.state.playerBurst.fragments = 5
  ebEng.state.playerBurst.level = 0
  ebEng.state.playerBurst.maxFragments = 6
  const ebAxie = ebEng.state.playerTeam[0]
  const ebFoe = ebEng.state.enemyTeam[0]
  ebAxie.statuses = []
  ebEng.state.playerDeck.hand = [
    {
      uid: 'eb-confused',
      def: CONFUSED_CURSE_CARD,
      ownerAxieId: null,
    },
    {
      uid: 'eb-1cost',
      def: {
        id: 'eb-1cost',
        name: 'Burst Tester',
        axieClass: 'Beast',
        partSlot: 'Horn',
        artUrl: '',
        cost: 1,
        damage: 30,
        shield: 0,
        heal: 0,
        vfxId: 'beast_slash',
        targetType: 'enemy',
        tags: [],
        description: 'Test 1-cost attack.',
      },
      ownerAxieId: ebAxie.id,
    },
  ]
  const ebPlayRes = ebEng.playCard('player', 'eb-1cost', ebFoe.id)
  assert.strictEqual(
    ebPlayRes.energyBurstTriggered,
    true,
    'Playing 1-cost card at 5/6 Frags with Confused in hand must still trigger Energy Burst Lv.1!',
  )
  assert.strictEqual(ebEng.state.playerBurst.level, 1)
  assert.strictEqual(ebEng.state.playerEnergy, 2, '3 - 1 (card) = 2 Energy (Burst applies next turn)!')

  // 19. Official Origins Mechanics: Bleed (12 HP, no decay if triggered, -1 if not), Vulnerable, Hex, Fear, Weak Shield, Bubble Bomb undispellable
  const mechTeams = createStarterTeams()
  for (const u of [...mechTeams.playerTeam, ...mechTeams.enemyTeam]) {
    u.rune = null; u.charms = []; u.statuses = []; u.hp = 400; u.maxHp = 400; u.shield = 0
  }
  const mechEng = new BattleEngine(7777, mechTeams, 'origins')
  const mP0 = mechEng.state.playerTeam[0]
  const mE0 = mechEng.state.enemyTeam[0]
  const mSkill = {
    id: 'm-skill', name: 'Test Shield', axieClass: 'Plant', partSlot: 'Back',
    artUrl: '', cost: 0, damage: 0, shield: 50, heal: 0, vfxId: 'plant_cast',
    targetType: 'self', tags: [], description: 'Gain 50 Shield.',
  }
  const mAtk = {
    id: 'm-atk', name: 'Test Hit', axieClass: 'Beast', partSlot: 'Horn',
    artUrl: '', cost: 0, damage: 50, shield: 0, heal: 0, vfxId: 'beast_smash',
    targetType: 'enemy', tags: [], description: 'Deal 50 DMG.',
  }
  // Bleed: 12 HP on play, stacks preserved through turn end when triggered
  addSt(mP0, 'bleed', 3)
  mechEng.state.playerDeck.hand = [
    { uid: 'b-1', def: mSkill, ownerAxieId: mP0.id },
    { uid: 'b-2', def: mSkill, ownerAxieId: mP0.id },
  ]
  mechEng.playCard('player', 'b-1', mP0.id)
  assert.strictEqual(mP0.hp, 388, 'Bleed must deal 12 Pure HP loss on card play')
  assert.strictEqual(getStatusStacks(mP0, 'bleed'), 3, 'Playing a card must NOT reduce Bleed stacks')
  mechEng.endTurn('player')
  assert.strictEqual(getStatusStacks(mP0, 'bleed'), 3, 'Bleed must NOT decay at turn end if Axie lost HP from Bleed')
  mechEng.endTurn('enemy')
  // Turn 2: mP0 plays nothing -> Bleed decays by -1 at turn end
  mechEng.endTurn('player')
  assert.strictEqual(getStatusStacks(mP0, 'bleed'), 2, 'Bleed must decay -1 at turn end when no Bleed HP loss occurred')
  mechEng.endTurn('enemy')

  // Vulnerable persists across multiple hits in a turn
  addSt(mE0, 'vulnerable', 2)
  mechEng.state.playerDeck.hand = [
    { uid: 'v-1', def: mAtk, ownerAxieId: mP0.id },
    { uid: 'v-2', def: mAtk, ownerAxieId: mP0.id },
  ]
  const v1 = mechEng.playCard('player', 'v-1', mE0.id)
  const v2 = mechEng.playCard('player', 'v-2', mE0.id)
  assert.strictEqual(v1.targets[0].damageDealt, 60)
  assert.strictEqual(v2.targets[0].damageDealt, 60, 'Vulnerable must persist across all hits in a turn')
  assert.strictEqual(getStatusStacks(mE0, 'vulnerable'), 2)

  // Hex shuffles Confused into Draw Pile on non-Attack; Fear caps at 6 & triggers on Skill
  addSt(mP0, 'hex', 1)
  addSt(mP0, 'fear', 10)
  assert.strictEqual(getStatusStacks(mP0, 'fear'), 6, 'Fear must cap at 6 stacks')
  const drawBefore = mechEng.state.playerDeck.drawPile.length
  mechEng.state.playerDeck.hand = [{ uid: 'hf-1', def: mSkill, ownerAxieId: mP0.id }]
  mechEng.playCard('player', 'hf-1', mP0.id)
  assert.strictEqual(getStatusStacks(mP0, 'fear'), 5, 'Fear must decrement by 1 on any card play')
  assert.strictEqual(mechEng.state.playerDeck.drawPile.length, drawBefore + 2, 'Hex + Fear on Skill must shuffle 2 Confused into Draw Pile')

  // Weak grants -20% Shield; Bubble Bomb is undispellable
  mP0.shield = 0
  addSt(mP0, 'weak', 1)
  mechEng.state.playerDeck.hand = [{ uid: 'w-1', def: mSkill, ownerAxieId: mP0.id }]
  mechEng.playCard('player', 'w-1', mP0.id)
  assert.strictEqual(mP0.shield, 40, 'Weak must reduce Shield granted by -20% (50 -> 40)')
  addSt(mP0, 'bubble_bomb', 2)
  dispelUnitBuffs(mP0, 5)
  assert.strictEqual(getStatusStacks(mP0, 'bubble_bomb'), 2, 'Bubble Bomb must be undispellable')

  // 20. All 19 Starter Axie Kits (Origins + Stage 2 + Classic + buildDeckForTeam)
  const { STARTER_CARD_KITS, getStarterCardsForAxie, buildCardsForCombo: buildComboStarter } = require(path.join(ENG_DIR, 'index.js'))
  const starterIds = [1, 2, 3, 5, 7, 11, 12, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25]
  for (const sid of starterIds) {
    assert(STARTER_CARD_KITS[sid], `Missing STARTER_CARD_KITS entry for ${sid}`)
    const kit = getStarterCardsForAxie(sid, 'origins')
    assert.strictEqual(kit.length, 6, `Starter ${sid} must have 6 cards`)
    const slots = new Set(kit.map((c) => c.partSlot))
    assert.strictEqual(slots.size, 6, `Starter ${sid} must cover all 6 PartSlots`)
    const s2 = getStarterCardsForAxie(sid, 'origins', { awakened: true })
    assert(s2.every((c) => c.stage === 2), `Starter ${sid} awakened must upgrade all 6 cards to Stage 2`)
    const viaCombo = buildComboStarter('Beast', undefined, undefined, undefined, 'origins', undefined, false, sid)
    assert.strictEqual(viaCombo[0].id, kit[0].id, `buildCardsForCombo must return Starter ${sid} kit`)
  }
  const starterDeckUnit = { ...mechTeams.playerTeam[0], starterAxieId: 1 }
  const starterDeck = buildDeckForTeam([starterDeckUnit], 'origins')
  assert.strictEqual(starterDeck.length, 6)
  assert.strictEqual(starterDeck[0].def.name, 'Sparky', 'Buba deck must use Sparky Starter card')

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
