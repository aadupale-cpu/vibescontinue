import { assetUrl } from '../loader/AssetLoader'

export const BGM_TRACKS = [
  { id: 'home.wav', label: 'Lunacia Home' },
  { id: 'pvp.wav', label: 'Origins PvP' },
  { id: 'pve_1.wav', label: 'Adventure Ch.1' },
  { id: 'pve_2.wav', label: 'Adventure Ch.2' },
  { id: 'pve_3.wav', label: 'Adventure Ch.3' },
  { id: 'boss.wav', label: 'Chimera Boss' },
  { id: 'lunar_battle.wav', label: 'Lunar Battle' },
  { id: 'lunar_bloodmoon.wav', label: 'Bloodmoon' },
  { id: 'summer23.wav', label: 'Summer 23' },
  { id: 'xmas_battle.wav', label: 'Frosty Battle' },
] as const

export class BgmPlayer {
  private audio: HTMLAudioElement | null = null
  private audioCtx: AudioContext | null = null
  enabled = false
  currentTrack = 'home.wav'
  volume = 0.35

  unlock() {
    if (!this.audioCtx && typeof AudioContext !== 'undefined') {
      try {
        this.audioCtx = new AudioContext()
      } catch {
        /* ignore */
      }
    }
    if (this.audioCtx?.state === 'suspended') {
      void this.audioCtx.resume().catch(() => {})
    }
    if (this.enabled && this.audio && this.audio.paused) {
      void this.audio.play().catch(() => {})
    }
  }

  setVolume(val: number) {
    this.volume = Math.max(0, Math.min(1, val))
    if (this.audio) this.audio.volume = this.volume
  }

  toggle(force?: boolean): boolean {
    this.enabled = force ?? !this.enabled
    if (this.enabled) {
      this.play(this.currentTrack)
    } else {
      this.stop()
    }
    return this.enabled
  }

  play(track = this.currentTrack) {
    this.currentTrack = track
    if (!this.enabled) return
    if (this.audio) {
      this.audio.pause()
      this.audio = null
    }
    const audio = new Audio(assetUrl(`/music/${track}`))
    audio.loop = true
    audio.volume = this.volume
    this.audio = audio
    void audio.play().catch(() => {})
  }

  playIfEnabled(track: string) {
    if (this.enabled && this.currentTrack !== track) {
      this.play(track)
    } else {
      this.currentTrack = track
    }
  }

  stop() {
    if (this.audio) {
      this.audio.pause()
      this.audio = null
    }
  }
}
