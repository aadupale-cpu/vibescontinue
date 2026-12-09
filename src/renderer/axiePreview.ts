import { Application, Container, Graphics } from 'pixi.js'
import type { CustomAxieRecord } from '../engine'
import { createAxieSpineFromCombo, createStarterDisplay, IDLE, playAnim } from './mixerAxie'

const PREVIEW_W = 220
const PREVIEW_H = 180

const previewCache = new Map<string, string>()
let sharedApp: Application | null = null
let renderQueue: Promise<unknown> = Promise.resolve()

function getPreviewApp(): Application {
  if (!sharedApp) {
    sharedApp = new Application({
      width: PREVIEW_W,
      height: PREVIEW_H,
      backgroundAlpha: 0,
      antialias: true,
      resolution: 1,
      preserveDrawingBuffer: true,
    })
  }
  return sharedApp
}

function cacheKeyFor(record: CustomAxieRecord): string {
  if (record.starterAxieId) {
    return `starter:${record.starterAxieId}:${record.awakened ? 1 : 0}`
  }
  return `combo:${JSON.stringify(record.combo)}:${JSON.stringify(record.partStages ?? {})}:${JSON.stringify(record.partVariants ?? {})}`
}

async function renderRecordInternal(record: CustomAxieRecord): Promise<string | null> {
  const key = cacheKeyFor(record)
  const cached = previewCache.get(key)
  if (cached) return cached

  try {
    const spine = record.starterAxieId
      ? await createStarterDisplay(record.starterAxieId, !!record.awakened).catch(() =>
          createAxieSpineFromCombo(record.combo, {
            preferLocalFast: true,
            partStages: record.partStages,
            partVariants: record.partVariants,
          }),
        )
      : await createAxieSpineFromCombo(record.combo, {
          preferLocalFast: true,
          partStages: record.partStages,
          partVariants: record.partVariants,
        })

    const app = getPreviewApp()
    const container = new Container()
    const frame = new Graphics()
    frame.beginFill(0x000000, 0.001)
    frame.drawRect(0, 0, PREVIEW_W, PREVIEW_H)
    frame.endFill()
    container.addChild(frame)

    spine.scale.set(-0.14, 0.14)
    spine.position.set(PREVIEW_W / 2, 148)
    playAnim(spine, IDLE, true)
    spine.update?.(0.016)
    container.addChild(spine as never)

    app.stage.addChild(container)
    app.renderer.render(app.stage)
    const canvas = app.renderer.extract.canvas(container as never) as HTMLCanvasElement
    const dataUrl = canvas.toDataURL('image/png')

    app.stage.removeChild(container)
    spine.destroy({ children: true, texture: false, baseTexture: false })
    container.destroy({ children: false })
    frame.destroy()

    previewCache.set(key, dataUrl)
    return dataUrl
  } catch {
    return null
  }
}

/**
 * Renders a cached PNG preview data URL for an Axie (Starter or Mixer combo)
 * using a single shared offscreen PixiJS Application to preserve WebGL contexts.
 */
export function renderAxiePreviewDataUrl(record: CustomAxieRecord): Promise<string | null> {
  const key = cacheKeyFor(record)
  const cached = previewCache.get(key)
  if (cached) return Promise.resolve(cached)

  const job = renderQueue.then(
    () => renderRecordInternal(record),
    () => renderRecordInternal(record),
  )
  renderQueue = job.catch(() => null)
  return job
}
