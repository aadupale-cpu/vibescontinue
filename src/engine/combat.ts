import {
  createSummonUnit,
  getUnitPosIndex,
  getValidBoardTargets,
  onAlliedHitSummonHooks,
  resolveBoardTargets,
  runEndOfTurnSummons,
  runStartOfTurnSummons,
  triggerSummonDeathHook,
  type CombatTarget,
  type SummonTurnEvent,
} from './board'
import {
  AXIE_CLASSES,
  BLACKMAIL_CURSE_CARD,
  BLOODMOON_START_TURN,
  BURN_CURSE_CARD,
  CONFUSED_CURSE_CARD,
  DAZE_CURSE_CARD,
  ENERGY_BURST_MAX_FRAGMENTS,
  ENERGY_SHARD_CARD,
  FEATHER_DAGGER_CARD,
  FOREST_BREATH_CARD,
  GOO_CURSE_CARD,
  HAND_DRAW_COUNT,
  JINX_CURSE_CARD,
  LUMBER_SHIELD_CARD,
  MAX_ENERGY_CAP,
  MAX_HAND_SIZE,
  PURE_WATER_CARD,
  REVENGE_CARD,
  REVENGE_CARDS_POOL,
  STRAWBERRY_CARD,
  VOID_CURSE_CARD,
  createStarterTeams,
  getBurstThreshold,
} from './constants'
import {
  applyOriginsHeal,
  computeArchetypeBonusDamage,
  triggerBleedOnCardPlay,
} from './originsArchetypes'
import {
  addUnitStatus,
  cleanseUnitDebuffs,
  decayStatus,
  detonateBubbleBombs,
  dispelUnitBuffs,
  getBubbleBonusAttackDamage,
  getBubbleIncomingReduction,
  getFuryDamageMultiplier,
  getRageAttackBonus,
  getRageIncomingPenalty,
  getStatusStacks,
  isInFuryForm,
  processSpikeOnDamage,
  rampOrangeFeatherOnAlliedAttack,
  reduceBulwarkOnAllyDeath,
  removeStatus,
  tickPoisonAtTurnStart,
  tickTurnEndStatuses,
  triggerBloodspikeOnDeath,
  triggerBulwarkBeforeShieldDrop,
  tryTriggerFeatherDescend,
  tryTriggerFuryTransformation,
} from './statuses'
import {
  dispatchRuneAfterAttack,
  dispatchRuneBeforeAttack,
  dispatchRuneCardPlay,
  dispatchRuneLifecycle,
  dispatchRuneOnHeal,
  dispatchRuneOnHit,
  dispatchRuneOnSummon,
} from './runeHooks'
import {
  applyCharmModifiersToCard,
  dispatchCharmsOnCardPlay,
  dispatchCharmsOnHitTarget,
} from './charmHooks'
import { getClassicClassAdvantage } from './cardsClassic'
import { buildDeckForTeam } from './rosterStore'
import {
  getCharmById,
  type RuneAfterAttackContext,
  type RuneAttackContext,
  type RuneCardContext,
  type RuneHitContext,
  type RuneHookContext,
} from './runesCharms'
import type {
  AxieUnit,
  BattleRuleset,
  BattleState,
  CardDef,
  CardInstance,
  CardInteractionSpec,
  HitStepOutcome,
  HitTargetMode,
  PendingChoice,
  PlayCardResult,
  PoisonTickEvent,
  SecretTriggeredOutcome,
  SummonUnit,
  TargetOutcome,
  TeamDeckState,
  TeamSide,
} from './types'

function createRng(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function shuffle<T>(arr: T[], rng: () => number): T[] {
  const copy = [...arr]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

export class BattleEngine {
  state: BattleState
  seed: number
  ruleset: BattleRuleset
  private rng: () => number
  private uidCounter = 1
  private cardsPlayedThisTurn = 0
  private pendingBurstResult: { triggered: boolean; level: number; drewCard: boolean } | null = null
  private customTeams?: { playerTeam: AxieUnit[]; enemyTeam: AxieUnit[] }

  constructor(
    seed = Date.now() & 0xffffffff,
    customTeams?: { playerTeam: AxieUnit[]; enemyTeam: AxieUnit[] },
    ruleset: BattleRuleset = 'origins',
  ) {
    this.seed = seed >>> 0
    this.ruleset = ruleset
    this.rng = createRng(this.seed)
    this.customTeams = customTeams
    this.state = this.createInitialState()
  }

  setRuleset(ruleset: BattleRuleset, seed = Date.now() & 0xffffffff): BattleState {
    this.ruleset = ruleset
    return this.reset(seed)
  }

  setCustomTeams(
    teams: { playerTeam: AxieUnit[]; enemyTeam: AxieUnit[] },
    seed = Date.now() & 0xffffffff,
    ruleset?: BattleRuleset,
  ): BattleState {
    this.customTeams = teams
    if (ruleset) this.ruleset = ruleset
    return this.reset(seed)
  }

  reset(seed = Date.now() & 0xffffffff, ruleset?: BattleRuleset): BattleState {
    if (ruleset) this.ruleset = ruleset
    this.uidCounter = 1
    this.seed = seed >>> 0
    this.rng = createRng(this.seed)
    this.state = this.createInitialState()
    return this.state
  }

  computeStateHash(): string {
    const unitSig = (u: AxieUnit) =>
      `${u.id}:${u.hp}/${u.shield}/s${u.secrets.length}/p${u.powers.length}`
    const summonSig = (s: SummonUnit) => `${s.summonId}@${s.slot}:${s.hp}`
    const deckSig = (d: TeamDeckState) =>
      `${d.drawPile.map((c) => c.uid).join(',')}|${d.hand.map((c) => `${c.uid}${c.kept ? '*K' : ''}`).join(',')}|${d.discardPile.map((c) => c.uid).join(',')}|${d.banishPile.map((c) => c.uid).join(',')}`
    return [
      this.state.ruleset,
      `T${this.state.turn}(${this.state.turnCount.player}/${this.state.turnCount.enemy})`,
      this.state.phase,
      this.state.winner ?? '-',
      `E${this.state.playerEnergy}/${this.state.enemyEnergy}`,
      `B${this.state.playerBurst.level}:${this.state.playerBurst.fragments}/${this.state.enemyBurst.level}:${this.state.enemyBurst.fragments}`,
      `K${this.state.keepUsedThisTurn.player}/${this.state.keepUsedThisTurn.enemy}`,
      this.state.playerTeam.map(unitSig).join(';'),
      this.state.enemyTeam.map(unitSig).join(';'),
      this.state.playerSummons.map(summonSig).join(';'),
      this.state.enemySummons.map(summonSig).join(';'),
      deckSig(this.state.playerDeck),
      deckSig(this.state.enemyDeck),
    ].join('#')
  }

  /**
   * Purify: Exile up to `count` Cursed cards checking Draw Pile -> Hand -> Discard Pile in exact priority order.
   */
  purifyCurses(side: TeamSide, count: number, logs?: string[]): number {
    if (count <= 0) return 0
    const deck = this.getDeck(side)
    const isCurse = (c: CardInstance) =>
      c.def.tags.includes('Curse') || c.def.id.startsWith('curse-')
    const piles: Array<{ name: string; arr: CardInstance[] }> = [
      { name: 'Draw Pile', arr: deck.drawPile },
      { name: 'Hand', arr: deck.hand },
      { name: 'Discard Pile', arr: deck.discardPile },
    ]
    let purified = 0
    for (let i = 0; i < count; i++) {
      let removed = false
      for (const p of piles) {
        const idx = p.arr.findIndex(isCurse)
        if (idx >= 0) {
          const [curse] = p.arr.splice(idx, 1)
          purified++
          removed = true
          logs?.push(`✨ Purified (Exiled) ${curse.def.name} from ${p.name}`)
          break
        }
      }
      if (!removed) break
    }
    return purified
  }

  private getFurthestLivingUnit(team: AxieUnit[]): AxieUnit | undefined {
    const alive = team.filter((u) => u.hp > 0)
    if (alive.length === 0) return undefined
    return [...alive].sort((a, b) => {
      const diff = getUnitPosIndex(b) - getUnitPosIndex(a)
      return diff !== 0 ? diff : b.slot - a.slot
    })[0]
  }

  private consumePendingBurstResult(): { triggered: boolean; level: number; drewCard: boolean } | null {
    const res = this.pendingBurstResult
    this.pendingBurstResult = null
    return res
  }

  private nextUid(prefix = 'card'): string {
    return `${prefix}-${this.uidCounter++}`
  }

  static getOriginsTurnBase(side: TeamSide, sideTurn: number): { baseEnergy: number; baseDraw: number } {
    if (sideTurn >= 4) {
      return { baseEnergy: 3, baseDraw: 5 }
    }
    if (side === 'player') {
      if (sideTurn <= 1) return { baseEnergy: 1, baseDraw: 3 }
      return { baseEnergy: 2, baseDraw: 4 }
    }
    if (sideTurn <= 1) return { baseEnergy: 2, baseDraw: 4 }
    return { baseEnergy: 3, baseDraw: 4 }
  }

  private buildTeamDeck(team: AxieUnit[], side: TeamSide, initialDrawCount: number): TeamDeckState {
    const entries = buildDeckForTeam(team, this.ruleset)
    const unitById = new Map(team.map((u) => [u.id, u]))
    const cards: CardInstance[] = entries.map(({ ownerAxieId, def }) => {
      const owner = unitById.get(ownerAxieId)
      const slotCharmId = owner?.cardCharms?.[def.partSlot]
      const applicableCharmIds = slotCharmId
        ? [slotCharmId]
        : owner?.cardCharms && Object.values(owner.cardCharms).some(Boolean)
          ? []
          : (owner?.charms.map((c) => c.id) ?? [])
      const mutatedDef =
        this.ruleset === 'origins' && owner && applicableCharmIds.length > 0
          ? applyCharmModifiersToCard(def, applicableCharmIds)
          : def
      return {
        uid: this.nextUid(side),
        def: mutatedDef,
        ownerAxieId,
      }
    })

    const innate = shuffle(
      cards.filter((c) => c.def.tags.includes('Innate')),
      this.rng,
    )
    const rest = shuffle(
      cards.filter((c) => !c.def.tags.includes('Innate')),
      this.rng,
    )
    const deck: TeamDeckState = {
      drawPile: [...innate, ...rest],
      hand: [],
      discardPile: [],
      banishPile: [],
    }
    if (initialDrawCount > 0) {
      this.drawCards(deck, initialDrawCount)
    }
    return deck
  }

  private applyCharmHpBonuses(team: AxieUnit[]) {
    for (const unit of team) {
      if (unit.charmHpApplied) continue
      let bonus = 0
      for (const ch of unit.charms) {
        const cat = getCharmById(ch.id)
        bonus += cat?.modifiers.hpBonus ?? 0
      }
      if (bonus > 0) {
        unit.maxHp += bonus
        unit.hp += bonus
      }
      unit.charmHpApplied = true
    }
  }

  createInitialState(): BattleState {
    const { playerTeam, enemyTeam } = this.customTeams
      ? {
          playerTeam: this.customTeams.playerTeam.map((u) => ({
            ...u,
            statuses: u.statuses.map((s) => ({ ...s })),
            secrets: [],
            powers: [],
            littleOwlBonusHits: 0,
            bleedTriggeredThisTurn: false,
          })),
          enemyTeam: this.customTeams.enemyTeam.map((u) => ({
            ...u,
            statuses: u.statuses.map((s) => ({ ...s })),
            secrets: [],
            powers: [],
            littleOwlBonusHits: 0,
            bleedTriggeredThisTurn: false,
          })),
        }
      : createStarterTeams()

    if (this.ruleset === 'classic') {
      for (const u of [...playerTeam, ...enemyTeam]) {
        const classicHp = AXIE_CLASSES[u.axieClass]?.baseHp ?? 310
        u.hp = classicHp
        u.maxHp = classicHp
        u.charmHpApplied = false
        u.rune = null
        u.charms = []
        u.cardCharms = undefined
        u.statuses = []
        u.partStages = undefined
      }
    } else {
      this.applyCharmHpBonuses(playerTeam)
      this.applyCharmHpBonuses(enemyTeam)
    }

    const p1InitialDraw = this.ruleset === 'origins' ? 3 : HAND_DRAW_COUNT
    const playerDeck = this.buildTeamDeck(playerTeam, 'player', p1InitialDraw)
    // P2 draws their Turn 1 cards (4 in Origins, 5 in Classic) when P2 Turn 1 actually begins
    const enemyDeck = this.buildTeamDeck(enemyTeam, 'enemy', 0)

    const playerBonusFrags =
      this.ruleset === 'origins'
        ? 1 +
          playerTeam.reduce(
            (sum, u) => sum + (u.charms.some((c) => c.id === 'energy-crystal') ? 1 : 0),
            0,
          )
        : 0
    const enemyBonusFrags =
      this.ruleset === 'origins'
        ? enemyTeam.reduce(
            (sum, u) => sum + (u.charms.some((c) => c.id === 'energy-crystal') ? 1 : 0),
            0,
          )
        : 0

    const p1StartEnergy = this.ruleset === 'origins' ? 1 : MAX_ENERGY_CAP
    const p2StartEnergy = this.ruleset === 'origins' ? 2 : MAX_ENERGY_CAP

    const state: BattleState = {
      ruleset: this.ruleset,
      turn: 1,
      turnCount: { player: 1, enemy: 0 },
      cardsPlayedThisTurn: { player: 0, enemy: 0 },
      battleEnded: false,
      isAnimating: false,
      isResolving: false,
      keepUsedThisTurn: { player: 0, enemy: 0 },
      phase: 'player_turn',
      activeTeam: 'player',
      winner: null,
      playerEnergy: p1StartEnergy,
      playerMaxEnergy: p1StartEnergy,
      playerBurstBonusEnergy: 0,
      enemyEnergy: p2StartEnergy,
      enemyMaxEnergy: p2StartEnergy,
      enemyBurstBonusEnergy: 0,
      playerBurst: {
        fragments: playerBonusFrags,
        maxFragments: ENERGY_BURST_MAX_FRAGMENTS,
        level: 0,
        burstReady: false,
      },
      enemyBurst: {
        fragments: enemyBonusFrags,
        maxFragments: ENERGY_BURST_MAX_FRAGMENTS,
        level: 0,
        burstReady: false,
      },
      bloodmoon: {
        turn: 1,
        startsAtTurn: BLOODMOON_START_TURN,
        active: false,
        damagePerTurn: 5,
      },
      playerTeam,
      enemyTeam,
      playerSummons: [],
      enemySummons: [],
      playerDeck,
      enemyDeck,
      nutBonus: { player: 0, enemy: 0 },
      discardCount: { player: 0, enemy: 0 },
      furyDrawUsedThisTurn: {},
      pendingChoice: null,
    }

    this.cardsPlayedThisTurn = 0
    this.state = state
    this.runTeamRuneHook('player', 'onBattleStart')
    this.runTeamRuneHook('enemy', 'onBattleStart')
    this.applyStartOfTurnPassives('player')
    return state
  }

  private getDeck(side: TeamSide): TeamDeckState {
    return side === 'player' ? this.state.playerDeck : this.state.enemyDeck
  }

  private getTeam(side: TeamSide): AxieUnit[] {
    return side === 'player' ? this.state.playerTeam : this.state.enemyTeam
  }

  private getEnergy(side: TeamSide): number {
    return side === 'player' ? this.state.playerEnergy : this.state.enemyEnergy
  }

  private setEnergy(side: TeamSide, val: number) {
    if (side === 'player') this.state.playerEnergy = Math.max(0, val)
    else this.state.enemyEnergy = Math.max(0, val)
  }

  private checkTeamFuryTransformations(side: TeamSide, logs?: string[]): string[] {
    if (this.state.ruleset !== 'origins' || this.state.activeTeam !== side) return []
    const deck = this.getDeck(side)
    const transformed: string[] = []
    for (const u of this.getTeam(side)) {
      const res = tryTriggerFuryTransformation(u, side, this.state, () => this.drawCards(deck, 1))
      if (res.triggered) {
        transformed.push(u.id)
        if (res.log) logs?.push(res.log)
      }
    }
    return transformed
  }

  private applyHealWithHooks(
    healer: AxieUnit | undefined,
    target: AxieUnit,
    amount: number,
    side: TeamSide,
    opts: { fromSplash?: boolean; logs?: string[] } = {},
  ): { healed: number; overheal: number; shieldFromExcess: number } {
    if (target.hp <= 0 || amount <= 0) {
      return { healed: 0, overheal: 0, shieldFromExcess: 0 }
    }
    const boostMult = getStatusStacks(target, 'healing_boost') > 0 ? 1.15 : 1
    const res = applyOriginsHeal(target, Math.round(amount * boostMult))
    if (!opts.fromSplash && this.state.ruleset === 'origins' && (res.healed > 0 || res.overheal > 0)) {
      const owner = healer ?? target
      dispatchRuneOnHeal(healer, target, {
        ...this.makeHookContext(owner, side, opts.logs),
        target,
        healedAmount: res.healed,
        overhealAmount: res.overheal,
      })
    }
    return res
  }

  /**
   * Once-per-battle lethal prevention (beforeDeath hook) for Last Stand, Guardian Angel, Sacred Feather.
   * Returns true if the unit survived at >=1 HP instead of dying.
   */
  private tryPreventLethalBeforeDeath(unit: AxieUnit, logs?: string[]): boolean {
    if (this.state.ruleset !== 'origins' || !unit.rune || unit.hp > 0) return false
    if (unit.rune.id === 'last-stand' && !unit.lastStandUsed) {
      unit.lastStandUsed = true
      unit.hp = 1
      unit.shield += 80
      addUnitStatus(unit, { id: 'rage', name: 'Rage', stacks: 3, kind: 'buff' })
      logs?.push(`⚡ ${unit.name} survived via LAST STAND at 1 HP! (+80 Shield, +3 Rage)`)
      return true
    }
    if (unit.rune.id === 'guardian-angel' && !unit.guardianAngelUsed) {
      unit.guardianAngelUsed = true
      unit.hp = 1
      unit.shield += 40
      addUnitStatus(unit, { id: 'cleanser', name: 'Cleanser', stacks: 1, kind: 'buff' })
      logs?.push(`👼 ${unit.name} survived via GUARDIAN ANGEL at 1 HP! (+40 Shield, +1 Cleanser)`)
      return true
    }
    if (unit.rune.id === 'sacred-feather' && !unit.sacredFeatherUsed) {
      unit.sacredFeatherUsed = true
      unit.hp = 1
      unit.shield += 30
      addUnitStatus(unit, { id: 'feather', name: 'Feather', stacks: 3, kind: 'buff' })
      logs?.push(`🪶 ${unit.name} survived via SACRED FEATHER at 1 HP! (+3 Feather, +30 Shield)`)
      return true
    }
    return false
  }

  /**
   * Reverse Heal (Silence Whisper / Plant Reverse Heal cards): deals Pure Damage / HP Loss
   * directly to target.hp, bypassing target.shield completely, chaining with Healing Pulse (35% Pure splash).
   */
  private applyReverseHeal(
    caster: AxieUnit,
    target: AxieUnit,
    healAmount: number,
    side: TeamSide,
    logs?: string[],
  ): {
    pureDamageDealt: number
    splashHits: Array<{ unitId: string; damage: number; ko: boolean }>
  } {
    if (target.hp <= 0 || healAmount <= 0) return { pureDamageDealt: 0, splashHits: [] }
    const before = target.hp
    target.hp = Math.max(0, target.hp - healAmount)
    const pureDamageDealt = before - target.hp
    if (target.hp === 0) {
      this.handleUnitDeathHooks(target, logs)
    }
    const splashHits: Array<{ unitId: string; damage: number; ko: boolean }> = []
    // Healing Pulse chains 35% Pure Reverse Heal splash to other living enemies
    if (caster.rune?.id === 'healing-pulse') {
      const splash = Math.max(1, Math.round(healAmount * 0.35))
      const oppSide: TeamSide = side === 'player' ? 'enemy' : 'player'
      for (const foe of this.getTeam(oppSide)) {
        if (foe.id === target.id || foe.hp <= 0) continue
        const fBefore = foe.hp
        foe.hp = Math.max(0, foe.hp - splash)
        const dealt = fBefore - foe.hp
        if (foe.hp === 0) this.handleUnitDeathHooks(foe, logs)
        splashHits.push({ unitId: foe.id, damage: dealt, ko: foe.hp === 0 })
      }
      logs?.push(`🌿 Healing Pulse splashed ${splash} Pure Reverse Heal DMG to other enemies!`)
    }
    this.checkBattleEnd()
    return { pureDamageDealt, splashHits }
  }

  /**
   * Scans drawPile + hand + discardPile (all non-Banished/Exiled copies, not clamped to 1).
   */
  countDeckCards(
    side: TeamSide,
    predicate: (card: CardInstance) => boolean,
    excludeInstanceId?: string,
  ): number {
    const deck = this.getDeck(side)
    let count = 0
    for (const pile of [deck.drawPile, deck.hand, deck.discardPile]) {
      for (const c of pile) {
        if (excludeInstanceId && c.uid === excludeInstanceId) continue
        if (predicate(c)) count += 1
      }
    }
    return count
  }

  private applySpearBuff(
    attacker: AxieUnit,
    card: CardInstance,
    side: TeamSide,
    allies: AxieUnit[],
    extraNotes: string[],
  ): boolean {
    if (this.state.ruleset !== 'origins') return false
    const isSpear =
      card.def.tags?.includes('Spear') || /^(Feather|Bamboo|Scaly)\s+Spear$/i.test(card.def.name)
    if (!isSpear) return false

    const isFeatherSpear = /Feather\s+Spear/i.test(card.def.name)
    const isScalySpear = /Scaly\s+Spear/i.test(card.def.name)
    const st = card.def.statusApply ?? (
      isFeatherSpear
        ? { id: 'feather' as const, name: 'Feather', stacks: 2, kind: 'buff' as const, target: 'self' as const }
        : isScalySpear
          ? { id: 'spike' as const, name: 'Spike', stacks: 1, kind: 'buff' as const, target: 'self' as const }
          : { id: 'leaf' as const, name: 'Leaf', stacks: 1, kind: 'buff' as const, target: 'self' as const }
    )

    const extraSpears = this.countDeckCards(
      side,
      (c) => c.def.tags?.includes('Spear') || /spear/i.test(c.def.name),
      card.uid,
    )

    if (isFeatherSpear) {
      const totalStacks = Math.min(10, 2 + extraSpears)
      if (attacker.hp > 0) {
        addUnitStatus(attacker, { id: 'feather', name: 'Feather', stacks: totalStacks, kind: 'buff' })
        this.checkFeatherDescendForUnit(attacker, side, extraNotes)
      }
      extraNotes.push(
        `🔱 Feather Spear granted +${totalStacks} Feather (2+${extraSpears} Spear copies)`,
      )
      return true
    }

    const totalStacks = 1 + extraSpears
    const spearOwners = allies.filter(
      (a) =>
        a.hp > 0 &&
        this.countDeckCards(
          side,
          (c) =>
            c.ownerAxieId === a.id &&
            (c.def.tags?.includes('Spear') || /spear/i.test(c.def.name)),
        ) > 0,
    )
    const recipients = spearOwners.length > 0 ? spearOwners : attacker.hp > 0 ? [attacker] : []
    for (const ally of recipients) {
      addUnitStatus(ally, { id: st.id, name: st.name, stacks: totalStacks, kind: st.kind })
      if (st.id === 'feather') {
        this.checkFeatherDescendForUnit(ally, side, extraNotes)
      }
    }
    extraNotes.push(
      `🔱 ${card.def.name} granted +${totalStacks} ${st.name} (1+${extraSpears} Spear copies) to ${recipients.length} ally(s)`,
    )
    return true
  }

  private handleUnitDeathHooks(deadUnit: AxieUnit, logs?: string[]) {
    if (this.state.ruleset !== 'origins') return
    if (this.tryPreventLethalBeforeDeath(deadUnit, logs)) return
    // Power cards expire when caster dies
    deadUnit.powers = []
    const allyTeam = this.getTeam(deadUnit.team)
    const oppTeam = this.getTeam(deadUnit.team === 'player' ? 'enemy' : 'player')
    const bs = triggerBloodspikeOnDeath(deadUnit, oppTeam)
    if (bs.bloodspikeAmount > 0) {
      logs?.push(`🩸 ${deadUnit.name}'s Bloodspike exploded for ${bs.bloodspikeAmount} Pure DMG to all enemies!`)
      for (const foe of oppTeam) {
        if (foe.hp === 0) this.handleUnitDeathHooks(foe, logs)
      }
    }
    reduceBulwarkOnAllyDeath(allyTeam)
  }

  private checkFeatherDescendForUnit(unit: AxieUnit, side: TeamSide, logs?: string[]) {
    if (this.state.ruleset !== 'origins') return
    const deck = this.getDeck(side)
    const triggered = tryTriggerFeatherDescend(unit, () => {
      if (deck.hand.length < MAX_HAND_SIZE) {
        deck.hand.push({
          uid: this.nextUid('dagger'),
          def: FEATHER_DAGGER_CARD,
          ownerAxieId: unit.id,
        })
      }
    })
    if (triggered) {
      logs?.push(`🪶 ${unit.name}'s Feather Descend consumed 4 Feather → +3 Feather Daggers!`)
    }
  }

  private makeHookContext(unit: AxieUnit, side: TeamSide, logs?: string[]): RuneHookContext {
    const enemySide: TeamSide = side === 'player' ? 'enemy' : 'player'
    const allies = this.getTeam(side)
    const enemies = this.getTeam(enemySide)
    const alliedSummons = this.getSummons(side)
    const enemySummons = this.getSummons(enemySide)
    const deck = this.getDeck(side)
    const enemyDeck = this.getDeck(enemySide)
    return {
      unit,
      side,
      allies,
      enemies,
      alliedSummons,
      enemySummons,
      turn: this.state.turn,
      unspentEnergy: this.getEnergy(side),
      cardsPlayedThisTurn: this.cardsPlayedThisTurn,
      rng: this.rng,
      log: (msg) => logs?.push(msg),
      addStatus: (target, effect) => {
        if (target.hp <= 0) return
        addUnitStatus(target, effect)
        if (effect.id === 'rage' && this.state.activeTeam === target.team) {
          this.checkTeamFuryTransformations(target.team, logs)
        }
        if (effect.id === 'feather') {
          this.checkFeatherDescendForUnit(target, target.team, logs)
        }
      },
      grantShield: (target, amount) => {
        if (target.hp > 0 && amount > 0) target.shield += amount
      },
      healUnit: (target, amount, opts) => {
        const res = this.applyHealWithHooks(unit, target, amount, side, {
          fromSplash: opts?.fromSplash,
          logs,
        })
        return { healed: res.healed, overheal: res.overheal }
      },
      dealPureDamage: (target, amount) => {
        if (target.hp <= 0 || amount <= 0) return 0
        const before = target.hp
        target.hp = Math.max(0, target.hp - amount)
        const lost = before - target.hp
        if (lost > 0) {
          const oppOfTarget = this.getTeam(target.team === 'player' ? 'enemy' : 'player')
          processSpikeOnDamage(target, lost, oppOfTarget)
          if (target.hp === 0) this.handleUnitDeathHooks(target, logs)
        }
        return lost
      },
      drawCards: (count) => this.drawCards(deck, count),
      gainEnergy: (amount) => this.setEnergy(side, this.getEnergy(side) + amount),
      gainFragments: (amount) => {
        if (isInFuryForm(unit)) return
        const bRes = this.addEnergyFragments(side, amount, logs)
        if (bRes.burstTriggered) {
          this.pendingBurstResult = {
            triggered: true,
            level: bRes.newLevel,
            drewCard: (this.pendingBurstResult?.drewCard ?? false) || bRes.drewBonusCard,
          }
        }
      },
      consumeFragments: (maxAmount) => this.consumeEnergyFragments(side, maxAmount),
      stealFragments: (amount) => this.stealEnergyFragments(side, amount, logs),
      destroyEnemyFragments: (amount) => this.destroyEnergyFragments(enemySide, amount),
      spawnSummon: (id, slot) => {
        if (this.state.ruleset !== 'origins') return null
        return this.spawnSummon(side, id, slot)
      },
      addCurseToEnemy: (kind, dest = 'discard') => {
        const def =
          kind === 'jinx'
            ? JINX_CURSE_CARD
            : kind === 'daze'
              ? DAZE_CURSE_CARD
              : kind === 'void'
                ? VOID_CURSE_CARD
                : kind === 'confused'
                  ? CONFUSED_CURSE_CARD
                  : kind === 'burn'
                    ? BURN_CURSE_CARD
                    : GOO_CURSE_CARD
        const inst: CardInstance = {
          uid: this.nextUid('curse'),
          def,
          ownerAxieId: null,
        }
        if (dest === 'draw') enemyDeck.drawPile.unshift(inst)
        else enemyDeck.discardPile.push(inst)
      },
      addToolCardToHand: (kind) => {
        if (deck.hand.length >= MAX_HAND_SIZE) return
        const def =
          kind === 'energy-shard'
            ? ENERGY_SHARD_CARD
            : kind === 'pure-water'
              ? PURE_WATER_CARD
              : kind === 'strawberry'
                ? STRAWBERRY_CARD
                : kind === 'revenge'
                  ? REVENGE_CARD
                  : FEATHER_DAGGER_CARD
        deck.hand.push({
          uid: this.nextUid('tool'),
          def,
          ownerAxieId: unit.id,
        })
      },
      cleanseDebuffs: (target, count) => cleanseUnitDebuffs(target, count),
    }
  }

  getBurst(side: TeamSide) {
    return side === 'player' ? this.state.playerBurst : this.state.enemyBurst
  }

  addEnergyFragments(
    side: TeamSide,
    delta: number,
    logs?: string[],
    _opts: { grantImmediateEnergy?: boolean } = {},
  ): { burstTriggered: boolean; burstsCount: number; newLevel: number; drewBonusCard: boolean } {
    const burst = this.getBurst(side)
    if (this.state.ruleset !== 'origins' || delta <= 0) {
      return { burstTriggered: false, burstsCount: 0, newLevel: burst.level, drewBonusCard: false }
    }
    burst.fragments += delta
    let burstsCount = 0
    let drewBonusCard = false

    while (burst.fragments >= burst.maxFragments) {
      burst.fragments -= burst.maxFragments
      burst.level += 1
      burst.maxFragments = getBurstThreshold(burst.level)
      burst.burstReady = false
      burstsCount += 1

      // Energy Burst applies permanently starting NEXT turn (never adds immediate current-turn energy or immediate draw)
      if (side === 'player') {
        this.state.playerBurstBonusEnergy = burst.level
        this.state.playerMaxEnergy += 1
      } else {
        this.state.enemyBurstBonusEnergy = burst.level
        this.state.enemyMaxEnergy += 1
      }

      const evenLevel = burst.level % 2 === 0
      if (evenLevel) drewBonusCard = true

      logs?.push(
        `⚡ ENERGY BURST LV.${burst.level}! (+1⚡/turn${evenLevel ? ', +1 Draw/turn' : ''})`,
      )
    }

    return {
      burstTriggered: burstsCount > 0,
      burstsCount,
      newLevel: burst.level,
      drewBonusCard,
    }
  }

  consumeEnergyFragments(side: TeamSide, maxAmount: number): number {
    if (this.state.ruleset !== 'origins' || maxAmount <= 0) return 0
    const burst = this.getBurst(side)
    const spent = Math.min(burst.fragments, maxAmount)
    burst.fragments -= spent
    return spent
  }

  destroyEnergyFragments(targetSide: TeamSide, amount: number): number {
    if (this.state.ruleset !== 'origins' || amount <= 0) return 0
    const burst = this.getBurst(targetSide)
    const lost = Math.min(burst.fragments, amount)
    burst.fragments -= lost
    return lost
  }

  stealEnergyFragments(side: TeamSide, amount: number, logs?: string[]): number {
    if (this.state.ruleset !== 'origins' || amount <= 0) return 0
    const opp: TeamSide = side === 'player' ? 'enemy' : 'player'
    const stolen = this.destroyEnergyFragments(opp, amount)
    if (stolen > 0) {
      this.addEnergyFragments(side, stolen, logs)
    }
    return stolen
  }

  getKeepCost(side: TeamSide): number {
    return this.state.keepUsedThisTurn[side] + 1
  }

  canKeepCard(side: TeamSide, cardUid: string): boolean {
    if (this.state.ruleset !== 'origins') return false
    if (this.state.winner || this.state.pendingChoice) return false
    if (this.state.activeTeam !== side) return false
    const deck = this.getDeck(side)
    const card = deck.hand.find((c) => c.uid === cardUid)
    if (!card || card.kept) return false
    if (
      card.def.tags.includes('Retain') ||
      card.def.tags.includes('Ethereal') ||
      card.def.tags.includes('Unplayable') ||
      card.def.tags.includes('Curse')
    ) {
      return false
    }
    const cost = this.getKeepCost(side)
    return this.getBurst(side).fragments >= cost
  }

  keepCard(side: TeamSide, cardUid: string): { ok: boolean; cost: number; cardName?: string; log: string } {
    const cost = this.getKeepCost(side)
    if (!this.canKeepCard(side, cardUid)) {
      return { ok: false, cost, log: `Cannot Keep card (need ${cost} Energy Fragments).` }
    }
    const deck = this.getDeck(side)
    const card = deck.hand.find((c) => c.uid === cardUid)!
    const burst = this.getBurst(side)
    burst.fragments -= cost
    this.state.keepUsedThisTurn[side] += 1
    card.kept = true
    return {
      ok: true,
      cost,
      cardName: card.def.name,
      log: `🔒 Kept ${card.def.name} for ${cost} Energy Fragment${cost > 1 ? 's' : ''}.`,
    }
  }

  private runTeamRuneHook(
    side: TeamSide,
    hook: 'onBattleStart' | 'onTurnStart' | 'onTurnEnd',
    logs?: string[],
  ) {
    if (this.state.ruleset !== 'origins') return
    for (const unit of this.getTeam(side)) {
      if (unit.hp <= 0 || !unit.rune) continue
      dispatchRuneLifecycle(unit, hook, this.makeHookContext(unit, side, logs))
    }
  }

  private drawCards(deck: TeamDeckState, count: number, side?: TeamSide) {
    const resolvedSide: TeamSide | undefined =
      side ?? (deck === this.state?.playerDeck ? 'player' : deck === this.state?.enemyDeck ? 'enemy' : undefined)
    const team = resolvedSide && this.state ? this.getTeam(resolvedSide) : []

    for (let i = 0; i < count; i++) {
      if (deck.drawPile.length === 0) {
        if (deck.discardPile.length === 0) break
        deck.drawPile = shuffle(deck.discardPile, this.rng)
        deck.discardPile = []
      }
      const next = deck.drawPile.shift()
      if (!next) break

      // Official Origins Revenge Cards: non-Banished cards owned by a dead Axie transform into Fallen's Revenge Cards on draw
      if (
        this.ruleset === 'origins' &&
        !next.def.tags.includes('Curse') &&
        !next.def.id.startsWith('revenge-') &&
        team.length > 0
      ) {
        const owner = team.find((u) => u.id === next.ownerAxieId)
        if (owner && owner.hp <= 0) {
          const revengeDef =
            REVENGE_CARDS_POOL[Math.floor(this.rng() * REVENGE_CARDS_POOL.length)] ?? REVENGE_CARD
          const livingOwner = team.find((u) => u.hp > 0)
          next.def = { ...revengeDef }
          if (livingOwner) next.ownerAxieId = livingOwner.id
        }
      }

      // Max 12 cards in hand (overflow goes cleanly to Discard Pile)
      if (deck.hand.length >= MAX_HAND_SIZE) {
        deck.discardPile.push(next)
        continue
      }
      deck.hand.push(next)

      // Official Origins Curse On-Draw Triggers
      if (this.ruleset === 'origins' && resolvedSide && this.state) {
        if (next.def.id === 'curse-goo') {
          // Goo on draw: discard 1 random non-Curse card already in hand & draw 1 replacement
          const nonCurseIndices = deck.hand
            .map((c, idx) => (c.uid !== next.uid && !c.def.tags.includes('Curse') ? idx : -1))
            .filter((idx) => idx >= 0)
          if (nonCurseIndices.length > 0) {
            const pickIdx = nonCurseIndices[Math.floor(this.rng() * nonCurseIndices.length)]
            const [discarded] = deck.hand.splice(pickIdx, 1)
            if (discarded) {
              deck.discardPile.push(discarded)
              this.state.discardCount[resolvedSide] += 1
              count += 1
            }
          }
        } else if (next.def.id === 'curse-void') {
          // Void on draw: drains 1 Energy or 1 Energy Fragment
          const curE = this.getEnergy(resolvedSide)
          if (curE > 0) {
            this.setEnergy(resolvedSide, curE - 1)
          } else {
            this.destroyEnergyFragments(resolvedSide, 1)
          }
        }
      }
    }
  }

  private applyStartOfTurnPassives(
    side: TeamSide,
    logs?: string[],
    poisonOut?: PoisonTickEvent[],
  ): string[] {
    const team = this.getTeam(side)
    const oppTeam = this.getTeam(side === 'player' ? 'enemy' : 'player')

    // Official Origins Poison ticks at owner's Turn Start (Pure HP loss, ignores Shield, decays by 1)
    if (this.state.ruleset === 'origins') {
      const poisonTicks = tickPoisonAtTurnStart(team, oppTeam)
      for (const tk of poisonTicks) {
        if (tk.negatedBySilenceWhisper) {
          logs?.push(`🤫 ${tk.unit.name}'s Silence Whisper negated Poison tick (${tk.stacksBefore} → ${tk.remaining})`)
        } else {
          logs?.push(`☠️ ${tk.unit.name} took -${tk.dmg} Poison Pure DMG (${tk.stacksBefore} → ${tk.remaining})`)
        }
        if (tk.dmg > 0) {
          processSpikeOnDamage(tk.unit, tk.dmg, oppTeam)
          if (tk.unit.hp === 0) this.handleUnitDeathHooks(tk.unit, logs)
        }
        poisonOut?.push({
          unitId: tk.unit.id,
          unitName: tk.unit.name,
          damage: tk.dmg,
          stacksBefore: tk.stacksBefore,
          stacksAfter: tk.remaining,
          negatedBySilenceWhisper: tk.negatedBySilenceWhisper,
          ko: tk.unit.hp === 0,
        })
      }
      this.checkWinner()
      if (this.state.winner) return []
    }

    this.runTeamRuneHook(side, 'onTurnStart', logs)
    for (const unit of team) {
      if (unit.hp <= 0) continue
      for (const power of unit.powers) {
        if (power.turnStartShield) unit.shield += power.turnStartShield
        if (power.turnStartHeal) {
          this.applyHealWithHooks(unit, unit, power.turnStartHeal, side, { logs })
        }
      }
      this.checkFeatherDescendForUnit(unit, side, logs)
    }
    return this.checkTeamFuryTransformations(side, logs)
  }

  private getSummons(side: TeamSide): SummonUnit[] {
    return side === 'player' ? this.state.playerSummons : this.state.enemySummons
  }

  private spawnSummon(
    side: TeamSide,
    summonId: NonNullable<CardDef['summon']>['id'],
    slotOverride?: NonNullable<CardDef['summon']>['slot'],
    maxHpOverride?: number,
  ): SummonUnit {
    const unit = createSummonUnit(
      summonId,
      side,
      this.nextUid(`sum-${side}`),
      slotOverride,
      maxHpOverride,
    )
    const list = this.getSummons(side)
    const idx = list.findIndex((s) => s.slot === unit.slot)
    if (idx >= 0) {
      list[idx] = unit
    } else {
      list.push(unit)
    }
    const team = this.getTeam(side)
    const lead = team.find((u) => u.hp > 0) ?? team[0]
    if (lead && this.state.ruleset === 'origins') {
      dispatchRuneOnSummon(team, {
        ...this.makeHookContext(lead, side),
        summon: unit,
      })
    }
    return unit
  }

  getValidTargets(side: TeamSide, cardUid: string): (AxieUnit | SummonUnit)[] {
    const deck = this.getDeck(side)
    const card = deck.hand.find((c) => c.uid === cardUid)
    if (!card) return []
    const allies = this.getTeam(side).filter((u) => u.hp > 0)
    const enemySide: TeamSide = side === 'player' ? 'enemy' : 'player'
    const enemies = this.getTeam(enemySide).filter((u) => u.hp > 0)
    const enemySummons = this.getSummons(enemySide).filter((s) => s.hp > 0)
    const owner = allies.find((u) => u.id === card.ownerAxieId) ?? allies[0]

    return getValidBoardTargets(
      this.state.ruleset,
      card.def,
      allies,
      enemies,
      enemySummons,
      owner,
    ).map((t) => t.unit)
  }

  canPlayCard(side: TeamSide, cardUid: string, targetId?: string): boolean {
    if (this.state.winner) return false
    if (this.state.pendingChoice) return false
    if (side === 'player' && this.state.phase !== 'player_turn') return false
    if (side === 'enemy' && this.state.phase !== 'enemy_turn') return false

    const deck = this.getDeck(side)
    const card = deck.hand.find((c) => c.uid === cardUid)
    if (!card) return false
    if (card.def.tags.includes('Unplayable')) return false
    if (this.getEnergy(side) < card.def.cost) return false

    // Goo, Blackmail & targetless arena cards (targetType: 'none' | 'arena') require NO ownerAxieId and NO target Axie
    const isTargetlessArenaCard =
      card.def.id === 'curse-goo' ||
      card.def.id === 'curse-blackmail' ||
      card.def.targetType === 'none' ||
      card.def.targetType === 'arena'
    if (isTargetlessArenaCard) {
      return true
    }

    const owner = this.getTeam(side).find((u) => u.id === card.ownerAxieId)
    if (!owner || owner.hp <= 0) return false
    if (getStatusStacks(owner, 'sleep') > 0 || getStatusStacks(owner, 'stunned') > 0) return false
    if (card.def.damage > 0 && getStatusStacks(owner, 'disarmed') > 0) return false
    if (card.def.damage === 0 && getStatusStacks(owner, 'silence') > 0) return false

    const valid = this.getValidTargets(side, cardUid)
    if (valid.length === 0) return false
    if (
      this.state.ruleset === 'origins' &&
      card.def.summon &&
      (targetId === 'slot:front' || targetId === 'slot:back')
    ) {
      return true
    }
    if (
      card.def.targetType === 'enemy' ||
      card.def.targetType === 'enemy_backdoor' ||
      card.def.targetType === 'ally' ||
      card.def.targetType === 'any'
    ) {
      if (targetId) return valid.some((u) => u.id === targetId)
    }
    return true
  }

  playCard(side: TeamSide, cardUid: string, targetId?: string): PlayCardResult {
    if (!this.canPlayCard(side, cardUid, targetId)) {
      throw new Error(`Cannot play card ${cardUid} for ${side}`)
    }

    const deck = this.getDeck(side)
    const cardIdx = deck.hand.findIndex((c) => c.uid === cardUid)
    const [card] = deck.hand.splice(cardIdx, 1)

    const allies = this.getTeam(side)
    const enemySide: TeamSide = side === 'player' ? 'enemy' : 'player'
    const enemiesAlive = this.getTeam(enemySide).filter((u) => u.hp > 0)
    const enemySummonsAlive = this.getSummons(enemySide).filter((s) => s.hp > 0)
    const alliesAlive = allies.filter((u) => u.hp > 0)
    const attacker =
      (card.ownerAxieId ? alliesAlive.find((u) => u.id === card.ownerAxieId) : undefined) ??
      alliesAlive[0] ??
      allies[0]

    // Fast-path Goo Curse play: 0 Energy, no owner/target required — spend 1 Fragment to Exile, else Discard
    if (card.def.id === 'curse-goo') {
      const energyBefore = this.getEnergy(side)
      const spentE = Math.min(energyBefore, Math.max(0, card.def.cost))
      if (spentE > 0) this.setEnergy(side, energyBefore - spentE)
      this.cardsPlayedThisTurn += 1
      if (!this.state.cardsPlayedThisTurn) this.state.cardsPlayedThisTurn = { player: 0, enemy: 0 }
      this.state.cardsPlayedThisTurn[side] = this.cardsPlayedThisTurn
      const spentFrag = this.consumeEnergyFragments(side, 1)
      let gooOutcome: 'exiled' | 'discarded' = 'discarded'
      let summary = 'Goo Discarded'
      if (spentFrag >= 1) {
        gooOutcome = 'exiled'
        summary = 'Goo Exiled (-1 Frag)'
      } else {
        deck.discardPile.push(card)
        this.state.discardCount[side] += 1
      }
      return {
        attacker,
        targets: [],
        secretsTriggered: [],
        card,
        vfxId: card.def.vfxId,
        energyBurstTriggered: false,
        energyBurstLevel: 0,
        energyBurstDrewCard: false,
        gooOutcome,
        summary,
      }
    }

    // Fast-path Blackmail Curse play: 0 Energy, no owner/target required — apply 2 Taunt to furthest living ally & Exile
    if (card.def.id === 'curse-blackmail') {
      const energyBefore = this.getEnergy(side)
      const spentE = Math.min(energyBefore, Math.max(0, card.def.cost))
      if (spentE > 0) this.setEnergy(side, energyBefore - spentE)
      this.cardsPlayedThisTurn += 1
      if (!this.state.cardsPlayedThisTurn) this.state.cardsPlayedThisTurn = { player: 0, enemy: 0 }
      this.state.cardsPlayedThisTurn[side] = this.cardsPlayedThisTurn
      const backAlly = this.getFurthestLivingUnit(allies)
      if (backAlly) {
        addUnitStatus(backAlly, { id: 'taunt', name: 'Taunt', stacks: 2, kind: 'buff' })
      }
      return {
        attacker: backAlly ?? attacker,
        targets: [],
        secretsTriggered: [],
        card,
        vfxId: card.def.vfxId,
        energyBurstTriggered: false,
        energyBurstLevel: 0,
        energyBurstDrewCard: false,
        blackmailTargetId: backAlly?.id,
        summary: backAlly
          ? `Blackmail Exiled (+2 Taunt on ${backAlly.name})`
          : 'Blackmail Exiled',
      }
    }

    this.pendingBurstResult = null

    const isInitial = this.cardsPlayedThisTurn === 0
    const energyBeforePlay = this.getEnergy(side)
    let actualEnergySpent = Math.min(energyBeforePlay, Math.max(0, card.def.cost))
    this.setEnergy(side, energyBeforePlay - actualEnergySpent)
    // Perch / spendRemainingEnergy: spend all remaining Energy for +25 DMG each
    let extraEnergySpent = 0
    if (
      this.state.ruleset === 'origins' &&
      (card.def.spendRemainingEnergy || /^Perch$/i.test(card.def.name))
    ) {
      extraEnergySpent = this.getEnergy(side)
      if (extraEnergySpent > 0) {
        this.setEnergy(side, 0)
        actualEnergySpent += extraEnergySpent
      }
    }
    this.cardsPlayedThisTurn += 1
    if (!this.state.cardsPlayedThisTurn) this.state.cardsPlayedThisTurn = { player: 0, enemy: 0 }
    this.state.cardsPlayedThisTurn[side] = this.cardsPlayedThisTurn

    const extraNotes: string[] = []
    const furyTransformedUnitIds: string[] = []
    const bubbleBombUnitIds: string[] = []
    const reverseHealSplash: Array<{ unitId: string; damage: number; ko: boolean }> = []

    // Bleed triggers 12 pure HP damage whenever the afflicted unit plays a card (negated 1:1 by Silence Whisper!)
    if (getStatusStacks(attacker, 'bleed') > 0 && getStatusStacks(attacker, 'silence_whisper') > 0) {
      decayStatus(attacker, 'silence_whisper', 1)
      extraNotes.push(`${attacker.name}'s Silence Whisper negated Bleed!`)
    } else {
      const bleedDmg = triggerBleedOnCardPlay(attacker)
      if (bleedDmg > 0) {
        if (this.state.ruleset === 'origins') {
          processSpikeOnDamage(attacker, bleedDmg, enemiesAlive)
          for (const foe of enemiesAlive) {
            if (foe.hp === 0) this.handleUnitDeathHooks(foe, extraNotes)
          }
        }
        if (attacker.hp === 0) {
          this.handleUnitDeathHooks(attacker, extraNotes)
        }
      }
      this.checkBattleEnd()
    }

    // Fear: whenever this Axie plays a Card, shuffle 1 Confused into Draw Pile, then -1 Fear (also -20% Attack DMG)
    const hadFearOnPlay = getStatusStacks(attacker, 'fear') > 0
    if (hadFearOnPlay && attacker.hp > 0) {
      decayStatus(attacker, 'fear', 1)
      deck.drawPile.push({
        uid: this.nextUid('curse'),
        def: CONFUSED_CURSE_CARD,
        ownerAxieId: attacker.id,
      })
      deck.drawPile = shuffle(deck.drawPile, this.rng)
      extraNotes.push(`${attacker.name}'s Fear shuffled Confused into Draw Pile (-1 Fear)`)
    }

    // Hex: whenever this Axie plays a non-Attack Card, shuffle 1 Confused into Draw Pile
    if (
      this.state.ruleset === 'origins' &&
      card.def.damage === 0 &&
      attacker.hp > 0 &&
      getStatusStacks(attacker, 'hex') > 0
    ) {
      deck.drawPile.push({
        uid: this.nextUid('curse'),
        def: CONFUSED_CURSE_CARD,
        ownerAxieId: attacker.id,
      })
      deck.drawPile = shuffle(deck.drawPile, this.rng)
      extraNotes.push(`${attacker.name}'s Hex shuffled Confused into Draw Pile!`)
    }

    const requestedSummonSlot =
      targetId === 'slot:front' ? 'front' : targetId === 'slot:back' ? 'back' : undefined
    const effectiveTargetId = requestedSummonSlot ? undefined : targetId

    const resolvedTargets = resolveBoardTargets(
      this.state.ruleset,
      card.def,
      effectiveTargetId,
      alliesAlive,
      enemiesAlive,
      enemySummonsAlive,
      attacker,
    )

    // Rune onCardPlay hook (Origins only)
    const runeCtx: RuneCardContext = {
      ...this.makeHookContext(attacker, side, extraNotes),
      card: card.def,
      damageBonus: 0,
      damageMult: 1,
      shieldBonus: 0,
      shieldMult: 1,
      healBonus: 0,
      healMult: 1,
    }
    if (this.state.ruleset === 'origins') {
      dispatchRuneCardPlay(attacker, runeCtx)
    }

    // Charm onCardPlay hooks (Origins only — real combat hooks, zero double-counting)
    const charmCtx = {
      attacker,
      allies,
      enemies: this.getTeam(enemySide),
      alliedSummons: this.getSummons(side),
      card: card.def,
      damageBonus: 0,
      damageMult: 1,
      shieldBonus: 0,
      shieldMult: 1,
      healBonus: 0,
      healMult: 1,
      addStatus: runeCtx.addStatus,
      grantShield: runeCtx.grantShield,
      healUnit: (t: AxieUnit, amt: number) => {
        runeCtx.healUnit(t, amt)
      },
      dealPureDamage: (t: AxieUnit, amt: number) => {
        runeCtx.dealPureDamage(t, amt)
      },
      drawCards: runeCtx.drawCards,
      gainFragments: runeCtx.gainFragments,
      cleanseDebuffs: (t: AxieUnit, cnt: number) => {
        cleanseUnitDebuffs(t, cnt)
      },
      rng: this.rng,
    }
    if (this.state.ruleset === 'origins') {
      dispatchCharmsOnCardPlay(attacker, charmCtx)
      // Check if Mad Moon Mask / Mask of Frenzy pushed an ally to 10 Rage mid-turn!
      furyTransformedUnitIds.push(...this.checkTeamFuryTransformations(side, extraNotes))
    }

    // Stealth clears immediately on ANY card play
    if (getStatusStacks(attacker, 'stealth') > 0) {
      removeStatus(attacker, 'stealth')
    }

    // Two-Type Feather System & Multi-Hit / AoE Resolution
    const hitTargetMode: HitTargetMode =
      card.def.hitTargetMode ??
      (card.def.targetType === 'all_enemies'
        ? 'aoeAllEnemies'
        : /randomly\s+deal\s+\d+\s+hits?/i.test(card.def.description)
          ? 'randomEnemy'
          : 'single')
    const isLittleOwl =
      this.state.ruleset === 'origins' &&
      (!!card.def.littleOwlScaling || /^Little Owl$/i.test(card.def.name))
    const isFeatherFan =
      this.state.ruleset === 'origins' &&
      (!!card.def.consumeFeatherForHits || /^Feather Fan$/i.test(card.def.name))
    const isWingHorn =
      this.state.ruleset === 'origins' &&
      (!!card.def.wingHornDaggerTrigger || /^Wing Horn$/i.test(card.def.name))
    const isTriFeather = this.state.ruleset === 'origins' && /^Tri Feather$/i.test(card.def.name)
    const isKotaro = this.state.ruleset === 'origins' && /^Kotaro$/i.test(card.def.name)

    const hitsMatch =
      card.def.description.match(/(?:randomly\s+)?deal\s+(\d+)\s+hits?/i) ??
      card.def.description.match(/(\d+)\s*hits/i)
    let baseHits = Math.max(1, card.def.hits ?? (hitsMatch ? Math.max(1, Number(hitsMatch[1])) : 1))
    let actualHits = baseHits

    if (isLittleOwl) {
      baseHits = Math.max(2, card.def.hits ?? 2)
      const bonus = Math.min(5, Math.max(0, attacker.littleOwlBonusHits ?? 0))
      actualHits = Math.min(7, baseHits + bonus)
      attacker.littleOwlBonusHits = Math.min(5, bonus + 1)
      extraNotes.push(`🦉 Little Owl (${actualHits} hits · next +${attacker.littleOwlBonusHits})`)
    } else if (isFeatherFan) {
      baseHits = Math.max(3, card.def.hits ?? 3)
      const maxConsume = card.def.consumeFeatherForHits ?? 3
      const availFeather = getStatusStacks(attacker, 'feather')
      const consumedFeather = Math.min(maxConsume, availFeather)
      if (consumedFeather > 0) {
        decayStatus(attacker, 'feather', consumedFeather)
        extraNotes.push(`🪶 Feather Fan consumed ${consumedFeather} Feather → ${baseHits + consumedFeather} hits`)
      }
      actualHits = baseHits + consumedFeather
    }

    const isAoeOrMultihit =
      hitTargetMode === 'aoeAllEnemies' ||
      hitTargetMode === 'randomEnemy' ||
      card.def.targetType === 'all_enemies' ||
      actualHits > 1

    if (card.def.damage > 0 && this.state.ruleset === 'origins') {
      rampOrangeFeatherOnAlliedAttack(attacker, allies)
      onAlliedHitSummonHooks(this.getSummons(side))
    }

    let rawDamage = 0
    if (card.def.damage > 0) {
      const roundScaleBonus =
        card.def.roundScale || /^Tiny Dino$/i.test(card.def.name) ? this.state.turn * 8 : 0
      const perchBonus = extraEnergySpent * 25
      let powerBonus = 0
      for (const p of attacker.powers) {
        if (p.bonusDamage) powerBonus += p.bonusDamage
      }
      const furyBonus =
        this.state.ruleset === 'origins' &&
        isInFuryForm(attacker) &&
        card.def.furyBonusDamage
          ? card.def.furyBonusDamage
          : 0
      const initialDmgBonus =
        this.state.ruleset === 'origins' && isInitial
          ? /^Cactus$/i.test(card.def.name)
            ? 15
            : /^(Risky Beast|Serious)$/i.test(card.def.name)
              ? 30
              : 0
          : 0
      const archBonus = computeArchetypeBonusDamage(attacker, card.def, side, this.state)
      if (actualHits > 1) {
        const perHitBase = Math.max(1, Math.round(card.def.damage / Math.max(1, baseHits)))
        const orangePerHit = getStatusStacks(attacker, 'orange_feather')
        const nonFeatherArch = Math.max(0, archBonus - orangePerHit)
        const otherFlat =
          nonFeatherArch +
          roundScaleBonus +
          perchBonus +
          furyBonus +
          initialDmgBonus +
          runeCtx.damageBonus +
          charmCtx.damageBonus +
          powerBonus
        rawDamage =
          perHitBase +
          getRageAttackBonus(attacker) +
          orangePerHit +
          Math.round(otherFlat / Math.max(1, baseHits))
      } else {
        rawDamage =
          card.def.damage +
          getRageAttackBonus(attacker) +
          archBonus +
          roundScaleBonus +
          perchBonus +
          furyBonus +
          initialDmgBonus +
          runeCtx.damageBonus +
          charmCtx.damageBonus +
          powerBonus
      }
      if (getStatusStacks(attacker, 'dmg_boost') > 0) {
        rawDamage = Math.round(rawDamage * 1.15)
        decayStatus(attacker, 'dmg_boost', 1)
      }
      rawDamage = Math.round(rawDamage * getFuryDamageMultiplier(attacker))
      rawDamage = Math.round(rawDamage * runeCtx.damageMult * charmCtx.damageMult)
      if (getStatusStacks(attacker, 'weak') > 0) rawDamage = Math.round(rawDamage * 0.8)
      if (hadFearOnPlay) {
        rawDamage = Math.round(rawDamage * 0.8)
      }
    }

    // Spike Spray: pre-hit Shield + 30% Bloodspike AoE burst
    if (this.state.ruleset === 'origins' && (card.def.spikeSpray || /Spike Spray/i.test(card.def.name))) {
      const bsStacks = getStatusStacks(attacker, 'bloodspike')
      if (bsStacks > 0) {
        const sprayDmg = Math.max(1, Math.round(bsStacks * 0.3))
        for (const foe of this.getTeam(enemySide)) {
          if (foe.hp <= 0) continue
          const blk = Math.min(foe.shield, sprayDmg)
          foe.shield = Math.max(0, foe.shield - blk)
          const dealt = Math.max(0, sprayDmg - blk)
          foe.hp = Math.max(0, foe.hp - dealt)
          if (foe.hp === 0) this.handleUnitDeathHooks(foe, extraNotes)
        }
        extraNotes.push(`🌵 Spike Spray dealt ${sprayDmg} Bloodspike AoE DMG!`)
      }
    }

    if (card.def.nutScale || card.def.name.toLowerCase().includes('nut')) {
      this.state.nutBonus[side] += 15
    }

    const shieldBonus = runeCtx.shieldBonus + charmCtx.shieldBonus
    const shieldMult = runeCtx.shieldMult * charmCtx.shieldMult
    const healBonus = runeCtx.healBonus + charmCtx.healBonus
    const healMult = runeCtx.healMult * charmCtx.healMult
    const outcomes: TargetOutcome[] = []
    const hitSteps: HitStepOutcome[] = []
    const poisonAppliedTargetIds: string[] = []
    const secretsTriggered: SecretTriggeredOutcome[] = []
    let daggersAdded = 0
    const uniqueHitEnemyIds = new Set<string>()

    const getLivingEnemyPool = (isBackdoor: boolean): CombatTarget[] => {
      const liveEnemies = this.getTeam(enemySide).filter((u) => u.hp > 0)
      const liveSummons = this.getSummons(enemySide).filter((s) => s.hp > 0)
      if (this.state.ruleset === 'origins') {
        if (!isBackdoor) {
          const frontSummon = liveSummons.find((s) => s.slot === 'front' || s.taunt)
          if (frontSummon) return [{ kind: 'summon', unit: frontSummon }]
        }
        const nonStealth = liveEnemies.filter((u) => getStatusStacks(u, 'stealth') <= 0)
        const pool = nonStealth.length > 0 ? nonStealth : liveEnemies
        const taunted = pool.filter((u) => getStatusStacks(u, 'taunt') > 0)
        if (taunted.length > 0) {
          return taunted.map((unit) => ({ kind: 'axie' as const, unit }))
        }
        return pool.map((unit) => ({ kind: 'axie' as const, unit }))
      }
      return liveEnemies.map((unit) => ({ kind: 'axie' as const, unit }))
    }

    const executeSingleAttackHit = (
      entry: CombatTarget,
      hitIdx: number,
      allowDetect: boolean,
    ): HitStepOutcome => {
      if (entry.kind === 'summon') {
        const summonTarget = entry.unit
        let damageDealt = 0
        let shieldBlocked = 0
        if (rawDamage > 0 && summonTarget.hp > 0) {
          const hasHealingForce = this.getTeam(enemySide).some(
            (u) => u.hp > 0 && u.rune?.id === 'healing-force',
          )
          const sumDmg = hasHealingForce ? Math.round(rawDamage * 0.75) : rawDamage
          shieldBlocked = Math.min(summonTarget.shield, sumDmg)
          summonTarget.shield = Math.max(0, summonTarget.shield - shieldBlocked)
          damageDealt = Math.max(0, sumDmg - shieldBlocked)
          summonTarget.hp = Math.max(0, summonTarget.hp - damageDealt)
          if (summonTarget.hp === 0) {
            const sDeath = triggerSummonDeathHook(
              summonTarget,
              this.getTeam(enemySide),
              this.getTeam(side),
            )
            extraNotes.push(...sDeath.logs)
          }
        }
        uniqueHitEnemyIds.add(summonTarget.id)
        return {
          hitIndex: hitIdx,
          targetId: summonTarget.id,
          isSummon: true,
          damageDealt,
          shieldBlocked,
          ko: summonTarget.hp === 0,
          hpAfter: summonTarget.hp,
          shieldAfter: summonTarget.shield,
        }
      }

      const target = entry.unit
      const hpBeforeHit = target.hp
      let damageDealt = 0
      let shieldBlocked = 0

      // Attacker Rune onBeforeAttack hook (Origins only)
      let perTargetRaw = rawDamage
      let ignoreShield = 0
      if (perTargetRaw > 0 && target.hp > 0 && this.state.ruleset === 'origins') {
        const atkCtx: RuneAttackContext = {
          ...this.makeHookContext(attacker, side, extraNotes),
          card: card.def,
          target,
          damageBonus: 0,
          damageMult: 1,
          ignoreShield: 0,
        }
        dispatchRuneBeforeAttack(attacker, atkCtx)
        perTargetRaw = Math.max(
          0,
          Math.round((perTargetRaw + atkCtx.damageBonus) * atkCtx.damageMult),
        )
        ignoreShield = atkCtx.ignoreShield
      }

      // Detect: N strips up to N Secrets from target BEFORE damage & Secret triggers resolve
      if (allowDetect) {
        const descDetectMatch = card.def.description.match(/Detect:?\s*(\d+)/i)
        const isInitialOnlyDetect = /Initial:\s*Detect/i.test(card.def.description)
        const detectCount =
          card.def.detect ??
          (descDetectMatch && (!isInitialOnlyDetect || isInitial) ? Number(descDetectMatch[1]) : 0)
        if (detectCount > 0 && target.secrets.length > 0 && target.team !== side) {
          const stripped = Math.min(detectCount, target.secrets.length)
          target.secrets.splice(0, stripped)
          extraNotes.push(`🔍 Detected & stripped ${stripped} Secret(s) from ${target.name}`)
        }
      }

      const bubbleAtkBonus =
        this.state.ruleset === 'origins' && perTargetRaw > 0
          ? getBubbleBonusAttackDamage(attacker, target, isAoeOrMultihit)
          : 0
      const gilaBonus =
        this.state.ruleset === 'origins' &&
        perTargetRaw > 0 &&
        (card.def.poisonScale || /^Gila$/i.test(card.def.name))
          ? getStatusStacks(target, 'poison') * (card.def.poisonScale ?? 5)
          : 0
      let deathMarkBonus = 0
      if (
        this.state.ruleset === 'origins' &&
        perTargetRaw > 0 &&
        getStatusStacks(target, 'death_mark') > 0
      ) {
        if (getStatusStacks(target, 'silence_whisper') > 0) {
          decayStatus(target, 'silence_whisper', 1)
          extraNotes.push(`${target.name}'s Silence Whisper negated Death Mark!`)
        } else {
          deathMarkBonus = 13 * actualEnergySpent
        }
      }
      const effectiveRaw =
        this.state.ruleset === 'classic' && perTargetRaw > 0
          ? Math.round(perTargetRaw * getClassicClassAdvantage(attacker.axieClass, target.axieClass))
          : perTargetRaw > 0
            ? perTargetRaw + getRageIncomingPenalty(target) + bubbleAtkBonus + deathMarkBonus + gilaBonus
            : 0

      let hitDamageReduction = 1
      let lethalPrevented = false
      if (effectiveRaw > 0 && target.hp > 0) {
        if (target.secrets.length > 0) {
          const trap = target.secrets.shift()!
          if (trap.shieldOnHit > 0) target.shield += trap.shieldOnHit
          if (trap.reflectDamage > 0 && attacker.hp > 0) {
            const blk = Math.min(attacker.shield, trap.reflectDamage)
            attacker.shield = Math.max(0, attacker.shield - blk)
            attacker.hp = Math.max(0, attacker.hp - (trap.reflectDamage - blk))
          }
          if (trap.applyWeak && attacker.hp > 0) {
            addUnitStatus(attacker, { id: 'weak', name: 'Weak', stacks: trap.applyWeak, kind: 'debuff' })
          }
          secretsTriggered.push({
            ownerId: target.id,
            secretName: trap.name,
            reflectDamage: trap.reflectDamage,
            shieldGained: trap.shieldOnHit,
          })
        }

        if (this.state.ruleset === 'origins' && target.rune) {
          const hitCtx: RuneHitContext = {
            ...this.makeHookContext(target, enemySide, extraNotes),
            attacker,
            incomingDamage: effectiveRaw,
            damageReductionMult: 1,
            reflectedDamage: 0,
            lethalPrevented: false,
          }
          dispatchRuneOnHit(target, hitCtx)
          hitDamageReduction = hitCtx.damageReductionMult
          lethalPrevented = !!hitCtx.lethalPrevented
          if (hitCtx.reflectedDamage > 0 && attacker.hp > 0) {
            attacker.hp = Math.max(0, attacker.hp - hitCtx.reflectedDamage)
          }
        }
      }

      if (effectiveRaw > 0 && target.hp > 0) {
        let incoming = Math.round(effectiveRaw * hitDamageReduction)
        if (getStatusStacks(target, 'vulnerable') > 0) {
          incoming = Math.round(incoming * 1.2)
        }
        if (this.state.ruleset === 'origins' && getStatusStacks(target, 'bubble') > 0) {
          incoming = Math.max(0, incoming - getBubbleIncomingReduction(target))
        }
        const effectiveShield = Math.max(0, target.shield - ignoreShield)
        shieldBlocked = Math.min(effectiveShield, incoming)
        target.shield = Math.max(0, target.shield - shieldBlocked)
        damageDealt = Math.max(0, incoming - shieldBlocked)
        if (lethalPrevented) {
          target.hp = Math.max(1, target.hp - damageDealt)
        } else {
          target.hp = Math.max(0, target.hp - damageDealt)
        }
        if (damageDealt > 0 || shieldBlocked > 0) {
          decayStatus(target, 'sleep', 99)
          if (getStatusStacks(target, 'meditate') > 0) {
            removeStatus(target, 'meditate')
            addUnitStatus(target, { id: 'rage', name: 'Rage', stacks: 3, kind: 'buff' })
            extraNotes.push(`${target.name} woke from Meditate (+3 Rage)`)
          }
          if (this.state.ruleset === 'origins') {
            const spikeRes = processSpikeOnDamage(
              target,
              damageDealt + shieldBlocked,
              this.getTeam(side),
            )
            if (spikeRes.triggers > 0) {
              extraNotes.push(
                `🌵 ${target.name}'s Spike triggered x${spikeRes.triggers} (+${spikeRes.bloodspikeAdded} Bloodspike, ${spikeRes.triggers * 5} DMG)`,
              )
            }
          }
        }

        if (this.state.ruleset === 'origins') {
          const afterCtx: RuneAfterAttackContext = {
            ...this.makeHookContext(attacker, side, extraNotes),
            card: card.def,
            target,
            damageDealt,
            shieldBlocked,
            ko: target.hp === 0,
          }
          dispatchRuneAfterAttack(attacker, afterCtx)
          dispatchCharmsOnHitTarget(attacker, { ...charmCtx, target })
        }

        if (target.hp === 0 && this.state.ruleset === 'origins') {
          this.handleUnitDeathHooks(target, extraNotes)
        }
      }

      if (target.team !== side) {
        uniqueHitEnemyIds.add(target.id)
      }

      // Wing Horn: whenever this card kills a target or hits a target with < 50% HP, add 1 Feather Dagger to Hand
      let generatedDagger = false
      if (isWingHorn && (target.hp === 0 || hpBeforeHit < target.maxHp * 0.5)) {
        if (deck.hand.length < MAX_HAND_SIZE) {
          deck.hand.push({
            uid: this.nextUid('dagger'),
            def: FEATHER_DAGGER_CARD,
            ownerAxieId: attacker.id,
          })
          daggersAdded += 1
          generatedDagger = true
          extraNotes.push(`🪶 Wing Horn added Feather Dagger (${target.hp === 0 ? 'KO' : '<50% HP'})`)
        }
      }

      return {
        hitIndex: hitIdx,
        targetId: target.id,
        damageDealt,
        shieldBlocked,
        ko: target.hp === 0,
        hpAfter: target.hp,
        shieldAfter: target.shield,
        ...(generatedDagger ? { generatedDagger: true } : {}),
      }
    }

    if (rawDamage > 0 && (actualHits > 1 || hitTargetMode === 'randomEnemy')) {
      const outcomeMap = new Map<string, TargetOutcome>()
      const hitAxieTargets = new Map<string, AxieUnit>()
      const recordStep = (entry: CombatTarget, step: HitStepOutcome) => {
        hitSteps.push(step)
        const existing = outcomeMap.get(entry.unit.id)
        if (existing) {
          existing.damageDealt += step.damageDealt
          existing.shieldBlocked += step.shieldBlocked
          existing.ko = entry.unit.hp === 0
        } else {
          outcomeMap.set(entry.unit.id, {
            unit: entry.unit,
            ...(entry.kind === 'summon' ? { isSummon: true } : {}),
            damageDealt: step.damageDealt,
            shieldBlocked: step.shieldBlocked,
            healed: 0,
            shieldGained: 0,
            ko: entry.unit.hp === 0,
          })
        }
        if (entry.kind === 'axie') {
          hitAxieTargets.set(entry.unit.id, entry.unit)
        }
      }

      let currentSingleTarget: CombatTarget | undefined = resolvedTargets[0]
      for (let hitIdx = 0; hitIdx < actualHits; hitIdx++) {
        if (hitTargetMode === 'aoeAllEnemies') {
          const liveTargets = resolvedTargets.filter((e) => e.unit.hp > 0)
          if (liveTargets.length === 0) break
          for (const entry of liveTargets) {
            recordStep(entry, executeSingleAttackHit(entry, hitIdx, hitIdx === 0))
          }
        } else if (hitTargetMode === 'randomEnemy') {
          const pool = getLivingEnemyPool(false)
          if (pool.length === 0) break
          const picked = pool[Math.floor(this.rng() * pool.length)]
          recordStep(picked, executeSingleAttackHit(picked, hitIdx, hitIdx === 0))
        } else {
          if (!currentSingleTarget || currentSingleTarget.unit.hp <= 0) {
            const pool = getLivingEnemyPool(card.def.targetType === 'enemy_backdoor')
            if (pool.length === 0) break
            currentSingleTarget = pool[Math.floor(this.rng() * pool.length)]
          }
          recordStep(
            currentSingleTarget,
            executeSingleAttackHit(currentSingleTarget, hitIdx, hitIdx === 0),
          )
        }
      }

      // Apply card shield / self-buff / target debuffs / power once per multi-hit cast
      if (card.def.shield > 0 && attacker.hp > 0) {
        let gain = Math.round((card.def.shield + shieldBonus) * shieldMult)
        const cocoonStacks = getStatusStacks(attacker, 'cocoon')
        if (cocoonStacks > 0) gain += cocoonStacks * 4
        if (getStatusStacks(attacker, 'shield_boost') > 0) {
          gain = Math.round(gain * 1.15)
          decayStatus(attacker, 'shield_boost', 1)
        }
        if (getStatusStacks(attacker, 'fragile') > 0) gain = Math.round(gain * 0.6)
        if (this.state.ruleset === 'origins' && getStatusStacks(attacker, 'weak') > 0) {
          gain = Math.round(gain * 0.8)
        }
        attacker.shield += gain
        const selfOut = outcomeMap.get(attacker.id)
        if (selfOut) selfOut.shieldGained += gain
      }

      if (card.def.cleanse && attacker.hp > 0) {
        cleanseUnitDebuffs(attacker, card.def.cleanse)
      }

      if (this.applySpearBuff(attacker, card, side, allies, extraNotes)) {
        // Spear scaling handled via unified helper
      } else if (isTriFeather && uniqueHitEnemyIds.size > 0) {
        for (const ally of allies) {
          if (ally.hp <= 0) continue
          addUnitStatus(ally, {
            id: 'feather',
            name: 'Feather',
            stacks: uniqueHitEnemyIds.size,
            kind: 'buff',
          })
          this.checkFeatherDescendForUnit(ally, side, extraNotes)
        }
        extraNotes.push(`🪶 Tri Feather granted +${uniqueHitEnemyIds.size} Feather to allies`)
      } else if (card.def.statusApply) {
        const st = card.def.statusApply
        if (st.target === 'self') {
          if (attacker.hp > 0) {
            addUnitStatus(attacker, { id: st.id, name: st.name, stacks: st.stacks, kind: st.kind })
            if (st.id === 'rage') {
              furyTransformedUnitIds.push(
                ...this.checkTeamFuryTransformations(attacker.team, extraNotes),
              )
            }
            if (st.id === 'feather') {
              this.checkFeatherDescendForUnit(attacker, attacker.team, extraNotes)
            }
          }
        } else {
          for (const tgt of hitAxieTargets.values()) {
            if (tgt.hp <= 0) continue
            const appliedRes = addUnitStatus(tgt, {
              id: st.id,
              name: st.name,
              stacks: st.stacks,
              kind: st.kind,
            })
            if (st.id === 'poison' && appliedRes.applied) {
              poisonAppliedTargetIds.push(tgt.id)
            }
          }
        }
      }

      if (isKotaro && uniqueHitEnemyIds.size > 0 && !isInFuryForm(attacker)) {
        const bRes = this.addEnergyFragments(side, uniqueHitEnemyIds.size, extraNotes)
        if (bRes.burstTriggered) {
          const prevBurst = this.pendingBurstResult as {
            triggered: boolean
            level: number
            drewCard: boolean
          } | null
          this.pendingBurstResult = {
            triggered: true,
            level: bRes.newLevel,
            drewCard: (prevBurst?.drewCard ?? false) || bRes.drewBonusCard,
          }
        }
        extraNotes.push(`⚡ Kotaro gained +${uniqueHitEnemyIds.size} Fragment(s)`)
      }

      if (card.def.powerEffect && attacker.hp > 0) {
        attacker.powers.push({
          ...card.def.powerEffect,
          description: card.def.description,
        })
      }

      outcomes.push(...outcomeMap.values())
    } else {
      for (let tIdx = 0; tIdx < resolvedTargets.length; tIdx++) {
        const entry = resolvedTargets[tIdx]
        if (entry.kind === 'summon') {
          const step = executeSingleAttackHit(entry, tIdx, true)
          if (rawDamage > 0) hitSteps.push(step)
          outcomes.push({
            unit: entry.unit,
            isSummon: true,
            damageDealt: step.damageDealt,
            shieldBlocked: step.shieldBlocked,
            healed: 0,
            shieldGained: 0,
            ko: entry.unit.hp === 0,
          })
          continue
        }

        const target = entry.unit
        let damageDealt = 0
        let pureDamageDealt = 0
        let shieldBlocked = 0
        let healed = 0
        let shieldGained = 0

        if (rawDamage > 0 && target.hp > 0) {
          const step = executeSingleAttackHit(entry, tIdx, true)
          damageDealt = step.damageDealt
          shieldBlocked = step.shieldBlocked
          hitSteps.push(step)
        }

        let effectiveShieldOnTarget = 0
        let effectiveHealOnTarget = 0
        if (card.def.shield > 0 && target.hp > 0) {
          let gain = Math.round((card.def.shield + shieldBonus) * shieldMult)
          const cocoonStacks = getStatusStacks(target, 'cocoon')
          if (cocoonStacks > 0) {
            gain += cocoonStacks * 4
          }
          if (getStatusStacks(target, 'shield_boost') > 0) {
            gain = Math.round(gain * 1.15)
            decayStatus(target, 'shield_boost', 1)
          }
          if (getStatusStacks(target, 'fragile') > 0) {
            gain = Math.round(gain * 0.6)
          }
          if (this.state.ruleset === 'origins' && getStatusStacks(attacker, 'weak') > 0) {
            gain = Math.round(gain * 0.8)
          }
          target.shield += gain
          shieldGained = gain
          effectiveShieldOnTarget = gain
        }

        if (card.def.heal > 0 && target.hp > 0 && !(this.state.ruleset === 'origins' && card.def.summon)) {
          const healAmt = Math.round((card.def.heal + healBonus) * healMult)
          effectiveHealOnTarget = healAmt
          const isEnemyTarget = target.team !== side
          const isSilenceWhisper =
            card.def.id === 'plant-mouth-10' || /^Silence Whisper$/i.test(card.def.name)
          if (
            isEnemyTarget &&
            (card.def.reverseHealOnEnemy ||
              isSilenceWhisper ||
              /Reverse Heal/i.test(card.def.description))
          ) {
            const rev = this.applyReverseHeal(attacker, target, healAmt, side, extraNotes)
            damageDealt += rev.pureDamageDealt
            pureDamageDealt += rev.pureDamageDealt
            reverseHealSplash.push(...rev.splashHits)
            if (rev.pureDamageDealt > 0 && this.state.ruleset === 'origins') {
              processSpikeOnDamage(target, rev.pureDamageDealt, alliesAlive)
            }
            extraNotes.push(`Reverse Healed ${target.name} for ${rev.pureDamageDealt} Pure DMG`)
            if (isSilenceWhisper && isInitial) {
              const liveOpp = this.getTeam(enemySide).filter((u) => u.hp > 0)
              if (liveOpp.length > 0) {
                const sleepVictim = liveOpp[Math.floor(this.rng() * liveOpp.length)]
                const slRes = addUnitStatus(sleepVictim, {
                  id: 'sleep',
                  name: 'Sleep',
                  stacks: 2,
                  kind: 'debuff',
                })
                if (slRes.blockedByCuckoo) {
                  extraNotes.push(`🐦 ${sleepVictim.name}'s Cuckoo blocked Sleep!`)
                } else if (slRes.applied) {
                  extraNotes.push(`💤 Initial Silence Whisper applied 2 Sleep to ${sleepVictim.name}`)
                }
              }
            }
          } else if (getStatusStacks(target, 'heal_block') > 0) {
            healed = 0
          } else {
            const res = this.applyHealWithHooks(attacker, target, healAmt, side, { logs: extraNotes })
            healed = res.healed
            shieldGained += res.shieldFromExcess
            if (isSilenceWhisper) {
              addUnitStatus(target, {
                id: 'silence_whisper',
                name: 'Silence Whisper',
                stacks: 4,
                kind: 'buff',
              })
              extraNotes.push(`🤫 Applied 4 Silence Whisper to ${target.name}`)
            }
          }
        }

        if (card.def.cleanse && target.hp > 0) {
          cleanseUnitDebuffs(target, card.def.cleanse)
        }

        const isAlliedAxiesBuff =
          this.state.ruleset === 'origins' &&
          /\bto\s+allied\s+Axies\b/i.test(card.def.description)

        if (this.applySpearBuff(attacker, card, side, allies, extraNotes)) {
          // Spear scaling handled via unified helper
        } else {
          const statusesToApply = card.def.statusApply ? [card.def.statusApply] : []
          for (const st of statusesToApply) {
            if (st.target === 'self' && tIdx > 0) continue
            if (st.target === 'self' && isAlliedAxiesBuff) {
              for (const ally of allies) {
                if (ally.hp <= 0) continue
                addUnitStatus(ally, { id: st.id, name: st.name, stacks: st.stacks, kind: st.kind })
                if (st.id === 'rage') {
                  furyTransformedUnitIds.push(
                    ...this.checkTeamFuryTransformations(ally.team, extraNotes),
                  )
                }
                if (st.id === 'feather') {
                  this.checkFeatherDescendForUnit(ally, ally.team, extraNotes)
                }
              }
              continue
            }

            const statusTarget = st.target === 'self' ? attacker : target
            // Initial-only self/target debuffs (Cactus Taunt, Risky Beast Bleed, Serious Sleep, Rosa Sleep)
            if (/^(Cactus|Risky Beast|Serious|Rosa)$/i.test(card.def.name) && !isInitial) {
              continue
            }
            const resolvedTarget =
              /^(Risky Beast|Serious)$/i.test(card.def.name) ? attacker : statusTarget
            if (resolvedTarget.hp > 0) {
              const appliedRes = addUnitStatus(resolvedTarget, {
                id: st.id,
                name: st.name,
                stacks: st.stacks,
                kind: st.kind,
              })
              if (st.id === 'poison' && appliedRes.applied) {
                poisonAppliedTargetIds.push(resolvedTarget.id)
              }
              if (st.id === 'rage') {
                furyTransformedUnitIds.push(
                  ...this.checkTeamFuryTransformations(resolvedTarget.team, extraNotes),
                )
              }
              if (st.id === 'feather') {
                this.checkFeatherDescendForUnit(resolvedTarget, resolvedTarget.team, extraNotes)
              }
            }
          }
        }

        // Bulwark grant (+1 Bulwark on Turnip, Snake Jar, Unko, Lump, etc.)
        if (this.state.ruleset === 'origins' && card.def.bulwarkGrant && card.def.bulwarkGrant > 0) {
          const bulwarkTarget = card.def.targetType === 'self' ? attacker : target.team === side ? target : attacker
          if (bulwarkTarget.hp > 0 && (tIdx === 0 || card.def.targetType === 'all_allies')) {
            addUnitStatus(bulwarkTarget, {
              id: 'bulwark',
              name: 'Bulwark',
              stacks: card.def.bulwarkGrant,
              kind: 'buff',
            })
            extraNotes.push(`🛡️ +${card.def.bulwarkGrant} Bulwark on ${bulwarkTarget.name}`)
          }
        }

        // Turnip Rocket buff ({ turns, dmg: Math.round((effectiveShield + effectiveHeal) / 2) })
        if (
          this.state.ruleset === 'origins' &&
          (card.def.turnipRocketTurns || /^Turnip$/i.test(card.def.name)) &&
          target.hp > 0
        ) {
          const turns = card.def.turnipRocketTurns ?? (card.def.stage === 2 ? 5 : 4)
          const rocketDmg = Math.max(1, Math.round((effectiveShieldOnTarget + effectiveHealOnTarget) / 2))
          target.turnipRocket = { turns, dmg: rocketDmg }
          removeStatus(target, 'turnip_rocket')
          addUnitStatus(target, {
            id: 'turnip_rocket',
            name: 'Turnip Rocket',
            stacks: turns,
            kind: 'buff',
          })
          extraNotes.push(`🚀 Applied Turnip Rocket (${turns}t · ${rocketDmg} DMG) to ${target.name}`)
        }

        // Initial Bulwark / Swallow / Garish Worm modifiers
        if (this.state.ruleset === 'origins') {
          if (/^(Pincer|Red Ear|Mint)$/i.test(card.def.name) && !isInitial) {
            if (getStatusStacks(attacker, 'bulwark') > 0) {
              decayStatus(attacker, 'bulwark', 1)
              extraNotes.push(`${card.def.name} (not Initial): -1 Bulwark`)
            }
          }
          if (/^(Garish Worm|Swallow)$/i.test(card.def.name) && isInitial) {
            const enemyDeck = this.getDeck(enemySide)
            if (enemyDeck.hand.length > 0) {
              const pickIdx = Math.floor(this.rng() * enemyDeck.hand.length)
              const [removed] = enemyDeck.hand.splice(pickIdx, 1)
              if (removed) {
                enemyDeck.discardPile.push(removed)
                extraNotes.push(`Initial ${card.def.name}: discarded enemy's ${removed.def.name}`)
              }
            }
          }
        }

        if (card.def.secretEffect && target.hp > 0) {
          target.secrets.push({
            id: this.nextUid('secret'),
            ...card.def.secretEffect,
          })
        }

        if (card.def.powerEffect && attacker.hp > 0) {
          attacker.powers.push({
            ...card.def.powerEffect,
            description: card.def.description,
          })
        }

        outcomes.push({
          unit: target,
          damageDealt,
          ...(pureDamageDealt > 0 ? { pureDamageDealt } : {}),
          shieldBlocked,
          healed,
          shieldGained,
          ko: target.hp === 0,
        })
      }
    }

    // Official Origins Feather Descend check: once per turn at 10+ Base Feather -> consume 4, add 3 Feather Daggers
    if (this.state.ruleset === 'origins') {
      for (const a of allies) {
        if (a.hp > 0) this.checkFeatherDescendForUnit(a, side, extraNotes)
      }
    }

    // Official Origins Bubble Bomb detonation: after playing an Attack card with Bubble Bomb > 0
    if (
      this.state.ruleset === 'origins' &&
      card.def.damage > 0 &&
      attacker.hp > 0 &&
      getStatusStacks(attacker, 'bubble_bomb') > 0
    ) {
      const oppTeam = this.getTeam(enemySide)
      const det = detonateBubbleBombs(attacker, oppTeam)
      if (det.bombsConsumed > 0) {
        bubbleBombUnitIds.push(attacker.id)
        extraNotes.push(
          `🫧 Detonated ${det.bombsConsumed} Bubble Bomb${det.bombsConsumed > 1 ? 's' : ''} (${det.dmgPerEnemy} AoE DMG each)!`,
        )
        for (const hit of det.damagedEnemies) {
          if (hit.dealt > 0) {
            processSpikeOnDamage(hit.unit, hit.dealt, alliesAlive)
          }
          if (hit.unit.hp === 0) {
            this.handleUnitDeathHooks(hit.unit, extraNotes)
          }
        }
      }
    }

    if (rawDamage > 0 && attacker.hp > 0) {
      const selfHeal = card.def.heal > 0 ? Math.round((card.def.heal + healBonus) * healMult) : 0
      if (selfHeal > 0) {
        const hRes = this.applyHealWithHooks(attacker, attacker, selfHeal, side, { logs: extraNotes })
        if (hRes.healed > 0 && !outcomes.some((o) => o.unit.id === attacker.id)) {
          outcomes.push({
            unit: attacker,
            damageDealt: 0,
            shieldBlocked: 0,
            healed: hRes.healed,
            shieldGained: hRes.shieldFromExcess,
            ko: false,
          })
        }
      }
    }

    // Remove KO'd summons
    this.state.playerSummons = this.state.playerSummons.filter((s) => s.hp > 0)
    this.state.enemySummons = this.state.enemySummons.filter((s) => s.hp > 0)

    let summoned: SummonUnit | undefined
    if (card.def.summon && this.state.ruleset === 'origins') {
      const summonHpOverride =
        card.def.summon.id === 'mushroom' && card.def.heal > 0
          ? Math.round((card.def.heal + healBonus) * healMult)
          : undefined
      summoned = this.spawnSummon(
        side,
        card.def.summon.id,
        requestedSummonSlot ?? card.def.summon.slot,
        summonHpOverride,
      )
    }

    if (card.def.generateFeatherDaggers) {
      for (let i = 0; i < card.def.generateFeatherDaggers; i++) {
        if (deck.hand.length < MAX_HAND_SIZE) {
          deck.hand.push({
            uid: this.nextUid('dagger'),
            def: FEATHER_DAGGER_CARD,
            ownerAxieId: attacker.id,
          })
        }
      }
    }
    if (card.def.drawCards) {
      this.drawCards(deck, card.def.drawCards, side)
    }
    const descPurifyMatch = card.def.description.match(/Purify:\s*(\d+)/i)
    const purifyCount = card.def.purify ?? (descPurifyMatch ? Number(descPurifyMatch[1]) : 0)
    if (purifyCount > 0 && this.state.ruleset === 'origins') {
      this.purifyCurses(side, purifyCount, extraNotes)
    }
    if (card.def.gainEnergy) {
      this.setEnergy(side, this.getEnergy(side) + card.def.gainEnergy)
    }

    if (card.def.generateToolCard) {
      const toolDef =
        card.def.generateToolCard === 'pure-water'
          ? PURE_WATER_CARD
          : card.def.generateToolCard === 'strawberry'
            ? STRAWBERRY_CARD
            : card.def.generateToolCard === 'forest-breath'
              ? FOREST_BREATH_CARD
              : card.def.generateToolCard === 'lumber-shield'
                ? LUMBER_SHIELD_CARD
                : card.def.generateToolCard === 'revenge'
                  ? REVENGE_CARD
                  : card.def.generateToolCard === 'energy-shard'
                    ? ENERGY_SHARD_CARD
                    : FEATHER_DAGGER_CARD
      const inst: CardInstance = {
        uid: this.nextUid('tool'),
        def: toolDef,
        ownerAxieId: attacker.id,
      }
      if (deck.hand.length < MAX_HAND_SIZE) deck.hand.push(inst)
      else deck.discardPile.push(inst)
    }

    if (card.def.addCurseToEnemy) {
      const enemyDeck = this.getDeck(enemySide)
      const curseDef =
        card.def.addCurseKind === 'jinx'
          ? JINX_CURSE_CARD
          : card.def.addCurseKind === 'daze'
            ? DAZE_CURSE_CARD
            : card.def.addCurseKind === 'void'
              ? VOID_CURSE_CARD
              : card.def.addCurseKind === 'confused'
                ? CONFUSED_CURSE_CARD
                : card.def.addCurseKind === 'burn'
                  ? BURN_CURSE_CARD
                  : card.def.addCurseKind === 'blackmail'
                    ? BLACKMAIL_CURSE_CARD
                    : GOO_CURSE_CARD
      const curseInst: CardInstance = {
        uid: this.nextUid('curse'),
        def: curseDef,
        ownerAxieId: null,
      }
      if (card.def.addCurseDest === 'draw') {
        enemyDeck.drawPile.push(curseInst)
        enemyDeck.drawPile = shuffle(enemyDeck.drawPile, this.rng)
        extraNotes.push(`shuffled ${curseDef.name} into Enemy Draw Pile`)
      } else {
        enemyDeck.discardPile.push(curseInst)
        extraNotes.push(`added ${curseDef.name} to Enemy Discard Pile`)
      }
    }

    if (card.def.discardEnemyHand && card.def.discardEnemyHand > 0) {
      const enemyDeck = this.getDeck(enemySide)
      for (let i = 0; i < card.def.discardEnemyHand && enemyDeck.hand.length > 0; i++) {
        const pickIdx = Math.floor(this.rng() * enemyDeck.hand.length)
        const [removed] = enemyDeck.hand.splice(pickIdx, 1)
        if (removed) {
          enemyDeck.discardPile.push(removed)
          extraNotes.push(`discarded enemy's ${removed.def.name}`)
        }
      }
    }

    if (card.def.destroyEnemyFragments && card.def.destroyEnemyFragments > 0) {
      const lost = this.destroyEnergyFragments(enemySide, card.def.destroyEnemyFragments)
      if (lost > 0) extraNotes.push(`destroyed ${lost} Enemy Fragment`)
    }

    let stealBurstResult: { burstTriggered: boolean; newLevel: number; drewBonusCard: boolean } = {
      burstTriggered: false,
      newLevel: this.getBurst(side).level,
      drewBonusCard: false,
    }
    if (card.def.stealFragments && card.def.stealFragments > 0) {
      const stolen = this.destroyEnergyFragments(enemySide, card.def.stealFragments)
      if (stolen > 0) {
        stealBurstResult = this.addEnergyFragments(side, stolen, extraNotes)
        extraNotes.push(`stole ${stolen} Enemy Fragment`)
      }
    }

    if (card.def.consumeFragments && this.state.ruleset === 'origins') {
      const spec = card.def.consumeFragments
      const consumed = this.consumeEnergyFragments(side, spec.max)
      if (consumed > 0) {
        if (spec.healPerFragment && spec.healPerFragment > 0) {
          const healTarget =
            resolvedTargets.find((t) => t.kind === 'axie' && t.unit.team === side)?.unit ?? attacker
          if (healTarget && 'statuses' in healTarget && 'axieClass' in healTarget) {
            const hRes = applyOriginsHeal(healTarget, consumed * spec.healPerFragment)
            if (hRes.healed > 0) extraNotes.push(`consumed ${consumed} Frags → +${hRes.healed} HP`)
          }
        }
        if (spec.bonusEnergyAtMax && consumed >= spec.max) {
          this.setEnergy(side, this.getEnergy(side) + spec.bonusEnergyAtMax)
          extraNotes.push(`+${spec.bonusEnergyAtMax} Energy`)
        }
      }
    }

    if (card.def.dispelStacks && card.def.dispelStacks > 0) {
      const enemyTarget = resolvedTargets.find((t) => t.kind === 'axie' && t.unit.team === enemySide)
      if (enemyTarget && enemyTarget.kind === 'axie') {
        const removed = dispelUnitBuffs(enemyTarget.unit, card.def.dispelStacks)
        if (removed > 0) {
          extraNotes.push(`Dispelled ${removed} buff stack(s) on ${enemyTarget.unit.name}`)
        }
      }
    }

    if (card.def.copyCardToHand && deck.hand.length < MAX_HAND_SIZE) {
      const candidates = [...deck.drawPile, ...deck.discardPile, ...deck.hand].filter(
        (c) => c.ownerAxieId === attacker.id && c.uid !== card.uid && !c.def.tags.includes('Curse'),
      )
      const picked = candidates[0]
      if (picked) {
        deck.hand.push({
          uid: this.nextUid('copy'),
          def: { ...picked.def },
          ownerAxieId: attacker.id,
        })
        extraNotes.push(`copied ${picked.def.name} to Hand`)
      }
    }

    // Official Origins Post-Play Card Destination:
    // - Goo: spend 1 Energy Fragment to Exile cleanly, else send to Discard Pile
    // - Exile / Power: leaves deck cycle cleanly (does NOT increment Banish Pile)
    // - Banish: moves to Banish Pile (scales Topaz / Last Gift)
    if (card.def.id === 'curse-goo' && this.state.ruleset === 'origins') {
      const spentFrag = this.consumeEnergyFragments(side, 1)
      if (spentFrag > 0) {
        extraNotes.push('spent 1 Fragment to Exile Goo')
      } else {
        deck.discardPile.push(card)
        extraNotes.push('no Fragment available — Goo moved to Discard')
      }
    } else if (card.def.tags.includes('Exile') || card.def.tags.includes('Power')) {
      // Exiled / Power cards leave deck cycle cleanly
    } else if (card.def.tags.includes('Banish')) {
      deck.banishPile.push(card)
    } else {
      deck.discardPile.push(card)
    }

    if (this.state.ruleset === 'origins' && card.def.cardInteraction) {
      const pending = this.buildPendingChoice(side, card.def.name, card.def.cardInteraction)
      if (pending) {
        this.state.pendingChoice = pending
        extraNotes.push(`opened ${pending.prompt}`)
      }
    }

    // Official Origins Energy Fragments & Escalating Energy Burst (Origins only)
    // Only Axies ALREADY in Fury Form before playing the card are blocked from generating Energy Fragments.
    // Confused Curse deals end-of-turn DMG only — it never steals Energy Fragments.
    const hookBurst = this.consumePendingBurstResult()
    let energyBurstTriggered = stealBurstResult.burstTriggered || !!hookBurst?.triggered
    let energyBurstLevel = stealBurstResult.burstTriggered
      ? stealBurstResult.newLevel
      : hookBurst?.triggered
        ? hookBurst.level
        : 0
    let energyBurstDrewCard = stealBurstResult.drewBonusCard || !!hookBurst?.drewCard
    if (this.state.ruleset === 'origins' && !isInFuryForm(attacker)) {
      const explicitBonus =
        (isKotaro ? 0 : (card.def.burstFragments ?? 0)) + (card.def.gainFragments ?? 0)
      const rawGain = actualEnergySpent + explicitBonus
      if (rawGain > 0) {
        const bRes = this.addEnergyFragments(side, rawGain, extraNotes)
        if (bRes.burstTriggered) {
          energyBurstTriggered = true
          energyBurstLevel = bRes.newLevel
          energyBurstDrewCard = energyBurstDrewCard || bRes.drewBonusCard
        }
      }
    }

    this.checkBattleEnd()

    const totalDmg = outcomes.reduce((acc, o) => acc + o.damageDealt, 0)
    const summonNote = summoned ? ` [Summoned ${summoned.name}]` : ''
    const noteSuffix = extraNotes.length > 0 ? ` · ${extraNotes.join(', ')}` : ''
    const summary = `${attacker.name} played ${card.def.name}${totalDmg > 0 ? ` (${totalDmg} dmg)` : ''}${summonNote}${noteSuffix}`

    return {
      attacker,
      targets: outcomes,
      ...(hitSteps.length > 0 ? { hitSteps } : {}),
      effectiveHits: actualHits,
      ...(daggersAdded > 0 ? { daggersAdded } : {}),
      ...(poisonAppliedTargetIds.length > 0 ? { poisonAppliedTargetIds } : {}),
      ...(reverseHealSplash.length > 0 ? { reverseHealSplash } : {}),
      secretsTriggered,
      card,
      vfxId: card.def.vfxId,
      energyBurstTriggered,
      energyBurstLevel,
      energyBurstDrewCard,
      furyTransformedUnitIds,
      bubbleBombUnitIds,
      summoned,
      summary,
    }
  }

  private buildPendingChoice(
    side: TeamSide,
    sourceCardName: string,
    spec: CardInteractionSpec,
  ): PendingChoice | null {
    const deck = this.getDeck(side)
    const enemySide: TeamSide = side === 'player' ? 'enemy' : 'player'
    const enemyDeck = this.getDeck(enemySide)

    if (spec.kind === 'scry') {
      if (deck.drawPile.length === 0 && deck.discardPile.length > 0) {
        deck.drawPile = shuffle(deck.discardPile, this.rng)
        deck.discardPile = []
      }
      const n = Math.min(spec.count, deck.drawPile.length)
      if (n === 0) return null
      const topCards = deck.drawPile.slice(0, n)
      return {
        id: this.nextUid('choice'),
        type: 'scry',
        side,
        sourceCardName,
        prompt: `Scry ${n} (${sourceCardName})`,
        subtitle: 'Tap card(s) to DRAW into Hand (or keep). Unselected cards go to your Discard Pile.',
        options: topCards,
        minPick: 0,
        maxPick: n,
        onResolveAction: 'scry_to_hand',
        bonusOnSkillDiscard: spec.bonusOnSkillDiscard,
      }
    }

    if (spec.kind === 'pick_to_top') {
      const matchFn = (c: CardInstance) =>
        !spec.filterClass || c.def.axieClass === spec.filterClass
      let pool = deck.discardPile.filter(matchFn)
      let fromLabel = 'Discard Pile'
      if (pool.length === 0) {
        pool = deck.drawPile.filter(matchFn)
        fromLabel = 'Draw Pile'
      }
      if (pool.length === 0) {
        pool = [...deck.discardPile, ...deck.drawPile]
        fromLabel = 'Deck'
      }
      if (pool.length === 0) return null
      return {
        id: this.nextUid('choice'),
        type: 'seek',
        side,
        sourceCardName,
        prompt: `Seek → Top of Draw (${sourceCardName})`,
        subtitle: `Pick 1 ${spec.filterClass ?? ''} card from ${fromLabel} to place on top of your Draw Pile.`,
        options: pool,
        minPick: 1,
        maxPick: 1,
        onResolveAction: 'seek_to_top',
      }
    }

    if (spec.kind === 'pick_to_hand') {
      const all = [...deck.drawPile, ...deck.discardPile]
      const filtered = spec.filterName
        ? all.filter((c) => c.def.name.toLowerCase().includes(spec.filterName!.toLowerCase()))
        : all
      const pool = filtered.length > 0 ? filtered : all
      if (pool.length === 0 || deck.hand.length >= MAX_HAND_SIZE) return null
      return {
        id: this.nextUid('choice'),
        type: 'seek',
        side,
        sourceCardName,
        prompt: `Seek → Hand (${sourceCardName})`,
        subtitle: `Pick 1 ${spec.filterName ?? ''} card from Draw/Discard Pile to put into your Hand.`,
        options: pool,
        minPick: 1,
        maxPick: 1,
        onResolveAction: 'seek_to_hand',
      }
    }

    if (spec.kind === 'pick_from_banish') {
      if (deck.banishPile.length === 0 || deck.hand.length >= MAX_HAND_SIZE) return null
      return {
        id: this.nextUid('choice'),
        type: 'seek',
        side,
        sourceCardName,
        prompt: `Recover Banished Card (${sourceCardName})`,
        subtitle: 'Pick 1 card from your Banish Pile to return to your Hand.',
        options: [...deck.banishPile],
        minPick: 1,
        maxPick: 1,
        onResolveAction: 'seek_from_banish',
      }
    }

    if (spec.kind === 'discard_from_hand') {
      if (deck.hand.length === 0) return null
      const req = Math.min(spec.count, deck.hand.length)
      return {
        id: this.nextUid('choice'),
        type: 'discard',
        side,
        sourceCardName,
        prompt: `Choose Discard ${req} (${sourceCardName})`,
        subtitle: `Select ${req} card${req > 1 ? 's' : ''} from your Hand to discard (+1 Fragment per discard).`,
        options: [...deck.hand],
        minPick: req,
        maxPick: req,
        onResolveAction: 'discard_hand',
      }
    }

    if (spec.kind === 'banish_from_hand') {
      if (deck.hand.length === 0) return null
      const req = Math.min(spec.count, deck.hand.length)
      return {
        id: this.nextUid('choice'),
        type: 'banish',
        side,
        sourceCardName,
        prompt: `Choose Banish ${req} (${sourceCardName})`,
        subtitle: `Select ${req} card${req > 1 ? 's' : ''} from your Hand to Banish (powers Topaz Banish scaling).`,
        options: [...deck.hand],
        minPick: req,
        maxPick: req,
        onResolveAction: 'banish_hand',
      }
    }

    if (spec.kind === 'copy_from_hand') {
      if (deck.hand.length === 0 || deck.hand.length >= MAX_HAND_SIZE) return null
      return {
        id: this.nextUid('choice'),
        type: 'copy',
        side,
        sourceCardName,
        prompt: `Copy Hand Card (${sourceCardName})`,
        subtitle: 'Select 1 card from your Hand to duplicate into your Hand.',
        options: [...deck.hand],
        minPick: 0,
        maxPick: 1,
        onResolveAction: 'copy_hand',
      }
    }

    if (spec.kind === 'peek_enemy_draw') {
      const n = Math.min(spec.count, enemyDeck.drawPile.length)
      if (n === 0) return null
      const topCards = enemyDeck.drawPile.slice(0, n)
      return {
        id: this.nextUid('choice'),
        type: 'peek_enemy_draw',
        side,
        sourceCardName,
        prompt: `Enemy Top ${n} Draw Cards (${sourceCardName})`,
        subtitle: 'Inspect opponent’s upcoming Draw Pile. Optionally tap 1 card to DISCARD it.',
        options: topCards,
        minPick: 0,
        maxPick: 1,
        onResolveAction: 'enemy_draw_discard',
      }
    }

    if (spec.kind === 'peek_enemy_hand') {
      if (enemyDeck.hand.length === 0) return null
      return {
        id: this.nextUid('choice'),
        type: 'peek_enemy_hand',
        side,
        sourceCardName,
        prompt: `Opponent Hand Revealed (${sourceCardName})`,
        subtitle: 'Inspecting opponent’s current Hand.',
        options: [...enemyDeck.hand],
        minPick: 0,
        maxPick: 0,
        onResolveAction: 'reveal_only',
      }
    }

    return null
  }

  resolvePendingChoice(selectedUids: string[]): {
    logs: string[]
    energyBurstTriggered: boolean
    energyBurstLevel: number
    energyBurstDrewCard: boolean
  } {
    const pending = this.state.pendingChoice
    if (!pending) {
      return {
        logs: [],
        energyBurstTriggered: false,
        energyBurstLevel: 0,
        energyBurstDrewCard: false,
      }
    }
    const logs: string[] = []
    let energyBurstTriggered = false
    let energyBurstLevel = 0
    let energyBurstDrewCard = false
    const deck = this.getDeck(pending.side)
    const enemySide: TeamSide = pending.side === 'player' ? 'enemy' : 'player'
    const enemyDeck = this.getDeck(enemySide)
    const pickSet = new Set(selectedUids.slice(0, pending.maxPick))

    if (pending.onResolveAction === 'scry_to_hand' || pending.onResolveAction === 'scry_to_top') {
      let skillDiscarded = false
      for (const c of pending.options) {
        const idx = deck.drawPile.findIndex((x) => x.uid === c.uid)
        if (idx < 0) continue
        if (pickSet.has(c.uid)) {
          if (pending.onResolveAction === 'scry_to_hand' && deck.hand.length < MAX_HAND_SIZE) {
            const [drawn] = deck.drawPile.splice(idx, 1)
            deck.hand.push(drawn)
            logs.push(`Scry drew ${drawn.def.name} into Hand.`)
          } else {
            logs.push(`Scry kept ${c.def.name} on top of Draw Pile.`)
          }
        } else {
          const [removed] = deck.drawPile.splice(idx, 1)
          deck.discardPile.push(removed)
          this.state.discardCount[pending.side] += 1
          logs.push(`Scry discarded ${removed.def.name}.`)
          if (removed.def.damage === 0 || removed.def.tags.includes('Secret')) {
            skillDiscarded = true
          }
        }
      }
      if (skillDiscarded && pending.bonusOnSkillDiscard) {
        logs.push(`${pending.sourceCardName}: +${pending.bonusOnSkillDiscard} Energy Burst Fragments!`)
        const bRes = this.addEnergyFragments(pending.side, pending.bonusOnSkillDiscard, logs)
        if (bRes.burstTriggered) {
          energyBurstTriggered = true
          energyBurstLevel = bRes.newLevel
          energyBurstDrewCard = energyBurstDrewCard || bRes.drewBonusCard
        }
      }
    } else if (pending.onResolveAction === 'seek_to_top') {
      const uid = selectedUids[0] ?? pending.options[0]?.uid
      if (uid) {
        let found: CardInstance | undefined
        const dIdx = deck.discardPile.findIndex((c) => c.uid === uid)
        if (dIdx >= 0) found = deck.discardPile.splice(dIdx, 1)[0]
        else {
          const drIdx = deck.drawPile.findIndex((c) => c.uid === uid)
          if (drIdx >= 0) found = deck.drawPile.splice(drIdx, 1)[0]
        }
        if (found) {
          deck.drawPile.unshift(found)
          logs.push(`Seek placed ${found.def.name} on top of Draw Pile.`)
        }
      }
    } else if (pending.onResolveAction === 'seek_to_hand') {
      const uid = selectedUids[0] ?? pending.options[0]?.uid
      if (uid && deck.hand.length < MAX_HAND_SIZE) {
        let found: CardInstance | undefined
        const drIdx = deck.drawPile.findIndex((c) => c.uid === uid)
        if (drIdx >= 0) found = deck.drawPile.splice(drIdx, 1)[0]
        else {
          const dIdx = deck.discardPile.findIndex((c) => c.uid === uid)
          if (dIdx >= 0) found = deck.discardPile.splice(dIdx, 1)[0]
        }
        if (found) {
          deck.hand.push(found)
          logs.push(`Seek put ${found.def.name} into Hand.`)
        }
      }
    } else if (pending.onResolveAction === 'seek_from_banish') {
      const uid = selectedUids[0] ?? pending.options[0]?.uid
      const bIdx = deck.banishPile.findIndex((c) => c.uid === uid)
      if (bIdx >= 0 && deck.hand.length < MAX_HAND_SIZE) {
        const [found] = deck.banishPile.splice(bIdx, 1)
        deck.hand.push(found)
        logs.push(`Recovered ${found.def.name} from Banish Pile to Hand.`)
      }
    } else if (pending.onResolveAction === 'discard_hand') {
      for (const uid of pickSet) {
        const hIdx = deck.hand.findIndex((c) => c.uid === uid)
        if (hIdx >= 0) {
          const [removed] = deck.hand.splice(hIdx, 1)
          deck.discardPile.push(removed)
          this.state.discardCount[pending.side] += 1
          logs.push(`Discarded ${removed.def.name} from Hand (+1 Fragment).`)
          const bRes = this.addEnergyFragments(pending.side, 1, logs)
          if (bRes.burstTriggered) {
            energyBurstTriggered = true
            energyBurstLevel = bRes.newLevel
            energyBurstDrewCard = energyBurstDrewCard || bRes.drewBonusCard
          }
        }
      }
    } else if (pending.onResolveAction === 'banish_hand') {
      for (const uid of pickSet) {
        const hIdx = deck.hand.findIndex((c) => c.uid === uid)
        if (hIdx >= 0) {
          const [removed] = deck.hand.splice(hIdx, 1)
          deck.banishPile.push(removed)
          logs.push(`Banished ${removed.def.name} from Hand (Banish count: ${deck.banishPile.length}).`)
        }
      }
    } else if (pending.onResolveAction === 'copy_hand') {
      const uid = selectedUids[0]
      const orig = uid ? deck.hand.find((c) => c.uid === uid) : undefined
      if (orig && deck.hand.length < MAX_HAND_SIZE) {
        deck.hand.push({
          uid: this.nextUid('copy'),
          def: { ...orig.def },
          ownerAxieId: orig.ownerAxieId,
        })
        logs.push(`Duplicated ${orig.def.name} into Hand!`)
      }
    } else if (pending.onResolveAction === 'enemy_draw_discard') {
      const uid = selectedUids[0]
      if (uid) {
        const eIdx = enemyDeck.drawPile.findIndex((c) => c.uid === uid)
        if (eIdx >= 0) {
          const [removed] = enemyDeck.drawPile.splice(eIdx, 1)
          enemyDeck.discardPile.push(removed)
          logs.push(`Discarded opponent’s ${removed.def.name} from Enemy Draw Pile!`)
        }
      } else {
        logs.push(`Inspected top ${pending.options.length} cards of Enemy Draw Pile.`)
      }
    } else if (pending.onResolveAction === 'reveal_only') {
      logs.push(`Inspected opponent’s Hand (${pending.options.length} cards).`)
    }

    this.state.pendingChoice = null
    return { logs, energyBurstTriggered, energyBurstLevel, energyBurstDrewCard }
  }

  resolveCardInteraction(selectedUids: string[]): { logs: string[] } {
    return this.resolvePendingChoice(selectedUids)
  }

  autoResolveChoiceForAi(): { logs: string[] } {
    const p = this.state.pendingChoice
    if (!p) return { logs: [] }
    let chosen: string[] = []
    if (p.type === 'scry') {
      const best = [...p.options]
        .filter((c) => !c.def.tags.includes('Curse'))
        .sort((a, b) => b.def.damage + b.def.shield - (a.def.damage + a.def.shield))[0]
      if (best) chosen = [best.uid]
    } else if (p.type === 'peek_enemy_draw') {
      const best = [...p.options].sort((a, b) => b.def.damage - a.def.damage)[0]
      if (best) chosen = [best.uid]
    } else if (p.type === 'discard' || p.type === 'banish') {
      chosen = [...p.options]
        .sort((a, b) => a.def.damage + a.def.shield - (b.def.damage + b.def.shield))
        .slice(0, p.minPick)
        .map((c) => c.uid)
    } else if (p.type === 'copy') {
      const best = [...p.options].sort((a, b) => b.def.damage + b.def.shield - (a.def.damage + a.def.shield))[0]
      if (best) chosen = [best.uid]
    } else if (p.minPick > 0) {
      const best = [...p.options].sort((a, b) => b.def.damage + b.def.shield - (a.def.damage + a.def.shield))
      chosen = best.slice(0, p.minPick).map((c) => c.uid)
    }
    return this.resolvePendingChoice(chosen)
  }

  autoResolveInteractionForAi(): { logs: string[] } {
    return this.autoResolveChoiceForAi()
  }

  checkBattleEnd(): TeamSide | null {
    return this.checkWinner()
  }

  private checkWinner(): TeamSide | null {
    const playerAlive = this.state.playerTeam.some((u) => u.hp > 0)
    const enemyAlive = this.state.enemyTeam.some((u) => u.hp > 0)
    if (!enemyAlive) {
      this.state.winner = 'player'
      this.state.phase = 'victory'
    } else if (!playerAlive) {
      this.state.winner = 'enemy'
      this.state.phase = 'defeat'
    }
    return this.state.winner
  }

  endTurn(side: TeamSide): {
    logs: string[]
    bloodmoonDamage: number
    summonEvents: SummonTurnEvent[]
    poisonTicks: PoisonTickEvent[]
    turnipRocketEvents: Array<{ casterId: string; targetId: string; damage: number; blocked: number; ko: boolean }>
    bulwarkEvents: Array<{ ownerId: string; targetId: string; damage: number; blocked: number; ko: boolean }>
    energyBurstTriggered: boolean
    energyBurstLevel: number
    nextTurnBurstTriggered?: boolean
    nextTurnBurstLevel?: number
    nextTurnBurstDrewCard?: boolean
  } {
    if (this.state.winner) {
      return {
        logs: [],
        bloodmoonDamage: 0,
        summonEvents: [],
        poisonTicks: [],
        turnipRocketEvents: [],
        bulwarkEvents: [],
        energyBurstTriggered: false,
        energyBurstLevel: 0,
      }
    }
    const logs: string[] = []
    if (this.state.pendingChoice) {
      logs.push(...this.autoResolveChoiceForAi().logs)
    }
    const deck = this.getDeck(side)
    const teamAlive = this.getTeam(side).filter((u) => u.hp > 0)

    this.runTeamRuneHook(side, 'onTurnEnd')
    const summonResult = runEndOfTurnSummons(side, this.state, (target, amount) =>
      this.applyHealWithHooks(undefined, target, amount, side, { fromSplash: true, logs }),
    )
    logs.push(...summonResult.logs)
    const summonEvents = summonResult.events

    // Turnip Rocket onTurnEnd: fire rocket projectile at random living enemy (prioritizing Summons first)
    const turnipRocketEvents: Array<{
      casterId: string
      targetId: string
      damage: number
      blocked: number
      ko: boolean
    }> = []
    if (this.state.ruleset === 'origins') {
      const oppSide: TeamSide = side === 'player' ? 'enemy' : 'player'
      for (const unit of this.getTeam(side)) {
        if (unit.hp <= 0 || !unit.turnipRocket || unit.turnipRocket.turns <= 0) continue
        const enemySummonsAlive = this.getSummons(oppSide).filter((s) => s.hp > 0)
        const enemyAxiesAlive = this.getTeam(oppSide).filter((u) => u.hp > 0)
        const pool: Array<{ kind: 'summon'; unit: SummonUnit } | { kind: 'axie'; unit: AxieUnit }> =
          enemySummonsAlive.length > 0
            ? enemySummonsAlive.map((s) => ({ kind: 'summon', unit: s }))
            : enemyAxiesAlive.map((u) => ({ kind: 'axie', unit: u }))
        if (pool.length > 0) {
          const picked = pool[Math.floor(this.rng() * pool.length)]
          const rDmg = unit.turnipRocket.dmg
          const tgt = picked.unit
          const blk = Math.min(tgt.shield, rDmg)
          tgt.shield = Math.max(0, tgt.shield - blk)
          const dealt = Math.max(0, rDmg - blk)
          tgt.hp = Math.max(0, tgt.hp - dealt)
          if (tgt.hp === 0) {
            if (picked.kind === 'summon') {
              const sDeath = triggerSummonDeathHook(
                picked.unit,
                this.getTeam(oppSide),
                this.getTeam(side),
              )
              logs.push(...sDeath.logs)
            } else {
              this.handleUnitDeathHooks(picked.unit, logs)
            }
          }
          turnipRocketEvents.push({
            casterId: unit.id,
            targetId: tgt.id,
            damage: dealt,
            blocked: blk,
            ko: tgt.hp === 0,
          })
          logs.push(`🚀 ${unit.name}'s Turnip Rocket hit ${tgt.name} for ${dealt} DMG!`)
        }
        unit.turnipRocket.turns -= 1
        if (unit.turnipRocket.turns <= 0) {
          unit.turnipRocket = undefined
          removeStatus(unit, 'turnip_rocket')
        } else {
          const st = unit.statuses.find((s) => s.id === 'turnip_rocket')
          if (st) st.stacks = unit.turnipRocket.turns
        }
      }
      this.state.playerSummons = this.state.playerSummons.filter((s) => s.hp > 0)
      this.state.enemySummons = this.state.enemySummons.filter((s) => s.hp > 0)
      this.checkBattleEnd()
    }

    const oppSideForCurses: TeamSide = side === 'player' ? 'enemy' : 'player'
    const enemyHasGloomyDice = this.getTeam(oppSideForCurses).some(
      (u) => u.hp > 0 && u.rune?.id === 'gloomy-dice',
    )
    const retained: CardInstance[] = []
    for (const c of deck.hand) {
      if (c.def.id === 'curse-blackmail') {
        // Unplayed Blackmail returns to the TOP of the player's Draw Pile (not Discard/Fade)
        deck.drawPile.unshift(c)
        logs.push('Blackmail returned to the top of your Draw Pile!')
      } else if (c.def.id === 'curse-jinx') {
        const victim = this.getFurthestLivingUnit(teamAlive)
        if (victim) {
          victim.hp = Math.max(0, victim.hp - 15)
          if (victim.hp === 0) this.handleUnitDeathHooks(victim, logs)
          logs.push(`Jinx Curse dealt 15 DMG to ${victim.name} and Faded (Exiled).`)
        }
      } else if (c.def.id === 'curse-burn') {
        for (const ally of teamAlive) {
          ally.hp = Math.max(0, ally.hp - 8)
          if (ally.hp === 0) this.handleUnitDeathHooks(ally, logs)
        }
        logs.push('Burn Curse dealt 8 DMG to all allies and Faded (Exiled)!')
      } else if (c.def.id === 'curse-confused') {
        if (teamAlive.length > 0) {
          const victim = teamAlive[Math.floor(this.rng() * teamAlive.length)]
          const mult = enemyHasGloomyDice ? 3 + Math.floor(this.rng() * 3) : 1
          const dmg = 5 * mult
          victim.hp = Math.max(0, victim.hp - dmg)
          if (victim.hp === 0) this.handleUnitDeathHooks(victim, logs)
          logs.push(`Confused Curse dealt ${dmg} DMG to ${victim.name} and Faded (Exiled).`)
        }
      } else if (c.def.id === 'curse-void') {
        // Void has Fade -> Exiled cleanly at end of turn
        logs.push('Void Curse Faded (Exiled).')
      } else if (c.def.id === 'curse-daze') {
        // Daze has NO Fade -> Discards at end of turn and stays in deck cycle
        deck.discardPile.push(c)
      } else if (c.def.tags.includes('Fade')) {
        // Fade: Exiled cleanly if held at end of turn
        logs.push(`${c.def.name} Faded (Exiled).`)
      } else if (c.def.tags.includes('Degrade')) {
        // Degrade: replaced with Confused Curse in Discard Pile at end of turn
        deck.discardPile.push({
          uid: this.nextUid('curse'),
          def: CONFUSED_CURSE_CARD,
          ownerAxieId: null,
        })
        logs.push(`${c.def.name} Degraded into Confused!`)
      } else if (c.def.tags.includes('Ethereal')) {
        deck.banishPile.push(c)
      } else if (c.kept) {
        c.kept = false
        retained.push(c)
      } else if (c.def.tags.includes('Retain')) {
        retained.push(c)
      } else {
        deck.discardPile.push(c)
      }
    }
    deck.hand = retained

    // Official Origins End Turn: leftover unspent Energy converts into (unspent + 1) Energy Fragments
    let energyBurstTriggered = false
    let energyBurstLevel = 0
    if (this.state.ruleset === 'origins') {
      const unspent = this.getEnergy(side)
      if (unspent > 0) {
        this.setEnergy(side, 0)
        const gained = unspent + 1
        logs.push(`Converted ${unspent} unspent Energy → +${gained} Energy Fragments`)
        const bRes = this.addEnergyFragments(side, gained, logs, { grantImmediateEnergy: false })
        if (bRes.burstTriggered) {
          energyBurstTriggered = true
          energyBurstLevel = bRes.newLevel
        }
      }
    }

    // Leaf healing at end of active team's turn: heals 4 * leaf HP via standard heal pipeline WITHOUT consuming Leaf stacks!
    for (const unit of this.getTeam(side)) {
      if (unit.hp <= 0) continue
      const leaf = getStatusStacks(unit, 'leaf')
      if (leaf > 0) {
        const res = this.applyHealWithHooks(unit, unit, leaf * 4, side, { logs })
        if (res.healed > 0) logs.push(`🍃 ${unit.name} healed +${res.healed} HP from Leaf (${leaf}/5)`)
      }
    }

    // Unified turn-end decay for active team (all turn-based buffs/debuffs -1, Fury cleared, untouched Meditate rewarded)
    tickTurnEndStatuses(this.getTeam(side), (medUnit) => {
      cleanseUnitDebuffs(medUnit, 1)
      this.setEnergy(side, this.getEnergy(side) + 1)
      logs.push(`🧘 ${medUnit.name}'s Meditate completed (+1 Energy, Cleanse 1)`)
    })

    this.checkBattleEnd()
    if (this.state.winner) {
      return {
        logs,
        bloodmoonDamage: 0,
        summonEvents,
        poisonTicks: [],
        turnipRocketEvents,
        bulwarkEvents: [],
        energyBurstTriggered,
        energyBurstLevel,
      }
    }

    const nextSide: TeamSide = side === 'player' ? 'enemy' : 'player'
    const nextTeam = this.getTeam(nextSide)

    // Official Origins Bulwark: fires at end of enemy's turn STRICTLY BEFORE nextSide's Shields drop!
    const bulwarkEvents: Array<{
      ownerId: string
      targetId: string
      damage: number
      blocked: number
      ko: boolean
    }> = []
    if (this.state.ruleset === 'origins') {
      const bulwarkRes = triggerBulwarkBeforeShieldDrop(nextTeam, this.getTeam(side))
      for (const bt of bulwarkRes.triggers) {
        logs.push(`🛡️ ${bt.unitName}'s Bulwark dealt ${bt.dmg} AoE DMG before Shields expired!`)
        for (const foe of this.getTeam(side)) {
          const match = bulwarkRes.damagedEnemies.find((d) => d.unitId === foe.id)
          if (match) {
            bulwarkEvents.push({
              ownerId: bt.unitId,
              targetId: foe.id,
              damage: match.dealt,
              blocked: match.blocked,
              ko: match.ko,
            })
          }
        }
      }
      if (bulwarkRes.totalDamageDealt > 0) {
        for (const foe of this.getTeam(side)) {
          if (foe.hp === 0) this.handleUnitDeathHooks(foe, logs)
        }
      }
      this.checkBattleEnd()
      if (this.state.winner) {
        return {
          logs,
          bloodmoonDamage: 0,
          summonEvents,
          poisonTicks: [],
          turnipRocketEvents,
          bulwarkEvents,
          energyBurstTriggered,
          energyBurstLevel,
        }
      }
    }

    if (side === 'enemy') {
      this.state.turn += 1
    }
    this.state.turnCount[nextSide] += 1
    this.state.keepUsedThisTurn[nextSide] = 0

    this.state.activeTeam = nextSide
    this.state.phase = nextSide === 'player' ? 'player_turn' : 'enemy_turn'

    let bloodmoonDamage = 0
    if (this.state.ruleset === 'origins' && this.state.turn >= this.state.bloodmoon.startsAtTurn && side === 'enemy') {
      this.state.bloodmoon.active = true
      const bloodmoonPct = Math.min(100, 5 + (this.state.turn - this.state.bloodmoon.startsAtTurn) * 5)
      this.state.bloodmoon.damagePerTurn = bloodmoonPct
      for (const u of [...this.state.playerTeam, ...this.state.enemyTeam]) {
        if (u.hp > 0) {
          const dmg = Math.max(1, Math.round((u.maxHp * bloodmoonPct) / 100))
          u.hp = Math.max(0, u.hp - dmg)
          bloodmoonDamage = Math.max(bloodmoonDamage, dmg)
        }
      }
      logs.push(`Bloodmoon deals ${bloodmoonPct}% Max HP damage to all Axies!`)
      this.checkBattleEnd()
      if (this.state.winner) {
        return {
          logs,
          bloodmoonDamage,
          summonEvents,
          poisonTicks: [],
          turnipRocketEvents,
          bulwarkEvents,
          energyBurstTriggered,
          energyBurstLevel,
        }
      }
    }

    for (const u of nextTeam) {
      u.shield = 0
    }
    this.cardsPlayedThisTurn = 0
    if (!this.state.cardsPlayedThisTurn) this.state.cardsPlayedThisTurn = { player: 0, enemy: 0 }
    this.state.cardsPlayedThisTurn[nextSide] = 0
    this.state.furyDrawUsedThisTurn = {}

    // Official Origins Turn Energy & Draw Ramp + Permanent Burst Level Bonuses FIRST
    // so onTurnStart Fury Form (+1 Energy, +1 Draw) adds ON TOP of the turn base!
    if (this.state.ruleset === 'origins') {
      const nextTurnNum = this.state.turnCount[nextSide]
      const { baseEnergy, baseDraw } = BattleEngine.getOriginsTurnBase(nextSide, nextTurnNum)
      const nextBurst = this.getBurst(nextSide)
      const totalEnergy = baseEnergy + nextBurst.level
      const totalDraw = baseDraw + Math.floor(nextBurst.level / 2)
      if (nextSide === 'player') {
        this.state.playerBurstBonusEnergy = nextBurst.level
        this.state.playerMaxEnergy = totalEnergy
        this.state.playerEnergy = totalEnergy
        this.drawCards(this.state.playerDeck, totalDraw)
      } else {
        this.state.enemyBurstBonusEnergy = nextBurst.level
        this.state.enemyMaxEnergy = totalEnergy
        this.state.enemyEnergy = totalEnergy
        this.drawCards(this.state.enemyDeck, totalDraw)
      }
    } else {
      // Classic Mode: 3 Energy, 5-card draw, zero Burst bonuses
      if (nextSide === 'player') {
        this.state.playerMaxEnergy = MAX_ENERGY_CAP
        this.state.playerEnergy = MAX_ENERGY_CAP
        this.drawCards(this.state.playerDeck, HAND_DRAW_COUNT)
      } else {
        this.state.enemyMaxEnergy = MAX_ENERGY_CAP
        this.state.enemyEnergy = MAX_ENERGY_CAP
        this.drawCards(this.state.enemyDeck, HAND_DRAW_COUNT)
      }
    }

    this.pendingBurstResult = null
    const poisonTicks: PoisonTickEvent[] = []
    this.applyStartOfTurnPassives(nextSide, logs, poisonTicks)
    if (this.state.ruleset === 'origins' && !this.state.winner) {
      const startSummonRes = runStartOfTurnSummons(nextSide, this.state, this.rng)
      logs.push(...startSummonRes.logs)
      summonEvents.push(...startSummonRes.events)
    }
    const startBurst = this.consumePendingBurstResult()

    return {
      logs,
      bloodmoonDamage,
      summonEvents,
      poisonTicks,
      turnipRocketEvents,
      bulwarkEvents,
      energyBurstTriggered,
      energyBurstLevel,
      nextTurnBurstTriggered: !!startBurst?.triggered,
      nextTurnBurstLevel: startBurst?.level ?? 0,
      nextTurnBurstDrewCard: !!startBurst?.drewCard,
    }
  }
}

export interface AiMove {
  cardUid: string
  targetId?: string
  score: number
}

function scoreMove(
  card: CardInstance,
  target: AxieUnit | SummonUnit | undefined,
  engine: BattleEngine,
  side: TeamSide,
): number {
  let score = 0
  const def = card.def
  const opponents = side === 'player' ? engine.state.enemyTeam : engine.state.playerTeam

  if (def.tags.includes('Power')) score += 50
  if (def.tags.includes('Secret')) score += 35
  if (def.summon && engine.state.ruleset === 'origins') score += 45
  if (def.drawCards) score += def.drawCards * 18
  if (def.gainEnergy) score += def.gainEnergy * 28

  if (def.damage > 0) {
    if (def.targetType === 'all_enemies') {
      const aliveOpponents = opponents.filter((u) => u.hp > 0)
      score += aliveOpponents.length * def.damage * 0.9
      for (const u of aliveOpponents) {
        if (u.hp + u.shield <= def.damage) score += 90
      }
    } else if (target) {
      score += def.damage
      if (target.hp + target.shield <= def.damage) score += 120
      score += Math.max(0, 40 - Math.floor(target.hp / 10))
    }
  }

  if (def.shield > 0 || def.heal > 0) {
    if (target) {
      const missingHp = target.maxHp - target.hp
      score += def.shield * 0.7 + Math.min(missingHp, def.heal) * 1.1
      if (target.hp < target.maxHp * 0.45) score += 30
    } else {
      score += def.shield * 0.8 + def.heal * 0.9
    }
  }

  if (def.statusApply) score += 15
  if (def.addCurseToEnemy) score += 22

  return score
}

export function chooseNextAiMove(
  engine: BattleEngine,
  side: TeamSide = 'enemy',
): AiMove | null {
  const expectedPhase = side === 'player' ? 'player_turn' : 'enemy_turn'
  if (engine.state.phase !== expectedPhase || engine.state.winner) return null

  const hand = side === 'player' ? engine.state.playerDeck.hand : engine.state.enemyDeck.hand
  let best: AiMove | null = null

  for (const card of hand) {
    if (!engine.canPlayCard(side, card.uid)) continue
    const targets = engine.getValidTargets(side, card.uid)
    if (
      card.def.targetType === 'enemy' ||
      card.def.targetType === 'enemy_backdoor' ||
      card.def.targetType === 'ally'
    ) {
      for (const target of targets) {
        if (!engine.canPlayCard(side, card.uid, target.id)) continue
        const score = scoreMove(card, target, engine, side)
        if (!best || score > best.score) {
          best = { cardUid: card.uid, targetId: target.id, score }
        }
      }
    } else {
      const score = scoreMove(card, targets[0], engine, side)
      if (!best || score > best.score) {
        best = { cardUid: card.uid, targetId: targets[0]?.id, score }
      }
    }
  }

  return best
}
