import type { RosterStore } from '../engine'
import { STARTER_AXIES, toStarterRecord } from './starters'

export interface ProgressionStats {
  totalPets: number
  berriesFed: number
  dragPlayCount: number
  afkHarvested: number
  battleWins: number
  pureWins: number
  doubleBurstWins: number
  maxHappyFeedCount: number
  maxSingleBounce: number
  threeNappingDone: boolean
}

export interface MissionDef {
  id: string
  title: string
  desc: string
  secret?: boolean
  secretHint?: string
  rewardLabel: string
  unlockSanctuarySlots?: number
  unlockStarterId?: number
  rewardShards?: number
  check: (state: ProgressionState) => boolean
}

export interface ProgressionState {
  sandboxMode: boolean
  unlockedSanctuarySlots: number
  unlockedStarterIds: number[]
  loginStreak: number
  lastLoginDate: string
  claimedMissionIds: string[]
  stats: ProgressionStats
}

const STORAGE_KEY = 'vibeathon-origins-progression-v1'
export const SANDBOX_CODE = '1337'

function todayKey(): string {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function yesterdayKey(): string {
  const d = new Date(Date.now() - 86_400_000)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export const MISSIONS_CATALOG: MissionDef[] = [
  {
    id: 'login-day-1',
    title: 'Meadow Welcome (Day 1)',
    desc: 'Check into Lunacia Sanctuary.',
    rewardLabel: 'Sanctuary Slot 4 + 60 🌙',
    unlockSanctuarySlots: 4,
    rewardShards: 60,
    check: (s) => s.loginStreak >= 1,
  },
  {
    id: 'win-1',
    title: 'First Arena Victory',
    desc: 'Win 1 battle in Origins or Classic mode.',
    rewardLabel: 'Unlock Tripp & Ena + 60 🌙',
    unlockStarterId: 5,
    rewardShards: 60,
    check: (s) => s.stats.battleWins >= 1,
  },
  {
    id: 'pet-5',
    title: 'Gentle Caretaker',
    desc: 'Pet baby Axies 5 times in Sanctuary.',
    rewardLabel: 'Unlock Venoki + Sanctuary Slot 5',
    unlockSanctuarySlots: 5,
    unlockStarterId: 7,
    check: (s) => s.stats.totalPets >= 5,
  },
  {
    id: 'feed-5',
    title: 'Berry Harvest',
    desc: 'Feed 5 berries to Sanctuary Axies.',
    rewardLabel: 'Unlock Momo',
    unlockStarterId: 12,
    check: (s) => s.stats.berriesFed >= 5,
  },
  {
    id: 'drag-5',
    title: 'Playtime Toss',
    desc: 'Pick up and drop Axies 5 times in the meadow.',
    rewardLabel: 'Unlock Pomodoro + Sanctuary Slot 6',
    unlockSanctuarySlots: 6,
    unlockStarterId: 17,
    check: (s) => s.stats.dragPlayCount >= 5,
  },
  {
    id: 'login-day-2',
    title: 'Daily Check-In (Day 2)',
    desc: 'Reach a 2-day login streak.',
    rewardLabel: 'Unlock Noir',
    unlockStarterId: 23,
    check: (s) => s.loginStreak >= 2,
  },
  {
    id: 'afk-50',
    title: 'Moonlight Farmer',
    desc: 'Harvest 50 Moonshards from AFK Sanctuary.',
    rewardLabel: 'Unlock Rouge + Sanctuary Slot 7',
    unlockSanctuarySlots: 7,
    unlockStarterId: 24,
    check: (s) => s.stats.afkHarvested >= 50,
  },
  {
    id: 'win-3',
    title: 'Arena Contender',
    desc: 'Win 3 battles.',
    rewardLabel: 'Unlock Mít',
    unlockStarterId: 25,
    check: (s) => s.stats.battleWins >= 3,
  },
  {
    id: 'pet-15',
    title: 'Best Friend Forever',
    desc: 'Pet baby Axies 15 times.',
    rewardLabel: 'Unlock Machito + Sanctuary Slot 8',
    unlockSanctuarySlots: 8,
    unlockStarterId: 18,
    check: (s) => s.stats.totalPets >= 15,
  },
  {
    id: 'feed-20',
    title: 'Lunacia Chef',
    desc: 'Feed 20 berries in Sanctuary.',
    rewardLabel: 'Unlock Bard',
    unlockStarterId: 20,
    check: (s) => s.stats.berriesFed >= 20,
  },
  {
    id: 'login-day-3',
    title: 'Dedicated Keeper (Day 3)',
    desc: 'Reach a 3-day login streak.',
    rewardLabel: 'Unlock Shillin',
    unlockStarterId: 11,
    check: (s) => s.loginStreak >= 3,
  },
  {
    id: 'win-5',
    title: 'Lunacia Champion',
    desc: 'Win 5 battles.',
    rewardLabel: 'Unlock Hope + 120 🌙',
    unlockStarterId: 19,
    rewardShards: 120,
    check: (s) => s.stats.battleWins >= 5,
  },
  // Secret Missions (hidden as ??? until triggered)
  {
    id: 'secret-bounce-10',
    title: 'Trampoline Star',
    desc: 'Bounce a single Axie 10 times in the Sanctuary.',
    secret: true,
    secretHint: '??? (A playful meadow companion loves bouncing high)',
    rewardLabel: 'Unlock Xia',
    unlockStarterId: 21,
    check: (s) => s.stats.maxSingleBounce >= 10,
  },
  {
    id: 'secret-feast-90',
    title: 'Royal Berry Feast',
    desc: 'Feed 5 Axies while they are above 90% Happiness.',
    secret: true,
    secretHint: '??? (Only already-joyful Axies appreciate this feast)',
    rewardLabel: 'Unlock Bing',
    unlockStarterId: 22,
    check: (s) => s.stats.maxHappyFeedCount >= 5,
  },
  {
    id: 'secret-nap-trio',
    title: 'Slumber Party',
    desc: 'Have 3 Axies napping together in the Sanctuary.',
    secret: true,
    secretHint: '??? (Three sleepyheads under the Lunacia sun)',
    rewardLabel: 'Unlock Shufen (Dusk)',
    unlockStarterId: 15,
    check: (s) => s.stats.threeNappingDone,
  },
  {
    id: 'secret-pure-win',
    title: 'Purist Tactician',
    desc: 'Win a match with a Pure-Class Archetype team.',
    secret: true,
    secretHint: '??? (Victory with all 3 Axies sharing one class)',
    rewardLabel: 'Unlock Temujin (Dawn)',
    unlockStarterId: 14,
    check: (s) => s.stats.pureWins >= 1,
  },
  {
    id: 'secret-double-burst',
    title: 'Overcharged Burst',
    desc: 'Trigger Energy Burst 2x in a single match.',
    secret: true,
    secretHint: '??? (Two Energy Bursts in one battle)',
    rewardLabel: '+200 🌙 Bonus',
    rewardShards: 200,
    check: (s) => s.stats.doubleBurstWins >= 1,
  },
]

export class ProgressionStore {
  state: ProgressionState

  constructor() {
    this.state = this.load()
    this.recordDailyLogin()
  }

  private getStorage(): Storage | null {
    try {
      return typeof globalThis.localStorage !== 'undefined' ? globalThis.localStorage : null
    } catch {
      return null
    }
  }

  private defaultState(): ProgressionState {
    return {
      sandboxMode: false,
      unlockedSanctuarySlots: 3,
      unlockedStarterIds: [1, 2, 3],
      loginStreak: 1,
      lastLoginDate: todayKey(),
      claimedMissionIds: [],
      stats: {
        totalPets: 0,
        berriesFed: 0,
        dragPlayCount: 0,
        afkHarvested: 0,
        battleWins: 0,
        pureWins: 0,
        doubleBurstWins: 0,
        maxHappyFeedCount: 0,
        maxSingleBounce: 0,
        threeNappingDone: false,
      },
    }
  }

  private load(): ProgressionState {
    const store = this.getStorage()
    if (store) {
      const raw = store.getItem(STORAGE_KEY)
      if (raw) {
        try {
          const parsed = JSON.parse(raw) as Partial<ProgressionState>
          const base = this.defaultState()
          return {
            ...base,
            ...parsed,
            stats: { ...base.stats, ...(parsed.stats ?? {}) },
          }
        } catch {
          /* fall back */
        }
      }
    }
    const init = this.defaultState()
    this.save(init)
    return init
  }

  save(next = this.state) {
    this.state = next
    const store = this.getStorage()
    if (store) {
      store.setItem(STORAGE_KEY, JSON.stringify(next))
    }
  }

  recordDailyLogin() {
    const today = todayKey()
    if (this.state.lastLoginDate === today) return
    this.state.loginStreak =
      this.state.lastLoginDate === yesterdayKey() ? this.state.loginStreak + 1 : 1
    this.state.lastLoginDate = today
    this.save()
  }

  isSandbox(): boolean {
    return this.state.sandboxMode
  }

  getMaxSanctuarySlots(): number {
    return this.state.sandboxMode ? 8 : Math.min(8, Math.max(3, this.state.unlockedSanctuarySlots))
  }

  trySetSandboxCode(code: string, roster?: RosterStore): { ok: boolean; enabled: boolean } {
    if (code.trim() !== SANDBOX_CODE) {
      return { ok: false, enabled: this.state.sandboxMode }
    }
    this.state.sandboxMode = !this.state.sandboxMode
    if (this.state.sandboxMode && roster) {
      this.unlockAllStarters(roster)
    }
    this.save()
    return { ok: true, enabled: this.state.sandboxMode }
  }

  unlockAllStarters(roster: RosterStore) {
    for (const def of STARTER_AXIES) {
      if (!this.state.unlockedStarterIds.includes(def.axieId)) {
        this.state.unlockedStarterIds.push(def.axieId)
      }
      const rec = toStarterRecord(def)
      if (!roster.get(rec.id)) {
        roster.upsert(rec)
      }
    }
    this.state.unlockedSanctuarySlots = 8
    this.save()
  }

  evaluateMissions(
    roster: RosterStore,
    onRewardShards?: (amount: number) => void,
  ): MissionDef[] {
    const newlyCompleted: MissionDef[] = []
    for (const m of MISSIONS_CATALOG) {
      if (this.state.claimedMissionIds.includes(m.id)) continue
      if (!m.check(this.state)) continue

      this.state.claimedMissionIds.push(m.id)
      if (m.unlockSanctuarySlots && m.unlockSanctuarySlots > this.state.unlockedSanctuarySlots) {
        this.state.unlockedSanctuarySlots = Math.min(8, m.unlockSanctuarySlots)
      }
      if (m.unlockStarterId) {
        if (!this.state.unlockedStarterIds.includes(m.unlockStarterId)) {
          this.state.unlockedStarterIds.push(m.unlockStarterId)
        }
        const def = STARTER_AXIES.find((s) => s.axieId === m.unlockStarterId)
        if (def) {
          const rec = toStarterRecord(def)
          if (!roster.get(rec.id)) roster.upsert(rec)
        }
      }
      if (m.rewardShards && onRewardShards) {
        onRewardShards(m.rewardShards)
      }
      newlyCompleted.push(m)
    }
    if (newlyCompleted.length > 0) this.save()
    return newlyCompleted
  }
}
