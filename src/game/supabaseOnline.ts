import { createClient } from '@supabase/supabase-js';
import type { RealtimeChannel, SupabaseClient } from '@supabase/supabase-js';
import type { ArenaId } from './arenas.ts';
import type { CharacterId } from './characters.ts';
import type {
  AttackKind,
  BirdEntity,
  CombatEvent,
  ElementType,
  FighterPose,
  PowerBlockEntity,
  RoundPhase,
  SlimeEntity,
} from './types.ts';

const ROOM_CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

let cachedClient: SupabaseClient | null = null;
let cachedKeySignature = '';

function getEnvCreds(): { url: string; anonKey: string } {
  const url =
    typeof import.meta !== 'undefined' && import.meta.env?.VITE_SUPABASE_URL
      ? String(import.meta.env.VITE_SUPABASE_URL).trim()
      : '';
  const anonKey =
    typeof import.meta !== 'undefined' && import.meta.env?.VITE_SUPABASE_ANON_KEY
      ? String(import.meta.env.VITE_SUPABASE_ANON_KEY).trim()
      : '';
  return { url, anonKey };
}

export function isSupabaseConfigured(): boolean {
  const { url, anonKey } = getEnvCreds();
  return url.length > 0 && anonKey.length > 0 && /^https?:\/\//i.test(url);
}

export function getSupabaseClient(): SupabaseClient | null {
  const { url, anonKey } = getEnvCreds();
  if (!url || !anonKey || !/^https?:\/\//i.test(url)) {
    return null;
  }
  const sig = `${url}|${anonKey}`;
  if (!cachedClient || cachedKeySignature !== sig) {
    try {
      cachedClient = createClient(url, anonKey, {
        realtime: {
          params: {
            eventsPerSecond: 30,
          },
        },
      });
      cachedKeySignature = sig;
    } catch {
      return null;
    }
  }
  return cachedClient;
}

export function generateRoomCode(): string {
  let code = '';
  for (let i = 0; i < 5; i++) {
    code += ROOM_CODE_CHARS[Math.floor(Math.random() * ROOM_CODE_CHARS.length)];
  }
  return code;
}

export interface OnlineFighterAnimState {
  pose: FighterPose;
  attackKind: AttackKind | null;
  attackTimer: number;
  attackDuration: number;
  comboStep: number;
  comboCount: number;
  guarding: boolean;
  autoBlockReady?: boolean;
  parryWindowTimer: number;
  hurtTimer: number;
  stunTimer: number;
  flashTimer: number;
  dashTimer: number;
  doubleJumpSpin: number;
  shieldActive: boolean;
  powerTimer: number;
  speedTimer: number;
  rageElement: ElementType;
  rageActiveTimer: number;
  wins: number;
}

export interface OnlinePlayerStatePayload {
  slot: 0 | 1;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  hp: number;
  stamina: number;
  artMeter: number;
  state: OnlineFighterAnimState;
  ts: number;
}

export interface OnlineMatchSetupPayload {
  roomCode: string;
  hostName: string;
  hostCharacterId: CharacterId;
  guestName: string;
  guestCharacterId: CharacterId;
  arenaId: ArenaId;
  roundsToWin: number;
  countdownStartTs: number;
}

export interface OnlineCombatHitPayload {
  fromSlot: 0 | 1;
  attackKind: AttackKind;
  comboStep: number;
  facing: 1 | -1;
  hitX: number;
  hitY: number;
  damageMult: number;
  heavyMult: number;
  lungeMult: number;
  powerTimer: number;
}

export interface OnlineCombatClashPayload {
  fromSlot: 0 | 1;
  clashX: number;
  clashY: number;
}

export interface OnlineCombatFxPayload {
  fromSlot: 0 | 1;
  events: CombatEvent[];
}

export interface OnlineRefereePayload {
  round: number;
  roundPhase: RoundPhase;
  phaseTimer: number;
  koFinaleTimer?: number;
  matchTimer: number;
  roundWinner: 0 | 1 | -1 | null;
  matchWinner: 0 | 1 | -1 | null;
  wins0: number;
  wins1: number;
  birds: BirdEntity[];
  slimes: SlimeEntity[];
  powerBlocks: PowerBlockEntity[];
}

export interface OnlineSessionCallbacks {
  onStatusChange: (status: 'connecting' | 'waiting' | 'connected' | 'disconnected') => void;
  onError: (message: string) => void;
  onMatchStart: (setup: OnlineMatchSetupPayload, localSlot: 0 | 1) => void;
  onPlayerState: (payload: OnlinePlayerStatePayload) => void;
  onCombatHit: (payload: OnlineCombatHitPayload) => void;
  onCombatClash: (payload: OnlineCombatClashPayload) => void;
  onCombatFx: (payload: OnlineCombatFxPayload) => void;
  onRefereeState: (payload: OnlineRefereePayload) => void;
  onRematchVote: (slot: 0 | 1) => void;
  onOpponentDisconnected: (message: string) => void;
}

interface PresenceMeta {
  peerId: string;
  role: 'host' | 'guest';
  fighterName: string;
  characterId: CharacterId;
}

export class SupabaseOnlineSession {
  private channel: RealtimeChannel | null = null;
  private peerId: string;
  private role: 'host' | 'guest' = 'host';
  private roomCode = '';
  private hostName = 'RONIN';
  private hostCharacterId: CharacterId = 'default';
  private arenaId: ArenaId = 'moonlit_pagoda';
  private guestPeerId: string | null = null;
  private guestName = 'CHALLENGER';
  private guestCharacterId: CharacterId = 'default';
  private joinedConfirmed = false;
  private joinTimeoutId: number | null = null;
  private opponentEverConnected = false;
  private closed = false;
  private callbacks: OnlineSessionCallbacks;

  constructor(callbacks: OnlineSessionCallbacks) {
    this.callbacks = callbacks;
    this.peerId =
      typeof crypto !== 'undefined' && crypto.randomUUID
        ? crypto.randomUUID()
        : `peer_${Math.random().toString(36).slice(2, 10)}`;
  }

  public getRoomCode(): string {
    return this.roomCode;
  }

  public getRole(): 'host' | 'guest' {
    return this.role;
  }

  public getLocalSlot(): 0 | 1 {
    return this.role === 'host' ? 0 : 1;
  }

  public createRoom(params: {
    fighterName: string;
    characterId: CharacterId;
    arenaId: ArenaId;
  }): string | null {
    const client = getSupabaseClient();
    if (!client) {
      this.callbacks.onError(
        'Online multiplayer requires VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.',
      );
      return null;
    }

    this.disconnect(false);
    this.closed = false;
    this.role = 'host';
    this.roomCode = generateRoomCode();
    this.hostName = params.fighterName.trim().toUpperCase().slice(0, 12) || 'RONIN';
    this.hostCharacterId = params.characterId;
    this.arenaId = params.arenaId;
    this.guestPeerId = null;
    this.opponentEverConnected = false;
    this.joinedConfirmed = true;

    this.callbacks.onStatusChange('connecting');
    this.connectChannel(client, this.roomCode, {
      peerId: this.peerId,
      role: 'host',
      fighterName: this.hostName,
      characterId: this.hostCharacterId,
    });
    return this.roomCode;
  }

  public joinRoom(params: {
    code: string;
    fighterName: string;
    characterId: CharacterId;
  }): void {
    const client = getSupabaseClient();
    if (!client) {
      this.callbacks.onError(
        'Online multiplayer requires VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.',
      );
      return;
    }

    const cleanCode = params.code.trim().toUpperCase().slice(0, 5);
    if (cleanCode.length !== 5) {
      this.callbacks.onError('Enter a valid 5-character room code.');
      return;
    }

    this.disconnect(false);
    this.closed = false;
    this.role = 'guest';
    this.roomCode = cleanCode;
    this.guestName = params.fighterName.trim().toUpperCase().slice(0, 12) || 'CHALLENGER';
    this.guestCharacterId = params.characterId;
    this.guestPeerId = this.peerId;
    this.opponentEverConnected = false;
    this.joinedConfirmed = false;

    this.callbacks.onStatusChange('connecting');
    this.connectChannel(client, cleanCode, {
      peerId: this.peerId,
      role: 'guest',
      fighterName: this.guestName,
      characterId: this.guestCharacterId,
    });

    this.clearJoinTimeout();
    this.joinTimeoutId = window.setTimeout(() => {
      if (!this.joinedConfirmed && !this.closed) {
        this.callbacks.onError('Room not found or host is not waiting in that room.');
        this.disconnect(false);
        this.callbacks.onStatusChange('disconnected');
      }
    }, 5500);
  }

  public triggerHostRematch(): void {
    if (this.role !== 'host' || !this.channel || !this.opponentEverConnected) return;
    const setup: OnlineMatchSetupPayload = {
      roomCode: this.roomCode,
      hostName: this.hostName,
      hostCharacterId: this.hostCharacterId,
      guestName: this.guestName,
      guestCharacterId: this.guestCharacterId,
      arenaId: this.arenaId,
      roundsToWin: 2,
      countdownStartTs: Date.now() + 120,
    };
    this.sendBroadcast('match:start', setup);
    this.callbacks.onMatchStart(setup, 0);
  }

  public sendPlayerState(payload: OnlinePlayerStatePayload): void {
    this.sendBroadcast('player:state', payload);
  }

  public sendCombatHit(payload: OnlineCombatHitPayload): void {
    this.sendBroadcast('combat:hit', payload);
  }

  public sendCombatClash(payload: OnlineCombatClashPayload): void {
    this.sendBroadcast('combat:clash', payload);
  }

  public sendCombatFx(events: CombatEvent[]): void {
    if (events.length === 0) return;
    this.sendBroadcast('combat:fx', {
      fromSlot: this.getLocalSlot(),
      events,
    } satisfies OnlineCombatFxPayload);
  }

  public sendRefereeState(payload: OnlineRefereePayload): void {
    if (this.role !== 'host') return;
    this.sendBroadcast('match:referee', payload);
  }

  public sendRematchVote(): void {
    this.sendBroadcast('match:rematch', { slot: this.getLocalSlot() });
  }

  public disconnect(notifyOpponent = true): void {
    this.clearJoinTimeout();
    const ch = this.channel;
    this.channel = null;
    this.closed = true;
    this.joinedConfirmed = false;
    this.guestPeerId = null;
    this.opponentEverConnected = false;

    if (ch) {
      if (notifyOpponent) {
        try {
          void ch.send({
            type: 'broadcast',
            event: 'player:leave',
            payload: { peerId: this.peerId },
          });
        } catch {
          // ignore
        }
      }
      try {
        void ch.untrack();
      } catch {
        // ignore
      }
      const client = getSupabaseClient();
      if (client) {
        try {
          void client.removeChannel(ch);
        } catch {
          // ignore
        }
      }
    }
  }

  private clearJoinTimeout(): void {
    if (this.joinTimeoutId !== null) {
      window.clearTimeout(this.joinTimeoutId);
      this.joinTimeoutId = null;
    }
  }

  private sendBroadcast(event: string, payload: unknown): void {
    if (!this.channel || this.closed) return;
    void this.channel.send({
      type: 'broadcast',
      event,
      payload,
    });
  }

  private connectChannel(
    client: SupabaseClient,
    code: string,
    presenceMeta: PresenceMeta,
  ): void {
    const channel = client.channel(`bladebound:room:${code}`, {
      config: {
        broadcast: { self: false, ack: false },
        presence: { key: this.peerId },
      },
    });
    this.channel = channel;

    channel
      .on('broadcast', { event: 'guest:hello' }, ({ payload }) => {
        if (this.closed || this.role !== 'host') return;
        const data = payload as {
          peerId?: string;
          fighterName?: string;
          characterId?: CharacterId;
        };
        if (!data?.peerId || data.peerId === this.peerId) return;
        if (this.guestPeerId && this.guestPeerId !== data.peerId) {
          this.sendBroadcast('room:full', { targetPeerId: data.peerId });
          return;
        }
        this.guestPeerId = data.peerId;
        this.guestName =
          (data.fighterName || 'CHALLENGER').toUpperCase().slice(0, 12) || 'CHALLENGER';
        this.guestCharacterId = data.characterId || 'default';
        this.opponentEverConnected = true;

        const setup: OnlineMatchSetupPayload = {
          roomCode: this.roomCode,
          hostName: this.hostName,
          hostCharacterId: this.hostCharacterId,
          guestName: this.guestName,
          guestCharacterId: this.guestCharacterId,
          arenaId: this.arenaId,
          roundsToWin: 2,
          countdownStartTs: Date.now() + 120,
        };
        this.callbacks.onStatusChange('connected');
        this.sendBroadcast('match:start', setup);
        this.callbacks.onMatchStart(setup, 0);
      })
      .on('broadcast', { event: 'room:full' }, ({ payload }) => {
        const data = payload as { targetPeerId?: string };
        if (data?.targetPeerId === this.peerId && !this.joinedConfirmed) {
          this.clearJoinTimeout();
          this.callbacks.onError('Room is already full (2/2 fighters).');
          this.disconnect(false);
          this.callbacks.onStatusChange('disconnected');
        }
      })
      .on('broadcast', { event: 'match:start' }, ({ payload }) => {
        if (this.closed || this.role !== 'guest') return;
        const setup = payload as OnlineMatchSetupPayload;
        if (!setup || setup.roomCode !== this.roomCode) return;
        this.clearJoinTimeout();
        this.joinedConfirmed = true;
        this.opponentEverConnected = true;
        this.hostName = setup.hostName;
        this.hostCharacterId = setup.hostCharacterId;
        this.arenaId = setup.arenaId;
        this.callbacks.onStatusChange('connected');
        this.callbacks.onMatchStart(setup, 1);
      })
      .on('broadcast', { event: 'player:state' }, ({ payload }) => {
        if (this.closed) return;
        const state = payload as OnlinePlayerStatePayload;
        if (state && state.slot !== this.getLocalSlot()) {
          this.callbacks.onPlayerState(state);
        }
      })
      .on('broadcast', { event: 'combat:hit' }, ({ payload }) => {
        if (this.closed) return;
        const hit = payload as OnlineCombatHitPayload;
        if (hit && hit.fromSlot !== this.getLocalSlot()) {
          this.callbacks.onCombatHit(hit);
        }
      })
      .on('broadcast', { event: 'combat:clash' }, ({ payload }) => {
        if (this.closed) return;
        const clash = payload as OnlineCombatClashPayload;
        if (clash && clash.fromSlot !== this.getLocalSlot()) {
          this.callbacks.onCombatClash(clash);
        }
      })
      .on('broadcast', { event: 'combat:fx' }, ({ payload }) => {
        if (this.closed) return;
        const fx = payload as OnlineCombatFxPayload;
        if (fx && fx.fromSlot !== this.getLocalSlot()) {
          this.callbacks.onCombatFx(fx);
        }
      })
      .on('broadcast', { event: 'match:referee' }, ({ payload }) => {
        if (this.closed || this.role !== 'guest') return;
        this.callbacks.onRefereeState(payload as OnlineRefereePayload);
      })
      .on('broadcast', { event: 'match:rematch' }, ({ payload }) => {
        if (this.closed) return;
        const data = payload as { slot?: 0 | 1 };
        if (data && (data.slot === 0 || data.slot === 1)) {
          this.callbacks.onRematchVote(data.slot);
        }
      })
      .on('broadcast', { event: 'player:leave' }, ({ payload }) => {
        if (this.closed) return;
        const data = payload as { peerId?: string };
        if (data?.peerId && data.peerId !== this.peerId && this.opponentEverConnected) {
          this.opponentEverConnected = false;
          this.callbacks.onOpponentDisconnected('Opponent disconnected from the room.');
        }
      })
      .on('presence', { event: 'leave' }, ({ key, leftPresences }) => {
        if (this.closed || !this.opponentEverConnected) return;
        const leftHostOrGuest =
          (this.role === 'host' && key === this.guestPeerId) ||
          (this.role === 'guest' &&
            Array.isArray(leftPresences) &&
            leftPresences.some((p) => (p as unknown as PresenceMeta).role === 'host'));
        if (leftHostOrGuest) {
          this.opponentEverConnected = false;
          this.callbacks.onOpponentDisconnected('Opponent disconnected from the room.');
        }
      })
      .subscribe((status) => {
        if (this.closed) return;
        if (status === 'SUBSCRIBED') {
          void channel.track(presenceMeta);
          if (this.role === 'host') {
            this.callbacks.onStatusChange('waiting');
          } else {
            // Check if room already has 2 peers before introducing ourselves
            const state = channel.presenceState<PresenceMeta>();
            const otherPeers = Object.keys(state).filter((k) => k !== this.peerId);
            if (otherPeers.length >= 2) {
              this.clearJoinTimeout();
              this.callbacks.onError('Room is already full (2/2 fighters).');
              this.disconnect(false);
              this.callbacks.onStatusChange('disconnected');
              return;
            }
            this.sendBroadcast('guest:hello', {
              peerId: this.peerId,
              fighterName: this.guestName,
              characterId: this.guestCharacterId,
            });
          }
        } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          this.clearJoinTimeout();
          this.callbacks.onError('Could not connect to Supabase Realtime.');
          this.callbacks.onStatusChange('disconnected');
        }
      });
  }
}
