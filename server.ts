import express from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { Server as SocketIOServer } from 'socket.io';
import { EMPTY_INPUT } from './src/game/types.ts';
import type { CombatEvent, MatchState, OnlineRoomInfo, PlayerInput } from './src/game/types.ts';
import {
  computeBotInput,
  createBotMemory,
  createCoopExtremeMatch,
  createMatchState,
  serializeSnapshot,
  stepCoopExtremeMatch,
  stepMatch,
} from './src/game/simulation.ts';
import type { BotMemory } from './src/game/simulation.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

const QUICK_MATCH_BOT_DELAY_MS = 10_000;
const BOT_NAMES = ['KAZE', 'SHIRO', 'KENJI', 'SORA', 'KURO', 'TAKA', 'HANA', 'RYU'];

interface RoomPlayer {
  socketId: string;
  slot: 0 | 1;
  name: string;
  input: PlayerInput;
  rematchReady: boolean;
  isBot?: boolean;
}

interface GameRoom {
  code: string;
  mode: 'pvp' | 'coop';
  isQuickMatch?: boolean;
  quickMatchTimer?: ReturnType<typeof setTimeout> | null;
  players: [RoomPlayer | null, RoomPlayer | null];
  status: 'waiting' | 'playing' | 'match_over';
  match: MatchState | null;
  botMem1: BotMemory;
  botMem2: BotMemory;
  opponentBotMem: BotMemory;
  lastStepAt: number;
  broadcastTick: number;
}

const rooms = new Map<string, GameRoom>();
const socketToRoom = new Map<string, { code: string; slot: 0 | 1 }>();
let quickMatchQueueId: string | null = null;

function pickBotName(excludeName: string): string {
  const upper = excludeName.toUpperCase();
  const pool = BOT_NAMES.filter((n) => n !== upper);
  return pool[Math.floor(Math.random() * pool.length)] ?? 'KAZE';
}

function clearQuickMatchTimer(room: GameRoom): void {
  if (room.quickMatchTimer) {
    clearTimeout(room.quickMatchTimer);
    room.quickMatchTimer = null;
  }
}

function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let attempt = 0; attempt < 40; attempt++) {
    code = '';
    for (let i = 0; i < 4; i++) {
      code += chars[Math.floor(Math.random() * chars.length)];
    }
    if (!rooms.has(code)) return code;
  }
  return `R${Date.now().toString(36).slice(-3).toUpperCase()}`;
}

function sanitizeName(raw: unknown, fallback: string): string {
  if (typeof raw !== 'string') return fallback;
  const cleaned = raw.trim().replace(/[^a-zA-Z0-9 _-]/g, '').slice(0, 12);
  return cleaned || fallback;
}

function sanitizeInput(raw: unknown): PlayerInput {
  if (!raw || typeof raw !== 'object') return { ...EMPTY_INPUT };
  const r = raw as Record<string, unknown>;
  return {
    left: Boolean(r.left),
    right: Boolean(r.right),
    up: Boolean(r.up),
    down: Boolean(r.down),
    slash: Boolean(r.slash),
    upSlash: Boolean(r.upSlash),
    heavy: Boolean(r.heavy),
    lunge: Boolean(r.lunge),
  };
}

function buildRoomInfo(room: GameRoom, slot: 0 | 1): OnlineRoomInfo {
  const list: OnlineRoomInfo['players'] = [];
  for (const p of room.players) {
    if (p) {
      list.push({
        slot: p.slot,
        name: p.name,
        connected: true,
        rematchReady: p.rematchReady,
        isBot: Boolean(p.isBot),
      });
    }
  }
  return {
    code: room.code,
    mode: room.mode,
    playerSlot: slot,
    isQuickMatch: Boolean(room.isQuickMatch),
    isBotMatch: room.players.some((p) => Boolean(p?.isBot)),
    players: list,
    status: room.status,
  };
}

function emitRoomState(io: SocketIOServer, room: GameRoom): void {
  for (const p of room.players) {
    if (p && !p.isBot) {
      io.to(p.socketId).emit('room:update', buildRoomInfo(room, p.slot));
    }
  }
}

function startRoomMatch(io: SocketIOServer, room: GameRoom): void {
  const p0 = room.players[0];
  const p1 = room.players[1];
  if (!p0 || !p1) return;
  clearQuickMatchTimer(room);
  if (quickMatchQueueId === p0.socketId || quickMatchQueueId === p1.socketId) {
    quickMatchQueueId = null;
  }
  p0.rematchReady = false;
  p1.rematchReady = false;
  p0.input = { ...EMPTY_INPUT };
  p1.input = { ...EMPTY_INPUT };
  room.status = 'playing';
  room.botMem1 = createBotMemory();
  room.botMem2 = createBotMemory();
  room.opponentBotMem = createBotMemory();
  room.match =
    room.mode === 'coop'
      ? createCoopExtremeMatch(p0.name, p1.name)
      : createMatchState(p0.name, p1.name, 1, 0, 0);
  room.lastStepAt = Date.now();
  room.broadcastTick = 0;
  emitRoomState(io, room);
  io.to(room.code).emit('match:start', serializeSnapshot(room.match));
}

function leaveCurrentRoom(io: SocketIOServer, socketId: string): void {
  if (quickMatchQueueId === socketId) {
    quickMatchQueueId = null;
  }
  const ref = socketToRoom.get(socketId);
  if (!ref) return;
  socketToRoom.delete(socketId);

  const room = rooms.get(ref.code);
  if (!room) return;
  clearQuickMatchTimer(room);

  room.players[ref.slot] = null;
  const remaining = room.players[ref.slot === 0 ? 1 : 0];
  if (!remaining || remaining.isBot) {
    rooms.delete(room.code);
    return;
  }

  room.match = null;
  room.status = 'waiting';
  remaining.rematchReady = false;
  io.to(remaining.socketId).emit('room:opponentLeft', {
    message: 'Opponent disconnected',
  });
  emitRoomState(io, room);
}

async function bootstrap() {
  const app = express();
  const server = http.createServer(app);

  const io = new SocketIOServer(server, {
    cors: { origin: '*' },
    transports: ['websocket', 'polling'],
  });

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, activeRooms: rooms.size });
  });

  io.on('connection', (socket) => {
    socket.on('room:create', (payload: { name?: string; mode?: 'pvp' | 'coop' } | undefined) => {
      leaveCurrentRoom(io, socket.id);
      const code = generateRoomCode();
      const name = sanitizeName(payload?.name, 'AZURE');
      const roomMode: 'pvp' | 'coop' = payload?.mode === 'coop' ? 'coop' : 'pvp';
      const room: GameRoom = {
        code,
        mode: roomMode,
        players: [
          { socketId: socket.id, slot: 0, name, input: { ...EMPTY_INPUT }, rematchReady: false },
          null,
        ],
        status: 'waiting',
        match: null,
        botMem1: createBotMemory(),
        botMem2: createBotMemory(),
        opponentBotMem: createBotMemory(),
        lastStepAt: Date.now(),
        broadcastTick: 0,
      };
      rooms.set(code, room);
      socketToRoom.set(socket.id, { code, slot: 0 });
      socket.join(code);
      socket.emit('room:joined', buildRoomInfo(room, 0));
    });

    socket.on('room:join', (payload: { code?: string; name?: string } | undefined) => {
      const code = typeof payload?.code === 'string' ? payload.code.trim().toUpperCase() : '';
      const room = rooms.get(code);
      if (!room) {
        socket.emit('room:error', { message: `Room ${code || '????'} not found` });
        return;
      }
      if (room.players[0] && room.players[1]) {
        socket.emit('room:error', { message: 'Room is already full' });
        return;
      }

      leaveCurrentRoom(io, socket.id);
      const slot: 0 | 1 = room.players[0] === null ? 0 : 1;
      const name = sanitizeName(payload?.name, slot === 0 ? 'AZURE' : 'CRIMSON');
      room.players[slot] = {
        socketId: socket.id,
        slot,
        name,
        input: { ...EMPTY_INPUT },
        rematchReady: false,
      };
      socketToRoom.set(socket.id, { code, slot });
      socket.join(code);
      socket.emit('room:joined', buildRoomInfo(room, slot));

      if (room.players[0] && room.players[1]) {
        startRoomMatch(io, room);
      } else {
        emitRoomState(io, room);
      }
    });

    socket.on('room:quickmatch', (payload: { name?: string } | undefined) => {
      leaveCurrentRoom(io, socket.id);
      const name = sanitizeName(payload?.name, 'RONIN');

      // Find an open waiting room first if any
      if (quickMatchQueueId && quickMatchQueueId !== socket.id) {
        const partnerRef = socketToRoom.get(quickMatchQueueId);
        const partnerRoom = partnerRef ? rooms.get(partnerRef.code) : undefined;
        quickMatchQueueId = null;
        if (partnerRoom && partnerRoom.status === 'waiting' && (!partnerRoom.players[0] || !partnerRoom.players[1])) {
          const slot: 0 | 1 = partnerRoom.players[0] === null ? 0 : 1;
          partnerRoom.players[slot] = {
            socketId: socket.id,
            slot,
            name,
            input: { ...EMPTY_INPUT },
            rematchReady: false,
          };
          socketToRoom.set(socket.id, { code: partnerRoom.code, slot });
          socket.join(partnerRoom.code);
          socket.emit('room:joined', buildRoomInfo(partnerRoom, slot));
          startRoomMatch(io, partnerRoom);
          return;
        }
      }

      // Otherwise create a room, enter quick queue, and fall back to a bot after 10 seconds
      const code = generateRoomCode();
      const room: GameRoom = {
        code,
        mode: 'pvp',
        isQuickMatch: true,
        quickMatchTimer: null,
        players: [
          { socketId: socket.id, slot: 0, name, input: { ...EMPTY_INPUT }, rematchReady: false },
          null,
        ],
        status: 'waiting',
        match: null,
        botMem1: createBotMemory(),
        botMem2: createBotMemory(),
        opponentBotMem: createBotMemory(),
        lastStepAt: Date.now(),
        broadcastTick: 0,
      };
      rooms.set(code, room);
      socketToRoom.set(socket.id, { code, slot: 0 });
      quickMatchQueueId = socket.id;
      socket.join(code);
      socket.emit('room:joined', buildRoomInfo(room, 0));

      room.quickMatchTimer = setTimeout(() => {
        room.quickMatchTimer = null;
        if (!rooms.has(room.code) || room.status !== 'waiting') return;
        const p0 = room.players[0];
        if (!p0 || p0.isBot || room.players[1] !== null) return;
        if (quickMatchQueueId === p0.socketId) {
          quickMatchQueueId = null;
        }
        room.players[1] = {
          socketId: '__bot__',
          slot: 1,
          name: pickBotName(p0.name),
          input: { ...EMPTY_INPUT },
          rematchReady: true,
          isBot: true,
        };
        startRoomMatch(io, room);
      }, QUICK_MATCH_BOT_DELAY_MS);
    });

    socket.on('player:input', (rawInput: unknown) => {
      const ref = socketToRoom.get(socket.id);
      if (!ref) return;
      const room = rooms.get(ref.code);
      if (!room) return;
      const player = room.players[ref.slot];
      if (!player) return;
      player.input = sanitizeInput(rawInput);
    });

    socket.on('match:rematch', () => {
      const ref = socketToRoom.get(socket.id);
      if (!ref) return;
      const room = rooms.get(ref.code);
      if (!room) return;
      const player = room.players[ref.slot];
      if (!player) return;
      player.rematchReady = true;
      for (const p of room.players) {
        if (p?.isBot) p.rematchReady = true;
      }
      emitRoomState(io, room);
      if (room.players[0]?.rematchReady && room.players[1]?.rematchReady) {
        startRoomMatch(io, room);
      }
    });

    socket.on('room:leave', () => {
      leaveCurrentRoom(io, socket.id);
    });

    socket.on('disconnect', () => {
      leaveCurrentRoom(io, socket.id);
    });
  });

  // Server-authoritative 60Hz game loop for all active online rooms
  const TICK_MS = 1000 / 60;
  setInterval(() => {
    const now = Date.now();
    for (const room of rooms.values()) {
      if (room.status !== 'playing' || !room.match) continue;
      const p0 = room.players[0];
      const p1 = room.players[1];
      if (!p0 || !p1) continue;

      const dt = Math.min((now - room.lastStepAt) / 1000, 0.05);
      room.lastStepAt = now;

      if (p1.isBot) {
        p1.input =
          room.match.roundPhase === 'FIGHT'
            ? computeBotInput(room.match.fighters[1], room.match.fighters[0], room.opponentBotMem, dt, 0.64)
            : { ...EMPTY_INPUT };
      }

      const events: CombatEvent[] =
        room.mode === 'coop'
          ? stepCoopExtremeMatch(room.match, p0.input, p1.input, room.botMem1, room.botMem2, dt)
          : stepMatch(room.match, p0.input, p1.input, dt, false);
      if (events.length > 0) {
        io.to(room.code).emit('combat:events', events);
      }

      if (room.match.roundPhase === 'MATCH_END') {
        room.status = 'match_over';
        io.to(room.code).emit('match:state', serializeSnapshot(room.match));
        emitRoomState(io, room);
        continue;
      }

      room.broadcastTick += 1;
      if (room.broadcastTick % 2 === 0 || events.length > 0) {
        io.to(room.code).emit('match:state', serializeSnapshot(room.match));
      }
    }
  }, TICK_MS);

  // Mount Vite middleware in dev or serve built SPA in prod
  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.use((_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Bladebound server running on http://localhost:${PORT}`);
  });
}

bootstrap().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
