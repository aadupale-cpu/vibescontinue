import {
  createSummonUnit,
  getValidBoardTargets,
  resolveBoardTargets,
  runEndOfTurnSummons,
  type SummonTurnEvent,
} from './board'
import {
  BLOODMOON_START_TURN,
  DAZE_CURSE_CARD,
  ENERGY_BURST_MAX_FRAGMENTS,
  ENERGY_SHARD_CARD,
  FEATHER_DAGGER_CARD,
  GOO_CURSE_CARD,
  HAND_DRAW_COUNT,
  JINX_CURSE_CARD,
  MAX_ENERGY_CAP,
  MAX_HAND_SIZE,
  VOID_CURSE_CARD,
  createStarterTeams,
} from './constants'
import {
  applyOriginsHeal,
  computeArchetypeBonusDamage,
  triggerBleedOnCardPlay,
  tryDetonateBubbleBomb,
  tryTriggerFuryForm,
} from './originsArchetypes'
import { buildCardsForCombo } from './rosterStore'
import {
  getCharmById,
  getRuneById,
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
  PlayCardResult,
  SecretTriggeredOutcome,
  StatusEffect,
  StatusId,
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

function getStatusStacks(unit: AxieUnit, id: StatusId): number {
  return unit.statuses.find((s) => s.id === id)?.stacks ?? 0
}

function addStatus(unit: AxieUnit, effect: StatusEffect) {
  const existing = unit.statuses.find((s) => s.id === effect.id)
  if (existing) {
    existing.stacks += effect.stacks
  } else {
    unit.statuses.push({ ...effect })
  }
}

function decayStatus(unit: AxieUnit, id: StatusId, amount = 1) {
  const existing = unit.statuses.find((s) => s.id === id)
  if (!existing) return
  existing.stacks -= amount
  if (existing.stacks <= 0) {
    unit.statuses = unit.statuses.filter((s) => s.id !== id)
  }
}

function matchesCharmCardType(card: CardDef, type: string): boolean {
  if (type === 'any') return true
  if (type === 'attack') return card.damage > 0
  if (type === 'secret') return card.tags.includes('Secret')
  if (type === 'skill') return card.damage === 0 && !card.tags.includes('Secret')
  return false
}

export class BattleEngine {
  state: BattleState
  seed: number
  ruleset: BattleRuleset
  private rng: () => number
  private uidCounter = 1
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
      `${d.drawPile.map((c) => c.uid).join(',')}|${d.hand.map((c) => c.uid).join(',')}|${d.discardPile.map((c) => c.uid).join(',')}|${d.banishPile.map((c) => c.uid).join(',')}`
    return [
      this.state.ruleset,
      `T${this.state.turn}`,
      this.state.phase,
      this.state.winner ?? '-',
      `E${this.state.playerEnergy}/${this.state.enemyEnergy}`,
      this.state.playerTeam.map(unitSig).join(';'),
      this.state.enemyTeam.map(unitSig).join(';'),
      this.state.playerSummons.map(summonSig).join(';'),
      this.state.enemySummons.map(summonSig).join(';'),
      deckSig(this.state.playerDeck),
      deckSig(this.state.enemyDeck),
    ].join('#')
  }

  private nextUid(prefix = 'card'): string {
    return `${prefix}-${this.uidCounter++}`
  }

  private buildTeamDeck(team: AxieUnit[], side: TeamSide): TeamDeckState {
    const cards: CardInstance[] = []
    for (const unit of team) {
      const pool = buildCardsForCombo(unit.axieClass, unit.combo, unit.morph)
      for (const def of pool) {
        cards.push({
          uid: this.nextUid(side),
          def,
          ownerAxieId: unit.id,
        })
      }
    }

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
    this.drawCards(deck, HAND_DRAW_COUNT)
    return deck
  }

  private applyCharmHpBonuses(team: AxieUnit[]) {
    for (const unit of team) {
      let bonus = 0
      for (const ch of unit.charms) {
        const cat = getCharmById(ch.id)
        bonus += cat?.modifiers.hpBonus ?? 0
      }
      if (bonus > 0) {
        unit.maxHp += bonus
        unit.hp += bonus
      }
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
          })),
          enemyTeam: this.customTeams.enemyTeam.map((u) => ({
            ...u,
            statuses: u.statuses.map((s) => ({ ...s })),
            secrets: [],
            powers: [],
          })),
        }
      : createStarterTeams()

    this.applyCharmHpBonuses(playerTeam)
    this.applyCharmHpBonuses(enemyTeam)

    const playerDeck = this.buildTeamDeck(playerTeam, 'player')
    const enemyDeck = this.buildTeamDeck(enemyTeam, 'enemy')

    // Asymmetric Turn 1: P2 receives an Energy Shard in Turn 1 hand
    enemyDeck.hand.push({
      uid: this.nextUid('shard'),
      def: ENERGY_SHARD_CARD,
      ownerAxieId: enemyTeam[0]?.id ?? 'e-front',
    })

    const playerBonusFrags = playerTeam.reduce(
      (sum, u) => sum + (u.charms.some((c) => c.id === 'energy-crystal') ? 1 : 0),
      0,
    )
    const enemyBonusFrags = enemyTeam.reduce(
      (sum, u) => sum + (u.charms.some((c) => c.id === 'energy-crystal') ? 1 : 0),
      0,
    )

    const state: BattleState = {
      ruleset: this.ruleset,
      turn: 1,
      phase: 'player_turn',
      activeTeam: 'player',
      winner: null,
      playerEnergy: 1,
      playerMaxEnergy: 1,
      playerBurstBonusEnergy: 0,
      enemyEnergy: 2,
      enemyMaxEnergy: 2,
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
        damagePerTurn: 15,
      },
      playerTeam,
      enemyTeam,
      playerSummons: [],
      enemySummons: [],
      playerDeck,
      enemyDeck,
      nutBonus: { player: 0, enemy: 0 },
    }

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

  private makeHookContext(unit: AxieUnit, side: TeamSide): RuneHookContext {
    const allies = this.getTeam(side)
    const enemies = this.getTeam(side === 'player' ? 'enemy' : 'player')
    const deck = this.getDeck(side)
    return {
      unit,
      allies,
      enemies,
      turn: this.state.turn,
      addStatus: (target, effect) => {
        if (target.hp > 0) addStatus(target, effect)
      },
      grantShield: (target, amount) => {
        if (target.hp > 0 && amount > 0) target.shield += amount
      },
      healUnit: (target, amount) => {
        if (target.hp > 0 && amount > 0) {
          applyOriginsHeal(target, amount)
        }
      },
      dealPureDamage: (target, amount) => {
        if (target.hp > 0 && amount > 0) {
          target.hp = Math.max(0, target.hp - amount)
        }
      },
      drawCards: (count) => this.drawCards(deck, count),
      gainEnergy: (amount) => this.setEnergy(side, this.getEnergy(side) + amount),
    }
  }

  private runTeamRuneHook(
    side: TeamSide,
    hook: 'onBattleStart' | 'onTurnStart' | 'onTurnEnd',
  ) {
    for (const unit of this.getTeam(side)) {
      if (unit.hp <= 0 || !unit.rune) continue
      const rune = getRuneById(unit.rune.id)
      const fn = rune?.[hook]
      if (fn) fn(this.makeHookContext(unit, side))
    }
  }

  private drawCards(deck: TeamDeckState, count: number) {
    for (let i = 0; i < count; i++) {
      if (deck.hand.length >= MAX_HAND_SIZE) break
      if (deck.drawPile.length === 0) {
        if (deck.discardPile.length === 0) break
        deck.drawPile = shuffle(deck.discardPile, this.rng)
        deck.discardPile = []
      }
      const next = deck.drawPile.shift()
      if (next) deck.hand.push(next)
    }
  }

  private applyStartOfTurnPassives(side: TeamSide) {
    this.runTeamRuneHook(side, 'onTurnStart')
    for (const unit of this.getTeam(side)) {
      if (unit.hp <= 0) continue
      for (const power of unit.powers) {
        if (power.turnStartShield) unit.shield += power.turnStartShield
        if (power.turnStartHeal) {
          unit.hp = Math.min(unit.maxHp, unit.hp + power.turnStartHeal)
        }
      }
    }
  }

  private getSummons(side: TeamSide): SummonUnit[] {
    return side === 'player' ? this.state.playerSummons : this.state.enemySummons
  }

  private spawnSummon(side: TeamSide, summonId: NonNullable<CardDef['summon']>['id'], slotOverride?: NonNullable<CardDef['summon']>['slot']): SummonUnit {
    const unit = createSummonUnit(summonId, side, this.nextUid(`sum-${side}`), slotOverride)
    const list = this.getSummons(side)
    const idx = list.findIndex((s) => s.slot === unit.slot)
    if (idx >= 0) {
      list[idx] = unit
    } else {
      list.push(unit)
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
    if (side === 'player' && this.state.phase !== 'player_turn') return false
    if (side === 'enemy' && this.state.phase !== 'enemy_turn') return false

    const deck = this.getDeck(side)
    const card = deck.hand.find((c) => c.uid === cardUid)
    if (!card) return false
    if (card.def.tags.includes('Unplayable') || card.def.tags.includes('Curse')) return false
    if (this.getEnergy(side) < card.def.cost) return false

    const owner = this.getTeam(side).find((u) => u.id === card.ownerAxieId)
    if (!owner || owner.hp <= 0) return false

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
      card.def.targetType === 'ally'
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
    const attacker = alliesAlive.find((u) => u.id === card.ownerAxieId) ?? alliesAlive[0]

    this.setEnergy(side, this.getEnergy(side) - card.def.cost)

    // Bleed triggers 15 pure HP damage whenever the afflicted unit plays a card
    triggerBleedOnCardPlay(attacker)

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

    // Rune onCardPlay hook
    const runeCtx: RuneCardContext = {
      ...this.makeHookContext(attacker, side),
      card: card.def,
      damageBonus: 0,
      damageMult: 1,
      shieldBonus: 0,
      healBonus: 0,
    }
    if (attacker.rune) {
      getRuneById(attacker.rune.id)?.onCardPlay?.(runeCtx)
    }

    // Charm modifiers
    let charmAtk = 0
    let charmShd = 0
    let charmHeal = 0
    const extraStatuses: NonNullable<CardDef['statusApply']>[] = []
    for (const ch of attacker.charms) {
      const cat = getCharmById(ch.id)
      if (!cat || !matchesCharmCardType(card.def, cat.cardTypes)) continue
      charmAtk += cat.modifiers.atkBonus ?? 0
      charmShd += cat.modifiers.shdBonus ?? 0
      charmHeal += cat.modifiers.healBonus ?? 0
      if (cat.modifiers.addStatus) extraStatuses.push(cat.modifiers.addStatus)
    }

    let rawDamage = card.def.damage
    if (rawDamage > 0) {
      const rage = getStatusStacks(attacker, 'rage')
      const fury = getStatusStacks(attacker, 'fury')
      const archBonus = computeArchetypeBonusDamage(attacker, card.def, side, this.state)
      rawDamage += rage * 2 + archBonus + runeCtx.damageBonus + charmAtk
      for (const p of attacker.powers) {
        if (p.bonusDamage) rawDamage += p.bonusDamage
      }
      if (fury > 0) rawDamage = Math.round(rawDamage * 1.5)
      rawDamage = Math.round(rawDamage * runeCtx.damageMult)
      if (getStatusStacks(attacker, 'weak') > 0) rawDamage = Math.round(rawDamage * 0.8)
    }

    if (card.def.nutScale || card.def.name.toLowerCase().includes('nut')) {
      this.state.nutBonus[side] += 15
    }

    const shieldBonus = runeCtx.shieldBonus + charmShd
    const healBonus = runeCtx.healBonus + charmHeal
    const outcomes: TargetOutcome[] = []
    const secretsTriggered: SecretTriggeredOutcome[] = []

    for (const entry of resolvedTargets) {
      if (entry.kind === 'summon') {
        const summonTarget = entry.unit
        let damageDealt = 0
        let shieldBlocked = 0
        if (rawDamage > 0 && summonTarget.hp > 0) {
          shieldBlocked = Math.min(summonTarget.shield, rawDamage)
          summonTarget.shield = Math.max(0, summonTarget.shield - shieldBlocked)
          damageDealt = Math.max(0, rawDamage - shieldBlocked)
          summonTarget.hp = Math.max(0, summonTarget.hp - damageDealt)
        }
        outcomes.push({
          unit: summonTarget,
          isSummon: true,
          damageDealt,
          shieldBlocked,
          healed: 0,
          shieldGained: 0,
          ko: summonTarget.hp === 0,
        })
        continue
      }

      const target = entry.unit
      let damageDealt = 0
      let shieldBlocked = 0
      let healed = 0
      let shieldGained = 0

      // Secret trap + Defender onTakeHit Rune hook
      if (rawDamage > 0 && target.hp > 0) {
        if (target.secrets.length > 0) {
          const trap = target.secrets.shift()!
          if (trap.shieldOnHit > 0) target.shield += trap.shieldOnHit
          if (trap.reflectDamage > 0 && attacker.hp > 0) {
            const blk = Math.min(attacker.shield, trap.reflectDamage)
            attacker.shield = Math.max(0, attacker.shield - blk)
            attacker.hp = Math.max(0, attacker.hp - (trap.reflectDamage - blk))
          }
          if (trap.applyWeak && attacker.hp > 0) {
            addStatus(attacker, { id: 'weak', name: 'Weak', stacks: trap.applyWeak, kind: 'debuff' })
          }
          secretsTriggered.push({
            ownerId: target.id,
            secretName: trap.name,
            reflectDamage: trap.reflectDamage,
            shieldGained: trap.shieldOnHit,
          })
        }

        if (target.rune) {
          const hitCtx: RuneHitContext = {
            ...this.makeHookContext(target, enemySide),
            attacker,
            incomingDamage: rawDamage,
            reflectedDamage: 0,
          }
          getRuneById(target.rune.id)?.onTakeHit?.(hitCtx)
          if (hitCtx.reflectedDamage > 0 && attacker.hp > 0) {
            attacker.hp = Math.max(0, attacker.hp - hitCtx.reflectedDamage)
          }
        }
      }

      if (rawDamage > 0 && target.hp > 0) {
        let incoming = rawDamage
        if (getStatusStacks(target, 'bubble') > 0) {
          incoming = Math.max(0, incoming - 10)
          decayStatus(target, 'bubble', 1)
        }
        shieldBlocked = Math.min(target.shield, incoming)
        target.shield = Math.max(0, target.shield - shieldBlocked)
        damageDealt = Math.max(0, incoming - shieldBlocked)
        target.hp = Math.max(0, target.hp - damageDealt)
      }

      if (card.def.shield > 0 && target.hp > 0) {
        let gain = card.def.shield + shieldBonus
        if (getStatusStacks(target, 'fragile') > 0) {
          gain = Math.round(gain * 0.75)
        }
        target.shield += gain
        shieldGained = gain
      }

      if (card.def.heal > 0 && target.hp > 0) {
        const healAmt = card.def.heal + healBonus
        const res = applyOriginsHeal(target, healAmt)
        healed = res.healed
        shieldGained += res.shieldFromExcess
      }

      if (card.def.cleanse && target.hp > 0) {
        let left = card.def.cleanse
        target.statuses = target.statuses.filter((s) => {
          if (s.kind === 'debuff' && left > 0) {
            left--
            return false
          }
          return true
        })
      }

      const statusesToApply = [
        ...(card.def.statusApply ? [card.def.statusApply] : []),
        ...extraStatuses,
      ]
      for (const st of statusesToApply) {
        const statusTarget = st.target === 'self' ? attacker : target
        if (statusTarget.hp > 0) {
          addStatus(statusTarget, {
            id: st.id,
            name: st.name,
            stacks: st.stacks,
            kind: st.kind,
          })
          // Promote 10+ Rage into Fury Form (+1 Energy & +50% Attack)
          if (st.id === 'rage') {
            tryTriggerFuryForm(statusTarget, statusTarget.team, this.state)
          }
          // Detonate Bubble Bomb at 3+ Bubble stacks
          if (st.id === 'bubble') {
            const oppTeam = this.getTeam(statusTarget.team === 'player' ? 'enemy' : 'player')
            tryDetonateBubbleBomb(statusTarget, oppTeam)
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
        attacker.powers.push({ ...card.def.powerEffect })
      }

      outcomes.push({
        unit: target,
        damageDealt,
        shieldBlocked,
        healed,
        shieldGained,
        ko: target.hp === 0,
      })
    }

    if (rawDamage > 0 && attacker.hp > 0) {
      const selfHeal = (card.def.heal > 0 ? card.def.heal : 0) + charmHeal
      if (selfHeal > 0) {
        const before = attacker.hp
        attacker.hp = Math.min(attacker.maxHp, attacker.hp + selfHeal)
        const gained = attacker.hp - before
        if (gained > 0 && !outcomes.some((o) => o.unit.id === attacker.id)) {
          outcomes.push({
            unit: attacker,
            damageDealt: 0,
            shieldBlocked: 0,
            healed: gained,
            shieldGained: 0,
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
      summoned = this.spawnSummon(
        side,
        card.def.summon.id,
        requestedSummonSlot ?? card.def.summon.slot,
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
      this.drawCards(deck, card.def.drawCards)
    }
    if (card.def.gainEnergy) {
      this.setEnergy(side, this.getEnergy(side) + card.def.gainEnergy)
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
              : GOO_CURSE_CARD
      enemyDeck.discardPile.push({
        uid: this.nextUid('curse'),
        def: curseDef,
        ownerAxieId: attacker.id,
      })
    }

    if (card.def.tags.includes('Banish') || card.def.tags.includes('Power')) {
      deck.banishPile.push(card)
    } else {
      deck.discardPile.push(card)
    }

    // 5-fragment Energy Burst (+1 Energy & Draw 1) + Tiny Fan extra fragment
    const burst = side === 'player' ? this.state.playerBurst : this.state.enemyBurst
    const tinyFanBonus =
      (card.def.burstFragments ?? 0) +
      (attacker.charms.some((c) => c.id === 'tiny-fan-charm') ? 1 : 0)
    burst.fragments += Math.max(1, card.def.cost) + tinyFanBonus
    let energyBurstTriggered = false
    if (burst.fragments >= burst.maxFragments) {
      burst.fragments -= burst.maxFragments
      burst.level += 1
      burst.burstReady = false
      energyBurstTriggered = true
      if (side === 'player') {
        this.state.playerBurstBonusEnergy += 1
        this.state.playerMaxEnergy += 1
        this.state.playerEnergy += 1
      } else {
        this.state.enemyBurstBonusEnergy += 1
        this.state.enemyMaxEnergy += 1
        this.state.enemyEnergy += 1
      }
      this.drawCards(deck, 1)
    }

    this.checkWinner()

    const totalDmg = outcomes.reduce((acc, o) => acc + o.damageDealt, 0)
    const summonNote = summoned ? ` [Summoned ${summoned.name}]` : ''
    const summary = `${attacker.name} played ${card.def.name}${totalDmg > 0 ? ` (${totalDmg} dmg)` : ''}${summonNote}`

    return {
      attacker,
      targets: outcomes,
      secretsTriggered,
      card,
      vfxId: card.def.vfxId,
      energyBurstTriggered,
      summoned,
      summary,
    }
  }

  private checkWinner() {
    const playerAlive = this.state.playerTeam.some((u) => u.hp > 0)
    const enemyAlive = this.state.enemyTeam.some((u) => u.hp > 0)
    if (!enemyAlive) {
      this.state.winner = 'player'
      this.state.phase = 'victory'
    } else if (!playerAlive) {
      this.state.winner = 'enemy'
      this.state.phase = 'defeat'
    }
  }

  endTurn(side: TeamSide): { logs: string[]; bloodmoonDamage: number; summonEvents: SummonTurnEvent[] } {
    if (this.state.winner) return { logs: [], bloodmoonDamage: 0, summonEvents: [] }
    const logs: string[] = []
    const deck = this.getDeck(side)
    const teamAlive = this.getTeam(side).filter((u) => u.hp > 0)

    this.runTeamRuneHook(side, 'onTurnEnd')
    const summonResult = runEndOfTurnSummons(side, this.state)
    logs.push(...summonResult.logs)
    const summonEvents = summonResult.events

    const retained: CardInstance[] = []
    for (const c of deck.hand) {
      if (c.def.id === 'curse-jinx' && teamAlive.length > 0) {
        const victim = teamAlive[Math.floor(this.rng() * teamAlive.length)]
        victim.hp = Math.max(0, victim.hp - 20)
        logs.push(`Jinx Curse dealt 20 HP damage to ${victim.name}`)
        deck.banishPile.push(c)
      } else if (c.def.tags.includes('Ethereal')) {
        deck.banishPile.push(c)
      } else if (c.def.tags.includes('Retain')) {
        retained.push(c)
      } else {
        deck.discardPile.push(c)
      }
    }
    deck.hand = retained

    const oppSide: TeamSide = side === 'player' ? 'enemy' : 'player'
    const hasPoisonAmp = this.getTeam(oppSide).some(
      (u) => u.hp > 0 && (u.rune?.id === 'venom-spores' || u.rune?.id === 'dusk-thorns'),
    )
    for (const unit of this.getTeam(side)) {
      if (unit.hp <= 0) continue
      const poison = getStatusStacks(unit, 'poison')
      if (poison > 0) {
        const dmg = hasPoisonAmp ? Math.round(poison * 4.5) : poison * 3
        unit.hp = Math.max(0, unit.hp - dmg)
        decayStatus(unit, 'poison', 1)
        logs.push(`${unit.name} took ${dmg} Poison damage`)
      }
      const bleed = getStatusStacks(unit, 'bleed')
      if (bleed > 0 && unit.hp > 0) {
        unit.hp = Math.max(0, unit.hp - 15)
        decayStatus(unit, 'bleed', 1)
        logs.push(`${unit.name} took 15 Bleed damage`)
      }
      const leaf = getStatusStacks(unit, 'leaf')
      if (leaf > 0 && unit.hp > 0) {
        const res = applyOriginsHeal(unit, leaf * 5)
        decayStatus(unit, 'leaf', 1)
        if (res.healed > 0) logs.push(`${unit.name} healed +${res.healed} HP from Leaf`)
      }
      decayStatus(unit, 'weak', 1)
      decayStatus(unit, 'fragile', 1)
      decayStatus(unit, 'fury', 1)
    }

    this.checkWinner()
    if (this.state.winner) return { logs, bloodmoonDamage: 0, summonEvents }

    const nextSide: TeamSide = side === 'player' ? 'enemy' : 'player'
    if (side === 'enemy') {
      this.state.turn += 1
    }

    this.state.activeTeam = nextSide
    this.state.phase = nextSide === 'player' ? 'player_turn' : 'enemy_turn'

    let bloodmoonDamage = 0
    if (this.state.turn >= this.state.bloodmoon.startsAtTurn && side === 'enemy') {
      this.state.bloodmoon.active = true
      bloodmoonDamage = 15 + (this.state.turn - this.state.bloodmoon.startsAtTurn) * 10
      this.state.bloodmoon.damagePerTurn = bloodmoonDamage
      for (const u of [...this.state.playerTeam, ...this.state.enemyTeam]) {
        if (u.hp > 0) u.hp = Math.max(0, u.hp - bloodmoonDamage)
      }
      logs.push(`Bloodmoon deals ${bloodmoonDamage} HP damage to all Axies!`)
      this.checkWinner()
      if (this.state.winner) return { logs, bloodmoonDamage, summonEvents }
    }

    const nextTeam = this.getTeam(nextSide)
    for (const u of nextTeam) {
      u.shield = 0
    }
    this.applyStartOfTurnPassives(nextSide)

    // Asymmetric Energy Ramp: P1 1->2->3, P2 2->2->3 (+ Energy Shard T1)
    const p1Ramp = Math.min(MAX_ENERGY_CAP, this.state.turn)
    const p2Ramp = Math.min(MAX_ENERGY_CAP, Math.max(2, this.state.turn))
    if (nextSide === 'player') {
      this.state.playerMaxEnergy = p1Ramp + this.state.playerBurstBonusEnergy
      this.state.playerEnergy = this.state.playerMaxEnergy
      this.drawCards(this.state.playerDeck, HAND_DRAW_COUNT)
    } else {
      this.state.enemyMaxEnergy = p2Ramp + this.state.enemyBurstBonusEnergy
      this.state.enemyEnergy = this.state.enemyMaxEnergy
      this.drawCards(this.state.enemyDeck, HAND_DRAW_COUNT)
    }

    return { logs, bloodmoonDamage, summonEvents }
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
