import type { PartSlot } from '../engine/types'

export const MAX_BOND_LEVEL = 60
export const DAILY_BOND_XP_CAP = 150

export const BOND_PET_XP = 8
export const BOND_PET_COOLDOWN_MS = 30 * 60_000
export const BOND_PET_MAX_HAPPINESS = 95

export const BOND_FEED_XP = 15
export const BOND_FEED_PAID_COST = 5
export const BOND_FEED_PAID_COOLDOWN_MS = 2 * 3_600_000
export const BOND_FEED_FREE_COOLDOWN_MS = 4 * 3_600_000
export const BOND_FEED_MAX_HUNGER = 85

export const BOND_PLAY_XP = 12
export const BOND_PLAY_COOLDOWN_MS = 1 * 3_600_000
export const BOND_PLAY_MAX_HAPPINESS = 95

export const BOND_BATTLE_WIN_XP = 18

export const AFK_BOND_XP_PER_HR = 3
export const AFK_BANK_MAX_HOURS = 12
export const AFK_BOND_MIN_STAT = 60

export const HUNGER_DECAY_PER_HR = 4
export const HAPPINESS_DECAY_PER_HR = 3

export interface BondCooldowns {
  petUntil: number
  feedUntil: number
  playUntil: number
}

export interface EvolvingPartState {
  slot: PartSlot
  startedAt: number
  endsAt: number
}

export interface AxieBondState {
  bondLevel: number
  bondXp: number
  dailyBondXpEarned: number
  dailyBondDate: string
  cooldowns: BondCooldowns
  evolvingPart: EvolvingPartState | null
  lastDecayAt: number
}

export function getLocalDateKey(now = Date.now()): string {
  const d = new Date(now)
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function xpToNextBondLevel(level: number): number {
  if (level >= MAX_BOND_LEVEL) return 0
  const clamped = Math.max(1, Math.floor(level))
  return Math.round(20 + 4.5 * clamped + 0.045 * clamped * clamped)
}

export function createDefaultBondState(now = Date.now()): AxieBondState {
  return {
    bondLevel: 1,
    bondXp: 0,
    dailyBondXpEarned: 0,
    dailyBondDate: getLocalDateKey(now),
    cooldowns: {
      petUntil: 0,
      feedUntil: 0,
      playUntil: 0,
    },
    evolvingPart: null,
    lastDecayAt: now,
  }
}

export function normalizeBondState(
  raw: Partial<AxieBondState> & { bondXp?: number },
  now = Date.now(),
): AxieBondState {
  const today = getLocalDateKey(now)
  const level = Math.max(1, Math.min(MAX_BOND_LEVEL, Math.floor(raw.bondLevel ?? 1)))
  let xp = Math.max(0, Math.floor(raw.bondXp ?? 0))
  let lvl = level
  while (lvl < MAX_BOND_LEVEL && xp >= xpToNextBondLevel(lvl)) {
    xp -= xpToNextBondLevel(lvl)
    lvl += 1
  }
  if (lvl >= MAX_BOND_LEVEL) xp = 0

  const sameDay = raw.dailyBondDate === today
  return {
    bondLevel: lvl,
    bondXp: xp,
    dailyBondXpEarned: sameDay ? Math.max(0, Math.floor(raw.dailyBondXpEarned ?? 0)) : 0,
    dailyBondDate: today,
    cooldowns: {
      petUntil: raw.cooldowns?.petUntil ?? 0,
      feedUntil: raw.cooldowns?.feedUntil ?? 0,
      playUntil: raw.cooldowns?.playUntil ?? 0,
    },
    evolvingPart: raw.evolvingPart ?? null,
    lastDecayAt: raw.lastDecayAt ?? now,
  }
}

export function ensureDailyBondReset(state: AxieBondState, now = Date.now()): void {
  const today = getLocalDateKey(now)
  if (state.dailyBondDate !== today) {
    state.dailyBondDate = today
    state.dailyBondXpEarned = 0
  }
}

export function applyRealTimeNeglectDecay(
  pet: { hunger: number; happiness: number; lastDecayAt: number },
  now = Date.now(),
  opts: { decayMult?: number } = {},
): { elapsedHours: number } {
  const prev = pet.lastDecayAt || now
  const elapsedMs = Math.max(0, now - prev)
  const elapsedHours = elapsedMs / 3_600_000
  const decayMult = typeof opts.decayMult === 'number' ? Math.max(0.25, opts.decayMult) : 1
  if (elapsedHours > 0.001) {
    pet.hunger = Math.max(
      0,
      Number((pet.hunger - elapsedHours * HUNGER_DECAY_PER_HR * decayMult).toFixed(2)),
    )
    pet.happiness = Math.max(
      0,
      Number((pet.happiness - elapsedHours * HAPPINESS_DECAY_PER_HR * decayMult).toFixed(2)),
    )
    pet.lastDecayAt = now
  }
  return { elapsedHours }
}

export interface NeglectMultipliers {
  shardMult: number
  bondMult: number
  status: 'thriving' | 'normal' | 'neglected' | 'starving'
}

export function getNeglectMultipliers(hunger: number, happiness: number): NeglectMultipliers {
  if (hunger < 10 || happiness < 10) {
    return { shardMult: 0.5, bondMult: 0, status: 'starving' }
  }
  if (hunger < 30 || happiness < 30) {
    return { shardMult: 0.5, bondMult: 0.5, status: 'neglected' }
  }
  if (hunger > AFK_BOND_MIN_STAT && happiness > AFK_BOND_MIN_STAT) {
    return { shardMult: 1.0, bondMult: 1.0, status: 'thriving' }
  }
  return { shardMult: 1.0, bondMult: 0, status: 'normal' }
}

export interface BondXpGrantResult {
  gained: number
  levelsGained: number
  newLevel: number
  newXp: number
  dailyEarned: number
  dailyRemaining: number
  capped: boolean
}

export function grantBondXp(
  state: AxieBondState,
  rawXp: number,
  now = Date.now(),
  opts: { sandbox?: boolean } = {},
): BondXpGrantResult {
  ensureDailyBondReset(state, now)
  if (state.bondLevel >= MAX_BOND_LEVEL || rawXp <= 0) {
    return {
      gained: 0,
      levelsGained: 0,
      newLevel: state.bondLevel,
      newXp: state.bondXp,
      dailyEarned: state.dailyBondXpEarned,
      dailyRemaining: Math.max(0, DAILY_BOND_XP_CAP - state.dailyBondXpEarned),
      capped: state.dailyBondXpEarned >= DAILY_BOND_XP_CAP,
    }
  }

  const remainingCap = opts.sandbox
    ? rawXp
    : Math.max(0, DAILY_BOND_XP_CAP - state.dailyBondXpEarned)
  const gained = Math.min(Math.floor(rawXp), remainingCap)
  const startLevel = state.bondLevel

  if (gained > 0) {
    if (!opts.sandbox) {
      state.dailyBondXpEarned += gained
    }
    state.bondXp += gained
    while (state.bondLevel < MAX_BOND_LEVEL) {
      const needed = xpToNextBondLevel(state.bondLevel)
      if (state.bondXp < needed) break
      state.bondXp -= needed
      state.bondLevel += 1
    }
    if (state.bondLevel >= MAX_BOND_LEVEL) {
      state.bondLevel = MAX_BOND_LEVEL
      state.bondXp = 0
    }
  }

  return {
    gained,
    levelsGained: state.bondLevel - startLevel,
    newLevel: state.bondLevel,
    newXp: state.bondXp,
    dailyEarned: state.dailyBondXpEarned,
    dailyRemaining: Math.max(0, DAILY_BOND_XP_CAP - state.dailyBondXpEarned),
    capped: !opts.sandbox && state.dailyBondXpEarned >= DAILY_BOND_XP_CAP,
  }
}

export function computeAfkBondXp(
  hunger: number,
  happiness: number,
  elapsedHours: number,
): number {
  const cappedHours = Math.min(AFK_BANK_MAX_HOURS, Math.max(0, elapsedHours))
  if (cappedHours <= 0) return 0
  if (hunger <= AFK_BOND_MIN_STAT || happiness <= AFK_BOND_MIN_STAT) return 0
  return Math.floor(cappedHours * AFK_BOND_XP_PER_HR)
}

export function formatRemainingTime(untilMs: number, now = Date.now()): string {
  const diff = Math.max(0, untilMs - now)
  if (diff <= 0) return 'Ready'
  const totalSec = Math.ceil(diff / 1000)
  const hours = Math.floor(totalSec / 3600)
  const mins = Math.floor((totalSec % 3600) / 60)
  const secs = totalSec % 60
  if (hours >= 24) {
    const days = Math.floor(hours / 24)
    const remH = hours % 24
    return `${days}d ${remH}h`
  }
  if (hours > 0) return `${hours}h ${String(mins).padStart(2, '0')}m`
  if (mins > 0) return `${mins}m ${String(secs).padStart(2, '0')}s`
  return `${secs}s`
}
