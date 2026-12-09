import type { BattleRuleset, TeamSide } from '../engine'

export type GameMode = 'solo-ai' | 'pass-and-play' | 'lan-p2p'

export type LanRole = 'host' | 'guest'

export type TransportStatus = 'idle' | 'waiting' | 'connected' | 'disconnected'

export type NetMessage =
  | { type: 'HELLO'; role: LanRole }
  | { type: 'INIT_MATCH'; seed: number; ruleset?: BattleRuleset }
  | { type: 'PLAY_CARD'; side: TeamSide; cardUid: string; targetId?: string }
  | { type: 'KEEP_CARD'; side: TeamSide; cardUid: string }
  | { type: 'RESOLVE_CHOICE'; selectedUids: string[] }
  | { type: 'END_TURN'; side: TeamSide; stateHash: string }
  | { type: 'REMATCH'; seed: number; ruleset?: BattleRuleset }

export interface TransportAdapter {
  mode: GameMode
  connected: boolean
  send(msg: NetMessage): void
  onMessage(handler: (msg: NetMessage) => void): void
  onStatus?(handler: (status: TransportStatus) => void): void
  close(): void
}
