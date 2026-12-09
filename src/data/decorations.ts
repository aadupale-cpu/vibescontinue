export type BiomeId = 'meadow' | 'lagoon' | 'ruins'

export type DecorCategory = 'accessory' | 'nature' | 'toy'

export type InteractiveToyKind = 'ball' | 'scratch' | 'music'

export type DecorVisualDef =
  | {
      kind: 'summon'
      folder: string
      base: string
      scale: number
      fallbackImage: string
    }
  | {
      kind: 'sprite'
      imagePath: string
      scale: number
      tintGlow?: string
    }
  | {
      kind: 'badge-crest'
      imagePath: string
      accent: string
      glow: string
    }
  | {
      kind: 'procedural'
      shape: 'rug' | 'berry-basket' | 'moonshard-lamp' | 'scratching-post' | 'music-box'
    }

export type DecorMilestoneUnlock =
  | { kind: 'nightmareParts'; count: number; label: string }
  | { kind: 'towerFloor'; floor: number; label: string }
  | { kind: 'bondLevel'; level: number; label: string }

export interface DecorItemDef {
  id: string
  name: string
  category: DecorCategory
  icon: string
  desc: string
  comfort: number
  price: number
  starter?: boolean
  milestone?: DecorMilestoneUnlock
  /** Solid objects block Axies & other solid props around their bottom footprint. */
  solid: boolean
  /** Flat floor props (rugs, clover patches) allow Axies & solid props on top. */
  walkable?: boolean
  /** Compact elliptical ground-base radius in room percentage (0..100). */
  radiusXPct: number
  radiusYPct: number
  interactiveToy?: InteractiveToyKind
  visual: DecorVisualDef
}

export interface PlacedDecor {
  id: string
  itemId: string
  /** Normalized room horizontal coordinate (0..100). */
  xPct: number
  /** Normalized room vertical coordinate (0..100), anchored at prop's ground base. */
  yPct: number
  flipX: boolean
  /** Manual layer nudge: -1 behind, 0 auto (depth-sorted by yPct), +1 front. */
  zLayer: -1 | 0 | 1
}

export interface BiomeWallpaperDef {
  id: string
  name: string
  bgPath: string
  minTowerFloor?: number
  defaultForBiome?: BiomeId
}

export const BIOME_WALLPAPER_CATALOG: readonly BiomeWallpaperDef[] = [
  {
    id: 'wp-meadow',
    name: 'Lunacian Meadow',
    bgPath: '/backgrounds/class/bg-plant.jpg',
    defaultForBiome: 'meadow',
  },
  {
    id: 'wp-lagoon',
    name: 'Coral Lagoon',
    bgPath: '/backgrounds/class/bg-aquatic.jpg',
    defaultForBiome: 'lagoon',
  },
  {
    id: 'wp-ruins',
    name: 'Ancient Ruins',
    bgPath: '/backgrounds/class/bg-dusk.jpg',
    defaultForBiome: 'ruins',
  },
  {
    id: 'wp-beast-savanna',
    name: 'Beast Savanna',
    bgPath: '/backgrounds/class/bg-beast.jpg',
  },
  {
    id: 'wp-sky-nest',
    name: 'Skyward Nest',
    bgPath: '/backgrounds/class/bg-bird.jpg',
  },
  {
    id: 'wp-ember-grove',
    name: 'Autumn Grove',
    bgPath: '/backgrounds/events/autumn24/autumn24_bg.png',
    minTowerFloor: 10,
  },
  {
    id: 'wp-dawn-sanctum',
    name: 'Dawn Sanctum',
    bgPath: '/backgrounds/class/bg-dawn.jpg',
    minTowerFloor: 20,
  },
  {
    id: 'wp-nightmare-hall',
    name: 'Nightmare Hollow',
    bgPath: '/backgrounds/events/halloween24/halloween24_bg.png',
    minTowerFloor: 35,
  },
  {
    id: 'wp-frost-glade',
    name: 'Winter Glade',
    bgPath: '/backgrounds/events/winter24/winter24_bg.png',
    minTowerFloor: 45,
  },
] as const

export const DECORATIONS_CATALOG: readonly DecorItemDef[] = [
  // === ORIGINS ACCESSORIES (9) ===
  {
    id: 'acc-robin-plush',
    name: 'Little Robin Plushie',
    category: 'accessory',
    icon: '🐦',
    desc: 'Cheerful Origins robin plushie that bobs gently beside your Axies.',
    comfort: 10,
    price: 0,
    starter: true,
    solid: true,
    radiusXPct: 5.5,
    radiusYPct: 3.4,
    visual: {
      kind: 'summon',
      folder: 'littlerobin',
      base: 'LittleRobin',
      scale: 0.13,
      fallbackImage: '/status-icons/buff_robin.png',
    },
  },
  {
    id: 'acc-sloth-plush',
    name: 'Fruit Sloth Plush',
    category: 'accessory',
    icon: '🦥',
    desc: 'Relaxed Lunacian Fruit Sloth plushie holding fresh berries.',
    comfort: 12,
    price: 80,
    solid: true,
    radiusXPct: 6.0,
    radiusYPct: 3.6,
    visual: {
      kind: 'summon',
      folder: 'fruitsloth',
      base: 'FruitSloth',
      scale: 0.13,
      fallbackImage: '/status-icons/buff_leaf.png',
    },
  },
  {
    id: 'acc-hermit-crab',
    name: 'True Fan Hermit Crab',
    category: 'accessory',
    icon: '🦀',
    desc: 'Cheerful beachside hermit crab mascot from Coral Lagoon.',
    comfort: 12,
    price: 90,
    solid: true,
    radiusXPct: 5.8,
    radiusYPct: 3.6,
    visual: {
      kind: 'summon',
      folder: 'truefanhermitcrab',
      base: 'TrueFanHermitCrab',
      scale: 0.13,
      fallbackImage: '/status-icons/buff_bubble.png',
    },
  },
  {
    id: 'acc-lunar-lion',
    name: 'Lunar Lion Lantern',
    category: 'accessory',
    icon: '🏮',
    desc: 'Festive Lunacian lantern guardian that warms the entire room.',
    comfort: 14,
    price: 110,
    milestone: { kind: 'towerFloor', floor: 15, label: 'Free at Tower F15 (or 110 🌙)' },
    solid: true,
    radiusXPct: 6.4,
    radiusYPct: 4.0,
    visual: {
      kind: 'sprite',
      imagePath: '/backgrounds/events/lunar/Lion_L.png',
      scale: 0.15,
    },
  },
  {
    id: 'acc-arena-banner',
    name: "Champion's Banner",
    category: 'accessory',
    icon: '🚩',
    desc: 'Origins Arena standard flying proudly over your Biome.',
    comfort: 14,
    price: 140,
    milestone: { kind: 'towerFloor', floor: 30, label: 'Free at Tower F30 (or 140 🌙)' },
    solid: true,
    radiusXPct: 5.0,
    radiusYPct: 3.2,
    visual: {
      kind: 'sprite',
      imagePath: '/pve/ui/InBattle/flag_location.png',
      scale: 0.42,
    },
  },
  {
    id: 'acc-guardian-statue',
    name: 'Ancient Arena Statue',
    category: 'accessory',
    icon: '🗿',
    desc: 'Carved Lunacian monolith symbolizing veteran caretaker mastery.',
    comfort: 15,
    price: 160,
    milestone: { kind: 'bondLevel', level: 20, label: 'Free at Bond Lv 20 (or 160 🌙)' },
    solid: true,
    radiusXPct: 7.0,
    radiusYPct: 4.2,
    visual: {
      kind: 'sprite',
      imagePath: '/backgrounds/events/arena/layers/13_STATUE.png',
      scale: 0.14,
    },
  },
  {
    id: 'acc-bloodmaw',
    name: 'Bloodmaw Crest',
    category: 'accessory',
    icon: '🩸',
    desc: 'Nightmare crest radiating crimson flame. Unlocks at 2+ Nightmare parts.',
    comfort: 15,
    price: 180,
    milestone: { kind: 'nightmareParts', count: 2, label: 'Free with 2+ Nightmare Parts' },
    solid: true,
    radiusXPct: 5.5,
    radiusYPct: 3.4,
    visual: {
      kind: 'badge-crest',
      imagePath: '/status-icons/bloodmoon.png',
      accent: '#dc2626',
      glow: '#f43f5e',
    },
  },
  {
    id: 'acc-eyewyrm',
    name: 'Eyewyrm Companion',
    category: 'accessory',
    icon: '👁️',
    desc: 'Floating abyssal optic pedestal. Unlocks at 2+ Nightmare parts.',
    comfort: 15,
    price: 180,
    milestone: { kind: 'nightmareParts', count: 2, label: 'Free with 2+ Nightmare Parts' },
    solid: true,
    radiusXPct: 5.2,
    radiusYPct: 3.3,
    visual: {
      kind: 'badge-crest',
      imagePath: '/status-icons/debuff_fear.png',
      accent: '#7c3aed',
      glow: '#c084fc',
    },
  },
  {
    id: 'acc-nightbloom',
    name: 'Nightbloom Halo',
    category: 'accessory',
    icon: '🥀',
    desc: 'Obsidian dark-petal shrine. Unlocks at 2+ Nightmare parts.',
    comfort: 15,
    price: 180,
    milestone: { kind: 'nightmareParts', count: 2, label: 'Free with 2+ Nightmare Parts' },
    solid: true,
    radiusXPct: 5.5,
    radiusYPct: 3.4,
    visual: {
      kind: 'badge-crest',
      imagePath: '/status-icons/buff_requiem.png',
      accent: '#9333ea',
      glow: '#e879f9',
    },
  },

  // === LUNACIAN NATURE & PROPS (9) ===
  {
    id: 'prop-clover-patch',
    name: 'Clover Patch',
    category: 'nature',
    icon: '🍀',
    desc: 'Soft walkable lucky clovers where Axies love to stroll and nap.',
    comfort: 10,
    price: 0,
    starter: true,
    solid: false,
    walkable: true,
    radiusXPct: 8.5,
    radiusYPct: 4.5,
    visual: {
      kind: 'summon',
      folder: 'clover',
      base: 'Clover',
      scale: 0.13,
      fallbackImage: '/status-icons/buff_leaf.png',
    },
  },
  {
    id: 'prop-cozy-rug',
    name: 'Cozy Woven Rug',
    category: 'nature',
    icon: '🧶',
    desc: 'Warm woven floor rug. Walkable — place furniture or Axies right on top!',
    comfort: 12,
    price: 0,
    starter: true,
    solid: false,
    walkable: true,
    radiusXPct: 11.5,
    radiusYPct: 5.6,
    visual: {
      kind: 'procedural',
      shape: 'rug',
    },
  },
  {
    id: 'prop-glowing-mushroom',
    name: 'Glowing Mushroom',
    category: 'nature',
    icon: '🍄',
    desc: 'Bioluminescent forest shroom that softly pulses with healing spores.',
    comfort: 12,
    price: 60,
    solid: true,
    radiusXPct: 5.5,
    radiusYPct: 3.5,
    visual: {
      kind: 'summon',
      folder: 'mushroom',
      base: 'Mushroom',
      scale: 0.14,
      fallbackImage: '/status-icons/buff_mushroom.png',
    },
  },
  {
    id: 'prop-trunk-bench',
    name: 'Tree Trunk Bench',
    category: 'nature',
    icon: '🪵',
    desc: 'Sturdy hollowed Lunacian trunk bench for cozy rest breaks.',
    comfort: 13,
    price: 75,
    solid: true,
    radiusXPct: 7.2,
    radiusYPct: 4.2,
    visual: {
      kind: 'summon',
      folder: 'trunk',
      base: 'Trunk',
      scale: 0.14,
      fallbackImage: '/status-icons/buff_bulwark.png',
    },
  },
  {
    id: 'prop-mavis-perch',
    name: 'Mavis Perch',
    category: 'nature',
    icon: '🦉',
    desc: 'Friendly Mavis companion perched proudly on a meadow branch.',
    comfort: 13,
    price: 85,
    solid: true,
    radiusXPct: 5.8,
    radiusYPct: 3.6,
    visual: {
      kind: 'summon',
      folder: 'mavis',
      base: 'Mavis',
      scale: 0.13,
      fallbackImage: '/status-icons/buff_feather.png',
    },
  },
  {
    id: 'prop-sparrow-nest',
    name: 'Sparrow Nest',
    category: 'nature',
    icon: '🪺',
    desc: 'Sunny Lunacian sparrow perch unlocked at Bond Lv 10 or via Shop.',
    comfort: 12,
    price: 90,
    milestone: { kind: 'bondLevel', level: 10, label: 'Free at Bond Lv 10 (or 90 🌙)' },
    solid: true,
    radiusXPct: 5.8,
    radiusYPct: 3.6,
    visual: {
      kind: 'summon',
      folder: 'sparrow',
      base: 'Sparrow',
      scale: 0.13,
      fallbackImage: '/status-icons/buff_eggshell.png',
    },
  },
  {
    id: 'prop-berry-basket',
    name: 'Berry Basket',
    category: 'nature',
    icon: '🧺',
    desc: 'Woven picnic basket overflowing with sweet Lunacian berries.',
    comfort: 10,
    price: 50,
    solid: true,
    radiusXPct: 5.2,
    radiusYPct: 3.4,
    visual: {
      kind: 'procedural',
      shape: 'berry-basket',
    },
  },
  {
    id: 'prop-crystal-shard',
    name: 'Crystal Shard',
    category: 'nature',
    icon: '💎',
    desc: 'Radiant Aether energy vessel shimmering with Lunacian starlight.',
    comfort: 14,
    price: 95,
    solid: true,
    radiusXPct: 5.4,
    radiusYPct: 3.5,
    visual: {
      kind: 'sprite',
      imagePath: '/pve/ui/InBattle/energy_jar.png',
      scale: 0.44,
      tintGlow: '#38bdf8',
    },
  },
  {
    id: 'prop-moonshard-lamp',
    name: 'Moonshard Lamp',
    category: 'nature',
    icon: '🌙',
    desc: 'Warm crescent lantern that casts a golden glow across your Biome.',
    comfort: 14,
    price: 100,
    solid: true,
    radiusXPct: 5.0,
    radiusYPct: 3.4,
    visual: {
      kind: 'procedural',
      shape: 'moonshard-lamp',
    },
  },

  // === INTERACTIVE TOYS (3) ===
  {
    id: 'toy-bounce-ball',
    name: 'Bounce Ball',
    category: 'toy',
    icon: '🏐',
    desc: 'Interactive toy! Bump or drop an Axie nearby to roll & bounce the ball.',
    comfort: 12,
    price: 0,
    starter: true,
    solid: true,
    interactiveToy: 'ball',
    radiusXPct: 4.8,
    radiusYPct: 3.2,
    visual: {
      kind: 'sprite',
      imagePath: '/status-icons/buff_beachball.png',
      scale: 0.56,
    },
  },
  {
    id: 'toy-scratching-post',
    name: 'Scratching Post',
    category: 'toy',
    icon: '🪵',
    desc: 'Interactive toy! Axies hop & claw happily when they bump into it.',
    comfort: 13,
    price: 70,
    solid: true,
    interactiveToy: 'scratch',
    radiusXPct: 5.5,
    radiusYPct: 3.6,
    visual: {
      kind: 'procedural',
      shape: 'scratching-post',
    },
  },
  {
    id: 'toy-music-box',
    name: 'Music Box',
    category: 'toy',
    icon: '🎵',
    desc: 'Interactive toy! Plays floating musical notes when Axies dance near it.',
    comfort: 15,
    price: 110,
    solid: true,
    interactiveToy: 'music',
    radiusXPct: 5.8,
    radiusYPct: 3.6,
    visual: {
      kind: 'procedural',
      shape: 'music-box',
    },
  },
] as const

export const STARTER_DECOR_IDS: readonly string[] = DECORATIONS_CATALOG.filter(
  (d) => d.starter,
).map((d) => d.id)

export function getDecorById(id: string): DecorItemDef | undefined {
  return DECORATIONS_CATALOG.find((d) => d.id === id)
}

export function getWallpaperByPath(bgPath: string): BiomeWallpaperDef | undefined {
  return BIOME_WALLPAPER_CATALOG.find((w) => w.bgPath === bgPath)
}
