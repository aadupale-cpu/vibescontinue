import { ALPHA_MODES, Application, Texture } from 'pixi.js'
import { Spine, TextureAtlas } from 'pixi-spine'
import { AtlasAttachmentLoader, SkeletonBinary } from '@pixi-spine/runtime-3.8'
import { assetUrl } from '../loader/AssetLoader'

export type BannerKind = 'victory' | 'defeated' | 'draw'

function loadTexture(url: string): Promise<Texture> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(Texture.from(img))
    img.onerror = () => reject(new Error(`Failed to load ${url}`))
    img.src = url
  })
}

export class BattleBannerRenderer {
  private app: Application
  private current: Spine | null = null

  constructor(private host: HTMLElement) {
    this.app = new Application({
      width: 420,
      height: 180,
      backgroundAlpha: 0,
      antialias: true,
      resolution: Math.min(2, window.devicePixelRatio || 1),
      autoDensity: true,
    })
    host.appendChild(this.app.view as HTMLCanvasElement)
  }

  async play(kind: BannerKind) {
    if (this.current) {
      this.app.stage.removeChild(this.current as never)
      this.current.destroy()
      this.current = null
    }
    this.host.classList.remove('hidden')

    try {
      const base = `/battle-ui/${kind}/${kind}`
      const [atlasText, skelBuf, tex] = await Promise.all([
        fetch(assetUrl(`${base}.atlas.txt`)).then((r) => r.text()),
        fetch(assetUrl(`${base}.skel.bytes`)).then((r) => r.arrayBuffer()),
        loadTexture(assetUrl(`${base}.png`)),
      ])

      tex.baseTexture.alphaMode = /pma:\s*true/i.test(atlasText)
        ? ALPHA_MODES.PMA
        : ALPHA_MODES.NO_PREMULTIPLIED_ALPHA
      const atlas = new TextureAtlas(atlasText, (_line, cb) => {
        cb(tex.baseTexture as never)
      })
      const binary = new SkeletonBinary(new AtlasAttachmentLoader(atlas))
      binary.scale = 0.42
      const data = binary.readSkeletonData(new Uint8Array(skelBuf))
      const spine = new Spine(data)
      spine.position.set(this.app.screen.width / 2, this.app.screen.height * 0.62)

      const anims = data.animations || []
      const preferred =
        anims.find((a) => a.name.includes('idle') || a.name.includes('loop')) ?? anims[0]
      if (preferred) {
        spine.state.setAnimation(0, preferred.name, true)
      }

      this.current = spine
      this.app.stage.addChild(spine as never)
    } catch {
      /* fallback text title remains visible */
    }
  }

  clear() {
    if (this.current) {
      this.app.stage.removeChild(this.current as never)
      this.current.destroy()
      this.current = null
    }
  }
}
