import type { GameMode, NetMessage, TransportAdapter } from './types'

export class LocalTransport implements TransportAdapter {
  connected = true
  private handler?: (msg: NetMessage) => void

  constructor(readonly mode: Exclude<GameMode, 'lan-webrtc'> = 'solo-ai') {}

  send(msg: NetMessage) {
    this.handler?.(msg)
  }

  onMessage(handler: (msg: NetMessage) => void) {
    this.handler = handler
  }

  close() {
    this.connected = false
  }
}
