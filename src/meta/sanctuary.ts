import type { CustomAxieRecord, RosterStore } from '../engine'

export interface SanctuaryPetState {
  happiness: number
  hunger: number
  sleeping: boolean
  x: number
  y: number
  bounceCount: number
}

export interface SanctuaryPayload {
  sanctuaryIds: string[]
  mainAxieId: string | null
  pets: Record<string, SanctuaryPetState>
  lastCollectedAt: number
}

export interface AfkHarvestPreview {
  axieCount: number
  avgHappiness: number
  happinessMult: number
  collectibleMult: number
  mainRarityLabel: string
  mainRarityMult: number
  ratePerHour: number
  elapsedHours: number
  claimableShards: number
}

const STORAGE_KEY = 'vibeathon-origins-sanctuary-v2'
export const BASE_SHARDS_PER_AXIE_HR = 0.6
export const AFK_CAP_HOURS = 12

export class SanctuaryStore {
  data: SanctuaryPayload

  constructor(roster: RosterStore) {
    this.data = this.load(roster)
  }

  private getStorage(): Storage | null {
    try {
      return typeof globalThis.localStorage !== 'undefined' ? globalThis.localStorage : null
    } catch {
      return null
    }
  }

  private load(roster: RosterStore): SanctuaryPayload {
    const store = this.getStorage()
    if (store) {
      const raw = store.getItem(STORAGE_KEY)
      if (raw) {
        try {
          const parsed = JSON.parse(raw) as Partial<SanctuaryPayload>
          if (Array.isArray(parsed.sanctuaryIds)) {
            return {
              sanctuaryIds: parsed.sanctuaryIds,
              mainAxieId: parsed.mainAxieId ?? parsed.sanctuaryIds[0] ?? null,
              pets: parsed.pets ?? {},
              lastCollectedAt: parsed.lastCollectedAt ?? Date.now(),
            }
          }
        } catch {
          /* fall back */
        }
      }
    }
    const initialIds = roster
      .list()
      .slice(0, 3)
      .map((r) => r.id)
    const pets: Record<string, SanctuaryPetState> = {}
    initialIds.forEach((id, i) => {
      pets[id] = {
        happiness: 85,
        hunger: 80,
        sleeping: false,
        x: 0.25 + i * 0.24,
        y: 0.66 + (i % 2) * 0.1,
        bounceCount: 0,
      }
    })
    const payload: SanctuaryPayload = {
      sanctuaryIds: initialIds,
      mainAxieId: initialIds[0] ?? null,
      pets,
      lastCollectedAt: Date.now(),
    }
    this.save(payload)
    return payload
  }

  save(payload = this.data) {
    this.data = payload
    const store = this.getStorage()
    if (store) {
      store.setItem(STORAGE_KEY, JSON.stringify(payload))
    }
  }

  ensurePet(id: string, idx = 0): SanctuaryPetState {
    if (!this.data.pets[id]) {
      this.data.pets[id] = {
        happiness: 80,
        hunger: 80,
        sleeping: false,
        x: 0.16 + ((idx * 0.11) % 0.68),
        y: 0.62 + ((idx % 3) * 0.09),
        bounceCount: 0,
      }
      this.save()
    }
    return this.data.pets[id]
  }

  toggleSlot(axieId: string, maxSlots: number): boolean {
    const idx = this.data.sanctuaryIds.indexOf(axieId)
    if (idx >= 0) {
      this.data.sanctuaryIds.splice(idx, 1)
      this.save()
      return false
    }
    if (this.data.sanctuaryIds.length >= maxSlots) return false
    this.data.sanctuaryIds.push(axieId)
    this.ensurePet(axieId, this.data.sanctuaryIds.length - 1)
    this.save()
    return true
  }

  petAxie(id: string): SanctuaryPetState {
    const pet = this.ensurePet(id)
    pet.sleeping = false
    pet.happiness = Math.min(100, pet.happiness + 8)
    this.save()
    return pet
  }

  feedAxies(ids: string[]): { fedCount: number; highHappyFeeds: number } {
    let highHappyFeeds = 0
    for (const id of ids) {
      const pet = this.ensurePet(id)
      if (pet.happiness > 90) highHappyFeeds++
      pet.sleeping = false
      pet.hunger = Math.min(100, pet.hunger + 15)
      pet.happiness = Math.min(100, pet.happiness + 6)
    }
    this.save()
    return { fedCount: ids.length, highHappyFeeds }
  }

  toggleRest(id: string): SanctuaryPetState {
    const pet = this.ensurePet(id)
    pet.sleeping = !pet.sleeping
    if (pet.sleeping) {
      pet.happiness = Math.min(100, pet.happiness + 4)
    }
    this.save()
    return pet
  }

  recordDragDrop(id: string, xFrac: number, yFrac: number): SanctuaryPetState {
    const pet = this.ensurePet(id)
    pet.sleeping = false
    pet.x = Math.max(0.08, Math.min(0.92, xFrac))
    pet.y = Math.max(0.58, Math.min(0.90, yFrac))
    pet.bounceCount += 1
    pet.happiness = Math.min(100, pet.happiness + 4)
    this.save()
    return pet
  }

  setMainAxie(axieId: string, maxSlots: number) {
    if (!this.data.sanctuaryIds.includes(axieId) && this.data.sanctuaryIds.length < maxSlots) {
      this.data.sanctuaryIds.push(axieId)
      this.ensurePet(axieId, this.data.sanctuaryIds.length - 1)
    }
    this.data.mainAxieId = axieId
    this.save()
  }

  getMainAxieId(): string | null {
    if (this.data.mainAxieId && this.data.sanctuaryIds.includes(this.data.mainAxieId)) {
      return this.data.mainAxieId
    }
    return this.data.sanctuaryIds[0] ?? null
  }

  getRarityBoost(rec: CustomAxieRecord | undefined): { label: string; mult: number } {
    if (!rec) return { label: 'Common', mult: 1.0 }
    if (
      rec.rarity === 'SSR' ||
      rec.axieClass === 'Mech' ||
      rec.axieClass === 'Dawn' ||
      rec.axieClass === 'Dusk' ||
      rec.combo.body.includes('mystic') ||
      rec.combo.body.includes('agamo') ||
      rec.combo.body.includes('summer') ||
      rec.combo.body.includes('frosty')
    ) {
      return { label: 'SSR/Mystic', mult: 1.5 }
    }
    if (rec.rarity === 'Epic' || rec.awakened) {
      return { label: 'Epic', mult: 1.25 }
    }
    return { label: 'Rare', mult: 1.0 }
  }

  previewAfkHarvest(roster: RosterStore, now = Date.now()): AfkHarvestPreview {
    const records = this.data.sanctuaryIds
      .map((id) => roster.get(id))
      .filter((r): r is CustomAxieRecord => !!r)
    const count = records.length
    if (count === 0) {
      return {
        axieCount: 0,
        avgHappiness: 0,
        happinessMult: 0.5,
        collectibleMult: 1,
        mainRarityLabel: 'None',
        mainRarityMult: 1.0,
        ratePerHour: 0,
        elapsedHours: 0,
        claimableShards: 0,
      }
    }

    const totalHap = records.reduce((s, r) => s + this.ensurePet(r.id).happiness, 0)
    const avgHappiness = totalHap / count
    const happinessMult = avgHappiness >= 80 ? 1.25 : avgHappiness >= 26 ? 1.0 : 0.5
    const hasCollectibleOrSecret = records.some(
      (r) =>
        r.axieClass === 'Mech' ||
        r.axieClass === 'Dawn' ||
        r.axieClass === 'Dusk' ||
        r.combo.body.includes('mystic') ||
        r.combo.body.includes('agamo') ||
        r.combo.body.includes('summer') ||
        r.combo.body.includes('frosty'),
    )
    const collectibleMult = hasCollectibleOrSecret ? 1.15 : 1.0
    const mainRec = roster.get(this.getMainAxieId() ?? records[0].id) ?? records[0]
    const rarity = this.getRarityBoost(mainRec)
    const ratePerHour = Number(
      (count * BASE_SHARDS_PER_AXIE_HR * happinessMult * collectibleMult * rarity.mult).toFixed(2),
    )
    const elapsedHours = Math.min(
      AFK_CAP_HOURS,
      Math.max(0, (now - this.data.lastCollectedAt) / 3_600_000),
    )
    const claimableShards = Math.floor(ratePerHour * elapsedHours)

    return {
      axieCount: count,
      avgHappiness: Math.round(avgHappiness),
      happinessMult,
      collectibleMult,
      mainRarityLabel: rarity.label,
      mainRarityMult: rarity.mult,
      ratePerHour,
      elapsedHours: Number(elapsedHours.toFixed(2)),
      claimableShards,
    }
  }

  claimAfkHarvest(roster: RosterStore, now = Date.now()): AfkHarvestPreview {
    const preview = this.previewAfkHarvest(roster, now)
    this.data.lastCollectedAt = now
    this.save()
    return preview
  }
}
