import type { LanRole } from '../net'

export class LanModal {
  private root: HTMLElement
  private statusEl: HTMLElement
  private roomInput: HTMLInputElement
  private offerOut: HTMLTextAreaElement
  private answerIn: HTMLTextAreaElement
  private offerIn: HTMLTextAreaElement
  private answerOut: HTMLTextAreaElement

  onStartBroadcast?: (role: LanRole, room: string) => void
  onWebRtcCreateOffer?: () => Promise<string>
  onWebRtcAcceptOffer?: (offerCode: string) => Promise<string>
  onWebRtcAcceptAnswer?: (answerCode: string) => Promise<void>
  onDisconnect?: () => void

  constructor(parent: HTMLElement) {
    this.root = document.createElement('div')
    this.root.id = 'lan-modal'
    this.root.className = 'pile-modal hidden'
    this.root.innerHTML = `
      <div class="wood-modal-card lan-modal-card">
        <div class="pile-modal-head">
          <h3>Serverless LAN P2P</h3>
          <button id="lan-close-btn" type="button" class="wood-pill">Close</button>
        </div>
        <div id="lan-status" class="lan-status">Not connected — all assets load locally; only tiny JSON moves transmit over LAN.</div>

        <section class="lan-section">
          <h4>Option A — Instant 2-Tab BroadcastChannel</h4>
          <div class="lan-row">
            <label>Room <input id="lan-room" type="text" value="local-1" /></label>
            <button id="bc-host-btn" type="button" class="glossy-btn is-play lan-sm-btn">Host (P1)</button>
            <button id="bc-join-btn" type="button" class="wood-pill">Join (P2)</button>
          </div>
        </section>

        <section class="lan-section">
          <h4>Option B — Offline WebRTC DataChannel (iceServers: [])</h4>
          <div class="lan-grid">
            <div class="lan-col">
              <strong>Host (Player 1)</strong>
              <button id="rtc-offer-btn" type="button" class="glossy-btn is-end-turn lan-sm-btn">1. Create Offer</button>
              <textarea id="rtc-offer-out" rows="2" readonly placeholder="Offer code appears here…"></textarea>
              <button id="rtc-copy-offer" type="button" class="wood-pill lan-big-btn">📋 Copy Offer</button>
              <textarea id="rtc-answer-in" rows="2" placeholder="2. Paste Guest Answer code here…"></textarea>
              <div class="lan-btn-row">
                <button id="rtc-paste-answer" type="button" class="wood-pill lan-big-btn">📥 Paste Answer</button>
                <button id="rtc-connect-btn" type="button" class="glossy-btn is-play lan-sm-btn">3. Connect</button>
              </div>
            </div>
            <div class="lan-col">
              <strong>Guest (Player 2)</strong>
              <textarea id="rtc-offer-in" rows="2" placeholder="1. Paste Host Offer code here…"></textarea>
              <div class="lan-btn-row">
                <button id="rtc-paste-offer" type="button" class="wood-pill lan-big-btn">📥 Paste Offer</button>
                <button id="rtc-accept-btn" type="button" class="glossy-btn is-end-turn lan-sm-btn">2. Make Answer</button>
              </div>
              <textarea id="rtc-answer-out" rows="2" readonly placeholder="Answer code appears here…"></textarea>
              <button id="rtc-copy-answer" type="button" class="wood-pill lan-big-btn">📋 Copy Answer</button>
            </div>
          </div>
        </section>

        <div class="lan-footer">
          <button id="lan-disconnect-btn" type="button" class="wood-pill">Disconnect</button>
        </div>
      </div>
    `
    parent.appendChild(this.root)

    this.statusEl = this.q('#lan-status')
    this.roomInput = this.q('#lan-room')
    this.offerOut = this.q('#rtc-offer-out')
    this.answerIn = this.q('#rtc-answer-in')
    this.offerIn = this.q('#rtc-offer-in')
    this.answerOut = this.q('#rtc-answer-out')

    this.q('#lan-close-btn').addEventListener('click', () => this.hide())
    this.q('#lan-disconnect-btn').addEventListener('click', () => {
      this.onDisconnect?.()
      this.setStatus('Disconnected')
    })

    this.q('#bc-host-btn').addEventListener('click', () => {
      this.onStartBroadcast?.('host', this.roomInput.value.trim() || 'local-1')
    })
    this.q('#bc-join-btn').addEventListener('click', () => {
      this.onStartBroadcast?.('guest', this.roomInput.value.trim() || 'local-1')
    })

    this.q('#rtc-offer-btn').addEventListener('click', async () => {
      if (!this.onWebRtcCreateOffer) return
      this.setStatus('Gathering local ICE candidates…')
      try {
        this.offerOut.value = await this.onWebRtcCreateOffer()
        this.setStatus('Offer ready — tap Copy Offer and send to Guest (P2)')
      } catch (err) {
        this.setStatus(`Offer failed: ${err instanceof Error ? err.message : String(err)}`)
      }
    })

    this.q('#rtc-copy-offer').addEventListener('click', async () => {
      if (!this.offerOut.value) return
      await navigator.clipboard?.writeText(this.offerOut.value).catch(() => {})
      this.setStatus('Offer copied to clipboard!')
    })

    this.q('#rtc-paste-answer').addEventListener('click', async () => {
      try {
        const text = await navigator.clipboard?.readText()
        if (text) {
          this.answerIn.value = text.trim()
          this.setStatus('Answer pasted — tap Connect!')
        }
      } catch {
        this.setStatus('Clipboard read blocked — paste manually into Answer box')
      }
    })

    this.q('#rtc-paste-offer').addEventListener('click', async () => {
      try {
        const text = await navigator.clipboard?.readText()
        if (text) {
          this.offerIn.value = text.trim()
          this.setStatus('Offer pasted — tap Make Answer!')
        }
      } catch {
        this.setStatus('Clipboard read blocked — paste manually into Offer box')
      }
    })

    this.q('#rtc-accept-btn').addEventListener('click', async () => {
      if (!this.onWebRtcAcceptOffer || !this.offerIn.value.trim()) return
      this.setStatus('Generating WebRTC Answer…')
      try {
        this.answerOut.value = await this.onWebRtcAcceptOffer(this.offerIn.value.trim())
        this.setStatus('Answer ready — tap Copy Answer and send to Host (P1)')
      } catch (err) {
        this.setStatus(`Accept Offer failed: ${err instanceof Error ? err.message : String(err)}`)
      }
    })

    this.q('#rtc-copy-answer').addEventListener('click', async () => {
      if (!this.answerOut.value) return
      await navigator.clipboard?.writeText(this.answerOut.value).catch(() => {})
      this.setStatus('Answer copied to clipboard!')
    })

    this.q('#rtc-connect-btn').addEventListener('click', async () => {
      if (!this.onWebRtcAcceptAnswer || !this.answerIn.value.trim()) return
      try {
        await this.onWebRtcAcceptAnswer(this.answerIn.value.trim())
        this.setStatus('Connecting WebRTC DataChannel…')
      } catch (err) {
        this.setStatus(`Connect failed: ${err instanceof Error ? err.message : String(err)}`)
      }
    })
  }

  private q<T extends HTMLElement>(sel: string): T {
    const el = this.root.querySelector<T>(sel)
    if (!el) throw new Error(`Missing LAN modal element: ${sel}`)
    return el
  }

  show() {
    this.root.classList.remove('hidden')
  }

  hide() {
    this.root.classList.add('hidden')
  }

  setStatus(text: string) {
    this.statusEl.textContent = text
  }
}
