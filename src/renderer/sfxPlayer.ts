import { assetUrl } from '../loader/AssetLoader'

export class SfxPlayer {
  muted = false
  volume = 0.75

  setVolume(val: number) {
    this.volume = Math.max(0, Math.min(1, val))
  }

  async playForVfx(vfxId: string, phase: 'attack' | 'hit' | 'default' = 'attack') {
    if (this.muted) return
    const candidates =
      phase === 'hit'
        ? [`/sfx/${vfxId}_hit.wav`, `/sfx/${vfxId}.wav`]
        : [`/sfx/${vfxId}_attack.wav`, `/sfx/${vfxId}.wav`, `/sfx/${vfxId}_hit.wav`]

    for (const url of candidates) {
      try {
        const audio = new Audio(assetUrl(url))
        audio.volume = this.volume
        await audio.play()
        return
      } catch {
        /* try next candidate or ignore autoplay block */
      }
    }
  }
}
