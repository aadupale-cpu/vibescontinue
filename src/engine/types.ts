export type AxieClass =
  | 'Aquatic'
  | 'Beast'
  | 'Bird'
  | 'Bug'
  | 'Plant'
  | 'Reptile'
  | 'Mech'
  | 'Dawn'
  | 'Dusk'

export type PartSlot = 'Eyes' | 'Ears' | 'Horn' | 'Mouth' | 'Back' | 'Tail'

export type PartStage = 1 | 2

export type PartVariant = 'normal' | 'nightmare' | 'shiny_nightmare'

export type PartStagesMap = Partial<Record<PartSlot, PartStage>>

export type PartVariantsMap = Partial<Record<PartSlot, PartVariant>>

export type NightmareAccessoryId = 'bloodmaw' | 'eyewyrm' | 'nightbloom'

export type TeamSide = 'player' | 'enemy'

export type GridPosIndex = 0 | 1 | 2 | 3 | 4 | 5

export type BattleRuleset = 'origins' | 'classic'

export type SummonId =
  | 'trunk'
  | 'mavis'
  | 'clover'
  | 'robin'
  | 'mushroom'
  | 'crab'
  | 'fruitsloth'
  | 'sparrow'

export type SummonSlot = 'front' | 'back'

export type CardTag =
  | 'Retain'
  | 'Banish'
  | 'Exile'
  | 'Fade'
  | 'Degrade'
  | 'Initial'
  | 'Ambush'
  | 'Innate'
  | 'Secret'
  | 'Power'
  | 'Spear'
  | 'Curse'
  | 'Unplayable'
  | 'Ethereal'

export type CardKeyword = CardTag

export type StatusId =
  | 'rage'
  | 'fury'
  | 'bubble'
  | 'bubble_bomb'
  | 'bleed'
  | 'weak'
  | 'fragile'
  | 'vulnerable'
  | 'heal_block'
  | 'sleep'
  | 'fear'
  | 'poison'
  | 'feather'
  | 'orange_feather'
  | 'leaf'
  | 'taunt'
  | 'stealth'
  | 'cocoon'
  | 'cunning'
  | 'stunned'
  | 'hex'
  | 'cleanser'
  | 'alert'
  | 'dmg_boost'
  | 'healing_boost'
  | 'shield_boost'
  | 'death_mark'
  | 'doubt'
  | 'disarmed'
  | 'silence'
  | 'spike'
  | 'bloodspike'
  | 'bulwark'
  | 'meditate'
  | 'silence_whisper'
  | 'cuckoo'
  | 'good_luck'
  | 'turnip_rocket'

export type TargetType =
  | 'enemy'
  | 'enemy_backdoor'
  | 'ally'
  | 'any'
  | 'self'
  | 'all_enemies'
  | 'all_allies'
  | 'none'
  | 'arena'

export interface CardStatusApply {
  id: StatusId
  name: string
  stacks: number
  kind: 'buff' | 'debuff'
  target: 'self' | 'target'
}

export interface SecretEffect {
  name: string
  shieldOnHit: number
  reflectDamage: number
  applyWeak?: number
}

export interface PowerEffect {
  id: string
  name: string
  bonusDamage?: number
  turnStartShield?: number
  turnStartHeal?: number
}

export type CardInteractionKind =
  | 'scry'
  | 'pick_to_hand'
  | 'pick_to_top'
  | 'pick_from_banish'
  | 'discard_from_hand'
  | 'banish_from_hand'
  | 'copy_from_hand'
  | 'peek_enemy_draw'
  | 'peek_enemy_hand'

export type PendingChoiceType = 'scry' | 'seek' | 'discard' | 'banish' | 'copy' | 'peek_enemy_draw' | 'peek_enemy_hand'

export type PendingChoiceAction =
  | 'scry_to_hand'
  | 'scry_to_top'
  | 'seek_to_hand'
  | 'seek_to_top'
  | 'seek_from_banish'
  | 'discard_hand'
  | 'banish_hand'
  | 'copy_hand'
  | 'enemy_draw_discard'
  | 'reveal_only'

export interface CardInteractionSpec {
  kind: CardInteractionKind
  count: number
  minSelect?: number
  maxSelect: number
  filterClass?: AxieClass
  filterName?: string
  bonusOnSkillDiscard?: number
}

export interface PendingChoice {
  id: string
  type: PendingChoiceType
  side: TeamSide
  sourceCardName: string
  prompt: string
  subtitle: string
  options: CardInstance[]
  minPick: number
  maxPick: number
  onResolveAction: PendingChoiceAction
  bonusOnSkillDiscard?: number
}

export type PendingCardInteraction = PendingChoice

export type HitTargetMode = 'single' | 'randomEnemy' | 'aoeAllEnemies'

export interface CardDef {
  id: string
  name: string
  axieClass: AxieClass
  partSlot: PartSlot
  artUrl: string
  stage?: PartStage
  cost: number
  damage: number
  shield: number
  heal: number
  vfxId: string
  targetType: TargetType
  tags: CardTag[]
  description: string
  statusApply?: CardStatusApply
  secretEffect?: SecretEffect
  powerEffect?: PowerEffect
  drawCards?: number
  gainEnergy?: number
  addCurseToEnemy?: boolean
  addCurseKind?: 'goo' | 'jinx' | 'daze' | 'void' | 'confused' | 'burn' | 'blackmail'
  addCurseDest?: 'draw' | 'discard'
  generateToolCard?: 'pure-water' | 'strawberry' | 'feather-dagger' | 'energy-shard' | 'revenge' | 'forest-breath' | 'lumber-shield'
  detect?: number
  purify?: number
  reverseHealOnEnemy?: boolean
  spikeSpray?: boolean
  hits?: number
  hitTargetMode?: HitTargetMode
  littleOwlScaling?: boolean
  wingHornDaggerTrigger?: boolean
  consumeFeatherForHits?: number
  furyBonusDamage?: number
  bulwarkGrant?: number
  turnipRocketTurns?: number
  spendRemainingEnergy?: boolean
  poisonScale?: number
  roundScale?: number
  discardEnemyHand?: number
  destroyEnemyFragments?: number
  stealFragments?: number
  consumeFragments?: {
    max: number
    healPerFragment?: number
    bonusEnergyAtMax?: number
  }
  dispelStacks?: number
  copyCardToHand?: boolean
  cardInteraction?: CardInteractionSpec
  cleanse?: number
  summon?: { id: SummonId; slot?: SummonSlot }
  generateFeatherDaggers?: number
  nutScale?: boolean
  banishScalePerCard?: number
  cursePayoffPerCard?: number
  burstFragments?: number
  gainFragments?: number
}

export interface CardInstance {
  uid: string
  def: CardDef
  ownerAxieId: string | null
  kept?: boolean
}

export interface RuneDef {
  id: string
  name: string
  axieClass: AxieClass | 'Neutral'
  description: string
}

export interface CharmDef {
  id: string
  name: string
  axieClass: AxieClass | 'Neutral'
  description: string
}

export interface StatusEffect {
  id: StatusId
  name: string
  stacks: number
  kind: 'buff' | 'debuff'
  undispellable?: boolean
}

export interface SecretTrap {
  id: string
  name: string
  shieldOnHit: number
  reflectDamage: number
  applyWeak?: number
}

export interface PowerAura {
  id: string
  name: string
  description?: string
  bonusDamage?: number
  turnStartShield?: number
  turnStartHeal?: number
}

export interface AxieComboSpec {
  body: string
  eyes: string
  ears: string
  horn: string
  mouth: string
  back: string
  tail: string
  colorVariant: number
}

export interface PartMorphState {
  slot: PartSlot
  morphedPartKey: string
  morphedClass: AxieClass
  battlesLeft: number
}

export interface GeneAlleleTriad<T = string> {
  d: T
  r1: T
  r2: T
}

export interface AxieMendelianGenes {
  eyes: GeneAlleleTriad<string>
  ears: GeneAlleleTriad<string>
  horn: GeneAlleleTriad<string>
  mouth: GeneAlleleTriad<string>
  back: GeneAlleleTriad<string>
  tail: GeneAlleleTriad<string>
  bodyShape: GeneAlleleTriad<string>
  color: GeneAlleleTriad<number>
}

export interface CustomAxieRecord {
  id: string
  name: string
  axieClass: AxieClass
  combo: AxieComboSpec
  runeId: string | null
  charmIds: string[]
  cardCharms?: Partial<Record<PartSlot, string | null>>
  rarity?: 'Rare' | 'Epic' | 'SSR'
  starterAxieId?: number
  awakened?: boolean
  partStages?: PartStagesMap
  partVariants?: PartVariantsMap
  nightmareDevolutions?: number
  nightmareAccessory?: NightmareAccessoryId | null
  morph?: PartMorphState | null
  morphs?: PartMorphState[]
  classMorph?: AxieClass | null
  genes?: AxieMendelianGenes
  parentIds?: [string, string] | null
  breedCount?: number
  createdAt: number
}

export interface AxieUnit {
  id: string
  name: string
  axieClass: AxieClass
  genes: string
  combo?: AxieComboSpec
  chimeraId?: string
  starterAxieId?: number
  awakened?: boolean
  partStages?: PartStagesMap
  partVariants?: PartVariantsMap
  nightmareAccessory?: NightmareAccessoryId | null
  morph?: PartMorphState | null
  morphs?: PartMorphState[]
  classMorph?: AxieClass | null
  team: TeamSide
  slot: 0 | 1 | 2
  posIndex?: GridPosIndex
  hp: number
  maxHp: number
  charmHpApplied?: boolean
  shield: number
  rune: RuneDef | null
  charms: CharmDef[]
  cardCharms?: Partial<Record<PartSlot, string | null>>
  statuses: StatusEffect[]
  secrets: SecretTrap[]
  powers: PowerAura[]
  lastStandUsed?: boolean
  guardianAngelUsed?: boolean
  sacredFeatherUsed?: boolean
  furyActive?: boolean
  furyDrewThisTurn?: boolean
  featherDescendUsedThisTurn?: boolean
  bleedTriggeredThisTurn?: boolean
  spikeDmgAccumulator?: number
  littleOwlBonusHits?: number
  turnipRocket?: { turns: number; dmg: number }
}

export interface EnergyBurstState {
  fragments: number
  maxFragments: number
  level: number
  burstReady: boolean
}

export interface BloodmoonState {
  turn: number
  startsAtTurn: number
  active: boolean
  damagePerTurn: number
}

export type BattlePhase = 'player_turn' | 'enemy_turn' | 'victory' | 'defeat'

export interface TeamDeckState {
  drawPile: CardInstance[]
  hand: CardInstance[]
  discardPile: CardInstance[]
  banishPile: CardInstance[]
}

export interface SummonDef {
  id: SummonId
  name: string
  slot: SummonSlot
  maxHp: number
  taunt: boolean
  assetFolder: string
  assetBase: string
  description: string
}

export interface SummonUnit {
  id: string
  summonId: SummonId
  name: string
  team: TeamSide
  slot: SummonSlot
  hp: number
  maxHp: number
  shield: number
  taunt: boolean
  assetFolder: string
  assetBase: string
  statuses: StatusEffect[]
  deathAoEDmg?: number
  robinDmg?: number
  cloverGrantsLeft?: number
}

export interface BattleState {
  ruleset: BattleRuleset
  turn: number
  turnCount: { player: number; enemy: number }
  cardsPlayedThisTurn?: { player: number; enemy: number }
  battleEnded?: boolean
  isAnimating?: boolean
  isResolving?: boolean
  keepUsedThisTurn: { player: number; enemy: number }
  phase: BattlePhase
  activeTeam: TeamSide
  winner: TeamSide | null
  playerEnergy: number
  playerMaxEnergy: number
  playerBurstBonusEnergy: number
  enemyEnergy: number
  enemyMaxEnergy: number
  enemyBurstBonusEnergy: number
  playerBurst: EnergyBurstState
  enemyBurst: EnergyBurstState
  bloodmoon: BloodmoonState
  playerTeam: AxieUnit[]
  enemyTeam: AxieUnit[]
  playerSummons: SummonUnit[]
  enemySummons: SummonUnit[]
  playerDeck: TeamDeckState
  enemyDeck: TeamDeckState
  nutBonus: { player: number; enemy: number }
  discardCount: { player: number; enemy: number }
  furyDrawUsedThisTurn?: Record<string, boolean>
  pendingChoice: PendingChoice | null
}

export interface TargetOutcome {
  unit: AxieUnit | SummonUnit
  isSummon?: boolean
  damageDealt: number
  pureDamageDealt?: number
  shieldBlocked: number
  healed: number
  shieldGained: number
  ko: boolean
}

export interface SecretTriggeredOutcome {
  ownerId: string
  secretName: string
  reflectDamage: number
  shieldGained: number
}

export interface HitStepOutcome {
  hitIndex: number
  targetId: string
  isSummon?: boolean
  damageDealt: number
  shieldBlocked: number
  ko: boolean
  hpAfter: number
  shieldAfter: number
  generatedDagger?: boolean
}

export interface PoisonTickEvent {
  unitId: string
  unitName: string
  damage: number
  stacksBefore: number
  stacksAfter: number
  negatedBySilenceWhisper?: boolean
  ko: boolean
}

export interface PlayCardResult {
  attacker: AxieUnit
  targets: TargetOutcome[]
  hitSteps?: HitStepOutcome[]
  effectiveHits?: number
  daggersAdded?: number
  poisonAppliedTargetIds?: string[]
  reverseHealSplash?: Array<{ unitId: string; damage: number; ko: boolean }>
  secretsTriggered: SecretTriggeredOutcome[]
  card: CardInstance
  vfxId: string
  energyBurstTriggered: boolean
  energyBurstLevel?: number
  energyBurstDrewCard?: boolean
  furyTransformedUnitIds?: string[]
  bubbleBombUnitIds?: string[]
  gooOutcome?: 'exiled' | 'discarded'
  blackmailTargetId?: string
  summoned?: SummonUnit
  summary: string
}
