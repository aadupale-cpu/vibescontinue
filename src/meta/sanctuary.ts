import { countNightmareParts, getAxieCollectibleTier, type CustomAxieRecord, type RosterStore } from '../engine'
import {
  STARTER_DECOR_IDS,
  getDecorById,
  type BiomeId,
  type PlacedDecor,
} from '../data/decorations'
import {
  AFK_BANK_MAX_HOURS,
  AFK_BOND_MIN_STAT,
  AFK_BOND_XP_PER_HR,
  BOND_BATTLE_WIN_XP,
  BOND_FEED_FREE_COOLDOWN_MS,
  BOND_FEED_MAX_HUNGER,
  BOND_FEED_PAID_COOLDOWN_MS,
  BOND_FEED_PAID_COST,
  BOND_FEED_XP,
  BOND_PET_COOLDOWN_MS,
  BOND_PET_MAX_HAPPINESS,
  BOND_PET_XP,
  BOND_PLAY_COOLDOWN_MS,
  BOND_PLAY_MAX_HAPPINESS,
  BOND_PLAY_XP,
  applyRealTimeNeglectDecay,
  computeAfkBondXp,
  createDefaultBondState,
  ensureDailyBondReset,
  getNeglectMultipliers,
  grantBondXp,
  normalizeBondState,
  type AxieBondState,
  type BondCooldowns,
  type EvolvingPartState,
} from '../systems/bond'
import {
  BASE_SHARDS_PER_HAPPY_AXIE_HR,
  BIOME_DEFS,
  BIOME_IDS,
  EXACT_SHARDS_PER_HAPPY_AXIE_HR,
  INITIAL_MEADOW_SLOTS,
  MAX_AXIES_PER_BIOME,
  MAX_DECOR_PER_BIOME,
  SANCTUARY_AFK_CAP_HOURS,
  checkBiomeUnlock,
  checkMeadowSlot3Unlock,
  computeBiomeComfort,
  getBiomeBondXpMultiplier,
  getBiomeDef,
  type BiomeComfortSummary,
  type SanctuaryUnlockContext,
} from '../systems/sanctuary'
import {
  isEggReadyToHatch,
  materializeOffspringFromEgg,
  rollDailyBiomeEgg,
  type BiomeEgg,
} from '../systems/breeding'

export interface SanctuaryPetState extends AxieBondState {
  happiness: number
  hunger: number
  sleeping: boolean
  x: number
  y: number
  bounceCount: number
  bondLevel: number
  bondXp: number
  dailyBondXpEarned: number
  dailyBondDate: string
  cooldowns: BondCooldowns
  evolvingPart: EvolvingPartState | null
  lastDecayAt: number
}

export interface SanctuaryPayload {
  sanctuaryIds: string[]
  mainAxieId: string | null
  pets: Record<string, SanctuaryPetState>
  lastCollectedAt: number
  activeBiomeId: BiomeId
  unlockedBiomes: BiomeId[]
  meadowMaxSlots: 2 | 3
  biomeAssignments: Record<BiomeId, string[]>
  biomeWallpapers: Record<BiomeId, string>
  ownedDecorIds: string[]
  placedDecorByBiome: Record<BiomeId, PlacedDecor[]>
  lastBreedRollDate: Record<BiomeId, string | null>
  activeEggByBiome: Record<BiomeId, BiomeEgg | null>
}

export interface AfkHarvestPreview {
  axieCount: number
  avgHappiness: number
  avgHunger: number
  happinessMult: number
  collectibleMult: number
  comfortMult: number
  mainRarityLabel: string
  mainRarityMult: number
  ratePerHour: number
  elapsedHours: number
  claimableShards: number
  claimableBondXpByAxie: Record<string, number>
  totalClaimableBondXp: number
}

export interface SanctuaryActionResult {
  ok: boolean
  xpGained: number
  levelsGained: number
  biomeBonusApplied?: boolean
  reason?: string
  pet: SanctuaryPetState
}

const STORAGE_KEY = 'vibeathon-origins-sanctuary-v2'
export const BASE_SHARDS_PER_AXIE_HR = BASE_SHARDS_PER_HAPPY_AXIE_HR
export const AFK_CAP_HOURS = SANCTUARY_AFK_CAP_HOURS

function defaultWallpapers(): Record<BiomeId, string> {
  return {
    meadow: BIOME_DEFS.meadow.defaultWallpaper,
    lagoon: BIOME_DEFS.lagoon.defaultWallpaper,
    ruins: BIOME_DEFS.ruins.defaultWallpaper,
  }
}

function defaultPlacedDecor(): Record<BiomeId, PlacedDecor[]> {
  return {
    meadow: [],
    lagoon: [],
    ruins: [],
  }
}

function defaultBreedRollDates(): Record<BiomeId, string | null> {
  return { meadow: null, lagoon: null, ruins: null }
}

function defaultActiveEggs(): Record<BiomeId, BiomeEgg | null> {
  return { meadow: null, lagoon: null, ruins: null }
}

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

  private normalizePet(
    raw: Partial<SanctuaryPetState>,
    idx = 0,
    now = Date.now(),
    decayMult = 1,
  ): SanctuaryPetState {
    const bond = normalizeBondState(raw, now)
    const pet: SanctuaryPetState = {
      happiness: typeof raw.happiness === 'number' ? Math.max(0, Math.min(100, raw.happiness)) : 80,
      hunger: typeof raw.hunger === 'number' ? Math.max(0, Math.min(100, raw.hunger)) : 80,
      sleeping: !!raw.sleeping,
      x: typeof raw.x === 'number' ? raw.x : 0.22 + ((idx * 0.26) % 0.56),
      y: typeof raw.y === 'number' ? raw.y : 0.66 + (idx % 3) * 0.07,
      bounceCount: raw.bounceCount ?? 0,
      ...bond,
    }
    applyRealTimeNeglectDecay(pet, now, { decayMult })
    ensureDailyBondReset(pet, now)
    return pet
  }

  private syncFlatSanctuaryIds(payload: SanctuaryPayload = this.data): string[] {
    const seen = new Set<string>()
    const flat: string[] = []
    for (const biomeId of BIOME_IDS) {
      const list = payload.biomeAssignments[biomeId] ?? []
      const cleaned: string[] = []
      for (const id of list) {
        if (!id || seen.has(id)) continue
        if (cleaned.length >= MAX_AXIES_PER_BIOME) break
        seen.add(id)
        cleaned.push(id)
        flat.push(id)
      }
      payload.biomeAssignments[biomeId] = cleaned
    }
    payload.sanctuaryIds = flat
    if (!payload.mainAxieId || !flat.includes(payload.mainAxieId)) {
      payload.mainAxieId = flat[0] ?? null
    }
    return flat
  }

  private load(roster: RosterStore): SanctuaryPayload {
    const now = Date.now()
    const store = this.getStorage()
    if (store) {
      const raw = store.getItem(STORAGE_KEY)
      if (raw) {
        try {
          const parsed = JSON.parse(raw) as Partial<SanctuaryPayload>
          if (Array.isArray(parsed.sanctuaryIds) || parsed.biomeAssignments) {
            const unlockedBiomes: BiomeId[] = Array.isArray(parsed.unlockedBiomes)
              ? Array.from(
                  new Set<BiomeId>([
                    'meadow',
                    ...parsed.unlockedBiomes.filter((b): b is BiomeId =>
                      BIOME_IDS.includes(b as BiomeId),
                    ),
                  ]),
                )
              : ['meadow']

            let meadowMaxSlots: 2 | 3 = parsed.meadowMaxSlots === 3 ? 3 : INITIAL_MEADOW_SLOTS

            let biomeAssignments: Record<BiomeId, string[]>
            if (parsed.biomeAssignments && typeof parsed.biomeAssignments === 'object') {
              biomeAssignments = {
                meadow: Array.isArray(parsed.biomeAssignments.meadow)
                  ? parsed.biomeAssignments.meadow.slice(0, MAX_AXIES_PER_BIOME)
                  : [],
                lagoon: Array.isArray(parsed.biomeAssignments.lagoon)
                  ? parsed.biomeAssignments.lagoon.slice(0, MAX_AXIES_PER_BIOME)
                  : [],
                ruins: Array.isArray(parsed.biomeAssignments.ruins)
                  ? parsed.biomeAssignments.ruins.slice(0, MAX_AXIES_PER_BIOME)
                  : [],
              }
            } else {
              // Legacy migration from flat sanctuaryIds into 3 Biomes
              const legacy = (parsed.sanctuaryIds ?? []).filter(Boolean)
              if (legacy.length >= 3) meadowMaxSlots = 3
              biomeAssignments = {
                meadow: legacy.slice(0, MAX_AXIES_PER_BIOME),
                lagoon: legacy.slice(MAX_AXIES_PER_BIOME, MAX_AXIES_PER_BIOME * 2),
                ruins: legacy.slice(MAX_AXIES_PER_BIOME * 2, MAX_AXIES_PER_BIOME * 3),
              }
              if (biomeAssignments.lagoon.length > 0 && !unlockedBiomes.includes('lagoon')) {
                unlockedBiomes.push('lagoon')
              }
              if (biomeAssignments.ruins.length > 0 && !unlockedBiomes.includes('ruins')) {
                unlockedBiomes.push('ruins')
              }
            }

            const placedDecorByBiome: Record<BiomeId, PlacedDecor[]> = defaultPlacedDecor()
            if (parsed.placedDecorByBiome && typeof parsed.placedDecorByBiome === 'object') {
              for (const b of BIOME_IDS) {
                const arr = parsed.placedDecorByBiome[b]
                if (Array.isArray(arr)) {
                  placedDecorByBiome[b] = arr
                    .filter((d) => d && typeof d.itemId === 'string' && !!getDecorById(d.itemId))
                    .slice(0, MAX_DECOR_PER_BIOME)
                    .map((d) => ({
                      id: String(d.id || `dec-${Math.random().toString(36).slice(2, 8)}`),
                      itemId: d.itemId,
                      xPct: Math.max(6, Math.min(94, Number(d.xPct) || 50)),
                      yPct: Math.max(52, Math.min(92, Number(d.yPct) || 74)),
                      flipX: !!d.flipX,
                      zLayer: d.zLayer === -1 || d.zLayer === 1 ? d.zLayer : 0,
                    }))
                }
              }
            }

            const biomeWallpapers: Record<BiomeId, string> = {
              ...defaultWallpapers(),
              ...(parsed.biomeWallpapers ?? {}),
            }

            const ownedDecorIds = Array.from(
              new Set([...STARTER_DECOR_IDS, ...(Array.isArray(parsed.ownedDecorIds) ? parsed.ownedDecorIds : [])]),
            )

            const activeBiomeId: BiomeId =
              parsed.activeBiomeId && BIOME_IDS.includes(parsed.activeBiomeId)
                ? parsed.activeBiomeId
                : 'meadow'

            const migratedPets: Record<string, SanctuaryPetState> = {}
            const rawPets = parsed.pets ?? {}
            Object.entries(rawPets).forEach(([id, p], i) => {
              const bId =
                BIOME_IDS.find((b) => biomeAssignments[b].includes(id)) ?? null
              const decayMult = bId ? computeBiomeComfort(placedDecorByBiome[bId]).decayMult : 1
              migratedPets[id] = this.normalizePet(p, i, now, decayMult)
            })

            const payload: SanctuaryPayload = {
              sanctuaryIds: [],
              mainAxieId: parsed.mainAxieId ?? null,
              pets: migratedPets,
              lastCollectedAt: parsed.lastCollectedAt ?? now,
              activeBiomeId,
              unlockedBiomes,
              meadowMaxSlots,
              biomeAssignments,
              biomeWallpapers,
              ownedDecorIds,
              placedDecorByBiome,
              lastBreedRollDate: {
                ...defaultBreedRollDates(),
                ...(parsed.lastBreedRollDate ?? {}),
              },
              activeEggByBiome: {
                ...defaultActiveEggs(),
                ...(parsed.activeEggByBiome ?? {}),
              },
            }
            this.syncFlatSanctuaryIds(payload)
            return payload
          }
        } catch {
          /* fall back */
        }
      }
    }

    const initialIds = roster
      .list()
      .slice(0, INITIAL_MEADOW_SLOTS)
      .map((r) => r.id)
    const pets: Record<string, SanctuaryPetState> = {}
    initialIds.forEach((id, i) => {
      pets[id] = {
        happiness: 80,
        hunger: 75,
        sleeping: false,
        x: 0.28 + i * 0.36,
        y: 0.68 + (i % 2) * 0.08,
        bounceCount: 0,
        ...createDefaultBondState(now),
      }
    })
    const payload: SanctuaryPayload = {
      sanctuaryIds: [...initialIds],
      mainAxieId: initialIds[0] ?? null,
      pets,
      lastCollectedAt: now,
      activeBiomeId: 'meadow',
      unlockedBiomes: ['meadow'],
      meadowMaxSlots: INITIAL_MEADOW_SLOTS,
      biomeAssignments: {
        meadow: [...initialIds],
        lagoon: [],
        ruins: [],
      },
      biomeWallpapers: defaultWallpapers(),
      ownedDecorIds: [...STARTER_DECOR_IDS],
      placedDecorByBiome: defaultPlacedDecor(),
      lastBreedRollDate: defaultBreedRollDates(),
      activeEggByBiome: defaultActiveEggs(),
    }
    this.save(payload)
    return payload
  }

  save(payload = this.data) {
    this.syncFlatSanctuaryIds(payload)
    this.data = payload
    const store = this.getStorage()
    if (store) {
      store.setItem(STORAGE_KEY, JSON.stringify(payload))
    }
  }

  // === BIOME & SLOT MANAGEMENT ===

  getActiveBiomeId(): BiomeId {
    return this.data.activeBiomeId ?? 'meadow'
  }

  setActiveBiomeId(biomeId: BiomeId, sandbox = false): boolean {
    if (!BIOME_IDS.includes(biomeId)) return false
    if (!this.isBiomeUnlocked(biomeId, sandbox)) return false
    this.data.activeBiomeId = biomeId
    this.save()
    return true
  }

  isBiomeUnlocked(biomeId: BiomeId, sandbox = false): boolean {
    if (sandbox || biomeId === 'meadow') return true
    return this.data.unlockedBiomes.includes(biomeId)
  }

  getBiomeSlotCap(biomeId: BiomeId, sandbox = false): number {
    if (sandbox) return MAX_AXIES_PER_BIOME
    if (biomeId === 'meadow') return this.data.meadowMaxSlots
    return this.data.unlockedBiomes.includes(biomeId) ? MAX_AXIES_PER_BIOME : 0
  }

  getTotalUnlockedSlots(sandbox = false): number {
    return BIOME_IDS.reduce((sum, b) => sum + this.getBiomeSlotCap(b, sandbox), 0)
  }

  getBiomeAxieIds(biomeId: BiomeId): string[] {
    return [...(this.data.biomeAssignments[biomeId] ?? [])]
  }

  getAxieBiomeId(axieId: string): BiomeId | null {
    for (const b of BIOME_IDS) {
      if ((this.data.biomeAssignments[b] ?? []).includes(axieId)) return b
    }
    return null
  }

  getAllDeployedAxieIds(sandbox = false): string[] {
    const out: string[] = []
    for (const b of BIOME_IDS) {
      if (!this.isBiomeUnlocked(b, sandbox)) continue
      const cap = this.getBiomeSlotCap(b, sandbox)
      const list = (this.data.biomeAssignments[b] ?? []).slice(0, cap)
      out.push(...list)
    }
    return out
  }

  assignAxieToBiome(
    axieId: string,
    biomeId: BiomeId,
    sandbox = false,
  ): { ok: boolean; reason?: string } {
    if (!this.isBiomeUnlocked(biomeId, sandbox)) {
      return { ok: false, reason: `${getBiomeDef(biomeId).name} is locked!` }
    }
    const cap = this.getBiomeSlotCap(biomeId, sandbox)
    const targetList = this.data.biomeAssignments[biomeId] ?? []
    if (targetList.includes(axieId)) {
      return { ok: true }
    }
    if (targetList.length >= cap) {
      return {
        ok: false,
        reason: `${getBiomeDef(biomeId).shortName} is full (${targetList.length}/${cap})`,
      }
    }
    // Remove from any previous biome first
    for (const b of BIOME_IDS) {
      const idx = this.data.biomeAssignments[b].indexOf(axieId)
      if (idx >= 0) this.data.biomeAssignments[b].splice(idx, 1)
    }
    targetList.push(axieId)
    this.data.biomeAssignments[biomeId] = targetList
    this.ensurePet(axieId, targetList.length - 1)
    this.save()
    return { ok: true }
  }

  removeAxieFromBiome(axieId: string): boolean {
    let removed = false
    for (const b of BIOME_IDS) {
      const idx = this.data.biomeAssignments[b].indexOf(axieId)
      if (idx >= 0) {
        this.data.biomeAssignments[b].splice(idx, 1)
        removed = true
      }
    }
    if (removed) this.save()
    return removed
  }

  unlockMeadowSlot3(
    ctx: SanctuaryUnlockContext & { spendShards: (n: number) => boolean },
  ): { ok: boolean; message: string } {
    const gate = checkMeadowSlot3Unlock(this.data.meadowMaxSlots, ctx)
    if (gate.alreadyUnlocked) {
      return { ok: false, message: 'Meadow already has all 3 slots unlocked!' }
    }
    if (!gate.canUnlock) {
      return { ok: false, message: gate.missingReasons.join(' · ') }
    }
    if (!ctx.sandbox && !ctx.spendShards(gate.shardCost)) {
      return { ok: false, message: `Need ${gate.shardCost} 🌙` }
    }
    this.data.meadowMaxSlots = 3
    this.save()
    return { ok: true, message: 'Unlocked Lunacian Meadow Slot 3/3!' }
  }

  unlockBiomeRoom(
    biomeId: BiomeId,
    ctx: SanctuaryUnlockContext & { spendShards: (n: number) => boolean },
  ): { ok: boolean; message: string } {
    const def = getBiomeDef(biomeId)
    const gate = checkBiomeUnlock(biomeId, this.data.unlockedBiomes, ctx)
    if (gate.alreadyUnlocked) {
      return { ok: false, message: `${def.name} is already unlocked!` }
    }
    if (!gate.canUnlock) {
      return { ok: false, message: gate.missingReasons.join(' · ') }
    }
    if (!ctx.sandbox && !ctx.spendShards(gate.shardCost)) {
      return { ok: false, message: `Need ${gate.shardCost} 🌙` }
    }
    if (!this.data.unlockedBiomes.includes(biomeId)) {
      this.data.unlockedBiomes.push(biomeId)
    }
    this.data.activeBiomeId = biomeId
    this.save()
    return { ok: true, message: `Unlocked ${def.name} (+3 Axie slots)!` }
  }

  getBiomeWallpaper(biomeId: BiomeId): string {
    return this.data.biomeWallpapers[biomeId] || getBiomeDef(biomeId).defaultWallpaper
  }

  setBiomeWallpaper(biomeId: BiomeId, bgPath: string) {
    this.data.biomeWallpapers[biomeId] = bgPath
    this.save()
  }

  // === DECORATIONS & COMFORT ===

  getPlacedDecor(biomeId: BiomeId): PlacedDecor[] {
    return [...(this.data.placedDecorByBiome[biomeId] ?? [])]
  }

  getBiomeComfort(biomeId: BiomeId): BiomeComfortSummary {
    return computeBiomeComfort(this.data.placedDecorByBiome[biomeId] ?? [])
  }

  buyDecor(
    itemId: string,
    spendShards: (n: number) => boolean,
    sandbox = false,
  ): { ok: boolean; message: string } {
    const def = getDecorById(itemId)
    if (!def) return { ok: false, message: 'Decoration not found.' }
    if (this.data.ownedDecorIds.includes(itemId) || def.starter) {
      return { ok: false, message: `Already own ${def.name}.` }
    }
    if (!sandbox && def.price > 0 && !spendShards(def.price)) {
      return { ok: false, message: `Need ${def.price} 🌙 for ${def.name}.` }
    }
    this.data.ownedDecorIds.push(itemId)
    this.save()
    return { ok: true, message: `Bought ${def.name}!` }
  }

  placeDecor(
    biomeId: BiomeId,
    itemId: string,
    xPct: number,
    yPct: number,
    opts: { flipX?: boolean; zLayer?: -1 | 0 | 1 } = {},
  ): { ok: boolean; placed?: PlacedDecor; reason?: string } {
    const def = getDecorById(itemId)
    if (!def) return { ok: false, reason: 'Unknown decoration.' }
    const list = this.data.placedDecorByBiome[biomeId] ?? []
    if (list.length >= MAX_DECOR_PER_BIOME) {
      return { ok: false, reason: `Room cap reached (${MAX_DECOR_PER_BIOME}/${MAX_DECOR_PER_BIOME} decorations).` }
    }
    const placed: PlacedDecor = {
      id: `dec-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      itemId,
      xPct: Math.max(8, Math.min(92, Number(xPct.toFixed(2)))),
      yPct: Math.max(54, Math.min(91, Number(yPct.toFixed(2)))),
      flipX: !!opts.flipX,
      zLayer: opts.zLayer ?? 0,
    }
    list.push(placed)
    this.data.placedDecorByBiome[biomeId] = list
    this.save()
    return { ok: true, placed }
  }

  updatePlacedDecor(
    biomeId: BiomeId,
    placedId: string,
    patch: Partial<Pick<PlacedDecor, 'xPct' | 'yPct' | 'flipX' | 'zLayer'>>,
  ): PlacedDecor | null {
    const list = this.data.placedDecorByBiome[biomeId] ?? []
    const item = list.find((d) => d.id === placedId)
    if (!item) return null
    if (typeof patch.xPct === 'number') {
      item.xPct = Math.max(8, Math.min(92, Number(patch.xPct.toFixed(2))))
    }
    if (typeof patch.yPct === 'number') {
      item.yPct = Math.max(54, Math.min(91, Number(patch.yPct.toFixed(2))))
    }
    if (typeof patch.flipX === 'boolean') item.flipX = patch.flipX
    if (patch.zLayer === -1 || patch.zLayer === 0 || patch.zLayer === 1) {
      item.zLayer = patch.zLayer
    }
    this.save()
    return item
  }

  removePlacedDecor(biomeId: BiomeId, placedId: string): boolean {
    const list = this.data.placedDecorByBiome[biomeId] ?? []
    const idx = list.findIndex((d) => d.id === placedId)
    if (idx < 0) return false
    list.splice(idx, 1)
    this.data.placedDecorByBiome[biomeId] = list
    this.save()
    return true
  }

  // === BIOME REPRODUCTION & EGG INCUBATION ===

  getActiveEgg(biomeId: BiomeId): BiomeEgg | null {
    return this.data.activeEggByBiome?.[biomeId] ?? null
  }

  checkDailyBiomeBreeding(
    roster: RosterStore,
    opts: { sandbox?: boolean; now?: number; rng?: () => number } = {},
  ): BiomeEgg[] {
    const now = opts.now ?? Date.now()
    const newlyLaid: BiomeEgg[] = []
    let dirty = false

    for (const biomeId of BIOME_IDS) {
      if (!this.isBiomeUnlocked(biomeId, !!opts.sandbox)) continue
      const biomeIds = this.getBiomeAxieIds(biomeId)
      const biomeAxies = biomeIds
        .map((id) => roster.get(id))
        .filter((r): r is CustomAxieRecord => !!r)

      const res = rollDailyBiomeEgg({
        biomeId,
        lastBreedRollDate: this.data.lastBreedRollDate[biomeId] ?? null,
        activeEgg: this.data.activeEggByBiome[biomeId] ?? null,
        biomeAxies,
        getPetVitals: (id) => {
          const p = this.ensurePet(id, 0, now)
          return { hunger: p.hunger, happiness: p.happiness }
        },
        now,
        rng: opts.rng,
      })

      if (res.rolled) {
        this.data.lastBreedRollDate[biomeId] = res.dateKey
        dirty = true
      }
      if (res.egg && res.pair) {
        this.data.activeEggByBiome[biomeId] = res.egg
        const [pA, pB] = res.pair
        roster.upsert({ ...pA, breedCount: (pA.breedCount ?? 0) + 1 })
        roster.upsert({ ...pB, breedCount: (pB.breedCount ?? 0) + 1 })
        newlyLaid.push(res.egg)
        dirty = true
      }
    }

    if (dirty) this.save()
    return newlyLaid
  }

  forceLayBiomeEgg(
    biomeId: BiomeId,
    roster: RosterStore,
    opts: { now?: number; rng?: () => number } = {},
  ): { ok: boolean; egg?: BiomeEgg; message: string } {
    const now = opts.now ?? Date.now()
    if (this.data.activeEggByBiome[biomeId]) {
      return { ok: false, message: 'This Biome already has an incubating egg!' }
    }
    const biomeAxies = this.getBiomeAxieIds(biomeId)
      .map((id) => roster.get(id))
      .filter((r): r is CustomAxieRecord => !!r)
    const res = rollDailyBiomeEgg({
      biomeId,
      lastBreedRollDate: this.data.lastBreedRollDate[biomeId] ?? null,
      activeEgg: null,
      biomeAxies,
      getPetVitals: (id) => {
        const p = this.ensurePet(id, 0, now)
        return { hunger: p.hunger, happiness: p.happiness }
      },
      now,
      rng: opts.rng,
      force: true,
    })
    if (!res.egg || !res.pair) {
      return { ok: false, message: res.reason ?? 'No eligible pair in this Biome.' }
    }
    this.data.activeEggByBiome[biomeId] = res.egg
    const [pA, pB] = res.pair
    roster.upsert({ ...pA, breedCount: (pA.breedCount ?? 0) + 1 })
    roster.upsert({ ...pB, breedCount: (pB.breedCount ?? 0) + 1 })
    this.save()
    return {
      ok: true,
      egg: res.egg,
      message: `🥚 ${pA.name} & ${pB.name} laid an Egg in ${getBiomeDef(biomeId).shortName}!`,
    }
  }

  instantHatchBiomeEgg(biomeId: BiomeId, now = Date.now()): boolean {
    const egg = this.data.activeEggByBiome[biomeId]
    if (!egg) return false
    egg.hatchesAt = now
    this.save()
    return true
  }

  hatchBiomeEgg(
    biomeId: BiomeId,
    roster: RosterStore,
    opts: { sandbox?: boolean; now?: number } = {},
  ): {
    ok: boolean
    offspring?: CustomAxieRecord
    mutatedSecretClass?: 'Mech' | 'Dawn' | 'Dusk' | null
    parentAName?: string
    parentBName?: string
    message: string
  } {
    const now = opts.now ?? Date.now()
    const egg = this.data.activeEggByBiome[biomeId]
    if (!egg) return { ok: false, message: 'No Egg incubating in this Biome.' }
    if (!opts.sandbox && !isEggReadyToHatch(egg, now)) {
      return { ok: false, message: 'Egg is still incubating!' }
    }
    const parentA = roster.get(egg.parentAId)
    const parentB = roster.get(egg.parentBId)
    if (!parentA || !parentB) {
      this.data.activeEggByBiome[biomeId] = null
      this.save()
      return { ok: false, message: 'Parents missing from roster; cleared egg slot.' }
    }
    const breedRes = materializeOffspringFromEgg(egg, parentA, parentB, now)
    if (!breedRes.ok || !breedRes.offspring) {
      return { ok: false, message: breedRes.reason ?? 'Could not hatch egg.' }
    }
    const saved = roster.upsert(breedRes.offspring)
    // Newly hatched Axie starts at Bond Lv 1
    this.data.pets[saved.id] = {
      happiness: 85,
      hunger: 85,
      sleeping: false,
      x: 0.5,
      y: 0.76,
      bounceCount: 0,
      ...createDefaultBondState(now),
    }
    this.data.activeEggByBiome[biomeId] = null
    this.save()
    return {
      ok: true,
      offspring: saved,
      mutatedSecretClass: breedRes.mutatedSecretClass,
      parentAName: egg.parentAName,
      parentBName: egg.parentBName,
      message: breedRes.mutatedSecretClass
        ? `✨ SECRET MUTATION! Hatched ${saved.name} (${breedRes.mutatedSecretClass})!`
        : `🐣 Hatched ${saved.name} (${saved.axieClass})!`,
    }
  }

  // === PET STATE & BOND INTERACTIONS ===

  ensurePet(id: string, idx = 0, now = Date.now()): SanctuaryPetState {
    const biomeId = this.getAxieBiomeId(id)
    const decayMult = biomeId ? this.getBiomeComfort(biomeId).decayMult : 1
    if (!this.data.pets[id]) {
      this.data.pets[id] = {
        happiness: 75,
        hunger: 75,
        sleeping: false,
        x: 0.22 + ((idx * 0.26) % 0.56),
        y: 0.66 + (idx % 3) * 0.07,
        bounceCount: 0,
        ...createDefaultBondState(now),
      }
      this.save()
    } else {
      const p = this.data.pets[id]
      if (typeof p.bondLevel !== 'number' || !p.cooldowns) {
        this.data.pets[id] = this.normalizePet(p, idx, now, decayMult)
      } else {
        applyRealTimeNeglectDecay(p, now, { decayMult })
        ensureDailyBondReset(p, now)
      }
    }
    return this.data.pets[id]
  }

  applyDecayAll(now = Date.now()) {
    for (const id of Object.keys(this.data.pets)) {
      const p = this.data.pets[id]
      const biomeId = this.getAxieBiomeId(id)
      const decayMult = biomeId ? this.getBiomeComfort(biomeId).decayMult : 1
      applyRealTimeNeglectDecay(p, now, { decayMult })
      ensureDailyBondReset(p, now)
    }
  }

  toggleSlot(axieId: string, maxSlots: number, sandbox = false): boolean {
    if (this.getAxieBiomeId(axieId)) {
      this.removeAxieFromBiome(axieId)
      return false
    }
    if (this.data.sanctuaryIds.length >= maxSlots) return false
    const active = this.getActiveBiomeId()
    const order: BiomeId[] = [active, ...BIOME_IDS.filter((b) => b !== active)]
    for (const b of order) {
      const res = this.assignAxieToBiome(axieId, b, sandbox)
      if (res.ok) return true
    }
    return false
  }

  getBondLevel(id: string): number {
    return this.ensurePet(id).bondLevel
  }

  getBondXp(id: string): number {
    return this.ensurePet(id).bondXp
  }

  getMaxBondLevelAcrossRoster(roster: RosterStore): number {
    let maxLv = 1
    for (const r of roster.list()) {
      const lv = this.data.pets[r.id]?.bondLevel ?? 1
      if (lv > maxLv) maxLv = lv
    }
    return maxLv
  }

  getMaxNightmarePartsAcrossRoster(roster: RosterStore): number {
    let best = 0
    for (const r of roster.list()) {
      const count = countNightmareParts(r.partVariants, r.combo).total
      if (count > best) best = count
    }
    return best
  }

  private applyBiomeBondXp(
    id: string,
    baseXp: number,
    axieRecord?: CustomAxieRecord,
  ): { scaledXp: number; bonusApplied: boolean } {
    const biomeId = this.getAxieBiomeId(id)
    const mult = getBiomeBondXpMultiplier(biomeId, axieRecord)
    if (mult > 1) {
      return { scaledXp: Math.round(baseXp * mult), bonusApplied: true }
    }
    return { scaledXp: baseXp, bonusApplied: false }
  }

  petAxie(
    id: string,
    opts: { sandbox?: boolean; now?: number; axieRecord?: CustomAxieRecord } = {},
  ): SanctuaryActionResult {
    const now = opts.now ?? Date.now()
    const pet = this.ensurePet(id, 0, now)
    if (!opts.sandbox && now < pet.cooldowns.petUntil) {
      return { ok: false, xpGained: 0, levelsGained: 0, reason: 'Pet on cooldown', pet }
    }
    const alreadyMaxHappy = pet.happiness >= BOND_PET_MAX_HAPPINESS
    pet.sleeping = false
    pet.happiness = Math.min(100, Number((pet.happiness + 8).toFixed(1)))
    if (!opts.sandbox) {
      pet.cooldowns.petUntil = now + BOND_PET_COOLDOWN_MS
    }
    const { scaledXp, bonusApplied } = this.applyBiomeBondXp(id, BOND_PET_XP, opts.axieRecord)
    const xpRes =
      alreadyMaxHappy && !opts.sandbox
        ? { gained: 0, levelsGained: 0, capped: false }
        : grantBondXp(pet, scaledXp, now, { sandbox: opts.sandbox })
    this.save()
    return {
      ok: true,
      xpGained: xpRes.gained,
      levelsGained: xpRes.levelsGained,
      biomeBonusApplied: bonusApplied,
      reason:
        alreadyMaxHappy && !opts.sandbox
          ? '0 XP (Happiness ≥ 95%)'
          : xpRes.capped
            ? 'Daily Bond XP cap reached (150/150)'
            : undefined,
      pet,
    }
  }

  feedAxie(
    id: string,
    opts: {
      mode?: 'paid' | 'free'
      spendShards?: (amount: number) => boolean
      sandbox?: boolean
      now?: number
      axieRecord?: CustomAxieRecord
    } = {},
  ): SanctuaryActionResult {
    const now = opts.now ?? Date.now()
    const mode = opts.mode ?? 'free'
    const pet = this.ensurePet(id, 0, now)
    if (!opts.sandbox && now < pet.cooldowns.feedUntil) {
      return { ok: false, xpGained: 0, levelsGained: 0, reason: 'Feed on cooldown', pet }
    }
    if (mode === 'paid' && !opts.sandbox) {
      if (!opts.spendShards || !opts.spendShards(BOND_FEED_PAID_COST)) {
        return {
          ok: false,
          xpGained: 0,
          levelsGained: 0,
          reason: `Need ${BOND_FEED_PAID_COST} 🌙 for Berry`,
          pet,
        }
      }
    }
    const alreadyFull = pet.hunger >= BOND_FEED_MAX_HUNGER
    pet.sleeping = false
    pet.hunger = Math.min(100, Number((pet.hunger + (mode === 'paid' ? 28 : 18)).toFixed(1)))
    pet.happiness = Math.min(100, Number((pet.happiness + 6).toFixed(1)))
    if (!opts.sandbox) {
      pet.cooldowns.feedUntil =
        now + (mode === 'paid' ? BOND_FEED_PAID_COOLDOWN_MS : BOND_FEED_FREE_COOLDOWN_MS)
    }
    const { scaledXp, bonusApplied } = this.applyBiomeBondXp(id, BOND_FEED_XP, opts.axieRecord)
    const xpRes =
      alreadyFull && !opts.sandbox
        ? { gained: 0, levelsGained: 0, capped: false }
        : grantBondXp(pet, scaledXp, now, { sandbox: opts.sandbox })
    this.save()
    return {
      ok: true,
      xpGained: xpRes.gained,
      levelsGained: xpRes.levelsGained,
      biomeBonusApplied: bonusApplied,
      reason:
        alreadyFull && !opts.sandbox
          ? '0 XP (Hunger ≥ 85%)'
          : xpRes.capped
            ? 'Daily Bond XP cap reached (150/150)'
            : undefined,
      pet,
    }
  }

  feedAxies(
    ids: string[],
    opts: {
      mode?: 'paid' | 'free'
      spendShards?: (amount: number) => boolean
      sandbox?: boolean
      now?: number
      roster?: RosterStore
    } = {},
  ): { fedCount: number; highHappyFeeds: number; totalXp: number } {
    let fedCount = 0
    let highHappyFeeds = 0
    let totalXp = 0
    for (const id of ids) {
      const pre = this.ensurePet(id, 0, opts.now)
      const wasHighHappy = pre.happiness > 90
      const res = this.feedAxie(id, {
        ...opts,
        axieRecord: opts.roster?.get(id),
      })
      if (res.ok) {
        fedCount++
        totalXp += res.xpGained
        if (wasHighHappy) highHappyFeeds++
      }
    }
    return { fedCount, highHappyFeeds, totalXp }
  }

  playWithAxie(
    id: string,
    opts: { sandbox?: boolean; now?: number; axieRecord?: CustomAxieRecord } = {},
  ): SanctuaryActionResult {
    const now = opts.now ?? Date.now()
    const pet = this.ensurePet(id, 0, now)
    if (!opts.sandbox && now < pet.cooldowns.playUntil) {
      return { ok: false, xpGained: 0, levelsGained: 0, reason: 'Play on cooldown', pet }
    }
    const alreadyMaxHappy = pet.happiness >= BOND_PLAY_MAX_HAPPINESS
    pet.sleeping = false
    pet.bounceCount += 1
    pet.happiness = Math.min(100, Number((pet.happiness + 10).toFixed(1)))
    if (!opts.sandbox) {
      pet.cooldowns.playUntil = now + BOND_PLAY_COOLDOWN_MS
    }
    const { scaledXp, bonusApplied } = this.applyBiomeBondXp(id, BOND_PLAY_XP, opts.axieRecord)
    const xpRes =
      alreadyMaxHappy && !opts.sandbox
        ? { gained: 0, levelsGained: 0, capped: false }
        : grantBondXp(pet, scaledXp, now, { sandbox: opts.sandbox })
    this.save()
    return {
      ok: true,
      xpGained: xpRes.gained,
      levelsGained: xpRes.levelsGained,
      biomeBonusApplied: bonusApplied,
      reason:
        alreadyMaxHappy && !opts.sandbox
          ? '0 XP (Happiness ≥ 95%)'
          : xpRes.capped
            ? 'Daily Bond XP cap reached (150/150)'
            : undefined,
      pet,
    }
  }

  toggleRest(id: string): SanctuaryPetState {
    const pet = this.ensurePet(id)
    pet.sleeping = !pet.sleeping
    if (pet.sleeping) {
      pet.happiness = Math.min(100, Number((pet.happiness + 6).toFixed(1)))
    }
    this.save()
    return pet
  }

  recordDragDrop(
    id: string,
    xFrac: number,
    yFrac: number,
    opts: { sandbox?: boolean; now?: number; axieRecord?: CustomAxieRecord } = {},
  ): SanctuaryActionResult {
    const now = opts.now ?? Date.now()
    const pet = this.ensurePet(id, 0, now)
    pet.sleeping = false
    pet.x = Math.max(0.08, Math.min(0.92, xFrac))
    pet.y = Math.max(0.56, Math.min(0.9, yFrac))
    pet.bounceCount += 1
    if (!opts.sandbox && now < pet.cooldowns.playUntil) {
      this.save()
      return { ok: false, xpGained: 0, levelsGained: 0, reason: 'Play XP on cooldown', pet }
    }
    const alreadyMaxHappy = pet.happiness >= BOND_PLAY_MAX_HAPPINESS
    pet.happiness = Math.min(100, Number((pet.happiness + 6).toFixed(1)))
    if (!opts.sandbox) {
      pet.cooldowns.playUntil = now + BOND_PLAY_COOLDOWN_MS
    }
    const { scaledXp, bonusApplied } = this.applyBiomeBondXp(id, BOND_PLAY_XP, opts.axieRecord)
    const xpRes =
      alreadyMaxHappy && !opts.sandbox
        ? { gained: 0, levelsGained: 0, capped: false }
        : grantBondXp(pet, scaledXp, now, { sandbox: opts.sandbox })
    this.save()
    return {
      ok: true,
      xpGained: xpRes.gained,
      levelsGained: xpRes.levelsGained,
      biomeBonusApplied: bonusApplied,
      reason: alreadyMaxHappy && !opts.sandbox ? '0 XP (Happiness ≥ 95%)' : undefined,
      pet,
    }
  }

  awardBattleWinBondXp(
    teamAxieIds: string[],
    opts: { sandbox?: boolean; now?: number; roster?: RosterStore } = {},
  ): { totalXp: number; levelUps: Array<{ id: string; newLevel: number }> } {
    const now = opts.now ?? Date.now()
    let totalXp = 0
    const levelUps: Array<{ id: string; newLevel: number }> = []
    for (const id of teamAxieIds) {
      if (!id) continue
      const pet = this.ensurePet(id, 0, now)
      const { scaledXp } = this.applyBiomeBondXp(id, BOND_BATTLE_WIN_XP, opts.roster?.get(id))
      const res = grantBondXp(pet, scaledXp, now, { sandbox: opts.sandbox })
      totalXp += res.gained
      if (res.levelsGained > 0) {
        levelUps.push({ id, newLevel: res.newLevel })
      }
    }
    this.save()
    return { totalXp, levelUps }
  }

  setMainAxie(axieId: string, _maxSlots?: number, sandbox = false) {
    const existingBiome = this.getAxieBiomeId(axieId)
    if (!existingBiome) {
      const active = this.getActiveBiomeId()
      const res = this.assignAxieToBiome(axieId, active, sandbox)
      if (!res.ok) {
        for (const b of BIOME_IDS) {
          if (this.assignAxieToBiome(axieId, b, sandbox).ok) break
        }
      }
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
      return { label: 'SSR/Mystic', mult: 1.2 }
    }
    if (rec.rarity === 'Epic' || rec.awakened) {
      return { label: 'Epic', mult: 1.1 }
    }
    return { label: 'Rare', mult: 1.0 }
  }

  previewAfkHarvest(
    roster: RosterStore,
    now = Date.now(),
    opts: { sandbox?: boolean } = {},
  ): AfkHarvestPreview {
    const deployedEntries: Array<{ biomeId: BiomeId; record: CustomAxieRecord }> = []
    for (const biomeId of BIOME_IDS) {
      if (!this.isBiomeUnlocked(biomeId, !!opts.sandbox)) continue
      const cap = this.getBiomeSlotCap(biomeId, !!opts.sandbox)
      const ids = (this.data.biomeAssignments[biomeId] ?? []).slice(0, cap)
      for (const id of ids) {
        const rec = roster.get(id)
        if (rec) deployedEntries.push({ biomeId, record: rec })
      }
    }

    const count = deployedEntries.length
    if (count === 0) {
      return {
        axieCount: 0,
        avgHappiness: 0,
        avgHunger: 0,
        happinessMult: 0.5,
        collectibleMult: 1,
        comfortMult: 1,
        mainRarityLabel: 'None',
        mainRarityMult: 1.0,
        ratePerHour: 0,
        elapsedHours: 0,
        claimableShards: 0,
        claimableBondXpByAxie: {},
        totalClaimableBondXp: 0,
      }
    }

    const elapsedHours = Math.min(
      AFK_BANK_MAX_HOURS,
      Math.max(0, (now - this.data.lastCollectedAt) / 3_600_000),
    )

    let totalHap = 0
    let totalHun = 0
    let rawShardRate = 0
    const claimableBondXpByAxie: Record<string, number> = {}
    let totalClaimableBondXp = 0
    let totalCollectibleBonus = 0
    let totalComfortMult = 0

    for (const { biomeId, record: r } of deployedEntries) {
      const pet = this.ensurePet(r.id, 0, now)
      totalHap += pet.happiness
      totalHun += pet.hunger
      const mult = getNeglectMultipliers(pet.hunger, pet.happiness)
      const tierPerks = getAxieCollectibleTier(r)
      const tierMult = 1 + tierPerks.sanctuaryAfkBonus
      const comfort = this.getBiomeComfort(biomeId)
      totalCollectibleBonus += tierPerks.sanctuaryAfkBonus
      totalComfortMult += comfort.afkShardMult

      // 0.67 🌙/hr (exact 2/3 -> 2.0 🌙/hr per 3-Axie Biome, 6.0 🌙/hr across 9 happy Axies)
      // scaled by Neglect, Collectible Tier AFK bonus, and Biome Comfort (+15% at 100 Comfort).
      rawShardRate +=
        EXACT_SHARDS_PER_HAPPY_AXIE_HR * mult.shardMult * tierMult * comfort.afkShardMult

      // Passive AFK Bond XP: +3 XP/hr (max 12h bank) ONLY while Hunger > 60% & Happiness > 60%,
      // boosted +10% if Axie matches its Biome affinity.
      const baseAfkXp = computeAfkBondXp(pet.hunger, pet.happiness, elapsedHours)
      const affinityMult = getBiomeBondXpMultiplier(biomeId, r)
      const afkXp = Math.round(baseAfkXp * affinityMult)
      claimableBondXpByAxie[r.id] = afkXp
      totalClaimableBondXp += afkXp
    }

    const avgHappiness = totalHap / count
    const avgHunger = totalHun / count
    const happinessMult = avgHappiness < 30 || avgHunger < 30 ? 0.5 : 1.0
    const mainRec =
      roster.get(this.getMainAxieId() ?? deployedEntries[0].record.id) ?? deployedEntries[0].record
    const rarity = this.getRarityBoost(mainRec)
    const ratePerHour = Number(rawShardRate.toFixed(2))
    const claimableShards = Math.floor(ratePerHour * elapsedHours)

    return {
      axieCount: count,
      avgHappiness: Math.round(avgHappiness),
      avgHunger: Math.round(avgHunger),
      happinessMult,
      collectibleMult: Number((1 + totalCollectibleBonus / count).toFixed(2)),
      comfortMult: Number((totalComfortMult / count).toFixed(2)),
      mainRarityLabel: rarity.label,
      mainRarityMult: rarity.mult,
      ratePerHour,
      elapsedHours: Number(elapsedHours.toFixed(2)),
      claimableShards,
      claimableBondXpByAxie,
      totalClaimableBondXp,
    }
  }

  claimAfkHarvest(
    roster: RosterStore,
    now = Date.now(),
    opts: { sandbox?: boolean } = {},
  ): AfkHarvestPreview & { actualBondXpGranted: number } {
    const preview = this.previewAfkHarvest(roster, now, opts)
    let actualBondXpGranted = 0
    for (const [id, xp] of Object.entries(preview.claimableBondXpByAxie)) {
      if (xp <= 0) continue
      const pet = this.ensurePet(id, 0, now)
      const res = grantBondXp(pet, xp, now, { sandbox: opts.sandbox })
      actualBondXpGranted += res.gained
    }
    this.data.lastCollectedAt = now
    this.save()
    return { ...preview, actualBondXpGranted }
  }
}

export { AFK_BOND_MIN_STAT, AFK_BOND_XP_PER_HR }
