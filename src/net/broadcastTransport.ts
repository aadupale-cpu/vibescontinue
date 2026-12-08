import type { LanRole, NetMessage, TransportAdapter, TransportStatus } from './types'

export class BroadcastLanTransport implements TransportAdapter {
  readonly mode = 'lan-p2p' as const
  connected = false
  role: LanRole = 'host'

  private channel: BroadcastChannel | null = null
  private handler?: (msg: NetMessage) => void
  private statusHandler?: (status: TransportStatus) => void
  private retryTimer?: ReturnType<typeof setInterval>

  start(role: LanRole, room = 'local-1') {
    this.close()
    this.role = role
    const ch = new BroadcastChannel(`vibeathon-origins-lan-${room}`)
    this.channel = ch
    this.setStatus('waiting')

    ch.onmessage = (ev) => {
      const msg = ev.data as NetMessage
      if (!msg || typeof msg.type !== 'string') return

      if (msg.type === 'HELLO' && msg.role === 'guest' && this.role === 'host') {
        this.connected = true
        this.setStatus('connected')
        this.handler?.(msg)
        return
      }

      if (msg.type === 'INIT_MATCH' && this.role === 'guest') {
        this.stopRetry()
        this.connected = true
        this.setStatus('connected')
      }

      this.handler?.(msg)
    }

    if (role === 'guest') {
      const sendHello = () => this.channel?.postMessage({ type: 'HELLO', role: 'guest' })
      sendHello()
      this.retryTimer = setInterval(sendHello, 500)
    }
  }

  private stopRetry() {
    if (this.retryTimer) {
      clearInterval(this.retryTimer)
      this.retryTimer = undefined
    }
  }

  private setStatus(status: TransportStatus) {
    this.statusHandler?.(status)
  }

  send(msg: NetMessage) {
    this.channel?.postMessage(msg)
  }

  onMessage(handler: (msg: NetMessage) => void) {
    this.handler = handler
  }

  onStatus(handler: (status: TransportStatus) => void) {
    this.statusHandler = handler
  }

  close() {
    this.stopRetry()
    this.channel?.close()
    this.channel = null
    this.connected = false
    this.setStatus('disconnected')
  }
}
