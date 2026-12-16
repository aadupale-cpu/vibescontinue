export type GoalCategory = 'daily' | 'act1' | 'act2' | 'act3' | 'custom'

export interface CareerGoalItem {
  id: string
  category: GoalCategory
  title: string
  detail: string
  deadline?: string
  rewardShards: number
  isBoss?: boolean
  custom?: boolean
}

export interface CareerGoalsState {
  completedIds: string[]
  dailyDate: string
  dailyCompletedIds: string[]
  dailyStreak: number
  lastStreakDate: string
  monthlyUsd: number
  targetUsd: number
  customGoals: CareerGoalItem[]
  notesById: Record<string, string>
}

const STORAGE_KEY = 'vibeathon-career-goals-v1'

export function todayIsoDate(): string {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function yesterdayIsoDate(): string {
  const d = new Date(Date.now() - 86_400_000)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export const DEFAULT_GOALS: CareerGoalItem[] = [
  // Daily Repeatable Cashflow & Discipline Quests
  {
    id: 'daily-apply-1',
    category: 'daily',
    title: 'Submit 1 Tailored Application',
    detail: 'Alignerr, Turing STEM, OpenTrain AI, MedCruit, Mindrift, Outlier, or Remote Ops/Support.',
    rewardShards: 80,
  },
  {
    id: 'daily-prep-30',
    category: 'daily',
    title: '30-Min Screening / IELTS Drill',
    detail: 'Zara AI spoken prep, Outlier Python/rubric practice, or IELTS Academic Writing/Speaking.',
    rewardShards: 50,
  },
  {
    id: 'daily-no-tinker',
    category: 'daily',
    title: 'Zero Unpaid Tinkering Discipline',
    detail: 'Kept Agent Valley frozen at v16.6 and prioritized paid work & applications today.',
    rewardShards: 40,
  },

  // Act I — Cashflow Sprint (Dec 16–31, 2026)
  {
    id: 'act1-urgent-dec18',
    category: 'act1',
    title: 'Clear Urgent Dec 18 Applications',
    detail: 'Submit Ashby APAC Technical Support + KIS HCMC applications.',
    deadline: 'Dec 18, 2026',
    rewardShards: 120,
  },
  {
    id: 'act1-top5-remote',
    category: 'act1',
    title: 'Submit Top 5 Remote AI/STEM Eval Pools',
    detail: 'Complete profiles & applications on Alignerr, Turing STEM, OpenTrain AI, MedCruit, and Mindrift.',
    deadline: 'Dec 22, 2026',
    rewardShards: 160,
  },
  {
    id: 'act1-zara-pass',
    category: 'act1',
    title: 'Pass First Screening / Calibration',
    detail: 'Pass Zara AI interview (Alignerr/micro1) or Outlier onboarding calibration without flags.',
    deadline: 'Dec 26, 2026',
    rewardShards: 180,
  },
  {
    id: 'act1-ielts-book',
    category: 'act1',
    title: 'Book & Sit IELTS Academic (HCMC)',
    detail: 'Target >= 6.5 overall (4,664,000 VND) to unlock Thailand KET/BFITS & AIT scholarships.',
    deadline: 'Dec 31, 2026',
    rewardShards: 160,
  },
  {
    id: 'act1-chem-demo',
    category: 'act1',
    title: 'Record 3-Min Chemistry Demo Video',
    detail: 'Film Atomic Structure beginner lesson kit for Thailand BFITS/KET outreach.',
    deadline: 'Dec 31, 2026',
    rewardShards: 100,
  },
  {
    id: 'act1-boss-1000',
    category: 'act1',
    title: 'BOSS: Hit $1,000/Month Remote Cashflow',
    detail: 'Clear your $1,000/mo monthly target across remote AI eval, ops, or support contracts.',
    deadline: 'Jan 31, 2027',
    rewardShards: 350,
    isBoss: true,
  },

  // Act II — Manila Paperwork Fast-Track (Jan–Mar 2027)
  {
    id: 'act2-uplb-tcg',
    category: 'act2',
    title: 'Secure UPLB GWA / TOR & 2 Referees',
    detail: 'Verify cumulative GPA/GWA and lock in 2 recommendation letters for AIT/scholarships.',
    deadline: 'Jan 31, 2027',
    rewardShards: 120,
  },
  {
    id: 'act2-diploma-apostille',
    category: 'act2',
    title: 'UPLB Diploma + CHED eCAV + Digital eApostille',
    detail: 'Collect unlaminated UPLB diploma, file online CHED eCAV (PHP 80) + Digital DFA eApostille (PHP 200).',
    deadline: 'Mar 15, 2027',
    rewardShards: 220,
    isBoss: true,
  },
  {
    id: 'act2-nbi-eclearance',
    category: 'act2',
    title: 'eGovPH NBI eClearance + Apostille',
    detail: 'Process clean NBI eClearance via eGovPH for Thailand/Vietnam Hague Apostille.',
    deadline: 'Mar 20, 2027',
    rewardShards: 120,
  },
  {
    id: 'act2-ait-rtg',
    category: 'act2',
    title: 'Submit AIT RTG Scholarship Application',
    detail: 'Submit complete AIT Royal Thai Government MSc packet before March 31 cutoff.',
    deadline: 'Mar 31, 2027',
    rewardShards: 180,
  },

  // Act III — 2027 Relocation & Google Bridge (May–Aug 2027)
  {
    id: 'act3-may-2027-anchor',
    category: 'act3',
    title: 'Lock 2027 Anchor: Thailand Teaching or AIT MSc',
    detail: 'Start Thailand Semester 1 (KET/BFITS, May 2027) or finalize AIT Scholarship (Jul 15 cutoff).',
    deadline: 'May 2027',
    rewardShards: 250,
    isBoss: true,
  },
  {
    id: 'act3-ops-metrics',
    category: 'act3',
    title: 'Stack 6 Months Verified Tech/AI Ops Metrics',
    detail: 'Document quality scores, defect catches, SOP wins, and revenue/efficiency metrics.',
    deadline: 'Jun 2027',
    rewardShards: 180,
  },
  {
    id: 'act3-google-bridge',
    category: 'act3',
    title: 'Apply to Google Ops Center (Manila) / TVC / AI Ops',
    detail: 'Target non-SWE AI Evaluation, Operations, or Product Support bridge tracks.',
    deadline: '2027–2028',
    rewardShards: 300,
    isBoss: true,
  },
]

export class CareerGoalsStore {
  state: CareerGoalsState

  constructor() {
    this.state = this.load()
    this.rolloverDailyIfNeeded()
  }

  private defaultState(): CareerGoalsState {
    return {
      completedIds: [],
      dailyDate: todayIsoDate(),
      dailyCompletedIds: [],
      dailyStreak: 0,
      lastStreakDate: '',
      monthlyUsd: 0,
      targetUsd: 1000,
      customGoals: [],
      notesById: {},
    }
  }

  private load(): CareerGoalsState {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (!raw) return this.defaultState()
      const parsed = JSON.parse(raw) as Partial<CareerGoalsState>
      return {
        ...this.defaultState(),
        ...parsed,
        completedIds: Array.isArray(parsed.completedIds) ? parsed.completedIds : [],
        dailyCompletedIds: Array.isArray(parsed.dailyCompletedIds) ? parsed.dailyCompletedIds : [],
        customGoals: Array.isArray(parsed.customGoals) ? parsed.customGoals : [],
        notesById: parsed.notesById && typeof parsed.notesById === 'object' ? parsed.notesById : {},
      }
    } catch {
      return this.defaultState()
    }
  }

  save(): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state))
    } catch {
      /* ignore storage quota errors */
    }
  }

  rolloverDailyIfNeeded(): void {
    const today = todayIsoDate()
    if (this.state.dailyDate !== today) {
      if (this.state.lastStreakDate !== yesterdayIsoDate() && this.state.lastStreakDate !== today) {
        this.state.dailyStreak = 0
      }
      this.state.dailyDate = today
      this.state.dailyCompletedIds = []
      this.save()
    }
  }

  getAllGoals(): CareerGoalItem[] {
    return [...DEFAULT_GOALS, ...this.state.customGoals]
  }

  getByCategory(cat: GoalCategory): CareerGoalItem[] {
    if (cat === 'custom') return [...this.state.customGoals]
    return DEFAULT_GOALS.filter((g) => g.category === cat)
  }

  isCompleted(goal: CareerGoalItem): boolean {
    this.rolloverDailyIfNeeded()
    if (goal.category === 'daily') {
      return this.state.dailyCompletedIds.includes(goal.id)
    }
    return this.state.completedIds.includes(goal.id)
  }

  toggleGoal(goalId: string): { completed: boolean; rewardShards: number; goal?: CareerGoalItem } {
    this.rolloverDailyIfNeeded()
    const goal = this.getAllGoals().find((g) => g.id === goalId)
    if (!goal) return { completed: false, rewardShards: 0 }

    if (goal.category === 'daily') {
      const idx = this.state.dailyCompletedIds.indexOf(goalId)
      if (idx >= 0) {
        this.state.dailyCompletedIds.splice(idx, 1)
        this.save()
        return { completed: false, rewardShards: 0, goal }
      }
      this.state.dailyCompletedIds.push(goalId)
      const today = todayIsoDate()
      if (this.state.lastStreakDate !== today) {
        this.state.dailyStreak =
          this.state.lastStreakDate === yesterdayIsoDate() ? this.state.dailyStreak + 1 : 1
        this.state.lastStreakDate = today
      }
      this.save()
      return { completed: true, rewardShards: goal.rewardShards, goal }
    }

    const idx = this.state.completedIds.indexOf(goalId)
    if (idx >= 0) {
      this.state.completedIds.splice(idx, 1)
      this.save()
      return { completed: false, rewardShards: 0, goal }
    }
    this.state.completedIds.push(goalId)
    this.save()
    return { completed: true, rewardShards: goal.rewardShards, goal }
  }

  addCustomGoal(title: string, detail: string, deadline: string, rewardShards = 60): CareerGoalItem {
    const cleanTitle = title.trim()
    const item: CareerGoalItem = {
      id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      category: 'custom',
      title: cleanTitle || 'Untitled Goal',
      detail: detail.trim() || 'Custom career milestone.',
      deadline: deadline.trim() || undefined,
      rewardShards: Math.max(10, Math.min(500, Math.round(rewardShards))),
      custom: true,
    }
    this.state.customGoals.unshift(item)
    this.save()
    return item
  }

  deleteCustomGoal(goalId: string): void {
    this.state.customGoals = this.state.customGoals.filter((g) => g.id !== goalId)
    this.state.completedIds = this.state.completedIds.filter((id) => id !== goalId)
    delete this.state.notesById[goalId]
    this.save()
  }

  adjustMonthlyUsd(delta: number): number {
    this.state.monthlyUsd = Math.max(0, Math.min(20000, this.state.monthlyUsd + delta))
    this.save()
    return this.state.monthlyUsd
  }

  getCampaignProgress(): { done: number; total: number; pct: number } {
    const campaign = DEFAULT_GOALS.filter((g) => g.category !== 'daily')
    const done = campaign.filter((g) => this.state.completedIds.includes(g.id)).length
    const total = campaign.length
    const pct = total > 0 ? Math.round((done / total) * 100) : 0
    return { done, total, pct }
  }

  exportJson(): string {
    return JSON.stringify(this.state, null, 2)
  }

  importJson(raw: string): boolean {
    try {
      const parsed = JSON.parse(raw) as Partial<CareerGoalsState>
      if (!parsed || typeof parsed !== 'object') return false
      this.state = {
        ...this.defaultState(),
        ...parsed,
        completedIds: Array.isArray(parsed.completedIds) ? parsed.completedIds : [],
        dailyCompletedIds: Array.isArray(parsed.dailyCompletedIds) ? parsed.dailyCompletedIds : [],
        customGoals: Array.isArray(parsed.customGoals) ? parsed.customGoals : [],
        notesById: parsed.notesById && typeof parsed.notesById === 'object' ? parsed.notesById : {},
      }
      this.save()
      return true
    } catch {
      return false
    }
  }
}
