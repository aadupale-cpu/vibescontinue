export const MAX_PROFILES = 4

export const GAME_SAVE_KEYS = [
  'vibeathon-origins-roster-v2',
  'vibeathon-origins-gacha-v1',
  'vibeathon-origins-progression-v1',
  'vibeathon-origins-sanctuary-v2',
  'vibeathon-origins-shop-v1',
  'vibeathon-origins-pve-v1',
  'vibeathon-origins-ranked-v1',
] as const

const PROFILES_KEY = 'vibeathon-origins-profiles-v1'
const ACTIVE_PROFILE_KEY = 'vibeathon-origins-active-profile-v1'
const SESSION_UNLOCKED_KEY = 'vibeathon-origins-unlocked-profile'

export interface SaveProfile {
  id: string
  name: string
  pin: string
  createdAt: number
  updatedAt: number
  snapshot: Record<string, string>
}

export function isValidPin(pin: string): boolean {
  return /^\d{4}$/.test(pin.trim())
}

function getLocalStorage(): Storage | null {
  try {
    return typeof globalThis.localStorage !== 'undefined' ? globalThis.localStorage : null
  } catch {
    return null
  }
}

function getSessionStorage(): Storage | null {
  try {
    return typeof globalThis.sessionStorage !== 'undefined' ? globalThis.sessionStorage : null
  } catch {
    return null
  }
}

function captureCurrentSave(): Record<string, string> {
  const ls = getLocalStorage()
  const snap: Record<string, string> = {}
  if (!ls) return snap
  for (const key of GAME_SAVE_KEYS) {
    const val = ls.getItem(key)
    if (val !== null) snap[key] = val
  }
  return snap
}

function clearCurrentSave() {
  const ls = getLocalStorage()
  if (!ls) return
  for (const key of GAME_SAVE_KEYS) {
    ls.removeItem(key)
  }
}

function restoreSaveSnapshot(snap: Record<string, string>) {
  const ls = getLocalStorage()
  if (!ls) return
  clearCurrentSave()
  for (const key of GAME_SAVE_KEYS) {
    if (typeof snap[key] === 'string') {
      ls.setItem(key, snap[key])
    }
  }
}

export class ProfileStore {
  profiles: SaveProfile[] = []
  activeProfileId: string | null = null

  constructor() {
    this.load()
  }

  private load() {
    const ls = getLocalStorage()
    if (!ls) return
    try {
      const raw = ls.getItem(PROFILES_KEY)
      if (raw) {
        const parsed = JSON.parse(raw)
        if (Array.isArray(parsed)) {
          this.profiles = parsed.slice(0, MAX_PROFILES)
        }
      }
      this.activeProfileId = ls.getItem(ACTIVE_PROFILE_KEY)
      if (this.activeProfileId && !this.profiles.some((p) => p.id === this.activeProfileId)) {
        this.activeProfileId = null
      }
    } catch {
      this.profiles = []
      this.activeProfileId = null
    }
  }

  private persist() {
    const ls = getLocalStorage()
    if (!ls) return
    ls.setItem(PROFILES_KEY, JSON.stringify(this.profiles))
    if (this.activeProfileId) {
      ls.setItem(ACTIVE_PROFILE_KEY, this.activeProfileId)
    } else {
      ls.removeItem(ACTIVE_PROFILE_KEY)
    }
  }

  hasLegacyUnsavedData(): boolean {
    if (this.profiles.length > 0) return false
    return Object.keys(captureCurrentSave()).length > 0
  }

  getActiveProfile(): SaveProfile | null {
    if (!this.activeProfileId) return null
    return this.profiles.find((p) => p.id === this.activeProfileId) ?? null
  }

  isSessionUnlocked(): boolean {
    const ss = getSessionStorage()
    const unlockedId = ss?.getItem(SESSION_UNLOCKED_KEY)
    if (!unlockedId || !this.activeProfileId) return false
    return unlockedId === this.activeProfileId && this.profiles.some((p) => p.id === unlockedId)
  }

  markSessionUnlocked(id: string) {
    getSessionStorage()?.setItem(SESSION_UNLOCKED_KEY, id)
  }

  lockSession() {
    this.saveActiveSnapshot()
    getSessionStorage()?.removeItem(SESSION_UNLOCKED_KEY)
  }

  saveActiveSnapshot(): { ok: boolean; profileName: string; keyCount: number; savedAt: number } {
    const active = this.getActiveProfile()
    const snap = captureCurrentSave()
    const keyCount = Object.keys(snap).length
    const now = Date.now()
    if (!active) {
      return { ok: true, profileName: 'Local Save', keyCount, savedAt: now }
    }
    active.snapshot = snap
    active.updatedAt = now
    this.persist()
    return { ok: true, profileName: active.name, keyCount, savedAt: now }
  }

  createProfile(
    name: string,
    pin: string,
    keepCurrentSave = false,
  ): { ok: boolean; profile?: SaveProfile; error?: string } {
    if (this.profiles.length >= MAX_PROFILES) {
      return { ok: false, error: `Maximum ${MAX_PROFILES} profiles reached. Delete one first.` }
    }
    const cleanName = name.trim().slice(0, 20)
    if (!cleanName) {
      return { ok: false, error: 'Please enter a profile name.' }
    }
    const cleanPin = pin.trim()
    if (!isValidPin(cleanPin)) {
      return { ok: false, error: 'PIN must be exactly 4 digits (e.g. 1234).' }
    }

    // Save any currently active profile before switching away
    if (this.activeProfileId) {
      this.saveActiveSnapshot()
    }

    const now = Date.now()
    const snapshot = keepCurrentSave ? captureCurrentSave() : {}
    if (!keepCurrentSave) {
      clearCurrentSave()
    }

    const profile: SaveProfile = {
      id: `prof-${now.toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      name: cleanName,
      pin: cleanPin,
      createdAt: now,
      updatedAt: now,
      snapshot,
    }

    this.profiles.push(profile)
    this.activeProfileId = profile.id
    this.persist()
    this.markSessionUnlocked(profile.id)
    return { ok: true, profile }
  }

  unlockProfile(
    profileId: string,
    pin: string,
  ): { ok: boolean; profile?: SaveProfile; error?: string } {
    const target = this.profiles.find((p) => p.id === profileId)
    if (!target) return { ok: false, error: 'Profile not found.' }
    if (target.pin !== pin.trim()) {
      return { ok: false, error: 'Incorrect 4-digit PIN.' }
    }

    const isSameActiveProfile = this.activeProfileId === target.id
    if (this.activeProfileId && !isSameActiveProfile) {
      this.saveActiveSnapshot()
    }

    const liveSave = captureCurrentSave()
    const hasLiveSave = Object.keys(liveSave).length > 0
    const hasTargetSnapshot = Object.keys(target.snapshot ?? {}).length > 0

    if (isSameActiveProfile && hasLiveSave) {
      // Re-unlocking the already-active profile after closing/reopening the app:
      // preserve fresher live localStorage data and sync it into the profile snapshot
      target.snapshot = liveSave
    } else if (hasTargetSnapshot || !isSameActiveProfile) {
      restoreSaveSnapshot(target.snapshot ?? {})
    }

    target.updatedAt = Date.now()
    this.activeProfileId = target.id
    this.persist()
    this.markSessionUnlocked(target.id)
    return { ok: true, profile: target }
  }

  deleteProfile(
    profileId: string,
    pin: string,
  ): { ok: boolean; wasActive: boolean; error?: string } {
    const target = this.profiles.find((p) => p.id === profileId)
    if (!target) return { ok: false, wasActive: false, error: 'Profile not found.' }
    if (target.pin !== pin.trim()) {
      return { ok: false, wasActive: false, error: 'Incorrect 4-digit PIN to delete.' }
    }

    const wasActive = this.activeProfileId === target.id
    this.profiles = this.profiles.filter((p) => p.id !== profileId)
    if (wasActive) {
      clearCurrentSave()
      this.activeProfileId = null
      getSessionStorage()?.removeItem(SESSION_UNLOCKED_KEY)
    }
    this.persist()
    return { ok: true, wasActive }
  }
}
