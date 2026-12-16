import './style.css'
import './ui/gameShell.css'
import { GameIcon } from './ui/gamePrimitives'
import { preloadGameAssets } from './loader/AssetLoader'
import {
  DARK_FLAME_TOWER_FLOORS,
  buildRuneUnlockProgress,
  evaluateNewlyUnlockedRunes,
  getUnlockedRuneIds,
} from './systems'
import {
  BattleEngine,
  PveAdventureStore,
  RankedTowerStore,
  RosterStore,
  buildPveEnemyUnits,
  buildRankedFloorEnemyTeam,
  chooseNextAiMove,
  executeSingleChimeraIntent,
  planChimeraIntents,
  type AxieUnit,
  type BattleRuleset,
  type PveIntent,
  type PveNodeDef,
  type TeamSide,
} from './engine'
import {
  GachaStore,
  ProfileStore,
  ProgressionStore,
  SanctuaryStore,
  ShopStore,
  decrementBattleMorphs,
} from './meta'
import {
  BroadcastLanTransport,
  WebRtcLanTransport,
  type GameMode,
  type LanRole,
  type NetMessage,
  type TransportAdapter,
} from './net'
import {
  ArenaStage,
  BattleBannerRenderer,
  BgmPlayer,
  getStageFileForTowerFloor,
} from './renderer'
import {
  AdventureView,
  BattleView,
  GachaView,
  LabView,
  LanModal,
  LobbyView,
  ProfileModal,
  SanctuaryView,
  ShopView,
  TeamsView,
} from './ui'

const appRoot = document.querySelector<HTMLElement>('#app')
if (!appRoot) throw new Error('Missing #app root')

const profileStore = new ProfileStore()
const rosterStore = new RosterStore()
const gachaStore = new GachaStore()
const progressionStore = new ProgressionStore()
const sanctuaryStore = new SanctuaryStore(rosterStore)
const shopStore = new ShopStore()
const pveStore = new PveAdventureStore()
const rankedStore = new RankedTowerStore()
const getHighestTowerFloor = () =>
  rankedStore.state.clearedFloors.length > 0 ? Math.max(...rankedStore.state.clearedFloors) : 0
const knownUnlockedRuneIds = new Set<string>(
  getUnlockedRuneIds(
    buildRuneUnlockProgress({
      highestTowerFloor: getHighestTowerFloor(),
      roster: rosterStore,
      sanctuary: sanctuaryStore,
      sandbox: progressionStore.isSandbox(),
    }),
  ),
)
if (progressionStore.isSandbox()) {
  progressionStore.unlockAllStarters(rosterStore)
}
const engine = new BattleEngine(undefined, rosterStore.buildBattleTeams())
const bgm = new BgmPlayer()

appRoot.innerHTML = `
  <div id="screen-lobby" class="screen-layer"></div>
  <div id="screen-battle" class="screen-layer hidden"></div>
  <div id="screen-subview" class="subview-overlay hidden">
    <div class="subview-topbar">
      <button id="subview-back-btn" type="button" class="g-btn g-btn-wood g-btn-sm">${GameIcon('back', 15)}<span>Lobby</span></button>
      <h2 id="subview-title">Creature Lab</h2>
      <button id="subview-save-btn" type="button" class="g-btn g-btn-gold g-btn-sm save-btn-pill" title="Save all Axies &amp; Progress">${GameIcon('save', 15)}<span>Save</span></button>
    </div>
    <div id="subview-lab" class="subview-scroll hidden"></div>
    <div id="subview-teams" class="subview-scroll hidden"></div>
    <div id="subview-gacha" class="subview-scroll hidden"></div>
    <div id="subview-sanctuary" class="subview-scroll hidden"></div>
    <div id="subview-shop" class="subview-scroll hidden"></div>
    <div id="subview-adventure" class="subview-scroll hidden"></div>
  </div>
  <div id="global-save-toast" class="global-save-toast hidden"></div>
`

const lobbyScreen = appRoot.querySelector<HTMLElement>('#screen-lobby')!
const battleScreen = appRoot.querySelector<HTMLElement>('#screen-battle')!
const subviewOverlay = appRoot.querySelector<HTMLElement>('#screen-subview')!
const subviewTitle = appRoot.querySelector<HTMLElement>('#subview-title')!
const subviewLab = appRoot.querySelector<HTMLElement>('#subview-lab')!
const subviewTeams = appRoot.querySelector<HTMLElement>('#subview-teams')!
const subviewGacha = appRoot.querySelector<HTMLElement>('#subview-gacha')!
const subviewSanctuary = appRoot.querySelector<HTMLElement>('#subview-sanctuary')!
const subviewShop = appRoot.querySelector<HTMLElement>('#subview-shop')!
const subviewAdventure = appRoot.querySelector<HTMLElement>('#subview-adventure')!
const subviewBackBtn = appRoot.querySelector<HTMLButtonElement>('#subview-back-btn')!
const subviewSaveBtn = appRoot.querySelector<HTMLButtonElement>('#subview-save-btn')!
const globalSaveToast = appRoot.querySelector<HTMLElement>('#global-save-toast')!
let saveToastTimer: ReturnType<typeof setTimeout> | null = null

function saveAllProgress(showToast = false): { ok: boolean; message: string } {
  rosterStore.save()
  progressionStore.save()
  sanctuaryStore.save()
  const snap = profileStore.saveActiveSnapshot()
  const count = rosterStore.list().length
  const message = `💾 Saved to ${snap.profileName} (${count} Axie${count === 1 ? '' : 's'})`
  if (showToast) {
    globalSaveToast.textContent = message
    globalSaveToast.classList.remove('hidden')
    if (saveToastTimer !== null) clearTimeout(saveToastTimer)
    saveToastTimer = setTimeout(() => {
      globalSaveToast.classList.add('hidden')
      saveToastTimer = null
    }, 2200)
  }
  return { ok: snap.ok, message }
}

subviewSaveBtn.addEventListener('click', () => {
  saveAllProgress(true)
  subviewSaveBtn.innerHTML = `${GameIcon('check', 15)}<span>Saved!</span>`
  subviewSaveBtn.classList.add('is-saved-flash')
  setTimeout(() => {
    subviewSaveBtn.innerHTML = `${GameIcon('save', 15)}<span>Save</span>`
    subviewSaveBtn.classList.remove('is-saved-flash')
  }, 1800)
})

let stage!: ArenaStage
const lobbyView = new LobbyView(lobbyScreen, rosterStore, gachaStore, rankedStore)
lobbyView.isSandbox = () => progressionStore.isSandbox()
const battleView = new BattleView(battleScreen, () => stage, () => engine)
stage = new ArenaStage(battleView.els.pixiHost, battleView.els.overlayCanvas)
battleView.setArenaBackground('stages/stage_01.webp')
const bannerRenderer = new BattleBannerRenderer(battleView.els.resultBannerHost)
const lanModal = new LanModal(appRoot)
const profileModal = new ProfileModal(appRoot, profileStore)
profileModal.onProfileActivated = () => window.location.reload()
lobbyView.setProfileName(profileStore.getActiveProfile()?.name ?? 'Profiles')
lobbyView.onOpenProfiles = () => {
  saveAllProgress(false)
  profileModal.open(true)
}
lobbyView.onSaveGame = () => saveAllProgress(true)

const labView = new LabView(subviewLab, rosterStore)
labView.canSaveToRoster = () => progressionStore.isSandbox()
const teamsView = new TeamsView(subviewTeams, rosterStore, gachaStore, progressionStore, sanctuaryStore)
const gachaView = new GachaView(subviewGacha, gachaStore, rosterStore, progressionStore)
const sanctuaryView = new SanctuaryView(
  subviewSanctuary,
  rosterStore,
  gachaStore,
  progressionStore,
  sanctuaryStore,
  pveStore,
  rankedStore,
)
const shopView = new ShopView(subviewShop, shopStore, gachaStore, rosterStore, progressionStore)
const adventureView = new AdventureView(subviewAdventure, pveStore, progressionStore)

let gameMode: GameMode = 'solo-ai'
let battleRuleset: BattleRuleset = 'origins'
let activePveNode: PveNodeDef | null = null
let activePveIntents: PveIntent[] = []
let activeRankedFloor: number | null = null
let localSide: TeamSide = 'player'
let lanRole: LanRole = 'host'
let lanTransport: TransportAdapter | null = null
let handoffPending = false
let busy = false
let rewardGrantedForMatch = false
let animationWatchdogTimer: ReturnType<typeof setTimeout> | null = null

function startAnimationWatchdog() {
  if (animationWatchdogTimer !== null) {
    clearTimeout(animationWatchdogTimer)
    animationWatchdogTimer = null
  }
  animationWatchdogTimer = setTimeout(() => {
    animationWatchdogTimer = null
    if (!engine.state.pendingChoice && (busy || engine.state.isAnimating || engine.state.isResolving)) {
      engine.state.isAnimating = false
      engine.state.isResolving = false
      busy = false
      refreshUi()
    }
  }, 3500)
}

function clearAnimationWatchdog() {
  if (animationWatchdogTimer !== null) {
    clearTimeout(animationWatchdogTimer)
    animationWatchdogTimer = null
  }
}

function showScreen(target: 'lobby' | 'battle' | 'lab' | 'teams' | 'gacha' | 'sanctuary' | 'shop' | 'adventure') {
  lobbyScreen.classList.toggle('hidden', target !== 'lobby')
  battleScreen.classList.toggle('hidden', target !== 'battle')
  const isSub =
    target === 'lab' ||
    target === 'teams' ||
    target === 'gacha' ||
    target === 'sanctuary' ||
    target === 'shop' ||
    target === 'adventure'
  subviewOverlay.classList.toggle('hidden', !isSub)
  subviewLab.classList.toggle('hidden', target !== 'lab')
  subviewTeams.classList.toggle('hidden', target !== 'teams')
  subviewGacha.classList.toggle('hidden', target !== 'gacha')
  subviewSanctuary.classList.toggle('hidden', target !== 'sanctuary')
  subviewShop.classList.toggle('hidden', target !== 'shop')
  subviewAdventure.classList.toggle('hidden', target !== 'adventure')
  if (target === 'lab') {
    subviewTitle.textContent = progressionStore.isSandbox()
      ? 'Creature Lab (Sandbox)'
      : 'Creature Lab (Preview Only)'
    requestAnimationFrame(() => labView.resizeNow())
  }
  if (target === 'teams') subviewTitle.textContent = 'Teams, Presets & Meta Morph'
  if (target === 'gacha') subviewTitle.textContent = 'Offline Summon Altar'
  if (target === 'adventure') {
    subviewTitle.textContent = 'PvE Chimera Adventure'
    adventureView.render()
    bgm.playIfEnabled('pve_1.wav')
  }
  if (target === 'sanctuary') {
    subviewTitle.textContent = 'Tamagotchi AFK Sanctuary'
    void sanctuaryView.refresh()
    requestAnimationFrame(() => sanctuaryView.resizeNow())
    bgm.playIfEnabled('home.wav')
  }
  if (target === 'shop') {
    subviewTitle.textContent = 'Daily Rotating Axie Shop'
    shopView.render()
  }
  if (target === 'lobby') {
    saveAllProgress(false)
    lobbyView.refreshResources()
    void lobbyView.refreshTeam()
    requestAnimationFrame(() => lobbyView.resizeNow())
    bgm.playIfEnabled('home.wav')
  }
  if (target === 'battle') {
    requestAnimationFrame(() => stage.resizeNow())
  }
}

subviewBackBtn.addEventListener('click', () => showScreen('lobby'))

function getViewSide(): TeamSide {
  if (gameMode === 'pass-and-play') return engine.state.activeTeam
  if (gameMode === 'lan-p2p') return lanRole === 'host' ? 'player' : 'enemy'
  return 'player'
}

function canLocalAct(): boolean {
  if (busy || handoffPending || engine.state.winner) return false
  if (gameMode === 'solo-ai') return engine.state.activeTeam === 'player'
  if (gameMode === 'pass-and-play') return true
  if (gameMode === 'lan-p2p') {
    return !!lanTransport?.connected && engine.state.activeTeam === localSide
  }
  return false
}

function refreshUi() {
  if (engine.state.winner && !engine.state.battleEnded && !rewardGrantedForMatch) {
    finalizeBattleOutcome(engine.state.winner)
  }
  const viewSide = getViewSide()
  stage.syncUnits(engine.state.playerTeam, engine.state.enemyTeam)
  stage.syncSummons(engine.state.playerSummons, engine.state.enemySummons)
  battleView.syncEngineState(engine, busy, viewSide, {
    hideHand: handoffPending,
    canAct: canLocalAct(),
  })
  const lanLabel =
    gameMode === 'lan-p2p'
      ? lanTransport?.connected
        ? `LAN · ${lanRole === 'host' ? 'P1 Host' : 'P2 Guest'}`
        : 'LAN · Offline'
      : undefined
  lobbyView.setModeUI(gameMode, lanLabel, battleRuleset)
  lobbyView.refreshResources()
}

function spawnOutcomeFloats(
  result: ReturnType<BattleEngine['playCard']>,
  opts: { skipHitDamageFloats?: boolean } = {},
) {
  for (const t of result.targets) {
    if (!opts.skipHitDamageFloats) {
      if (t.pureDamageDealt && t.pureDamageDealt > 0) {
        stage.spawnFloatingText(t.unit.id, `-${t.pureDamageDealt} Pure`, 0xd946ef)
      } else if (t.damageDealt > 0) {
        stage.spawnFloatingText(t.unit.id, `-${t.damageDealt}`, 0xf43f5e)
      } else if (t.shieldBlocked > 0) {
        stage.spawnFloatingText(t.unit.id, `Blocked ${t.shieldBlocked}`, 0x94a3b8)
      }
      if (t.ko) {
        stage.spawnFloatingText(t.unit.id, 'KO!', 0xfacc15)
        stage.playFaint(t.unit.id)
      }
    }
    if (t.shieldGained > 0) {
      stage.spawnFloatingText(t.unit.id, `+${t.shieldGained} 🛡️`, 0x38bdf8)
    }
    if (t.healed > 0) {
      stage.spawnFloatingText(t.unit.id, `+${t.healed} 💚`, 0x22c55e)
    }
  }
  if (result.reverseHealSplash && result.reverseHealSplash.length > 0) {
    for (const sp of result.reverseHealSplash) {
      if (sp.damage > 0) {
        stage.spawnFloatingText(sp.unitId, `-${sp.damage} Pure`, 0xd946ef)
      }
      if (sp.ko) {
        stage.spawnFloatingText(sp.unitId, 'KO!', 0xfacc15)
        stage.playFaint(sp.unitId)
      }
    }
  }
  for (const sec of result.secretsTriggered) {
    stage.spawnFloatingText(sec.ownerId, `SECRET: ${sec.secretName}!`, 0xc084fc)
    if (sec.reflectDamage > 0) {
      stage.spawnFloatingText(result.attacker.id, `-${sec.reflectDamage} (Reflect)`, 0xf43f5e)
    }
  }
  if (result.energyBurstTriggered) {
    const lvl = result.energyBurstLevel || 1
    stage.spawnFloatingText(result.attacker.id, `ENERGY BURST LV.${lvl}! +1⚡/turn`, 0xfacc15)
  }
  if (result.bubbleBombUnitIds && result.bubbleBombUnitIds.length > 0) {
    for (const uid of result.bubbleBombUnitIds) {
      stage.playBubbleBombVfx(uid)
    }
  }
  if (result.summoned) {
    stage.spawnFloatingText(result.attacker.id, `SUMMON: ${result.summoned.name}!`, 0xfacc15)
  }
}

function finalizeBattleOutcome(winner: TeamSide) {
  if (engine.state.battleEnded || rewardGrantedForMatch) return
  engine.state.battleEnded = true
  rewardGrantedForMatch = true
  stage.playVictory(winner)
  const won = winner === getViewSide()
  const reward = gachaStore.recordBattleReward(won)
  let awardedDarkFlames = 0
  decrementBattleMorphs(rosterStore, rosterStore.getTeamIds('player'))
  if (won) {
    progressionStore.state.stats.battleWins += 1
    const classes = new Set(engine.state.playerTeam.map((u) => u.axieClass))
    if (classes.size === 1) progressionStore.state.stats.pureWins += 1
    if (engine.state.playerBurst.level >= 2) progressionStore.state.stats.doubleBurstWins += 1
    if (activePveNode) {
      const aliveCount = engine.state.playerTeam.filter((u) => u.hp > 0).length
      const stars = (aliveCount >= 3 ? 3 : aliveCount === 2 ? 2 : 1) as 1 | 2 | 3
      const pveRew = pveStore.recordClear(activePveNode.id, stars)
      reward.shards += pveRew.shards
      reward.tickets += pveRew.tickets
      if (pveRew.shards > 0) gachaStore.addShards(pveRew.shards)
      if (pveRew.tickets > 0) {
        gachaStore.wallet.tickets += pveRew.tickets
        gachaStore.addShards(0)
      }
      adventureView.render()
    }
    if (activeRankedFloor !== null) {
      const rankRew = rankedStore.recordFloorClear(activeRankedFloor)
      reward.shards += rankRew.shards
      reward.tickets += rankRew.tickets
      if (rankRew.shards > 0) gachaStore.addShards(rankRew.shards)
      if (rankRew.tickets > 0) {
        gachaStore.wallet.tickets += rankRew.tickets
        gachaStore.addShards(0)
      }
      const claimedDf = progressionStore.state.claimedTowerDarkFlameFloors ?? []
      if (
        (DARK_FLAME_TOWER_FLOORS as readonly number[]).includes(activeRankedFloor) &&
        !claimedDf.includes(activeRankedFloor)
      ) {
        claimedDf.push(activeRankedFloor)
        progressionStore.state.claimedTowerDarkFlameFloors = claimedDf
        gachaStore.addDarkFlames(1)
        awardedDarkFlames += 1
        battleView.appendLog(`🔥 TOWER MILESTONE F${activeRankedFloor}: Earned +1 Dark Flame!`)
      }
    }
    if (activePveNode || activeRankedFloor !== null) {
      const bondRes = sanctuaryStore.awardBattleWinBondXp(rosterStore.getTeamIds('player'), {
        sandbox: progressionStore.isSandbox(),
        roster: rosterStore,
      })
      if (bondRes.totalXp > 0) {
        battleView.appendLog(
          `🐾 Squad Bond XP: +${bondRes.totalXp} XP${bondRes.levelUps.length > 0 ? ` (${bondRes.levelUps.length} Bond Level Up!)` : ''}`,
        )
      }
    }
    progressionStore.save()
    progressionStore.evaluateMissions(rosterStore, (s) => gachaStore.addShards(s))
    const newlyUnlocked = evaluateNewlyUnlockedRunes(
      knownUnlockedRuneIds,
      buildRuneUnlockProgress({
        highestTowerFloor: getHighestTowerFloor(),
        roster: rosterStore,
        sanctuary: sanctuaryStore,
        sandbox: progressionStore.isSandbox(),
      }),
    )
    if (newlyUnlocked.length > 0) {
      const names = newlyUnlocked.map((r) => `${r.name} (${r.rarity})`).join(', ')
      battleView.appendLog(`🎉 UNLOCKED RUNE: ${names}!`)
      battleView.showEnergyBurstBanner(0, false)
      const banner = document.querySelector<HTMLElement>('#bv-burst-banner')
      if (banner) banner.textContent = `🎉 RUNE UNLOCKED: ${names}!`
      void stage.sfx.playForVfx('power_awaken', 'default')
    }
  }
  gachaView.refresh()
  lobbyView.refreshResources()
  // Flush all state to localStorage BEFORE showing the Victory screen
  saveAllProgress(false)
  battleView.els.resultReward.textContent = `Reward: +${reward.shards} Moonshards${reward.tickets > 0 ? `, +${reward.tickets} Summon Ticket` : ''}${awardedDarkFlames > 0 ? `, +${awardedDarkFlames} 🔥 Dark Flame` : ''}`
  battleView.appendLog(battleView.els.resultReward.textContent)
  void bannerRenderer.play(won ? 'victory' : 'defeated')
}

function handleMatchEnd(winner: TeamSide) {
  finalizeBattleOutcome(winner)
}

async function executeCardPlay(
  side: TeamSide,
  cardUid: string,
  targetId?: string,
  broadcast = true,
) {
  busy = true
  engine.state.isAnimating = true
  engine.state.isResolving = true
  startAnimationWatchdog()
  try {
    if (broadcast && gameMode === 'lan-p2p' && lanTransport?.connected) {
      lanTransport.send({ type: 'PLAY_CARD', side, cardUid, targetId })
    }

    const result = engine.playCard(side, cardUid, targetId)
    battleView.appendLog(result.summary)
    if (engine.state.pendingChoice && side === 'enemy' && gameMode === 'solo-ai') {
      const aiRes = engine.autoResolveChoiceForAi()
      aiRes.logs.forEach((l) => battleView.appendLog(l))
    }
    if (result.gooOutcome) {
      const sideTeam = side === 'player' ? engine.state.playerTeam : engine.state.enemyTeam
      const leadUnit = sideTeam.find((u) => u.hp > 0) ?? result.attacker
      if (leadUnit) {
        void stage.playUnitBurstVfx(leadUnit.id, 'debuff_apply')
        stage.spawnFloatingText(
          leadUnit.id,
          result.gooOutcome === 'exiled' ? 'Goo Exiled (-1 Frag)' : 'Goo Discarded',
          result.gooOutcome === 'exiled' ? 0xfacc15 : 0x94a3b8,
        )
      }
      return
    }

    if (result.card.def.id === 'curse-blackmail') {
      const targetUnitId = result.blackmailTargetId ?? result.attacker?.id
      if (targetUnitId) {
        void stage.playUnitBurstVfx(targetUnitId, 'taunt')
        stage.spawnFloatingText(targetUnitId, 'Blackmail Exiled (+2 Taunt)', 0xc084fc)
      }
      return
    }

    if (result.energyBurstTriggered) {
      const lvl = result.energyBurstLevel || engine.getBurst(side).level
      battleView.appendLog(
        `${side === 'player' ? 'Player 1' : 'Player 2'} triggered ENERGY BURST LV.${lvl}! (+1⚡/turn${lvl % 2 === 0 ? ', +1 Draw/turn' : ''})`,
      )
      battleView.showEnergyBurstBanner(lvl, lvl % 2 === 0)
      void stage.sfx.playForVfx('power_awaken', 'default')
      if (result.attacker) {
        void stage.playUnitBurstVfx(result.attacker.id, 'buff_apply')
      }
    }
    refreshUi()

    const isStaggeredVolley =
      !!result.hitSteps &&
      result.hitSteps.length > 0 &&
      (result.hitSteps.length > 1 ||
        (result.effectiveHits ?? 1) > 1 ||
        result.card.def.hitTargetMode === 'randomEnemy')
    const isRangedVfx =
      result.vfxId.includes('projectile') ||
      result.vfxId.includes('cast') ||
      result.vfxId.includes('throw')

    if (isStaggeredVolley && result.hitSteps) {
      await stage.playMultiHitVolley(result.attacker.id, result.hitSteps, result.vfxId, {
        isRanged: isRangedVfx,
        staggerMs: 120,
      })
      spawnOutcomeFloats(result, { skipHitDamageFloats: true })
    } else {
      const primaryOutcome = result.targets[0]
      const primaryTargetId = primaryOutcome?.unit.id ?? result.attacker.id
      await stage.playAttackById(result.attacker.id, primaryTargetId, result.vfxId, {
        isRanged: isRangedVfx,
        blocked: primaryOutcome ? primaryOutcome.damageDealt === 0 && primaryOutcome.shieldBlocked > 0 : false,
        ko: primaryOutcome?.ko,
        damageDealt: primaryOutcome?.damageDealt,
      })
      spawnOutcomeFloats(result)
    }

    if (result.poisonAppliedTargetIds && result.poisonAppliedTargetIds.length > 0) {
      for (const pid of result.poisonAppliedTargetIds) {
        stage.playPoisonApplyVfx(pid)
      }
    }

    const winner = engine.checkBattleEnd()
    if (winner) {
      finalizeBattleOutcome(winner)
    }
  } finally {
    clearAnimationWatchdog()
    engine.state.isAnimating = false
    engine.state.isResolving = false
    busy = false
    refreshUi()
  }
}

async function runEnemyTurn() {
  if (engine.state.winner) {
    finalizeBattleOutcome(engine.state.winner)
    refreshUi()
    return
  }
  busy = true
  engine.state.isAnimating = true
  engine.state.isResolving = true
  startAnimationWatchdog()
  refreshUi()
  battleView.appendLog('--- Enemy AI Turn ---')

  try {
    await new Promise((r) => setTimeout(r, 450))

    while (engine.state.phase === 'enemy_turn' && !engine.state.winner) {
      if (activePveNode) {
        for (const intent of activePveIntents) {
          if (engine.state.winner) break
          const res = executeSingleChimeraIntent(engine, intent)
          if (!res) continue
          battleView.appendLog(res.log)
          refreshUi()
          await stage.playAttackById(res.attackerId, res.targetId, res.vfxId, {
            isRanged: res.vfxId.includes('projectile') || res.vfxId.includes('cast'),
            damageDealt: res.damageDealt,
          })
          if (res.damageDealt > 0) {
            stage.spawnFloatingText(res.targetId, `-${res.damageDealt}`, 0xf43f5e)
          }
          if (res.shieldGained > 0) {
            stage.spawnFloatingText(res.attackerId, `+${res.shieldGained} 🛡️`, 0x38bdf8)
          }
          await new Promise((r) => setTimeout(r, 300))
        }
        break
      }
      const move = chooseNextAiMove(engine)
      if (!move) break
      await executeCardPlay('enemy', move.cardUid, move.targetId, false)
      busy = true
      engine.state.isResolving = true
      refreshUi()
      await new Promise((r) => setTimeout(r, 350))
    }

    if (!engine.state.winner) {
      const endRes = engine.endTurn('enemy')
      endRes.logs.forEach((l) => battleView.appendLog(l))
      if (endRes.nextTurnBurstTriggered && endRes.nextTurnBurstLevel) {
        battleView.showEnergyBurstBanner(endRes.nextTurnBurstLevel, !!endRes.nextTurnBurstDrewCard, false)
        void stage.sfx.playForVfx('power_awaken', 'default')
      }
      for (const ev of endRes.summonEvents) {
        const col = ev.kind === 'damage' ? 0xf43f5e : ev.kind === 'heal' ? 0x22c55e : 0x38bdf8
        stage.spawnFloatingText(ev.targetId, ev.text, col)
      }
      for (const tr of endRes.turnipRocketEvents) {
        void stage.playAttackById(tr.casterId, tr.targetId, 'plant_projectile', {
          isRanged: true,
          blocked: tr.damage === 0 && tr.blocked > 0,
          ko: tr.ko,
          damageDealt: tr.damage,
        })
        stage.spawnFloatingText(
          tr.targetId,
          tr.damage > 0 ? `-${tr.damage} 🚀` : `Blocked ${tr.blocked} 🚀`,
          tr.damage > 0 ? 0xf43f5e : 0x94a3b8,
        )
      }
      for (const bw of endRes.bulwarkEvents) {
        void stage.playUnitBurstVfx(bw.ownerId, 'shield_boost', 'buff_apply', 1.4)
        stage.spawnFloatingText(
          bw.targetId,
          bw.damage > 0 ? `-${bw.damage} 🛡️` : `Blocked ${bw.blocked}`,
          bw.damage > 0 ? 0xf59e0b : 0x94a3b8,
        )
      }
      if (endRes.poisonTicks.length > 0) {
        void stage.playPoisonTickVfx(endRes.poisonTicks)
      }
      if (engine.state.bloodmoon.active && bgm.enabled && bgm.currentTrack !== 'lunar_bloodmoon.wav') {
        bgm.play('lunar_bloodmoon.wav')
      }
      const winner = engine.checkBattleEnd()
      if (winner) {
        finalizeBattleOutcome(winner)
      } else {
        battleView.appendLog(`--- Turn ${engine.state.turn}: Player 1 Turn ---`)
        if (activePveNode) {
          activePveIntents = planChimeraIntents(engine, activePveNode)
          stage.setPveIntents(activePveIntents)
        }
      }
    } else {
      finalizeBattleOutcome(engine.state.winner)
    }
  } finally {
    clearAnimationWatchdog()
    engine.state.isAnimating = false
    engine.state.isResolving = false
    busy = false
    refreshUi()
  }
}

function disconnectLan() {
  lanTransport?.close()
  lanTransport = null
}

function wireLanTransport(transport: TransportAdapter, role: LanRole) {
  disconnectLan()
  lanTransport = transport
  lanRole = role
  gameMode = 'lan-p2p'
  localSide = role === 'host' ? 'player' : 'enemy'

  transport.onStatus?.((st) => {
    lanModal.setStatus(
      st === 'connected'
        ? `Connected as ${role === 'host' ? 'Player 1 (Host)' : 'Player 2 (Guest)'}`
        : st === 'waiting'
          ? 'Waiting for peer…'
          : 'Disconnected',
    )
    if (st === 'connected' && role === 'host') {
      const seed = Date.now() & 0xffffffff
      engine.reset(seed, battleRuleset)
      transport.send({ type: 'INIT_MATCH', seed, ruleset: battleRuleset })
      lanModal.hide()
      showScreen('battle')
      void stage.bootTeams(engine.state.playerTeam, engine.state.enemyTeam)
    }
    refreshUi()
  })

  transport.onMessage((msg: NetMessage) => {
    if (msg.type === 'HELLO' && role === 'host') {
      const seed = Date.now() & 0xffffffff
      engine.reset(seed, battleRuleset)
      transport.send({ type: 'INIT_MATCH', seed, ruleset: battleRuleset })
      lanModal.hide()
      showScreen('battle')
      void stage.bootTeams(engine.state.playerTeam, engine.state.enemyTeam)
      refreshUi()
      return
    }
    if (msg.type === 'INIT_MATCH' && role === 'guest') {
      if (msg.ruleset) battleRuleset = msg.ruleset
      engine.reset(msg.seed, battleRuleset)
      lanModal.hide()
      showScreen('battle')
      void stage.bootTeams(engine.state.playerTeam, engine.state.enemyTeam)
      refreshUi()
      return
    }
    if (msg.type === 'PLAY_CARD') {
      void executeCardPlay(msg.side, msg.cardUid, msg.targetId, false)
      return
    }
    if (msg.type === 'KEEP_CARD') {
      const kRes = engine.keepCard(msg.side, msg.cardUid)
      battleView.appendLog(kRes.log)
      refreshUi()
      return
    }
    if (msg.type === 'RESOLVE_CHOICE') {
      const res = engine.resolvePendingChoice(msg.selectedUids)
      res.logs.forEach((l) => battleView.appendLog(l))
      refreshUi()
      return
    }
    if (msg.type === 'END_TURN') {
      const res = engine.endTurn(msg.side)
      res.logs.forEach((l) => battleView.appendLog(l))
      if (res.poisonTicks.length > 0) {
        void stage.playPoisonTickVfx(res.poisonTicks)
      }
      if (engine.computeStateHash() !== msg.stateHash) {
        battleView.appendLog('WARNING: LAN state hash mismatch detected!')
      }
      if (engine.state.winner) handleMatchEnd(engine.state.winner)
      refreshUi()
      return
    }
    if (msg.type === 'REMATCH') {
      busy = false
      rewardGrantedForMatch = false
      bannerRenderer.clear()
      if (msg.ruleset) battleRuleset = msg.ruleset
      engine.reset(msg.seed, battleRuleset)
      refreshUi()
    }
  })

  refreshUi()
}

function switchMode(nextMode: GameMode) {
  if (nextMode === 'lan-p2p') {
    lanModal.show()
    return
  }
  disconnectLan()
  gameMode = nextMode
  localSide = 'player'
  handoffPending = false
  battleView.showHandoff(null)
  busy = false
  engine.reset()
  refreshUi()
}

// Wire LobbyView
lobbyView.onSelectMode = (mode) => switchMode(mode)
lobbyView.onOpenLab = () => showScreen('lab')
lobbyView.onOpenTeams = () => {
  teamsView.render()
  showScreen('teams')
}
lobbyView.onOpenGacha = () => {
  gachaView.refresh()
  showScreen('gacha')
}
lobbyView.onOpenSanctuary = () => showScreen('sanctuary')
lobbyView.onOpenShop = () => showScreen('shop')
lobbyView.onOpenAdventure = () => showScreen('adventure')
lobbyView.onSandboxCode = (code) => {
  const res = progressionStore.trySetSandboxCode(code, rosterStore)
  teamsView.render()
  gachaView.refresh()
  shopView.render()
  adventureView.render()
  saveAllProgress(false)
  return res
}
lobbyView.onAudioSettings = (opts) => {
  if (opts.bgmEnabled !== undefined) bgm.toggle(opts.bgmEnabled)
  if (opts.bgmTrack) bgm.play(opts.bgmTrack)
  if (opts.bgmVol !== undefined) bgm.setVolume(opts.bgmVol)
  if (opts.sfxMuted !== undefined) stage.sfx.muted = opts.sfxMuted
  if (opts.sfxVol !== undefined) stage.sfx.setVolume(opts.sfxVol)
}
lobbyView.onPlay = async (arenaFile, ruleset) => {
  busy = true
  activePveNode = null
  activeRankedFloor = null
  activePveIntents = []
  stage.setPveIntents([])
  if (ruleset) battleRuleset = ruleset
  rewardGrantedForMatch = false
  battleView.els.resultReward.textContent = ''
  bannerRenderer.clear()
  handoffPending = false
  battleView.showHandoff(null)
  if (arenaFile) battleView.setArenaBackground(arenaFile)
  bgm.playIfEnabled('pvp.wav')
  engine.setCustomTeams(rosterStore.buildBattleTeams(), undefined, battleRuleset)
  showScreen('battle')
  refreshUi()
  try {
    await stage.bootTeams(engine.state.playerTeam, engine.state.enemyTeam)
    stage.resizeNow()
  } finally {
    busy = false
    refreshUi()
  }
}

lobbyView.onStartRanked = async (floor, _arenaFile, ruleset) => {
  busy = true
  disconnectLan()
  gameMode = 'solo-ai'
  localSide = 'player'
  activePveNode = null
  activePveIntents = []
  activeRankedFloor = floor
  stage.setPveIntents([])
  if (ruleset) battleRuleset = ruleset
  rewardGrantedForMatch = false
  battleView.els.resultReward.textContent = ''
  bannerRenderer.clear()
  handoffPending = false
  battleView.showHandoff(null)
  battleView.setArenaBackground(getStageFileForTowerFloor(floor))
  bgm.playIfEnabled(floor % 10 === 0 ? 'boss.wav' : 'pvp.wav')
  const pTeams = rosterStore.buildBattleTeams()
  const enemyTeam = buildRankedFloorEnemyTeam(floor)
  engine.setCustomTeams({ playerTeam: pTeams.playerTeam, enemyTeam }, undefined, battleRuleset)
  showScreen('battle')
  refreshUi()
  try {
    await stage.bootTeams(engine.state.playerTeam, engine.state.enemyTeam)
    stage.resizeNow()
  } finally {
    busy = false
    refreshUi()
  }
}

adventureView.onStartNode = async (node) => {
  busy = true
  disconnectLan()
  gameMode = 'solo-ai'
  localSide = 'player'
  activePveNode = node
  activeRankedFloor = null
  rewardGrantedForMatch = false
  battleView.els.resultReward.textContent = ''
  bannerRenderer.clear()
  handoffPending = false
  battleView.showHandoff(null)
  battleView.setArenaBackground(node.arenaBg)
  const pveTrack = node.boss ? 'boss.wav' : `pve_${Math.min(3, node.chapter)}.wav`
  bgm.playIfEnabled(pveTrack)
  const pTeams = rosterStore.buildBattleTeams()
  const chimeraTeam = buildPveEnemyUnits(node)
  engine.setCustomTeams({ playerTeam: pTeams.playerTeam, enemyTeam: chimeraTeam }, undefined, battleRuleset)
  activePveIntents = planChimeraIntents(engine, node)
  showScreen('battle')
  refreshUi()
  try {
    await stage.bootTeams(engine.state.playerTeam, engine.state.enemyTeam)
    stage.setPveIntents(activePveIntents)
    stage.resizeNow()
  } finally {
    busy = false
    refreshUi()
  }
}
lobbyView.onBoss = async () => {
  busy = true
  rewardGrantedForMatch = false
  battleView.els.resultReward.textContent = ''
  bannerRenderer.clear()
  const pTeams = rosterStore.buildBattleTeams()
  const bossTeam: AxieUnit[] = [
    {
      id: 'boss-slime',
      name: 'Aqua Slime Guard',
      axieClass: 'Aquatic',
      genes: '',
      chimeraId: 'aqua-slime-def',
      team: 'enemy',
      slot: 0,
      hp: 340,
      maxHp: 340,
      shield: 25,
      rune: null,
      charms: [],
      statuses: [],
      secrets: [],
      powers: [],
    },
    {
      id: 'boss-machito',
      name: 'Machito Boss',
      axieClass: 'Mech',
      genes: '',
      chimeraId: 'machito',
      team: 'enemy',
      slot: 1,
      hp: 420,
      maxHp: 420,
      shield: 0,
      rune: null,
      charms: [],
      statuses: [{ id: 'rage', name: 'Rage', stacks: 2, kind: 'buff' }],
      secrets: [],
      powers: [],
    },
    {
      id: 'boss-shilin',
      name: 'Shilin Mystic',
      axieClass: 'Dusk',
      genes: '',
      chimeraId: 'shilin',
      team: 'enemy',
      slot: 2,
      hp: 360,
      maxHp: 360,
      shield: 0,
      rune: null,
      charms: [],
      statuses: [],
      secrets: [],
      powers: [],
    },
  ]
  engine.setCustomTeams({ playerTeam: pTeams.playerTeam, enemyTeam: bossTeam })
  battleView.setArenaBackground('stages/stage_10.webp')
  if (bgm.enabled) bgm.play('boss.wav')
  showScreen('battle')
  refreshUi()
  try {
    await stage.bootTeams(engine.state.playerTeam, engine.state.enemyTeam)
  } finally {
    busy = false
    refreshUi()
  }
}

// Wire BattleView
battleView.onExitToLobby = () => {
  battleView.cancelDrag()
  showScreen('lobby')
}
battleView.onCastCard = (cardUid, targetId) => {
  if (!canLocalAct()) return
  void executeCardPlay(getViewSide(), cardUid, targetId)
}
battleView.onKeepCard = (cardUid) => {
  if (!canLocalAct()) return
  const side = getViewSide()
  const res = engine.keepCard(side, cardUid)
  if (!res.ok) return
  if (gameMode === 'lan-p2p' && lanTransport?.connected) {
    lanTransport.send({ type: 'KEEP_CARD', side, cardUid })
  }
  battleView.appendLog(res.log)
  void stage.sfx.playForVfx('buff_apply')
  refreshUi()
}
battleView.onResolveInteraction = (selectedUids) => {
  if (gameMode === 'lan-p2p' && lanTransport?.connected) {
    lanTransport.send({ type: 'RESOLVE_CHOICE', selectedUids })
  }
  const res = engine.resolvePendingChoice(selectedUids)
  res.logs.forEach((l) => battleView.appendLog(l))
  if (res.energyBurstTriggered && res.energyBurstLevel > 0) {
    battleView.showEnergyBurstBanner(res.energyBurstLevel, !!res.energyBurstDrewCard, false)
    void stage.sfx.playForVfx('power_awaken', 'default')
  }
  refreshUi()
}
battleView.onEndTurn = () => {
  if (!canLocalAct()) return
  const side = getViewSide()
  const res = engine.endTurn(side)
  res.logs.forEach((l) => battleView.appendLog(l))
  if (res.energyBurstTriggered) {
    battleView.showEnergyBurstBanner(res.energyBurstLevel, res.energyBurstLevel % 2 === 1, true)
    void stage.sfx.playForVfx('power_awaken', 'default')
  }
  for (const ev of res.summonEvents) {
    const col = ev.kind === 'damage' ? 0xf43f5e : ev.kind === 'heal' ? 0x22c55e : 0x38bdf8
    stage.spawnFloatingText(ev.targetId, ev.text, col)
  }
  for (const tr of res.turnipRocketEvents) {
    void stage.playAttackById(tr.casterId, tr.targetId, 'plant_projectile', {
      isRanged: true,
      blocked: tr.damage === 0 && tr.blocked > 0,
      ko: tr.ko,
      damageDealt: tr.damage,
    })
    stage.spawnFloatingText(
      tr.targetId,
      tr.damage > 0 ? `-${tr.damage} 🚀` : `Blocked ${tr.blocked} 🚀`,
      tr.damage > 0 ? 0xf43f5e : 0x94a3b8,
    )
  }
  for (const bw of res.bulwarkEvents) {
    void stage.playUnitBurstVfx(bw.ownerId, 'shield_boost', 'buff_apply', 1.4)
    stage.spawnFloatingText(
      bw.targetId,
      bw.damage > 0 ? `-${bw.damage} 🛡️` : `Blocked ${bw.blocked}`,
      bw.damage > 0 ? 0xf59e0b : 0x94a3b8,
    )
  }
  if (res.poisonTicks.length > 0) {
    void stage.playPoisonTickVfx(res.poisonTicks)
  }

  if (gameMode === 'solo-ai') {
    if (engine.state.winner) {
      finalizeBattleOutcome(engine.state.winner)
      refreshUi()
      return
    }
    refreshUi()
    void runEnemyTurn()
    return
  }
  if (gameMode === 'pass-and-play') {
    if (!engine.state.winner) {
      handoffPending = true
      battleView.showHandoff(engine.state.activeTeam)
    } else {
      handleMatchEnd(engine.state.winner)
    }
    refreshUi()
    return
  }
  if (gameMode === 'lan-p2p' && lanTransport?.connected) {
    lanTransport.send({
      type: 'END_TURN',
      side,
      stateHash: engine.computeStateHash(),
    })
    if (engine.state.winner) handleMatchEnd(engine.state.winner)
    refreshUi()
  }
}
battleView.onHandoffReady = () => {
  handoffPending = false
  localSide = engine.state.activeTeam
  battleView.showHandoff(null)
  refreshUi()
}
battleView.onRematch = () => {
  busy = false
  rewardGrantedForMatch = false
  battleView.els.resultReward.textContent = ''
  bannerRenderer.clear()
  handoffPending = false
  battleView.showHandoff(null)
  const seed = Date.now() & 0xffffffff
  engine.reset(seed, battleRuleset)
  if (activePveNode) {
    activePveIntents = planChimeraIntents(engine, activePveNode)
    stage.setPveIntents(activePveIntents)
  }
  if (gameMode === 'lan-p2p' && lanTransport?.connected) {
    lanTransport.send({ type: 'REMATCH', seed, ruleset: battleRuleset })
  }
  refreshUi()
}
battleView.onToggleBgm = () => bgm.toggle()
battleView.onToggleMute = () => {
  stage.sfx.muted = !stage.sfx.muted
  return stage.sfx.muted
}

// Wire LAN Modal
lanModal.onStartBroadcast = (role, room) => {
  const bc = new BroadcastLanTransport()
  wireLanTransport(bc, role)
  bc.start(role, room)
}
lanModal.onWebRtcCreateOffer = async () => {
  const rtc = new WebRtcLanTransport()
  wireLanTransport(rtc, 'host')
  return rtc.createOffer()
}
lanModal.onWebRtcAcceptOffer = async (offerCode) => {
  const rtc = new WebRtcLanTransport()
  wireLanTransport(rtc, 'guest')
  return rtc.acceptOffer(offerCode)
}
lanModal.onWebRtcAcceptAnswer = async (answerCode) => {
  if (lanTransport instanceof WebRtcLanTransport) {
    await lanTransport.acceptAnswer(answerCode)
  }
}
lanModal.onDisconnect = () => {
  disconnectLan()
  switchMode('solo-ai')
}

// Wire Lab, Teams, Gacha
labView.onRosterChanged = () => {
  teamsView.render()
  saveAllProgress(false)
}
gachaView.onRosterChanged = () => {
  teamsView.render()
  saveAllProgress(false)
}
gachaView.onBalanceChanged = () => {
  lobbyView.refreshResources()
  saveAllProgress(false)
}
gachaView.onEditInLab = (axieId) => {
  const rec = rosterStore.get(axieId)
  if (rec) {
    labView.loadRecord(rec)
    showScreen('lab')
  }
}
teamsView.onEditInLab = (axieId) => {
  const rec = rosterStore.get(axieId)
  if (rec) {
    labView.loadRecord(rec)
    showScreen('lab')
  }
}
teamsView.onLaunchBattle = () => {
  saveAllProgress(false)
  void lobbyView.onPlay?.()
}
teamsView.onBalanceChanged = () => {
  lobbyView.refreshResources()
  saveAllProgress(false)
}
sanctuaryView.onBalanceChanged = () => {
  lobbyView.refreshResources()
  saveAllProgress(false)
}
sanctuaryView.onRosterChanged = () => {
  teamsView.render()
  lobbyView.refreshResources()
  saveAllProgress(false)
}
shopView.onBalanceChanged = () => {
  lobbyView.refreshResources()
  teamsView.render()
  saveAllProgress(false)
}

stage.onStatus = (msg) => battleView.appendLog(msg)

// Unlock Web Audio / HTMLAudio on first touch gesture (Android requirement)
const unlockOnGesture = () => {
  bgm.unlock()
  window.removeEventListener('pointerdown', unlockOnGesture)
  window.removeEventListener('touchstart', unlockOnGesture)
}
window.addEventListener('pointerdown', unlockOnGesture, { passive: true })
window.addEventListener('touchstart', unlockOnGesture, { passive: true })

window.addEventListener('beforeunload', () => saveAllProgress(false))
window.addEventListener('pagehide', () => saveAllProgress(false))
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') saveAllProgress(false)
})

// Reactive Portrait <-> Landscape orientation controller (Android & PC, 80ms settle debounce)
let orientationDebounceTimer: ReturnType<typeof setTimeout> | null = null

function syncOrientationState(): 'portrait' | 'landscape' {
  const vw = window.visualViewport?.width ?? window.innerWidth
  const vh = window.visualViewport?.height ?? window.innerHeight
  const orientation: 'portrait' | 'landscape' = vh > vw ? 'portrait' : 'landscape'
  document.documentElement.dataset.orientation = orientation
  appRoot!.dataset.orientation = orientation
  return orientation
}

function syncBattleLayout() {
  syncOrientationState()
  stage.syncBattleLayout()
  lobbyView.resizeNow()
  labView.resizeNow()
  sanctuaryView.resizeNow()
  if (!battleScreen.classList.contains('hidden')) {
    battleView.refreshHandLayout(engine)
  }
}

function scheduleViewportResync() {
  syncOrientationState()
  if (orientationDebounceTimer !== null) clearTimeout(orientationDebounceTimer)
  orientationDebounceTimer = setTimeout(() => {
    orientationDebounceTimer = null
    syncBattleLayout()
  }, 80)
}

syncOrientationState()
window.addEventListener('resize', scheduleViewportResync)
window.addEventListener('orientationchange', scheduleViewportResync)
window.visualViewport?.addEventListener('resize', scheduleViewportResync)
window.addEventListener(
  'error',
  (e) => {
    const t = e.target
    if (t instanceof HTMLImageElement) t.classList.add('img-missing-fallback')
  },
  true,
)

async function boot() {
  await preloadGameAssets(appRoot!)
  showScreen('lobby')
  refreshUi()
  if (!profileStore.isSessionUnlocked()) {
    profileModal.open(false)
  }
}

void boot()
