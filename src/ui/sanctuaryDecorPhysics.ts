import {
  getDecorById,
  type DecorItemDef,
  type InteractiveToyKind,
  type PlacedDecor,
} from '../data/decorations'

export const FLOOR_BOUNDS_PCT = {
  minX: 8,
  maxX: 92,
  minY: 54,
  maxY: 91,
} as const

export interface PlacementValidationResult {
  valid: boolean
  reason?: string
  collidedWithId?: string
}

export function clampFloorPct(xPct: number, yPct: number): { xPct: number; yPct: number } {
  return {
    xPct: Math.max(FLOOR_BOUNDS_PCT.minX, Math.min(FLOOR_BOUNDS_PCT.maxX, xPct)),
    yPct: Math.max(FLOOR_BOUNDS_PCT.minY, Math.min(FLOOR_BOUNDS_PCT.maxY, yPct)),
  }
}

export function isInsideFloorBounds(xPct: number, yPct: number): boolean {
  return (
    xPct >= FLOOR_BOUNDS_PCT.minX &&
    xPct <= FLOOR_BOUNDS_PCT.maxX &&
    yPct >= FLOOR_BOUNDS_PCT.minY &&
    yPct <= FLOOR_BOUNDS_PCT.maxY
  )
}

/**
 * Validates whether a decoration can be placed at (xPct, yPct).
 * - Walkable floor items (rugs, clover patches) never collide with solid furniture or Axies.
 * - Solid items cannot overlap other solid items' ground footprints, but CAN sit on top of walkable rugs.
 */
export function checkDecorPlacementValid(
  candidate: { itemId: string; xPct: number; yPct: number; ignoreId?: string },
  existing: readonly PlacedDecor[],
): PlacementValidationResult {
  const def = getDecorById(candidate.itemId)
  if (!def) return { valid: false, reason: 'Unknown decoration' }

  if (!isInsideFloorBounds(candidate.xPct, candidate.yPct)) {
    return { valid: false, reason: 'Outside room floor bounds' }
  }

  // Flat walkable items can be placed anywhere inside the floor bounds (under solid props freely)
  if (!def.solid || def.walkable) {
    return { valid: true }
  }

  for (const other of existing) {
    if (candidate.ignoreId && other.id === candidate.ignoreId) continue
    const otherDef = getDecorById(other.itemId)
    if (!otherDef || !otherDef.solid || otherDef.walkable) continue

    const rx = Math.max(2, def.radiusXPct + otherDef.radiusXPct)
    const ry = Math.max(1.5, def.radiusYPct + otherDef.radiusYPct)
    const nx = (candidate.xPct - other.xPct) / rx
    const ny = (candidate.yPct - other.yPct) / ry
    const ellipDist = Math.hypot(nx, ny)
    if (ellipDist < 0.92) {
      return {
        valid: false,
        reason: `Overlaps ${otherDef.name}`,
        collidedWithId: other.id,
      }
    }
  }

  return { valid: true }
}

/**
 * Finds the nearest valid non-overlapping floor spot starting from (startX, startY).
 */
export function findValidPlacementSpot(
  itemId: string,
  existing: readonly PlacedDecor[],
  startX = 50,
  startY = 74,
): { xPct: number; yPct: number } {
  const start = clampFloorPct(startX, startY)
  if (checkDecorPlacementValid({ itemId, xPct: start.xPct, yPct: start.yPct }, existing).valid) {
    return start
  }

  for (let ring = 1; ring <= 14; ring++) {
    const steps = ring * 8
    for (let i = 0; i < steps; i++) {
      const angle = (i / steps) * Math.PI * 2
      const cx = start.xPct + Math.cos(angle) * ring * 4.5
      const cy = start.yPct + Math.sin(angle) * ring * 2.8
      if (!isInsideFloorBounds(cx, cy)) continue
      if (checkDecorPlacementValid({ itemId, xPct: cx, yPct: cy }, existing).valid) {
        return { xPct: Number(cx.toFixed(1)), yPct: Number(cy.toFixed(1)) }
      }
    }
  }
  return start
}

export interface RoamingAxieBody {
  xPct: number
  yPct: number
  vxPct: number
  vyPct: number
  radiusXPct: number
  radiusYPct: number
  isDragging?: boolean
}

export interface ToyTriggerEvent {
  placedId: string
  itemId: string
  toyKind: InteractiveToyKind
  pushDirX: number
  pushDirY: number
}

export interface AxieDecorCollisionResult {
  collidedDecorIds: string[]
  triggeredToys: ToyTriggerEvent[]
}

export interface EggObstacleBody {
  xPct: number
  yPct: number
  radiusXPct: number
  radiusYPct: number
}

/**
 * Resolves smooth ellipse separation between a roaming/dragged Axie and all solid decorations (plus optional Egg nest).
 * - Ignores walkable props (Cozy Rug, Clover Patch) so Axies walk across them freely.
 * - Applies smooth tangential sliding + gentle turn-away velocity so roaming Axies navigate naturally.
 * - Detects collisions/proximity with Interactive Toys (Bounce Ball, Scratching Post, Music Box).
 */
export function resolveAxieAgainstDecor(
  axie: RoamingAxieBody,
  placed: readonly PlacedDecor[],
  eggObstacle?: EggObstacleBody | null,
): AxieDecorCollisionResult {
  const collidedDecorIds: string[] = []
  const triggeredToys: ToyTriggerEvent[] = []

  const separateFromSolid = (id: string, cx: number, cy: number, objRx: number, objRy: number) => {
    const rx = axie.radiusXPct + objRx
    const ry = axie.radiusYPct + objRy
    const dx = axie.xPct - cx
    const dy = axie.yPct - cy
    const nx = dx / rx
    const ny = dy / ry
    const ellipDist = Math.hypot(nx, ny)
    if (ellipDist >= 1.0) return
    collidedDecorIds.push(id)
    if (axie.isDragging) return
    const safeDist = ellipDist < 0.0001 ? 0.0001 : ellipDist
    const ux = ellipDist < 0.0001 ? 1 : nx / safeDist
    const uy = ellipDist < 0.0001 ? 0 : ny / safeDist
    const pushFactor = 1.01 - ellipDist
    axie.xPct += ux * rx * pushFactor
    axie.yPct += uy * ry * pushFactor
    const vn = axie.vxPct * ux + axie.vyPct * uy
    if (vn < 0) {
      const speed = Math.hypot(axie.vxPct, axie.vyPct)
      const tx = -uy
      const ty = ux
      const vt = axie.vxPct * tx + axie.vyPct * ty
      const slideSign = Math.abs(vt) > 0.001 ? Math.sign(vt) : 1
      axie.vxPct = tx * (Math.abs(vt) * 0.85 + speed * 0.25) * slideSign + ux * Math.max(0.04, -vn * 0.45)
      axie.vyPct = ty * (Math.abs(vt) * 0.85 + speed * 0.25) * slideSign + uy * Math.max(0.025, -vn * 0.45)
    }
  }

  for (const item of placed) {
    const def = getDecorById(item.itemId)
    if (!def) continue

    const isToy = !!def.interactiveToy
    if (!def.solid && !isToy) continue
    if (def.walkable && !isToy) continue

    const rx = axie.radiusXPct + def.radiusXPct
    const ry = axie.radiusYPct + def.radiusYPct
    const dx = axie.xPct - item.xPct
    const dy = axie.yPct - item.yPct
    const nx = dx / rx
    const ny = dy / ry
    const ellipDist = Math.hypot(nx, ny)

    // Interactive toys have a slightly generous proximity trigger radius (1.18x)
    const triggerLimit = isToy ? 1.18 : 1.0
    if (ellipDist >= triggerLimit) continue

    const safeDist = ellipDist < 0.0001 ? 0.0001 : ellipDist
    const ux = ellipDist < 0.0001 ? 1 : nx / safeDist
    const uy = ellipDist < 0.0001 ? 0 : ny / safeDist

    if (isToy && def.interactiveToy) {
      triggeredToys.push({
        placedId: item.id,
        itemId: item.itemId,
        toyKind: def.interactiveToy,
        pushDirX: -ux,
        pushDirY: -uy,
      })
    }

    if (!def.solid || def.walkable || ellipDist >= 1.0) continue
    separateFromSolid(item.id, item.xPct, item.yPct, def.radiusXPct, def.radiusYPct)
  }

  if (eggObstacle) {
    separateFromSolid('biome-egg', eggObstacle.xPct, eggObstacle.yPct, eggObstacle.radiusXPct, eggObstacle.radiusYPct)
  }

  if (!axie.isDragging) {
    const clamped = clampFloorPct(axie.xPct, axie.yPct)
    axie.xPct = clamped.xPct
    axie.yPct = clamped.yPct
  }

  return { collidedDecorIds, triggeredToys }
}

export interface BallVelocity {
  vxPct: number
  vyPct: number
}

/**
 * Advances a Bounce Ball's rolling motion with smooth friction, wall bounces, and solid-prop bounce.
 */
export function stepInteractiveBallPhysics(
  ball: PlacedDecor,
  vel: BallVelocity,
  existing: readonly PlacedDecor[],
  dt = 1,
): boolean {
  const speed = Math.hypot(vel.vxPct, vel.vyPct)
  if (speed < 0.02) {
    vel.vxPct = 0
    vel.vyPct = 0
    return false
  }

  const nextX = ball.xPct + vel.vxPct * dt
  const nextY = ball.yPct + vel.vyPct * dt
  let finalX = nextX
  let finalY = nextY

  if (finalX < FLOOR_BOUNDS_PCT.minX || finalX > FLOOR_BOUNDS_PCT.maxX) {
    vel.vxPct *= -0.7
    finalX = Math.max(FLOOR_BOUNDS_PCT.minX, Math.min(FLOOR_BOUNDS_PCT.maxX, finalX))
  }
  if (finalY < FLOOR_BOUNDS_PCT.minY || finalY > FLOOR_BOUNDS_PCT.maxY) {
    vel.vyPct *= -0.7
    finalY = Math.max(FLOOR_BOUNDS_PCT.minY, Math.min(FLOOR_BOUNDS_PCT.maxY, finalY))
  }

  const check = checkDecorPlacementValid(
    { itemId: ball.itemId, xPct: finalX, yPct: finalY, ignoreId: ball.id },
    existing,
  )
  if (check.valid) {
    ball.xPct = Number(finalX.toFixed(2))
    ball.yPct = Number(finalY.toFixed(2))
  } else {
    vel.vxPct *= -0.65
    vel.vyPct *= -0.65
  }

  const friction = Math.pow(0.91, dt)
  vel.vxPct *= friction
  vel.vyPct *= friction
  return true
}

export function computeDecorZIndex(item: PlacedDecor, def: DecorItemDef, roomHeight: number): number {
  if (!def.solid || def.walkable) {
    // Walkable rugs & clover patches stay underneath Axies & solid props unless manually raised
    return item.zLayer > 0 ? Math.round((item.yPct / 100) * roomHeight) : 2 + item.zLayer
  }
  const baseY = Math.round((item.yPct / 100) * roomHeight)
  return baseY + item.zLayer * 48
}
