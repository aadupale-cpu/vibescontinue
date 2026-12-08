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

export type TeamSide = 'player' | 'enemy'

export type BattleRuleset = 'origins' | 'classic'

export type SummonId = 'trunk' | 'mavis' | 'clover' | 'robin'

export type SummonSlot = 'front' | 'back'

export type CardTag =
  | 'Retain'
  | 'Banish'
  | 'Innate'
  | 'Secret'
  | 'Power'
  | 'Curse'
  | 'Unplayable'
  | 'Ethereal'

export type CardKeyword = CardTag

export type StatusId =
  | 'rage'
  | 'fury'
  | 'bubble'
  | 'bleed'
  | 'weak'
  | 'fragile'
  | 'poison'
  | 'feather'
  | 'leaf'
  | 'taunt'

export type TargetType =
  | 'enemy'
  | 'enemy_backdoor'
  | 'ally'
  | 'self'
  | 'all_enemies'
  | 'all_allies'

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

export interface CardDef {
  id: string
  name: string
  axieClass: AxieClass
  partSlot: PartSlot
  artUrl: string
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
  addCurseKind?: 'goo' | 'jinx' | 'daze' | 'void'
  cleanse?: number
  summon?: { id: SummonId; slot?: SummonSlot }
  generateFeatherDaggers?: number
  nutScale?: boolean
  banishScalePerCard?: number
  cursePayoffPerCard?: number
  burstFragments?: number
}

export interface CardInstance {
  uid: string
  def: CardDef
  ownerAxieId: string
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
  morph?: PartMorphState | null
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
  morph?: PartMorphState | null
  team: TeamSide
  slot: 0 | 1 | 2
  hp: number
  maxHp: number
  shield: number
  rune: RuneDef | null
  charms: CharmDef[]
  statuses: StatusEffect[]
  secrets: SecretTrap[]
  powers: PowerAura[]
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
}

export interface BattleState {
  ruleset: BattleRuleset
  turn: number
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
}

export interface TargetOutcome {
  unit: AxieUnit | SummonUnit
  isSummon?: boolean
  damageDealt: number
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

export interface PlayCardResult {
  attacker: AxieUnit
  targets: TargetOutcome[]
  secretsTriggered: SecretTriggeredOutcome[]
  card: CardInstance
  vfxId: string
  energyBurstTriggered: boolean
  summoned?: SummonUnit
  summary: string
}
