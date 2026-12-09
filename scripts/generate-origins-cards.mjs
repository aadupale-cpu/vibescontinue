import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const PROJECT_ROOT = path.resolve(__dirname, '..')
const REPOS_ROOT = path.resolve(PROJECT_ROOT, '../repos')

const cardsJson = JSON.parse(
  fs.readFileSync(
    path.resolve(REPOS_ROOT, 'axie-origins-asset-kit/Assets/OriginsKit/Catalogs/cards.json'),
    'utf8',
  ),
)
const genesJson = JSON.parse(
  fs.readFileSync(
    path.resolve(
      PROJECT_ROOT,
      'node_modules/@axieinfinity/mixer/dist/data/axie-2d-v3-stuff-genes.json',
    ),
    'utf8',
  ),
)
const partCards = new Set(
  fs.readdirSync(path.resolve(PROJECT_ROOT, 'public/assets/axie-part-cards')),
)
const partIcons = new Set(
  fs.readdirSync(path.resolve(PROJECT_ROOT, 'public/assets/axie-part-icon')),
)

const s1ByAbility = new Map()
const s2ByAbility = new Map()
for (const item of cardsJson.items || []) {
  if (!item.abilityId) continue
  const k = item.abilityId.toLowerCase()
  if (item.stage === 1) s1ByAbility.set(k, item)
  if (item.stage === 2) s2ByAbility.set(k, item)
}
for (const item of cardsJson.items || []) {
  if (!item.abilityId) continue
  const k = item.abilityId.toLowerCase()
  if (!s1ByAbility.has(k)) s1ByAbility.set(k, item)
}

const nameToArt = {}
for (const [id, item] of s1ByAbility.entries()) {
  if (partCards.has(`${id}.png`)) {
    const key = String(item.name || '').toLowerCase()
    if (key && !nameToArt[key]) {
      nameToArt[key] = `/assets/axie-part-cards/${id}.png`
    }
  }
}

function cleanDesc(raw) {
  if (!raw) return ''
  return String(raw)
    .replace(/<sprite\s+name="status#[^"]*"\s*>/gi, '')
    .replace(/<\/?[a-z][^>]*>/gi, '')
    .replace(/\s+/g, ' ')
    .trim()
}

function defaultVfxFor(cls, abilityType) {
  const c = cls.toLowerCase()
  if (abilityType === 'AttackMelee') return `${c}_bite`
  if (abilityType === 'AttackRanged') return `${c}_cast`
  return `${c}_cast`
}

const VALID_CARD_TAGS = new Set([
  'Retain',
  'Banish',
  'Ambush',
  'Innate',
  'Secret',
  'Power',
  'Curse',
  'Unplayable',
  'Ethereal',
])

const STATUS_MATCHERS = [
  { regex: /status#buff_rage|\brage\b/i, id: 'rage', name: 'Rage', kind: 'buff', target: 'self' },
  { regex: /status#debuff_bleed|\bbleed\b/i, id: 'bleed', name: 'Bleed', kind: 'debuff', target: 'target' },
  { regex: /status#debuff_poison|\bpoison\b/i, id: 'poison', name: 'Poison', kind: 'debuff', target: 'target' },
  { regex: /status#buff_bubble|\bbubble\b/i, id: 'bubble', name: 'Bubble', kind: 'buff', target: 'self' },
  { regex: /status#buff_leaf|\bleaf\b/i, id: 'leaf', name: 'Leaf', kind: 'buff', target: 'self' },
  { regex: /status#buff_feather|\bfeather\b/i, id: 'feather', name: 'Feather', kind: 'buff', target: 'self' },
  { regex: /status#buff_spike|\bspike\b/i, id: 'spike', name: 'Spike', kind: 'buff', target: 'self' },
  { regex: /status#neutral_taunt|\btaunt\b/i, id: 'taunt', name: 'Taunt', kind: 'buff', target: 'self' },
  { regex: /status#buff_stealth|\bstealth\b/i, id: 'stealth', name: 'Stealth', kind: 'buff', target: 'self' },
  { regex: /status#debuff_sleep|\bsleep\b|\bstun\b/i, id: 'sleep', name: 'Sleep', kind: 'debuff', target: 'target' },
  { regex: /status#debuff_fear|\bfear\b/i, id: 'fear', name: 'Fear', kind: 'debuff', target: 'target' },
  { regex: /status#debuff_vulnerable|\bvulnerable\b/i, id: 'vulnerable', name: 'Vulnerable', kind: 'debuff', target: 'target' },
  { regex: /status#debuff_grievous_wound|status#debuff_heal_block|grievous\s+wound|heal\s+block/i, id: 'heal_block', name: 'Heal Block', kind: 'debuff', target: 'target' },
  { regex: /status#debuff_weak|\bweak\b/i, id: 'weak', name: 'Weak', kind: 'debuff', target: 'target' },
  { regex: /status#debuff_fragile|\bfragile\b/i, id: 'fragile', name: 'Fragile', kind: 'debuff', target: 'target' },
]

function compileCard(item, abilityId, axieClass, partSlot, artUrl, stageNum) {
  const rawDesc = String(item?.description || '')
  const desc = cleanDesc(rawDesc)
  const tagsArr = Array.isArray(item?.tags) ? item.tags : []
  const attrsArr = Array.isArray(item?.attributes) ? item.attributes : []
  const abilityType = item?.abilityType || 'AttackMelee'
  const name = item?.name ? String(item.name).replace(/\+$/, '') : abilityId
  const nameLower = name.toLowerCase()

  const hasTag = (t) => tagsArr.includes(t)
  const isAttack =
    abilityType === 'AttackMelee' || abilityType === 'AttackRanged' || hasTag('attack')
  const isSkill = abilityType === 'Skill'
  const isSecret = abilityType === 'Secret' || attrsArr.includes('Secret')
  const isPower = abilityType === 'Power' || attrsArr.includes('Power')
  const is2e = hasTag('2e') || hasTag('2e_attack')
  const hasShield = hasTag('shield')
  const hasHeal = hasTag('heal')
  const hasAoe = hasTag('aoe_attack')
  const hasMulti = hasTag('multihit')

  // Energy cost strictly from official tags & card rules
  let cost = 1
  if (is2e) {
    cost = 2
  } else if (
    isSkill &&
    !hasShield &&
    !hasHeal &&
    !hasTag('summon') &&
    (attrsArr.includes('Banish') ||
      attrsArr.includes('Innate') ||
      hasTag('energy') ||
      ['nimo', 'cottontail', 'zeal', 'clear', 'tiny fan', 'sakura', 'confuse'].includes(nameLower))
  ) {
    cost = 0
  } else if (['cottontail', 'nimo', 'tiny fan', 'zeal', 'clear', 'post fight'].includes(nameLower)) {
    cost = 0
  }

  // Strictly match Damage / Shield / Heal to abilityType & tags
  let damage = 0
  let shield = 0
  let heal = 0
  const s2Add = stageNum === 2 ? 12 : 0

  if (isAttack) {
    if (is2e) {
      damage = hasAoe ? 85 : 120
      if (stageNum === 2) damage += 15
    } else if (cost === 0) {
      damage = 30 + (stageNum === 2 ? 10 : 0)
    } else if (hasAoe) {
      damage = 45 + (stageNum === 2 ? 10 : 0)
    } else if (hasMulti) {
      damage = 55 + (stageNum === 2 ? 10 : 0)
    } else if (hasShield || hasHeal || hasTag('buff') || hasTag('debuff') || hasTag('curse') || hasTag('draw')) {
      damage = 55 + (stageNum === 2 ? 10 : 0)
    } else {
      damage = 65 + (stageNum === 2 ? 12 : 0)
    }
    if (hasShield) shield = 35 + (stageNum === 2 ? 10 : 0)
    if (hasHeal) heal = 25 + (stageNum === 2 ? 10 : 0)
  } else if (isSecret) {
    shield = (hasShield ? 45 : 25) + s2Add
  } else if (isPower) {
    damage = 0
    shield = 0
    heal = 0
  } else if (isSkill) {
    if (hasShield) {
      shield = (is2e ? 105 : hasHeal || hasTag('summon') || hasTag('draw') ? 45 : 65) + s2Add
    }
    if (hasHeal) {
      if (nameLower === 'shiitake') {
        heal = stageNum === 2 ? 32 : 24
      } else {
        heal = (is2e ? 95 : hasShield || hasTag('summon') || hasTag('draw') ? 40 : 55) + s2Add
      }
    }
  }

  if (nameLower === 'turnip') {
    shield = stageNum === 2 ? 20 : 15
    heal = stageNum === 2 ? 50 : 45
  }

  // Exact CardTag[] from official attributes + Ambush + Spear keyword detection
  const cardTags = attrsArr.filter((a) => VALID_CARD_TAGS.has(a))
  if (/\bAmbush\b/i.test(desc) && !cardTags.includes('Ambush')) {
    cardTags.push('Ambush')
  }
  if (/spear/i.test(name) && !cardTags.includes('Spear')) {
    cardTags.push('Spear')
  }

  // Target type strictly from abilityType, tags, & description
  let targetType = 'self'
  if (isAttack) {
    if (hasAoe || /all\s+enemies/i.test(desc)) {
      targetType = 'all_enemies'
    } else if (/ambush|furthest|backdoor|target\s+any\s+enemy/i.test(desc)) {
      targetType = 'enemy_backdoor'
    } else {
      targetType = 'enemy'
    }
  } else if (isPower) {
    targetType = 'self'
  } else if (/all\s+allies|allied\s+axies/i.test(desc)) {
    targetType = 'all_allies'
  } else if (/target\s+any\s+ally|an\s+ally/i.test(desc) || hasHeal || hasShield || isSecret) {
    targetType = 'ally'
  } else if (hasTag('debuff') || hasTag('curse') || /enemy/i.test(desc)) {
    targetType = hasTag('multi_target') ? 'all_enemies' : 'enemy'
  }

  // Status effect (skip bogus Feather match on Feather Fan [consumes Feather] & Wing Horn [Feather Dagger])
  let statusApply = undefined
  if (nameLower !== 'feather fan' && nameLower !== 'wing horn' && abilityId !== 'plant-mouth-10') {
    for (const sm of STATUS_MATCHERS) {
      if (sm.regex.test(rawDesc)) {
        const m = desc.match(new RegExp(`(\\d+)\\s*(?:stacks?\\s+of\\s+)?${sm.name}`, 'i'))
        const parsedStacks = m ? Math.min(4, Math.max(1, Number(m[1]))) : 1
        let stacks = parsedStacks
        if (sm.id === 'rage' && /per\s+25%\s+hp|missing/i.test(desc)) {
          stacks = Math.max(2, stacks)
        }
        const target =
          sm.kind === 'debuff'
            ? 'target'
            : targetType === 'ally' || targetType === 'all_allies'
              ? 'target'
              : 'self'
        statusApply = {
          id: sm.id,
          name: sm.name,
          stacks: stageNum === 2 && damage === 0 && shield === 0 && heal === 0 ? stacks + 1 : stacks,
          kind: sm.kind,
          target,
        }
        break
      }
    }
  }
  if (!statusApply && hasTag('taunt')) {
    statusApply = {
      id: 'taunt',
      name: 'Taunt',
      stacks: stageNum === 2 ? 3 : 2,
      kind: 'buff',
      target: targetType === 'ally' ? 'target' : 'self',
    }
  }

  // Secret & Power effects
  const secretEffect = isSecret
    ? {
        name,
        shieldOnHit: stageNum === 2 ? 50 : 38,
        reflectDamage: stageNum === 2 ? 20 : 14,
      }
    : undefined

  const powerEffect = isPower
    ? {
        id: `pow-${abilityId}`,
        name,
        ...(hasShield
          ? { turnStartShield: stageNum === 2 ? 24 : 18 }
          : hasHeal
            ? { turnStartHeal: stageNum === 2 ? 22 : 16 }
            : { bonusDamage: stageNum === 2 ? 16 : 10 }),
      }
    : undefined

  // Summon (explicit mapping to all 8 Summoner Spine rigs, never silently falling back to trunk)
  let summon = undefined
  if (hasTag('summon') || /summon\s+a/i.test(desc)) {
    if (/mushroom/i.test(desc) || nameLower === 'shiitake') summon = { id: 'mushroom', slot: 'front' }
    else if (/mavis/i.test(desc) || nameLower === 'mavis') summon = { id: 'mavis', slot: 'back' }
    else if (/robin/i.test(desc) || nameLower === 'robin') summon = { id: 'robin', slot: 'back' }
    else if (/clover/i.test(desc) || nameLower === 'clover') summon = { id: 'clover', slot: 'back' }
    else if (/hermit\s*crab/i.test(desc)) summon = { id: 'crab', slot: 'front' }
    else if (/fruit\s*sloth/i.test(desc)) summon = { id: 'fruitsloth', slot: 'back' }
    else if (/sparrow/i.test(desc)) summon = { id: 'sparrow', slot: 'back' }
    else if (/trunk/i.test(desc) || nameLower === 'hollow') summon = { id: 'trunk', slot: 'front' }
  }

  const bulwarkMatch = desc.match(/\+(\d+)\s*Bulwark/i)
  const bulwarkGrant =
    bulwarkMatch && !/if\s+not\s+initial/i.test(desc)
      ? Math.max(1, Number(bulwarkMatch[1]))
      : undefined
  const turnipRocketTurns = nameLower === 'turnip' ? (stageNum === 2 ? 5 : 4) : undefined

  const furyBonusMatch = desc.match(/\+(\d+)\s*ATK\s+in\s+Fury\s+Form/i)
  const furyBonusDamage = furyBonusMatch
    ? Number(furyBonusMatch[1]) + (stageNum === 2 ? 10 : 0)
    : undefined

  // Curses (distinguish Enemy Discard Pile vs Enemy Draw Pile!)
  let addCurseToEnemy = undefined
  let addCurseKind = undefined
  let addCurseDest = undefined
  if (hasTag('curse') || /\b(goo|jinx|daze|void|burn)\b/i.test(desc)) {
    if (/shuffle|add.*into\s+enemy|add\s+\d+\s+goo|to\s+enemy\s+discard|curse/i.test(desc) || hasTag('curse')) {
      addCurseToEnemy = true
      if (/jinx/i.test(desc)) addCurseKind = 'jinx'
      else if (/daze/i.test(desc)) addCurseKind = 'daze'
      else if (/void/i.test(desc)) addCurseKind = 'void'
      else if (/confus/i.test(desc)) addCurseKind = 'confused'
      else if (/burn/i.test(desc)) addCurseKind = 'burn'
      else addCurseKind = 'goo'
      addCurseDest = /enemy\s+discard\s+pile|their\s+discard\s+pile/i.test(desc) ? 'discard' : 'draw'
    }
  }

  // Interactive card effects (Scry, Pick from Draw/Discard/Banish, Discard from Hand, Peek Enemy Draw/Hand)
  let cardInteraction = undefined
  const scryMatch = desc.match(/scry\s+(\d+)/i)
  if (scryMatch || hasTag('scry')) {
    const cnt = scryMatch ? Math.min(5, Math.max(1, Number(scryMatch[1]))) : 2
    cardInteraction = {
      kind: 'scry',
      count: cnt,
      minSelect: 0,
      maxSelect: cnt,
      ...(nameLower === 'larva' || /discard.*skill|secret/i.test(desc)
        ? { bonusOnSkillDiscard: 2 }
        : {}),
    }
  } else if (/look\s+at\s+the\s+top\s+(\d+)\s+cards?\s+of\s+enemy\s+draw/i.test(desc)) {
    const m = desc.match(/top\s+(\d+)/i)
    cardInteraction = {
      kind: 'peek_enemy_draw',
      count: m ? Number(m[1]) : 3,
      minSelect: 0,
      maxSelect: 1,
    }
  } else if (/pick\s+an?\s+(beast|bug|aquatic|bird|plant|reptile|mech|dawn|dusk)\s+card.*top\s+of\s+draw/i.test(desc)) {
    const m = desc.match(/pick\s+an?\s+(beast|bug|aquatic|bird|plant|reptile|mech|dawn|dusk)/i)
    const fc = m ? m[1].charAt(0).toUpperCase() + m[1].slice(1).toLowerCase() : undefined
    cardInteraction = {
      kind: 'pick_to_top',
      count: 1,
      minSelect: 1,
      maxSelect: 1,
      filterClass: fc,
    }
  } else if (/pick\s+\d+\s+([a-z\s]+?)\s+card.*into\s+hand/i.test(desc)) {
    const m = desc.match(/pick\s+\d+\s+([a-z\s]+?)\s+card/i)
    const fn = m ? m[1].trim() : undefined
    cardInteraction = {
      kind: 'pick_to_hand',
      count: 1,
      minSelect: 1,
      maxSelect: 1,
      filterName: fn && !/^(random|any)$/i.test(fn) ? fn : undefined,
    }
  } else if (/put\s+1\s+random\s+attack\s+from\s+draw\s+pile\s+into\s+hand/i.test(desc)) {
    cardInteraction = {
      kind: 'pick_to_hand',
      count: 1,
      minSelect: 1,
      maxSelect: 1,
    }
  } else if (/banished\s+cards/i.test(desc) && /swap|pick|return/i.test(desc)) {
    cardInteraction = {
      kind: 'pick_from_banish',
      count: 1,
      minSelect: 1,
      maxSelect: 1,
    }
  } else if (/draw\s+(\d+)\s+then\s+discard\s+(\d+)/i.test(desc)) {
    const m = desc.match(/discard\s+(\d+)/i)
    const cnt = m ? Number(m[1]) : 2
    cardInteraction = {
      kind: 'discard_from_hand',
      count: cnt,
      minSelect: cnt,
      maxSelect: cnt,
    }
  } else if (hasTag('foresight') || /look\s+at.*enemy.*hand|reveal.*enemy.*hand/i.test(desc)) {
    cardInteraction = {
      kind: 'peek_enemy_hand',
      count: 5,
      minSelect: 0,
      maxSelect: 0,
    }
  }

  let discardEnemyHand = undefined
  if (/discard\s+\d+\s+random\s+card\s+from\s+enemy\s+hand/i.test(desc)) {
    discardEnemyHand = 1
  }

  let destroyEnemyFragments = undefined
  const destroyFragMatch = desc.match(/destroy\s+(\d+)(?:-\d+)?\s+enemy\s+fragment/i)
  if (destroyFragMatch) {
    destroyEnemyFragments = stageNum === 2 && /1-2/.test(desc) ? 2 : Number(destroyFragMatch[1])
  }

  let stealFragments = undefined
  const stealFragMatch = desc.match(/steal\s+(\d+)\s+fragment/i)
  if (stealFragMatch) {
    stealFragments = Number(stealFragMatch[1])
  }

  let consumeFragments = undefined
  const consumeFragMatch = desc.match(/consume\s+(?:up\s+to\s+)?(\d+)\s+fragment/i)
  if (consumeFragMatch) {
    const maxConsume = Number(consumeFragMatch[1])
    const healMatch = desc.match(/heal\s+(\d+)\s+hp\s+for\s+each/i)
    consumeFragments = {
      max: maxConsume,
      ...(healMatch ? { healPerFragment: Number(healMatch[1]) } : {}),
      ...(/gain\s+1\s+energy/i.test(desc) ? { bonusEnergyAtMax: 1 } : {}),
    }
  }

  let dispelStacks = undefined
  const dispMatch = desc.match(/dispel\s*:\s*(\d+)/i)
  if (dispMatch || hasTag('dispel')) {
    dispelStacks = dispMatch ? Number(dispMatch[1]) : 3
  }

  const copyCardToHand = hasTag('copy') || /\+1\s+copy\b/i.test(desc) ? true : undefined
  if (!cardInteraction && copyCardToHand) {
    cardInteraction = {
      kind: 'copy_from_hand',
      count: 1,
      minSelect: 0,
      maxSelect: 1,
    }
  }

  let generateToolCard = undefined
  if (/strawberry/i.test(desc) || nameLower.includes('strawberry')) generateToolCard = 'strawberry'
  else if (/pure\s+water/i.test(desc)) generateToolCard = 'pure-water'
  else if (/revenge/i.test(desc)) generateToolCard = 'revenge'

  // Draw / Energy / Cleanse / Fragments / Archetype flags
  let drawCards = undefined
  const drawMatch = desc.match(/draw\s+(\d+)/i)
  if (drawMatch) drawCards = Math.min(3, Math.max(1, Number(drawMatch[1])))
  else if (hasTag('draw') || /put\s+it\s+into\s+hand/i.test(desc)) drawCards = 1

  let gainEnergy = undefined
  if (/gain\s+1\s+energy/i.test(desc)) gainEnergy = 1

  let burstFragments = undefined
  const fragMatch = desc.match(/(?:gain|\+)\s*(\d+)\s+fragment/i)
  if (fragMatch && !consumeFragments && !stealFragments && !destroyEnemyFragments) {
    burstFragments = Math.min(3, Math.max(1, Number(fragMatch[1])))
  } else if (/fragment/i.test(desc) && hasTag('energy') && !consumeFragments && !stealFragments && !destroyEnemyFragments) {
    burstFragments = 1
  }

  let cleanse = undefined
  if (hasTag('cleanse') || /cleanse/i.test(desc)) cleanse = 1

  // Multi-hit & HitTargetMode audit (single | randomEnemy | aoeAllEnemies)
  const isLittleOwl = nameLower === 'little owl'
  const isWingHorn = nameLower === 'wing horn'
  const isFeatherFan = nameLower === 'feather fan'
  const isPerch = nameLower === 'perch'
  const isTwinTail = nameLower === 'twin tail'

  const dealHitsMatch = desc.match(/(?:randomly\s+)?deal\s+(\d+)\s+hits?/i)
  const genericHitsMatch = desc.match(/(\d+)\s+hits?\b/i)
  let hits = 1
  if (isLittleOwl) {
    // Little Owl: Ambush, 2 base hits + littleOwlBonusHits (up to +5 -> 7 max hits)
    hits = 2
  } else if (isFeatherFan) {
    hits = 3
  } else if (isWingHorn) {
    hits = 4
  } else if (dealHitsMatch) {
    hits = Math.max(1, Number(dealHitsMatch[1]))
  } else if (hasMulti && genericHitsMatch) {
    hits = Math.max(1, Number(genericHitsMatch[1]))
  }

  let hitTargetMode = 'single'
  if (targetType === 'all_enemies' || hasAoe || /attack\s+all\s+enemies/i.test(desc)) {
    hitTargetMode = 'aoeAllEnemies'
  } else if (
    isWingHorn ||
    /randomly\s+deal\s+\d+\s+hits?/i.test(desc) ||
    /target\s+random\s+enemy/i.test(desc)
  ) {
    hitTargetMode = 'randomEnemy'
  } else {
    hitTargetMode = 'single'
  }

  // Keep Little Owl description aligned with 2 base hits (+1 per play, cap +5 -> 7 max)
  let finalDesc = desc || name
  if (isLittleOwl) {
    finalDesc = 'Ambush. Deal 2 hits. This Axie\'s Little Owl Cards get +1 Hit. (Cap: +5 Hits -> 7 Max)'
  }

  const littleOwlScaling = isLittleOwl ? true : undefined
  const wingHornDaggerTrigger = isWingHorn ? true : undefined
  const consumeFeatherForHits = isFeatherFan ? 3 : undefined
  const spendRemainingEnergy = isPerch ? true : undefined

  const nutScale = /nut\s+cracker/i.test(desc) || nameLower === 'nut cracker' ? true : undefined
  // Wing Horn adds Feather Dagger conditionally (on kill or <50% HP target), not unconditionally
  const generateFeatherDaggers =
    !isWingHorn && /feather\s+dagger/i.test(desc) ? (stageNum === 2 ? 2 : 1) : undefined
  const banishScaleMatch = desc.match(/\+(\d+)\s*dmg\s*(?:for\s+each|per).*banish/i)
  const banishScalePerCard =
    banishScaleMatch
      ? Number(banishScaleMatch[1])
      : /banish(?:ed\s+cards|\s+pile)/i.test(desc)
        ? stageNum === 2
          ? 15
          : 12
        : undefined
  const cursePayoffPerCard = /curse.*in\s+enemy/i.test(desc) ? (stageNum === 2 ? 15 : 10) : undefined

  // Ensure ZERO stubbed/empty cards across all 192 Origins cards
  const hasAnyEffect =
    damage > 0 ||
    shield > 0 ||
    heal > 0 ||
    statusApply ||
    secretEffect ||
    powerEffect ||
    drawCards ||
    gainEnergy ||
    burstFragments ||
    cleanse ||
    summon ||
    addCurseToEnemy ||
    discardEnemyHand ||
    destroyEnemyFragments ||
    dispelStacks ||
    copyCardToHand ||
    cardInteraction ||
    generateFeatherDaggers ||
    generateToolCard
  if (!hasAnyEffect) {
    if (isSkill) {
      drawCards = 1
      burstFragments = 1
    } else {
      damage = 55 + (stageNum === 2 ? 10 : 0)
    }
  }

  // Guarantee Stage 2 strictly improves stats or utility without changing identity
  if (stageNum === 2 && damage === 0 && shield === 0 && heal === 0 && !statusApply && !powerEffect) {
    drawCards = (drawCards ?? 0) + 1
  }

  const card = {
    id: abilityId,
    name,
    axieClass,
    partSlot,
    artUrl,
    stage: stageNum,
    cost,
    damage,
    shield,
    heal,
    vfxId: item?.vfxId || defaultVfxFor(axieClass, abilityType),
    targetType,
    hits,
    hitTargetMode,
    tags: cardTags,
    description: stageNum === 2 ? `★ Stage 2: ${finalDesc}` : finalDesc,
  }
  if (isTwinTail) {
    card.hits = 1
    card.hitTargetMode = 'single'
  }
  if (abilityId === 'plant-mouth-10') {
    card.targetType = 'any'
    card.reverseHealOnEnemy = true
    card.hits = 1
    card.hitTargetMode = 'single'
    card.tags = ['Initial']
    const swDesc =
      'Target any Ally or Enemy. On Allies, apply 4 Silence Whisper. On Enemies, Reverse Heal and if Initial, apply 2 Sleep to a random Enemy.'
    card.description = stageNum === 2 ? `★ Stage 2: ${swDesc}` : swDesc
  }
  if (littleOwlScaling) card.littleOwlScaling = true
  if (wingHornDaggerTrigger) card.wingHornDaggerTrigger = true
  if (consumeFeatherForHits) card.consumeFeatherForHits = consumeFeatherForHits
  if (furyBonusDamage) card.furyBonusDamage = furyBonusDamage
  if (bulwarkGrant) card.bulwarkGrant = bulwarkGrant
  if (turnipRocketTurns) card.turnipRocketTurns = turnipRocketTurns
  if (spendRemainingEnergy) card.spendRemainingEnergy = true
  if (statusApply) card.statusApply = statusApply
  if (secretEffect) card.secretEffect = secretEffect
  if (powerEffect) card.powerEffect = powerEffect
  if (drawCards) card.drawCards = drawCards
  if (gainEnergy) card.gainEnergy = gainEnergy
  if (burstFragments) card.burstFragments = burstFragments
  if (cleanse) card.cleanse = cleanse
  if (summon) card.summon = summon
  if (addCurseToEnemy) {
    card.addCurseToEnemy = true
    card.addCurseKind = addCurseKind
    card.addCurseDest = addCurseDest
  }
  if (discardEnemyHand) card.discardEnemyHand = discardEnemyHand
  if (destroyEnemyFragments) card.destroyEnemyFragments = destroyEnemyFragments
  if (stealFragments) card.stealFragments = stealFragments
  if (consumeFragments) card.consumeFragments = consumeFragments
  if (dispelStacks) card.dispelStacks = dispelStacks
  if (copyCardToHand) card.copyCardToHand = true
  if (generateToolCard) card.generateToolCard = generateToolCard
  if (cardInteraction) card.cardInteraction = cardInteraction
  if (nutScale) card.nutScale = true
  if (generateFeatherDaggers) card.generateFeatherDaggers = generateFeatherDaggers
  if (banishScalePerCard) card.banishScalePerCard = banishScalePerCard
  if (cursePayoffPerCard) card.cursePayoffPerCard = cursePayoffPerCard
  return card
}

const catalogOut = {}
const metaOut = {}
const skinToAbility = {}

for (const p of genesJson.items.parts) {
  const clsLower = p.class.toLowerCase()
  const slotLower = p.partType.toLowerCase()
  const val = String(p.partValue).padStart(2, '0')
  const abilityId = `${clsLower}-${slotLower}-${val}`
  const axieClass = p.class.charAt(0).toUpperCase() + p.class.slice(1)
  const partSlot = p.partType.charAt(0).toUpperCase() + p.partType.slice(1)

  const item1 = s1ByAbility.get(abilityId)
  const item2 = s2ByAbility.get(abilityId) || item1
  const name = item1 ? String(item1.name) : abilityId
  const nameKey = name.toLowerCase()

  let artUrl = ''
  if (partCards.has(`${abilityId}.png`)) {
    artUrl = `/assets/axie-part-cards/${abilityId}.png`
  } else if (nameToArt[nameKey]) {
    artUrl = nameToArt[nameKey]
  } else if (partIcons.has(`${clsLower}-${slotLower}.png`)) {
    artUrl = `/assets/axie-part-icon/${clsLower}-${slotLower}.png`
  } else {
    artUrl = `/assets/axie-class-icon/${clsLower}.png`
  }
  if (!nameToArt[nameKey]) nameToArt[nameKey] = artUrl

  const stage1 = compileCard(item1, abilityId, axieClass, partSlot, artUrl, 1)
  const stage2 = compileCard(item2, abilityId, axieClass, partSlot, artUrl, 2)
  catalogOut[abilityId] = { stage1, stage2 }

  metaOut[abilityId] = {
    abilityId,
    name: stage1.name,
    partClass: axieClass,
    partSlot,
    artUrl,
    cost: stage1.cost,
    description: stage1.description,
  }

  for (const skin of p.skins || []) {
    if (skin) skinToAbility[`${slotLower}:${skin}`] = abilityId
  }
  for (const skin2 of p.skinsLv2 || []) {
    if (skin2) skinToAbility[`${slotLower}:${skin2}`] = abilityId
  }
}

const catalogTs = `// Auto-generated from OriginsKit Catalogs/cards.json (192 Axie parts, Stage 1 & Stage 2)
import type { CardDef } from './types'

export interface OriginsPartCardEntry {
  stage1: CardDef
  stage2: CardDef
}

export const ORIGINS_PART_CARDS: Record<string, OriginsPartCardEntry> = ${JSON.stringify(catalogOut, null, 2)} as unknown as Record<string, OriginsPartCardEntry>
`

const partCardArtTs = `// Auto-generated from OriginsKit Catalogs/cards.json & axie-part-cards
export interface PartCardMeta {
  abilityId: string
  name: string
  partClass: string
  partSlot: string
  artUrl: string
  cost: number
  description: string
}

export const PART_CARD_META: Record<string, PartCardMeta> = ${JSON.stringify(metaOut, null, 2)}

export const PART_SKIN_TO_ABILITY: Record<string, string> = ${JSON.stringify(skinToAbility, null, 2)}

export const CARD_NAME_TO_ART: Record<string, string> = ${JSON.stringify(nameToArt, null, 2)}

export function getPartCardMeta(slot: string, skinValue: string): PartCardMeta | null {
  const key = \`\${slot.toLowerCase()}:\${skinValue}\`
  const ab = PART_SKIN_TO_ABILITY[key]
  return ab ? PART_CARD_META[ab] ?? null : null
}

export function getCardArtByName(name: string, axieClass: string, partSlot: string): string {
  const byName = CARD_NAME_TO_ART[name.toLowerCase()]
  if (byName) return byName
  const cls = axieClass.toLowerCase()
  const slot = partSlot.toLowerCase()
  const baseClasses = ['aquatic', 'beast', 'bird', 'bug', 'plant', 'reptile']
  if (baseClasses.includes(cls)) {
    return \`/assets/axie-part-icon/\${cls}-\${slot}.png\`
  }
  const classIconMap: Record<string, string> = {
    mech: '/assets/axie-class-icon/hidden_1.png',
    dawn: '/assets/axie-class-icon/hidden_2.png',
    dusk: '/assets/axie-class-icon/hidden_3.png',
  }
  return classIconMap[cls] ?? \`/assets/axie-class-icon/\${cls}.png\`
}
`

fs.writeFileSync(path.resolve(PROJECT_ROOT, 'src/engine/originsCardsCatalog.ts'), catalogTs)
fs.writeFileSync(path.resolve(PROJECT_ROOT, 'src/engine/partCardArt.ts'), partCardArtTs)

console.log(
  `Generated ${Object.keys(catalogOut).length} Origins part cards (S1+S2) and ${Object.keys(skinToAbility).length} skin mappings.`,
)
for (const id of ['beast-tail-06', 'beast-tail-02', 'beast-mouth-02', 'aquatic-tail-04', 'bird-eyes-02', 'plant-back-06']) {
  const e = catalogOut[id].stage1
  console.log(
    `  ${id} (${e.name}): cost=${e.cost} atk=${e.damage} shd=${e.shield} heal=${e.heal} status=${e.statusApply?.id ?? '-'} summon=${e.summon?.id ?? '-'} tags=[${e.tags.join(',')}]`,
  )
}
