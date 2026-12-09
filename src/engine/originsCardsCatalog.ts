// Auto-generated from OriginsKit Catalogs/cards.json (192 Axie parts, Stage 1 & Stage 2)
import type { CardDef } from './types'

export interface OriginsPartCardEntry {
  stage1: CardDef
  stage2: CardDef
}

export const ORIGINS_PART_CARDS: Record<string, OriginsPartCardEntry> = {
  "beast-eyes-02": {
    "stage1": {
      "id": "beast-eyes-02",
      "name": "Zeal",
      "axieClass": "Beast",
      "partSlot": "Eyes",
      "artUrl": "/assets/axie-part-icon/beast-eyes.png",
      "stage": 1,
      "cost": 0,
      "damage": 0,
      "shield": 0,
      "heal": 0,
      "vfxId": "beast_cast",
      "targetType": "self",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Banish"
      ],
      "description": "Initial: pick a Beast Card from Discard Pile; otherwise, from Draw Pile. Put it on top of Draw Pile. Banish.",
      "cardInteraction": {
        "kind": "pick_to_top",
        "count": 1,
        "minSelect": 1,
        "maxSelect": 1,
        "filterClass": "Beast"
      }
    },
    "stage2": {
      "id": "beast-eyes-02",
      "name": "Zeal",
      "axieClass": "Beast",
      "partSlot": "Eyes",
      "artUrl": "/assets/axie-part-icon/beast-eyes.png",
      "stage": 2,
      "cost": 0,
      "damage": 0,
      "shield": 0,
      "heal": 0,
      "vfxId": "beast_cast",
      "targetType": "self",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Banish"
      ],
      "description": "★ Stage 2: Pick a Beast Card from Draw Pile or Discard Pile. Put it on top of Draw Pile. Banish.",
      "drawCards": 1,
      "cardInteraction": {
        "kind": "pick_to_top",
        "count": 1,
        "minSelect": 1,
        "maxSelect": 1,
        "filterClass": "Beast"
      }
    }
  },
  "beast-eyes-04": {
    "stage1": {
      "id": "beast-eyes-04",
      "name": "Little Peas",
      "axieClass": "Beast",
      "partSlot": "Eyes",
      "artUrl": "/assets/axie-part-icon/beast-eyes.png",
      "stage": 1,
      "cost": 1,
      "damage": 55,
      "shield": 0,
      "heal": 0,
      "vfxId": "beast_smash",
      "targetType": "enemy",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "Apply 3 Vulnerable.",
      "statusApply": {
        "id": "vulnerable",
        "name": "Vulnerable",
        "stacks": 3,
        "kind": "debuff",
        "target": "target"
      }
    },
    "stage2": {
      "id": "beast-eyes-04",
      "name": "Little Peas",
      "axieClass": "Beast",
      "partSlot": "Eyes",
      "artUrl": "/assets/axie-part-icon/beast-eyes.png",
      "stage": 2,
      "cost": 1,
      "damage": 65,
      "shield": 0,
      "heal": 0,
      "vfxId": "beast_smash",
      "targetType": "enemy",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "★ Stage 2: Apply 5 Vulnerable.",
      "statusApply": {
        "id": "vulnerable",
        "name": "Vulnerable",
        "stacks": 4,
        "kind": "debuff",
        "target": "target"
      }
    }
  },
  "beast-eyes-08": {
    "stage1": {
      "id": "beast-eyes-08",
      "name": "Puppy",
      "axieClass": "Beast",
      "partSlot": "Eyes",
      "artUrl": "/assets/axie-part-icon/beast-eyes.png",
      "stage": 1,
      "cost": 1,
      "damage": 0,
      "shield": 0,
      "heal": 55,
      "vfxId": "beast_cast",
      "targetType": "ally",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "Target any ally. +1 Rage. Purify: 1.",
      "statusApply": {
        "id": "rage",
        "name": "Rage",
        "stacks": 1,
        "kind": "buff",
        "target": "target"
      }
    },
    "stage2": {
      "id": "beast-eyes-08",
      "name": "Puppy",
      "axieClass": "Beast",
      "partSlot": "Eyes",
      "artUrl": "/assets/axie-part-icon/beast-eyes.png",
      "stage": 2,
      "cost": 1,
      "damage": 0,
      "shield": 0,
      "heal": 67,
      "vfxId": "beast_cast",
      "targetType": "ally",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "★ Stage 2: Target any ally. +1 Rage. Purify: 2.",
      "statusApply": {
        "id": "rage",
        "name": "Rage",
        "stacks": 1,
        "kind": "buff",
        "target": "target"
      }
    }
  },
  "beast-eyes-10": {
    "stage1": {
      "id": "beast-eyes-10",
      "name": "Chubby",
      "axieClass": "Beast",
      "partSlot": "Eyes",
      "artUrl": "/assets/axie-part-icon/beast-eyes.png",
      "stage": 1,
      "cost": 2,
      "damage": 85,
      "shield": 0,
      "heal": 0,
      "vfxId": "beast_slash",
      "targetType": "all_enemies",
      "hits": 1,
      "hitTargetMode": "aoeAllEnemies",
      "tags": [],
      "description": "Attack all enemies. Apply 5 Bleed.",
      "statusApply": {
        "id": "bleed",
        "name": "Bleed",
        "stacks": 4,
        "kind": "debuff",
        "target": "target"
      }
    },
    "stage2": {
      "id": "beast-eyes-10",
      "name": "Chubby",
      "axieClass": "Beast",
      "partSlot": "Eyes",
      "artUrl": "/assets/axie-part-icon/beast-eyes.png",
      "stage": 2,
      "cost": 2,
      "damage": 100,
      "shield": 0,
      "heal": 0,
      "vfxId": "beast_slash",
      "targetType": "all_enemies",
      "hits": 1,
      "hitTargetMode": "aoeAllEnemies",
      "tags": [],
      "description": "★ Stage 2: Attack all enemies. Apply 6 Bleed.",
      "statusApply": {
        "id": "bleed",
        "name": "Bleed",
        "stacks": 4,
        "kind": "debuff",
        "target": "target"
      }
    }
  },
  "beast-ears-02": {
    "stage1": {
      "id": "beast-ears-02",
      "name": "Nyan",
      "axieClass": "Beast",
      "partSlot": "Ears",
      "artUrl": "/assets/axie-part-icon/beast-ears.png",
      "stage": 1,
      "cost": 1,
      "damage": 55,
      "shield": 0,
      "heal": 0,
      "vfxId": "beast_slash",
      "targetType": "enemy_backdoor",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Ambush"
      ],
      "description": "Ambush. On targets with Bleed, create a Bloodstorm; otherwise, apply 6 Bleed.",
      "statusApply": {
        "id": "bleed",
        "name": "Bleed",
        "stacks": 4,
        "kind": "debuff",
        "target": "target"
      }
    },
    "stage2": {
      "id": "beast-ears-02",
      "name": "Nyan",
      "axieClass": "Beast",
      "partSlot": "Ears",
      "artUrl": "/assets/axie-part-icon/beast-ears.png",
      "stage": 2,
      "cost": 1,
      "damage": 65,
      "shield": 0,
      "heal": 0,
      "vfxId": "beast_slash",
      "targetType": "enemy_backdoor",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Ambush"
      ],
      "description": "★ Stage 2: Ambush. On target with Bleed, create up to 2 Bloodstorms; otherwise, apply 6 Bleed.",
      "statusApply": {
        "id": "bleed",
        "name": "Bleed",
        "stacks": 4,
        "kind": "debuff",
        "target": "target"
      }
    }
  },
  "beast-ears-04": {
    "stage1": {
      "id": "beast-ears-04",
      "name": "Nut Cracker",
      "axieClass": "Beast",
      "partSlot": "Ears",
      "artUrl": "/assets/axie-part-cards/beast-mouth-02.png",
      "stage": 1,
      "cost": 1,
      "damage": 65,
      "shield": 0,
      "heal": 0,
      "vfxId": "beast_throw",
      "targetType": "enemy",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "This Axie's Nut Cracker Cards get +10 ATK. (Cap: +60 ATK)",
      "nutScale": true
    },
    "stage2": {
      "id": "beast-ears-04",
      "name": "Nut Cracker",
      "axieClass": "Beast",
      "partSlot": "Ears",
      "artUrl": "/assets/axie-part-cards/beast-mouth-02.png",
      "stage": 2,
      "cost": 1,
      "damage": 77,
      "shield": 0,
      "heal": 0,
      "vfxId": "beast_throw",
      "targetType": "enemy",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "★ Stage 2: This Axie's Nut Cracker Cards get +10 ATK. (Cap: +60 ATK)",
      "nutScale": true
    }
  },
  "beast-ears-06": {
    "stage1": {
      "id": "beast-ears-06",
      "name": "Innocent Lamb",
      "axieClass": "Beast",
      "partSlot": "Ears",
      "artUrl": "/assets/axie-part-icon/beast-ears.png",
      "stage": 1,
      "cost": 0,
      "damage": 0,
      "shield": 0,
      "heal": 0,
      "vfxId": "beast_cast",
      "targetType": "self",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Banish"
      ],
      "description": "On your next turn, +1 copy of this Axie's other Skill / Secret Cards to Hand. Banish.",
      "copyCardToHand": true,
      "cardInteraction": {
        "kind": "copy_from_hand",
        "count": 1,
        "minSelect": 0,
        "maxSelect": 1
      }
    },
    "stage2": {
      "id": "beast-ears-06",
      "name": "Innocent Lamb",
      "axieClass": "Beast",
      "partSlot": "Ears",
      "artUrl": "/assets/axie-part-icon/beast-ears.png",
      "stage": 2,
      "cost": 0,
      "damage": 0,
      "shield": 0,
      "heal": 0,
      "vfxId": "beast_cast",
      "targetType": "self",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Banish"
      ],
      "description": "★ Stage 2: On your next turn, +1 copy with 10% bonus Stat of this Axie's other Skill / Secret Cards to Hand. Banish.",
      "drawCards": 1,
      "copyCardToHand": true,
      "cardInteraction": {
        "kind": "copy_from_hand",
        "count": 1,
        "minSelect": 0,
        "maxSelect": 1
      }
    }
  },
  "beast-ears-08": {
    "stage1": {
      "id": "beast-ears-08",
      "name": "Zen",
      "axieClass": "Beast",
      "partSlot": "Ears",
      "artUrl": "/assets/axie-part-icon/beast-ears.png",
      "stage": 1,
      "cost": 1,
      "damage": 55,
      "shield": 0,
      "heal": 0,
      "vfxId": "beast_gore",
      "targetType": "enemy",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "+1 Rage to allied Axies.",
      "statusApply": {
        "id": "rage",
        "name": "Rage",
        "stacks": 1,
        "kind": "buff",
        "target": "self"
      }
    },
    "stage2": {
      "id": "beast-ears-08",
      "name": "Zen",
      "axieClass": "Beast",
      "partSlot": "Ears",
      "artUrl": "/assets/axie-part-icon/beast-ears.png",
      "stage": 2,
      "cost": 1,
      "damage": 65,
      "shield": 0,
      "heal": 0,
      "vfxId": "beast_gore",
      "targetType": "enemy",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "★ Stage 2: +1 Rage to allied Axies.",
      "statusApply": {
        "id": "rage",
        "name": "Rage",
        "stacks": 1,
        "kind": "buff",
        "target": "self"
      }
    }
  },
  "beast-ears-10": {
    "stage1": {
      "id": "beast-ears-10",
      "name": "Puppy",
      "axieClass": "Beast",
      "partSlot": "Ears",
      "artUrl": "/assets/axie-part-icon/beast-eyes.png",
      "stage": 1,
      "cost": 1,
      "damage": 65,
      "shield": 0,
      "heal": 0,
      "vfxId": "beast_bite",
      "targetType": "enemy",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "Heal allies for HP equal to 25% of ATK. Whenever this Axie heals another allied Axie ≥ 8 HP, +5 ATK. (Cap: 70 bonus ATK)"
    },
    "stage2": {
      "id": "beast-ears-10",
      "name": "Puppy",
      "axieClass": "Beast",
      "partSlot": "Ears",
      "artUrl": "/assets/axie-part-icon/beast-eyes.png",
      "stage": 2,
      "cost": 1,
      "damage": 77,
      "shield": 0,
      "heal": 0,
      "vfxId": "beast_bite",
      "targetType": "enemy",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "★ Stage 2: Heal allies for HP equal to 25% of ATK. Whenever this Axie heals another allied Axie ≥ 8 HP, +7 ATK. (Cap: 84 bonus ATK)"
    }
  },
  "beast-ears-12": {
    "stage1": {
      "id": "beast-ears-12",
      "name": "Belieber",
      "axieClass": "Beast",
      "partSlot": "Ears",
      "artUrl": "/assets/axie-part-icon/beast-ears.png",
      "stage": 1,
      "cost": 1,
      "damage": 55,
      "shield": 0,
      "heal": 0,
      "vfxId": "beast_bite",
      "targetType": "enemy",
      "hits": 2,
      "hitTargetMode": "single",
      "tags": [],
      "description": "Consume up to 3 Rage. Deal 2 hits. +30% DMG per Rage consumed.",
      "statusApply": {
        "id": "rage",
        "name": "Rage",
        "stacks": 3,
        "kind": "buff",
        "target": "self"
      }
    },
    "stage2": {
      "id": "beast-ears-12",
      "name": "Belieber",
      "axieClass": "Beast",
      "partSlot": "Ears",
      "artUrl": "/assets/axie-part-icon/beast-ears.png",
      "stage": 2,
      "cost": 1,
      "damage": 65,
      "shield": 0,
      "heal": 0,
      "vfxId": "beast_bite",
      "targetType": "enemy",
      "hits": 2,
      "hitTargetMode": "single",
      "tags": [],
      "description": "★ Stage 2: Consume up to 3 Rage. Deal 2 hits. +35% DMG per Rage consumed.",
      "statusApply": {
        "id": "rage",
        "name": "Rage",
        "stacks": 3,
        "kind": "buff",
        "target": "self"
      }
    }
  },
  "beast-back-02": {
    "stage1": {
      "id": "beast-back-02",
      "name": "Ronin",
      "axieClass": "Beast",
      "partSlot": "Back",
      "artUrl": "/assets/axie-part-cards/beast-back-02.png",
      "stage": 1,
      "cost": 1,
      "damage": 65,
      "shield": 0,
      "heal": 0,
      "vfxId": "beast_slash",
      "targetType": "enemy",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "For each Energy Spent before this Card this turn, deal 50% of this Card's ATK as Bonus DMG."
    },
    "stage2": {
      "id": "beast-back-02",
      "name": "Ronin",
      "axieClass": "Beast",
      "partSlot": "Back",
      "artUrl": "/assets/axie-part-cards/beast-back-02.png",
      "stage": 2,
      "cost": 1,
      "damage": 77,
      "shield": 0,
      "heal": 0,
      "vfxId": "beast_slash",
      "targetType": "enemy",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "★ Stage 2: For each Energy Spent before this Card this turn, deal 50% of this Card's ATK as Bonus DMG."
    }
  },
  "beast-back-04": {
    "stage1": {
      "id": "beast-back-04",
      "name": "Hero",
      "axieClass": "Beast",
      "partSlot": "Back",
      "artUrl": "/assets/axie-part-cards/beast-back-04.png",
      "stage": 1,
      "cost": 1,
      "damage": 55,
      "shield": 0,
      "heal": 0,
      "vfxId": "beast_smash",
      "targetType": "enemy",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "Limit 3: Put 1 random Attack from Draw Pile into Hand.",
      "drawCards": 1,
      "cardInteraction": {
        "kind": "pick_to_hand",
        "count": 1,
        "minSelect": 1,
        "maxSelect": 1
      }
    },
    "stage2": {
      "id": "beast-back-04",
      "name": "Hero",
      "axieClass": "Beast",
      "partSlot": "Back",
      "artUrl": "/assets/axie-part-cards/beast-back-04.png",
      "stage": 2,
      "cost": 1,
      "damage": 65,
      "shield": 0,
      "heal": 0,
      "vfxId": "beast_smash",
      "targetType": "enemy",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "★ Stage 2: Limit 3: Put 1 random Attack from Draw Pile into Hand. Bonus 10% Stat to that card.",
      "drawCards": 1,
      "cardInteraction": {
        "kind": "pick_to_hand",
        "count": 1,
        "minSelect": 1,
        "maxSelect": 1
      }
    }
  },
  "beast-back-06": {
    "stage1": {
      "id": "beast-back-06",
      "name": "Jaguar",
      "axieClass": "Beast",
      "partSlot": "Back",
      "artUrl": "/assets/axie-part-cards/beast-back-06.png",
      "stage": 1,
      "cost": 1,
      "damage": 55,
      "shield": 0,
      "heal": 0,
      "vfxId": "beast_smash",
      "targetType": "enemy_backdoor",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Ambush"
      ],
      "description": "Ambush. On targets with Bleed, create a Bloodstorm; otherwise, apply 6 Bleed.",
      "statusApply": {
        "id": "bleed",
        "name": "Bleed",
        "stacks": 4,
        "kind": "debuff",
        "target": "target"
      }
    },
    "stage2": {
      "id": "beast-back-06",
      "name": "Jaguar",
      "axieClass": "Beast",
      "partSlot": "Back",
      "artUrl": "/assets/axie-part-cards/beast-back-06.png",
      "stage": 2,
      "cost": 1,
      "damage": 65,
      "shield": 0,
      "heal": 0,
      "vfxId": "beast_smash",
      "targetType": "enemy_backdoor",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Ambush"
      ],
      "description": "★ Stage 2: Ambush. On target with Bleed, create up to 2 Bloodstorms; otherwise, apply 6 Bleed.",
      "statusApply": {
        "id": "bleed",
        "name": "Bleed",
        "stacks": 4,
        "kind": "debuff",
        "target": "target"
      }
    }
  },
  "beast-back-08": {
    "stage1": {
      "id": "beast-back-08",
      "name": "Risky Beast",
      "axieClass": "Beast",
      "partSlot": "Back",
      "artUrl": "/assets/axie-part-cards/beast-back-08.png",
      "stage": 1,
      "cost": 1,
      "damage": 55,
      "shield": 0,
      "heal": 0,
      "vfxId": "beast_projectile",
      "targetType": "enemy",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "Initial: +30 DMG & apply 3 Bleed to self.",
      "statusApply": {
        "id": "bleed",
        "name": "Bleed",
        "stacks": 3,
        "kind": "debuff",
        "target": "target"
      }
    },
    "stage2": {
      "id": "beast-back-08",
      "name": "Risky Beast",
      "axieClass": "Beast",
      "partSlot": "Back",
      "artUrl": "/assets/axie-part-cards/beast-back-08.png",
      "stage": 2,
      "cost": 1,
      "damage": 65,
      "shield": 0,
      "heal": 0,
      "vfxId": "beast_projectile",
      "targetType": "enemy",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "★ Stage 2: Initial: +30 DMG & apply 2 Bleed to self.",
      "statusApply": {
        "id": "bleed",
        "name": "Bleed",
        "stacks": 2,
        "kind": "debuff",
        "target": "target"
      }
    }
  },
  "beast-back-10": {
    "stage1": {
      "id": "beast-back-10",
      "name": "Timber",
      "axieClass": "Beast",
      "partSlot": "Back",
      "artUrl": "/assets/axie-part-cards/beast-back-10.png",
      "stage": 1,
      "cost": 1,
      "damage": 0,
      "shield": 45,
      "heal": 0,
      "vfxId": "beast_cast",
      "targetType": "ally",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Secret"
      ],
      "description": "Shield any ally. +1 Bulwark. Next turn, whenever an ally is hit, add a Lumber Shield to Hand. (Cap: 3 cards)",
      "bulwarkGrant": 1,
      "secretEffect": {
        "name": "Timber",
        "shieldOnHit": 38,
        "reflectDamage": 14
      }
    },
    "stage2": {
      "id": "beast-back-10",
      "name": "Timber",
      "axieClass": "Beast",
      "partSlot": "Back",
      "artUrl": "/assets/axie-part-cards/beast-back-10.png",
      "stage": 2,
      "cost": 1,
      "damage": 0,
      "shield": 57,
      "heal": 0,
      "vfxId": "beast_cast",
      "targetType": "ally",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Secret"
      ],
      "description": "★ Stage 2: Shield any ally. +1 Bulwark. Next turn, whenever an ally is hit, add a Lumber Shield to Hand. (Cap: 4 cards)",
      "bulwarkGrant": 1,
      "secretEffect": {
        "name": "Timber",
        "shieldOnHit": 50,
        "reflectDamage": 20
      }
    }
  },
  "beast-back-12": {
    "stage1": {
      "id": "beast-back-12",
      "name": "Furball",
      "axieClass": "Beast",
      "partSlot": "Back",
      "artUrl": "/assets/axie-part-cards/beast-back-12.png",
      "stage": 1,
      "cost": 1,
      "damage": 55,
      "shield": 0,
      "heal": 0,
      "vfxId": "beast_throw",
      "targetType": "enemy",
      "hits": 2,
      "hitTargetMode": "single",
      "tags": [],
      "description": "Deal 2 hits. If you have >1 Energy, using this Card will count as spending 2."
    },
    "stage2": {
      "id": "beast-back-12",
      "name": "Furball",
      "axieClass": "Beast",
      "partSlot": "Back",
      "artUrl": "/assets/axie-part-cards/beast-back-12.png",
      "stage": 2,
      "cost": 1,
      "damage": 65,
      "shield": 0,
      "heal": 0,
      "vfxId": "beast_throw",
      "targetType": "enemy",
      "hits": 2,
      "hitTargetMode": "single",
      "tags": [],
      "description": "★ Stage 2: Deal 2 hits. If you have >1 Energy, using this Card will count as spending 2 and +1 hit."
    }
  },
  "beast-horn-02": {
    "stage1": {
      "id": "beast-horn-02",
      "name": "Little Branch",
      "axieClass": "Beast",
      "partSlot": "Horn",
      "artUrl": "/assets/axie-part-cards/beast-horn-02.png",
      "stage": 1,
      "cost": 2,
      "damage": 120,
      "shield": 0,
      "heal": 0,
      "vfxId": "beast_gore",
      "targetType": "enemy",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "+1 Rage per living ally.",
      "statusApply": {
        "id": "rage",
        "name": "Rage",
        "stacks": 1,
        "kind": "buff",
        "target": "self"
      }
    },
    "stage2": {
      "id": "beast-horn-02",
      "name": "Little Branch",
      "axieClass": "Beast",
      "partSlot": "Horn",
      "artUrl": "/assets/axie-part-cards/beast-horn-02.png",
      "stage": 2,
      "cost": 2,
      "damage": 135,
      "shield": 0,
      "heal": 0,
      "vfxId": "beast_gore",
      "targetType": "enemy",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "★ Stage 2: +1 Rage per living ally.",
      "statusApply": {
        "id": "rage",
        "name": "Rage",
        "stacks": 1,
        "kind": "buff",
        "target": "self"
      }
    }
  },
  "beast-horn-04": {
    "stage1": {
      "id": "beast-horn-04",
      "name": "Imp",
      "axieClass": "Beast",
      "partSlot": "Horn",
      "artUrl": "/assets/axie-part-cards/beast-horn-04.png",
      "stage": 1,
      "cost": 1,
      "damage": 65,
      "shield": 0,
      "heal": 0,
      "vfxId": "beast_gore",
      "targetType": "enemy",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Retain"
      ],
      "description": "Retain. +35 ATK in Fury Form.",
      "furyBonusDamage": 35
    },
    "stage2": {
      "id": "beast-horn-04",
      "name": "Imp",
      "axieClass": "Beast",
      "partSlot": "Horn",
      "artUrl": "/assets/axie-part-cards/beast-horn-04.png",
      "stage": 2,
      "cost": 1,
      "damage": 77,
      "shield": 0,
      "heal": 0,
      "vfxId": "beast_gore",
      "targetType": "enemy",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Retain"
      ],
      "description": "★ Stage 2: Retain. +35 ATK in Fury Form.",
      "furyBonusDamage": 45
    }
  },
  "beast-horn-06": {
    "stage1": {
      "id": "beast-horn-06",
      "name": "Merry",
      "axieClass": "Beast",
      "partSlot": "Horn",
      "artUrl": "/assets/axie-part-cards/beast-horn-06.png",
      "stage": 1,
      "cost": 1,
      "damage": 0,
      "shield": 65,
      "heal": 0,
      "vfxId": "beast_cast",
      "targetType": "ally",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "Target any ally. Initial: -1 Bulwark and shield allies for 50% of Base Shield instead; otherwise, +1 Bulwark.",
      "bulwarkGrant": 1
    },
    "stage2": {
      "id": "beast-horn-06",
      "name": "Merry",
      "axieClass": "Beast",
      "partSlot": "Horn",
      "artUrl": "/assets/axie-part-cards/beast-horn-06.png",
      "stage": 2,
      "cost": 1,
      "damage": 0,
      "shield": 77,
      "heal": 0,
      "vfxId": "beast_cast",
      "targetType": "ally",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "★ Stage 2: Target any ally. Initial: shield allies for 50% of Base Shield instead; otherwise, +1 Bulwark.",
      "bulwarkGrant": 1
    }
  },
  "beast-horn-08": {
    "stage1": {
      "id": "beast-horn-08",
      "name": "Pocky",
      "axieClass": "Beast",
      "partSlot": "Horn",
      "artUrl": "/assets/axie-part-cards/beast-horn-08.png",
      "stage": 1,
      "cost": 1,
      "damage": 55,
      "shield": 0,
      "heal": 0,
      "vfxId": "beast_gore",
      "targetType": "enemy",
      "hits": 2,
      "hitTargetMode": "single",
      "tags": [],
      "description": "Deal 2 hits to lowest HP enemy Axie. Apply 2 Taunt.",
      "statusApply": {
        "id": "taunt",
        "name": "Taunt",
        "stacks": 2,
        "kind": "buff",
        "target": "self"
      }
    },
    "stage2": {
      "id": "beast-horn-08",
      "name": "Pocky",
      "axieClass": "Beast",
      "partSlot": "Horn",
      "artUrl": "/assets/axie-part-cards/beast-horn-08.png",
      "stage": 2,
      "cost": 1,
      "damage": 65,
      "shield": 0,
      "heal": 0,
      "vfxId": "beast_gore",
      "targetType": "enemy",
      "hits": 2,
      "hitTargetMode": "single",
      "tags": [],
      "description": "★ Stage 2: Deal 2 hits to lowest HP enemy Axie. Apply 3 Taunt.",
      "statusApply": {
        "id": "taunt",
        "name": "Taunt",
        "stacks": 3,
        "kind": "buff",
        "target": "self"
      }
    }
  },
  "beast-horn-10": {
    "stage1": {
      "id": "beast-horn-10",
      "name": "Dual Blade",
      "axieClass": "Beast",
      "partSlot": "Horn",
      "artUrl": "/assets/axie-part-cards/beast-horn-10.png",
      "stage": 1,
      "cost": 1,
      "damage": 55,
      "shield": 0,
      "heal": 0,
      "vfxId": "beast_slash",
      "targetType": "enemy_backdoor",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "Target any enemy. Apply 3 Doubt & 1 Grievous Wound",
      "statusApply": {
        "id": "heal_block",
        "name": "Heal Block",
        "stacks": 1,
        "kind": "debuff",
        "target": "target"
      }
    },
    "stage2": {
      "id": "beast-horn-10",
      "name": "Dual Blade",
      "axieClass": "Beast",
      "partSlot": "Horn",
      "artUrl": "/assets/axie-part-cards/beast-horn-10.png",
      "stage": 2,
      "cost": 1,
      "damage": 65,
      "shield": 0,
      "heal": 0,
      "vfxId": "beast_slash",
      "targetType": "enemy_backdoor",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "★ Stage 2: Target any enemy. Apply 3 Doubt and 1 Grievous Wound. On target > 8 Bleed, apply 1 Grievous Wound.",
      "statusApply": {
        "id": "bleed",
        "name": "Bleed",
        "stacks": 4,
        "kind": "debuff",
        "target": "target"
      }
    }
  },
  "beast-horn-12": {
    "stage1": {
      "id": "beast-horn-12",
      "name": "Arco",
      "axieClass": "Beast",
      "partSlot": "Horn",
      "artUrl": "/assets/axie-part-cards/beast-horn-12.png",
      "stage": 1,
      "cost": 1,
      "damage": 45,
      "shield": 0,
      "heal": 0,
      "vfxId": "beast_gore",
      "targetType": "all_enemies",
      "hits": 1,
      "hitTargetMode": "aoeAllEnemies",
      "tags": [],
      "description": "Attack all enemies. Detect: 1. On targets with Secret, +10 DMG."
    },
    "stage2": {
      "id": "beast-horn-12",
      "name": "Arco",
      "axieClass": "Beast",
      "partSlot": "Horn",
      "artUrl": "/assets/axie-part-cards/beast-horn-12.png",
      "stage": 2,
      "cost": 1,
      "damage": 55,
      "shield": 0,
      "heal": 0,
      "vfxId": "beast_gore",
      "targetType": "all_enemies",
      "hits": 1,
      "hitTargetMode": "aoeAllEnemies",
      "tags": [],
      "description": "★ Stage 2: Attack all enemies. Detect: 1. On targets with Secret, +10 DMG & deal Pure DMG."
    }
  },
  "beast-tail-02": {
    "stage1": {
      "id": "beast-tail-02",
      "name": "Cottontail",
      "axieClass": "Beast",
      "partSlot": "Tail",
      "artUrl": "/assets/axie-part-cards/beast-tail-02.png",
      "stage": 1,
      "cost": 0,
      "damage": 0,
      "shield": 0,
      "heal": 55,
      "vfxId": "beast_cast",
      "targetType": "ally",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Retain"
      ],
      "description": "Retain. Target any ally. Consume up to 8 Fragment then Heal 4 HP for each. If 8 are consumed, gain 1 Energy. Unstable.",
      "gainEnergy": 1,
      "consumeFragments": {
        "max": 8,
        "healPerFragment": 4,
        "bonusEnergyAtMax": 1
      }
    },
    "stage2": {
      "id": "beast-tail-02",
      "name": "Cottontail",
      "axieClass": "Beast",
      "partSlot": "Tail",
      "artUrl": "/assets/axie-part-cards/beast-tail-02.png",
      "stage": 2,
      "cost": 0,
      "damage": 0,
      "shield": 0,
      "heal": 67,
      "vfxId": "beast_cast",
      "targetType": "ally",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Retain",
        "Banish"
      ],
      "description": "★ Stage 2: Retain. Target any ally. Consume up to 8 Fragment then Heal 4 HP for each. If 8 are consumed, gain 1 Energy. Banish.",
      "gainEnergy": 1,
      "consumeFragments": {
        "max": 8,
        "healPerFragment": 4,
        "bonusEnergyAtMax": 1
      }
    }
  },
  "beast-tail-04": {
    "stage1": {
      "id": "beast-tail-04",
      "name": "Rice",
      "axieClass": "Beast",
      "partSlot": "Tail",
      "artUrl": "/assets/axie-part-cards/beast-tail-04.png",
      "stage": 1,
      "cost": 1,
      "damage": 65,
      "shield": 0,
      "heal": 0,
      "vfxId": "beast_smash",
      "targetType": "enemy_backdoor",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Ambush"
      ],
      "description": "Ambush. If target isn't Alert, Steal 1 Fragment. Deal +10% DMG per Cunning.",
      "stealFragments": 1
    },
    "stage2": {
      "id": "beast-tail-04",
      "name": "Rice",
      "axieClass": "Beast",
      "partSlot": "Tail",
      "artUrl": "/assets/axie-part-cards/beast-tail-04.png",
      "stage": 2,
      "cost": 1,
      "damage": 77,
      "shield": 0,
      "heal": 0,
      "vfxId": "beast_smash",
      "targetType": "enemy_backdoor",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Ambush"
      ],
      "description": "★ Stage 2: Ambush. If target isn't Alert, Steal 1 Fragment. Deal +12% DMG per Cunning.",
      "stealFragments": 1
    }
  },
  "beast-tail-06": {
    "stage1": {
      "id": "beast-tail-06",
      "name": "Shiba",
      "axieClass": "Beast",
      "partSlot": "Tail",
      "artUrl": "/assets/axie-part-cards/beast-tail-06.png",
      "stage": 1,
      "cost": 2,
      "damage": 120,
      "shield": 0,
      "heal": 0,
      "vfxId": "beast_smash",
      "targetType": "enemy",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "+1 Rage to allied Axies; +1 Rage per 25% HP this Axie is missing.",
      "statusApply": {
        "id": "rage",
        "name": "Rage",
        "stacks": 2,
        "kind": "buff",
        "target": "self"
      }
    },
    "stage2": {
      "id": "beast-tail-06",
      "name": "Shiba",
      "axieClass": "Beast",
      "partSlot": "Tail",
      "artUrl": "/assets/axie-part-cards/beast-tail-06.png",
      "stage": 2,
      "cost": 2,
      "damage": 135,
      "shield": 0,
      "heal": 0,
      "vfxId": "beast_smash",
      "targetType": "enemy",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "★ Stage 2: +1 Rage to allied Axies; +1 Rage per 25% HP this Axie is missing.",
      "statusApply": {
        "id": "rage",
        "name": "Rage",
        "stacks": 2,
        "kind": "buff",
        "target": "self"
      }
    }
  },
  "beast-tail-08": {
    "stage1": {
      "id": "beast-tail-08",
      "name": "Hare",
      "axieClass": "Beast",
      "partSlot": "Tail",
      "artUrl": "/assets/axie-part-cards/beast-tail-08.png",
      "stage": 1,
      "cost": 1,
      "damage": 65,
      "shield": 0,
      "heal": 0,
      "vfxId": "beast_smash",
      "targetType": "enemy_backdoor",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "Target any enemy. +8 DMG per that target's Cards in Draw Pile."
    },
    "stage2": {
      "id": "beast-tail-08",
      "name": "Hare",
      "axieClass": "Beast",
      "partSlot": "Tail",
      "artUrl": "/assets/axie-part-cards/beast-tail-08.png",
      "stage": 2,
      "cost": 1,
      "damage": 77,
      "shield": 0,
      "heal": 0,
      "vfxId": "beast_smash",
      "targetType": "enemy_backdoor",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "★ Stage 2: Target any enemy. +10 DMG per that target's Cards in Hand and Draw Pile."
    }
  },
  "beast-tail-10": {
    "stage1": {
      "id": "beast-tail-10",
      "name": "Nut Cracker",
      "axieClass": "Beast",
      "partSlot": "Tail",
      "artUrl": "/assets/axie-part-cards/beast-tail-10.png",
      "stage": 1,
      "cost": 1,
      "damage": 65,
      "shield": 0,
      "heal": 0,
      "vfxId": "beast_throw",
      "targetType": "enemy",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "This Axie's Nut Cracker Cards get +10 ATK. (Cap: +60 ATK)",
      "nutScale": true
    },
    "stage2": {
      "id": "beast-tail-10",
      "name": "Nut Cracker",
      "axieClass": "Beast",
      "partSlot": "Tail",
      "artUrl": "/assets/axie-part-cards/beast-tail-10.png",
      "stage": 2,
      "cost": 1,
      "damage": 77,
      "shield": 0,
      "heal": 0,
      "vfxId": "beast_throw",
      "targetType": "enemy",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "★ Stage 2: This Axie's Nut Cracker Cards get +10 ATK. (Cap: +60 ATK)",
      "nutScale": true
    }
  },
  "beast-tail-12": {
    "stage1": {
      "id": "beast-tail-12",
      "name": "Gerbil",
      "axieClass": "Beast",
      "partSlot": "Tail",
      "artUrl": "/assets/axie-part-cards/beast-tail-12.png",
      "stage": 1,
      "cost": 1,
      "damage": 45,
      "shield": 0,
      "heal": 0,
      "vfxId": "beast_slash",
      "targetType": "all_enemies",
      "hits": 1,
      "hitTargetMode": "aoeAllEnemies",
      "tags": [],
      "description": "Attack all enemies. Detect: 1. On targets with Secret, +10 DMG."
    },
    "stage2": {
      "id": "beast-tail-12",
      "name": "Gerbil",
      "axieClass": "Beast",
      "partSlot": "Tail",
      "artUrl": "/assets/axie-part-cards/beast-tail-12.png",
      "stage": 2,
      "cost": 1,
      "damage": 55,
      "shield": 0,
      "heal": 0,
      "vfxId": "beast_slash",
      "targetType": "all_enemies",
      "hits": 1,
      "hitTargetMode": "aoeAllEnemies",
      "tags": [],
      "description": "★ Stage 2: Attack all enemies. Detect: 1. On targets with Secret, +10 DMG & deal Pure DMG."
    }
  },
  "beast-mouth-02": {
    "stage1": {
      "id": "beast-mouth-02",
      "name": "Nut Cracker",
      "axieClass": "Beast",
      "partSlot": "Mouth",
      "artUrl": "/assets/axie-part-cards/beast-mouth-02.png",
      "stage": 1,
      "cost": 1,
      "damage": 65,
      "shield": 0,
      "heal": 0,
      "vfxId": "beast_bite",
      "targetType": "enemy",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "This Axie's Nut Cracker Cards get +10 ATK. (Cap: +60 ATK)",
      "nutScale": true
    },
    "stage2": {
      "id": "beast-mouth-02",
      "name": "Nut Cracker",
      "axieClass": "Beast",
      "partSlot": "Mouth",
      "artUrl": "/assets/axie-part-cards/beast-mouth-02.png",
      "stage": 2,
      "cost": 1,
      "damage": 77,
      "shield": 0,
      "heal": 0,
      "vfxId": "beast_bite",
      "targetType": "enemy",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "★ Stage 2: This Axie's Nut Cracker Cards get +10 ATK. (Cap: +60 ATK)",
      "nutScale": true
    }
  },
  "beast-mouth-04": {
    "stage1": {
      "id": "beast-mouth-04",
      "name": "Goda",
      "axieClass": "Beast",
      "partSlot": "Mouth",
      "artUrl": "/assets/axie-part-cards/beast-mouth-04.png",
      "stage": 1,
      "cost": 1,
      "damage": 55,
      "shield": 0,
      "heal": 0,
      "vfxId": "beast_projectile",
      "targetType": "enemy",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "Destroy 1 Enemy Fragment. Add 1 Goo to Enemy Discard Pile.",
      "addCurseToEnemy": true,
      "addCurseKind": "goo",
      "addCurseDest": "discard",
      "destroyEnemyFragments": 1
    },
    "stage2": {
      "id": "beast-mouth-04",
      "name": "Goda",
      "axieClass": "Beast",
      "partSlot": "Mouth",
      "artUrl": "/assets/axie-part-cards/beast-mouth-04.png",
      "stage": 2,
      "cost": 1,
      "damage": 65,
      "shield": 0,
      "heal": 0,
      "vfxId": "beast_projectile",
      "targetType": "enemy",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "★ Stage 2: Destroy 1-2 Enemy Fragment. Add 1-2 Goo to Enemy Discard Pile.",
      "addCurseToEnemy": true,
      "addCurseKind": "goo",
      "addCurseDest": "discard",
      "destroyEnemyFragments": 2
    }
  },
  "beast-mouth-08": {
    "stage1": {
      "id": "beast-mouth-08",
      "name": "Axie Kiss",
      "axieClass": "Beast",
      "partSlot": "Mouth",
      "artUrl": "/assets/axie-part-cards/beast-mouth-08.png",
      "stage": 1,
      "cost": 1,
      "damage": 55,
      "shield": 0,
      "heal": 0,
      "vfxId": "beast_bite",
      "targetType": "enemy",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "Target the lowest HP enemy Axie. Apply 3 Death Mark."
    },
    "stage2": {
      "id": "beast-mouth-08",
      "name": "Axie Kiss",
      "axieClass": "Beast",
      "partSlot": "Mouth",
      "artUrl": "/assets/axie-part-cards/beast-mouth-08.png",
      "stage": 2,
      "cost": 1,
      "damage": 65,
      "shield": 0,
      "heal": 0,
      "vfxId": "beast_bite",
      "targetType": "enemy",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "★ Stage 2: Target the lowest HP enemy Axie. Apply 5 Death Mark."
    }
  },
  "beast-mouth-10": {
    "stage1": {
      "id": "beast-mouth-10",
      "name": "Confident",
      "axieClass": "Beast",
      "partSlot": "Mouth",
      "artUrl": "/assets/axie-part-cards/beast-mouth-10.png",
      "stage": 1,
      "cost": 1,
      "damage": 0,
      "shield": 0,
      "heal": 55,
      "vfxId": "beast_cast",
      "targetType": "ally",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "Target any ally. Cleanse: 2 & +1 Rage.",
      "statusApply": {
        "id": "rage",
        "name": "Rage",
        "stacks": 1,
        "kind": "buff",
        "target": "target"
      },
      "cleanse": 1
    },
    "stage2": {
      "id": "beast-mouth-10",
      "name": "Confident",
      "axieClass": "Beast",
      "partSlot": "Mouth",
      "artUrl": "/assets/axie-part-cards/beast-mouth-10.png",
      "stage": 2,
      "cost": 1,
      "damage": 0,
      "shield": 0,
      "heal": 67,
      "vfxId": "beast_cast",
      "targetType": "ally",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "★ Stage 2: Target any ally. Cleanse: 3 & +1 Rage.",
      "statusApply": {
        "id": "rage",
        "name": "Rage",
        "stacks": 1,
        "kind": "buff",
        "target": "target"
      },
      "cleanse": 1
    }
  },
  "bug-mouth-02": {
    "stage1": {
      "id": "bug-mouth-02",
      "name": "Mosquito",
      "axieClass": "Bug",
      "partSlot": "Mouth",
      "artUrl": "/assets/axie-part-cards/bug-mouth-02.png",
      "stage": 1,
      "cost": 1,
      "damage": 65,
      "shield": 0,
      "heal": 0,
      "vfxId": "bug_bite",
      "targetType": "enemy",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "Target any Ally or Enemy. If target isn't Alert, Steal 30 HP."
    },
    "stage2": {
      "id": "bug-mouth-02",
      "name": "Mosquito",
      "axieClass": "Bug",
      "partSlot": "Mouth",
      "artUrl": "/assets/axie-part-cards/bug-mouth-02.png",
      "stage": 2,
      "cost": 1,
      "damage": 65,
      "shield": 0,
      "heal": 0,
      "vfxId": "bug_bite",
      "targetType": "enemy",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "★ Stage 2: Target any Ally or Enemy. If target isn't Alert, Steal 30 HP. On Enemies, apply 3 Poison and 3 Bleed.",
      "statusApply": {
        "id": "bleed",
        "name": "Bleed",
        "stacks": 3,
        "kind": "debuff",
        "target": "target"
      }
    }
  },
  "bug-mouth-04": {
    "stage1": {
      "id": "bug-mouth-04",
      "name": "Pincer",
      "axieClass": "Bug",
      "partSlot": "Mouth",
      "artUrl": "/assets/axie-part-cards/bug-mouth-04.png",
      "stage": 1,
      "cost": 1,
      "damage": 0,
      "shield": 45,
      "heal": 0,
      "vfxId": "bug_bite",
      "targetType": "ally",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Secret"
      ],
      "description": "Shield allies. Next time your Enemy uses Keep, add 1 Goo to their Discard Pile. If not Initial, -1 Bulwark.",
      "secretEffect": {
        "name": "Pincer",
        "shieldOnHit": 38,
        "reflectDamage": 14
      },
      "addCurseToEnemy": true,
      "addCurseKind": "goo",
      "addCurseDest": "discard"
    },
    "stage2": {
      "id": "bug-mouth-04",
      "name": "Pincer",
      "axieClass": "Bug",
      "partSlot": "Mouth",
      "artUrl": "/assets/axie-part-cards/bug-mouth-04.png",
      "stage": 2,
      "cost": 1,
      "damage": 0,
      "shield": 57,
      "heal": 0,
      "vfxId": "bug_bite",
      "targetType": "ally",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Secret"
      ],
      "description": "★ Stage 2: Shield allies. Next time your Enemy uses Keep, add 1 - 2 Goo to their Discard Pile.",
      "secretEffect": {
        "name": "Pincer",
        "shieldOnHit": 50,
        "reflectDamage": 20
      },
      "addCurseToEnemy": true,
      "addCurseKind": "goo",
      "addCurseDest": "discard"
    }
  },
  "bug-mouth-08": {
    "stage1": {
      "id": "bug-mouth-08",
      "name": "Cute Bunny",
      "axieClass": "Bug",
      "partSlot": "Mouth",
      "artUrl": "/assets/axie-part-cards/bug-mouth-08.png",
      "stage": 1,
      "cost": 1,
      "damage": 55,
      "shield": 0,
      "heal": 0,
      "vfxId": "bug_bite",
      "targetType": "all_enemies",
      "hits": 1,
      "hitTargetMode": "aoeAllEnemies",
      "tags": [],
      "description": "Target random enemy. On targets with Fear, -1 Fear and Steal (30% of ATK) as HP from all enemies with Fear; otherwise, apply 3 Fear.",
      "statusApply": {
        "id": "fear",
        "name": "Fear",
        "stacks": 1,
        "kind": "debuff",
        "target": "target"
      }
    },
    "stage2": {
      "id": "bug-mouth-08",
      "name": "Cute Bunny",
      "axieClass": "Bug",
      "partSlot": "Mouth",
      "artUrl": "/assets/axie-part-cards/bug-mouth-08.png",
      "stage": 2,
      "cost": 1,
      "damage": 65,
      "shield": 0,
      "heal": 0,
      "vfxId": "bug_bite",
      "targetType": "all_enemies",
      "hits": 1,
      "hitTargetMode": "aoeAllEnemies",
      "tags": [],
      "description": "★ Stage 2: Target random enemy. On targets with Fear, -1 Fear and Steal (30% of ATK) as HP from all enemies with Fear; otherwise, apply 3 Fear.",
      "statusApply": {
        "id": "fear",
        "name": "Fear",
        "stacks": 1,
        "kind": "debuff",
        "target": "target"
      }
    }
  },
  "bug-mouth-10": {
    "stage1": {
      "id": "bug-mouth-10",
      "name": "Square Teeth",
      "axieClass": "Bug",
      "partSlot": "Mouth",
      "artUrl": "/assets/axie-part-cards/bug-mouth-10.png",
      "stage": 1,
      "cost": 1,
      "damage": 65,
      "shield": 0,
      "heal": 0,
      "vfxId": "bug_bite",
      "targetType": "enemy",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "Consume up to 60 Shield. Deal Bonus DMG = 50% of the consumed Shield."
    },
    "stage2": {
      "id": "bug-mouth-10",
      "name": "Square Teeth",
      "axieClass": "Bug",
      "partSlot": "Mouth",
      "artUrl": "/assets/axie-part-cards/bug-mouth-10.png",
      "stage": 2,
      "cost": 1,
      "damage": 77,
      "shield": 0,
      "heal": 0,
      "vfxId": "bug_bite",
      "targetType": "enemy",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "★ Stage 2: Consume up to 60 Shield. Deal Bonus DMG = 70% of the consumed Shield."
    }
  },
  "bug-horn-02": {
    "stage1": {
      "id": "bug-horn-02",
      "name": "Lagging",
      "axieClass": "Bug",
      "partSlot": "Horn",
      "artUrl": "/assets/axie-part-cards/bug-horn-02.png",
      "stage": 1,
      "cost": 1,
      "damage": 0,
      "shield": 45,
      "heal": 0,
      "vfxId": "bug_smash",
      "targetType": "ally",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Secret"
      ],
      "description": "Target any ally. +1 Bulwark. Next time your Enemy uses a Skill or Secret Card, add 1 Goo to their Discard Pile.",
      "bulwarkGrant": 1,
      "secretEffect": {
        "name": "Lagging",
        "shieldOnHit": 38,
        "reflectDamage": 14
      },
      "addCurseToEnemy": true,
      "addCurseKind": "goo",
      "addCurseDest": "discard"
    },
    "stage2": {
      "id": "bug-horn-02",
      "name": "Lagging",
      "axieClass": "Bug",
      "partSlot": "Horn",
      "artUrl": "/assets/axie-part-cards/bug-horn-02.png",
      "stage": 2,
      "cost": 1,
      "damage": 0,
      "shield": 57,
      "heal": 0,
      "vfxId": "bug_smash",
      "targetType": "ally",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Secret"
      ],
      "description": "★ Stage 2: Target any ally. +1 Bulwark. Next time your Enemy uses a Skill or Secret Card, add 1 - 2 Goo to their Discard Pile.",
      "bulwarkGrant": 1,
      "secretEffect": {
        "name": "Lagging",
        "shieldOnHit": 50,
        "reflectDamage": 20
      },
      "addCurseToEnemy": true,
      "addCurseKind": "goo",
      "addCurseDest": "discard"
    }
  },
  "bug-horn-04": {
    "stage1": {
      "id": "bug-horn-04",
      "name": "Antenna",
      "axieClass": "Bug",
      "partSlot": "Horn",
      "artUrl": "/assets/axie-part-cards/bug-horn-04.png",
      "stage": 1,
      "cost": 1,
      "damage": 0,
      "shield": 65,
      "heal": 0,
      "vfxId": "bug_cast",
      "targetType": "ally",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Banish"
      ],
      "description": "Target any ally. +1 Bulwark. Scry 3 cards. Banish.",
      "bulwarkGrant": 1,
      "cardInteraction": {
        "kind": "scry",
        "count": 3,
        "minSelect": 0,
        "maxSelect": 3
      }
    },
    "stage2": {
      "id": "bug-horn-04",
      "name": "Antenna",
      "axieClass": "Bug",
      "partSlot": "Horn",
      "artUrl": "/assets/axie-part-cards/bug-horn-04.png",
      "stage": 2,
      "cost": 1,
      "damage": 0,
      "shield": 77,
      "heal": 0,
      "vfxId": "bug_cast",
      "targetType": "ally",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Banish"
      ],
      "description": "★ Stage 2: Target any ally. +1 Bulwark. Scry 4 cards. Banish.",
      "bulwarkGrant": 1,
      "cardInteraction": {
        "kind": "scry",
        "count": 4,
        "minSelect": 0,
        "maxSelect": 4
      }
    }
  },
  "bug-horn-06": {
    "stage1": {
      "id": "bug-horn-06",
      "name": "Caterpillars",
      "axieClass": "Bug",
      "partSlot": "Horn",
      "artUrl": "/assets/axie-part-cards/bug-horn-06.png",
      "stage": 1,
      "cost": 1,
      "damage": 55,
      "shield": 0,
      "heal": 0,
      "vfxId": "bug_throw",
      "targetType": "enemy",
      "hits": 1,
      "hitTargetMode": "randomEnemy",
      "tags": [],
      "description": "Target random enemy. On targets with Fear, apply 3 Fear to a random enemy Axie; otherwise, apply 3 Fear.",
      "statusApply": {
        "id": "fear",
        "name": "Fear",
        "stacks": 3,
        "kind": "debuff",
        "target": "target"
      }
    },
    "stage2": {
      "id": "bug-horn-06",
      "name": "Caterpillars",
      "axieClass": "Bug",
      "partSlot": "Horn",
      "artUrl": "/assets/axie-part-cards/bug-horn-06.png",
      "stage": 2,
      "cost": 1,
      "damage": 65,
      "shield": 0,
      "heal": 0,
      "vfxId": "bug_throw",
      "targetType": "enemy",
      "hits": 1,
      "hitTargetMode": "randomEnemy",
      "tags": [],
      "description": "★ Stage 2: Target random enemy. On targets with Fear, apply 3 Fear to 2 random enemy Axies; otherwise, apply 3 Fear.",
      "statusApply": {
        "id": "fear",
        "name": "Fear",
        "stacks": 3,
        "kind": "debuff",
        "target": "target"
      }
    }
  },
  "bug-horn-08": {
    "stage1": {
      "id": "bug-horn-08",
      "name": "Pliers",
      "axieClass": "Bug",
      "partSlot": "Horn",
      "artUrl": "/assets/axie-part-cards/bug-horn-08.png",
      "stage": 1,
      "cost": 1,
      "damage": 65,
      "shield": 0,
      "heal": 0,
      "vfxId": "bug_gore",
      "targetType": "enemy_backdoor",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Ambush"
      ],
      "description": "Ambush. Deal Pure DMG. On targets without Shield, +10 DMG; otherwise, if it isn't Alert, Steal (30% of DMG Dealt) as Shield."
    },
    "stage2": {
      "id": "bug-horn-08",
      "name": "Pliers",
      "axieClass": "Bug",
      "partSlot": "Horn",
      "artUrl": "/assets/axie-part-cards/bug-horn-08.png",
      "stage": 2,
      "cost": 1,
      "damage": 77,
      "shield": 0,
      "heal": 0,
      "vfxId": "bug_gore",
      "targetType": "enemy_backdoor",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Ambush"
      ],
      "description": "★ Stage 2: Ambush. Deal Pure DMG. On targets without Shield, +10 DMG; otherwise, if it isn't Alert, Steal (30% of DMG Dealt) as Shield."
    }
  },
  "bug-horn-10": {
    "stage1": {
      "id": "bug-horn-10",
      "name": "Parasite",
      "axieClass": "Bug",
      "partSlot": "Horn",
      "artUrl": "/assets/axie-part-cards/bug-horn-10.png",
      "stage": 1,
      "cost": 1,
      "damage": 65,
      "shield": 0,
      "heal": 0,
      "vfxId": "bug_slash",
      "targetType": "enemy",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "Look at the top 3 Cards of Enemy Draw Pile, you may discard 1.",
      "cardInteraction": {
        "kind": "peek_enemy_draw",
        "count": 3,
        "minSelect": 0,
        "maxSelect": 1
      }
    },
    "stage2": {
      "id": "bug-horn-10",
      "name": "Parasite",
      "axieClass": "Bug",
      "partSlot": "Horn",
      "artUrl": "/assets/axie-part-cards/bug-horn-10.png",
      "stage": 2,
      "cost": 1,
      "damage": 77,
      "shield": 0,
      "heal": 0,
      "vfxId": "bug_slash",
      "targetType": "enemy",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "★ Stage 2: Look at the top 4 Cards of Enemy Draw Pile, you may discard 1.",
      "cardInteraction": {
        "kind": "peek_enemy_draw",
        "count": 4,
        "minSelect": 0,
        "maxSelect": 1
      }
    }
  },
  "bug-horn-12": {
    "stage1": {
      "id": "bug-horn-12",
      "name": "Leaf Bug",
      "axieClass": "Bug",
      "partSlot": "Horn",
      "artUrl": "/assets/axie-part-cards/bug-horn-12.png",
      "stage": 1,
      "cost": 1,
      "damage": 0,
      "shield": 65,
      "heal": 0,
      "vfxId": "bug_cast",
      "targetType": "ally",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Retain"
      ],
      "description": "Retain. Target any ally. +1 Bulwark. +2 Cocoon. +1 Cocoon per turn Retained. (Cap: +3 Cocoon)",
      "bulwarkGrant": 1
    },
    "stage2": {
      "id": "bug-horn-12",
      "name": "Leaf Bug",
      "axieClass": "Bug",
      "partSlot": "Horn",
      "artUrl": "/assets/axie-part-cards/bug-horn-12.png",
      "stage": 2,
      "cost": 1,
      "damage": 0,
      "shield": 77,
      "heal": 0,
      "vfxId": "bug_cast",
      "targetType": "all_allies",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Retain"
      ],
      "description": "★ Stage 2: Retain. Target any ally. +1 Bulwark. +2 Cocoon to all Allies. +1 Cocoon per turn Retained. (Cap: +3 Cocoon)",
      "bulwarkGrant": 1
    }
  },
  "bug-tail-02": {
    "stage1": {
      "id": "bug-tail-02",
      "name": "Ant",
      "axieClass": "Bug",
      "partSlot": "Tail",
      "artUrl": "/assets/axie-part-cards/bug-tail-02.png",
      "stage": 1,
      "cost": 1,
      "damage": 0,
      "shield": 65,
      "heal": 0,
      "vfxId": "bug_cast",
      "targetType": "ally",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "+1 Bulwark. Next turn, apply 3 Taunt to self.",
      "bulwarkGrant": 1,
      "statusApply": {
        "id": "taunt",
        "name": "Taunt",
        "stacks": 3,
        "kind": "buff",
        "target": "target"
      }
    },
    "stage2": {
      "id": "bug-tail-02",
      "name": "Ant",
      "axieClass": "Bug",
      "partSlot": "Tail",
      "artUrl": "/assets/axie-part-cards/bug-tail-02.png",
      "stage": 2,
      "cost": 1,
      "damage": 0,
      "shield": 77,
      "heal": 0,
      "vfxId": "bug_cast",
      "targetType": "ally",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "★ Stage 2: +1 Bulwark. Next turn, apply 3 Taunt to self.",
      "bulwarkGrant": 1,
      "statusApply": {
        "id": "taunt",
        "name": "Taunt",
        "stacks": 3,
        "kind": "buff",
        "target": "target"
      }
    }
  },
  "bug-tail-04": {
    "stage1": {
      "id": "bug-tail-04",
      "name": "Twin Tail",
      "axieClass": "Bug",
      "partSlot": "Tail",
      "artUrl": "/assets/axie-part-cards/bug-tail-04.png",
      "stage": 1,
      "cost": 1,
      "damage": 0,
      "shield": 45,
      "heal": 0,
      "vfxId": "bug_throw",
      "targetType": "ally",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Secret"
      ],
      "description": "Target any ally. Limit: 1. Next turn, if the target is attacked, Discard 1 random Card from Enemy Hand. +1 Bulwark.",
      "bulwarkGrant": 1,
      "secretEffect": {
        "name": "Twin Tail",
        "shieldOnHit": 38,
        "reflectDamage": 14
      },
      "discardEnemyHand": 1
    },
    "stage2": {
      "id": "bug-tail-04",
      "name": "Twin Tail",
      "axieClass": "Bug",
      "partSlot": "Tail",
      "artUrl": "/assets/axie-part-cards/bug-tail-04.png",
      "stage": 2,
      "cost": 1,
      "damage": 0,
      "shield": 57,
      "heal": 0,
      "vfxId": "bug_throw",
      "targetType": "ally",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Secret"
      ],
      "description": "★ Stage 2: Target any ally. +1 Bulwark. Limit: 1. Next 3 turns, if the target is attacked, discard 1 random Card from Enemy Hand or Draw Pile, prioritize Enemy Hand.",
      "bulwarkGrant": 1,
      "secretEffect": {
        "name": "Twin Tail",
        "shieldOnHit": 50,
        "reflectDamage": 20
      },
      "discardEnemyHand": 1
    }
  },
  "bug-tail-06": {
    "stage1": {
      "id": "bug-tail-06",
      "name": "Fish Snack",
      "axieClass": "Bug",
      "partSlot": "Tail",
      "artUrl": "/assets/axie-part-cards/bug-tail-06.png",
      "stage": 1,
      "cost": 1,
      "damage": 0,
      "shield": 45,
      "heal": 0,
      "vfxId": "bug_cast",
      "targetType": "ally",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Secret"
      ],
      "description": "Target any ally. +1 Bulwark. Next time the target is attacked, apply 4 Weak to the attacker.",
      "bulwarkGrant": 1,
      "statusApply": {
        "id": "weak",
        "name": "Weak",
        "stacks": 4,
        "kind": "debuff",
        "target": "target"
      },
      "secretEffect": {
        "name": "Fish Snack",
        "shieldOnHit": 38,
        "reflectDamage": 14
      }
    },
    "stage2": {
      "id": "bug-tail-06",
      "name": "Fish Snack",
      "axieClass": "Bug",
      "partSlot": "Tail",
      "artUrl": "/assets/axie-part-cards/bug-tail-06.png",
      "stage": 2,
      "cost": 1,
      "damage": 0,
      "shield": 57,
      "heal": 0,
      "vfxId": "bug_cast",
      "targetType": "ally",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Secret"
      ],
      "description": "★ Stage 2: Target any ally. +1 Bulwark. Next time the target is attacked, apply 4 Weak to the attacker and another random enemy Axie.",
      "bulwarkGrant": 1,
      "statusApply": {
        "id": "weak",
        "name": "Weak",
        "stacks": 4,
        "kind": "debuff",
        "target": "target"
      },
      "secretEffect": {
        "name": "Fish Snack",
        "shieldOnHit": 50,
        "reflectDamage": 20
      }
    }
  },
  "bug-tail-08": {
    "stage1": {
      "id": "bug-tail-08",
      "name": "Gravel Ant",
      "axieClass": "Bug",
      "partSlot": "Tail",
      "artUrl": "/assets/axie-part-cards/bug-tail-08.png",
      "stage": 1,
      "cost": 1,
      "damage": 0,
      "shield": 45,
      "heal": 0,
      "vfxId": "bug_cast",
      "targetType": "ally",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Secret"
      ],
      "description": "Target any ally. +1 Bulwark. Next time the target is attacked, apply 4 Fear to the attacker.",
      "bulwarkGrant": 1,
      "statusApply": {
        "id": "fear",
        "name": "Fear",
        "stacks": 4,
        "kind": "debuff",
        "target": "target"
      },
      "secretEffect": {
        "name": "Gravel Ant",
        "shieldOnHit": 38,
        "reflectDamage": 14
      }
    },
    "stage2": {
      "id": "bug-tail-08",
      "name": "Gravel Ant",
      "axieClass": "Bug",
      "partSlot": "Tail",
      "artUrl": "/assets/axie-part-cards/bug-tail-08.png",
      "stage": 2,
      "cost": 1,
      "damage": 0,
      "shield": 57,
      "heal": 0,
      "vfxId": "bug_cast",
      "targetType": "ally",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Secret"
      ],
      "description": "★ Stage 2: Target any ally. +1 Bulwark. Next time the target is attacked, apply 6 Fear to the attacker.",
      "bulwarkGrant": 1,
      "statusApply": {
        "id": "fear",
        "name": "Fear",
        "stacks": 4,
        "kind": "debuff",
        "target": "target"
      },
      "secretEffect": {
        "name": "Gravel Ant",
        "shieldOnHit": 50,
        "reflectDamage": 20
      }
    }
  },
  "bug-tail-10": {
    "stage1": {
      "id": "bug-tail-10",
      "name": "Pupae",
      "axieClass": "Bug",
      "partSlot": "Tail",
      "artUrl": "/assets/axie-part-cards/bug-tail-10.png",
      "stage": 1,
      "cost": 1,
      "damage": 0,
      "shield": 45,
      "heal": 0,
      "vfxId": "bug_cast",
      "targetType": "all_allies",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Secret"
      ],
      "description": "Target any ally. +1 Bulwark. Next turn, +3 Cocoon to allied Axies if the target loses at least 70 Shield.",
      "bulwarkGrant": 1,
      "secretEffect": {
        "name": "Pupae",
        "shieldOnHit": 38,
        "reflectDamage": 14
      }
    },
    "stage2": {
      "id": "bug-tail-10",
      "name": "Pupae",
      "axieClass": "Bug",
      "partSlot": "Tail",
      "artUrl": "/assets/axie-part-cards/bug-tail-10.png",
      "stage": 2,
      "cost": 1,
      "damage": 0,
      "shield": 57,
      "heal": 0,
      "vfxId": "bug_cast",
      "targetType": "all_allies",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Secret"
      ],
      "description": "★ Stage 2: Target any ally. +1 Bulwark. Next turn, Cleanse: 2 and +3 Cocoon to allied Axies if the target loses at least 70 Shield.",
      "bulwarkGrant": 1,
      "secretEffect": {
        "name": "Pupae",
        "shieldOnHit": 50,
        "reflectDamage": 20
      },
      "cleanse": 1
    }
  },
  "bug-tail-12": {
    "stage1": {
      "id": "bug-tail-12",
      "name": "Thorny Caterpillar",
      "axieClass": "Bug",
      "partSlot": "Tail",
      "artUrl": "/assets/axie-part-cards/bug-tail-12.png",
      "stage": 1,
      "cost": 1,
      "damage": 65,
      "shield": 0,
      "heal": 0,
      "vfxId": "bug_slash",
      "targetType": "enemy",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "Bonus 10 DMG per Goo in Enemy Deck (cap: 90 bonus DMG). Initial: -1 Bulwark, gain Shield equal to DMG Dealt; otherwise, +1 Bulwark.",
      "bulwarkGrant": 1
    },
    "stage2": {
      "id": "bug-tail-12",
      "name": "Thorny Caterpillar",
      "axieClass": "Bug",
      "partSlot": "Tail",
      "artUrl": "/assets/axie-part-cards/bug-tail-12.png",
      "stage": 2,
      "cost": 1,
      "damage": 77,
      "shield": 0,
      "heal": 0,
      "vfxId": "bug_slash",
      "targetType": "enemy",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "★ Stage 2: Bonus 10 DMG per Goo in Enemy Deck (cap: 90 bonus DMG). Initial: gain Shield equal to DMG Dealt; otherwise, +1 Bulwark.",
      "bulwarkGrant": 1
    }
  },
  "bug-back-02": {
    "stage1": {
      "id": "bug-back-02",
      "name": "Snail Shell",
      "axieClass": "Bug",
      "partSlot": "Back",
      "artUrl": "/assets/axie-part-cards/bug-back-02.png",
      "stage": 1,
      "cost": 1,
      "damage": 0,
      "shield": 45,
      "heal": 0,
      "vfxId": "bug_cast",
      "targetType": "ally",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Secret"
      ],
      "description": "Target any ally. +1 Bulwark. Next time the target is attacked, add 1 Goo to Enemy Discard Pile.",
      "bulwarkGrant": 1,
      "secretEffect": {
        "name": "Snail Shell",
        "shieldOnHit": 38,
        "reflectDamage": 14
      },
      "addCurseToEnemy": true,
      "addCurseKind": "goo",
      "addCurseDest": "discard"
    },
    "stage2": {
      "id": "bug-back-02",
      "name": "Snail Shell",
      "axieClass": "Bug",
      "partSlot": "Back",
      "artUrl": "/assets/axie-part-cards/bug-back-02.png",
      "stage": 2,
      "cost": 1,
      "damage": 0,
      "shield": 57,
      "heal": 0,
      "vfxId": "bug_cast",
      "targetType": "ally",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Secret"
      ],
      "description": "★ Stage 2: Target any ally. +1 Bulwark. Next time the target is attacked, add 1 - 2 Goo to Enemy Discard Pile.",
      "bulwarkGrant": 1,
      "secretEffect": {
        "name": "Snail Shell",
        "shieldOnHit": 50,
        "reflectDamage": 20
      },
      "addCurseToEnemy": true,
      "addCurseKind": "goo",
      "addCurseDest": "discard"
    }
  },
  "bug-back-04": {
    "stage1": {
      "id": "bug-back-04",
      "name": "Garish Worm",
      "axieClass": "Bug",
      "partSlot": "Back",
      "artUrl": "/assets/axie-part-cards/bug-back-04.png",
      "stage": 1,
      "cost": 1,
      "damage": 65,
      "shield": 0,
      "heal": 0,
      "vfxId": "bug_slash",
      "targetType": "enemy",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Retain"
      ],
      "description": "Retain. Initial: Discard 1 random Card from Enemy Hand.",
      "discardEnemyHand": 1
    },
    "stage2": {
      "id": "bug-back-04",
      "name": "Garish Worm",
      "axieClass": "Bug",
      "partSlot": "Back",
      "artUrl": "/assets/axie-part-cards/bug-back-04.png",
      "stage": 2,
      "cost": 1,
      "damage": 77,
      "shield": 0,
      "heal": 0,
      "vfxId": "bug_slash",
      "targetType": "enemy",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Retain"
      ],
      "description": "★ Stage 2: Retain. Initial: Discard 1 random Card from Enemy Hand or Draw Pile (prioritize Hand).",
      "discardEnemyHand": 1
    }
  },
  "bug-back-06": {
    "stage1": {
      "id": "bug-back-06",
      "name": "Buzz Buzz",
      "axieClass": "Bug",
      "partSlot": "Back",
      "artUrl": "/assets/axie-part-cards/bug-back-06.png",
      "stage": 1,
      "cost": 1,
      "damage": 45,
      "shield": 0,
      "heal": 0,
      "vfxId": "bug_cast",
      "targetType": "all_enemies",
      "hits": 1,
      "hitTargetMode": "aoeAllEnemies",
      "tags": [],
      "description": "Attack all enemies. +8 DMG per Card Discarded / Banished by either player this turn. (Cap: +32 DMG)",
      "banishScalePerCard": 8
    },
    "stage2": {
      "id": "bug-back-06",
      "name": "Buzz Buzz",
      "axieClass": "Bug",
      "partSlot": "Back",
      "artUrl": "/assets/axie-part-cards/bug-back-06.png",
      "stage": 2,
      "cost": 1,
      "damage": 55,
      "shield": 0,
      "heal": 0,
      "vfxId": "bug_cast",
      "targetType": "all_enemies",
      "hits": 1,
      "hitTargetMode": "aoeAllEnemies",
      "tags": [],
      "description": "★ Stage 2: Attack all enemies. +8 DMG per Card Discarded or Banished by either player this turn. (Cap: +32 DMG)",
      "banishScalePerCard": 8
    }
  },
  "bug-back-08": {
    "stage1": {
      "id": "bug-back-08",
      "name": "Sandal",
      "axieClass": "Bug",
      "partSlot": "Back",
      "artUrl": "/assets/axie-part-cards/bug-back-08.png",
      "stage": 1,
      "cost": 2,
      "damage": 120,
      "shield": 0,
      "heal": 0,
      "vfxId": "bug_smash",
      "targetType": "enemy",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "On targets with Debuffs, +50% DMG."
    },
    "stage2": {
      "id": "bug-back-08",
      "name": "Sandal",
      "axieClass": "Bug",
      "partSlot": "Back",
      "artUrl": "/assets/axie-part-cards/bug-back-08.png",
      "stage": 2,
      "cost": 2,
      "damage": 135,
      "shield": 0,
      "heal": 0,
      "vfxId": "bug_smash",
      "targetType": "enemy",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "★ Stage 2: On targets with Debuffs, +50% DMG."
    }
  },
  "bug-back-10": {
    "stage1": {
      "id": "bug-back-10",
      "name": "Scarab",
      "axieClass": "Bug",
      "partSlot": "Back",
      "artUrl": "/assets/axie-part-cards/bug-back-10.png",
      "stage": 1,
      "cost": 1,
      "damage": 55,
      "shield": 0,
      "heal": 0,
      "vfxId": "bug_cast",
      "targetType": "enemy_backdoor",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "Target any enemy. Apply 3 Doubt & 1 Grievous Wound",
      "statusApply": {
        "id": "heal_block",
        "name": "Heal Block",
        "stacks": 1,
        "kind": "debuff",
        "target": "target"
      }
    },
    "stage2": {
      "id": "bug-back-10",
      "name": "Scarab",
      "axieClass": "Bug",
      "partSlot": "Back",
      "artUrl": "/assets/axie-part-cards/bug-back-10.png",
      "stage": 2,
      "cost": 1,
      "damage": 65,
      "shield": 0,
      "heal": 0,
      "vfxId": "bug_cast",
      "targetType": "enemy_backdoor",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "★ Stage 2: Target any enemy. Apply 3 Doubt and 1 Grievous Wound. On target > 8 Bleed, apply 1 Grievous Wound.",
      "statusApply": {
        "id": "bleed",
        "name": "Bleed",
        "stacks": 4,
        "kind": "debuff",
        "target": "target"
      }
    }
  },
  "bug-back-12": {
    "stage1": {
      "id": "bug-back-12",
      "name": "Spiky Wing",
      "axieClass": "Bug",
      "partSlot": "Back",
      "artUrl": "/assets/axie-part-cards/bug-back-12.png",
      "stage": 1,
      "cost": 1,
      "damage": 65,
      "shield": 0,
      "heal": 0,
      "vfxId": "bug_cast",
      "targetType": "enemy_backdoor",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Ambush"
      ],
      "description": "Ambush. Deal Pure DMG. On targets without Shield, +10 DMG; otherwise, if it isn't Alert, Steal (30% of DMG Dealt) as Shield."
    },
    "stage2": {
      "id": "bug-back-12",
      "name": "Spiky Wing",
      "axieClass": "Bug",
      "partSlot": "Back",
      "artUrl": "/assets/axie-part-cards/bug-back-12.png",
      "stage": 2,
      "cost": 1,
      "damage": 77,
      "shield": 0,
      "heal": 0,
      "vfxId": "bug_cast",
      "targetType": "enemy_backdoor",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Ambush"
      ],
      "description": "★ Stage 2: Ambush. Deal Pure DMG. On targets without Shield, +10 DMG; otherwise, if it isn't Alert, Steal (30% of DMG Dealt) as Shield."
    }
  },
  "bug-ears-02": {
    "stage1": {
      "id": "bug-ears-02",
      "name": "Larva",
      "axieClass": "Bug",
      "partSlot": "Ears",
      "artUrl": "/assets/axie-part-icon/bug-ears.png",
      "stage": 1,
      "cost": 0,
      "damage": 0,
      "shield": 0,
      "heal": 0,
      "vfxId": "bug_cast",
      "targetType": "self",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Banish"
      ],
      "description": "Scry 2 cards. If you Discard at least 1 Skill or Secret card when Scrying, gain 2 Fragment then Banish.",
      "burstFragments": 2,
      "cardInteraction": {
        "kind": "scry",
        "count": 2,
        "minSelect": 0,
        "maxSelect": 2,
        "bonusOnSkillDiscard": 2
      }
    },
    "stage2": {
      "id": "bug-ears-02",
      "name": "Larva",
      "axieClass": "Bug",
      "partSlot": "Ears",
      "artUrl": "/assets/axie-part-icon/bug-ears.png",
      "stage": 2,
      "cost": 1,
      "damage": 0,
      "shield": 77,
      "heal": 0,
      "vfxId": "bug_cast",
      "targetType": "ally",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Banish"
      ],
      "description": "★ Stage 2: Scry 3 cards. If you Discard at least 1 Skill or Secret card when Scrying, gain 2 Fragment then Banish.",
      "burstFragments": 2,
      "cardInteraction": {
        "kind": "scry",
        "count": 3,
        "minSelect": 0,
        "maxSelect": 3,
        "bonusOnSkillDiscard": 2
      }
    }
  },
  "bug-ears-04": {
    "stage1": {
      "id": "bug-ears-04",
      "name": "Beetle Spike",
      "axieClass": "Bug",
      "partSlot": "Ears",
      "artUrl": "/assets/axie-part-icon/bug-ears.png",
      "stage": 1,
      "cost": 1,
      "damage": 65,
      "shield": 0,
      "heal": 0,
      "vfxId": "bug_gore",
      "targetType": "enemy_backdoor",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Ambush"
      ],
      "description": "Ambush. Deal Pure DMG. On targets without Shield, +10 DMG; otherwise, if it isn't Alert, Steal (30% of DMG Dealt) as Shield."
    },
    "stage2": {
      "id": "bug-ears-04",
      "name": "Beetle Spike",
      "axieClass": "Bug",
      "partSlot": "Ears",
      "artUrl": "/assets/axie-part-icon/bug-ears.png",
      "stage": 2,
      "cost": 1,
      "damage": 77,
      "shield": 0,
      "heal": 0,
      "vfxId": "bug_gore",
      "targetType": "enemy_backdoor",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Ambush"
      ],
      "description": "★ Stage 2: Ambush. Deal Pure DMG. On targets without Shield, +10 DMG; otherwise, if it isn't Alert, Steal Shield = 30% DMG Dealt."
    }
  },
  "bug-ears-06": {
    "stage1": {
      "id": "bug-ears-06",
      "name": "Ear Breathing",
      "axieClass": "Bug",
      "partSlot": "Ears",
      "artUrl": "/assets/axie-part-icon/bug-ears.png",
      "stage": 1,
      "cost": 1,
      "damage": 55,
      "shield": 0,
      "heal": 0,
      "vfxId": "bug_throw",
      "targetType": "enemy",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "Add 1 Goo to Enemy Discard Pile. Initial: -1 Bulwark and shield allies for 75% of ATK; otherwise, +1 Bulwark and gain shield equal ATK.",
      "bulwarkGrant": 1,
      "addCurseToEnemy": true,
      "addCurseKind": "goo",
      "addCurseDest": "discard"
    },
    "stage2": {
      "id": "bug-ears-06",
      "name": "Ear Breathing",
      "axieClass": "Bug",
      "partSlot": "Ears",
      "artUrl": "/assets/axie-part-icon/bug-ears.png",
      "stage": 2,
      "cost": 1,
      "damage": 65,
      "shield": 0,
      "heal": 0,
      "vfxId": "bug_throw",
      "targetType": "enemy",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "★ Stage 2: Add 1 Goo to Enemy Discard Pile. Initial: shield allies for 75% of ATK; otherwise, +1 Bulwark and gain shield equal ATK.",
      "bulwarkGrant": 1,
      "addCurseToEnemy": true,
      "addCurseKind": "goo",
      "addCurseDest": "discard"
    }
  },
  "bug-ears-08": {
    "stage1": {
      "id": "bug-ears-08",
      "name": "Leaf Bug",
      "axieClass": "Bug",
      "partSlot": "Ears",
      "artUrl": "/assets/axie-part-cards/bug-horn-12.png",
      "stage": 1,
      "cost": 1,
      "damage": 0,
      "shield": 65,
      "heal": 0,
      "vfxId": "bug_cast",
      "targetType": "ally",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Retain"
      ],
      "description": "Retain. Target any ally. +1 Bulwark. +2 Cocoon. +1 Cocoon per turn Retained. (Cap: +3 Cocoon)",
      "bulwarkGrant": 1
    },
    "stage2": {
      "id": "bug-ears-08",
      "name": "Leaf Bug",
      "axieClass": "Bug",
      "partSlot": "Ears",
      "artUrl": "/assets/axie-part-cards/bug-horn-12.png",
      "stage": 2,
      "cost": 1,
      "damage": 0,
      "shield": 77,
      "heal": 0,
      "vfxId": "bug_cast",
      "targetType": "all_allies",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Retain"
      ],
      "description": "★ Stage 2: Retain. Target any ally. +1 Bulwark. +2 Cocoon to all Allies. +1 Cocoon per turn Retained. (Cap: +3 Cocoon)",
      "bulwarkGrant": 1
    }
  },
  "bug-ears-10": {
    "stage1": {
      "id": "bug-ears-10",
      "name": "Tassels",
      "axieClass": "Bug",
      "partSlot": "Ears",
      "artUrl": "/assets/axie-part-icon/bug-ears.png",
      "stage": 1,
      "cost": 1,
      "damage": 0,
      "shield": 0,
      "heal": 0,
      "vfxId": "bug_cast",
      "targetType": "self",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Power",
        "Innate"
      ],
      "description": "Target any ally. After the target grants 300 Base Shield, deal 35% of Base Shield granted as DMG to all enemies. Can't stack. Exile.",
      "powerEffect": {
        "id": "pow-bug-ears-10",
        "name": "Tassels",
        "bonusDamage": 10
      }
    },
    "stage2": {
      "id": "bug-ears-10",
      "name": "Tassels",
      "axieClass": "Bug",
      "partSlot": "Ears",
      "artUrl": "/assets/axie-part-icon/bug-ears.png",
      "stage": 2,
      "cost": 1,
      "damage": 0,
      "shield": 0,
      "heal": 0,
      "vfxId": "bug_cast",
      "targetType": "self",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Power",
        "Innate"
      ],
      "description": "★ Stage 2: Target any ally. After the target grants 250 Base Shield, deal 35% of Base Shield granted as DMG to all enemies. Can't stack. Exile.",
      "powerEffect": {
        "id": "pow-bug-ears-10",
        "name": "Tassels",
        "bonusDamage": 16
      }
    }
  },
  "bug-ears-12": {
    "stage1": {
      "id": "bug-ears-12",
      "name": "Earwing",
      "axieClass": "Bug",
      "partSlot": "Ears",
      "artUrl": "/assets/axie-part-icon/bug-ears.png",
      "stage": 1,
      "cost": 1,
      "damage": 45,
      "shield": 0,
      "heal": 0,
      "vfxId": "bug_cast",
      "targetType": "all_enemies",
      "hits": 1,
      "hitTargetMode": "aoeAllEnemies",
      "tags": [],
      "description": "Attack all enemies. +3 DMG per Card in Hand. (Cap: +30 DMG)"
    },
    "stage2": {
      "id": "bug-ears-12",
      "name": "Earwing",
      "axieClass": "Bug",
      "partSlot": "Ears",
      "artUrl": "/assets/axie-part-icon/bug-ears.png",
      "stage": 2,
      "cost": 1,
      "damage": 55,
      "shield": 0,
      "heal": 0,
      "vfxId": "bug_cast",
      "targetType": "all_enemies",
      "hits": 1,
      "hitTargetMode": "aoeAllEnemies",
      "tags": [],
      "description": "★ Stage 2: Attack all enemies. +4 DMG per Card in Hand. (Cap: +32 DMG)"
    }
  },
  "bug-eyes-02": {
    "stage1": {
      "id": "bug-eyes-02",
      "name": "Bookworm",
      "axieClass": "Bug",
      "partSlot": "Eyes",
      "artUrl": "/assets/axie-part-icon/bug-eyes.png",
      "stage": 1,
      "cost": 0,
      "damage": 0,
      "shield": 0,
      "heal": 0,
      "vfxId": "bug_cast",
      "targetType": "self",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Banish"
      ],
      "description": "Initial: pick a Bug Card from Discard Pile; otherwise, from Draw Pile. Put it on top of Draw Pile. Banish.",
      "cardInteraction": {
        "kind": "pick_to_top",
        "count": 1,
        "minSelect": 1,
        "maxSelect": 1,
        "filterClass": "Bug"
      }
    },
    "stage2": {
      "id": "bug-eyes-02",
      "name": "Bookworm",
      "axieClass": "Bug",
      "partSlot": "Eyes",
      "artUrl": "/assets/axie-part-icon/bug-eyes.png",
      "stage": 2,
      "cost": 0,
      "damage": 0,
      "shield": 0,
      "heal": 0,
      "vfxId": "bug_cast",
      "targetType": "self",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Banish"
      ],
      "description": "★ Stage 2: Pick a Bug Card from Draw Pile or Discard Pile. Put it on top of Draw Pile. Banish.",
      "drawCards": 1,
      "cardInteraction": {
        "kind": "pick_to_top",
        "count": 1,
        "minSelect": 1,
        "maxSelect": 1,
        "filterClass": "Bug"
      }
    }
  },
  "bug-eyes-04": {
    "stage1": {
      "id": "bug-eyes-04",
      "name": "Neo",
      "axieClass": "Bug",
      "partSlot": "Eyes",
      "artUrl": "/assets/axie-part-icon/bug-eyes.png",
      "stage": 1,
      "cost": 1,
      "damage": 0,
      "shield": 65,
      "heal": 0,
      "vfxId": "bug_cast",
      "targetType": "ally",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Banish"
      ],
      "description": "Look at the top 3 Cards of Enemy Draw Pile, you may discard 1. Banish.",
      "cardInteraction": {
        "kind": "peek_enemy_draw",
        "count": 3,
        "minSelect": 0,
        "maxSelect": 1
      }
    },
    "stage2": {
      "id": "bug-eyes-04",
      "name": "Neo",
      "axieClass": "Bug",
      "partSlot": "Eyes",
      "artUrl": "/assets/axie-part-icon/bug-eyes.png",
      "stage": 2,
      "cost": 1,
      "damage": 0,
      "shield": 77,
      "heal": 0,
      "vfxId": "bug_cast",
      "targetType": "ally",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Banish"
      ],
      "description": "★ Stage 2: Look at the top 4 Cards of Enemy Draw Pile, you may discard 1. Banish.",
      "cardInteraction": {
        "kind": "peek_enemy_draw",
        "count": 4,
        "minSelect": 0,
        "maxSelect": 1
      }
    }
  },
  "bug-eyes-08": {
    "stage1": {
      "id": "bug-eyes-08",
      "name": "Nerdy",
      "axieClass": "Bug",
      "partSlot": "Eyes",
      "artUrl": "/assets/axie-part-icon/bug-eyes.png",
      "stage": 1,
      "cost": 1,
      "damage": 0,
      "shield": 0,
      "heal": 0,
      "vfxId": "bug_cast",
      "targetType": "self",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "If Draw Pile has at least 2 Cards, draw 2 then discard 2. Unstable.",
      "drawCards": 2,
      "cardInteraction": {
        "kind": "discard_from_hand",
        "count": 2,
        "minSelect": 2,
        "maxSelect": 2
      }
    },
    "stage2": {
      "id": "bug-eyes-08",
      "name": "Nerdy",
      "axieClass": "Bug",
      "partSlot": "Eyes",
      "artUrl": "/assets/axie-part-icon/bug-eyes.png",
      "stage": 2,
      "cost": 0,
      "damage": 0,
      "shield": 0,
      "heal": 0,
      "vfxId": "bug_cast",
      "targetType": "self",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Banish"
      ],
      "description": "★ Stage 2: If Draw Pile has at least 2 Cards, draw 2 then discard 2. Banish.",
      "drawCards": 3,
      "cardInteraction": {
        "kind": "discard_from_hand",
        "count": 2,
        "minSelect": 2,
        "maxSelect": 2
      }
    }
  },
  "bug-eyes-10": {
    "stage1": {
      "id": "bug-eyes-10",
      "name": "Kotaro?",
      "axieClass": "Bug",
      "partSlot": "Eyes",
      "artUrl": "/assets/axie-part-icon/bug-eyes.png",
      "stage": 1,
      "cost": 1,
      "damage": 55,
      "shield": 0,
      "heal": 0,
      "vfxId": "bug_slash",
      "targetType": "enemy",
      "hits": 1,
      "hitTargetMode": "randomEnemy",
      "tags": [],
      "description": "Randomly deal 1 hit. Apply 3 Death Mark."
    },
    "stage2": {
      "id": "bug-eyes-10",
      "name": "Kotaro?",
      "axieClass": "Bug",
      "partSlot": "Eyes",
      "artUrl": "/assets/axie-part-icon/bug-eyes.png",
      "stage": 2,
      "cost": 1,
      "damage": 65,
      "shield": 0,
      "heal": 0,
      "vfxId": "bug_slash",
      "targetType": "enemy",
      "hits": 1,
      "hitTargetMode": "randomEnemy",
      "tags": [],
      "description": "★ Stage 2: Randomly deal 1 hit. Apply 3 Death Mark. Apply 1 Death Mark to another random enemy Axie 2 times."
    }
  },
  "aquatic-eyes-02": {
    "stage1": {
      "id": "aquatic-eyes-02",
      "name": "Sleepless",
      "axieClass": "Aquatic",
      "partSlot": "Eyes",
      "artUrl": "/assets/axie-part-icon/aquatic-eyes.png",
      "stage": 1,
      "cost": 1,
      "damage": 55,
      "shield": 0,
      "heal": 0,
      "vfxId": "aquatic_cast",
      "targetType": "enemy_backdoor",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Ambush"
      ],
      "description": "Ambush. Apply 3 Vulnerable.",
      "statusApply": {
        "id": "vulnerable",
        "name": "Vulnerable",
        "stacks": 3,
        "kind": "debuff",
        "target": "target"
      }
    },
    "stage2": {
      "id": "aquatic-eyes-02",
      "name": "Sleepless",
      "axieClass": "Aquatic",
      "partSlot": "Eyes",
      "artUrl": "/assets/axie-part-icon/aquatic-eyes.png",
      "stage": 2,
      "cost": 1,
      "damage": 65,
      "shield": 0,
      "heal": 0,
      "vfxId": "aquatic_cast",
      "targetType": "enemy_backdoor",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Ambush"
      ],
      "description": "★ Stage 2: Ambush. Apply 3 Vulnerable. Apply 1 Vulnerable to other enemies.",
      "statusApply": {
        "id": "vulnerable",
        "name": "Vulnerable",
        "stacks": 3,
        "kind": "debuff",
        "target": "target"
      }
    }
  },
  "aquatic-eyes-04": {
    "stage1": {
      "id": "aquatic-eyes-04",
      "name": "Clear",
      "axieClass": "Aquatic",
      "partSlot": "Eyes",
      "artUrl": "/assets/axie-part-icon/aquatic-eyes.png",
      "stage": 1,
      "cost": 0,
      "damage": 0,
      "shield": 0,
      "heal": 0,
      "vfxId": "aquatic_cast",
      "targetType": "self",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "If Draw Pile has at least 2 Cards, draw 2 then discard 2. Unstable.",
      "drawCards": 2,
      "cardInteraction": {
        "kind": "discard_from_hand",
        "count": 2,
        "minSelect": 2,
        "maxSelect": 2
      }
    },
    "stage2": {
      "id": "aquatic-eyes-04",
      "name": "Clear",
      "axieClass": "Aquatic",
      "partSlot": "Eyes",
      "artUrl": "/assets/axie-part-icon/aquatic-eyes.png",
      "stage": 2,
      "cost": 0,
      "damage": 0,
      "shield": 0,
      "heal": 0,
      "vfxId": "aquatic_cast",
      "targetType": "self",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Banish"
      ],
      "description": "★ Stage 2: If Draw Pile has at least 2 Cards, draw 2 then discard 2. Banish.",
      "drawCards": 3,
      "cardInteraction": {
        "kind": "discard_from_hand",
        "count": 2,
        "minSelect": 2,
        "maxSelect": 2
      }
    }
  },
  "aquatic-eyes-08": {
    "stage1": {
      "id": "aquatic-eyes-08",
      "name": "Gero",
      "axieClass": "Aquatic",
      "partSlot": "Eyes",
      "artUrl": "/assets/axie-part-icon/aquatic-eyes.png",
      "stage": 1,
      "cost": 1,
      "damage": 55,
      "shield": 0,
      "heal": 0,
      "vfxId": "aquatic_cast",
      "targetType": "enemy_backdoor",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Ambush"
      ],
      "description": "Ambush. Apply 3 Fragile.",
      "statusApply": {
        "id": "fragile",
        "name": "Fragile",
        "stacks": 3,
        "kind": "debuff",
        "target": "target"
      }
    },
    "stage2": {
      "id": "aquatic-eyes-08",
      "name": "Gero",
      "axieClass": "Aquatic",
      "partSlot": "Eyes",
      "artUrl": "/assets/axie-part-icon/aquatic-eyes.png",
      "stage": 2,
      "cost": 1,
      "damage": 65,
      "shield": 0,
      "heal": 0,
      "vfxId": "aquatic_cast",
      "targetType": "enemy_backdoor",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Ambush"
      ],
      "description": "★ Stage 2: Ambush. Apply 3 Fragile and 3 Death Mark.",
      "statusApply": {
        "id": "fragile",
        "name": "Fragile",
        "stacks": 3,
        "kind": "debuff",
        "target": "target"
      }
    }
  },
  "aquatic-eyes-10": {
    "stage1": {
      "id": "aquatic-eyes-10",
      "name": "Telescope",
      "axieClass": "Aquatic",
      "partSlot": "Eyes",
      "artUrl": "/assets/axie-part-icon/aquatic-eyes.png",
      "stage": 1,
      "cost": 0,
      "damage": 0,
      "shield": 0,
      "heal": 0,
      "vfxId": "aquatic_cast",
      "targetType": "self",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Banish"
      ],
      "description": "Initial: pick an Aquatic Card from Discard Pile; otherwise, from Draw Pile. Put it on top of Draw Pile. Banish.",
      "cardInteraction": {
        "kind": "pick_to_top",
        "count": 1,
        "minSelect": 1,
        "maxSelect": 1,
        "filterClass": "Aquatic"
      }
    },
    "stage2": {
      "id": "aquatic-eyes-10",
      "name": "Telescope",
      "axieClass": "Aquatic",
      "partSlot": "Eyes",
      "artUrl": "/assets/axie-part-icon/aquatic-eyes.png",
      "stage": 2,
      "cost": 0,
      "damage": 0,
      "shield": 0,
      "heal": 0,
      "vfxId": "aquatic_cast",
      "targetType": "self",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Banish"
      ],
      "description": "★ Stage 2: Pick an Aquatic Card from Draw Pile or Discard Pile. Put it on top of Draw Pile. Banish.",
      "drawCards": 1,
      "cardInteraction": {
        "kind": "pick_to_top",
        "count": 1,
        "minSelect": 1,
        "maxSelect": 1,
        "filterClass": "Aquatic"
      }
    }
  },
  "aquatic-mouth-02": {
    "stage1": {
      "id": "aquatic-mouth-02",
      "name": "Lam",
      "axieClass": "Aquatic",
      "partSlot": "Mouth",
      "artUrl": "/assets/axie-part-cards/aquatic-mouth-02.png",
      "stage": 1,
      "cost": 1,
      "damage": 65,
      "shield": 0,
      "heal": 0,
      "vfxId": "aquatic_bite",
      "targetType": "enemy",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "Target the lowest HP enemy Axie. -25 DMG per 25% HP the target is missing."
    },
    "stage2": {
      "id": "aquatic-mouth-02",
      "name": "Lam",
      "axieClass": "Aquatic",
      "partSlot": "Mouth",
      "artUrl": "/assets/axie-part-cards/aquatic-mouth-02.png",
      "stage": 2,
      "cost": 1,
      "damage": 77,
      "shield": 0,
      "heal": 0,
      "vfxId": "aquatic_bite",
      "targetType": "enemy",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "★ Stage 2: Target the lowest HP enemy Axie. -15 DMG per 25% HP the target is missing."
    }
  },
  "aquatic-mouth-04": {
    "stage1": {
      "id": "aquatic-mouth-04",
      "name": "Catfish",
      "axieClass": "Aquatic",
      "partSlot": "Mouth",
      "artUrl": "/assets/axie-part-cards/aquatic-mouth-04.png",
      "stage": 1,
      "cost": 1,
      "damage": 45,
      "shield": 0,
      "heal": 0,
      "vfxId": "aquatic_bite",
      "targetType": "all_enemies",
      "hits": 1,
      "hitTargetMode": "aoeAllEnemies",
      "tags": [],
      "description": "Attack all enemies. +1 Bubble to allied Axies.",
      "statusApply": {
        "id": "bubble",
        "name": "Bubble",
        "stacks": 1,
        "kind": "buff",
        "target": "self"
      }
    },
    "stage2": {
      "id": "aquatic-mouth-04",
      "name": "Catfish",
      "axieClass": "Aquatic",
      "partSlot": "Mouth",
      "artUrl": "/assets/axie-part-cards/aquatic-mouth-04.png",
      "stage": 2,
      "cost": 1,
      "damage": 55,
      "shield": 0,
      "heal": 0,
      "vfxId": "aquatic_bite",
      "targetType": "all_enemies",
      "hits": 1,
      "hitTargetMode": "aoeAllEnemies",
      "tags": [],
      "description": "★ Stage 2: Attack all enemies. +2 Bubble to allied Axies.",
      "statusApply": {
        "id": "bubble",
        "name": "Bubble",
        "stacks": 2,
        "kind": "buff",
        "target": "self"
      }
    }
  },
  "aquatic-mouth-08": {
    "stage1": {
      "id": "aquatic-mouth-08",
      "name": "Risky Fish",
      "axieClass": "Aquatic",
      "partSlot": "Mouth",
      "artUrl": "/assets/axie-part-cards/aquatic-mouth-08.png",
      "stage": 1,
      "cost": 1,
      "damage": 55,
      "shield": 0,
      "heal": 0,
      "vfxId": "aquatic_bite",
      "targetType": "enemy",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "Initial: +30 DMG & apply 3 Bleed to self.",
      "statusApply": {
        "id": "bleed",
        "name": "Bleed",
        "stacks": 3,
        "kind": "debuff",
        "target": "target"
      }
    },
    "stage2": {
      "id": "aquatic-mouth-08",
      "name": "Risky Fish",
      "axieClass": "Aquatic",
      "partSlot": "Mouth",
      "artUrl": "/assets/axie-part-cards/aquatic-mouth-08.png",
      "stage": 2,
      "cost": 1,
      "damage": 65,
      "shield": 0,
      "heal": 0,
      "vfxId": "aquatic_bite",
      "targetType": "enemy",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "★ Stage 2: Initial: +30 DMG and apply 2 Bleed to self.",
      "statusApply": {
        "id": "bleed",
        "name": "Bleed",
        "stacks": 2,
        "kind": "debuff",
        "target": "target"
      }
    }
  },
  "aquatic-mouth-10": {
    "stage1": {
      "id": "aquatic-mouth-10",
      "name": "Piranha",
      "axieClass": "Aquatic",
      "partSlot": "Mouth",
      "artUrl": "/assets/axie-part-cards/aquatic-mouth-10.png",
      "stage": 1,
      "cost": 1,
      "damage": 65,
      "shield": 0,
      "heal": 0,
      "vfxId": "aquatic_bite",
      "targetType": "enemy_backdoor",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Ambush"
      ],
      "description": "Ambush. If target isn't Alert, Steal (25% of unblocked DMG) as HP."
    },
    "stage2": {
      "id": "aquatic-mouth-10",
      "name": "Piranha",
      "axieClass": "Aquatic",
      "partSlot": "Mouth",
      "artUrl": "/assets/axie-part-cards/aquatic-mouth-10.png",
      "stage": 2,
      "cost": 1,
      "damage": 77,
      "shield": 0,
      "heal": 0,
      "vfxId": "aquatic_bite",
      "targetType": "enemy_backdoor",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Ambush"
      ],
      "description": "★ Stage 2: Ambush. If target isn't Alert, Steal (25% of unblocked DMG) as HP."
    }
  },
  "aquatic-horn-02": {
    "stage1": {
      "id": "aquatic-horn-02",
      "name": "Babylonia",
      "axieClass": "Aquatic",
      "partSlot": "Horn",
      "artUrl": "/assets/axie-part-cards/aquatic-horn-02.png",
      "stage": 1,
      "cost": 1,
      "damage": 55,
      "shield": 0,
      "heal": 0,
      "vfxId": "aquatic_gore",
      "targetType": "enemy_backdoor",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Ambush"
      ],
      "description": "Ambush. Apply 3 Vulnerable.",
      "statusApply": {
        "id": "vulnerable",
        "name": "Vulnerable",
        "stacks": 3,
        "kind": "debuff",
        "target": "target"
      }
    },
    "stage2": {
      "id": "aquatic-horn-02",
      "name": "Babylonia",
      "axieClass": "Aquatic",
      "partSlot": "Horn",
      "artUrl": "/assets/axie-part-cards/aquatic-horn-02.png",
      "stage": 2,
      "cost": 1,
      "damage": 65,
      "shield": 0,
      "heal": 0,
      "vfxId": "aquatic_gore",
      "targetType": "enemy_backdoor",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Ambush"
      ],
      "description": "★ Stage 2: Ambush. Apply 3 Vulnerable and 1 Death Mark.",
      "statusApply": {
        "id": "vulnerable",
        "name": "Vulnerable",
        "stacks": 3,
        "kind": "debuff",
        "target": "target"
      }
    }
  },
  "aquatic-horn-04": {
    "stage1": {
      "id": "aquatic-horn-04",
      "name": "Teal Shell",
      "axieClass": "Aquatic",
      "partSlot": "Horn",
      "artUrl": "/assets/axie-part-cards/aquatic-horn-04.png",
      "stage": 1,
      "cost": 1,
      "damage": 0,
      "shield": 65,
      "heal": 0,
      "vfxId": "aquatic_cast",
      "targetType": "ally",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "Target any ally. +15 Shield per other Card played this turn (cap: 90). +1 Bulwark per 45 Shield granted.",
      "bulwarkGrant": 1
    },
    "stage2": {
      "id": "aquatic-horn-04",
      "name": "Teal Shell",
      "axieClass": "Aquatic",
      "partSlot": "Horn",
      "artUrl": "/assets/axie-part-cards/aquatic-horn-04.png",
      "stage": 2,
      "cost": 1,
      "damage": 0,
      "shield": 77,
      "heal": 0,
      "vfxId": "aquatic_cast",
      "targetType": "ally",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "★ Stage 2: Target any ally. +20 Shield per other Card played this turn (cap: 100). +1 Bulwark per 40 Shield granted.",
      "bulwarkGrant": 1
    }
  },
  "aquatic-horn-06": {
    "stage1": {
      "id": "aquatic-horn-06",
      "name": "Clamshell",
      "axieClass": "Aquatic",
      "partSlot": "Horn",
      "artUrl": "/assets/axie-part-cards/aquatic-horn-06.png",
      "stage": 1,
      "cost": 1,
      "damage": 65,
      "shield": 0,
      "heal": 0,
      "vfxId": "aquatic_slash",
      "targetType": "enemy",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "Gain 1 Fragment if this attack causes HP loss.",
      "burstFragments": 1
    },
    "stage2": {
      "id": "aquatic-horn-06",
      "name": "Clamshell",
      "axieClass": "Aquatic",
      "partSlot": "Horn",
      "artUrl": "/assets/axie-part-cards/aquatic-horn-06.png",
      "stage": 2,
      "cost": 1,
      "damage": 77,
      "shield": 0,
      "heal": 0,
      "vfxId": "aquatic_slash",
      "targetType": "enemy",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "★ Stage 2: Gain 1 Fragment & (40% Card's ATK) as Shield if this attack causes HP loss.",
      "burstFragments": 1
    }
  },
  "aquatic-horn-08": {
    "stage1": {
      "id": "aquatic-horn-08",
      "name": "Anemone",
      "axieClass": "Aquatic",
      "partSlot": "Horn",
      "artUrl": "/assets/axie-part-cards/aquatic-horn-08.png",
      "stage": 1,
      "cost": 1,
      "damage": 65,
      "shield": 0,
      "heal": 0,
      "vfxId": "aquatic_smash",
      "targetType": "enemy_backdoor",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Ambush"
      ],
      "description": "Ambush. When played, -10 ATK. Whenever an enemy Axie dies, +20 ATK."
    },
    "stage2": {
      "id": "aquatic-horn-08",
      "name": "Anemone",
      "axieClass": "Aquatic",
      "partSlot": "Horn",
      "artUrl": "/assets/axie-part-cards/aquatic-horn-08.png",
      "stage": 2,
      "cost": 1,
      "damage": 77,
      "shield": 0,
      "heal": 0,
      "vfxId": "aquatic_smash",
      "targetType": "enemy_backdoor",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Ambush"
      ],
      "description": "★ Stage 2: Ambush. When played, -10 ATK. Whenever an enemy Axie dies, +20 ATK."
    }
  },
  "aquatic-horn-10": {
    "stage1": {
      "id": "aquatic-horn-10",
      "name": "Oranda",
      "axieClass": "Aquatic",
      "partSlot": "Horn",
      "artUrl": "/assets/axie-part-cards/aquatic-horn-10.png",
      "stage": 1,
      "cost": 1,
      "damage": 65,
      "shield": 0,
      "heal": 0,
      "vfxId": "aquatic_throw",
      "targetType": "enemy_backdoor",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "Target any enemy. Dispel: 5.",
      "dispelStacks": 5
    },
    "stage2": {
      "id": "aquatic-horn-10",
      "name": "Oranda",
      "axieClass": "Aquatic",
      "partSlot": "Horn",
      "artUrl": "/assets/axie-part-cards/aquatic-horn-10.png",
      "stage": 2,
      "cost": 1,
      "damage": 77,
      "shield": 0,
      "heal": 0,
      "vfxId": "aquatic_throw",
      "targetType": "enemy_backdoor",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "★ Stage 2: Target any enemy. Deal +5 DMG per Buff counter on the target (cap: 25 DMG) then Dispel: 5.",
      "dispelStacks": 5
    }
  },
  "aquatic-horn-12": {
    "stage1": {
      "id": "aquatic-horn-12",
      "name": "Shoal Star",
      "axieClass": "Aquatic",
      "partSlot": "Horn",
      "artUrl": "/assets/axie-part-cards/aquatic-horn-12.png",
      "stage": 1,
      "cost": 1,
      "damage": 0,
      "shield": 0,
      "heal": 0,
      "vfxId": "aquatic_projectile",
      "targetType": "enemy",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Retain"
      ],
      "description": "Retain. Target any enemy. On targets with ≤ 90 HP & 0 Shield, deal 90 DMG. If they don't die, deal 30 DMG to self.",
      "drawCards": 1,
      "burstFragments": 1
    },
    "stage2": {
      "id": "aquatic-horn-12",
      "name": "Shoal Star",
      "axieClass": "Aquatic",
      "partSlot": "Horn",
      "artUrl": "/assets/axie-part-cards/aquatic-horn-12.png",
      "stage": 2,
      "cost": 1,
      "damage": 0,
      "shield": 0,
      "heal": 0,
      "vfxId": "aquatic_projectile",
      "targetType": "enemy",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Retain"
      ],
      "description": "★ Stage 2: Retain. Target any enemy. On targets with ≤ 105 HP & 0 Shield, deal 105 DMG. If they don't die, deal 30 DMG to self.",
      "drawCards": 2,
      "burstFragments": 1
    }
  },
  "aquatic-ears-02": {
    "stage1": {
      "id": "aquatic-ears-02",
      "name": "Nimo",
      "axieClass": "Aquatic",
      "partSlot": "Ears",
      "artUrl": "/assets/axie-part-cards/aquatic-tail-04.png",
      "stage": 1,
      "cost": 0,
      "damage": 0,
      "shield": 65,
      "heal": 0,
      "vfxId": "aquatic_cast",
      "targetType": "ally",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "Target any ally. +1 Bulwark. Gain 1 Fragment per Nimo Card in your Deck. (Cap: 2 Fragments)",
      "bulwarkGrant": 1,
      "burstFragments": 1
    },
    "stage2": {
      "id": "aquatic-ears-02",
      "name": "Nimo",
      "axieClass": "Aquatic",
      "partSlot": "Ears",
      "artUrl": "/assets/axie-part-cards/aquatic-tail-04.png",
      "stage": 2,
      "cost": 0,
      "damage": 0,
      "shield": 77,
      "heal": 0,
      "vfxId": "aquatic_cast",
      "targetType": "ally",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "★ Stage 2: Target any ally. +1 Bulwark. Gain 1 Fragment per Nimo Card in your Deck. (Cap: 2 Fragments)",
      "bulwarkGrant": 1,
      "burstFragments": 1
    }
  },
  "aquatic-ears-04": {
    "stage1": {
      "id": "aquatic-ears-04",
      "name": "Tiny Fan",
      "axieClass": "Aquatic",
      "partSlot": "Ears",
      "artUrl": "/assets/axie-part-icon/aquatic-ears.png",
      "stage": 1,
      "cost": 0,
      "damage": 30,
      "shield": 0,
      "heal": 0,
      "vfxId": "aquatic_bite",
      "targetType": "enemy_backdoor",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Retain"
      ],
      "description": "Retain. Target any enemy. Cost -1 Energy for each of your Burst Levels."
    },
    "stage2": {
      "id": "aquatic-ears-04",
      "name": "Tiny Fan",
      "axieClass": "Aquatic",
      "partSlot": "Ears",
      "artUrl": "/assets/axie-part-icon/aquatic-ears.png",
      "stage": 2,
      "cost": 0,
      "damage": 40,
      "shield": 0,
      "heal": 0,
      "vfxId": "aquatic_bite",
      "targetType": "enemy_backdoor",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Retain"
      ],
      "description": "★ Stage 2: Retain. Target any enemy. Deal 15% Splash DMG. Cost -1 Energy for each of your Burst Levels."
    }
  },
  "aquatic-ears-06": {
    "stage1": {
      "id": "aquatic-ears-06",
      "name": "Bubblemaker",
      "axieClass": "Aquatic",
      "partSlot": "Ears",
      "artUrl": "/assets/axie-part-icon/aquatic-ears.png",
      "stage": 1,
      "cost": 1,
      "damage": 0,
      "shield": 65,
      "heal": 0,
      "vfxId": "aquatic_cast",
      "targetType": "all_allies",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "Target any ally. +1 Bulwark. +1 Bubble to allied Axies, bonus 1 Bubble per 2 Bulwark.",
      "bulwarkGrant": 1,
      "statusApply": {
        "id": "bubble",
        "name": "Bubble",
        "stacks": 1,
        "kind": "buff",
        "target": "target"
      }
    },
    "stage2": {
      "id": "aquatic-ears-06",
      "name": "Bubblemaker",
      "axieClass": "Aquatic",
      "partSlot": "Ears",
      "artUrl": "/assets/axie-part-icon/aquatic-ears.png",
      "stage": 2,
      "cost": 1,
      "damage": 0,
      "shield": 77,
      "heal": 0,
      "vfxId": "aquatic_cast",
      "targetType": "all_allies",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "★ Stage 2: Target any ally. +1 Bulwark. +1 Bubble to allied Axies, bonus 1 Bubble per 2 Bulwark.",
      "bulwarkGrant": 1,
      "statusApply": {
        "id": "bubble",
        "name": "Bubble",
        "stacks": 1,
        "kind": "buff",
        "target": "target"
      }
    }
  },
  "aquatic-ears-08": {
    "stage1": {
      "id": "aquatic-ears-08",
      "name": "Inkling",
      "axieClass": "Aquatic",
      "partSlot": "Ears",
      "artUrl": "/assets/axie-part-icon/aquatic-ears.png",
      "stage": 1,
      "cost": 1,
      "damage": 55,
      "shield": 0,
      "heal": 0,
      "vfxId": "aquatic_slash",
      "targetType": "enemy_backdoor",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Ambush"
      ],
      "description": "Ambush. Initial: Add 1 Jinx to Enemy Draw Pile; otherwise, to Discard Pile.",
      "addCurseToEnemy": true,
      "addCurseKind": "jinx",
      "addCurseDest": "draw"
    },
    "stage2": {
      "id": "aquatic-ears-08",
      "name": "Inkling",
      "axieClass": "Aquatic",
      "partSlot": "Ears",
      "artUrl": "/assets/axie-part-icon/aquatic-ears.png",
      "stage": 2,
      "cost": 1,
      "damage": 65,
      "shield": 0,
      "heal": 0,
      "vfxId": "aquatic_slash",
      "targetType": "enemy_backdoor",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Ambush"
      ],
      "description": "★ Stage 2: Ambush. Initial: Add 1 Jinx to Enemy Draw Pile; otherwise, to Discard Pile.",
      "addCurseToEnemy": true,
      "addCurseKind": "jinx",
      "addCurseDest": "draw"
    }
  },
  "aquatic-ears-10": {
    "stage1": {
      "id": "aquatic-ears-10",
      "name": "Gill",
      "axieClass": "Aquatic",
      "partSlot": "Ears",
      "artUrl": "/assets/axie-part-icon/aquatic-ears.png",
      "stage": 1,
      "cost": 1,
      "damage": 45,
      "shield": 0,
      "heal": 0,
      "vfxId": "aquatic_projectile",
      "targetType": "all_enemies",
      "hits": 1,
      "hitTargetMode": "aoeAllEnemies",
      "tags": [],
      "description": "Attack all enemies. +1 Bubble to allied Axies.",
      "statusApply": {
        "id": "bubble",
        "name": "Bubble",
        "stacks": 1,
        "kind": "buff",
        "target": "self"
      }
    },
    "stage2": {
      "id": "aquatic-ears-10",
      "name": "Gill",
      "axieClass": "Aquatic",
      "partSlot": "Ears",
      "artUrl": "/assets/axie-part-icon/aquatic-ears.png",
      "stage": 2,
      "cost": 1,
      "damage": 55,
      "shield": 0,
      "heal": 0,
      "vfxId": "aquatic_projectile",
      "targetType": "all_enemies",
      "hits": 1,
      "hitTargetMode": "aoeAllEnemies",
      "tags": [],
      "description": "★ Stage 2: Attack all enemies. +2 Bubble to allied Axies.",
      "statusApply": {
        "id": "bubble",
        "name": "Bubble",
        "stacks": 2,
        "kind": "buff",
        "target": "self"
      }
    }
  },
  "aquatic-ears-12": {
    "stage1": {
      "id": "aquatic-ears-12",
      "name": "Seaslug",
      "axieClass": "Aquatic",
      "partSlot": "Ears",
      "artUrl": "/assets/axie-part-icon/aquatic-ears.png",
      "stage": 1,
      "cost": 1,
      "damage": 65,
      "shield": 0,
      "heal": 0,
      "vfxId": "aquatic_slash",
      "targetType": "enemy_backdoor",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Ambush"
      ],
      "description": "Ambush. If debuffed, Cleanse: 4 and deal +15 DMG; otherwise, +4 Cleanser.",
      "cleanse": 1
    },
    "stage2": {
      "id": "aquatic-ears-12",
      "name": "Seaslug",
      "axieClass": "Aquatic",
      "partSlot": "Ears",
      "artUrl": "/assets/axie-part-icon/aquatic-ears.png",
      "stage": 2,
      "cost": 1,
      "damage": 77,
      "shield": 0,
      "heal": 0,
      "vfxId": "aquatic_slash",
      "targetType": "enemy_backdoor",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Ambush"
      ],
      "description": "★ Stage 2: Ambush. If debuffed, Cleanse: 4 and deal +15 DMG; otherwise, +4 Cleanser.",
      "cleanse": 1
    }
  },
  "aquatic-tail-02": {
    "stage1": {
      "id": "aquatic-tail-02",
      "name": "Koi",
      "axieClass": "Aquatic",
      "partSlot": "Tail",
      "artUrl": "/assets/axie-part-cards/aquatic-tail-02.png",
      "stage": 1,
      "cost": 2,
      "damage": 120,
      "shield": 0,
      "heal": 0,
      "vfxId": "aquatic_smash",
      "targetType": "enemy_backdoor",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Ambush"
      ],
      "description": "Ambush. Consume up to 2 Bubble. Deal 15% Splash DMG per Bubble Consumed.",
      "statusApply": {
        "id": "bubble",
        "name": "Bubble",
        "stacks": 2,
        "kind": "buff",
        "target": "self"
      }
    },
    "stage2": {
      "id": "aquatic-tail-02",
      "name": "Koi",
      "axieClass": "Aquatic",
      "partSlot": "Tail",
      "artUrl": "/assets/axie-part-cards/aquatic-tail-02.png",
      "stage": 2,
      "cost": 2,
      "damage": 135,
      "shield": 0,
      "heal": 0,
      "vfxId": "aquatic_smash",
      "targetType": "enemy_backdoor",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Ambush"
      ],
      "description": "★ Stage 2: Ambush. Deal 15% Splash DMG. Consume up to 2 Bubble. Deal 15% bonus Splash DMG per Bubble Consumed.",
      "statusApply": {
        "id": "bubble",
        "name": "Bubble",
        "stacks": 2,
        "kind": "buff",
        "target": "self"
      }
    }
  },
  "aquatic-tail-04": {
    "stage1": {
      "id": "aquatic-tail-04",
      "name": "Nimo",
      "axieClass": "Aquatic",
      "partSlot": "Tail",
      "artUrl": "/assets/axie-part-cards/aquatic-tail-04.png",
      "stage": 1,
      "cost": 0,
      "damage": 0,
      "shield": 0,
      "heal": 0,
      "vfxId": "aquatic_cast",
      "targetType": "self",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Banish"
      ],
      "description": "Pick 1 Nimo Card from Draw or Discard Pile then put it into Hand. Initial: gain 1 Fragment. Banish.",
      "drawCards": 1,
      "burstFragments": 1,
      "cardInteraction": {
        "kind": "pick_to_hand",
        "count": 1,
        "minSelect": 1,
        "maxSelect": 1,
        "filterName": "Nimo"
      }
    },
    "stage2": {
      "id": "aquatic-tail-04",
      "name": "Nimo",
      "axieClass": "Aquatic",
      "partSlot": "Tail",
      "artUrl": "/assets/axie-part-cards/aquatic-tail-04.png",
      "stage": 2,
      "cost": 0,
      "damage": 0,
      "shield": 77,
      "heal": 0,
      "vfxId": "aquatic_cast",
      "targetType": "ally",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Banish"
      ],
      "description": "★ Stage 2: Pick 1 Nimo Card from Draw or Discard Pile then put it into Hand. Initial: gain 1 Fragment. Banish.",
      "drawCards": 1,
      "burstFragments": 1,
      "cardInteraction": {
        "kind": "pick_to_hand",
        "count": 1,
        "minSelect": 1,
        "maxSelect": 1,
        "filterName": "Nimo"
      }
    }
  },
  "aquatic-tail-06": {
    "stage1": {
      "id": "aquatic-tail-06",
      "name": "Tadpole",
      "axieClass": "Aquatic",
      "partSlot": "Tail",
      "artUrl": "/assets/axie-part-cards/aquatic-tail-06.png",
      "stage": 1,
      "cost": 1,
      "damage": 55,
      "shield": 0,
      "heal": 0,
      "vfxId": "aquatic_slash",
      "targetType": "enemy_backdoor",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Ambush"
      ],
      "description": "Ambush. Initial: Add 1 Jinx to Enemy Draw Pile; otherwise, to Discard Pile.",
      "addCurseToEnemy": true,
      "addCurseKind": "jinx",
      "addCurseDest": "draw"
    },
    "stage2": {
      "id": "aquatic-tail-06",
      "name": "Tadpole",
      "axieClass": "Aquatic",
      "partSlot": "Tail",
      "artUrl": "/assets/axie-part-cards/aquatic-tail-06.png",
      "stage": 2,
      "cost": 1,
      "damage": 65,
      "shield": 0,
      "heal": 0,
      "vfxId": "aquatic_slash",
      "targetType": "enemy_backdoor",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Ambush"
      ],
      "description": "★ Stage 2: Ambush. Initial: Add 1 Jinx to Enemy Draw Pile; otherwise, to Discard Pile.",
      "addCurseToEnemy": true,
      "addCurseKind": "jinx",
      "addCurseDest": "draw"
    }
  },
  "aquatic-tail-08": {
    "stage1": {
      "id": "aquatic-tail-08",
      "name": "Ranchu",
      "axieClass": "Aquatic",
      "partSlot": "Tail",
      "artUrl": "/assets/axie-part-cards/aquatic-tail-08.png",
      "stage": 1,
      "cost": 1,
      "damage": 45,
      "shield": 0,
      "heal": 0,
      "vfxId": "aquatic_slash",
      "targetType": "all_enemies",
      "hits": 1,
      "hitTargetMode": "aoeAllEnemies",
      "tags": [],
      "description": "Attack all enemies. Apply 3 Vulnerable.",
      "statusApply": {
        "id": "vulnerable",
        "name": "Vulnerable",
        "stacks": 3,
        "kind": "debuff",
        "target": "target"
      }
    },
    "stage2": {
      "id": "aquatic-tail-08",
      "name": "Ranchu",
      "axieClass": "Aquatic",
      "partSlot": "Tail",
      "artUrl": "/assets/axie-part-cards/aquatic-tail-08.png",
      "stage": 2,
      "cost": 1,
      "damage": 55,
      "shield": 0,
      "heal": 0,
      "vfxId": "aquatic_slash",
      "targetType": "all_enemies",
      "hits": 1,
      "hitTargetMode": "aoeAllEnemies",
      "tags": [],
      "description": "★ Stage 2: Attack all enemies. +1 Bubble. Apply 4 Vulnerable.",
      "statusApply": {
        "id": "bubble",
        "name": "Bubble",
        "stacks": 1,
        "kind": "buff",
        "target": "self"
      }
    }
  },
  "aquatic-tail-10": {
    "stage1": {
      "id": "aquatic-tail-10",
      "name": "Navaga",
      "axieClass": "Aquatic",
      "partSlot": "Tail",
      "artUrl": "/assets/axie-part-cards/aquatic-tail-10.png",
      "stage": 1,
      "cost": 1,
      "damage": 0,
      "shield": 0,
      "heal": 0,
      "vfxId": "aquatic_slash",
      "targetType": "self",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Power",
        "Innate"
      ],
      "description": "Target any ally. Whenever able, consume 5 Fragment. After 25 Fragments, stop, the target's Cards cost -1 Energy. Can't stack. Exile.",
      "powerEffect": {
        "id": "pow-aquatic-tail-10",
        "name": "Navaga",
        "bonusDamage": 10
      },
      "consumeFragments": {
        "max": 5
      }
    },
    "stage2": {
      "id": "aquatic-tail-10",
      "name": "Navaga",
      "axieClass": "Aquatic",
      "partSlot": "Tail",
      "artUrl": "/assets/axie-part-cards/aquatic-tail-10.png",
      "stage": 2,
      "cost": 1,
      "damage": 0,
      "shield": 0,
      "heal": 0,
      "vfxId": "aquatic_slash",
      "targetType": "self",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Power",
        "Innate"
      ],
      "description": "★ Stage 2: Target any ally. Gain 3 Fragment. Whenever able, consume 5 Fragment. After 25 Fragments, stop, the target's Cards cost -1 Energy. Can't stack. Exile.",
      "powerEffect": {
        "id": "pow-aquatic-tail-10",
        "name": "Navaga",
        "bonusDamage": 16
      },
      "consumeFragments": {
        "max": 5
      }
    }
  },
  "aquatic-tail-12": {
    "stage1": {
      "id": "aquatic-tail-12",
      "name": "Shrimp",
      "axieClass": "Aquatic",
      "partSlot": "Tail",
      "artUrl": "/assets/axie-part-cards/aquatic-tail-12.png",
      "stage": 1,
      "cost": 1,
      "damage": 65,
      "shield": 0,
      "heal": 0,
      "vfxId": "aquatic_smash",
      "targetType": "enemy_backdoor",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Ambush"
      ],
      "description": "Ambush. Apply 2 Taunt.",
      "statusApply": {
        "id": "taunt",
        "name": "Taunt",
        "stacks": 2,
        "kind": "buff",
        "target": "self"
      }
    },
    "stage2": {
      "id": "aquatic-tail-12",
      "name": "Shrimp",
      "axieClass": "Aquatic",
      "partSlot": "Tail",
      "artUrl": "/assets/axie-part-cards/aquatic-tail-12.png",
      "stage": 2,
      "cost": 1,
      "damage": 77,
      "shield": 0,
      "heal": 0,
      "vfxId": "aquatic_smash",
      "targetType": "enemy_backdoor",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Ambush"
      ],
      "description": "★ Stage 2: Ambush. Apply 3 Taunt.",
      "statusApply": {
        "id": "taunt",
        "name": "Taunt",
        "stacks": 3,
        "kind": "buff",
        "target": "self"
      }
    }
  },
  "aquatic-back-02": {
    "stage1": {
      "id": "aquatic-back-02",
      "name": "Hermit",
      "axieClass": "Aquatic",
      "partSlot": "Back",
      "artUrl": "/assets/axie-part-cards/aquatic-back-02.png",
      "stage": 1,
      "cost": 1,
      "damage": 0,
      "shield": 45,
      "heal": 0,
      "vfxId": "aquatic_cast",
      "targetType": "ally",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Secret"
      ],
      "description": "Target any ally. +1 Bulwark. Next turn, apply 1 Guard. When Guard triggers, gain 1 Fragment per 40 Shield lost (Cap: 3 Fragments).",
      "bulwarkGrant": 1,
      "secretEffect": {
        "name": "Hermit",
        "shieldOnHit": 38,
        "reflectDamage": 14
      },
      "burstFragments": 1
    },
    "stage2": {
      "id": "aquatic-back-02",
      "name": "Hermit",
      "axieClass": "Aquatic",
      "partSlot": "Back",
      "artUrl": "/assets/axie-part-cards/aquatic-back-02.png",
      "stage": 2,
      "cost": 1,
      "damage": 0,
      "shield": 57,
      "heal": 0,
      "vfxId": "aquatic_cast",
      "targetType": "ally",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Secret"
      ],
      "description": "★ Stage 2: Target any ally. +1 Bulwark. Next turn, apply 1 Guard. When Guard triggers, gain 1 Fragment per 40 Shield lost (Cap: 3 Fragments).",
      "bulwarkGrant": 1,
      "secretEffect": {
        "name": "Hermit",
        "shieldOnHit": 50,
        "reflectDamage": 20
      },
      "burstFragments": 1
    }
  },
  "aquatic-back-04": {
    "stage1": {
      "id": "aquatic-back-04",
      "name": "Blue Moon",
      "axieClass": "Aquatic",
      "partSlot": "Back",
      "artUrl": "/assets/axie-part-cards/aquatic-back-04.png",
      "stage": 1,
      "cost": 1,
      "damage": 55,
      "shield": 0,
      "heal": 0,
      "vfxId": "aquatic_projectile",
      "targetType": "enemy_backdoor",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Ambush"
      ],
      "description": "Ambush. Limit 3: Draw 1 card.",
      "drawCards": 1
    },
    "stage2": {
      "id": "aquatic-back-04",
      "name": "Blue Moon",
      "axieClass": "Aquatic",
      "partSlot": "Back",
      "artUrl": "/assets/axie-part-cards/aquatic-back-04.png",
      "stage": 2,
      "cost": 1,
      "damage": 65,
      "shield": 0,
      "heal": 0,
      "vfxId": "aquatic_projectile",
      "targetType": "enemy_backdoor",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Ambush"
      ],
      "description": "★ Stage 2: Ambush. Limit 3: Draw 1 card. Bonus 10% Stat to drawn card.",
      "drawCards": 1
    }
  },
  "aquatic-back-06": {
    "stage1": {
      "id": "aquatic-back-06",
      "name": "Goldfish",
      "axieClass": "Aquatic",
      "partSlot": "Back",
      "artUrl": "/assets/axie-part-cards/aquatic-back-06.png",
      "stage": 1,
      "cost": 1,
      "damage": 65,
      "shield": 0,
      "heal": 0,
      "vfxId": "aquatic_smash",
      "targetType": "enemy",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "Gain 1 Fragment per Skill Card in Hand. (Cap: 2 Fragments).",
      "burstFragments": 1
    },
    "stage2": {
      "id": "aquatic-back-06",
      "name": "Goldfish",
      "axieClass": "Aquatic",
      "partSlot": "Back",
      "artUrl": "/assets/axie-part-cards/aquatic-back-06.png",
      "stage": 2,
      "cost": 1,
      "damage": 77,
      "shield": 0,
      "heal": 0,
      "vfxId": "aquatic_smash",
      "targetType": "enemy",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "★ Stage 2: Gain 1 Fragment per Skill Card in Hand and Discard Pile. (Cap: 2 Fragments).",
      "burstFragments": 1
    }
  },
  "aquatic-back-08": {
    "stage1": {
      "id": "aquatic-back-08",
      "name": "Sponge",
      "axieClass": "Aquatic",
      "partSlot": "Back",
      "artUrl": "/assets/axie-part-cards/aquatic-back-08.png",
      "stage": 1,
      "cost": 2,
      "damage": 0,
      "shield": 105,
      "heal": 0,
      "vfxId": "aquatic_cast",
      "targetType": "all_allies",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Retain"
      ],
      "description": "Retain. Shield allied Axies. +1 Bulwark. Target any ally. Convert up to 3 Bubble into Bubble Bomb.",
      "bulwarkGrant": 1,
      "statusApply": {
        "id": "bubble",
        "name": "Bubble",
        "stacks": 3,
        "kind": "buff",
        "target": "target"
      }
    },
    "stage2": {
      "id": "aquatic-back-08",
      "name": "Sponge",
      "axieClass": "Aquatic",
      "partSlot": "Back",
      "artUrl": "/assets/axie-part-cards/aquatic-back-08.png",
      "stage": 2,
      "cost": 2,
      "damage": 0,
      "shield": 117,
      "heal": 0,
      "vfxId": "aquatic_cast",
      "targetType": "all_allies",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Retain"
      ],
      "description": "★ Stage 2: Retain. Shield allied Axies. +1 Bulwark. Target any ally. Convert up to 3 Bubble into Bubble Bomb.",
      "bulwarkGrant": 1,
      "statusApply": {
        "id": "bubble",
        "name": "Bubble",
        "stacks": 3,
        "kind": "buff",
        "target": "target"
      }
    }
  },
  "aquatic-back-10": {
    "stage1": {
      "id": "aquatic-back-10",
      "name": "Anemone",
      "axieClass": "Aquatic",
      "partSlot": "Back",
      "artUrl": "/assets/axie-part-cards/aquatic-back-10.png",
      "stage": 1,
      "cost": 1,
      "damage": 65,
      "shield": 0,
      "heal": 0,
      "vfxId": "aquatic_throw",
      "targetType": "enemy_backdoor",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Ambush"
      ],
      "description": "Ambush. When played, -10 ATK. Whenever an enemy Axie dies, +20 ATK."
    },
    "stage2": {
      "id": "aquatic-back-10",
      "name": "Anemone",
      "axieClass": "Aquatic",
      "partSlot": "Back",
      "artUrl": "/assets/axie-part-cards/aquatic-back-10.png",
      "stage": 2,
      "cost": 1,
      "damage": 77,
      "shield": 0,
      "heal": 0,
      "vfxId": "aquatic_throw",
      "targetType": "enemy_backdoor",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Ambush"
      ],
      "description": "★ Stage 2: Ambush. When played, -10 ATK. Whenever an enemy Axie dies, +20 ATK."
    }
  },
  "aquatic-back-12": {
    "stage1": {
      "id": "aquatic-back-12",
      "name": "Perch",
      "axieClass": "Aquatic",
      "partSlot": "Back",
      "artUrl": "/assets/axie-part-cards/aquatic-back-12.png",
      "stage": 1,
      "cost": 1,
      "damage": 45,
      "shield": 0,
      "heal": 0,
      "vfxId": "aquatic_throw",
      "targetType": "all_enemies",
      "hits": 1,
      "hitTargetMode": "aoeAllEnemies",
      "tags": [],
      "description": "Consume all Energy. Attack all enemies. Multiply ATK by the consumed Energy, then deal +20% DMG per consumed Energy.",
      "spendRemainingEnergy": true
    },
    "stage2": {
      "id": "aquatic-back-12",
      "name": "Perch",
      "axieClass": "Aquatic",
      "partSlot": "Back",
      "artUrl": "/assets/axie-part-cards/aquatic-back-12.png",
      "stage": 2,
      "cost": 1,
      "damage": 55,
      "shield": 0,
      "heal": 0,
      "vfxId": "aquatic_throw",
      "targetType": "all_enemies",
      "hits": 1,
      "hitTargetMode": "aoeAllEnemies",
      "tags": [],
      "description": "★ Stage 2: Consume all Energy. Attack all enemies. Multiply ATK by the consumed Energy, then deal +20% DMG per consumed Energy.",
      "spendRemainingEnergy": true
    }
  },
  "bird-ears-02": {
    "stage1": {
      "id": "bird-ears-02",
      "name": "Pink Cheek",
      "axieClass": "Bird",
      "partSlot": "Ears",
      "artUrl": "/assets/axie-part-icon/bird-ears.png",
      "stage": 1,
      "cost": 1,
      "damage": 0,
      "shield": 0,
      "heal": 0,
      "vfxId": "bird_cast",
      "targetType": "self",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "If Draw Pile has at least 2 Cards, draw 2 then discard 2. Unstable.",
      "drawCards": 2,
      "cardInteraction": {
        "kind": "discard_from_hand",
        "count": 2,
        "minSelect": 2,
        "maxSelect": 2
      }
    },
    "stage2": {
      "id": "bird-ears-02",
      "name": "Pink Cheek",
      "axieClass": "Bird",
      "partSlot": "Ears",
      "artUrl": "/assets/axie-part-icon/bird-ears.png",
      "stage": 2,
      "cost": 0,
      "damage": 0,
      "shield": 0,
      "heal": 0,
      "vfxId": "bird_cast",
      "targetType": "self",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Banish"
      ],
      "description": "★ Stage 2: If Draw Pile has at least 2 Cards, draw 2 then discard 2. Banish.",
      "drawCards": 3,
      "cardInteraction": {
        "kind": "discard_from_hand",
        "count": 2,
        "minSelect": 2,
        "maxSelect": 2
      }
    }
  },
  "bird-ears-04": {
    "stage1": {
      "id": "bird-ears-04",
      "name": "Early Bird",
      "axieClass": "Bird",
      "partSlot": "Ears",
      "artUrl": "/assets/axie-part-icon/bird-ears.png",
      "stage": 1,
      "cost": 1,
      "damage": 55,
      "shield": 0,
      "heal": 0,
      "vfxId": "bird_projectile",
      "targetType": "enemy",
      "hits": 2,
      "hitTargetMode": "single",
      "tags": [],
      "description": "Deal 2 hits. Limit 3: Draw 1 card.",
      "drawCards": 1
    },
    "stage2": {
      "id": "bird-ears-04",
      "name": "Early Bird",
      "axieClass": "Bird",
      "partSlot": "Ears",
      "artUrl": "/assets/axie-part-icon/bird-ears.png",
      "stage": 2,
      "cost": 1,
      "damage": 65,
      "shield": 0,
      "heal": 0,
      "vfxId": "bird_projectile",
      "targetType": "enemy",
      "hits": 2,
      "hitTargetMode": "single",
      "tags": [],
      "description": "★ Stage 2: Deal 2 hits. Limit 3: Draw 1 card. Bonus 10% Stat to that card.",
      "drawCards": 1
    }
  },
  "bird-ears-06": {
    "stage1": {
      "id": "bird-ears-06",
      "name": "Little Owl",
      "axieClass": "Bird",
      "partSlot": "Ears",
      "artUrl": "/assets/axie-part-cards/bird-mouth-10.png",
      "stage": 1,
      "cost": 1,
      "damage": 55,
      "shield": 0,
      "heal": 0,
      "vfxId": "bird_projectile",
      "targetType": "enemy_backdoor",
      "hits": 2,
      "hitTargetMode": "single",
      "tags": [
        "Ambush"
      ],
      "description": "Ambush. Deal 2 hits. This Axie's Little Owl Cards get +1 Hit. (Cap: +5 Hits -> 7 Max)",
      "littleOwlScaling": true
    },
    "stage2": {
      "id": "bird-ears-06",
      "name": "Little Owl",
      "axieClass": "Bird",
      "partSlot": "Ears",
      "artUrl": "/assets/axie-part-cards/bird-mouth-10.png",
      "stage": 2,
      "cost": 1,
      "damage": 65,
      "shield": 0,
      "heal": 0,
      "vfxId": "bird_projectile",
      "targetType": "enemy_backdoor",
      "hits": 2,
      "hitTargetMode": "single",
      "tags": [
        "Ambush"
      ],
      "description": "★ Stage 2: Ambush. Deal 2 hits. This Axie's Little Owl Cards get +1 Hit. (Cap: +5 Hits -> 7 Max)",
      "littleOwlScaling": true
    }
  },
  "bird-ears-08": {
    "stage1": {
      "id": "bird-ears-08",
      "name": "Peace Maker",
      "axieClass": "Bird",
      "partSlot": "Ears",
      "artUrl": "/assets/axie-part-cards/bird-mouth-04.png",
      "stage": 1,
      "cost": 1,
      "damage": 55,
      "shield": 0,
      "heal": 0,
      "vfxId": "bird_cast",
      "targetType": "enemy_backdoor",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "Target any enemy. On targets with Weak, +20 DMG; otherwise, apply 4 Weak.",
      "statusApply": {
        "id": "weak",
        "name": "Weak",
        "stacks": 4,
        "kind": "debuff",
        "target": "target"
      }
    },
    "stage2": {
      "id": "bird-ears-08",
      "name": "Peace Maker",
      "axieClass": "Bird",
      "partSlot": "Ears",
      "artUrl": "/assets/axie-part-cards/bird-mouth-04.png",
      "stage": 2,
      "cost": 1,
      "damage": 65,
      "shield": 0,
      "heal": 0,
      "vfxId": "bird_cast",
      "targetType": "enemy_backdoor",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "★ Stage 2: Target any enemy. On targets with Weak, +25 DMG; otherwise, apply 5 Weak.",
      "statusApply": {
        "id": "weak",
        "name": "Weak",
        "stacks": 4,
        "kind": "debuff",
        "target": "target"
      }
    }
  },
  "bird-ears-10": {
    "stage1": {
      "id": "bird-ears-10",
      "name": "Curly",
      "axieClass": "Bird",
      "partSlot": "Ears",
      "artUrl": "/assets/axie-part-icon/bird-ears.png",
      "stage": 1,
      "cost": 1,
      "damage": 55,
      "shield": 0,
      "heal": 0,
      "vfxId": "bird_throw",
      "targetType": "enemy",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "On targets with Fragile, +20 DMG & deal Pure DMG; otherwise, apply 3 Fragile.",
      "statusApply": {
        "id": "fragile",
        "name": "Fragile",
        "stacks": 3,
        "kind": "debuff",
        "target": "target"
      }
    },
    "stage2": {
      "id": "bird-ears-10",
      "name": "Curly",
      "axieClass": "Bird",
      "partSlot": "Ears",
      "artUrl": "/assets/axie-part-icon/bird-ears.png",
      "stage": 2,
      "cost": 1,
      "damage": 65,
      "shield": 0,
      "heal": 0,
      "vfxId": "bird_throw",
      "targetType": "enemy",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "★ Stage 2: On targets with Fragile, +25 DMG & deal Pure DMG; otherwise, apply 5 Fragile.",
      "statusApply": {
        "id": "fragile",
        "name": "Fragile",
        "stacks": 4,
        "kind": "debuff",
        "target": "target"
      }
    }
  },
  "bird-ears-12": {
    "stage1": {
      "id": "bird-ears-12",
      "name": "Risky Bird",
      "axieClass": "Bird",
      "partSlot": "Ears",
      "artUrl": "/assets/axie-part-icon/bird-ears.png",
      "stage": 1,
      "cost": 1,
      "damage": 55,
      "shield": 0,
      "heal": 0,
      "vfxId": "bird_projectile",
      "targetType": "enemy",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "Initial: +30 DMG & apply 3 Bleed to self.",
      "statusApply": {
        "id": "bleed",
        "name": "Bleed",
        "stacks": 3,
        "kind": "debuff",
        "target": "target"
      }
    },
    "stage2": {
      "id": "bird-ears-12",
      "name": "Risky Bird",
      "axieClass": "Bird",
      "partSlot": "Ears",
      "artUrl": "/assets/axie-part-icon/bird-ears.png",
      "stage": 2,
      "cost": 1,
      "damage": 65,
      "shield": 0,
      "heal": 0,
      "vfxId": "bird_projectile",
      "targetType": "enemy",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "★ Stage 2: Initial: +30 DMG and apply 2 Bleed to self.",
      "statusApply": {
        "id": "bleed",
        "name": "Bleed",
        "stacks": 2,
        "kind": "debuff",
        "target": "target"
      }
    }
  },
  "bird-tail-02": {
    "stage1": {
      "id": "bird-tail-02",
      "name": "Swallow",
      "axieClass": "Bird",
      "partSlot": "Tail",
      "artUrl": "/assets/axie-part-cards/bird-tail-02.png",
      "stage": 1,
      "cost": 1,
      "damage": 65,
      "shield": 0,
      "heal": 0,
      "vfxId": "bird_cast",
      "targetType": "enemy_backdoor",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "Target any enemy. Deal 40% DMG Dealt as Pure DMG to another random Death Marked enemy Axie."
    },
    "stage2": {
      "id": "bird-tail-02",
      "name": "Swallow",
      "axieClass": "Bird",
      "partSlot": "Tail",
      "artUrl": "/assets/axie-part-cards/bird-tail-02.png",
      "stage": 2,
      "cost": 1,
      "damage": 77,
      "shield": 0,
      "heal": 0,
      "vfxId": "bird_cast",
      "targetType": "enemy_backdoor",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "★ Stage 2: Target any enemy. Deal 40% DMG Dealt as Pure DMG to a random Death Marked enemy Axie 2 times."
    }
  },
  "bird-tail-04": {
    "stage1": {
      "id": "bird-tail-04",
      "name": "Feather Fan",
      "axieClass": "Bird",
      "partSlot": "Tail",
      "artUrl": "/assets/axie-part-cards/bird-tail-04.png",
      "stage": 1,
      "cost": 2,
      "damage": 120,
      "shield": 0,
      "heal": 0,
      "vfxId": "bird_throw",
      "targetType": "enemy_backdoor",
      "hits": 3,
      "hitTargetMode": "single",
      "tags": [
        "Ambush"
      ],
      "description": "Ambush. Consume up to 3 Feather. Deal 3 hits; +1 hit per Feather consumed.",
      "consumeFeatherForHits": 3
    },
    "stage2": {
      "id": "bird-tail-04",
      "name": "Feather Fan",
      "axieClass": "Bird",
      "partSlot": "Tail",
      "artUrl": "/assets/axie-part-cards/bird-tail-04.png",
      "stage": 2,
      "cost": 2,
      "damage": 135,
      "shield": 0,
      "heal": 0,
      "vfxId": "bird_throw",
      "targetType": "enemy_backdoor",
      "hits": 3,
      "hitTargetMode": "single",
      "tags": [
        "Ambush"
      ],
      "description": "★ Stage 2: Ambush. Consume up to 3 Feather. Deal 3 hits; +1 hit per Feather consumed.",
      "consumeFeatherForHits": 3
    }
  },
  "bird-tail-06": {
    "stage1": {
      "id": "bird-tail-06",
      "name": "The Last One",
      "axieClass": "Bird",
      "partSlot": "Tail",
      "artUrl": "/assets/axie-part-cards/bird-tail-06.png",
      "stage": 1,
      "cost": 1,
      "damage": 55,
      "shield": 0,
      "heal": 0,
      "vfxId": "bird_projectile",
      "targetType": "enemy",
      "hits": 2,
      "hitTargetMode": "randomEnemy",
      "tags": [],
      "description": "Randomly deal 2 hits. +10 DMG if you have 12 to 15 cards in your Deck; +30 DMG if 5 to 11 cards; +115 DMG if < 5 cards."
    },
    "stage2": {
      "id": "bird-tail-06",
      "name": "The Last One",
      "axieClass": "Bird",
      "partSlot": "Tail",
      "artUrl": "/assets/axie-part-cards/bird-tail-06.png",
      "stage": 2,
      "cost": 1,
      "damage": 65,
      "shield": 0,
      "heal": 0,
      "vfxId": "bird_projectile",
      "targetType": "enemy",
      "hits": 2,
      "hitTargetMode": "randomEnemy",
      "tags": [],
      "description": "★ Stage 2: Randomly deal 2 hits. +10 DMG if you have 13 to 16 cards in your Deck; +30 DMG if 6 to 12 cards; +115 DMG if < 6 cards."
    }
  },
  "bird-tail-08": {
    "stage1": {
      "id": "bird-tail-08",
      "name": "Cloud",
      "axieClass": "Bird",
      "partSlot": "Tail",
      "artUrl": "/assets/axie-part-cards/bird-tail-08.png",
      "stage": 1,
      "cost": 1,
      "damage": 0,
      "shield": 0,
      "heal": 55,
      "vfxId": "bird_cast",
      "targetType": "ally",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Retain"
      ],
      "description": "Retain. Target any ally. On targets with < 5 Feather, +2 Feather; otherwise, +1 Feather Dagger to Hand.",
      "statusApply": {
        "id": "feather",
        "name": "Feather",
        "stacks": 4,
        "kind": "buff",
        "target": "target"
      },
      "generateFeatherDaggers": 1
    },
    "stage2": {
      "id": "bird-tail-08",
      "name": "Cloud",
      "axieClass": "Bird",
      "partSlot": "Tail",
      "artUrl": "/assets/axie-part-cards/bird-tail-08.png",
      "stage": 2,
      "cost": 1,
      "damage": 0,
      "shield": 0,
      "heal": 67,
      "vfxId": "bird_cast",
      "targetType": "ally",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Retain"
      ],
      "description": "★ Stage 2: Retain. Target any ally. On targets with < 5 Feather, +3 Feather; otherwise, +1 Feather Dagger to Hand.",
      "statusApply": {
        "id": "feather",
        "name": "Feather",
        "stacks": 4,
        "kind": "buff",
        "target": "target"
      },
      "generateFeatherDaggers": 2
    }
  },
  "bird-tail-10": {
    "stage1": {
      "id": "bird-tail-10",
      "name": "Granma's Fan",
      "axieClass": "Bird",
      "partSlot": "Tail",
      "artUrl": "/assets/axie-part-cards/bird-tail-10.png",
      "stage": 1,
      "cost": 1,
      "damage": 45,
      "shield": 0,
      "heal": 0,
      "vfxId": "bird_throw",
      "targetType": "all_enemies",
      "hits": 1,
      "hitTargetMode": "aoeAllEnemies",
      "tags": [],
      "description": "Attack all enemies. +1 Feather to allied Axies.",
      "statusApply": {
        "id": "feather",
        "name": "Feather",
        "stacks": 1,
        "kind": "buff",
        "target": "self"
      }
    },
    "stage2": {
      "id": "bird-tail-10",
      "name": "Granma's Fan",
      "axieClass": "Bird",
      "partSlot": "Tail",
      "artUrl": "/assets/axie-part-cards/bird-tail-10.png",
      "stage": 2,
      "cost": 1,
      "damage": 55,
      "shield": 0,
      "heal": 0,
      "vfxId": "bird_throw",
      "targetType": "all_enemies",
      "hits": 1,
      "hitTargetMode": "aoeAllEnemies",
      "tags": [],
      "description": "★ Stage 2: Attack all enemies. +2 Feather to allied Axies. Apply 2 Weak to a random enemy Axie.",
      "statusApply": {
        "id": "feather",
        "name": "Feather",
        "stacks": 2,
        "kind": "buff",
        "target": "self"
      }
    }
  },
  "bird-tail-12": {
    "stage1": {
      "id": "bird-tail-12",
      "name": "Post Fight",
      "axieClass": "Bird",
      "partSlot": "Tail",
      "artUrl": "/assets/axie-part-cards/bird-tail-12.png",
      "stage": 1,
      "cost": 0,
      "damage": 30,
      "shield": 0,
      "heal": 0,
      "vfxId": "bird_projectile",
      "targetType": "enemy",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "-10 HP."
    },
    "stage2": {
      "id": "bird-tail-12",
      "name": "Post Fight",
      "axieClass": "Bird",
      "partSlot": "Tail",
      "artUrl": "/assets/axie-part-cards/bird-tail-12.png",
      "stage": 2,
      "cost": 0,
      "damage": 40,
      "shield": 0,
      "heal": 0,
      "vfxId": "bird_projectile",
      "targetType": "enemy",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "★ Stage 2: Lose 10 HP."
    }
  },
  "bird-back-02": {
    "stage1": {
      "id": "bird-back-02",
      "name": "Balloon",
      "axieClass": "Bird",
      "partSlot": "Back",
      "artUrl": "/assets/axie-part-cards/bird-back-02.png",
      "stage": 1,
      "cost": 1,
      "damage": 55,
      "shield": 0,
      "heal": 0,
      "vfxId": "bird_cast",
      "targetType": "all_enemies",
      "hits": 1,
      "hitTargetMode": "aoeAllEnemies",
      "tags": [],
      "description": "Target random enemy. On targets with Fear, -1 Fear and deal (8% of the target's Max HP) as DMG to all Enemies; otherwise, apply 3 Fear.",
      "statusApply": {
        "id": "fear",
        "name": "Fear",
        "stacks": 1,
        "kind": "debuff",
        "target": "target"
      }
    },
    "stage2": {
      "id": "bird-back-02",
      "name": "Balloon",
      "axieClass": "Bird",
      "partSlot": "Back",
      "artUrl": "/assets/axie-part-cards/bird-back-02.png",
      "stage": 2,
      "cost": 1,
      "damage": 65,
      "shield": 0,
      "heal": 0,
      "vfxId": "bird_cast",
      "targetType": "all_enemies",
      "hits": 1,
      "hitTargetMode": "aoeAllEnemies",
      "tags": [],
      "description": "★ Stage 2: Target random enemy. On targets with Fear, -1 Fear and deal (10% of the target's Max HP) as DMG to all Enemies; otherwise, apply 3 Fear.",
      "statusApply": {
        "id": "fear",
        "name": "Fear",
        "stacks": 1,
        "kind": "debuff",
        "target": "target"
      }
    }
  },
  "bird-back-04": {
    "stage1": {
      "id": "bird-back-04",
      "name": "Cupid",
      "axieClass": "Bird",
      "partSlot": "Back",
      "artUrl": "/assets/axie-part-cards/bird-back-04.png",
      "stage": 1,
      "cost": 1,
      "damage": 45,
      "shield": 0,
      "heal": 0,
      "vfxId": "bird_projectile",
      "targetType": "all_enemies",
      "hits": 1,
      "hitTargetMode": "aoeAllEnemies",
      "tags": [],
      "description": "Attack all enemies. Apply 3 Weak.",
      "statusApply": {
        "id": "weak",
        "name": "Weak",
        "stacks": 3,
        "kind": "debuff",
        "target": "target"
      }
    },
    "stage2": {
      "id": "bird-back-04",
      "name": "Cupid",
      "axieClass": "Bird",
      "partSlot": "Back",
      "artUrl": "/assets/axie-part-cards/bird-back-04.png",
      "stage": 2,
      "cost": 1,
      "damage": 55,
      "shield": 0,
      "heal": 0,
      "vfxId": "bird_projectile",
      "targetType": "all_enemies",
      "hits": 1,
      "hitTargetMode": "aoeAllEnemies",
      "tags": [],
      "description": "★ Stage 2: Attack all enemies. +1 Feather. Apply 4 Weak.",
      "statusApply": {
        "id": "feather",
        "name": "Feather",
        "stacks": 1,
        "kind": "buff",
        "target": "self"
      }
    }
  },
  "bird-back-06": {
    "stage1": {
      "id": "bird-back-06",
      "name": "Raven",
      "axieClass": "Bird",
      "partSlot": "Back",
      "artUrl": "/assets/axie-part-cards/bird-back-06.png",
      "stage": 1,
      "cost": 1,
      "damage": 55,
      "shield": 0,
      "heal": 0,
      "vfxId": "bird_gore",
      "targetType": "enemy_backdoor",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Ambush"
      ],
      "description": "Ambush. Initial: Add 1 Jinx to Enemy Draw Pile; otherwise, to Discard Pile.",
      "addCurseToEnemy": true,
      "addCurseKind": "jinx",
      "addCurseDest": "draw"
    },
    "stage2": {
      "id": "bird-back-06",
      "name": "Raven",
      "axieClass": "Bird",
      "partSlot": "Back",
      "artUrl": "/assets/axie-part-cards/bird-back-06.png",
      "stage": 2,
      "cost": 1,
      "damage": 65,
      "shield": 0,
      "heal": 0,
      "vfxId": "bird_gore",
      "targetType": "enemy_backdoor",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Ambush"
      ],
      "description": "★ Stage 2: Ambush. Initial: Add 1 Jinx to Enemy Draw Pile; otherwise, to Discard Pile.",
      "addCurseToEnemy": true,
      "addCurseKind": "jinx",
      "addCurseDest": "draw"
    }
  },
  "bird-back-08": {
    "stage1": {
      "id": "bird-back-08",
      "name": "Pigeon Post",
      "axieClass": "Bird",
      "partSlot": "Back",
      "artUrl": "/assets/axie-part-cards/bird-back-08.png",
      "stage": 1,
      "cost": 1,
      "damage": 55,
      "shield": 0,
      "heal": 0,
      "vfxId": "bird_throw",
      "targetType": "enemy_backdoor",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Ambush"
      ],
      "description": "Ambush. Initial: add 1 Blackmail to Enemy Draw Pile; otherwise, to Discard Pile.",
      "addCurseToEnemy": true,
      "addCurseKind": "goo",
      "addCurseDest": "draw"
    },
    "stage2": {
      "id": "bird-back-08",
      "name": "Pigeon Post",
      "axieClass": "Bird",
      "partSlot": "Back",
      "artUrl": "/assets/axie-part-cards/bird-back-08.png",
      "stage": 2,
      "cost": 1,
      "damage": 65,
      "shield": 0,
      "heal": 0,
      "vfxId": "bird_throw",
      "targetType": "enemy_backdoor",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Ambush"
      ],
      "description": "★ Stage 2: Ambush. Initial: add 1 Blackmail to Enemy Draw Pile; otherwise, to Discard Pile.",
      "addCurseToEnemy": true,
      "addCurseKind": "goo",
      "addCurseDest": "draw"
    }
  },
  "bird-back-10": {
    "stage1": {
      "id": "bird-back-10",
      "name": "Kingfisher",
      "axieClass": "Bird",
      "partSlot": "Back",
      "artUrl": "/assets/axie-part-cards/bird-back-10.png",
      "stage": 1,
      "cost": 1,
      "damage": 0,
      "shield": 45,
      "heal": 0,
      "vfxId": "bird_cast",
      "targetType": "ally",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Secret"
      ],
      "description": "Target any ally. +1 Bulwark. Next turn, apply 1 Guard. When Guard triggers, +1 Vengeance per 2 Shield lost.",
      "bulwarkGrant": 1,
      "secretEffect": {
        "name": "Kingfisher",
        "shieldOnHit": 38,
        "reflectDamage": 14
      }
    },
    "stage2": {
      "id": "bird-back-10",
      "name": "Kingfisher",
      "axieClass": "Bird",
      "partSlot": "Back",
      "artUrl": "/assets/axie-part-cards/bird-back-10.png",
      "stage": 2,
      "cost": 1,
      "damage": 0,
      "shield": 57,
      "heal": 0,
      "vfxId": "bird_cast",
      "targetType": "ally",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Secret"
      ],
      "description": "★ Stage 2: Target any ally. +1 Bulwark. Next turn, apply 1 Guard. When Guard triggers, +1 Vengeance per 1.5 Shield lost.",
      "bulwarkGrant": 1,
      "secretEffect": {
        "name": "Kingfisher",
        "shieldOnHit": 50,
        "reflectDamage": 20
      }
    }
  },
  "bird-back-12": {
    "stage1": {
      "id": "bird-back-12",
      "name": "Tri Feather",
      "axieClass": "Bird",
      "partSlot": "Back",
      "artUrl": "/assets/axie-part-cards/bird-back-12.png",
      "stage": 1,
      "cost": 1,
      "damage": 55,
      "shield": 0,
      "heal": 0,
      "vfxId": "bird_projectile",
      "targetType": "enemy",
      "hits": 3,
      "hitTargetMode": "randomEnemy",
      "tags": [],
      "description": "Randomly deal 3 hits. +1 Feather to allied Axies per unique Enemy hit.",
      "statusApply": {
        "id": "feather",
        "name": "Feather",
        "stacks": 1,
        "kind": "buff",
        "target": "self"
      }
    },
    "stage2": {
      "id": "bird-back-12",
      "name": "Tri Feather",
      "axieClass": "Bird",
      "partSlot": "Back",
      "artUrl": "/assets/axie-part-cards/bird-back-12.png",
      "stage": 2,
      "cost": 1,
      "damage": 65,
      "shield": 0,
      "heal": 0,
      "vfxId": "bird_projectile",
      "targetType": "enemy",
      "hits": 3,
      "hitTargetMode": "randomEnemy",
      "tags": [],
      "description": "★ Stage 2: Randomly deal 3 hits. +1 Feather to allied Axies per unique enemy hit.",
      "statusApply": {
        "id": "feather",
        "name": "Feather",
        "stacks": 1,
        "kind": "buff",
        "target": "self"
      }
    }
  },
  "bird-horn-02": {
    "stage1": {
      "id": "bird-horn-02",
      "name": "Eggshell",
      "axieClass": "Bird",
      "partSlot": "Horn",
      "artUrl": "/assets/axie-part-cards/bird-horn-02.png",
      "stage": 1,
      "cost": 1,
      "damage": 55,
      "shield": 0,
      "heal": 0,
      "vfxId": "bird_throw",
      "targetType": "enemy",
      "hits": 3,
      "hitTargetMode": "single",
      "tags": [],
      "description": "Deal 3 hits. Gain Eggshell for 3 turns."
    },
    "stage2": {
      "id": "bird-horn-02",
      "name": "Eggshell",
      "axieClass": "Bird",
      "partSlot": "Horn",
      "artUrl": "/assets/axie-part-cards/bird-horn-02.png",
      "stage": 2,
      "cost": 1,
      "damage": 65,
      "shield": 0,
      "heal": 0,
      "vfxId": "bird_throw",
      "targetType": "enemy",
      "hits": 3,
      "hitTargetMode": "single",
      "tags": [],
      "description": "★ Stage 2: Deal 3 hits. Gain Eggshell for 3 turns."
    }
  },
  "bird-horn-04": {
    "stage1": {
      "id": "bird-horn-04",
      "name": "Cuckoo",
      "axieClass": "Bird",
      "partSlot": "Horn",
      "artUrl": "/assets/axie-part-cards/bird-horn-04.png",
      "stage": 1,
      "cost": 1,
      "damage": 0,
      "shield": 0,
      "heal": 0,
      "vfxId": "bird_cast",
      "targetType": "ally",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "Target any ally. Apply 5 Cuckoo.",
      "drawCards": 1,
      "burstFragments": 1
    },
    "stage2": {
      "id": "bird-horn-04",
      "name": "Cuckoo",
      "axieClass": "Bird",
      "partSlot": "Horn",
      "artUrl": "/assets/axie-part-cards/bird-horn-04.png",
      "stage": 2,
      "cost": 1,
      "damage": 0,
      "shield": 0,
      "heal": 0,
      "vfxId": "bird_cast",
      "targetType": "ally",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "★ Stage 2: Target any ally. Apply 6 Cuckoo.",
      "drawCards": 2,
      "burstFragments": 1
    }
  },
  "bird-horn-06": {
    "stage1": {
      "id": "bird-horn-06",
      "name": "Trump",
      "axieClass": "Bird",
      "partSlot": "Horn",
      "artUrl": "/assets/axie-part-cards/bird-horn-06.png",
      "stage": 1,
      "cost": 1,
      "damage": 55,
      "shield": 0,
      "heal": 0,
      "vfxId": "bird_projectile",
      "targetType": "enemy_backdoor",
      "hits": 4,
      "hitTargetMode": "single",
      "tags": [
        "Ambush"
      ],
      "description": "Ambush. Deal 4 hits."
    },
    "stage2": {
      "id": "bird-horn-06",
      "name": "Trump",
      "axieClass": "Bird",
      "partSlot": "Horn",
      "artUrl": "/assets/axie-part-cards/bird-horn-06.png",
      "stage": 2,
      "cost": 1,
      "damage": 65,
      "shield": 0,
      "heal": 0,
      "vfxId": "bird_projectile",
      "targetType": "enemy_backdoor",
      "hits": 4,
      "hitTargetMode": "single",
      "tags": [
        "Ambush"
      ],
      "description": "★ Stage 2: Ambush. Deal 4 hits."
    }
  },
  "bird-horn-08": {
    "stage1": {
      "id": "bird-horn-08",
      "name": "Kestrel",
      "axieClass": "Bird",
      "partSlot": "Horn",
      "artUrl": "/assets/axie-part-cards/bird-horn-08.png",
      "stage": 1,
      "cost": 1,
      "damage": 55,
      "shield": 0,
      "heal": 0,
      "vfxId": "bird_projectile",
      "targetType": "enemy",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "Deal 1 hit. Dispel: 3 per hit. For every 3 other cards in Hand, +1 Hit.",
      "dispelStacks": 3
    },
    "stage2": {
      "id": "bird-horn-08",
      "name": "Kestrel",
      "axieClass": "Bird",
      "partSlot": "Horn",
      "artUrl": "/assets/axie-part-cards/bird-horn-08.png",
      "stage": 2,
      "cost": 1,
      "damage": 65,
      "shield": 0,
      "heal": 0,
      "vfxId": "bird_projectile",
      "targetType": "enemy",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "★ Stage 2: Deal 1 hit. Dispel: 3 per hit. For every 3 other cards in Hand, +1 Hit.",
      "dispelStacks": 3
    }
  },
  "bird-horn-10": {
    "stage1": {
      "id": "bird-horn-10",
      "name": "Wing Horn",
      "axieClass": "Bird",
      "partSlot": "Horn",
      "artUrl": "/assets/axie-part-cards/bird-horn-10.png",
      "stage": 1,
      "cost": 2,
      "damage": 120,
      "shield": 0,
      "heal": 0,
      "vfxId": "bird_gore",
      "targetType": "enemy",
      "hits": 4,
      "hitTargetMode": "randomEnemy",
      "tags": [],
      "description": "Randomly deal 4 hits. Whenever this Card kills a target or hits a target with < 50% HP, add 1 Feather Dagger to Hand.",
      "wingHornDaggerTrigger": true
    },
    "stage2": {
      "id": "bird-horn-10",
      "name": "Wing Horn",
      "axieClass": "Bird",
      "partSlot": "Horn",
      "artUrl": "/assets/axie-part-cards/bird-horn-10.png",
      "stage": 2,
      "cost": 2,
      "damage": 135,
      "shield": 0,
      "heal": 0,
      "vfxId": "bird_gore",
      "targetType": "enemy",
      "hits": 4,
      "hitTargetMode": "randomEnemy",
      "tags": [],
      "description": "★ Stage 2: Randomly deal 4 hits. Whenever this Card kills a target or hits a target with < 50% HP, add 1 Feather Dagger to Hand.",
      "wingHornDaggerTrigger": true
    }
  },
  "bird-horn-12": {
    "stage1": {
      "id": "bird-horn-12",
      "name": "Feather Spear",
      "axieClass": "Bird",
      "partSlot": "Horn",
      "artUrl": "/assets/axie-part-cards/bird-horn-12.png",
      "stage": 1,
      "cost": 1,
      "damage": 55,
      "shield": 0,
      "heal": 0,
      "vfxId": "bird_gore",
      "targetType": "enemy",
      "hits": 2,
      "hitTargetMode": "single",
      "tags": [
        "Spear"
      ],
      "description": "Deal 2 hits. +1 Feather. +1 Feather per other Spear card in your Deck to allied Spear card owners.",
      "statusApply": {
        "id": "feather",
        "name": "Feather",
        "stacks": 1,
        "kind": "buff",
        "target": "self"
      }
    },
    "stage2": {
      "id": "bird-horn-12",
      "name": "Feather Spear",
      "axieClass": "Bird",
      "partSlot": "Horn",
      "artUrl": "/assets/axie-part-cards/bird-horn-12.png",
      "stage": 2,
      "cost": 1,
      "damage": 65,
      "shield": 0,
      "heal": 0,
      "vfxId": "bird_gore",
      "targetType": "enemy",
      "hits": 2,
      "hitTargetMode": "single",
      "tags": [
        "Spear"
      ],
      "description": "★ Stage 2: Deal 2 hits. +1 Feather per Spear card in your Deck to allied Spear card owners.",
      "statusApply": {
        "id": "feather",
        "name": "Feather",
        "stacks": 1,
        "kind": "buff",
        "target": "self"
      }
    }
  },
  "bird-mouth-02": {
    "stage1": {
      "id": "bird-mouth-02",
      "name": "Doubletalk",
      "axieClass": "Bird",
      "partSlot": "Mouth",
      "artUrl": "/assets/axie-part-cards/bird-mouth-02.png",
      "stage": 1,
      "cost": 1,
      "damage": 55,
      "shield": 0,
      "heal": 0,
      "vfxId": "bird_gore",
      "targetType": "enemy",
      "hits": 2,
      "hitTargetMode": "randomEnemy",
      "tags": [],
      "description": "Randomly deal 2 hits. +1 Jinx to Enemy Discard Pile per unique Enemy hit.",
      "addCurseToEnemy": true,
      "addCurseKind": "jinx",
      "addCurseDest": "discard"
    },
    "stage2": {
      "id": "bird-mouth-02",
      "name": "Doubletalk",
      "axieClass": "Bird",
      "partSlot": "Mouth",
      "artUrl": "/assets/axie-part-cards/bird-mouth-02.png",
      "stage": 2,
      "cost": 1,
      "damage": 65,
      "shield": 0,
      "heal": 0,
      "vfxId": "bird_gore",
      "targetType": "enemy",
      "hits": 2,
      "hitTargetMode": "randomEnemy",
      "tags": [],
      "description": "★ Stage 2: Randomly deal 2 hits. Add 1 Jinx to Enemy Discard Pile per unique Enemy hit.",
      "addCurseToEnemy": true,
      "addCurseKind": "jinx",
      "addCurseDest": "discard"
    }
  },
  "bird-mouth-04": {
    "stage1": {
      "id": "bird-mouth-04",
      "name": "Peace Maker",
      "axieClass": "Bird",
      "partSlot": "Mouth",
      "artUrl": "/assets/axie-part-cards/bird-mouth-04.png",
      "stage": 1,
      "cost": 1,
      "damage": 55,
      "shield": 0,
      "heal": 0,
      "vfxId": "bird_bite",
      "targetType": "enemy_backdoor",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "Target any enemy. On targets with Weak, +20 DMG; otherwise, apply 4 Weak.",
      "statusApply": {
        "id": "weak",
        "name": "Weak",
        "stacks": 4,
        "kind": "debuff",
        "target": "target"
      }
    },
    "stage2": {
      "id": "bird-mouth-04",
      "name": "Peace Maker",
      "axieClass": "Bird",
      "partSlot": "Mouth",
      "artUrl": "/assets/axie-part-cards/bird-mouth-04.png",
      "stage": 2,
      "cost": 1,
      "damage": 65,
      "shield": 0,
      "heal": 0,
      "vfxId": "bird_bite",
      "targetType": "enemy_backdoor",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "★ Stage 2: Target any enemy. On targets with Weak, +25 DMG; otherwise, apply 5 Weak.",
      "statusApply": {
        "id": "weak",
        "name": "Weak",
        "stacks": 4,
        "kind": "debuff",
        "target": "target"
      }
    }
  },
  "bird-mouth-08": {
    "stage1": {
      "id": "bird-mouth-08",
      "name": "Hungry Bird",
      "axieClass": "Bird",
      "partSlot": "Mouth",
      "artUrl": "/assets/axie-part-cards/bird-mouth-08.png",
      "stage": 1,
      "cost": 1,
      "damage": 65,
      "shield": 0,
      "heal": 0,
      "vfxId": "bird_bite",
      "targetType": "enemy_backdoor",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Ambush"
      ],
      "description": "Ambush. Purify: 1. If target isn't Alert, Steal 10 HP."
    },
    "stage2": {
      "id": "bird-mouth-08",
      "name": "Hungry Bird",
      "axieClass": "Bird",
      "partSlot": "Mouth",
      "artUrl": "/assets/axie-part-cards/bird-mouth-08.png",
      "stage": 2,
      "cost": 1,
      "damage": 77,
      "shield": 0,
      "heal": 0,
      "vfxId": "bird_bite",
      "targetType": "enemy_backdoor",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Ambush"
      ],
      "description": "★ Stage 2: Ambush. Purify: 2. If target isn't Alert, Steal 15 HP."
    }
  },
  "bird-mouth-10": {
    "stage1": {
      "id": "bird-mouth-10",
      "name": "Little Owl",
      "axieClass": "Bird",
      "partSlot": "Mouth",
      "artUrl": "/assets/axie-part-cards/bird-mouth-10.png",
      "stage": 1,
      "cost": 1,
      "damage": 55,
      "shield": 0,
      "heal": 0,
      "vfxId": "bird_bite",
      "targetType": "enemy_backdoor",
      "hits": 2,
      "hitTargetMode": "single",
      "tags": [
        "Ambush"
      ],
      "description": "Ambush. Deal 2 hits. This Axie's Little Owl Cards get +1 Hit. (Cap: +5 Hits -> 7 Max)",
      "littleOwlScaling": true
    },
    "stage2": {
      "id": "bird-mouth-10",
      "name": "Little Owl",
      "axieClass": "Bird",
      "partSlot": "Mouth",
      "artUrl": "/assets/axie-part-cards/bird-mouth-10.png",
      "stage": 2,
      "cost": 1,
      "damage": 65,
      "shield": 0,
      "heal": 0,
      "vfxId": "bird_bite",
      "targetType": "enemy_backdoor",
      "hits": 2,
      "hitTargetMode": "single",
      "tags": [
        "Ambush"
      ],
      "description": "★ Stage 2: Ambush. Deal 2 hits. This Axie's Little Owl Cards get +1 Hit. (Cap: +5 Hits -> 7 Max)",
      "littleOwlScaling": true
    }
  },
  "bird-eyes-02": {
    "stage1": {
      "id": "bird-eyes-02",
      "name": "Mavis",
      "axieClass": "Bird",
      "partSlot": "Eyes",
      "artUrl": "/assets/axie-part-icon/bird-eyes.png",
      "stage": 1,
      "cost": 1,
      "damage": 0,
      "shield": 0,
      "heal": 0,
      "vfxId": "bird_cast",
      "targetType": "self",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "Summon a Mavis. Alterable by Power Charms.",
      "summon": {
        "id": "mavis",
        "slot": "back"
      }
    },
    "stage2": {
      "id": "bird-eyes-02",
      "name": "Mavis",
      "axieClass": "Bird",
      "partSlot": "Eyes",
      "artUrl": "/assets/axie-part-icon/bird-eyes.png",
      "stage": 2,
      "cost": 1,
      "damage": 0,
      "shield": 0,
      "heal": 0,
      "vfxId": "bird_cast",
      "targetType": "self",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "★ Stage 2: Summon a Mavis. Alterable by Power Charms.",
      "drawCards": 1,
      "summon": {
        "id": "mavis",
        "slot": "back"
      }
    }
  },
  "bird-eyes-04": {
    "stage1": {
      "id": "bird-eyes-04",
      "name": "Lucas",
      "axieClass": "Bird",
      "partSlot": "Eyes",
      "artUrl": "/assets/axie-part-icon/bird-eyes.png",
      "stage": 1,
      "cost": 0,
      "damage": 0,
      "shield": 0,
      "heal": 0,
      "vfxId": "bird_cast",
      "targetType": "self",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Banish"
      ],
      "description": "Initial: pick a Bird Card from Discard Pile; otherwise, from Draw Pile. Put it on top of Draw Pile. Banish.",
      "cardInteraction": {
        "kind": "pick_to_top",
        "count": 1,
        "minSelect": 1,
        "maxSelect": 1,
        "filterClass": "Bird"
      }
    },
    "stage2": {
      "id": "bird-eyes-04",
      "name": "Lucas",
      "axieClass": "Bird",
      "partSlot": "Eyes",
      "artUrl": "/assets/axie-part-icon/bird-eyes.png",
      "stage": 2,
      "cost": 0,
      "damage": 0,
      "shield": 0,
      "heal": 0,
      "vfxId": "bird_cast",
      "targetType": "self",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Banish"
      ],
      "description": "★ Stage 2: Pick a Bird Card from Draw Pile or Discard Pile. Put it on top of Draw Pile. Banish.",
      "drawCards": 1,
      "cardInteraction": {
        "kind": "pick_to_top",
        "count": 1,
        "minSelect": 1,
        "maxSelect": 1,
        "filterClass": "Bird"
      }
    }
  },
  "bird-eyes-08": {
    "stage1": {
      "id": "bird-eyes-08",
      "name": "Little Owl",
      "axieClass": "Bird",
      "partSlot": "Eyes",
      "artUrl": "/assets/axie-part-cards/bird-mouth-10.png",
      "stage": 1,
      "cost": 1,
      "damage": 55,
      "shield": 0,
      "heal": 0,
      "vfxId": "bird_cast",
      "targetType": "enemy_backdoor",
      "hits": 2,
      "hitTargetMode": "single",
      "tags": [
        "Ambush"
      ],
      "description": "Ambush. Deal 2 hits. This Axie's Little Owl Cards get +1 Hit. (Cap: +5 Hits -> 7 Max)",
      "littleOwlScaling": true
    },
    "stage2": {
      "id": "bird-eyes-08",
      "name": "Little Owl",
      "axieClass": "Bird",
      "partSlot": "Eyes",
      "artUrl": "/assets/axie-part-cards/bird-mouth-10.png",
      "stage": 2,
      "cost": 1,
      "damage": 65,
      "shield": 0,
      "heal": 0,
      "vfxId": "bird_cast",
      "targetType": "enemy_backdoor",
      "hits": 2,
      "hitTargetMode": "single",
      "tags": [
        "Ambush"
      ],
      "description": "★ Stage 2: Ambush. Deal 2 hits. This Axie's Little Owl Cards get +1 Hit. (Cap: +5 Hits -> 7 Max)",
      "littleOwlScaling": true
    }
  },
  "bird-eyes-10": {
    "stage1": {
      "id": "bird-eyes-10",
      "name": "Robin",
      "axieClass": "Bird",
      "partSlot": "Eyes",
      "artUrl": "/assets/axie-part-icon/bird-eyes.png",
      "stage": 1,
      "cost": 1,
      "damage": 0,
      "shield": 0,
      "heal": 0,
      "vfxId": "bird_cast",
      "targetType": "self",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "Summon a Little Robin. Alterable by Focus Charms.",
      "summon": {
        "id": "robin",
        "slot": "back"
      }
    },
    "stage2": {
      "id": "bird-eyes-10",
      "name": "Robin",
      "axieClass": "Bird",
      "partSlot": "Eyes",
      "artUrl": "/assets/axie-part-icon/bird-eyes.png",
      "stage": 2,
      "cost": 1,
      "damage": 0,
      "shield": 0,
      "heal": 0,
      "vfxId": "bird_cast",
      "targetType": "self",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "★ Stage 2: Summon a Little Robin. Alterable by Focus Charms.",
      "drawCards": 1,
      "summon": {
        "id": "robin",
        "slot": "back"
      }
    }
  },
  "reptile-eyes-02": {
    "stage1": {
      "id": "reptile-eyes-02",
      "name": "Gecko",
      "axieClass": "Reptile",
      "partSlot": "Eyes",
      "artUrl": "/assets/axie-part-icon/reptile-eyes.png",
      "stage": 1,
      "cost": 1,
      "damage": 65,
      "shield": 0,
      "heal": 0,
      "vfxId": "reptile_cast",
      "targetType": "enemy",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "Attack self. Other allied Axies are healed for 15 HP and Cleanse: 3.",
      "cleanse": 1
    },
    "stage2": {
      "id": "reptile-eyes-02",
      "name": "Gecko",
      "axieClass": "Reptile",
      "partSlot": "Eyes",
      "artUrl": "/assets/axie-part-icon/reptile-eyes.png",
      "stage": 2,
      "cost": 1,
      "damage": 77,
      "shield": 0,
      "heal": 0,
      "vfxId": "reptile_cast",
      "targetType": "enemy",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "★ Stage 2: Attack self. Other allied Axies are healed for 15 HP and Cleanse: 4.",
      "cleanse": 1
    }
  },
  "reptile-eyes-04": {
    "stage1": {
      "id": "reptile-eyes-04",
      "name": "Tricky",
      "axieClass": "Reptile",
      "partSlot": "Eyes",
      "artUrl": "/assets/axie-part-icon/reptile-eyes.png",
      "stage": 1,
      "cost": 1,
      "damage": 0,
      "shield": 0,
      "heal": 55,
      "vfxId": "reptile_cast",
      "targetType": "ally",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "Target any ally. Initial: swap this Card with 1 of your Banished Cards.",
      "cardInteraction": {
        "kind": "pick_from_banish",
        "count": 1,
        "minSelect": 1,
        "maxSelect": 1
      },
      "banishScalePerCard": 12
    },
    "stage2": {
      "id": "reptile-eyes-04",
      "name": "Tricky",
      "axieClass": "Reptile",
      "partSlot": "Eyes",
      "artUrl": "/assets/axie-part-icon/reptile-eyes.png",
      "stage": 2,
      "cost": 1,
      "damage": 0,
      "shield": 0,
      "heal": 67,
      "vfxId": "reptile_cast",
      "targetType": "ally",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "★ Stage 2: Target any ally. Limit 1: swap this Card with 1 of your Banished Cards.",
      "cardInteraction": {
        "kind": "pick_from_banish",
        "count": 1,
        "minSelect": 1,
        "maxSelect": 1
      },
      "banishScalePerCard": 15
    }
  },
  "reptile-eyes-08": {
    "stage1": {
      "id": "reptile-eyes-08",
      "name": "Scar",
      "axieClass": "Reptile",
      "partSlot": "Eyes",
      "artUrl": "/assets/axie-part-icon/reptile-eyes.png",
      "stage": 1,
      "cost": 0,
      "damage": 0,
      "shield": 0,
      "heal": 0,
      "vfxId": "reptile_cast",
      "targetType": "self",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Banish"
      ],
      "description": "Initial: pick a Reptile Card from Discard Pile; otherwise, from Draw Pile. Put it on top of Draw Pile. Banish.",
      "cardInteraction": {
        "kind": "pick_to_top",
        "count": 1,
        "minSelect": 1,
        "maxSelect": 1,
        "filterClass": "Reptile"
      }
    },
    "stage2": {
      "id": "reptile-eyes-08",
      "name": "Scar",
      "axieClass": "Reptile",
      "partSlot": "Eyes",
      "artUrl": "/assets/axie-part-icon/reptile-eyes.png",
      "stage": 2,
      "cost": 0,
      "damage": 0,
      "shield": 0,
      "heal": 0,
      "vfxId": "reptile_cast",
      "targetType": "self",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Banish"
      ],
      "description": "★ Stage 2: Pick a Reptile Card from Draw Pile or Discard Pile. Put it on top of Draw Pile. Banish.",
      "drawCards": 1,
      "cardInteraction": {
        "kind": "pick_to_top",
        "count": 1,
        "minSelect": 1,
        "maxSelect": 1,
        "filterClass": "Reptile"
      }
    }
  },
  "reptile-eyes-10": {
    "stage1": {
      "id": "reptile-eyes-10",
      "name": "Topaz",
      "axieClass": "Reptile",
      "partSlot": "Eyes",
      "artUrl": "/assets/axie-part-icon/reptile-eyes.png",
      "stage": 1,
      "cost": 1,
      "damage": 65,
      "shield": 0,
      "heal": 0,
      "vfxId": "reptile_slash",
      "targetType": "enemy",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "+12 DMG for each of your Banished Cards. (Cap: 120 bonus DMG). Deal overkill DMG to front most enemy.",
      "banishScalePerCard": 12
    },
    "stage2": {
      "id": "reptile-eyes-10",
      "name": "Topaz",
      "axieClass": "Reptile",
      "partSlot": "Eyes",
      "artUrl": "/assets/axie-part-icon/reptile-eyes.png",
      "stage": 2,
      "cost": 1,
      "damage": 77,
      "shield": 0,
      "heal": 0,
      "vfxId": "reptile_slash",
      "targetType": "enemy",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "★ Stage 2: +15 DMG for each of your Banished Cards. (Cap: 120 bonus DMG). Deal overkill DMG to front most enemy.",
      "banishScalePerCard": 15
    }
  },
  "reptile-mouth-02": {
    "stage1": {
      "id": "reptile-mouth-02",
      "name": "Toothless Bite",
      "axieClass": "Reptile",
      "partSlot": "Mouth",
      "artUrl": "/assets/axie-part-cards/reptile-mouth-02.png",
      "stage": 1,
      "cost": 1,
      "damage": 55,
      "shield": 0,
      "heal": 0,
      "vfxId": "reptile_bite",
      "targetType": "enemy_backdoor",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Ambush"
      ],
      "description": "Ambush. Apply 3 Death Mark."
    },
    "stage2": {
      "id": "reptile-mouth-02",
      "name": "Toothless Bite",
      "axieClass": "Reptile",
      "partSlot": "Mouth",
      "artUrl": "/assets/axie-part-cards/reptile-mouth-02.png",
      "stage": 2,
      "cost": 1,
      "damage": 65,
      "shield": 0,
      "heal": 0,
      "vfxId": "reptile_bite",
      "targetType": "enemy_backdoor",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Ambush"
      ],
      "description": "★ Stage 2: Ambush. Apply 4 Death Mark and 2 Bleed.",
      "statusApply": {
        "id": "bleed",
        "name": "Bleed",
        "stacks": 2,
        "kind": "debuff",
        "target": "target"
      }
    }
  },
  "reptile-mouth-04": {
    "stage1": {
      "id": "reptile-mouth-04",
      "name": "Kotaro",
      "axieClass": "Reptile",
      "partSlot": "Mouth",
      "artUrl": "/assets/axie-part-cards/reptile-mouth-04.png",
      "stage": 1,
      "cost": 1,
      "damage": 55,
      "shield": 0,
      "heal": 0,
      "vfxId": "reptile_throw",
      "targetType": "enemy",
      "hits": 2,
      "hitTargetMode": "randomEnemy",
      "tags": [],
      "description": "Randomly deal 2 hits. Gain 1 Fragment per unique enemy hit.",
      "burstFragments": 1
    },
    "stage2": {
      "id": "reptile-mouth-04",
      "name": "Kotaro",
      "axieClass": "Reptile",
      "partSlot": "Mouth",
      "artUrl": "/assets/axie-part-cards/reptile-mouth-04.png",
      "stage": 2,
      "cost": 1,
      "damage": 65,
      "shield": 0,
      "heal": 0,
      "vfxId": "reptile_throw",
      "targetType": "enemy",
      "hits": 2,
      "hitTargetMode": "randomEnemy",
      "tags": [],
      "description": "★ Stage 2: Randomly deal 2 hits. Gain 1 Fragment per unique enemy hit. +15 DMG and 1 Fragment if hit at least 1 Death Marked Enemy.",
      "burstFragments": 1
    }
  },
  "reptile-mouth-08": {
    "stage1": {
      "id": "reptile-mouth-08",
      "name": "Razor Bite",
      "axieClass": "Reptile",
      "partSlot": "Mouth",
      "artUrl": "/assets/axie-part-cards/reptile-mouth-08.png",
      "stage": 1,
      "cost": 1,
      "damage": 55,
      "shield": 0,
      "heal": 0,
      "vfxId": "reptile_bite",
      "targetType": "enemy_backdoor",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Ambush"
      ],
      "description": "Ambush. Heal 50% of unblocked DMG as HP. On targets without Bleed, apply 6 Bleed.",
      "statusApply": {
        "id": "bleed",
        "name": "Bleed",
        "stacks": 4,
        "kind": "debuff",
        "target": "target"
      }
    },
    "stage2": {
      "id": "reptile-mouth-08",
      "name": "Razor Bite",
      "axieClass": "Reptile",
      "partSlot": "Mouth",
      "artUrl": "/assets/axie-part-cards/reptile-mouth-08.png",
      "stage": 2,
      "cost": 1,
      "damage": 65,
      "shield": 0,
      "heal": 0,
      "vfxId": "reptile_bite",
      "targetType": "enemy_backdoor",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Ambush"
      ],
      "description": "★ Stage 2: Ambush. Heal 50% of unblocked DMG as HP. On targets without Bleed, apply 6 Bleed; otherwise, create a Bloodstorm.",
      "statusApply": {
        "id": "bleed",
        "name": "Bleed",
        "stacks": 4,
        "kind": "debuff",
        "target": "target"
      }
    }
  },
  "reptile-mouth-10": {
    "stage1": {
      "id": "reptile-mouth-10",
      "name": "Tiny Turtle",
      "axieClass": "Reptile",
      "partSlot": "Mouth",
      "artUrl": "/assets/axie-part-cards/reptile-mouth-10.png",
      "stage": 1,
      "cost": 1,
      "damage": 55,
      "shield": 0,
      "heal": 0,
      "vfxId": "reptile_bite",
      "targetType": "enemy_backdoor",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "Target any Enemy. Initial: apply 3 Sleep to the target & to self.",
      "statusApply": {
        "id": "sleep",
        "name": "Sleep",
        "stacks": 3,
        "kind": "debuff",
        "target": "target"
      }
    },
    "stage2": {
      "id": "reptile-mouth-10",
      "name": "Tiny Turtle",
      "axieClass": "Reptile",
      "partSlot": "Mouth",
      "artUrl": "/assets/axie-part-cards/reptile-mouth-10.png",
      "stage": 2,
      "cost": 1,
      "damage": 65,
      "shield": 0,
      "heal": 0,
      "vfxId": "reptile_bite",
      "targetType": "enemy_backdoor",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "★ Stage 2: Target any Enemy. Initial: apply 3 Sleep to the target and 1 Sleep to self.",
      "statusApply": {
        "id": "sleep",
        "name": "Sleep",
        "stacks": 3,
        "kind": "debuff",
        "target": "target"
      }
    }
  },
  "reptile-ears-02": {
    "stage1": {
      "id": "reptile-ears-02",
      "name": "Pogona",
      "axieClass": "Reptile",
      "partSlot": "Ears",
      "artUrl": "/assets/axie-part-icon/reptile-ears.png",
      "stage": 1,
      "cost": 1,
      "damage": 55,
      "shield": 0,
      "heal": 0,
      "vfxId": "reptile_gore",
      "targetType": "enemy",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "Apply 2 Taunt to self. +2 Spike.",
      "statusApply": {
        "id": "spike",
        "name": "Spike",
        "stacks": 2,
        "kind": "buff",
        "target": "self"
      }
    },
    "stage2": {
      "id": "reptile-ears-02",
      "name": "Pogona",
      "axieClass": "Reptile",
      "partSlot": "Ears",
      "artUrl": "/assets/axie-part-icon/reptile-ears.png",
      "stage": 2,
      "cost": 1,
      "damage": 65,
      "shield": 0,
      "heal": 0,
      "vfxId": "reptile_gore",
      "targetType": "enemy",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "★ Stage 2: Apply 2 Taunt to self. +4 Spike.",
      "statusApply": {
        "id": "spike",
        "name": "Spike",
        "stacks": 4,
        "kind": "buff",
        "target": "self"
      }
    }
  },
  "reptile-ears-04": {
    "stage1": {
      "id": "reptile-ears-04",
      "name": "Friezard",
      "axieClass": "Reptile",
      "partSlot": "Ears",
      "artUrl": "/assets/axie-part-icon/reptile-ears.png",
      "stage": 1,
      "cost": 1,
      "damage": 0,
      "shield": 0,
      "heal": 55,
      "vfxId": "reptile_cast",
      "targetType": "ally",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "Target any ally. Apply 4 Doubt to enemies."
    },
    "stage2": {
      "id": "reptile-ears-04",
      "name": "Friezard",
      "axieClass": "Reptile",
      "partSlot": "Ears",
      "artUrl": "/assets/axie-part-icon/reptile-ears.png",
      "stage": 2,
      "cost": 1,
      "damage": 0,
      "shield": 0,
      "heal": 67,
      "vfxId": "reptile_cast",
      "targetType": "ally",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "★ Stage 2: Target any Ally or Enemy. Reverse Heal on Enemies. Apply 4 Doubt to enemies."
    }
  },
  "reptile-ears-06": {
    "stage1": {
      "id": "reptile-ears-06",
      "name": "Curved Spine",
      "axieClass": "Reptile",
      "partSlot": "Ears",
      "artUrl": "/assets/axie-part-icon/reptile-ears.png",
      "stage": 1,
      "cost": 1,
      "damage": 0,
      "shield": 45,
      "heal": 0,
      "vfxId": "reptile_cast",
      "targetType": "ally",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Secret"
      ],
      "description": "Target any ally. +1 Bulwark. Next time the target is attacked, apply 6 Bleed to the attacker.",
      "bulwarkGrant": 1,
      "statusApply": {
        "id": "bleed",
        "name": "Bleed",
        "stacks": 4,
        "kind": "debuff",
        "target": "target"
      },
      "secretEffect": {
        "name": "Curved Spine",
        "shieldOnHit": 38,
        "reflectDamage": 14
      }
    },
    "stage2": {
      "id": "reptile-ears-06",
      "name": "Curved Spine",
      "axieClass": "Reptile",
      "partSlot": "Ears",
      "artUrl": "/assets/axie-part-icon/reptile-ears.png",
      "stage": 2,
      "cost": 1,
      "damage": 0,
      "shield": 57,
      "heal": 0,
      "vfxId": "reptile_cast",
      "targetType": "ally",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Secret"
      ],
      "description": "★ Stage 2: Target any ally. +1 Bulwark. Next time the target is attacked, apply 1 Grievous Wound and 6 Bleed to the attacker.",
      "bulwarkGrant": 1,
      "statusApply": {
        "id": "bleed",
        "name": "Bleed",
        "stacks": 4,
        "kind": "debuff",
        "target": "target"
      },
      "secretEffect": {
        "name": "Curved Spine",
        "shieldOnHit": 50,
        "reflectDamage": 20
      }
    }
  },
  "reptile-ears-08": {
    "stage1": {
      "id": "reptile-ears-08",
      "name": "Small Frill",
      "axieClass": "Reptile",
      "partSlot": "Ears",
      "artUrl": "/assets/axie-part-icon/reptile-ears.png",
      "stage": 1,
      "cost": 1,
      "damage": 0,
      "shield": 0,
      "heal": 55,
      "vfxId": "reptile_cast",
      "targetType": "ally",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "Target any ally. Apply 3 Poison to enemies.",
      "statusApply": {
        "id": "poison",
        "name": "Poison",
        "stacks": 3,
        "kind": "debuff",
        "target": "target"
      }
    },
    "stage2": {
      "id": "reptile-ears-08",
      "name": "Small Frill",
      "axieClass": "Reptile",
      "partSlot": "Ears",
      "artUrl": "/assets/axie-part-icon/reptile-ears.png",
      "stage": 2,
      "cost": 1,
      "damage": 0,
      "shield": 0,
      "heal": 67,
      "vfxId": "reptile_cast",
      "targetType": "ally",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "★ Stage 2: Target any Ally or Enemy. Reverse Heal on Enemies. Apply 4 Poison to enemies.",
      "statusApply": {
        "id": "poison",
        "name": "Poison",
        "stacks": 4,
        "kind": "debuff",
        "target": "target"
      }
    }
  },
  "reptile-ears-10": {
    "stage1": {
      "id": "reptile-ears-10",
      "name": "Swirl",
      "axieClass": "Reptile",
      "partSlot": "Ears",
      "artUrl": "/assets/axie-part-icon/reptile-ears.png",
      "stage": 1,
      "cost": 1,
      "damage": 0,
      "shield": 65,
      "heal": 0,
      "vfxId": "reptile_cast",
      "targetType": "ally",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "Target any ally. +1 Bulwark. Heal HP equal to Shield Stat. Shuffle 1 Confused into Enemy Draw or Discard Pile.",
      "bulwarkGrant": 1,
      "addCurseToEnemy": true,
      "addCurseKind": "confused",
      "addCurseDest": "draw"
    },
    "stage2": {
      "id": "reptile-ears-10",
      "name": "Swirl",
      "axieClass": "Reptile",
      "partSlot": "Ears",
      "artUrl": "/assets/axie-part-icon/reptile-ears.png",
      "stage": 2,
      "cost": 1,
      "damage": 0,
      "shield": 77,
      "heal": 0,
      "vfxId": "reptile_cast",
      "targetType": "ally",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "★ Stage 2: Target any ally. +1 Bulwark. Heal HP equal to Shield Stat. Shuffle 1 Confused into Enemy Draw Pile.",
      "bulwarkGrant": 1,
      "addCurseToEnemy": true,
      "addCurseKind": "confused",
      "addCurseDest": "draw"
    }
  },
  "reptile-ears-12": {
    "stage1": {
      "id": "reptile-ears-12",
      "name": "Sidebarb",
      "axieClass": "Reptile",
      "partSlot": "Ears",
      "artUrl": "/assets/axie-part-icon/reptile-ears.png",
      "stage": 1,
      "cost": 1,
      "damage": 55,
      "shield": 0,
      "heal": 0,
      "vfxId": "reptile_projectile",
      "targetType": "enemy_backdoor",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "Target any Enemy. Apply 4 Poison. Consume 1 Spike to deal Pure DMG & +4 Poison.",
      "statusApply": {
        "id": "poison",
        "name": "Poison",
        "stacks": 4,
        "kind": "debuff",
        "target": "target"
      }
    },
    "stage2": {
      "id": "reptile-ears-12",
      "name": "Sidebarb",
      "axieClass": "Reptile",
      "partSlot": "Ears",
      "artUrl": "/assets/axie-part-icon/reptile-ears.png",
      "stage": 2,
      "cost": 1,
      "damage": 65,
      "shield": 0,
      "heal": 0,
      "vfxId": "reptile_projectile",
      "targetType": "enemy_backdoor",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "★ Stage 2: Target any Enemy. Apply 5 Poison. Consume 1 Spike to deal Pure DMG and +5 Poison.",
      "statusApply": {
        "id": "poison",
        "name": "Poison",
        "stacks": 4,
        "kind": "debuff",
        "target": "target"
      }
    }
  },
  "reptile-back-02": {
    "stage1": {
      "id": "reptile-back-02",
      "name": "Bone Sail",
      "axieClass": "Reptile",
      "partSlot": "Back",
      "artUrl": "/assets/axie-part-cards/reptile-back-02.png",
      "stage": 1,
      "cost": 1,
      "damage": 0,
      "shield": 45,
      "heal": 0,
      "vfxId": "reptile_cast",
      "targetType": "ally",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Secret"
      ],
      "description": "Target any ally. +1 Bulwark. Next turn, if the target would receive a Debuff, that Debuff is applied to the source instead.",
      "bulwarkGrant": 1,
      "secretEffect": {
        "name": "Bone Sail",
        "shieldOnHit": 38,
        "reflectDamage": 14
      }
    },
    "stage2": {
      "id": "reptile-back-02",
      "name": "Bone Sail",
      "axieClass": "Reptile",
      "partSlot": "Back",
      "artUrl": "/assets/axie-part-cards/reptile-back-02.png",
      "stage": 2,
      "cost": 1,
      "damage": 0,
      "shield": 57,
      "heal": 0,
      "vfxId": "reptile_cast",
      "targetType": "ally",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Secret"
      ],
      "description": "★ Stage 2: Target any ally. +1 Bulwark. Next 3 turns, If the target would receive a Debuff, that Debuff is applied to the source instead.",
      "bulwarkGrant": 1,
      "secretEffect": {
        "name": "Bone Sail",
        "shieldOnHit": 50,
        "reflectDamage": 20
      }
    }
  },
  "reptile-back-04": {
    "stage1": {
      "id": "reptile-back-04",
      "name": "Tri Spikes",
      "axieClass": "Reptile",
      "partSlot": "Back",
      "artUrl": "/assets/axie-part-cards/reptile-back-04.png",
      "stage": 1,
      "cost": 1,
      "damage": 55,
      "shield": 0,
      "heal": 0,
      "vfxId": "reptile_throw",
      "targetType": "enemy",
      "hits": 3,
      "hitTargetMode": "randomEnemy",
      "tags": [],
      "description": "Randomly deal 3 hits. +1 DMG per Spike / Bloodspike on this Axie. (cap: +125 DMG)",
      "statusApply": {
        "id": "spike",
        "name": "Spike",
        "stacks": 1,
        "kind": "buff",
        "target": "self"
      }
    },
    "stage2": {
      "id": "reptile-back-04",
      "name": "Tri Spikes",
      "axieClass": "Reptile",
      "partSlot": "Back",
      "artUrl": "/assets/axie-part-cards/reptile-back-04.png",
      "stage": 2,
      "cost": 1,
      "damage": 65,
      "shield": 0,
      "heal": 0,
      "vfxId": "reptile_throw",
      "targetType": "enemy",
      "hits": 3,
      "hitTargetMode": "randomEnemy",
      "tags": [
        "Retain"
      ],
      "description": "★ Stage 2: Retain. Randomly deal 3 hits. +1.2 DMG per Spike / Bloodspike on this Axie. (cap: +125 DMG)",
      "statusApply": {
        "id": "spike",
        "name": "Spike",
        "stacks": 1,
        "kind": "buff",
        "target": "self"
      }
    }
  },
  "reptile-back-06": {
    "stage1": {
      "id": "reptile-back-06",
      "name": "Green Thorns",
      "axieClass": "Reptile",
      "partSlot": "Back",
      "artUrl": "/assets/axie-part-cards/reptile-back-06.png",
      "stage": 1,
      "cost": 1,
      "damage": 0,
      "shield": 0,
      "heal": 55,
      "vfxId": "reptile_cast",
      "targetType": "ally",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "Target any ally. Apply 2 Poison to a random enemy 5 times.",
      "statusApply": {
        "id": "poison",
        "name": "Poison",
        "stacks": 2,
        "kind": "debuff",
        "target": "target"
      }
    },
    "stage2": {
      "id": "reptile-back-06",
      "name": "Green Thorns",
      "axieClass": "Reptile",
      "partSlot": "Back",
      "artUrl": "/assets/axie-part-cards/reptile-back-06.png",
      "stage": 2,
      "cost": 1,
      "damage": 0,
      "shield": 0,
      "heal": 67,
      "vfxId": "reptile_cast",
      "targetType": "ally",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "★ Stage 2: Target any Ally or Enemy. Reverse Heal. Apply 2 Poison to a random enemy 6 times.",
      "statusApply": {
        "id": "poison",
        "name": "Poison",
        "stacks": 2,
        "kind": "debuff",
        "target": "target"
      }
    }
  },
  "reptile-back-08": {
    "stage1": {
      "id": "reptile-back-08",
      "name": "Indian Star",
      "axieClass": "Reptile",
      "partSlot": "Back",
      "artUrl": "/assets/axie-part-cards/reptile-back-08.png",
      "stage": 1,
      "cost": 1,
      "damage": 0,
      "shield": 45,
      "heal": 0,
      "vfxId": "reptile_cast",
      "targetType": "ally",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Secret"
      ],
      "description": "Target any ally. Limit 1: Next turn, the target Reflects 50% of Shield lost when hit. This Card gets +15% Reflect when played. (Cap: 100% Reflect). +1 Bulwark.",
      "bulwarkGrant": 1,
      "secretEffect": {
        "name": "Indian Star",
        "shieldOnHit": 38,
        "reflectDamage": 14
      }
    },
    "stage2": {
      "id": "reptile-back-08",
      "name": "Indian Star",
      "axieClass": "Reptile",
      "partSlot": "Back",
      "artUrl": "/assets/axie-part-cards/reptile-back-08.png",
      "stage": 2,
      "cost": 1,
      "damage": 0,
      "shield": 57,
      "heal": 0,
      "vfxId": "reptile_cast",
      "targetType": "ally",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Secret"
      ],
      "description": "★ Stage 2: Target any ally. Limit 1: Next turn, the target Reflects 50% of Shield lost when hit. This Card gets +15% Reflect when played. (Cap: 100% Reflect). +1 Bulwark.",
      "bulwarkGrant": 1,
      "secretEffect": {
        "name": "Indian Star",
        "shieldOnHit": 50,
        "reflectDamage": 20
      }
    }
  },
  "reptile-back-10": {
    "stage1": {
      "id": "reptile-back-10",
      "name": "Red Ear",
      "axieClass": "Reptile",
      "partSlot": "Back",
      "artUrl": "/assets/axie-part-cards/reptile-back-10.png",
      "stage": 1,
      "cost": 1,
      "damage": 0,
      "shield": 45,
      "heal": 0,
      "vfxId": "reptile_cast",
      "targetType": "ally",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Secret"
      ],
      "description": "Shield allies. Next time the Enemy uses Keep, gain 2 Fragment. If not Initial, -1 Bulwark.",
      "secretEffect": {
        "name": "Red Ear",
        "shieldOnHit": 38,
        "reflectDamage": 14
      },
      "burstFragments": 2
    },
    "stage2": {
      "id": "reptile-back-10",
      "name": "Red Ear",
      "axieClass": "Reptile",
      "partSlot": "Back",
      "artUrl": "/assets/axie-part-cards/reptile-back-10.png",
      "stage": 2,
      "cost": 1,
      "damage": 0,
      "shield": 57,
      "heal": 0,
      "vfxId": "reptile_cast",
      "targetType": "ally",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Secret"
      ],
      "description": "★ Stage 2: Shield allies. Next time the Enemy uses Keep, gain 2 Fragment.",
      "secretEffect": {
        "name": "Red Ear",
        "shieldOnHit": 50,
        "reflectDamage": 20
      },
      "burstFragments": 2
    }
  },
  "reptile-back-12": {
    "stage1": {
      "id": "reptile-back-12",
      "name": "Croc",
      "axieClass": "Reptile",
      "partSlot": "Back",
      "artUrl": "/assets/axie-part-cards/reptile-back-12.png",
      "stage": 1,
      "cost": 1,
      "damage": 0,
      "shield": 45,
      "heal": 0,
      "vfxId": "reptile_cast",
      "targetType": "ally",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Secret"
      ],
      "description": "Target any ally. +1 Bulwark. Next time an enemy uses a Skill or Secret Card, apply 6 Bleed.",
      "bulwarkGrant": 1,
      "statusApply": {
        "id": "bleed",
        "name": "Bleed",
        "stacks": 4,
        "kind": "debuff",
        "target": "target"
      },
      "secretEffect": {
        "name": "Croc",
        "shieldOnHit": 38,
        "reflectDamage": 14
      }
    },
    "stage2": {
      "id": "reptile-back-12",
      "name": "Croc",
      "axieClass": "Reptile",
      "partSlot": "Back",
      "artUrl": "/assets/axie-part-cards/reptile-back-12.png",
      "stage": 2,
      "cost": 1,
      "damage": 0,
      "shield": 57,
      "heal": 0,
      "vfxId": "reptile_cast",
      "targetType": "ally",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Secret"
      ],
      "description": "★ Stage 2: Target any ally. +1 Bulwark. Next time an enemy uses a Skill or Secret Card, apply 1 Grievous Wound and 6 Bleed.",
      "bulwarkGrant": 1,
      "statusApply": {
        "id": "bleed",
        "name": "Bleed",
        "stacks": 4,
        "kind": "debuff",
        "target": "target"
      },
      "secretEffect": {
        "name": "Croc",
        "shieldOnHit": 50,
        "reflectDamage": 20
      }
    }
  },
  "reptile-tail-02": {
    "stage1": {
      "id": "reptile-tail-02",
      "name": "Wall Gecko",
      "axieClass": "Reptile",
      "partSlot": "Tail",
      "artUrl": "/assets/axie-part-cards/reptile-tail-02.png",
      "stage": 1,
      "cost": 1,
      "damage": 65,
      "shield": 0,
      "heal": 0,
      "vfxId": "reptile_cast",
      "targetType": "enemy",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "Attack self. Apply 2 Taunt to self. On your next turn, this Axie heals 50% of HP lost by Enemy Attacks in the last turn.",
      "statusApply": {
        "id": "taunt",
        "name": "Taunt",
        "stacks": 2,
        "kind": "buff",
        "target": "self"
      }
    },
    "stage2": {
      "id": "reptile-tail-02",
      "name": "Wall Gecko",
      "axieClass": "Reptile",
      "partSlot": "Tail",
      "artUrl": "/assets/axie-part-cards/reptile-tail-02.png",
      "stage": 2,
      "cost": 1,
      "damage": 77,
      "shield": 0,
      "heal": 0,
      "vfxId": "reptile_cast",
      "targetType": "enemy",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "★ Stage 2: Attack self. Apply 2 Taunt to self. On your next turn, this Axie heals 60% of its HP lost by Enemy Attacks in the last turn, other allies also heal 15%.",
      "statusApply": {
        "id": "taunt",
        "name": "Taunt",
        "stacks": 2,
        "kind": "buff",
        "target": "self"
      }
    }
  },
  "reptile-tail-04": {
    "stage1": {
      "id": "reptile-tail-04",
      "name": "Iguana",
      "axieClass": "Reptile",
      "partSlot": "Tail",
      "artUrl": "/assets/axie-part-cards/reptile-tail-04.png",
      "stage": 1,
      "cost": 1,
      "damage": 55,
      "shield": 0,
      "heal": 0,
      "vfxId": "reptile_slash",
      "targetType": "enemy_backdoor",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "Target any enemy. Apply 3 Doubt & 1 Grievous Wound",
      "statusApply": {
        "id": "heal_block",
        "name": "Heal Block",
        "stacks": 1,
        "kind": "debuff",
        "target": "target"
      }
    },
    "stage2": {
      "id": "reptile-tail-04",
      "name": "Iguana",
      "axieClass": "Reptile",
      "partSlot": "Tail",
      "artUrl": "/assets/axie-part-cards/reptile-tail-04.png",
      "stage": 2,
      "cost": 1,
      "damage": 65,
      "shield": 0,
      "heal": 0,
      "vfxId": "reptile_slash",
      "targetType": "enemy_backdoor",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "★ Stage 2: Target any enemy. Apply 3 Doubt and 1 Grievous Wound. On target > 8 Bleed, apply 1 Grievous Wound.",
      "statusApply": {
        "id": "bleed",
        "name": "Bleed",
        "stacks": 4,
        "kind": "debuff",
        "target": "target"
      }
    }
  },
  "reptile-tail-06": {
    "stage1": {
      "id": "reptile-tail-06",
      "name": "Tiny Dino",
      "axieClass": "Reptile",
      "partSlot": "Tail",
      "artUrl": "/assets/axie-part-cards/reptile-tail-06.png",
      "stage": 1,
      "cost": 1,
      "damage": 65,
      "shield": 0,
      "heal": 0,
      "vfxId": "reptile_smash",
      "targetType": "enemy",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Retain"
      ],
      "description": "Retain. This Card gets +20 ATK per turn Retained. (Cap: +60 ATK)"
    },
    "stage2": {
      "id": "reptile-tail-06",
      "name": "Tiny Dino",
      "axieClass": "Reptile",
      "partSlot": "Tail",
      "artUrl": "/assets/axie-part-cards/reptile-tail-06.png",
      "stage": 2,
      "cost": 1,
      "damage": 77,
      "shield": 0,
      "heal": 0,
      "vfxId": "reptile_smash",
      "targetType": "enemy",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Innate",
        "Retain"
      ],
      "description": "★ Stage 2: Innate. Retain. This Card gets +20 ATK per turn Retained. (Cap: +60 ATK)"
    }
  },
  "reptile-tail-08": {
    "stage1": {
      "id": "reptile-tail-08",
      "name": "Snake Jar",
      "axieClass": "Reptile",
      "partSlot": "Tail",
      "artUrl": "/assets/axie-part-cards/reptile-tail-08.png",
      "stage": 1,
      "cost": 1,
      "damage": 0,
      "shield": 65,
      "heal": 0,
      "vfxId": "reptile_cast",
      "targetType": "ally",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "Target any allied Axie. +1 Bulwark. Initial: Apply Snake Jar equal to Base Shield; otherwise, 0.75x Base Shield.",
      "bulwarkGrant": 1
    },
    "stage2": {
      "id": "reptile-tail-08",
      "name": "Snake Jar",
      "axieClass": "Reptile",
      "partSlot": "Tail",
      "artUrl": "/assets/axie-part-cards/reptile-tail-08.png",
      "stage": 2,
      "cost": 1,
      "damage": 0,
      "shield": 77,
      "heal": 0,
      "vfxId": "reptile_cast",
      "targetType": "ally",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "★ Stage 2: Target any allied Axie. +1 Bulwark. Initial: Apply Snake Jar equal to Base Shield; otherwise, 0.75x Base Shield.",
      "bulwarkGrant": 1
    }
  },
  "reptile-tail-10": {
    "stage1": {
      "id": "reptile-tail-10",
      "name": "Gila",
      "axieClass": "Reptile",
      "partSlot": "Tail",
      "artUrl": "/assets/axie-part-cards/reptile-tail-10.png",
      "stage": 1,
      "cost": 2,
      "damage": 85,
      "shield": 0,
      "heal": 0,
      "vfxId": "reptile_smash",
      "targetType": "all_enemies",
      "hits": 1,
      "hitTargetMode": "aoeAllEnemies",
      "tags": [],
      "description": "Attack all enemies. +3 DMG per Poison stack on the targets (cap: +75 DMG)",
      "statusApply": {
        "id": "poison",
        "name": "Poison",
        "stacks": 1,
        "kind": "debuff",
        "target": "target"
      }
    },
    "stage2": {
      "id": "reptile-tail-10",
      "name": "Gila",
      "axieClass": "Reptile",
      "partSlot": "Tail",
      "artUrl": "/assets/axie-part-cards/reptile-tail-10.png",
      "stage": 2,
      "cost": 2,
      "damage": 100,
      "shield": 0,
      "heal": 0,
      "vfxId": "reptile_smash",
      "targetType": "all_enemies",
      "hits": 1,
      "hitTargetMode": "aoeAllEnemies",
      "tags": [],
      "description": "★ Stage 2: Attack all enemies. +3 DMG per Poison stack on the targets (cap: +75 DMG)",
      "statusApply": {
        "id": "poison",
        "name": "Poison",
        "stacks": 1,
        "kind": "debuff",
        "target": "target"
      }
    }
  },
  "reptile-tail-12": {
    "stage1": {
      "id": "reptile-tail-12",
      "name": "Grass Snake",
      "axieClass": "Reptile",
      "partSlot": "Tail",
      "artUrl": "/assets/axie-part-cards/reptile-tail-12.png",
      "stage": 1,
      "cost": 1,
      "damage": 55,
      "shield": 0,
      "heal": 0,
      "vfxId": "reptile_cast",
      "targetType": "enemy_backdoor",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "Target any Enemy. Limit 1: Increase Poison on the target by 50%.",
      "statusApply": {
        "id": "poison",
        "name": "Poison",
        "stacks": 1,
        "kind": "debuff",
        "target": "target"
      }
    },
    "stage2": {
      "id": "reptile-tail-12",
      "name": "Grass Snake",
      "axieClass": "Reptile",
      "partSlot": "Tail",
      "artUrl": "/assets/axie-part-cards/reptile-tail-12.png",
      "stage": 2,
      "cost": 1,
      "damage": 65,
      "shield": 0,
      "heal": 0,
      "vfxId": "reptile_cast",
      "targetType": "enemy_backdoor",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "★ Stage 2: Target any Enemy. Limit 1: Increase Poison on the target by 75%.",
      "statusApply": {
        "id": "poison",
        "name": "Poison",
        "stacks": 1,
        "kind": "debuff",
        "target": "target"
      }
    }
  },
  "reptile-horn-02": {
    "stage1": {
      "id": "reptile-horn-02",
      "name": "Unko",
      "axieClass": "Reptile",
      "partSlot": "Horn",
      "artUrl": "/assets/axie-part-cards/reptile-horn-02.png",
      "stage": 1,
      "cost": 1,
      "damage": 0,
      "shield": 65,
      "heal": 0,
      "vfxId": "reptile_throw",
      "targetType": "ally",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "Target any ally. +1 Bulwark. Deal DMG equal to Shield Stat to the closest enemy. Add 1 Goo to Enemy Discard Pile.",
      "bulwarkGrant": 1,
      "addCurseToEnemy": true,
      "addCurseKind": "goo",
      "addCurseDest": "discard"
    },
    "stage2": {
      "id": "reptile-horn-02",
      "name": "Unko",
      "axieClass": "Reptile",
      "partSlot": "Horn",
      "artUrl": "/assets/axie-part-cards/reptile-horn-02.png",
      "stage": 2,
      "cost": 1,
      "damage": 0,
      "shield": 77,
      "heal": 0,
      "vfxId": "reptile_throw",
      "targetType": "ally",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "★ Stage 2: Target any ally. +1 Bulwark. Deal DMG equal to 1.25x Shield Stat to the closest enemy. Add 1 Goo to Enemy Discard Pile.",
      "bulwarkGrant": 1,
      "addCurseToEnemy": true,
      "addCurseKind": "goo",
      "addCurseDest": "discard"
    }
  },
  "reptile-horn-04": {
    "stage1": {
      "id": "reptile-horn-04",
      "name": "Scaly Spear",
      "axieClass": "Reptile",
      "partSlot": "Horn",
      "artUrl": "/assets/axie-part-cards/reptile-horn-04.png",
      "stage": 1,
      "cost": 1,
      "damage": 55,
      "shield": 0,
      "heal": 0,
      "vfxId": "reptile_gore",
      "targetType": "enemy",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Spear"
      ],
      "description": "+1 Spike. +1 Spike per other Spear card in your Deck to allied Spear card owners.",
      "statusApply": {
        "id": "spike",
        "name": "Spike",
        "stacks": 1,
        "kind": "buff",
        "target": "self"
      }
    },
    "stage2": {
      "id": "reptile-horn-04",
      "name": "Scaly Spear",
      "axieClass": "Reptile",
      "partSlot": "Horn",
      "artUrl": "/assets/axie-part-cards/reptile-horn-04.png",
      "stage": 2,
      "cost": 1,
      "damage": 65,
      "shield": 0,
      "heal": 0,
      "vfxId": "reptile_gore",
      "targetType": "enemy",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Spear"
      ],
      "description": "★ Stage 2: +1 Spike per Spear card in your Deck to allied Spear card owners.",
      "statusApply": {
        "id": "spike",
        "name": "Spike",
        "stacks": 1,
        "kind": "buff",
        "target": "self"
      }
    }
  },
  "reptile-horn-06": {
    "stage1": {
      "id": "reptile-horn-06",
      "name": "Cerastes",
      "axieClass": "Reptile",
      "partSlot": "Horn",
      "artUrl": "/assets/axie-part-cards/reptile-horn-06.png",
      "stage": 1,
      "cost": 1,
      "damage": 0,
      "shield": 45,
      "heal": 0,
      "vfxId": "reptile_cast",
      "targetType": "ally",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Secret"
      ],
      "description": "Target any ally. +1 Bulwark. Next turn, apply 1 Guard. When Guard triggers, apply 1 Poison & 1 Bleed to the attacker per 15 Shield lost.",
      "bulwarkGrant": 1,
      "statusApply": {
        "id": "bleed",
        "name": "Bleed",
        "stacks": 1,
        "kind": "debuff",
        "target": "target"
      },
      "secretEffect": {
        "name": "Cerastes",
        "shieldOnHit": 38,
        "reflectDamage": 14
      }
    },
    "stage2": {
      "id": "reptile-horn-06",
      "name": "Cerastes",
      "axieClass": "Reptile",
      "partSlot": "Horn",
      "artUrl": "/assets/axie-part-cards/reptile-horn-06.png",
      "stage": 2,
      "cost": 1,
      "damage": 0,
      "shield": 57,
      "heal": 0,
      "vfxId": "reptile_cast",
      "targetType": "ally",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Secret"
      ],
      "description": "★ Stage 2: Target any ally. +1 Bulwark. Next turn, apply 1 Guard. When Guard triggers, apply 1 Poison & 1 Bleed to the attacker per 12 Shield lost.",
      "bulwarkGrant": 1,
      "statusApply": {
        "id": "bleed",
        "name": "Bleed",
        "stacks": 1,
        "kind": "debuff",
        "target": "target"
      },
      "secretEffect": {
        "name": "Cerastes",
        "shieldOnHit": 50,
        "reflectDamage": 20
      }
    }
  },
  "reptile-horn-08": {
    "stage1": {
      "id": "reptile-horn-08",
      "name": "Scaly Spoon",
      "axieClass": "Reptile",
      "partSlot": "Horn",
      "artUrl": "/assets/axie-part-cards/reptile-horn-08.png",
      "stage": 1,
      "cost": 1,
      "damage": 0,
      "shield": 45,
      "heal": 0,
      "vfxId": "reptile_cast",
      "targetType": "ally",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Secret"
      ],
      "description": "Target any ally. +1 Bulwark. Next turn, if the target's Shield is broken, Dispel: 6 the attacker.",
      "bulwarkGrant": 1,
      "secretEffect": {
        "name": "Scaly Spoon",
        "shieldOnHit": 38,
        "reflectDamage": 14
      },
      "dispelStacks": 6
    },
    "stage2": {
      "id": "reptile-horn-08",
      "name": "Scaly Spoon",
      "axieClass": "Reptile",
      "partSlot": "Horn",
      "artUrl": "/assets/axie-part-cards/reptile-horn-08.png",
      "stage": 2,
      "cost": 1,
      "damage": 0,
      "shield": 57,
      "heal": 0,
      "vfxId": "reptile_cast",
      "targetType": "ally",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Secret"
      ],
      "description": "★ Stage 2: Target any ally. +1 Bulwark. Next turn, if the target's Shield is broken, Cleanse: 4 and Dispel: 6 the attacker.",
      "bulwarkGrant": 1,
      "secretEffect": {
        "name": "Scaly Spoon",
        "shieldOnHit": 50,
        "reflectDamage": 20
      },
      "cleanse": 1,
      "dispelStacks": 6
    }
  },
  "reptile-horn-10": {
    "stage1": {
      "id": "reptile-horn-10",
      "name": "Incisor",
      "axieClass": "Reptile",
      "partSlot": "Horn",
      "artUrl": "/assets/axie-part-cards/reptile-horn-10.png",
      "stage": 1,
      "cost": 1,
      "damage": 55,
      "shield": 0,
      "heal": 0,
      "vfxId": "reptile_slash",
      "targetType": "enemy_backdoor",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "Target any enemy or ally. +30 DMG on enemies; +4 Spike on allies.",
      "statusApply": {
        "id": "spike",
        "name": "Spike",
        "stacks": 4,
        "kind": "buff",
        "target": "self"
      }
    },
    "stage2": {
      "id": "reptile-horn-10",
      "name": "Incisor",
      "axieClass": "Reptile",
      "partSlot": "Horn",
      "artUrl": "/assets/axie-part-cards/reptile-horn-10.png",
      "stage": 2,
      "cost": 1,
      "damage": 65,
      "shield": 0,
      "heal": 0,
      "vfxId": "reptile_slash",
      "targetType": "enemy_backdoor",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "★ Stage 2: Target any enemy or ally. +30 DMG on enemies. Apply 4 Spike and shield equal to 1.5x DMG dealt on ally (cap: 250).",
      "statusApply": {
        "id": "spike",
        "name": "Spike",
        "stacks": 4,
        "kind": "buff",
        "target": "self"
      }
    }
  },
  "reptile-horn-12": {
    "stage1": {
      "id": "reptile-horn-12",
      "name": "Bumpy",
      "axieClass": "Reptile",
      "partSlot": "Horn",
      "artUrl": "/assets/axie-part-cards/reptile-horn-12.png",
      "stage": 1,
      "cost": 1,
      "damage": 0,
      "shield": 0,
      "heal": 0,
      "vfxId": "reptile_cast",
      "targetType": "self",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Power",
        "Innate"
      ],
      "description": "Innate. Target any ally. Whenever you play a card, this Axie +8 Shield. Can't stack. Exile.",
      "powerEffect": {
        "id": "pow-reptile-horn-12",
        "name": "Bumpy",
        "bonusDamage": 10
      }
    },
    "stage2": {
      "id": "reptile-horn-12",
      "name": "Bumpy",
      "axieClass": "Reptile",
      "partSlot": "Horn",
      "artUrl": "/assets/axie-part-cards/reptile-horn-12.png",
      "stage": 2,
      "cost": 1,
      "damage": 0,
      "shield": 0,
      "heal": 0,
      "vfxId": "reptile_cast",
      "targetType": "self",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Power",
        "Innate"
      ],
      "description": "★ Stage 2: Innate. Target any ally. Whenever you play a card, this Axie gains 12 Shield. Can't stack. Exile.",
      "powerEffect": {
        "id": "pow-reptile-horn-12",
        "name": "Bumpy",
        "bonusDamage": 16
      }
    }
  },
  "plant-tail-02": {
    "stage1": {
      "id": "plant-tail-02",
      "name": "Carrot",
      "axieClass": "Plant",
      "partSlot": "Tail",
      "artUrl": "/assets/axie-part-cards/plant-tail-02.png",
      "stage": 1,
      "cost": 1,
      "damage": 65,
      "shield": 0,
      "heal": 0,
      "vfxId": "plant_smash",
      "targetType": "enemy",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "+1 Fragment. Whenever healed ≥ 8 HP by an ally, Carrot gets +6 ATK. (Cap: 90 bonus ATK).",
      "burstFragments": 1
    },
    "stage2": {
      "id": "plant-tail-02",
      "name": "Carrot",
      "axieClass": "Plant",
      "partSlot": "Tail",
      "artUrl": "/assets/axie-part-cards/plant-tail-02.png",
      "stage": 2,
      "cost": 1,
      "damage": 77,
      "shield": 0,
      "heal": 0,
      "vfxId": "plant_smash",
      "targetType": "enemy",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "★ Stage 2: +1 Fragment. Whenever healed >= 8 HP by an ally, Carrot gets +12 ATK. (Cap: 120 bonus ATK).",
      "burstFragments": 1
    }
  },
  "plant-tail-04": {
    "stage1": {
      "id": "plant-tail-04",
      "name": "Cattail",
      "axieClass": "Plant",
      "partSlot": "Tail",
      "artUrl": "/assets/axie-part-cards/plant-tail-04.png",
      "stage": 1,
      "cost": 1,
      "damage": 0,
      "shield": 0,
      "heal": 55,
      "vfxId": "plant_slash",
      "targetType": "ally",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "Next turn, apply 3 Taunt to self.",
      "statusApply": {
        "id": "taunt",
        "name": "Taunt",
        "stacks": 3,
        "kind": "buff",
        "target": "target"
      }
    },
    "stage2": {
      "id": "plant-tail-04",
      "name": "Cattail",
      "axieClass": "Plant",
      "partSlot": "Tail",
      "artUrl": "/assets/axie-part-cards/plant-tail-04.png",
      "stage": 2,
      "cost": 1,
      "damage": 0,
      "shield": 0,
      "heal": 67,
      "vfxId": "plant_slash",
      "targetType": "ally",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "★ Stage 2: Target any ally. Next turn, apply 3 Taunt to self.",
      "statusApply": {
        "id": "taunt",
        "name": "Taunt",
        "stacks": 3,
        "kind": "buff",
        "target": "target"
      }
    }
  },
  "plant-tail-06": {
    "stage1": {
      "id": "plant-tail-06",
      "name": "Hatsune",
      "axieClass": "Plant",
      "partSlot": "Tail",
      "artUrl": "/assets/axie-part-cards/plant-tail-06.png",
      "stage": 1,
      "cost": 1,
      "damage": 0,
      "shield": 45,
      "heal": 0,
      "vfxId": "plant_cast",
      "targetType": "ally",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Secret"
      ],
      "description": "Target any ally. +1 Bulwark. Next turn, when an allied Axie, other than the target, is attacked, apply 1 Taunt to the target.",
      "bulwarkGrant": 1,
      "statusApply": {
        "id": "taunt",
        "name": "Taunt",
        "stacks": 1,
        "kind": "buff",
        "target": "target"
      },
      "secretEffect": {
        "name": "Hatsune",
        "shieldOnHit": 38,
        "reflectDamage": 14
      }
    },
    "stage2": {
      "id": "plant-tail-06",
      "name": "Hatsune",
      "axieClass": "Plant",
      "partSlot": "Tail",
      "artUrl": "/assets/axie-part-cards/plant-tail-06.png",
      "stage": 2,
      "cost": 1,
      "damage": 0,
      "shield": 57,
      "heal": 0,
      "vfxId": "plant_cast",
      "targetType": "ally",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Secret"
      ],
      "description": "★ Stage 2: Target any ally. +1 Bulwark. Next 3 turns, When an allied Axie, other than the target, is attacked, apply 1 Taunt to the target and Purify: 1.",
      "bulwarkGrant": 1,
      "statusApply": {
        "id": "taunt",
        "name": "Taunt",
        "stacks": 1,
        "kind": "buff",
        "target": "target"
      },
      "secretEffect": {
        "name": "Hatsune",
        "shieldOnHit": 50,
        "reflectDamage": 20
      }
    }
  },
  "plant-tail-08": {
    "stage1": {
      "id": "plant-tail-08",
      "name": "Yam",
      "axieClass": "Plant",
      "partSlot": "Tail",
      "artUrl": "/assets/axie-part-cards/plant-tail-08.png",
      "stage": 1,
      "cost": 1,
      "damage": 45,
      "shield": 0,
      "heal": 0,
      "vfxId": "plant_cast",
      "targetType": "all_enemies",
      "hits": 1,
      "hitTargetMode": "aoeAllEnemies",
      "tags": [],
      "description": "Attack all enemies. Apply 3 Poison.",
      "statusApply": {
        "id": "poison",
        "name": "Poison",
        "stacks": 3,
        "kind": "debuff",
        "target": "target"
      }
    },
    "stage2": {
      "id": "plant-tail-08",
      "name": "Yam",
      "axieClass": "Plant",
      "partSlot": "Tail",
      "artUrl": "/assets/axie-part-cards/plant-tail-08.png",
      "stage": 2,
      "cost": 1,
      "damage": 55,
      "shield": 0,
      "heal": 0,
      "vfxId": "plant_cast",
      "targetType": "all_enemies",
      "hits": 1,
      "hitTargetMode": "aoeAllEnemies",
      "tags": [],
      "description": "★ Stage 2: Attack all enemies. Apply 4 Poison.",
      "statusApply": {
        "id": "poison",
        "name": "Poison",
        "stacks": 4,
        "kind": "debuff",
        "target": "target"
      }
    }
  },
  "plant-tail-10": {
    "stage1": {
      "id": "plant-tail-10",
      "name": "Potato Leaf",
      "axieClass": "Plant",
      "partSlot": "Tail",
      "artUrl": "/assets/axie-part-cards/plant-tail-10.png",
      "stage": 1,
      "cost": 1,
      "damage": 0,
      "shield": 45,
      "heal": 0,
      "vfxId": "plant_smash",
      "targetType": "ally",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Secret"
      ],
      "description": "Target any ally. +1 Bulwark. Next turn, if the target is attacked, apply 3 Sleep to the attacker.",
      "bulwarkGrant": 1,
      "statusApply": {
        "id": "sleep",
        "name": "Sleep",
        "stacks": 3,
        "kind": "debuff",
        "target": "target"
      },
      "secretEffect": {
        "name": "Potato Leaf",
        "shieldOnHit": 38,
        "reflectDamage": 14
      }
    },
    "stage2": {
      "id": "plant-tail-10",
      "name": "Potato Leaf",
      "axieClass": "Plant",
      "partSlot": "Tail",
      "artUrl": "/assets/axie-part-cards/plant-tail-10.png",
      "stage": 2,
      "cost": 1,
      "damage": 0,
      "shield": 57,
      "heal": 0,
      "vfxId": "plant_smash",
      "targetType": "ally",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Secret"
      ],
      "description": "★ Stage 2: Target any ally. +1 Bulwark. Next turn, if the target is attacked, apply 4 Sleep to the attacker.",
      "bulwarkGrant": 1,
      "statusApply": {
        "id": "sleep",
        "name": "Sleep",
        "stacks": 4,
        "kind": "debuff",
        "target": "target"
      },
      "secretEffect": {
        "name": "Potato Leaf",
        "shieldOnHit": 50,
        "reflectDamage": 20
      }
    }
  },
  "plant-tail-12": {
    "stage1": {
      "id": "plant-tail-12",
      "name": "Hot Butt",
      "axieClass": "Plant",
      "partSlot": "Tail",
      "artUrl": "/assets/axie-part-cards/plant-tail-12.png",
      "stage": 1,
      "cost": 1,
      "damage": 0,
      "shield": 0,
      "heal": 55,
      "vfxId": "plant_cast",
      "targetType": "ally",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "Target any Ally or Enemy. Reverse Heal on enemies. Add 2 Burn to Enemy Discard Pile.",
      "addCurseToEnemy": true,
      "addCurseKind": "burn",
      "addCurseDest": "discard"
    },
    "stage2": {
      "id": "plant-tail-12",
      "name": "Hot Butt",
      "axieClass": "Plant",
      "partSlot": "Tail",
      "artUrl": "/assets/axie-part-cards/plant-tail-12.png",
      "stage": 2,
      "cost": 1,
      "damage": 0,
      "shield": 0,
      "heal": 67,
      "vfxId": "plant_cast",
      "targetType": "ally",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "★ Stage 2: Target any Ally or Enemy. Reverse Heal on enemies. Initial: Add 2 Burn to Enemy Discard Pile or Draw Pile; otherwise, Discard Pile.",
      "addCurseToEnemy": true,
      "addCurseKind": "burn",
      "addCurseDest": "discard"
    }
  },
  "plant-mouth-02": {
    "stage1": {
      "id": "plant-mouth-02",
      "name": "Serious",
      "axieClass": "Plant",
      "partSlot": "Mouth",
      "artUrl": "/assets/axie-part-cards/plant-mouth-02.png",
      "stage": 1,
      "cost": 1,
      "damage": 55,
      "shield": 0,
      "heal": 0,
      "vfxId": "plant_bite",
      "targetType": "enemy",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "Initial: +30 DMG & apply 2 Sleep to self.",
      "statusApply": {
        "id": "sleep",
        "name": "Sleep",
        "stacks": 2,
        "kind": "debuff",
        "target": "target"
      }
    },
    "stage2": {
      "id": "plant-mouth-02",
      "name": "Serious",
      "axieClass": "Plant",
      "partSlot": "Mouth",
      "artUrl": "/assets/axie-part-cards/plant-mouth-02.png",
      "stage": 2,
      "cost": 1,
      "damage": 65,
      "shield": 0,
      "heal": 0,
      "vfxId": "plant_bite",
      "targetType": "enemy",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "★ Stage 2: Initial: +30 DMG and apply 2 Sleep to self.",
      "statusApply": {
        "id": "sleep",
        "name": "Sleep",
        "stacks": 2,
        "kind": "debuff",
        "target": "target"
      }
    }
  },
  "plant-mouth-04": {
    "stage1": {
      "id": "plant-mouth-04",
      "name": "Zigzag",
      "axieClass": "Plant",
      "partSlot": "Mouth",
      "artUrl": "/assets/axie-part-cards/plant-mouth-04.png",
      "stage": 1,
      "cost": 1,
      "damage": 55,
      "shield": 0,
      "heal": 0,
      "vfxId": "plant_bite",
      "targetType": "enemy",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "On targets with Fragile, +20 DMG & deal Pure DMG; otherwise, apply 3 Fragile.",
      "statusApply": {
        "id": "fragile",
        "name": "Fragile",
        "stacks": 3,
        "kind": "debuff",
        "target": "target"
      }
    },
    "stage2": {
      "id": "plant-mouth-04",
      "name": "Zigzag",
      "axieClass": "Plant",
      "partSlot": "Mouth",
      "artUrl": "/assets/axie-part-cards/plant-mouth-04.png",
      "stage": 2,
      "cost": 1,
      "damage": 65,
      "shield": 0,
      "heal": 0,
      "vfxId": "plant_bite",
      "targetType": "enemy",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "★ Stage 2: On targets with Fragile, +25 DMG & deal Pure DMG; otherwise, apply 5 Fragile.",
      "statusApply": {
        "id": "fragile",
        "name": "Fragile",
        "stacks": 4,
        "kind": "debuff",
        "target": "target"
      }
    }
  },
  "plant-mouth-08": {
    "stage1": {
      "id": "plant-mouth-08",
      "name": "Herbivore",
      "axieClass": "Plant",
      "partSlot": "Mouth",
      "artUrl": "/assets/axie-part-cards/plant-mouth-08.png",
      "stage": 1,
      "cost": 1,
      "damage": 55,
      "shield": 0,
      "heal": 0,
      "vfxId": "plant_bite",
      "targetType": "enemy_backdoor",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "Target any enemy. Heal self for 15 HP. On targets with Sleep, apply 5 Sleep.",
      "statusApply": {
        "id": "sleep",
        "name": "Sleep",
        "stacks": 4,
        "kind": "debuff",
        "target": "target"
      }
    },
    "stage2": {
      "id": "plant-mouth-08",
      "name": "Herbivore",
      "axieClass": "Plant",
      "partSlot": "Mouth",
      "artUrl": "/assets/axie-part-cards/plant-mouth-08.png",
      "stage": 2,
      "cost": 1,
      "damage": 65,
      "shield": 0,
      "heal": 0,
      "vfxId": "plant_bite",
      "targetType": "enemy_backdoor",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "★ Stage 2: Target any enemy. Heal self for 15 HP. On targets with Sleep, apply 5 Sleep.",
      "statusApply": {
        "id": "sleep",
        "name": "Sleep",
        "stacks": 4,
        "kind": "debuff",
        "target": "target"
      }
    }
  },
  "plant-mouth-10": {
    "stage1": {
      "id": "plant-mouth-10",
      "name": "Silence Whisper",
      "axieClass": "Plant",
      "partSlot": "Mouth",
      "artUrl": "/assets/axie-part-cards/plant-mouth-10.png",
      "stage": 1,
      "cost": 1,
      "damage": 0,
      "shield": 0,
      "heal": 55,
      "vfxId": "plant_cast",
      "targetType": "any",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Initial"
      ],
      "description": "Target any Ally or Enemy. On Allies, apply 4 Silence Whisper. On Enemies, Reverse Heal and if Initial, apply 2 Sleep to a random Enemy.",
      "reverseHealOnEnemy": true
    },
    "stage2": {
      "id": "plant-mouth-10",
      "name": "Silence Whisper",
      "axieClass": "Plant",
      "partSlot": "Mouth",
      "artUrl": "/assets/axie-part-cards/plant-mouth-10.png",
      "stage": 2,
      "cost": 1,
      "damage": 0,
      "shield": 0,
      "heal": 67,
      "vfxId": "plant_cast",
      "targetType": "any",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Initial"
      ],
      "description": "★ Stage 2: Target any Ally or Enemy. On Allies, apply 4 Silence Whisper. On Enemies, Reverse Heal and if Initial, apply 2 Sleep to a random Enemy.",
      "reverseHealOnEnemy": true
    }
  },
  "plant-eyes-02": {
    "stage1": {
      "id": "plant-eyes-02",
      "name": "Papi",
      "axieClass": "Plant",
      "partSlot": "Eyes",
      "artUrl": "/assets/axie-part-icon/plant-eyes.png",
      "stage": 1,
      "cost": 1,
      "damage": 0,
      "shield": 0,
      "heal": 55,
      "vfxId": "plant_cast",
      "targetType": "ally",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Retain"
      ],
      "description": "Retain. Target any ally. +2 Leaf. +1 Leaf per turn Retained. (Cap: +3 Leaf)",
      "statusApply": {
        "id": "leaf",
        "name": "Leaf",
        "stacks": 2,
        "kind": "buff",
        "target": "target"
      }
    },
    "stage2": {
      "id": "plant-eyes-02",
      "name": "Papi",
      "axieClass": "Plant",
      "partSlot": "Eyes",
      "artUrl": "/assets/axie-part-icon/plant-eyes.png",
      "stage": 2,
      "cost": 1,
      "damage": 0,
      "shield": 0,
      "heal": 67,
      "vfxId": "plant_cast",
      "targetType": "ally",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Retain"
      ],
      "description": "★ Stage 2: Retain. Target any ally. +2 Leaf and create a Mini Healing Pulse. +1 Leaf per turn Retained. (Cap: +3 Leaf)",
      "statusApply": {
        "id": "leaf",
        "name": "Leaf",
        "stacks": 2,
        "kind": "buff",
        "target": "target"
      }
    }
  },
  "plant-eyes-04": {
    "stage1": {
      "id": "plant-eyes-04",
      "name": "Confusion",
      "axieClass": "Plant",
      "partSlot": "Eyes",
      "artUrl": "/assets/axie-part-icon/plant-eyes.png",
      "stage": 1,
      "cost": 1,
      "damage": 0,
      "shield": 0,
      "heal": 55,
      "vfxId": "plant_cast",
      "targetType": "ally",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "Target any ally. Deal DMG equal to Heal Stat to the closest enemy. Shuffle 1 Confused into Enemy Draw or Discard Pile.",
      "addCurseToEnemy": true,
      "addCurseKind": "confused",
      "addCurseDest": "draw"
    },
    "stage2": {
      "id": "plant-eyes-04",
      "name": "Confusion",
      "axieClass": "Plant",
      "partSlot": "Eyes",
      "artUrl": "/assets/axie-part-icon/plant-eyes.png",
      "stage": 2,
      "cost": 1,
      "damage": 0,
      "shield": 0,
      "heal": 67,
      "vfxId": "plant_cast",
      "targetType": "ally",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "★ Stage 2: Target any ally. Deal DMG equal to Heal Stat to the closest enemy. Shuffle 1 Confused into Enemy Draw Pile.",
      "addCurseToEnemy": true,
      "addCurseKind": "confused",
      "addCurseDest": "draw"
    }
  },
  "plant-eyes-08": {
    "stage1": {
      "id": "plant-eyes-08",
      "name": "Cucumber Slice",
      "axieClass": "Plant",
      "partSlot": "Eyes",
      "artUrl": "/assets/axie-part-icon/plant-eyes.png",
      "stage": 1,
      "cost": 1,
      "damage": 0,
      "shield": 0,
      "heal": 55,
      "vfxId": "plant_cast",
      "targetType": "ally",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Retain"
      ],
      "description": "Retain. Heal allies. +10 Heal per turn Retained. (Cap: +40 Bonus Heal)"
    },
    "stage2": {
      "id": "plant-eyes-08",
      "name": "Cucumber Slice",
      "axieClass": "Plant",
      "partSlot": "Eyes",
      "artUrl": "/assets/axie-part-icon/plant-eyes.png",
      "stage": 2,
      "cost": 1,
      "damage": 0,
      "shield": 0,
      "heal": 67,
      "vfxId": "plant_cast",
      "targetType": "ally",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Retain"
      ],
      "description": "★ Stage 2: Retain. Heal allies. +10 Heal per turn Retained. (Cap: +40 Bonus Heal)"
    }
  },
  "plant-eyes-10": {
    "stage1": {
      "id": "plant-eyes-10",
      "name": "Blossom",
      "axieClass": "Plant",
      "partSlot": "Eyes",
      "artUrl": "/assets/axie-part-icon/plant-eyes.png",
      "stage": 1,
      "cost": 0,
      "damage": 0,
      "shield": 0,
      "heal": 0,
      "vfxId": "plant_cast",
      "targetType": "self",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Banish"
      ],
      "description": "Initial: pick a Plant Card from Discard Pile; otherwise, from Draw Pile. Put it on top of Draw Pile. Banish.",
      "cardInteraction": {
        "kind": "pick_to_top",
        "count": 1,
        "minSelect": 1,
        "maxSelect": 1,
        "filterClass": "Plant"
      }
    },
    "stage2": {
      "id": "plant-eyes-10",
      "name": "Blossom",
      "axieClass": "Plant",
      "partSlot": "Eyes",
      "artUrl": "/assets/axie-part-icon/plant-eyes.png",
      "stage": 2,
      "cost": 0,
      "damage": 0,
      "shield": 0,
      "heal": 0,
      "vfxId": "plant_cast",
      "targetType": "self",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Banish"
      ],
      "description": "★ Stage 2: Pick a Plant Card from Draw Pile or Discard Pile. Put it on top of Draw Pile. Banish.",
      "drawCards": 1,
      "cardInteraction": {
        "kind": "pick_to_top",
        "count": 1,
        "minSelect": 1,
        "maxSelect": 1,
        "filterClass": "Plant"
      }
    }
  },
  "plant-ears-02": {
    "stage1": {
      "id": "plant-ears-02",
      "name": "Leafy",
      "axieClass": "Plant",
      "partSlot": "Ears",
      "artUrl": "/assets/axie-part-icon/plant-ears.png",
      "stage": 1,
      "cost": 1,
      "damage": 55,
      "shield": 0,
      "heal": 0,
      "vfxId": "plant_cast",
      "targetType": "enemy",
      "hits": 3,
      "hitTargetMode": "randomEnemy",
      "tags": [],
      "description": "Consume up to 3 Leaf. Randomly deal 3 hits. +10 DMG per Leaf consumed.",
      "statusApply": {
        "id": "leaf",
        "name": "Leaf",
        "stacks": 3,
        "kind": "buff",
        "target": "self"
      }
    },
    "stage2": {
      "id": "plant-ears-02",
      "name": "Leafy",
      "axieClass": "Plant",
      "partSlot": "Ears",
      "artUrl": "/assets/axie-part-icon/plant-ears.png",
      "stage": 2,
      "cost": 1,
      "damage": 65,
      "shield": 0,
      "heal": 0,
      "vfxId": "plant_cast",
      "targetType": "enemy",
      "hits": 3,
      "hitTargetMode": "randomEnemy",
      "tags": [],
      "description": "★ Stage 2: Consume up to 3 Leaf. Randomly deal 3 hits. +13 DMG per Leaf consumed.",
      "statusApply": {
        "id": "leaf",
        "name": "Leaf",
        "stacks": 3,
        "kind": "buff",
        "target": "self"
      }
    }
  },
  "plant-ears-04": {
    "stage1": {
      "id": "plant-ears-04",
      "name": "Clover",
      "axieClass": "Plant",
      "partSlot": "Ears",
      "artUrl": "/assets/axie-part-icon/plant-ears.png",
      "stage": 1,
      "cost": 1,
      "damage": 0,
      "shield": 0,
      "heal": 40,
      "vfxId": "plant_cast",
      "targetType": "ally",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "Summon a Clover with HP equal to this Card's Heal Stat.",
      "summon": {
        "id": "clover",
        "slot": "back"
      }
    },
    "stage2": {
      "id": "plant-ears-04",
      "name": "Clover",
      "axieClass": "Plant",
      "partSlot": "Ears",
      "artUrl": "/assets/axie-part-icon/plant-ears.png",
      "stage": 2,
      "cost": 1,
      "damage": 0,
      "shield": 0,
      "heal": 52,
      "vfxId": "plant_cast",
      "targetType": "ally",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "★ Stage 2: Summon a Clover with HP equal to this Card's Heal Stat.",
      "summon": {
        "id": "clover",
        "slot": "back"
      }
    }
  },
  "plant-ears-06": {
    "stage1": {
      "id": "plant-ears-06",
      "name": "Rosa",
      "axieClass": "Plant",
      "partSlot": "Ears",
      "artUrl": "/assets/axie-part-icon/plant-ears.png",
      "stage": 1,
      "cost": 1,
      "damage": 55,
      "shield": 0,
      "heal": 0,
      "vfxId": "plant_cast",
      "targetType": "enemy",
      "hits": 2,
      "hitTargetMode": "randomEnemy",
      "tags": [],
      "description": "Randomly deal 2 hits. Initial: apply 2 Sleep.",
      "statusApply": {
        "id": "sleep",
        "name": "Sleep",
        "stacks": 2,
        "kind": "debuff",
        "target": "target"
      }
    },
    "stage2": {
      "id": "plant-ears-06",
      "name": "Rosa",
      "axieClass": "Plant",
      "partSlot": "Ears",
      "artUrl": "/assets/axie-part-icon/plant-ears.png",
      "stage": 2,
      "cost": 1,
      "damage": 65,
      "shield": 0,
      "heal": 0,
      "vfxId": "plant_cast",
      "targetType": "enemy",
      "hits": 2,
      "hitTargetMode": "randomEnemy",
      "tags": [],
      "description": "★ Stage 2: Randomly deal 2 hits. Apply 3 Poison. Initial: apply 2-3 Sleep.",
      "statusApply": {
        "id": "poison",
        "name": "Poison",
        "stacks": 3,
        "kind": "debuff",
        "target": "target"
      }
    }
  },
  "plant-ears-08": {
    "stage1": {
      "id": "plant-ears-08",
      "name": "Sakura",
      "axieClass": "Plant",
      "partSlot": "Ears",
      "artUrl": "/assets/axie-part-icon/plant-ears.png",
      "stage": 1,
      "cost": 1,
      "damage": 0,
      "shield": 0,
      "heal": 0,
      "vfxId": "plant_cast",
      "targetType": "self",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Power",
        "Innate"
      ],
      "description": "Innate. Target any ally. Whenever you play a Card, the target heals 8 HP. Can't stack. Exile.",
      "powerEffect": {
        "id": "pow-plant-ears-08",
        "name": "Sakura",
        "bonusDamage": 10
      }
    },
    "stage2": {
      "id": "plant-ears-08",
      "name": "Sakura",
      "axieClass": "Plant",
      "partSlot": "Ears",
      "artUrl": "/assets/axie-part-icon/plant-ears.png",
      "stage": 2,
      "cost": 1,
      "damage": 0,
      "shield": 0,
      "heal": 0,
      "vfxId": "plant_cast",
      "targetType": "self",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Power",
        "Innate"
      ],
      "description": "★ Stage 2: Innate. Target any ally. Whenever you play a Card, the target heals 12 HP. Can't stack. Exile.",
      "powerEffect": {
        "id": "pow-plant-ears-08",
        "name": "Sakura",
        "bonusDamage": 16
      }
    }
  },
  "plant-ears-10": {
    "stage1": {
      "id": "plant-ears-10",
      "name": "Hollow",
      "axieClass": "Plant",
      "partSlot": "Ears",
      "artUrl": "/assets/axie-part-icon/plant-ears.png",
      "stage": 1,
      "cost": 1,
      "damage": 0,
      "shield": 0,
      "heal": 40,
      "vfxId": "plant_cast",
      "targetType": "ally",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "Lose HP equal to this Card's Heal Stat then summon a Trunk with HP equal to 2x that amount.",
      "summon": {
        "id": "trunk",
        "slot": "front"
      }
    },
    "stage2": {
      "id": "plant-ears-10",
      "name": "Hollow",
      "axieClass": "Plant",
      "partSlot": "Ears",
      "artUrl": "/assets/axie-part-icon/plant-ears.png",
      "stage": 2,
      "cost": 1,
      "damage": 0,
      "shield": 0,
      "heal": 52,
      "vfxId": "plant_cast",
      "targetType": "ally",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "★ Stage 2: Lose HP equal to this Card's Heal Stat then summon a Trunk with HP equal to 2x that amount.",
      "summon": {
        "id": "trunk",
        "slot": "front"
      }
    }
  },
  "plant-ears-12": {
    "stage1": {
      "id": "plant-ears-12",
      "name": "Lotus",
      "axieClass": "Plant",
      "partSlot": "Ears",
      "artUrl": "/assets/axie-part-icon/plant-ears.png",
      "stage": 1,
      "cost": 1,
      "damage": 0,
      "shield": 65,
      "heal": 0,
      "vfxId": "plant_cast",
      "targetType": "ally",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "Target any ally. Purify: 3. Initial: -1 Bulwark, heal equal to Shield Stat; otherwise, +1 Bulwark.",
      "bulwarkGrant": 1
    },
    "stage2": {
      "id": "plant-ears-12",
      "name": "Lotus",
      "axieClass": "Plant",
      "partSlot": "Ears",
      "artUrl": "/assets/axie-part-icon/plant-ears.png",
      "stage": 2,
      "cost": 1,
      "damage": 0,
      "shield": 77,
      "heal": 0,
      "vfxId": "plant_cast",
      "targetType": "ally",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "★ Stage 2: Target any ally. Purify: 3. Initial: -1 Bulwark, heal equal to Shield Stat; otherwise, +1 Bulwark.",
      "bulwarkGrant": 1
    }
  },
  "plant-back-02": {
    "stage1": {
      "id": "plant-back-02",
      "name": "Turnip",
      "axieClass": "Plant",
      "partSlot": "Back",
      "artUrl": "/assets/axie-part-cards/plant-back-02.png",
      "stage": 1,
      "cost": 1,
      "damage": 0,
      "shield": 15,
      "heal": 45,
      "vfxId": "plant_throw",
      "targetType": "ally",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "Target any ally. +1 Bulwark. Apply 3 Turnip Rocket.",
      "bulwarkGrant": 1,
      "turnipRocketTurns": 4
    },
    "stage2": {
      "id": "plant-back-02",
      "name": "Turnip",
      "axieClass": "Plant",
      "partSlot": "Back",
      "artUrl": "/assets/axie-part-cards/plant-back-02.png",
      "stage": 2,
      "cost": 1,
      "damage": 0,
      "shield": 20,
      "heal": 50,
      "vfxId": "plant_throw",
      "targetType": "ally",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "★ Stage 2: Target any ally. +1 Bulwark. Apply 4 Turnip Rocket.",
      "bulwarkGrant": 1,
      "turnipRocketTurns": 5
    }
  },
  "plant-back-04": {
    "stage1": {
      "id": "plant-back-04",
      "name": "Shiitake",
      "axieClass": "Plant",
      "partSlot": "Back",
      "artUrl": "/assets/axie-part-cards/plant-back-04.png",
      "stage": 1,
      "cost": 1,
      "damage": 0,
      "shield": 0,
      "heal": 24,
      "vfxId": "plant_cast",
      "targetType": "ally",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "Summon a Mushroom with HP equal to this Card's Heal Stat.",
      "summon": {
        "id": "mushroom",
        "slot": "front"
      }
    },
    "stage2": {
      "id": "plant-back-04",
      "name": "Shiitake",
      "axieClass": "Plant",
      "partSlot": "Back",
      "artUrl": "/assets/axie-part-cards/plant-back-04.png",
      "stage": 2,
      "cost": 1,
      "damage": 0,
      "shield": 0,
      "heal": 32,
      "vfxId": "plant_cast",
      "targetType": "ally",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "★ Stage 2: Summon a Mushroom with HP equal to this Card's Heal Stat.",
      "summon": {
        "id": "mushroom",
        "slot": "front"
      }
    }
  },
  "plant-back-06": {
    "stage1": {
      "id": "plant-back-06",
      "name": "Bidens",
      "axieClass": "Plant",
      "partSlot": "Back",
      "artUrl": "/assets/axie-part-cards/plant-back-06.png",
      "stage": 1,
      "cost": 1,
      "damage": 0,
      "shield": 0,
      "heal": 55,
      "vfxId": "plant_cast",
      "targetType": "ally",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "Target any Ally. Cleanse: 8. +2 Leaf.",
      "statusApply": {
        "id": "leaf",
        "name": "Leaf",
        "stacks": 2,
        "kind": "buff",
        "target": "target"
      },
      "cleanse": 1
    },
    "stage2": {
      "id": "plant-back-06",
      "name": "Bidens",
      "axieClass": "Plant",
      "partSlot": "Back",
      "artUrl": "/assets/axie-part-cards/plant-back-06.png",
      "stage": 2,
      "cost": 1,
      "damage": 0,
      "shield": 0,
      "heal": 67,
      "vfxId": "plant_cast",
      "targetType": "ally",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "★ Stage 2: Target any Ally. Cleanse: 8. +2 Leaf and create a Mini Healing Pulse.",
      "statusApply": {
        "id": "leaf",
        "name": "Leaf",
        "stacks": 2,
        "kind": "buff",
        "target": "target"
      },
      "cleanse": 1
    }
  },
  "plant-back-08": {
    "stage1": {
      "id": "plant-back-08",
      "name": "Watering Can",
      "axieClass": "Plant",
      "partSlot": "Back",
      "artUrl": "/assets/axie-part-cards/plant-back-08.png",
      "stage": 1,
      "cost": 1,
      "damage": 0,
      "shield": 45,
      "heal": 0,
      "vfxId": "plant_cast",
      "targetType": "ally",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Secret"
      ],
      "description": "Shield any ally. +1 Bulwark. Next turn, whenever any ally is hit, add 1 Pure Water to Hand. (Cap: 3 cards)",
      "bulwarkGrant": 1,
      "secretEffect": {
        "name": "Watering Can",
        "shieldOnHit": 38,
        "reflectDamage": 14
      },
      "generateToolCard": "pure-water"
    },
    "stage2": {
      "id": "plant-back-08",
      "name": "Watering Can",
      "axieClass": "Plant",
      "partSlot": "Back",
      "artUrl": "/assets/axie-part-cards/plant-back-08.png",
      "stage": 2,
      "cost": 1,
      "damage": 0,
      "shield": 57,
      "heal": 0,
      "vfxId": "plant_cast",
      "targetType": "ally",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Secret"
      ],
      "description": "★ Stage 2: Shield any ally. +1 Bulwark. Next turn, whenever any ally is hit, add 1 Pure Water to Hand. (Cap: 4 cards)",
      "bulwarkGrant": 1,
      "secretEffect": {
        "name": "Watering Can",
        "shieldOnHit": 50,
        "reflectDamage": 20
      },
      "generateToolCard": "pure-water"
    }
  },
  "plant-back-10": {
    "stage1": {
      "id": "plant-back-10",
      "name": "Mint",
      "axieClass": "Plant",
      "partSlot": "Back",
      "artUrl": "/assets/axie-part-cards/plant-back-10.png",
      "stage": 1,
      "cost": 1,
      "damage": 0,
      "shield": 65,
      "heal": 0,
      "vfxId": "plant_cast",
      "targetType": "ally",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "Shield allies. +3 Cleanser. If not Initial, -1 Bulwark.",
      "cleanse": 1
    },
    "stage2": {
      "id": "plant-back-10",
      "name": "Mint",
      "axieClass": "Plant",
      "partSlot": "Back",
      "artUrl": "/assets/axie-part-cards/plant-back-10.png",
      "stage": 2,
      "cost": 1,
      "damage": 0,
      "shield": 77,
      "heal": 0,
      "vfxId": "plant_cast",
      "targetType": "ally",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "★ Stage 2: Shield allies. +3 Cleanser.",
      "cleanse": 1
    }
  },
  "plant-back-12": {
    "stage1": {
      "id": "plant-back-12",
      "name": "Pumpkin",
      "axieClass": "Plant",
      "partSlot": "Back",
      "artUrl": "/assets/axie-part-cards/plant-back-12.png",
      "stage": 1,
      "cost": 1,
      "damage": 0,
      "shield": 45,
      "heal": 0,
      "vfxId": "plant_cast",
      "targetType": "ally",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Secret"
      ],
      "description": "Target any ally. +1 Bulwark. Next time the target is attacked, Draw 1 Card.",
      "bulwarkGrant": 1,
      "secretEffect": {
        "name": "Pumpkin",
        "shieldOnHit": 38,
        "reflectDamage": 14
      },
      "drawCards": 1
    },
    "stage2": {
      "id": "plant-back-12",
      "name": "Pumpkin",
      "axieClass": "Plant",
      "partSlot": "Back",
      "artUrl": "/assets/axie-part-cards/plant-back-12.png",
      "stage": 2,
      "cost": 1,
      "damage": 0,
      "shield": 57,
      "heal": 0,
      "vfxId": "plant_cast",
      "targetType": "ally",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Secret"
      ],
      "description": "★ Stage 2: Target any ally. +1 Bulwark. Next time the target is attacked, Draw 1-2 Card.",
      "bulwarkGrant": 1,
      "secretEffect": {
        "name": "Pumpkin",
        "shieldOnHit": 50,
        "reflectDamage": 20
      },
      "drawCards": 1
    }
  },
  "plant-horn-02": {
    "stage1": {
      "id": "plant-horn-02",
      "name": "Bamboo Spear",
      "axieClass": "Plant",
      "partSlot": "Horn",
      "artUrl": "/assets/axie-part-cards/plant-horn-02.png",
      "stage": 1,
      "cost": 1,
      "damage": 55,
      "shield": 0,
      "heal": 0,
      "vfxId": "plant_gore",
      "targetType": "enemy",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Spear"
      ],
      "description": "+1 Leaf. +1 Leaf per other Spear card in your Deck to allied Spear card owners.",
      "statusApply": {
        "id": "leaf",
        "name": "Leaf",
        "stacks": 1,
        "kind": "buff",
        "target": "self"
      }
    },
    "stage2": {
      "id": "plant-horn-02",
      "name": "Bamboo Spear",
      "axieClass": "Plant",
      "partSlot": "Horn",
      "artUrl": "/assets/axie-part-cards/plant-horn-02.png",
      "stage": 2,
      "cost": 1,
      "damage": 65,
      "shield": 0,
      "heal": 0,
      "vfxId": "plant_gore",
      "targetType": "enemy",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [
        "Spear"
      ],
      "description": "★ Stage 2: +1 Leaf per Spear card in your Deck to allied Spear card owners.",
      "statusApply": {
        "id": "leaf",
        "name": "Leaf",
        "stacks": 1,
        "kind": "buff",
        "target": "self"
      }
    }
  },
  "plant-horn-04": {
    "stage1": {
      "id": "plant-horn-04",
      "name": "Beech",
      "axieClass": "Plant",
      "partSlot": "Horn",
      "artUrl": "/assets/axie-part-cards/plant-horn-04.png",
      "stage": 1,
      "cost": 2,
      "damage": 120,
      "shield": 0,
      "heal": 0,
      "vfxId": "plant_gore",
      "targetType": "enemy",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "Lose 15% of current HP, deal (2x HP Loss) as bonus DMG. Initial: Detect 4."
    },
    "stage2": {
      "id": "plant-horn-04",
      "name": "Beech",
      "axieClass": "Plant",
      "partSlot": "Horn",
      "artUrl": "/assets/axie-part-cards/plant-horn-04.png",
      "stage": 2,
      "cost": 2,
      "damage": 135,
      "shield": 0,
      "heal": 0,
      "vfxId": "plant_gore",
      "targetType": "enemy",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "★ Stage 2: Lose 10% of current HP, deal (4x HP Loss) as bonus DMG. Initial: Detect 4."
    }
  },
  "plant-horn-06": {
    "stage1": {
      "id": "plant-horn-06",
      "name": "Rose Bud",
      "axieClass": "Plant",
      "partSlot": "Horn",
      "artUrl": "/assets/axie-part-cards/plant-horn-06.png",
      "stage": 1,
      "cost": 1,
      "damage": 0,
      "shield": 0,
      "heal": 55,
      "vfxId": "plant_cast",
      "targetType": "ally",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "Target any ally. Cleanse: 5. Apply 5 Cleanser.",
      "cleanse": 1
    },
    "stage2": {
      "id": "plant-horn-06",
      "name": "Rose Bud",
      "axieClass": "Plant",
      "partSlot": "Horn",
      "artUrl": "/assets/axie-part-cards/plant-horn-06.png",
      "stage": 2,
      "cost": 1,
      "damage": 0,
      "shield": 0,
      "heal": 67,
      "vfxId": "plant_cast",
      "targetType": "ally",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "★ Stage 2: Target any ally. Cleanse: 5. Apply 5 Cleanser. Create a Mini Healing Pulse.",
      "cleanse": 1
    }
  },
  "plant-horn-08": {
    "stage1": {
      "id": "plant-horn-08",
      "name": "Strawberry Shortcake",
      "axieClass": "Plant",
      "partSlot": "Horn",
      "artUrl": "/assets/axie-part-cards/plant-horn-08.png",
      "stage": 1,
      "cost": 2,
      "damage": 0,
      "shield": 0,
      "heal": 95,
      "vfxId": "plant_cast",
      "targetType": "ally",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "Target any Ally or Enemy. Reverse Heal on enemies. Add 2 Strawberry to Hand.",
      "generateToolCard": "strawberry"
    },
    "stage2": {
      "id": "plant-horn-08",
      "name": "Strawberry Shortcake",
      "axieClass": "Plant",
      "partSlot": "Horn",
      "artUrl": "/assets/axie-part-cards/plant-horn-08.png",
      "stage": 2,
      "cost": 2,
      "damage": 0,
      "shield": 0,
      "heal": 107,
      "vfxId": "plant_cast",
      "targetType": "ally",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "★ Stage 2: Target any Ally or Enemy. Reverse Heal on enemies. Add 2 Strawberry to Hand.",
      "generateToolCard": "strawberry"
    }
  },
  "plant-horn-10": {
    "stage1": {
      "id": "plant-horn-10",
      "name": "Cactus",
      "axieClass": "Plant",
      "partSlot": "Horn",
      "artUrl": "/assets/axie-part-cards/plant-horn-10.png",
      "stage": 1,
      "cost": 1,
      "damage": 65,
      "shield": 0,
      "heal": 0,
      "vfxId": "plant_gore",
      "targetType": "enemy",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "Initial: +15 DMG & apply 2 Taunt to self.",
      "statusApply": {
        "id": "taunt",
        "name": "Taunt",
        "stacks": 2,
        "kind": "buff",
        "target": "self"
      }
    },
    "stage2": {
      "id": "plant-horn-10",
      "name": "Cactus",
      "axieClass": "Plant",
      "partSlot": "Horn",
      "artUrl": "/assets/axie-part-cards/plant-horn-10.png",
      "stage": 2,
      "cost": 1,
      "damage": 77,
      "shield": 0,
      "heal": 0,
      "vfxId": "plant_gore",
      "targetType": "enemy",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "★ Stage 2: Initial: +15 DMG and apply 2 Taunt to self.",
      "statusApply": {
        "id": "taunt",
        "name": "Taunt",
        "stacks": 2,
        "kind": "buff",
        "target": "self"
      }
    }
  },
  "plant-horn-12": {
    "stage1": {
      "id": "plant-horn-12",
      "name": "Watermelon",
      "axieClass": "Plant",
      "partSlot": "Horn",
      "artUrl": "/assets/axie-part-cards/plant-horn-12.png",
      "stage": 1,
      "cost": 1,
      "damage": 55,
      "shield": 0,
      "heal": 0,
      "vfxId": "plant_projectile",
      "targetType": "enemy_backdoor",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "Target any enemy. On targets with Sleep, +15 DMG & apply 5 Sleep.",
      "statusApply": {
        "id": "sleep",
        "name": "Sleep",
        "stacks": 4,
        "kind": "debuff",
        "target": "target"
      }
    },
    "stage2": {
      "id": "plant-horn-12",
      "name": "Watermelon",
      "axieClass": "Plant",
      "partSlot": "Horn",
      "artUrl": "/assets/axie-part-cards/plant-horn-12.png",
      "stage": 2,
      "cost": 1,
      "damage": 65,
      "shield": 0,
      "heal": 0,
      "vfxId": "plant_projectile",
      "targetType": "enemy_backdoor",
      "hits": 1,
      "hitTargetMode": "single",
      "tags": [],
      "description": "★ Stage 2: Target any enemy. On targets with Sleep, +15 DMG and apply 5 Sleep.",
      "statusApply": {
        "id": "sleep",
        "name": "Sleep",
        "stacks": 4,
        "kind": "debuff",
        "target": "target"
      }
    }
  }
} as unknown as Record<string, OriginsPartCardEntry>
