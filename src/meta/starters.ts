import type { AxieClass, AxieComboSpec, CustomAxieRecord } from '../engine'

export interface StarterAxieDef {
  axieId: number
  name: string
  axieClass: AxieClass
  initial: boolean
  signatureRuneId: string
  combo: AxieComboSpec
  unlockHint: string
}

export const STARTER_AXIES: StarterAxieDef[] = [
  // 3 Initial Starters
  {
    axieId: 1,
    name: 'Buba',
    axieClass: 'Beast',
    initial: true,
    signatureRuneId: 'endless-anger',
    combo: { body: 'body-fuzzy', eyes: 'beast-02', ears: 'beast-04', horn: 'plant-02', mouth: 'beast-02', back: 'plant-04', tail: 'beast-06', colorVariant: 2 },
    unlockHint: 'Initial Starter',
  },
  {
    axieId: 2,
    name: 'Olek',
    axieClass: 'Plant',
    initial: true,
    signatureRuneId: 'leafy-shield',
    combo: { body: 'body-sumo', eyes: 'plant-02', ears: 'reptile-04', horn: 'beast-04', mouth: 'plant-02', back: 'plant-06', tail: 'plant-08', colorVariant: 7 },
    unlockHint: 'Initial Starter',
  },
  {
    axieId: 3,
    name: 'Puffy',
    axieClass: 'Aquatic',
    initial: true,
    signatureRuneId: 'heart-of-ocean',
    combo: { body: 'body-normal', eyes: 'aquatic-02', ears: 'aquatic-04', horn: 'aquatic-06', mouth: 'beast-02', back: 'reptile-04', tail: 'aquatic-08', colorVariant: 14 },
    unlockHint: 'Initial Starter',
  },
  // 16 Mission-Exclusive Starter & Advanced Axies (NOT in Shop, Gacha, or Randomize)
  {
    axieId: 16,
    name: 'Ena',
    axieClass: 'Plant',
    initial: false,
    signatureRuneId: 'healing-force',
    combo: { body: 'body-sumo', eyes: 'plant-02', ears: 'plant-08', mouth: 'beast-04', horn: 'plant-04', back: 'bird-02', tail: 'bird-04', colorVariant: 8 },
    unlockHint: 'Mission: Login Day 1',
  },
  {
    axieId: 5,
    name: 'Tripp',
    axieClass: 'Beast',
    initial: false,
    signatureRuneId: 'savagery',
    combo: { body: 'body-fuzzy', eyes: 'beast-06', ears: 'beast-04', mouth: 'beast-02', horn: 'plant-06', back: 'bird-02', tail: 'beast-10', colorVariant: 3 },
    unlockHint: 'Mission: Win 1 Battle',
  },
  {
    axieId: 7,
    name: 'Venoki',
    axieClass: 'Reptile',
    initial: false,
    signatureRuneId: 'venom-spores',
    combo: { body: 'body-normal', eyes: 'reptile-02', ears: 'reptile-02', mouth: 'reptile-02', horn: 'reptile-02', back: 'plant-04', tail: 'bug-02', colorVariant: 24 },
    unlockHint: 'Mission: Pet Axies 5 times',
  },
  {
    axieId: 12,
    name: 'Momo',
    axieClass: 'Bird',
    initial: false,
    signatureRuneId: 'razor-feather',
    combo: { body: 'body-normal', eyes: 'bird-02', ears: 'bug-04', mouth: 'bird-02', horn: 'bird-02', back: 'bird-02', tail: 'bird-02', colorVariant: 31 },
    unlockHint: 'Mission: Feed 5 Berries',
  },
  {
    axieId: 17,
    name: 'Pomodoro',
    axieClass: 'Bug',
    initial: false,
    signatureRuneId: 'metamorphosis',
    combo: { body: 'body-normal', eyes: 'bird-04', ears: 'bug-08', mouth: 'beast-06', horn: 'beast-04', back: 'bug-04', tail: 'bug-06', colorVariant: 18 },
    unlockHint: 'Mission: Drag-Play 5 times',
  },
  {
    axieId: 23,
    name: 'Noir',
    axieClass: 'Aquatic',
    initial: false,
    signatureRuneId: 'tidal-force',
    combo: { body: 'body-normal', eyes: 'aquatic-04', ears: 'aquatic-10', mouth: 'aquatic-02', horn: 'beast-08', back: 'aquatic-08', tail: 'aquatic-04', colorVariant: 15 },
    unlockHint: 'Mission: Login Day 2',
  },
  {
    axieId: 24,
    name: 'Rouge',
    axieClass: 'Aquatic',
    initial: false,
    signatureRuneId: 'slippery-skin',
    combo: { body: 'body-normal', eyes: 'aquatic-06', ears: 'aquatic-10', mouth: 'aquatic-02', horn: 'plant-08', back: 'aquatic-08', tail: 'bug-08', colorVariant: 16 },
    unlockHint: 'Mission: Harvest 50 AFK Shards',
  },
  {
    axieId: 25,
    name: 'Mít',
    axieClass: 'Plant',
    initial: false,
    signatureRuneId: 'guardian-angel',
    combo: { body: 'body-sumo', eyes: 'beast-08', ears: 'plant-04', mouth: 'plant-06', horn: 'reptile-04', back: 'plant-08', tail: 'plant-10', colorVariant: 9 },
    unlockHint: 'Mission: Win 3 Battles',
  },
  {
    axieId: 18,
    name: 'Machito',
    axieClass: 'Reptile',
    initial: false,
    signatureRuneId: 'sturdy-fighter',
    combo: { body: 'body-normal', eyes: 'reptile-08', ears: 'reptile-06', mouth: 'reptile-04', horn: 'reptile-10', back: 'reptile-10', tail: 'reptile-02', colorVariant: 25 },
    unlockHint: 'Mission: Pet Axies 15 times',
  },
  {
    axieId: 20,
    name: 'Bard',
    axieClass: 'Plant',
    initial: false,
    signatureRuneId: 'healing-pulse',
    combo: { body: 'body-sumo', eyes: 'reptile-06', ears: 'plant-02', mouth: 'bird-04', horn: 'plant-06', back: 'bird-08', tail: 'plant-08', colorVariant: 10 },
    unlockHint: 'Mission: Feed 20 Berries',
  },
  {
    axieId: 11,
    name: 'Shillin',
    axieClass: 'Bug',
    initial: false,
    signatureRuneId: 'toxic-sting',
    combo: { body: 'body-normal', eyes: 'bug-02', ears: 'bug-02', mouth: 'bug-02', horn: 'beast-02', back: 'bird-04', tail: 'bug-04', colorVariant: 19 },
    unlockHint: 'Mission: Login Day 3',
  },
  {
    axieId: 19,
    name: 'Hope',
    axieClass: 'Beast',
    initial: false,
    signatureRuneId: 'greedy-leech',
    combo: { body: 'body-fuzzy', eyes: 'beast-06', ears: 'beast-06', mouth: 'beast-08', horn: 'beast-06', back: 'bird-06', tail: 'beast-04', colorVariant: 4 },
    unlockHint: 'Mission: Win 5 Battles',
  },
  {
    axieId: 14,
    name: 'Temujin',
    axieClass: 'Dawn',
    initial: false,
    signatureRuneId: 'radiant-spirit',
    combo: { body: 'body-mystic-normal', eyes: 'bird-02', ears: 'bird-02', mouth: 'beast-10', horn: 'beast-10', back: 'bird-06', tail: 'reptile-04', colorVariant: 43 },
    unlockHint: 'Secret Mission: ???',
  },
  {
    axieId: 15,
    name: 'Shufen',
    axieClass: 'Dusk',
    initial: false,
    signatureRuneId: 'shadow-ward',
    combo: { body: 'body-agamo', eyes: 'reptile-08', ears: 'bug-06', mouth: 'bug-04', horn: 'aquatic-04', back: 'reptile-02', tail: 'aquatic-06', colorVariant: 48 },
    unlockHint: 'Secret Mission: ???',
  },
  {
    axieId: 21,
    name: 'Xia',
    axieClass: 'Beast',
    initial: false,
    signatureRuneId: 'blood-pact',
    combo: { body: 'body-fuzzy', eyes: 'reptile-04', ears: 'beast-10', mouth: 'plant-04', horn: 'beast-02', back: 'beast-02', tail: 'beast-06', colorVariant: 5 },
    unlockHint: 'Secret Mission: ???',
  },
  {
    axieId: 22,
    name: 'Bing',
    axieClass: 'Beast',
    initial: false,
    signatureRuneId: 'pangolin-scale',
    combo: { body: 'body-fuzzy', eyes: 'beast-08', ears: 'beast-10', mouth: 'beast-10', horn: 'beast-08', back: 'plant-08', tail: 'beast-06', colorVariant: 6 },
    unlockHint: 'Secret Mission: ???',
  },
]

export const EXCLUSIVE_STARTER_IDS = new Set(STARTER_AXIES.map((s) => s.axieId))
export const EXCLUSIVE_STARTER_NAMES = new Set(STARTER_AXIES.map((s) => s.name.toLowerCase()))

export function toStarterRecord(def: StarterAxieDef, awakened = false): CustomAxieRecord {
  return {
    id: `starter-${def.name.toLowerCase().replace(/[^a-z0-9]/g, '')}`,
    name: def.name,
    axieClass: def.axieClass,
    starterAxieId: def.axieId,
    awakened,
    combo: { ...def.combo },
    runeId: def.signatureRuneId,
    charmIds: [],
    createdAt: Date.now() + def.axieId,
  }
}
