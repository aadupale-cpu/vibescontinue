import type { NetMessage, TransportAdapter, TransportStatus } from './types'

function encodeSdp(desc: RTCSessionDescription | null): string {
  return btoa(unescape(encodeURIComponent(JSON.stringify(desc))))
}

function decodeSdp(raw: string): RTCSessionDescriptionInit {
  const trimmed = raw.trim()
  if (trimmed.startsWith('{')) {
    return JSON.parse(trimmed) as RTCSessionDescriptionInit
  }
  return JSON.parse(decodeURIComponent(escape(atob(trimmed)))) as RTCSessionDescriptionInit
}

function waitIceGathering(pc: RTCPeerConnection, timeoutMs = 1500): Promise<void> {
  if (pc.iceGatheringState === 'complete') return Promise.resolve()
  return new Promise((resolve) => {
    const timer = setTimeout(resolve, timeoutMs)
    const onChange = () => {
      if (pc.iceGatheringState === 'complete') {
        clearTimeout(timer)
        pc.removeEventListener('icegatheringstatechange', onChange)
        resolve()
      }
    }
    pc.addEventListener('icegatheringstatechange', onChange)
  })
}

export class WebRtcLanTransport implements TransportAdapter {
  readonly mode = 'lan-p2p' as const
  connected = false
  private pc: RTCPeerConnection | null = null
  private channel: RTCDataChannel | null = null
  private handler?: (msg: NetMessage) => void
  private statusHandler?: (status: TransportStatus) => void

  async createOffer(): Promise<string> {
    this.close()
    this.pc = new RTCPeerConnection({ iceServers: [] })
    this.channel = this.pc.createDataChannel('origins-sync')
    this.wireChannel(this.channel)
    this.statusHandler?.('waiting')
    const offer = await this.pc.createOffer()
    await this.pc.setLocalDescription(offer)
    await waitIceGathering(this.pc)
    return encodeSdp(this.pc.localDescription)
  }

  async acceptOffer(offerCode: string): Promise<string> {
    this.close()
    this.pc = new RTCPeerConnection({ iceServers: [] })
    this.pc.ondatachannel = (ev) => this.wireChannel(ev.channel)
    this.statusHandler?.('waiting')
    await this.pc.setRemoteDescription(decodeSdp(offerCode))
    const answer = await this.pc.createAnswer()
    await this.pc.setLocalDescription(answer)
    await waitIceGathering(this.pc)
    return encodeSdp(this.pc.localDescription)
  }

  async acceptAnswer(answerCode: string): Promise<void> {
    if (!this.pc) throw new Error('PeerConnection not initialized')
    await this.pc.setRemoteDescription(decodeSdp(answerCode))
  }

  private wireChannel(dc: RTCDataChannel) {
    this.channel = dc
    dc.onopen = () => {
      this.connected = true
      this.statusHandler?.('connected')
    }
    dc.onclose = () => {
      this.connected = false
      this.statusHandler?.('disconnected')
    }
    dc.onmessage = (ev) => {
      try {
        const parsed = JSON.parse(String(ev.data)) as NetMessage
        this.handler?.(parsed)
      } catch {
        /* ignore malformed packet */
      }
    }
  }

  send(msg: NetMessage) {
    if (this.channel?.readyState === 'open') {
      this.channel.send(JSON.stringify(msg))
    }
  }

  onMessage(handler: (msg: NetMessage) => void) {
    this.handler = handler
  }

  onStatus(handler: (status: TransportStatus) => void) {
    this.statusHandler = handler
  }

  close() {
    this.channel?.close()
    this.pc?.close()
    this.channel = null
    this.pc = null
    this.connected = false
  }
}
