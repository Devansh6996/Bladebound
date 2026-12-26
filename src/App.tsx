import { useEffect, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Crown,
  Keyboard,
  Laugh,
  Lock,
  Music,
  Pause,
  Play,
  RotateCcw,
  Settings,
  Skull,
  Swords,
  User,
  Users,
  Volume2,
  VolumeX,
  Wifi,
  X,
} from 'lucide-react';
import { PixelAvatar } from './components/PixelAvatar.tsx';
import { ARENAS } from './game/arenas.ts';
import type { ArenaId } from './game/arenas.ts';
import { RetroAudioEngine } from './game/audio.ts';
import { CHARACTER_LIST, CHARACTERS } from './game/characters.ts';
import type { CharacterId } from './game/characters.ts';
import { KeyboardInputTracker } from './game/input.ts';
import { PixelArenaRenderer } from './game/renderer.ts';
import { preloadFighterSprites } from './game/sprites.ts';
import {
  AVATAR_PRESETS,
  cloneDefaultScheme,
  CONTROL_ACTIONS,
  formatKeyCode,
  formatLocalHints,
  formatPrimaryHints,
  loadKeyBindings,
  loadProfile,
  saveKeyBindings,
  saveProfile,
} from './game/settings.ts';
import type {
  AllKeyBindings,
  ControlSchemeKey,
  PlayerProfile,
} from './game/settings.ts';
import {
  applyIncomingOnlineClash,
  applyIncomingOnlineHit,
  applyOnlineRefereePayload,
  computeBotInput,
  createBotMemory,
  createCoopExtremeMatch,
  createMatchState,
  createOnlineMatchState,
  createStoryLevelMatch,
  createTripleBossMatch,
  extractOnlinePlayerState,
  extractOnlineRefereePayload,
  stepCoopExtremeMatch,
  stepGauntletMatch,
  stepMatch,
  stepOnlineMatch,
  stepTripleBossMatch,
} from './game/simulation.ts';
import type { RemoteTargetSnapshot } from './game/simulation.ts';
import {
  getStoryLevel,
  loadStoryProgress,
  resetStoryProgress,
  saveStoryProgress,
  STORY_ACT_NAMES,
  STORY_LEVELS,
} from './game/storyLevels.ts';
import type { StoryProgress } from './game/storyLevels.ts';
import {
  isSupabaseConfigured,
  SupabaseOnlineSession,
} from './game/supabaseOnline.ts';
import type { OnlineMatchSetupPayload } from './game/supabaseOnline.ts';
import { ARENA_H, ARENA_W } from './game/types.ts';
import type {
  ElementType,
  GameMode,
  MatchState,
  PlayerInput,
  RoundPhase,
  ScreenPhase,
} from './game/types.ts';

const TRIPLE_BOSS_BEST_KEY = 'bladebound_triple_boss_best_ms';

function loadTripleBossBestMs(): number | null {
  try {
    const raw = localStorage.getItem(TRIPLE_BOSS_BEST_KEY);
    if (!raw) return null;
    const n = Number(raw);
    return Number.isFinite(n) && n > 0 ? Math.round(n) : null;
  } catch {
    return null;
  }
}

function saveTripleBossBestMs(ms: number): void {
  try {
    localStorage.setItem(TRIPLE_BOSS_BEST_KEY, String(Math.round(ms)));
  } catch {
    // ignore storage errors
  }
}

function formatSpeedrunTime(ms: number | null): string {
  if (ms === null || !Number.isFinite(ms) || ms < 0) return '--:--.--';
  const totalCs = Math.floor(ms / 10);
  const cs = totalCs % 100;
  const totalSec = Math.floor(totalCs / 100);
  const sec = totalSec % 60;
  const min = Math.floor(totalSec / 60);
  return `${String(min).padStart(2, '0')}:${String(sec).padStart(2, '0')}.${String(cs).padStart(2, '0')}`;
}

interface HudView {
  round: number;
  roundsToWin: number;
  roundPhase: RoundPhase;
  phaseTimer: number;
  timerInt: number;
  roundWinner: 0 | 1 | -1 | null;
  matchWinner: 0 | 1 | -1 | null;
  coopMode?: boolean;
  tripleBossMode?: boolean;
  tripleBossElapsedMs?: number;
  tripleBosses?: {
    id: string;
    name: string;
    hp: number;
    maxHp: number;
    ko: boolean;
    enraged?: boolean;
  }[];
  gauntletLabel?: string;
  gauntletSubLabel?: string;
  gauntletTransition?: number;
  storyLevel?: number;
  waveIndex?: number;
  totalWaves?: number;
  activeBossId?: 'crimson_fang' | 'shadow_shogun' | 'blood_moon_rex';
  isDinoBoss?: boolean;
  rexEnraged?: boolean;
  extraEnemy?: {
    name: string;
    hp: number;
    maxHp: number;
  };
  extraEnemies?: {
    name: string;
    hp: number;
    maxHp: number;
  }[];
  coopEnemies?: {
    name: string;
    hp: number;
    maxHp: number;
    isDino: boolean;
    isKage: boolean;
  }[];
  p0: {
    name: string;
    hp: number;
    maxHp: number;
    trailHp: number;
    guard: number;
    staminaFlash?: boolean;
    wins: number;
    combo: number;
    powerTimer: number;
    speedTimer: number;
    shieldActive: boolean;
    rage: number;
    maxRage: number;
    rageElement: ElementType;
  };
  p1: {
    name: string;
    hp: number;
    maxHp: number;
    trailHp: number;
    guard: number;
    staminaFlash?: boolean;
    wins: number;
    combo: number;
    powerTimer: number;
    speedTimer: number;
    shieldActive: boolean;
    rage: number;
    maxRage: number;
    rageElement: ElementType;
  };
}

function buildHud(m: MatchState): HudView {
  const f0 = m.fighters[0];
  const f1 = m.fighters[1];
  const extraEnemies =
    !m.coopMode && !m.tripleBossMode && m.extraEnemies && m.extraEnemies.length > 0
      ? m.extraEnemies.map((e) => ({ name: e.name, hp: e.hp, maxHp: e.maxHp }))
      : undefined;
  const extra = extraEnemies?.[0];
  const activeBossId =
    !m.tripleBossMode &&
    (f1.bossId === 'crimson_fang' ||
      f1.bossId === 'shadow_shogun' ||
      f1.bossId === 'blood_moon_rex')
      ? f1.bossId
      : undefined;
  const coopEnemies = m.coopMode && m.extraEnemies
    ? m.extraEnemies.map((e) => ({
        name: e.name,
        hp: e.hp,
        maxHp: e.maxHp,
        isDino: e.archetype === 'dino',
        isKage: e.archetype === 'kage',
      }))
    : undefined;
  const tripleBosses = m.tripleBossMode
    ? [m.fighters[1], ...(m.extraEnemies ?? [])].map((e) => ({
        id: e.bossId ?? e.name,
        name: e.name,
        hp: Math.max(0, e.hp),
        maxHp: e.maxHp,
        ko: e.hp <= 0,
        enraged: e.bossId === 'blood_moon_rex' ? Boolean(m.rexBoss?.enraged) : false,
      }))
    : undefined;
  const anyDino = f1.archetype === 'dino' || Boolean(m.extraEnemies?.some((e) => e.archetype === 'dino'));
  return {
    round: m.round,
    roundsToWin: m.roundsToWin,
    roundPhase: m.roundPhase,
    phaseTimer: m.phaseTimer,
    timerInt: Math.ceil(m.matchTimer),
    roundWinner: m.roundWinner,
    matchWinner: m.matchWinner,
    coopMode: m.coopMode,
    tripleBossMode: m.tripleBossMode,
    tripleBossElapsedMs: m.tripleBossElapsedMs ?? 0,
    tripleBosses,
    gauntletLabel: m.gauntletLabel,
    gauntletSubLabel: m.gauntletSubLabel,
    gauntletTransition: m.gauntletTransition,
    storyLevel: m.storyLevel,
    waveIndex: m.waveIndex,
    totalWaves: m.totalWaves,
    activeBossId,
    isDinoBoss: anyDino,
    rexEnraged: Boolean(m.rexBoss?.enraged),
    extraEnemy: extra ? { name: extra.name, hp: extra.hp, maxHp: extra.maxHp } : undefined,
    extraEnemies,
    coopEnemies,
    p0: {
      name: f0.name,
      hp: f0.hp,
      maxHp: f0.maxHp,
      trailHp: f0.trailHp,
      guard: f0.guardMeter,
      staminaFlash: (f0.staminaFlashTimer ?? 0) > 0,
      wins: f0.roundsWon,
      combo: f0.comboCount,
      powerTimer: f0.powerTimer,
      speedTimer: f0.speedTimer,
      shieldActive: f0.shieldActive,
      rage: f0.rage,
      maxRage: f0.maxRage,
      rageElement: f0.rageElement,
    },
    p1: {
      name: f1.name,
      hp: f1.hp,
      maxHp: f1.maxHp,
      trailHp: f1.trailHp,
      guard: f1.guardMeter,
      staminaFlash: (f1.staminaFlashTimer ?? 0) > 0,
      wins: f1.roundsWon,
      combo: f1.comboCount,
      powerTimer: f1.powerTimer,
      speedTimer: f1.speedTimer,
      shieldActive: f1.shieldActive,
      rage: f1.rage,
      maxRage: f1.maxRage,
      rageElement: f1.rageElement,
    },
  };
}

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioRef = useRef<RetroAudioEngine | null>(null);
  const rendererRef = useRef<PixelArenaRenderer | null>(null);
  const inputRef = useRef<KeyboardInputTracker | null>(null);

  const matchRef = useRef<MatchState>(createMatchState('AZURE', 'CRIMSON', 1, 0, 0));
  const modeRef = useRef<GameMode>('demo');
  const screenRef = useRef<ScreenPhase>('TITLE');
  const bot0Ref = useRef(createBotMemory());
  const bot1Ref = useRef(createBotMemory());
  const bot2Ref = useRef(createBotMemory());
  const bot3Ref = useRef(createBotMemory());
  const storyLevelRef = useRef<number>(1);
  const hudThrottleRef = useRef(0);

  // Supabase Realtime Broadcast online refs
  const onlineSessionRef = useRef<SupabaseOnlineSession | null>(null);
  const onlineSlotRef = useRef<0 | 1>(0);
  const remoteTargetRef = useRef<RemoteTargetSnapshot | null>(null);
  const lastStateEmitRef = useRef<number>(0);
  const lastRefereeEmitRef = useRef<number>(0);
  const rematchVotesRef = useRef<{ 0: boolean; 1: boolean }>({ 0: false, 1: false });

  const [screen, setScreen] = useState<ScreenPhase>('TITLE');
  const [mode, setMode] = useState<GameMode>('demo');
  const [storyProgress, setStoryProgress] = useState<StoryProgress>(() => loadStoryProgress());
  const [selectedStoryLevel, setSelectedStoryLevel] = useState<number>(() => {
    const p = loadStoryProgress();
    return Math.max(1, Math.min(STORY_LEVELS.length, p.unlockedLevel));
  });
  const [unlockAllTest, setUnlockAllTest] = useState(false);
  const [progressResetFlash, setProgressResetFlash] = useState(false);
  const [tripleBossBestMs, setTripleBossBestMs] = useState<number | null>(() => loadTripleBossBestMs());
  const [tripleBossNewRecord, setTripleBossNewRecord] = useState(false);
  const [tripleBossClearMs, setTripleBossClearMs] = useState<number | null>(null);
  const [hud, setHud] = useState<HudView>(() => buildHud(matchRef.current));
  const [musicOn, setMusicOn] = useState(true);
  const [sfxOn, setSfxOn] = useState(true);
  const [memeOn, setMemeOn] = useState(true);
  const [showControlHint, setShowControlHint] = useState(false);
  const lastInteractionRef = useRef<number>(Date.now());
  const idlePausedRef = useRef<boolean>(false);
  const musicOnRef = useRef<boolean>(musicOn);
  musicOnRef.current = musicOn;

  // Player profile & custom key bindings (persisted in localStorage)
  const [profile, setProfile] = useState<PlayerProfile>(() => loadProfile());
  const playerName = profile.name;
  const setPlayerName = (nextName: string) =>
    setProfile((prev) => ({ ...prev, name: nextName.slice(0, 12) }));
  const [keyBindings, setKeyBindings] = useState<AllKeyBindings>(() => loadKeyBindings());
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsTab, setSettingsTab] = useState<'profile' | 'controls'>('profile');
  const [controlSchemeTab, setControlSchemeTab] = useState<ControlSchemeKey>('primary');
  const [rebindingAction, setRebindingAction] = useState<keyof PlayerInput | null>(null);
  const [rebindNotice, setRebindNotice] = useState('');
  const [profileSavedFlash, setProfileSavedFlash] = useState(false);

  const [p2Name, setP2Name] = useState(() => {
    try {
      return localStorage.getItem('bladebound_p2_name') || 'CRIMSON';
    } catch {
      return 'CRIMSON';
    }
  });
  const [localSetupKind, setLocalSetupKind] = useState<'local' | 'coopLocal'>('local');
  const prevRoundPhaseRef = useRef<string>('FIGHT');
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [onlineCharId, setOnlineCharId] = useState<CharacterId>('default');
  const [onlineArenaId, setOnlineArenaId] = useState<ArenaId>('moonlit_pagoda');
  const [onlineStatus, setOnlineStatus] = useState<
    'idle' | 'connecting' | 'waiting' | 'connected' | 'disconnected'
  >('idle');
  const [onlineRoomCode, setOnlineRoomCode] = useState('');
  const [onlineSetup, setOnlineSetup] = useState<OnlineMatchSetupPayload | null>(null);
  const [onlineRematchReady, setOnlineRematchReady] = useState<{ 0: boolean; 1: boolean }>({
    0: false,
    1: false,
  });
  const [onlineError, setOnlineError] = useState('');
  const [onlineDisconnectedMsg, setOnlineDisconnectedMsg] = useState('');
  const [copiedCode, setCopiedCode] = useState(false);
  const [isTouchDevice, setIsTouchDevice] = useState(false);
  const supabaseReady = isSupabaseConfigured();

  useEffect(() => {
    setIsTouchDevice(
      typeof window !== 'undefined' &&
        (window.matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window),
    );
  }, []);

  // Keep refs synchronized with React state
  useEffect(() => {
    screenRef.current = screen;
    modeRef.current = mode;
    storyLevelRef.current = selectedStoryLevel;

    const audio = audioRef.current;
    if (audio) {
      if (
        screen === 'TITLE' ||
        screen === 'SOLO_SETUP' ||
        screen === 'LOCAL_SETUP' ||
        screen === 'ONLINE_LOBBY' ||
        screen === 'PAUSED' ||
        screen === 'MATCH_OVER'
      ) {
        audio.setMusicIntensity('calm');
      } else {
        const m = matchRef.current;
        const lowHp =
          m.fighters[0].hp <= m.fighters[0].maxHp * 0.35 ||
          m.fighters[1].hp <= m.fighters[1].maxHp * 0.35;
        audio.setMusicIntensity(lowHp || m.matchTimer <= 15 ? 'intense' : 'battle');
      }
    }
  }, [screen, mode, selectedStoryLevel]);

  // Persist player profile (syncs bladebound_name for full compatibility)
  useEffect(() => {
    saveProfile(profile);
  }, [profile]);

  // Persist & apply custom key bindings
  useEffect(() => {
    saveKeyBindings(keyBindings);
    inputRef.current?.setBindings(keyBindings);
  }, [keyBindings]);

  // Pause game input while Settings modal or key capture is open
  useEffect(() => {
    inputRef.current?.setCapturePaused(settingsOpen || Boolean(rebindingAction));
  }, [settingsOpen, rebindingAction]);

  // Key capture listener when rebinding an action in Settings > Controls
  useEffect(() => {
    if (!settingsOpen || !rebindingAction) return;
    const captureKey = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (e.repeat) return;
      if (e.code === 'Escape') {
        setRebindingAction(null);
        setRebindNotice('CANCELLED');
        return;
      }
      const code = e.code;
      setKeyBindings((prev) => {
        const scheme = { ...prev[controlSchemeTab] };
        const previousKey = scheme[rebindingAction];
        const conflictEntry = CONTROL_ACTIONS.find(
          (a) => a.key !== rebindingAction && scheme[a.key] === code,
        );
        scheme[rebindingAction] = code;
        if (conflictEntry) {
          scheme[conflictEntry.key] = previousKey;
          setRebindNotice(
            `BOUND ${formatKeyCode(code)} · SWAPPED WITH ${conflictEntry.label}`,
          );
        } else {
          const targetLabel =
            CONTROL_ACTIONS.find((a) => a.key === rebindingAction)?.label ||
            rebindingAction.toUpperCase();
          setRebindNotice(`${targetLabel} → ${formatKeyCode(code)}`);
        }
        return {
          ...prev,
          [controlSchemeTab]: scheme,
        };
      });
      setRebindingAction(null);
    };
    window.addEventListener('keydown', captureKey, true);
    return () => window.removeEventListener('keydown', captureKey, true);
  }, [settingsOpen, rebindingAction, controlSchemeTab]);

  useEffect(() => {
    if (!rebindNotice) return;
    const t = window.setTimeout(() => setRebindNotice(''), 2600);
    return () => window.clearTimeout(t);
  }, [rebindNotice]);

  useEffect(() => {
    if (!profileSavedFlash) return;
    const t = window.setTimeout(() => setProfileSavedFlash(false), 1800);
    return () => window.clearTimeout(t);
  }, [profileSavedFlash]);

  useEffect(() => {
    try {
      localStorage.setItem('bladebound_p2_name', p2Name.slice(0, 12));
    } catch {
      // ignore storage failure
    }
  }, [p2Name]);

  // Initialize game engine, renderer, audio, input, and Socket.io client
  useEffect(() => {
    preloadFighterSprites();
    const audio = new RetroAudioEngine();
    const renderer = new PixelArenaRenderer();
    const tracker = new KeyboardInputTracker();
    tracker.setBindings(loadKeyBindings());
    audioRef.current = audio;
    rendererRef.current = renderer;
    inputRef.current = tracker;
    tracker.attach();

    // Start title demo directly in FIGHT phase so swords clash live behind title
    const demoMatch = createMatchState('AZURE', 'CRIMSON', 1, 0, 0);
    demoMatch.roundPhase = 'FIGHT';
    matchRef.current = demoMatch;

    // Unlock Web Audio on first user gesture
    const unlockOnce = () => {
      audio.unlock();
      window.removeEventListener('pointerdown', unlockOnce);
      window.removeEventListener('keydown', unlockOnce);
    };
    window.addEventListener('pointerdown', unlockOnce);
    window.addEventListener('keydown', unlockOnce);

    // Initialize Supabase Realtime Broadcast session for 1v1 Play Online
    const session = new SupabaseOnlineSession({
      onStatusChange: (status) => {
        setOnlineStatus(status);
      },
      onError: (msg) => {
        setOnlineError(msg);
      },
      onMatchStart: (setup, localSlot) => {
        const m = createOnlineMatchState(setup);
        matchRef.current = m;
        prevRoundPhaseRef.current = m.roundPhase;
        onlineSlotRef.current = localSlot;
        remoteTargetRef.current = null;
        lastStateEmitRef.current = 0;
        lastRefereeEmitRef.current = 0;
        rematchVotesRef.current = { 0: false, 1: false };
        setOnlineSetup(setup);
        setOnlineRoomCode(setup.roomCode);
        setOnlineRematchReady({ 0: false, 1: false });
        setOnlineDisconnectedMsg('');
        setOnlineError('');
        renderer.resetEffects(m);
        setMode('online');
        setScreen('PLAYING');
        setShowControlHint(true);
        setHud(buildHud(m));
        audio.unlock();
        audio.setMusicIntensity('battle');
        audio.handleEvent({ kind: 'roundStart', x: 320, y: 150 });
      },
      onPlayerState: (payload) => {
        remoteTargetRef.current = {
          payload,
          receivedAtPerf: performance.now(),
        };
      },
      onCombatHit: (hit) => {
        if (modeRef.current !== 'online') return;
        const m = matchRef.current;
        const localSlot = onlineSlotRef.current;
        const { events: evts, outgoingClash } = applyIncomingOnlineHit(m, localSlot, hit);
        if (evts.length > 0) {
          renderer.ingestEvents(evts);
          for (const e of evts) audio.handleEvent(e);
          const fxOnly = evts.filter((e) => e.kind !== 'clash' && e.kind !== 'koSlam');
          if (fxOnly.length > 0) {
            session.sendCombatFx(fxOnly);
          }
        }
        if (outgoingClash) {
          session.sendCombatClash(outgoingClash);
        }
        session.sendPlayerState(extractOnlinePlayerState(m.fighters[localSlot]));
        lastStateEmitRef.current = performance.now();
      },
      onCombatClash: (clash) => {
        if (modeRef.current !== 'online') return;
        const m = matchRef.current;
        const localSlot = onlineSlotRef.current;
        const evts = applyIncomingOnlineClash(m, localSlot, clash);
        if (evts.length > 0) {
          renderer.ingestEvents(evts);
          for (const e of evts) audio.handleEvent(e);
          session.sendPlayerState(extractOnlinePlayerState(m.fighters[localSlot]));
          lastStateEmitRef.current = performance.now();
        }
      },
      onCombatFx: (fx) => {
        if (modeRef.current !== 'online') return;
        renderer.ingestEvents(fx.events);
        for (const e of fx.events) audio.handleEvent(e);
      },
      onRefereeState: (ref) => {
        if (modeRef.current !== 'online' || onlineSlotRef.current !== 1) return;
        const m = matchRef.current;
        const roundChanged = applyOnlineRefereePayload(m, ref);
        if (roundChanged) {
          remoteTargetRef.current = null;
          audio.handleEvent({ kind: 'roundStart', x: 320, y: 150 });
        }
        if (ref.roundPhase === 'MATCH_END' && screenRef.current !== 'MATCH_OVER') {
          setScreen('MATCH_OVER');
          setHud(buildHud(m));
        }
      },
      onRematchVote: (slot) => {
        rematchVotesRef.current[slot] = true;
        setOnlineRematchReady({ ...rematchVotesRef.current });
        if (
          onlineSlotRef.current === 0 &&
          rematchVotesRef.current[0] &&
          rematchVotesRef.current[1]
        ) {
          session.triggerHostRematch();
        }
      },
      onOpponentDisconnected: (msg) => {
        setOnlineDisconnectedMsg(msg || 'Opponent Disconnected');
        setOnlineError(msg || 'Opponent Disconnected');
      },
    });
    onlineSessionRef.current = session;

    // Auto-check URL ?room=CODE invite link
    try {
      const params = new URLSearchParams(window.location.search);
      const invite = params.get('room');
      if (invite && invite.trim().length >= 3) {
        setJoinCodeInput(invite.trim().toUpperCase().slice(0, 5));
        setScreen('ONLINE_LOBBY');
      }
    } catch {
      // ignore URL parsing errors
    }

    // Main 60fps simulation & render loop
    let rafId = 0;
    let lastTs = performance.now();

    const frame = (ts: number) => {
      const rawDt = Math.min((ts - lastTs) / 1000, 0.05);
      lastTs = ts;

      const curMode = modeRef.current;
      const curScreen = screenRef.current;
      const m = matchRef.current;

      if (
        curScreen === 'PLAYING' ||
        curScreen === 'TITLE' ||
        curScreen === 'SOLO_SETUP' ||
        curScreen === 'LOCAL_SETUP' ||
        curScreen === 'ONLINE_LOBBY'
      ) {
        if (
          curMode === 'demo' ||
          curScreen === 'TITLE' ||
          curScreen === 'SOLO_SETUP' ||
          curScreen === 'LOCAL_SETUP' ||
          curScreen === 'ONLINE_LOBBY'
        ) {
          const i0 = computeBotInput(m.fighters[0], m.fighters[1], bot0Ref.current, rawDt, 0.7);
          const i1 = computeBotInput(m.fighters[1], m.fighters[0], bot1Ref.current, rawDt, 0.7);
          const evts = stepMatch(m, i0, i1, rawDt, true);
          renderer.ingestEvents(evts);
          // Quiet ambient particles/clashes without loud SFX on title
        } else if (curMode === 'solo') {
          const i0 = tracker.readPrimaryInput();
          const evts = stepGauntletMatch(
            m,
            i0,
            bot1Ref.current,
            bot2Ref.current,
            rawDt,
            bot3Ref.current,
          );
          renderer.ingestEvents(evts);
          for (const e of evts) audio.handleEvent(e);
          if (m.roundPhase === 'MATCH_END') {
            if (m.matchWinner === 0 && m.storyLevel) {
              const clearedId = m.storyLevel;
              setStoryProgress((prev) => {
                const nextCleared = prev.clearedLevels.includes(clearedId)
                  ? prev.clearedLevels
                  : [...prev.clearedLevels, clearedId].sort((a, b) => a - b);
                const nextUnlocked = Math.min(
                  STORY_LEVELS.length,
                  Math.max(prev.unlockedLevel, clearedId + 1),
                );
                const nextUnlockedChars = [...(prev.unlockedCharacters ?? ['default'])];
                if (clearedId === 10 && !nextUnlockedChars.includes('primal_blade')) {
                  nextUnlockedChars.push('primal_blade');
                }
                const updated: StoryProgress = {
                  unlockedLevel: nextUnlocked,
                  clearedLevels: nextCleared,
                  unlockedCharacters: nextUnlockedChars,
                };
                saveStoryProgress(updated);
                return updated;
              });
            }
            setScreen('MATCH_OVER');
            setHud(buildHud(m));
          }
        } else if (curMode === 'local') {
          const i0 = tracker.readLocalP1Input();
          const i1 = tracker.readLocalP2Input();
          const evts = stepMatch(m, i0, i1, rawDt, false);
          renderer.ingestEvents(evts);
          for (const e of evts) audio.handleEvent(e);
          if (m.roundPhase === 'MATCH_END') {
            setScreen('MATCH_OVER');
            setHud(buildHud(m));
          }
        } else if (curMode === 'coopLocal') {
          const i0 = tracker.readLocalP1Input();
          const i1 = tracker.readLocalP2Input();
          const evts = stepCoopExtremeMatch(m, i0, i1, bot1Ref.current, bot2Ref.current, rawDt);
          renderer.ingestEvents(evts);
          for (const e of evts) audio.handleEvent(e);
          if (m.roundPhase === 'MATCH_END') {
            setScreen('MATCH_OVER');
            setHud(buildHud(m));
          }
        } else if (curMode === 'tripleBoss') {
          const i0 = tracker.readPrimaryInput();
          const evts = stepTripleBossMatch(
            m,
            i0,
            bot1Ref.current,
            bot2Ref.current,
            bot3Ref.current,
            rawDt,
          );
          renderer.ingestEvents(evts);
          for (const e of evts) audio.handleEvent(e);
          if (m.roundPhase === 'MATCH_END') {
            const clearMs = Math.max(0, Math.round(m.tripleBossElapsedMs ?? 0));
            setTripleBossClearMs(clearMs);
            if (m.matchWinner === 0) {
              const savedBest = loadTripleBossBestMs();
              if (savedBest === null || clearMs < savedBest) {
                saveTripleBossBestMs(clearMs);
                setTripleBossBestMs(clearMs);
                setTripleBossNewRecord(true);
              } else {
                setTripleBossNewRecord(false);
              }
            } else {
              setTripleBossNewRecord(false);
            }
            setScreen('MATCH_OVER');
            setHud(buildHud(m));
          }
        } else if (curMode === 'online' && curScreen === 'PLAYING') {
          const localInput = tracker.readPrimaryInput();
          const localSlot = onlineSlotRef.current;
          const isHost = localSlot === 0;
          const { events, outgoingHits, outgoingClash, refereeDirty } = stepOnlineMatch(
            m,
            localSlot,
            isHost,
            localInput,
            remoteTargetRef.current,
            rawDt,
            ts,
          );
          renderer.ingestEvents(events);
          for (const e of events) audio.handleEvent(e);

          if (outgoingClash) {
            session.sendCombatClash(outgoingClash);
          }
          const fxToShare = events.filter(
            (e) => e.kind !== 'step' && e.kind !== 'clash' && e.kind !== 'koSlam',
          );
          if (fxToShare.length > 0) {
            session.sendCombatFx(fxToShare);
          }
          for (const hit of outgoingHits) {
            session.sendCombatHit(hit);
          }

          const startedSwing = events.some((e) => e.kind === 'swing' || e.kind === 'lunge');
          if (
            ts - lastStateEmitRef.current >= 50 ||
            outgoingHits.length > 0 ||
            outgoingClash !== null ||
            startedSwing
          ) {
            session.sendPlayerState(extractOnlinePlayerState(m.fighters[localSlot]));
            lastStateEmitRef.current = ts;
          }
          if (isHost && (refereeDirty || ts - lastRefereeEmitRef.current >= 160)) {
            session.sendRefereeState(extractOnlineRefereePayload(m));
            lastRefereeEmitRef.current = ts;
          }
          if (m.roundPhase === 'MATCH_END') {
            setScreen('MATCH_OVER');
            setHud(buildHud(m));
          }
        }

        // Dynamic music intensity shift & FIGHT! audio punch on INTRO -> FIGHT
        if (curScreen === 'PLAYING') {
          if (prevRoundPhaseRef.current === 'INTRO' && m.roundPhase === 'FIGHT') {
            audio.playFightGo();
          }
          const intense = curMode === 'tripleBoss'
            ? m.fighters[0].hp <= 140 || Boolean(m.rexBoss?.enraged)
            : m.fighters[0].hp <= 70 || m.fighters[1].hp <= 70 || m.matchTimer <= 15;
          audio.setMusicIntensity(intense ? 'intense' : 'battle');
        }
        prevRoundPhaseRef.current = m.roundPhase;

        renderer.updateVisuals(m, rawDt);
      } else {
        renderer.updateVisuals(m, rawDt * 0.25);
      }

      // Draw crisp pixel frame
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          renderer.render(
            ctx,
            m,
            curScreen === 'TITLE' ||
              curScreen === 'SOLO_SETUP' ||
              curScreen === 'LOCAL_SETUP' ||
              curScreen === 'ONLINE_LOBBY',
          );
        }
      }

      // Throttled HUD React sync (faster in Triple Boss for smooth stopwatch centiseconds)
      hudThrottleRef.current += rawDt;
      const hudInterval = curMode === 'tripleBoss' ? 0.032 : 0.05;
      if (curScreen === 'PLAYING' && hudThrottleRef.current >= hudInterval) {
        hudThrottleRef.current = 0;
        setHud(buildHud(m));
      }

      rafId = window.requestAnimationFrame(frame);
    };

    rafId = window.requestAnimationFrame(frame);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('pointerdown', unlockOnce);
      window.removeEventListener('keydown', unlockOnce);
      tracker.detach();
      session.disconnect(true);
      audio.dispose();
    };
  }, []);
 
  // Auto-idle BGM timeout (2 minutes / 120,000ms) with passive interaction tracking
  useEffect(() => {
    lastInteractionRef.current = Date.now();

    const handleInteraction = () => {
      lastInteractionRef.current = Date.now();
      if (idlePausedRef.current) {
        idlePausedRef.current = false;
        if (musicOnRef.current && audioRef.current) {
          audioRef.current.setIdlePaused(false);
        }
      }
    };

    const events = ['keydown', 'pointerdown', 'touchstart', 'wheel'] as const;
    const opts = { passive: true };
    for (const evt of events) {
      window.addEventListener(evt, handleInteraction, opts);
    }

    const intervalId = window.setInterval(() => {
      const now = Date.now();
      if (!idlePausedRef.current && musicOnRef.current) {
        if (now - lastInteractionRef.current >= 120000) {
          const audio = audioRef.current;
          if (audio && audio.isMusicPlaying()) {
            idlePausedRef.current = true;
            audio.setIdlePaused(true);
          }
        }
      }
    }, 1000);

    return () => {
      for (const evt of events) {
        window.removeEventListener(evt, handleInteraction);
      }
      window.clearInterval(intervalId);
    };
  }, []);

  // Auto-hide transient bottom key hint 4.5s after match starts
  useEffect(() => {
    if (!showControlHint) return;
    const t = window.setTimeout(() => setShowControlHint(false), 4500);
    return () => window.clearTimeout(t);
  }, [showControlHint]);

  // Global keyboard shortcuts (Esc Pause / Close Settings, Enter start from Title)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        (e.target instanceof HTMLElement && e.target.isContentEditable)
      ) {
        return;
      }
      if (rebindingAction) return;
      if (e.code === 'Escape') {
        if (settingsOpen) {
          setSettingsOpen(false);
          setRebindingAction(null);
          return;
        }
        if (screenRef.current === 'PLAYING' && modeRef.current !== 'online') {
          setScreen('PAUSED');
        } else if (screenRef.current === 'PAUSED') {
          setScreen('PLAYING');
        } else if (
          screenRef.current === 'ONLINE_LOBBY' ||
          screenRef.current === 'SOLO_SETUP' ||
          screenRef.current === 'LOCAL_SETUP'
        ) {
          handleReturnTitle();
        }
      } else if (e.code === 'Enter' && screenRef.current === 'TITLE' && !settingsOpen) {
        openSoloSetup();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const openSettings = (tab: 'profile' | 'controls' = 'profile') => {
    audioRef.current?.unlock();
    setSettingsTab(tab);
    setRebindingAction(null);
    setRebindNotice('');
    setSettingsOpen(true);
  };

  const closeSettings = () => {
    setRebindingAction(null);
    setSettingsOpen(false);
  };

  const toggleMusic = () => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.unlock();
    const next = !musicOn;
    musicOnRef.current = next;
    idlePausedRef.current = false;
    lastInteractionRef.current = Date.now();
    audio.setIdlePaused(false);
    audio.setMusicEnabled(next);
    setMusicOn(next);
  };

  const toggleSfx = () => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.unlock();
    const next = !sfxOn;
    audio.setSfxEnabled(next);
    setSfxOn(next);
  };

  const toggleMeme = () => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.unlock();
    const next = !memeOn;
    audio.setMemeEnabled(next);
    setMemeOn(next);
  };

  const openSoloSetup = () => {
    audioRef.current?.unlock();
    setScreen('SOLO_SETUP');
  };

  const formatFighterName = (raw: string, fallback: string) =>
    (raw.trim() || fallback).toUpperCase().slice(0, 12);

  const openLocalSetup = (kind: 'local' | 'coopLocal') => {
    audioRef.current?.unlock();
    setLocalSetupKind(kind);
    setScreen('LOCAL_SETUP');
  };

  const startStoryLevel = (levelId: number) => {
    audioRef.current?.unlock();
    const clampedId = Math.max(1, Math.min(STORY_LEVELS.length, levelId));
    const level = getStoryLevel(clampedId);
    setSelectedStoryLevel(clampedId);
    storyLevelRef.current = clampedId;
    const pName = formatFighterName(playerName, 'RONIN');
    const m = createStoryLevelMatch(level, pName);
    matchRef.current = m;
    prevRoundPhaseRef.current = m.roundPhase;
    bot1Ref.current = createBotMemory();
    bot2Ref.current = createBotMemory();
    bot3Ref.current = createBotMemory();
    rendererRef.current?.resetEffects(m);
    setMode('solo');
    setScreen('PLAYING');
    setShowControlHint(true);
    setHud(buildHud(m));
    audioRef.current?.handleEvent({ kind: 'roundStart', x: 320, y: 150 });
  };

  const startSoloMatch = () => startStoryLevel(storyLevelRef.current);

  const handleResetStoryProgress = () => {
    const fresh = resetStoryProgress();
    setStoryProgress(fresh);
    setUnlockAllTest(false);
    setSelectedStoryLevel(1);
    storyLevelRef.current = 1;
    setProgressResetFlash(true);
    window.setTimeout(() => setProgressResetFlash(false), 1400);
  };

  const openStoryLevelSelect = () => {
    audioRef.current?.unlock();
    const demo = createMatchState('AZURE', 'CRIMSON', 1, 0, 0);
    demo.roundPhase = 'FIGHT';
    matchRef.current = demo;
    rendererRef.current?.resetEffects(demo);
    setMode('demo');
    setScreen('SOLO_SETUP');
  };

  const startLocalMatch = () => {
    audioRef.current?.unlock();
    const n1 = formatFighterName(playerName, 'AZURE');
    const n2 = formatFighterName(p2Name, 'CRIMSON');
    const m = createMatchState(n1, n2, 1, 0, 0);
    matchRef.current = m;
    prevRoundPhaseRef.current = m.roundPhase;
    rendererRef.current?.resetEffects(m);
    setMode('local');
    setScreen('PLAYING');
    setShowControlHint(true);
    setHud(buildHud(m));
    audioRef.current?.handleEvent({ kind: 'roundStart', x: 320, y: 150 });
  };

  const startCoopLocalMatch = () => {
    audioRef.current?.unlock();
    const n1 = formatFighterName(playerName, 'AZURE');
    const n2 = formatFighterName(p2Name, 'JADE');
    const m = createCoopExtremeMatch(n1, n2);
    matchRef.current = m;
    prevRoundPhaseRef.current = m.roundPhase;
    bot1Ref.current = createBotMemory();
    bot2Ref.current = createBotMemory();
    rendererRef.current?.resetEffects(m);
    setMode('coopLocal');
    setScreen('PLAYING');
    setShowControlHint(true);
    setHud(buildHud(m));
    audioRef.current?.handleEvent({ kind: 'roundStart', x: 320, y: 150 });
  };

  const startTripleBossMatch = () => {
    audioRef.current?.unlock();
    const selectedChar: CharacterId =
      unlockAllTest || (storyProgress.unlockedCharacters?.includes(onlineCharId) ?? false)
        ? onlineCharId
        : 'default';
    const pName = formatFighterName(playerName, 'RONIN');
    const m = createTripleBossMatch(pName, selectedChar);
    matchRef.current = m;
    prevRoundPhaseRef.current = m.roundPhase;
    bot1Ref.current = createBotMemory();
    bot2Ref.current = createBotMemory();
    bot3Ref.current = createBotMemory();
    setTripleBossNewRecord(false);
    setTripleBossClearMs(null);
    rendererRef.current?.resetEffects(m);
    setMode('tripleBoss');
    setScreen('PLAYING');
    setShowControlHint(true);
    setHud(buildHud(m));
    audioRef.current?.handleEvent({ kind: 'roundStart', x: 320, y: 150 });
  };

  const openOnlineLobby = () => {
    audioRef.current?.unlock();
    setOnlineError('');
    setOnlineDisconnectedMsg('');
    setScreen('ONLINE_LOBBY');
  };

  const handleCreateRoom = () => {
    audioRef.current?.unlock();
    setOnlineError('');
    setOnlineDisconnectedMsg('');
    const code = onlineSessionRef.current?.createRoom({
      fighterName: formatFighterName(playerName, 'RONIN'),
      characterId: onlineCharId,
      arenaId: onlineArenaId,
    });
    if (code) {
      setOnlineRoomCode(code);
    }
  };

  const handleJoinRoom = () => {
    const code = joinCodeInput.trim().toUpperCase();
    if (code.length !== 5) {
      setOnlineError('Enter a 5-character room code.');
      return;
    }
    audioRef.current?.unlock();
    setOnlineError('');
    setOnlineDisconnectedMsg('');
    setOnlineRoomCode(code);
    onlineSessionRef.current?.joinRoom({
      code,
      fighterName: formatFighterName(playerName, 'CHALLENGER'),
      characterId: onlineCharId,
    });
  };

  const handleCancelOnlineWait = () => {
    onlineSessionRef.current?.disconnect(true);
    setOnlineStatus('idle');
    setOnlineRoomCode('');
    setOnlineSetup(null);
    setOnlineDisconnectedMsg('');
    setOnlineError('');
  };

  const handleCopyInvite = () => {
    if (!onlineRoomCode) return;
    navigator.clipboard?.writeText(onlineRoomCode).catch(() => {});
    setCopiedCode(true);
    window.setTimeout(() => setCopiedCode(false), 1800);
  };

  const handleRematch = () => {
    if (mode === 'online') {
      const slot = onlineSlotRef.current;
      rematchVotesRef.current[slot] = true;
      setOnlineRematchReady({ ...rematchVotesRef.current });
      onlineSessionRef.current?.sendRematchVote();
      if (
        slot === 0 &&
        rematchVotesRef.current[0] &&
        rematchVotesRef.current[1]
      ) {
        onlineSessionRef.current?.triggerHostRematch();
      }
      return;
    }
    if (mode === 'solo') startSoloMatch();
    else if (mode === 'local') startLocalMatch();
    else if (mode === 'coopLocal') startCoopLocalMatch();
    else if (mode === 'tripleBoss') startTripleBossMatch();
  };

  const handleReturnTitle = () => {
    onlineSessionRef.current?.disconnect(true);
    setOnlineStatus('idle');
    setOnlineRoomCode('');
    setOnlineSetup(null);
    setOnlineRematchReady({ 0: false, 1: false });
    setOnlineDisconnectedMsg('');
    setOnlineError('');
    const demo = createMatchState('AZURE', 'CRIMSON', 1, 0, 0);
    demo.roundPhase = 'FIGHT';
    matchRef.current = demo;
    rendererRef.current?.resetEffects(demo);
    setMode('demo');
    setScreen('TITLE');
  };

  const bindTouch = (key: keyof PlayerInput) => ({
    onPointerDown: (e: React.PointerEvent) => {
      e.preventDefault();
      audioRef.current?.unlock();
      inputRef.current?.setTouchControl(key, true);
    },
    onPointerUp: () => inputRef.current?.setTouchControl(key, false),
    onPointerCancel: () => inputRef.current?.setTouchControl(key, false),
    onPointerLeave: () => inputRef.current?.setTouchControl(key, false),
  });

  const localReady = onlineRematchReady[onlineSlotRef.current];
  const opponentReady = onlineRematchReady[onlineSlotRef.current === 0 ? 1 : 0];

  return (
    <div className="relative flex h-screen w-screen items-center justify-center overflow-hidden bg-[#0c0916]">
      {/* Isolated Full-Viewport Pixel Canvas */}
      <div className="relative h-full w-full flex items-center justify-center">
        <canvas
          ref={canvasRef}
          width={ARENA_W}
          height={ARENA_H}
          style={{ imageRendering: 'pixelated' }}
          className="pixel-canvas h-full w-full object-contain"
        />
        <div className="scanline-overlay absolute inset-0" />
      </div>

      {/* Top-Right Global Audio Controls on Setup / Lobby */}
      {(screen === 'SOLO_SETUP' ||
        screen === 'LOCAL_SETUP' ||
        screen === 'ONLINE_LOBBY') && (
        <div className="absolute top-4 right-4 z-30 flex items-center gap-2">
          <button
            type="button"
            onClick={toggleMusic}
            title={musicOn ? 'Mute Music' : 'Enable Music'}
            className="pixel-btn flex h-9 items-center gap-1.5 bg-[#20162f]/90 px-2.5 text-[10px] text-[#f4eadc] hover:bg-[#2d2042] cursor-pointer whitespace-nowrap shrink-0"
          >
            <Music className={`h-3.5 w-3.5 ${musicOn ? 'text-[#f5b942]' : 'text-[#7e728f]'}`} />
            <span>{musicOn ? 'BGM' : 'OFF'}</span>
          </button>
          <button
            type="button"
            onClick={toggleSfx}
            title={sfxOn ? 'Mute SFX' : 'Enable SFX'}
            className="pixel-btn flex h-9 items-center gap-1.5 bg-[#20162f]/90 px-2.5 text-[10px] text-[#f4eadc] hover:bg-[#2d2042] cursor-pointer whitespace-nowrap shrink-0"
          >
            {sfxOn ? (
              <Volume2 className="h-3.5 w-3.5 text-[#5ac8ff]" />
            ) : (
              <VolumeX className="h-3.5 w-3.5 text-[#7e728f]" />
            )}
            <span>{sfxOn ? 'SFX' : 'OFF'}</span>
          </button>
          <button
            type="button"
            onClick={toggleMeme}
            title={memeOn ? 'Mute Meme Sounds' : 'Enable Meme Sounds'}
            className="pixel-btn flex h-9 items-center gap-1.5 bg-[#20162f]/90 px-2.5 text-[10px] text-[#f4eadc] hover:bg-[#2d2042] cursor-pointer whitespace-nowrap shrink-0"
          >
            <Laugh className={`h-3.5 w-3.5 ${memeOn ? 'text-[#7effa0]' : 'text-[#7e728f]'}`} />
            <span>{memeOn ? 'MEME' : 'OFF'}</span>
          </button>
          <button
            type="button"
            onClick={() => openSettings('profile')}
            title="Profile & Controls Settings"
            className="pixel-btn flex h-9 items-center gap-1.5 bg-[#20162f]/90 px-2.5 text-[10px] text-[#ffe27a] hover:bg-[#2d2042] cursor-pointer whitespace-nowrap shrink-0"
          >
            <Settings className="h-3.5 w-3.5 text-[#ffe27a]" />
            <span>SETTINGS</span>
          </button>
        </div>
      )}

      {/* TITLE SCREEN OVERLAY */}
      {screen === 'TITLE' && (
        <div
          className="absolute inset-0 z-20 flex h-full w-full flex-col justify-between px-5 py-4 sm:px-8 sm:py-5 overflow-hidden"
          style={{
            background:
              'radial-gradient(ellipse 85% 75% at 50% 44%, rgba(6, 9, 18, 0.20) 0%, rgba(6, 9, 18, 0.34) 58%, rgba(6, 9, 18, 0.56) 100%)',
          }}
        >
          {/* TOP BAR: Player Badge Chip (Left) + Compact Icon Controls (Right) */}
          <header className="flex w-full items-center justify-between gap-4 shrink-0">
            <div className="flex items-center gap-3 rounded-lg border border-slate-400/25 bg-[#0b1020]/75 px-3 py-1.5 backdrop-blur-sm transition-colors duration-150 hover:border-amber-300/45">
              <button
                type="button"
                onClick={() => openSettings('profile')}
                title="Edit Fighter Avatar & Profile"
                aria-label="Edit Fighter Avatar"
                className="shrink-0 cursor-pointer rounded-md p-0.5 transition-transform duration-150 hover:scale-105 focus-visible:outline-2 focus-visible:outline-amber-300"
              >
                <PixelAvatar avatarId={profile.avatarId} className="h-9 w-9" />
              </button>
              <label className="flex flex-col leading-tight min-w-0">
                <span className="font-sans text-[12px] font-medium text-slate-300/80 leading-none mb-1 whitespace-nowrap">
                  Player Name
                </span>
                <input
                  type="text"
                  maxLength={12}
                  value={playerName}
                  onChange={(e) => setPlayerName(e.target.value.toUpperCase())}
                  placeholder="RONIN"
                  aria-label="Fighter Name"
                  className="w-28 sm:w-36 bg-transparent font-sans text-[13px] font-semibold tracking-wide text-[#f8f3e8] placeholder-slate-500 outline-none uppercase"
                />
              </label>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={toggleMusic}
                title={musicOn ? 'Mute Music (BGM)' : 'Enable Music (BGM)'}
                aria-label={musicOn ? 'Mute Music' : 'Enable Music'}
                className={`flex h-10 items-center justify-center gap-1.5 rounded-lg border px-2.5 sm:px-3 font-sans text-[12px] font-semibold transition-all duration-150 cursor-pointer whitespace-nowrap shrink-0 backdrop-blur-sm focus-visible:outline-2 focus-visible:outline-amber-300 ${
                  musicOn
                    ? 'border-amber-300/35 bg-[#0b1020]/75 text-amber-200 hover:border-amber-300/70 hover:bg-[#131b33]/85'
                    : 'border-slate-500/25 bg-[#0b1020]/60 text-slate-400 hover:border-slate-400/50 hover:text-slate-200'
                }`}
              >
                <Music className="h-4 w-4 shrink-0" />
                <span className="hidden md:inline">BGM</span>
              </button>
              <button
                type="button"
                onClick={toggleSfx}
                title={sfxOn ? 'Mute Sound Effects (SFX)' : 'Enable Sound Effects (SFX)'}
                aria-label={sfxOn ? 'Mute SFX' : 'Enable SFX'}
                className={`flex h-10 items-center justify-center gap-1.5 rounded-lg border px-2.5 sm:px-3 font-sans text-[12px] font-semibold transition-all duration-150 cursor-pointer whitespace-nowrap shrink-0 backdrop-blur-sm focus-visible:outline-2 focus-visible:outline-sky-300 ${
                  sfxOn
                    ? 'border-sky-300/35 bg-[#0b1020]/75 text-sky-200 hover:border-sky-300/70 hover:bg-[#131b33]/85'
                    : 'border-slate-500/25 bg-[#0b1020]/60 text-slate-400 hover:border-slate-400/50 hover:text-slate-200'
                }`}
              >
                {sfxOn ? (
                  <Volume2 className="h-4 w-4 shrink-0" />
                ) : (
                  <VolumeX className="h-4 w-4 shrink-0" />
                )}
                <span className="hidden md:inline">SFX</span>
              </button>
              <button
                type="button"
                onClick={toggleMeme}
                title={memeOn ? 'Mute Meme Sounds' : 'Enable Meme Sounds'}
                aria-label={memeOn ? 'Mute Meme Sounds' : 'Enable Meme Sounds'}
                className={`flex h-10 items-center justify-center gap-1.5 rounded-lg border px-2.5 sm:px-3 font-sans text-[12px] font-semibold transition-all duration-150 cursor-pointer whitespace-nowrap shrink-0 backdrop-blur-sm focus-visible:outline-2 focus-visible:outline-emerald-300 ${
                  memeOn
                    ? 'border-emerald-300/35 bg-[#0b1020]/75 text-emerald-200 hover:border-emerald-300/70 hover:bg-[#131b33]/85'
                    : 'border-slate-500/25 bg-[#0b1020]/60 text-slate-400 hover:border-slate-400/50 hover:text-slate-200'
                }`}
              >
                <Laugh className="h-4 w-4 shrink-0" />
                <span className="hidden md:inline">MEME</span>
              </button>
              <button
                type="button"
                onClick={() => openSettings('profile')}
                title="Settings & Controls"
                aria-label="Settings and Controls"
                className="flex h-10 items-center justify-center gap-1.5 rounded-lg border border-slate-400/30 bg-[#0b1020]/75 px-2.5 sm:px-3 font-sans text-[12px] font-semibold text-slate-100 transition-all duration-150 hover:border-amber-300/60 hover:bg-[#131b33]/85 hover:text-amber-100 cursor-pointer whitespace-nowrap shrink-0 backdrop-blur-sm focus-visible:outline-2 focus-visible:outline-amber-300"
              >
                <Settings className="h-4 w-4 shrink-0" />
                <span className="hidden md:inline">Controls</span>
              </button>
            </div>
          </header>

          {/* CENTER HERO: Spacious BLADEBOUND Logo & Clean Subtitle */}
          <div className="pointer-events-none flex flex-1 flex-col items-center justify-center min-h-0 py-2">
            <h1
              className="font-arcade text-center text-[28px] sm:text-[42px] md:text-[50px] leading-[1.2] tracking-[0.09em] text-[#fff8e8] select-none"
              style={{
                textShadow:
                  '0 4px 0 #090d1a, 0 0 2px #090d1a, 2px 0 0 #090d1a, -2px 0 0 #090d1a, 0 -2px 0 #090d1a, 0 10px 28px rgba(148, 197, 255, 0.28)',
              }}
            >
              BLADEBOUND
            </h1>
            <div className="mt-3 flex items-center gap-3">
              <span className="h-[1px] w-8 sm:w-12 bg-gradient-to-r from-transparent to-amber-300/60" aria-hidden="true" />
              <p className="font-sans text-[13px] sm:text-[14px] font-medium tracking-[0.18em] uppercase text-slate-200/90 leading-relaxed whitespace-nowrap">
                10-Level Arcade Duel
              </p>
              <span className="h-[1px] w-8 sm:w-12 bg-gradient-to-l from-transparent to-amber-300/60" aria-hidden="true" />
            </div>
          </div>

          {/* BOTTOM-CENTER: Symmetric 2×2 Mode Grid + Concise Helper Hint */}
          <div className="mx-auto flex w-full max-w-2xl flex-col items-center gap-3 shrink-0 pb-1">
            <div className="grid w-full grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
              {/* Card 1: Story Mode (Blue Accent) */}
              <button
                type="button"
                onClick={openSoloSetup}
                className="group flex w-full items-center justify-between gap-4 rounded-xl border border-sky-400/35 bg-[#0c162b]/82 px-5 py-4 text-left backdrop-blur-sm transition-all duration-150 hover:-translate-y-0.5 hover:border-sky-300/80 hover:bg-[#10203d]/90 hover:shadow-[0_10px_28px_-10px_rgba(56,189,248,0.52)] active:translate-y-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-sky-300"
              >
                <div className="flex flex-col gap-1.5 min-w-0">
                  <span className="font-arcade text-[12px] sm:text-[13px] tracking-[0.08em] leading-snug text-sky-100 drop-shadow-[0_2px_0_#070c18]">
                    STORY MODE
                  </span>
                  <span className="font-sans text-[13px] leading-relaxed text-slate-300/90 whitespace-nowrap">
                    10 Levels · 3 Bosses
                  </span>
                  <span className="font-sans text-[12px] font-semibold leading-none text-sky-300 tabular-nums whitespace-nowrap">
                    {storyProgress.clearedLevels.length}/{STORY_LEVELS.length} Cleared
                  </span>
                </div>
                <Play className="h-5 w-5 shrink-0 text-sky-300 transition-transform duration-150 group-hover:translate-x-0.5" />
              </button>

              {/* Card 2: Play Online (Crimson Accent) */}
              <button
                type="button"
                onClick={openOnlineLobby}
                className="group flex w-full items-center justify-between gap-4 rounded-xl border border-rose-400/35 bg-[#210d17]/82 px-5 py-4 text-left backdrop-blur-sm transition-all duration-150 hover:-translate-y-0.5 hover:border-rose-300/80 hover:bg-[#2e1220]/90 hover:shadow-[0_10px_28px_-10px_rgba(244,63,94,0.52)] active:translate-y-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-rose-300"
              >
                <div className="flex flex-col gap-1.5 min-w-0">
                  <span className="font-arcade text-[12px] sm:text-[13px] tracking-[0.08em] leading-snug text-rose-100 drop-shadow-[0_2px_0_#14070d]">
                    PLAY ONLINE
                  </span>
                  <span className="font-sans text-[13px] leading-relaxed text-slate-300/90 truncate">
                    Private Room 1v1
                  </span>
                </div>
                <Wifi className="h-5 w-5 shrink-0 text-rose-300 transition-transform duration-150 group-hover:scale-105" />
              </button>

              {/* Card 3: Triple Boss (Emerald/Amber Accent) */}
              <button
                type="button"
                onClick={startTripleBossMatch}
                className="group flex w-full items-center justify-between gap-4 rounded-xl border border-emerald-400/35 bg-[#0a1d19]/82 px-5 py-4 text-left backdrop-blur-sm transition-all duration-150 hover:-translate-y-0.5 hover:border-emerald-300/80 hover:bg-[#0f2923]/90 hover:shadow-[0_10px_28px_-10px_rgba(52,211,153,0.48)] active:translate-y-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-emerald-300"
              >
                <div className="flex flex-col gap-1.5 min-w-0">
                  <span className="font-arcade text-[12px] sm:text-[13px] tracking-[0.08em] leading-snug text-emerald-100 drop-shadow-[0_2px_0_#05110e]">
                    TRIPLE BOSS
                  </span>
                  <span className="font-sans text-[13px] leading-relaxed text-slate-300/90 whitespace-nowrap">
                    All 3 Bosses · Speedrun
                  </span>
                  <span className="font-sans text-[12px] font-semibold leading-none text-amber-300 tabular-nums whitespace-nowrap">
                    BEST: {formatSpeedrunTime(tripleBossBestMs)}
                  </span>
                </div>
                <Swords className="h-5 w-5 shrink-0 text-amber-300 transition-transform duration-150 group-hover:scale-105" />
              </button>

              {/* Card 4: Local 2P (Clean Dark Slate) */}
              <button
                type="button"
                onClick={() => openLocalSetup('local')}
                className="group flex w-full items-center justify-between gap-4 rounded-xl border border-slate-400/30 bg-[#111726]/82 px-5 py-4 text-left backdrop-blur-sm transition-all duration-150 hover:-translate-y-0.5 hover:border-slate-200/70 hover:bg-[#192238]/90 hover:shadow-[0_10px_28px_-10px_rgba(226,232,240,0.32)] active:translate-y-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-200"
              >
                <div className="flex flex-col gap-1.5 min-w-0">
                  <span className="font-arcade text-[12px] sm:text-[13px] tracking-[0.08em] leading-snug text-slate-100 drop-shadow-[0_2px_0_#080b14]">
                    LOCAL 2P
                  </span>
                  <span className="font-sans text-[13px] leading-relaxed text-slate-300/90 truncate">
                    Same Keyboard PvP
                  </span>
                </div>
                <Users className="h-5 w-5 shrink-0 text-slate-200 transition-transform duration-150 group-hover:scale-105" />
              </button>
            </div>

            <p className="font-sans text-[12px] font-medium tracking-wide text-slate-200/80 leading-relaxed text-center drop-shadow-[0_1px_2px_rgba(6,9,18,0.9)]">
              {formatPrimaryHints(keyBindings.primary)} · Esc Pause
            </p>
          </div>
        </div>
      )}

      {/* STORY MODE 10-LEVEL SELECT MODAL */}
      {screen === 'SOLO_SETUP' && (() => {
        const activeLevel = getStoryLevel(selectedStoryLevel);
        const isLevelUnlocked = (id: number) => unlockAllTest || id <= storyProgress.unlockedLevel;
        const isLevelCleared = (id: number) => storyProgress.clearedLevels.includes(id);

        return (
          <div className="absolute inset-0 z-20 flex items-center justify-center bg-[#0d0818]/72 p-3 sm:p-4">
            <div className="pixel-border w-full max-w-4xl bg-[#1a1228] p-4 sm:p-6 text-[#f4eadc]">
              {/* Header */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#3b2c4d] pb-3 mb-4">
                <div className="flex items-center gap-3">
                  <h2 className="font-arcade text-sm sm:text-base text-[#6bc4ff]">STORY MODE</h2>
                  <span className="font-pixel text-[9px] text-[#c8bcd6] tracking-wide">
                    10 LEVELS · 3 ACTS
                  </span>
                </div>
                <span className="font-arcade text-[9px] sm:text-[10px] text-[#7effa0] tabular-nums">
                  {storyProgress.clearedLevels.length} / {STORY_LEVELS.length} CLEARED
                </span>
              </div>

              {/* Horizontal 10-Node Pixel-Art Level Map */}
              <div className="overflow-x-auto pb-2 mb-4">
                <div className="min-w-[680px]">
                  {/* Act Group Headers */}
                  <div className="grid grid-cols-10 gap-0 mb-2 text-center font-pixel text-[9px] tracking-wider">
                    <div className="col-span-4 border-b-2 border-[#4d79b3] pb-1 mx-1 text-[#7cc4ff]">
                      {STORY_ACT_NAMES[1]}
                    </div>
                    <div className="col-span-3 border-b-2 border-[#b3623d] pb-1 mx-1 text-[#ffb074]">
                      {STORY_ACT_NAMES[2]}
                    </div>
                    <div className="col-span-3 border-b-2 border-[#b83b4a] pb-1 mx-1 text-[#ff7b82]">
                      {STORY_ACT_NAMES[3]}
                    </div>
                  </div>

                  {/* Connected 10 Nodes */}
                  <div className="flex items-center justify-between px-1 pt-1">
                    {STORY_LEVELS.map((lvl, idx) => {
                      const unlocked = isLevelUnlocked(lvl.id);
                      const cleared = isLevelCleared(lvl.id);
                      const selected = selectedStoryLevel === lvl.id;
                      const isFinal = lvl.id === 10;

                      const nodeStyle = !unlocked
                        ? 'border-[#2f2340] bg-[#120c1d] text-[#5e5170] cursor-not-allowed'
                        : lvl.isBoss
                          ? selected
                            ? 'border-[#ffe27a] bg-[#4a1824] text-[#ffe27a] shadow-[0_0_0_2px_#1a1228,0_0_0_4px_#ffe27a]'
                            : cleared
                              ? 'border-[#45e69a] bg-[#2a1d28] text-[#7effa0] hover:bg-[#3a202d]'
                              : 'border-[#ff5e57] bg-[#36131c] text-[#ff938a] hover:bg-[#471a26]'
                          : selected
                            ? 'border-[#ffe27a] bg-[#1f3b5c] text-[#ffe27a] shadow-[0_0_0_2px_#1a1228,0_0_0_4px_#ffe27a]'
                            : cleared
                              ? 'border-[#45e69a] bg-[#143026] text-[#7effa0] hover:bg-[#1a4033]'
                              : 'border-[#4d79b3] bg-[#15243b] text-[#e6f3ff] hover:bg-[#1e3352]';

                      const lineActive = unlocked;

                      return (
                        <div key={lvl.id} className="flex items-center flex-1 min-w-0">
                          {idx > 0 && (
                            <div
                              className={`h-1 flex-1 min-w-[8px] ${
                                lineActive ? 'bg-[#f5b942]/80' : 'bg-[#2c213b]'
                              }`}
                            />
                          )}
                          <button
                            type="button"
                            disabled={!unlocked}
                            onClick={() => unlocked && setSelectedStoryLevel(lvl.id)}
                            title={
                              unlocked
                                ? `Level ${lvl.id}: ${lvl.title}`
                                : `Level ${lvl.id} (Locked)`
                            }
                            className={`relative flex shrink-0 flex-col items-center justify-center border-2 transition-colors ${
                              lvl.isBoss ? 'h-16 w-14' : 'h-14 w-12'
                            } ${nodeStyle} ${unlocked ? 'cursor-pointer' : ''}`}
                          >
                            {/* Small Boss / Lock / Clear Top Icon */}
                            <div className="mb-0.5 flex items-center justify-center h-4">
                              {!unlocked ? (
                                <Lock className="h-3.5 w-3.5 text-[#5e5170]" />
                              ) : isFinal ? (
                                <Crown className="h-4 w-4 text-[#ffe27a]" />
                              ) : lvl.isBoss ? (
                                <Skull className="h-3.5 w-3.5 text-[#ff8773]" />
                              ) : cleared ? (
                                <Check className="h-3.5 w-3.5 text-[#45e69a]" />
                              ) : (
                                <span className="h-1.5 w-1.5 bg-[#6bc4ff]" />
                              )}
                            </div>

                            <span className="font-arcade text-[10px] leading-none tabular-nums">
                              {lvl.id}
                            </span>

                            {lvl.isBoss && (
                              <span
                                className={`mt-1 font-pixel text-[6px] tracking-wider leading-none ${
                                  !unlocked ? 'text-[#5e5170]' : 'text-[#ffe27a]'
                                }`}
                              >
                                {isFinal ? 'FINAL' : 'BOSS'}
                              </span>
                            )}

                            {/* Corner check badge on cleared bosses */}
                            {cleared && lvl.isBoss && (
                              <span className="absolute -top-1.5 -right-1.5 flex h-4 w-4 items-center justify-center border border-[#0d0818] bg-[#45e69a]">
                                <Check className="h-2.5 w-2.5 text-[#0d0818]" />
                              </span>
                            )}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Selected Level Detail Panel */}
              <div
                className={`border-2 p-3.5 sm:p-4 mb-4 ${
                  activeLevel.isBoss
                    ? 'border-[#ff6e59] bg-[#2a131e]'
                    : 'border-[#3b2c4d] bg-[#120c1e]'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <span className="font-pixel text-[9px] text-[#c8bcd6]">
                        {STORY_ACT_NAMES[activeLevel.act]}
                      </span>
                      <span className="font-pixel text-[9px] text-[#8f82a3]">·</span>
                      <span className="font-arcade text-[9px] text-[#6bc4ff]">
                        LEVEL {activeLevel.id}
                      </span>
                      {activeLevel.isBoss && activeLevel.bossTag && (
                        <span className="border border-[#ffe27a] bg-[#521722] px-1.5 py-0.5 font-arcade text-[8px] text-[#ffe27a]">
                          {activeLevel.bossTag}
                        </span>
                      )}
                      {isLevelCleared(activeLevel.id) && (
                        <span className="border border-[#45e69a] bg-[#133327] px-1.5 py-0.5 font-arcade text-[8px] text-[#7effa0]">
                          CLEARED
                        </span>
                      )}
                    </div>
                    <h3 className="font-arcade text-sm sm:text-base text-[#fff6df]">
                      {activeLevel.title}
                    </h3>
                    <p className="mt-1 font-pixel text-[10px] text-[#d6cbe3]">
                      {activeLevel.subtitle}
                    </p>
                  </div>

                  {/* Opponent Wave Summary Chips */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    {activeLevel.waves.map((wave, wIdx) => (
                      <div
                        key={wIdx}
                        className="flex items-center gap-1.5 border border-[#3c2d52] bg-[#120b1f] px-2 py-1"
                      >
                        <span className="font-arcade text-[7px] text-[#ffe27a]">
                          W{wIdx + 1}
                        </span>
                        <span className="font-pixel text-[9px] text-[#d6cbe3]">
                          {wave.length === 1 &&
                          (wave[0].bossId === 'crimson_fang' ||
                            wave[0].bossId === 'shadow_shogun' ||
                            wave[0].bossId === 'blood_moon_rex')
                            ? wave[0].name
                            : `${wave.length} FOES`}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Fighter Name + Test / Reset Progress Controls */}
              <div className="flex flex-wrap items-end justify-between gap-3 mb-4">
                <div className="flex-1 min-w-[180px] max-w-xs">
                  <label className="block font-pixel text-[9px] text-[#c8bcd6] mb-1">
                    YOUR FIGHTER NAME
                  </label>
                  <input
                    type="text"
                    maxLength={12}
                    value={playerName}
                    onChange={(e) => setPlayerName(e.target.value.toUpperCase())}
                    placeholder="RONIN"
                    className="w-full border-2 border-[#6b5344] bg-[#110b1c] px-3 py-1.5 font-arcade text-[11px] text-[#fff6df] outline-none focus:border-[#5ac8ff]"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setUnlockAllTest((prev) => {
                        const next = !prev;
                        if (!next && selectedStoryLevel > storyProgress.unlockedLevel) {
                          setSelectedStoryLevel(storyProgress.unlockedLevel);
                        }
                        return next;
                      })
                    }
                    className={`border-2 px-2.5 py-1.5 font-pixel text-[9px] tracking-wide cursor-pointer whitespace-nowrap transition-colors ${
                      unlockAllTest
                        ? 'border-[#ffe27a] bg-[#3d2d16] text-[#ffe27a]'
                        : 'border-[#3b2c4d] bg-[#120c1e] text-[#a99bbd] hover:border-[#6b5344] hover:text-[#e6dcf0]'
                    }`}
                  >
                    {unlockAllTest ? 'UNLOCK ALL (TEST): ON' : 'UNLOCK ALL (TEST)'}
                  </button>
                  <button
                    type="button"
                    onClick={handleResetStoryProgress}
                    className="border-2 border-[#4d2834] bg-[#1f1017] px-2.5 py-1.5 font-pixel text-[9px] tracking-wide text-[#ff938a] hover:border-[#ff6e59] hover:bg-[#331620] cursor-pointer whitespace-nowrap transition-colors"
                  >
                    {progressResetFlash ? 'PROGRESS RESET!' : 'RESET PROGRESS'}
                  </button>
                </div>
              </div>

              {/* Footer Actions */}
              <div className="flex items-center justify-between gap-3 pt-3 border-t-2 border-[#2f2240]">
                <button
                  type="button"
                  onClick={handleReturnTitle}
                  className="pixel-btn bg-[#2c213d] px-4 py-2 font-arcade text-[10px] text-[#f4eadc] hover:bg-[#3d2e55] cursor-pointer whitespace-nowrap"
                >
                  BACK
                </button>
                <button
                  type="button"
                  disabled={!isLevelUnlocked(selectedStoryLevel)}
                  onClick={() => startStoryLevel(selectedStoryLevel)}
                  className="pixel-btn flex items-center gap-2 bg-[#c83b45] px-6 py-2 font-arcade text-[11px] text-[#fff8e7] hover:bg-[#dc4852] disabled:opacity-50 cursor-pointer whitespace-nowrap"
                >
                  <Play className="h-3.5 w-3.5" />
                  <span>PLAY LEVEL {selectedStoryLevel}</span>
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* LOCAL 2P / CO-OP NAME SETUP MODAL */}
      {screen === 'LOCAL_SETUP' && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-[#0d0818]/65 p-4">
          <div className="pixel-border w-full max-w-md bg-[#1a1228] p-6 text-[#f4eadc]">
            <div className="flex items-center justify-between border-b-2 border-[#3b2c4d] pb-3 mb-4">
              <h2
                className={`font-arcade text-sm ${
                  localSetupKind === 'coopLocal' ? 'text-[#52e6b0]' : 'text-[#ffe27a]'
                }`}
              >
                {localSetupKind === 'coopLocal' ? 'CO-OP EXTREME' : 'LOCAL 2P DUEL'}
              </h2>
              <span className="font-pixel text-[10px] text-[#c8bcd6]">NAME FIGHTERS</span>
            </div>

            <div className="space-y-3.5">
              <div>
                <label className="block font-pixel text-[9px] text-[#73d0ff] mb-1">
                  PLAYER 1 NAME ({formatKeyCode(keyBindings.localP1.left)}
                  {formatKeyCode(keyBindings.localP1.right)}
                  {formatKeyCode(keyBindings.localP1.up)}
                  {formatKeyCode(keyBindings.localP1.down)} +{' '}
                  {formatKeyCode(keyBindings.localP1.slash)}/
                  {formatKeyCode(keyBindings.localP1.upSlash)}/
                  {formatKeyCode(keyBindings.localP1.heavy)}/
                  {formatKeyCode(keyBindings.localP1.lunge)})
                </label>
                <input
                  type="text"
                  maxLength={12}
                  value={playerName}
                  onChange={(e) => setPlayerName(e.target.value.toUpperCase())}
                  placeholder="AZURE"
                  className="w-full border-2 border-[#2b6db0] bg-[#110b1c] px-3 py-2 font-arcade text-xs text-[#fff6df] outline-none focus:border-[#5ac8ff]"
                />
              </div>

              <div>
                <label
                  className={`block font-pixel text-[9px] mb-1 ${
                    localSetupKind === 'coopLocal' ? 'text-[#66f0c2]' : 'text-[#ff8773]'
                  }`}
                >
                  PLAYER 2 NAME ({formatKeyCode(keyBindings.localP2.left)}
                  {formatKeyCode(keyBindings.localP2.right)}
                  {formatKeyCode(keyBindings.localP2.up)}
                  {formatKeyCode(keyBindings.localP2.down)} +{' '}
                  {formatKeyCode(keyBindings.localP2.slash)}/
                  {formatKeyCode(keyBindings.localP2.upSlash)}/
                  {formatKeyCode(keyBindings.localP2.heavy)}/
                  {formatKeyCode(keyBindings.localP2.lunge)})
                </label>
                <input
                  type="text"
                  maxLength={12}
                  value={p2Name}
                  onChange={(e) => setP2Name(e.target.value.toUpperCase())}
                  placeholder={localSetupKind === 'coopLocal' ? 'JADE' : 'CRIMSON'}
                  className={`w-full border-2 bg-[#110b1c] px-3 py-2 font-arcade text-xs text-[#fff6df] outline-none ${
                    localSetupKind === 'coopLocal'
                      ? 'border-[#236b54] focus:border-[#52e6b0]'
                      : 'border-[#a63345] focus:border-[#ff6e59]'
                  }`}
                />
              </div>
            </div>

            <div className="mt-5 flex items-center justify-between gap-3 pt-3 border-t-2 border-[#2f2240]">
              <button
                type="button"
                onClick={handleReturnTitle}
                className="pixel-btn bg-[#2c213d] px-4 py-2 font-arcade text-[10px] text-[#f4eadc] hover:bg-[#3d2e55] cursor-pointer whitespace-nowrap"
              >
                BACK
              </button>
              <button
                type="button"
                onClick={() =>
                  localSetupKind === 'coopLocal' ? startCoopLocalMatch() : startLocalMatch()
                }
                className={`pixel-btn flex items-center gap-2 px-6 py-2 font-arcade text-[11px] text-[#fff8e7] cursor-pointer whitespace-nowrap ${
                  localSetupKind === 'coopLocal'
                    ? 'bg-[#236b54] hover:bg-[#2c8568]'
                    : 'bg-[#c83b45] hover:bg-[#dc4852]'
                }`}
              >
                <Play className="h-3.5 w-3.5" />
                <span>FIGHT!</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ONLINE 1v1 LOBBY (Supabase Realtime Broadcast) */}
      {screen === 'ONLINE_LOBBY' && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-[#0d0818]/72 p-4">
          <div className="pixel-border w-full max-w-lg bg-[#1a1228] p-5 sm:p-6 text-[#f4eadc]">
            <div className="flex items-center justify-between border-b-2 border-[#3b2c4d] pb-3 mb-4">
              <div className="flex items-center gap-2">
                <Wifi className="h-4 w-4 text-[#f5b942]" />
                <h2 className="font-arcade text-sm text-[#f5b942]">PLAY ONLINE 1V1</h2>
              </div>
              <span className="font-pixel text-[10px] text-[#7effa0]">
                {supabaseReady ? 'REALTIME READY' : 'SETUP NEEDED'}
              </span>
            </div>

            {!supabaseReady ? (
              <div className="space-y-4 py-2 text-center">
                <div className="border-2 border-[#f5b942]/60 bg-[#120b1e] p-4 space-y-2">
                  <p className="font-arcade text-[11px] text-[#ffe27a]">
                    ONLINE MULTIPLAYER NOT CONFIGURED YET
                  </p>
                  <p className="font-pixel text-[10px] text-[#c8bcd6] leading-relaxed">
                    Add <span className="text-[#8ef0ff]">VITE_SUPABASE_URL</span> and{' '}
                    <span className="text-[#8ef0ff]">VITE_SUPABASE_ANON_KEY</span> to your
                    environment variables to enable friend-vs-friend 1v1 rooms.
                  </p>
                </div>
                <p className="font-pixel text-[9px] text-[#9b8faf]">
                  Story Mode, Co-op Extreme, and Local 2P are ready to play offline anytime.
                </p>
              </div>
            ) : onlineStatus === 'waiting' || onlineStatus === 'connecting' ? (
              <div className="space-y-4 text-center py-2">
                <p className="font-pixel text-[11px] text-[#c8bcd6]">
                  {onlineStatus === 'connecting' && !onlineRoomCode
                    ? 'JOINING ROOM...'
                    : onlineSessionRef.current?.getRole() === 'host'
                      ? 'SHARE THIS 5-CHARACTER ROOM CODE WITH YOUR FRIEND'
                      : `CONNECTING TO ROOM ${onlineRoomCode}...`}
                </p>

                {onlineRoomCode && (
                  <div className="flex items-center justify-center gap-3">
                    <div className="border-2 border-[#f5b942] bg-[#110b1c] px-5 py-2.5 font-arcade text-xl tracking-[0.28em] text-[#ffe27a] tabular-nums">
                      {onlineRoomCode}
                    </div>
                    <button
                      type="button"
                      onClick={handleCopyInvite}
                      className="pixel-btn flex h-11 items-center gap-1.5 bg-[#235d9e] px-3.5 text-[10px] text-[#fff8e7] hover:bg-[#2c72bf] cursor-pointer whitespace-nowrap"
                    >
                      {copiedCode ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                      <span>{copiedCode ? 'COPIED' : 'COPY'}</span>
                    </button>
                  </div>
                )}

                <div className="border-2 border-[#3b2c4d] bg-[#120b1e] px-3 py-2.5 text-left space-y-1">
                  <div className="flex items-center justify-between font-pixel text-[10px]">
                    <span className="text-[#6bc4ff]">
                      YOU: {formatFighterName(playerName, 'RONIN')}
                    </span>
                    <span className="text-[#ffe27a]">{CHARACTERS[onlineCharId].name}</span>
                  </div>
                  {onlineSessionRef.current?.getRole() === 'host' && (
                    <div className="flex items-center justify-between font-pixel text-[9px] text-[#bfb3cf]">
                      <span>ARENA</span>
                      <span>{ARENAS[onlineArenaId].name.toUpperCase()}</span>
                    </div>
                  )}
                </div>

                <p className="font-pixel text-[11px] text-[#5ac8ff] animate-pulse">
                  {onlineSessionRef.current?.getRole() === 'host'
                    ? 'WAITING FOR PLAYER 2 TO JOIN...'
                    : 'WAITING FOR HOST RESPONSE...'}
                </p>

                <button
                  type="button"
                  onClick={handleCancelOnlineWait}
                  className="pixel-btn bg-[#4f2638] px-4 py-2 font-arcade text-[9px] text-[#ffd4dc] hover:bg-[#69324a] cursor-pointer"
                >
                  CANCEL
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Fighter Name */}
                <div>
                  <label className="block font-pixel text-[9px] text-[#f5b942] mb-1">
                    FIGHTER NAME
                  </label>
                  <input
                    type="text"
                    maxLength={12}
                    value={playerName}
                    onChange={(e) => setPlayerName(e.target.value.toUpperCase())}
                    placeholder="RONIN"
                    className="w-full border-2 border-[#6b5344] bg-[#110b1c] px-3 py-2 font-arcade text-xs text-[#fff6df] outline-none focus:border-[#5ac8ff] uppercase"
                  />
                </div>

                {/* Character Selector (shared CHARACTERS config) */}
                <div>
                  <p className="font-pixel text-[9px] text-[#f5b942] mb-1.5">
                    SELECT CHARACTER
                  </p>
                  <div className="grid grid-cols-5 gap-1.5">
                    {CHARACTER_LIST.map((char) => {
                      const active = onlineCharId === char.id;
                      return (
                        <button
                          key={char.id}
                          type="button"
                          onClick={() => setOnlineCharId(char.id)}
                          className={`border-2 p-1.5 text-center cursor-pointer transition-colors ${
                            active
                              ? 'border-[#ffe27a] bg-[#2a1f40]'
                              : 'border-[#33244a] bg-[#120b1e] hover:border-[#66508a]'
                          }`}
                        >
                          <div
                            className="mx-auto mb-1 h-4 w-4 border border-[#0d0818]"
                            style={{
                              backgroundColor: char.bodyColor,
                              boxShadow: `inset 0 0 0 2px ${char.accentColor}`,
                            }}
                          />
                          <div className="font-pixel text-[8px] text-[#fff6df] truncate">
                            {char.name.split(' ')[0]}
                          </div>
                          <div className="font-pixel text-[7px] text-[#8ef0ff]">
                            {char.element}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Arena Selector (Host chooses arena using shared ARENAS config) */}
                <div>
                  <p className="font-pixel text-[9px] text-[#f5b942] mb-1.5">
                    ARENA (HOST PICK)
                  </p>
                  <div className="grid grid-cols-3 gap-2">
                    {(Object.keys(ARENAS) as ArenaId[]).map((id) => {
                      const theme = ARENAS[id];
                      const active = onlineArenaId === id;
                      return (
                        <button
                          key={id}
                          type="button"
                          onClick={() => setOnlineArenaId(id)}
                          className={`border-2 px-2 py-2 text-center cursor-pointer transition-colors ${
                            active
                              ? 'border-[#5ac8ff] bg-[#182947]'
                              : 'border-[#33244a] bg-[#120b1e] hover:border-[#5b487d]'
                          }`}
                        >
                          <div
                            className="mx-auto mb-1 h-2.5 w-full border border-[#0d0818]"
                            style={{
                              background: `linear-gradient(90deg, ${theme.skyTop}, ${theme.skyMid}, ${theme.skyHorizon})`,
                            }}
                          />
                          <span className="font-pixel text-[8px] text-[#f4eadc]">
                            {theme.name.toUpperCase()}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Create Private Room */}
                <button
                  type="button"
                  onClick={handleCreateRoom}
                  className="pixel-btn w-full bg-[#c83b45] py-2.5 font-arcade text-[11px] text-[#fff8e7] hover:bg-[#dc4852] cursor-pointer whitespace-nowrap"
                >
                  CREATE ROOM
                </button>

                {/* Join Private Room with 5-char code */}
                <div className="pt-2 border-t-2 border-[#2f2240]">
                  <label className="block font-pixel text-[9px] text-[#c8bcd6] mb-1.5">
                    JOIN ROOM WITH 5-CHARACTER CODE
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      maxLength={5}
                      value={joinCodeInput}
                      onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase().slice(0, 5))}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleJoinRoom();
                      }}
                      placeholder="A7K2M"
                      className="flex-1 border-2 border-[#6b5344] bg-[#110b1c] px-3 py-2 font-arcade text-xs uppercase tracking-[0.25em] text-[#ffe27a] outline-none focus:border-[#f5b942]"
                    />
                    <button
                      type="button"
                      onClick={handleJoinRoom}
                      className="pixel-btn bg-[#235d9e] px-4 font-arcade text-[10px] text-[#fff8e7] hover:bg-[#2c72bf] cursor-pointer whitespace-nowrap shrink-0"
                    >
                      JOIN ROOM
                    </button>
                  </div>
                </div>
              </div>
            )}

            {onlineError && (
              <p className="mt-3 text-center font-pixel text-[10px] text-[#ff7369]">
                {onlineError}
              </p>
            )}

            <div className="mt-5 flex justify-between items-center pt-3 border-t-2 border-[#2f2240]">
              <span className="text-[10px] text-[#9b8faf]">
                {formatKeyCode(keyBindings.primary.left)}
                {formatKeyCode(keyBindings.primary.right)}
                {formatKeyCode(keyBindings.primary.up)}
                {formatKeyCode(keyBindings.primary.down)} · Hold Back Block · {formatKeyCode(keyBindings.primary.slash)} (Art) · {formatKeyCode(keyBindings.primary.upSlash)}/{formatKeyCode(keyBindings.primary.heavy)}/{formatKeyCode(keyBindings.primary.lunge)} Dash
              </span>
              <button
                type="button"
                onClick={handleReturnTitle}
                className="pixel-btn bg-[#2c213d] px-3 py-1.5 font-arcade text-[9px] text-[#f4eadc] hover:bg-[#3d2e55] cursor-pointer whitespace-nowrap"
              >
                BACK
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ACTIVE MATCH HUD (low-occlusion perimeter strip, pointer-events: none wrapper) */}
      {(screen === 'PLAYING' || screen === 'PAUSED' || screen === 'MATCH_OVER') && (
        <div className="pointer-events-none absolute inset-0 z-10 flex flex-col justify-between p-3 sm:p-4">
          <div className="flex w-full flex-col gap-1.5">
          {/* Top Health Bars & Timer */}
          <div className="mx-auto flex w-full max-w-5xl items-start gap-2 sm:gap-4">
            {/* Player 1 Cluster */}
            <div className={hud.tripleBossMode || hud.activeBossId === 'shadow_shogun' || hud.activeBossId === 'blood_moon_rex' ? 'w-44 sm:w-56 shrink-0' : 'flex-1 min-w-0'}>
              <div className="mb-1 flex items-baseline justify-between gap-2 px-0.5">
                <div className="flex items-center gap-2 min-w-0">
                  <PixelAvatar avatarId={profile.avatarId} className="w-5 h-5 sm:w-6 sm:h-6" />
                  <span className="font-arcade text-[10px] sm:text-xs text-[#6bc4ff] truncate drop-shadow-[0_2px_0_#0d0818]">
                    {hud.p0.name}
                  </span>
                  <div className="flex items-center gap-1" aria-label={`P1 rounds won: ${hud.p0.wins}`}>
                    {Array.from({ length: hud.roundsToWin }).map((_, i) => (
                      <span
                        key={i}
                        className={`inline-block h-2.5 w-2.5 rotate-45 border border-[#0d0818] ${
                          i < hud.p0.wins ? 'bg-[#6bc4ff]' : 'bg-[#2a2038]'
                        }`}
                      />
                    ))}
                  </div>
                </div>
                <span className="font-arcade text-[10px] sm:text-[11px] text-[#f4eadc] tabular-nums drop-shadow-[0_2px_0_#0d0818]">
                  {Math.ceil(hud.p0.hp / 2)}
                </span>
              </div>
              <div className="relative h-5 sm:h-6 w-full border-2 border-[#f4eadc] bg-[#160f24] shadow-[0_3px_0_#090611]">
                <div
                  className="absolute inset-y-0 left-0 bg-[#f5c84c] transition-all duration-150"
                  style={{ width: `${Math.max(0, Math.min(100, (hud.p0.trailHp / Math.max(1, hud.p0.maxHp)) * 100))}%` }}
                />
                <div
                  className={`absolute inset-y-0 left-0 ${
                    hud.p0.hp <= hud.p0.maxHp * 0.25 ? 'bg-[#ff5e57]' : 'bg-[#2e9bff]'
                  }`}
                  style={{ width: `${Math.max(0, Math.min(100, (hud.p0.hp / Math.max(1, hud.p0.maxHp)) * 100))}%` }}
                />
                <div className="absolute inset-x-0 top-0 h-1 bg-white/25" />
              </div>
              <div className="mt-1 flex items-center justify-between">
                <div
                  className={`relative h-1.5 w-2/3 border transition-colors duration-75 ${
                    hud.p0.staminaFlash
                      ? 'border-[#ff7369] bg-[#3a1622]'
                      : 'border-[#0d0818] bg-[#1a1326]'
                  }`}
                >
                  <div
                    className={`h-full transition-colors duration-75 ${
                      hud.p0.staminaFlash ? 'bg-[#ff9c94]' : 'bg-[#8be3ff]'
                    }`}
                    style={{ width: `${Math.max(0, Math.min(100, hud.p0.guard))}%` }}
                  />
                  <div className="pointer-events-none absolute inset-y-0 left-1/3 w-[1px] bg-[#0d0818]/85" />
                  <div className="pointer-events-none absolute inset-y-0 left-2/3 w-[1px] bg-[#0d0818]/85" />
                </div>
                {hud.p0.combo >= 2 && (
                  <span className="font-arcade text-[9px] text-[#ffe27a] tabular-nums drop-shadow-[0_2px_0_#0d0818]">
                    {hud.p0.combo} HIT
                  </span>
                )}
              </div>
              {/* P1 Elemental Special Bar (Red = Fire, Blue = Water) */}
              <div className="mt-1 flex items-center gap-1.5">
                <div
                  className={`relative h-2.5 w-3/4 border shadow-[0_2px_0_#090611] ${
                    hud.p0.rageElement === 'water'
                      ? hud.p0.rage >= hud.p0.maxRage
                        ? 'border-[#8ef0ff] bg-[#0a1829] animate-pulse'
                        : 'border-[#1f6da8] bg-[#0a1424]'
                      : hud.p0.rage >= hud.p0.maxRage
                        ? 'border-[#ffde6b] bg-[#240a0a] animate-pulse'
                        : 'border-[#a8242c] bg-[#1c0b0e]'
                  }`}
                >
                  <div
                    className={`h-full transition-all duration-100 ${
                      hud.p0.rageElement === 'water'
                        ? hud.p0.rage >= hud.p0.maxRage
                          ? 'bg-gradient-to-r from-[#1d6dff] via-[#38d6ff] to-[#dcfbff]'
                          : 'bg-gradient-to-r from-[#0e4280] to-[#22a7ff]'
                        : hud.p0.rage >= hud.p0.maxRage
                          ? 'bg-gradient-to-r from-[#ff2d2d] via-[#ff7b2e] to-[#ffe885]'
                          : 'bg-gradient-to-r from-[#8c141c] to-[#ff2d2d]'
                    }`}
                    style={{
                      width: `${Math.max(0, Math.min(100, (hud.p0.rage / Math.max(1, hud.p0.maxRage)) * 100))}%`,
                    }}
                  />
                  <div className="absolute inset-x-0 top-0 h-[1px] bg-white/30" />
                </div>
                <span
                  className={`font-pixel text-[8px] sm:text-[9px] tracking-wide whitespace-nowrap drop-shadow-[0_2px_0_#0d0818] tabular-nums ${
                    hud.p0.rageElement === 'water'
                      ? hud.p0.rage >= hud.p0.maxRage
                        ? 'text-[#b8f4ff]'
                        : 'text-[#66ccff]'
                      : hud.p0.rage >= hud.p0.maxRage
                        ? 'text-[#ffde6b]'
                        : 'text-[#ff6b6b]'
                  }`}
                >
                  {hud.p0.rage >= hud.p0.maxRage
                    ? hud.p0.rageElement === 'water'
                      ? `${formatKeyCode(mode === 'local' || mode === 'coopLocal' ? keyBindings.localP1.slash : keyBindings.primary.slash)}: WATER!`
                      : `${formatKeyCode(mode === 'local' || mode === 'coopLocal' ? keyBindings.localP1.slash : keyBindings.primary.slash)}: FIRE!`
                    : `${hud.p0.rageElement === 'water' ? 'WATER' : 'FIRE'} ${Math.round(hud.p0.rage)}`}
                </span>
              </div>
              {(hud.p0.powerTimer > 0 || hud.p0.speedTimer > 0 || hud.p0.shieldActive) && (
                <div className="mt-1 flex items-center gap-2 font-pixel text-[9px] tracking-wide drop-shadow-[0_2px_0_#0d0818] tabular-nums">
                  {hud.p0.powerTimer > 0 && (
                    <span className="text-[#ff9c5a]">FURY {Math.ceil(hud.p0.powerTimer)}S</span>
                  )}
                  {hud.p0.speedTimer > 0 && (
                    <span className="text-[#8ef0ff]">SWIFT {Math.ceil(hud.p0.speedTimer)}S</span>
                  )}
                  {hud.p0.shieldActive && (
                    <span className="text-[#ffe169]">WARD</span>
                  )}
                </div>
              )}
            </div>

            {/* Center Arcade Timer & Quick Controls */}
            <div
              className={`flex flex-col items-center ${
                hud.tripleBossMode
                  ? 'flex-1 min-w-0'
                  : hud.activeBossId === 'shadow_shogun' || hud.activeBossId === 'blood_moon_rex'
                    ? 'order-3 shrink-0'
                    : 'shrink-0'
              }`}
            >
              <div
                className={`flex flex-col items-center border-2 bg-[#170f24] px-2.5 py-1 shadow-[0_3px_0_#090611] ${
                  hud.tripleBossMode
                    ? 'min-w-[118px] sm:min-w-[144px] border-[#52e6b0]'
                    : 'min-w-[66px] sm:min-w-[78px] border-[#f5b942]'
                }`}
              >
                <span
                  className={`font-pixel text-[8px] leading-none ${
                    hud.tripleBossMode
                      ? 'text-[#52e6b0]'
                      : hud.activeBossId === 'blood_moon_rex'
                        ? 'text-[#ff6b4a]'
                        : hud.isDinoBoss
                          ? 'text-[#7effa0]'
                          : hud.activeBossId === 'shadow_shogun'
                            ? 'text-[#6cf2ff]'
                            : 'text-[#f5b942]'
                  }`}
                >
                  {hud.tripleBossMode
                    ? 'TRIPLE BOSS'
                    : hud.isDinoBoss || hud.activeBossId === 'shadow_shogun' || hud.activeBossId === 'blood_moon_rex'
                      ? 'BOSS'
                      : `R${hud.round}`}
                </span>
                <span
                  className={`font-arcade text-sm sm:text-base leading-tight tabular-nums ${
                    hud.tripleBossMode
                      ? hud.roundPhase === 'MATCH_END' || hud.roundPhase === 'KO'
                        ? hud.matchWinner === 0
                          ? 'text-[#7effa0]'
                          : 'text-[#ff6259]'
                        : 'text-[#fff6df]'
                      : hud.timerInt <= 15
                        ? 'text-[#ff6259]'
                        : 'text-[#fff6df]'
                  }`}
                >
                  {hud.tripleBossMode
                    ? formatSpeedrunTime(hud.tripleBossElapsedMs ?? 0)
                    : String(hud.timerInt).padStart(2, '0')}
                </span>
              </div>
              {hud.storyLevel !== undefined &&
                (hud.totalWaves ?? 0) >= 1 &&
                hud.activeBossId !== 'shadow_shogun' &&
                hud.activeBossId !== 'blood_moon_rex' && (
                  <div className="mt-1 border border-[#f5b942]/80 bg-[#1a112b]/95 px-2 py-0.5 shadow-[0_2px_0_#090611]">
                    <span className="font-arcade text-[8px] sm:text-[9px] tracking-wider text-[#ffe27a] tabular-nums whitespace-nowrap">
                      WAVE {(hud.waveIndex ?? 0) + 1}/{hud.totalWaves}
                    </span>
                  </div>
                )}
              <div className="pointer-events-auto mt-1 flex items-center gap-1">
                <button
                  type="button"
                  onClick={toggleMusic}
                  title="Toggle Music"
                  className="flex h-6 w-6 items-center justify-center border border-[#6b5344] bg-[#1a1228]/90 text-[#f4eadc] hover:bg-[#2c2040] cursor-pointer"
                >
                  <Music className={`h-3 w-3 ${musicOn ? 'text-[#f5b942]' : 'text-[#736785]'}`} />
                </button>
                <button
                  type="button"
                  onClick={toggleSfx}
                  title="Toggle SFX"
                  className="flex h-6 w-6 items-center justify-center border border-[#6b5344] bg-[#1a1228]/90 text-[#f4eadc] hover:bg-[#2c2040] cursor-pointer"
                >
                  {sfxOn ? (
                    <Volume2 className="h-3 w-3 text-[#5ac8ff]" />
                  ) : (
                    <VolumeX className="h-3 w-3 text-[#736785]" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={toggleMeme}
                  title="Toggle Meme Sounds"
                  className="flex h-6 w-6 items-center justify-center border border-[#6b5344] bg-[#1a1228]/90 text-[#f4eadc] hover:bg-[#2c2040] cursor-pointer"
                >
                  <Laugh className={`h-3 w-3 ${memeOn ? 'text-[#7effa0]' : 'text-[#736785]'}`} />
                </button>
                {mode !== 'online' ? (
                  <button
                    type="button"
                    onClick={() => setScreen(screen === 'PAUSED' ? 'PLAYING' : 'PAUSED')}
                    title="Pause"
                    className="flex h-6 w-6 items-center justify-center border border-[#6b5344] bg-[#1a1228]/90 text-[#f4eadc] hover:bg-[#2c2040] cursor-pointer"
                  >
                    <Pause className="h-3 w-3" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleReturnTitle}
                    title="Leave Online Match"
                    className="flex h-6 w-6 items-center justify-center border border-[#6b5344] bg-[#1a1228]/90 text-[#ff8773] hover:bg-[#4a1c26] cursor-pointer"
                  >
                    <X className="h-3 w-3" />
                  </button>
                )}
              </div>
            </div>

            {/* Top-Center Boss HP Bar (Shadow Shogun / Blood Moon Rex) OR Spacer (Triple Boss) OR Standard P2 Cluster */}
            {hud.tripleBossMode ? (
              <div className="hidden sm:block w-44 sm:w-56 shrink-0" />
            ) : hud.activeBossId === 'shadow_shogun' ? (
              <>
                <div className="order-2 flex-1 min-w-0 flex flex-col items-center px-1 sm:px-3">
                  {/* Ornate Header Plaque */}
                  <div className="relative -mb-[2px] z-10 border-2 border-[#a9b5cc] bg-[#2a273d] px-3 sm:px-5 py-0.5 shadow-[0_2px_0_#0b0814]">
                    <span className="font-arcade text-[9px] sm:text-[11px] tracking-wider text-[#fff6df] drop-shadow-[0_2px_0_#100b1d] whitespace-nowrap">
                      SHADOW SHOGUN
                    </span>
                  </div>
                  {/* Ornate Steel-Violet Retro Frame */}
                  <div className="relative w-full max-w-md border-[3px] border-[#8b98b3] bg-[#181426] p-[3px] shadow-[0_4px_0_#090611]">
                    {/* Subtle pixel corner brackets */}
                    <span className="pointer-events-none absolute -top-1 -left-1 h-2.5 w-2.5 border-t-2 border-l-2 border-[#d4deed]" />
                    <span className="pointer-events-none absolute -top-1 -right-1 h-2.5 w-2.5 border-t-2 border-r-2 border-[#d4deed]" />
                    <span className="pointer-events-none absolute -bottom-1 -left-1 h-2.5 w-2.5 border-b-2 border-l-2 border-[#d4deed]" />
                    <span className="pointer-events-none absolute -bottom-1 -right-1 h-2.5 w-2.5 border-b-2 border-r-2 border-[#d4deed]" />
                    <div className="relative h-4 sm:h-5 w-full overflow-hidden border border-[#0b0714] bg-[#4a1019]">
                      {/* Trailing damage bar */}
                      <div
                        className="absolute inset-y-0 left-0 bg-[#ffe27a] transition-all duration-150"
                        style={{
                          width: `${Math.max(0, Math.min(100, (hud.p1.trailHp / Math.max(1, hud.p1.maxHp)) * 100))}%`,
                        }}
                      />
                      {/* Primary amber-to-crimson fill */}
                      <div
                        className="absolute inset-y-0 left-0 bg-gradient-to-r from-[#ffbf36] via-[#f57e25] to-[#cc1f2d]"
                        style={{
                          width: `${Math.max(0, Math.min(100, (hud.p1.hp / Math.max(1, hud.p1.maxHp)) * 100))}%`,
                        }}
                      />
                      <div className="absolute inset-x-0 top-0 h-1 bg-white/25" />
                    </div>
                  </div>
                  {/* HP % + Wave Pill Badges */}
                  <div className="-mt-[2px] flex items-center gap-1.5">
                    <div className="border-2 border-[#8b98b3] bg-[#211d30] px-2.5 py-0.5 shadow-[0_2px_0_#090611]">
                      <span className="font-arcade text-[8px] sm:text-[9px] text-[#fff6df] tabular-nums">
                        HP: {Math.max(0, Math.ceil((hud.p1.hp / Math.max(1, hud.p1.maxHp)) * 100))}%
                      </span>
                    </div>
                    {hud.storyLevel !== undefined && (hud.totalWaves ?? 0) >= 1 && (
                      <div className="border-2 border-[#f5b942]/80 bg-[#1a112b] px-2 py-0.5 shadow-[0_2px_0_#090611]">
                        <span className="font-arcade text-[8px] sm:text-[9px] text-[#ffe27a] tabular-nums">
                          WAVE {(hud.waveIndex ?? 0) + 1}/{hud.totalWaves}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              </>
            ) : hud.activeBossId === 'blood_moon_rex' ? (
              <>
                <div className="order-2 flex-1 min-w-0 flex flex-col items-center px-1 sm:px-3">
                  {/* Ornate Blood-Moon Header Plaque */}
                  <div className={`relative -mb-[2px] z-10 flex items-center gap-2 border-2 px-3 sm:px-5 py-0.5 shadow-[0_2px_0_#0b0814] ${hud.rexEnraged ? 'border-[#ff6b4a] bg-[#3b0c14]' : 'border-[#d4a44a] bg-[#2a1218]'}`}>
                    <span className="font-arcade text-[9px] sm:text-[11px] tracking-wider text-[#fff6df] drop-shadow-[0_2px_0_#100b1d] whitespace-nowrap">
                      BLOOD MOON REX
                    </span>
                    {hud.rexEnraged && (
                      <span className="font-pixel text-[7px] sm:text-[8px] text-[#ffd85c] animate-pulse whitespace-nowrap">
                        ENRAGED
                      </span>
                    )}
                  </div>
                  {/* Ornate Crimson-Gold Obsidian Retro Frame */}
                  <div className={`relative w-full max-w-md border-[3px] bg-[#1a0c12] p-[3px] shadow-[0_4px_0_#090611] ${hud.rexEnraged ? 'border-[#ff3b30]' : 'border-[#c8963e]'}`}>
                    <span className="pointer-events-none absolute -top-1 -left-1 h-2.5 w-2.5 border-t-2 border-l-2 border-[#ffe27a]" />
                    <span className="pointer-events-none absolute -top-1 -right-1 h-2.5 w-2.5 border-t-2 border-r-2 border-[#ffe27a]" />
                    <span className="pointer-events-none absolute -bottom-1 -left-1 h-2.5 w-2.5 border-b-2 border-l-2 border-[#ffe27a]" />
                    <span className="pointer-events-none absolute -bottom-1 -right-1 h-2.5 w-2.5 border-b-2 border-r-2 border-[#ffe27a]" />
                    <div className="relative h-4 sm:h-5 w-full overflow-hidden border border-[#0b0508] bg-[#3d0a12]">
                      <div
                        className="absolute inset-y-0 left-0 bg-[#ffe27a] transition-all duration-150"
                        style={{
                          width: `${Math.max(0, Math.min(100, (hud.p1.trailHp / Math.max(1, hud.p1.maxHp)) * 100))}%`,
                        }}
                      />
                      <div
                        className={`absolute inset-y-0 left-0 ${
                          hud.rexEnraged
                            ? 'bg-gradient-to-r from-[#ff2b3d] via-[#ff6a00] to-[#ffd85c]'
                            : 'bg-gradient-to-r from-[#b81d2c] via-[#e84a2a] to-[#ffbd38]'
                        }`}
                        style={{
                          width: `${Math.max(0, Math.min(100, (hud.p1.hp / Math.max(1, hud.p1.maxHp)) * 100))}%`,
                        }}
                      />
                      <div className="absolute inset-x-0 top-0 h-1 bg-white/25" />
                    </div>
                  </div>
                  {/* HP % + Wave Pill Badges */}
                  <div className="-mt-[2px] flex items-center gap-1.5">
                    <div className={`border-2 bg-[#230e14] px-2.5 py-0.5 shadow-[0_2px_0_#090611] ${hud.rexEnraged ? 'border-[#ff3b30]' : 'border-[#c8963e]'}`}>
                      <span className="font-arcade text-[8px] sm:text-[9px] text-[#fff6df] tabular-nums">
                        HP: {Math.max(0, Math.ceil((hud.p1.hp / Math.max(1, hud.p1.maxHp)) * 100))}%
                      </span>
                    </div>
                    {hud.storyLevel !== undefined && (hud.totalWaves ?? 0) >= 1 && (
                      <div className="border-2 border-[#f5b942]/80 bg-[#1a112b] px-2 py-0.5 shadow-[0_2px_0_#090611]">
                        <span className="font-arcade text-[8px] sm:text-[9px] text-[#ffe27a] tabular-nums">
                          WAVE {(hud.waveIndex ?? 0) + 1}/{hud.totalWaves}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              </>
            ) : (
            <div className="flex-1 min-w-0">
              <div className="mb-1 flex items-baseline justify-between gap-2 px-0.5">
                <span className="font-arcade text-[10px] sm:text-[11px] text-[#f4eadc] tabular-nums drop-shadow-[0_2px_0_#0d0818]">
                  {Math.ceil(hud.p1.hp / 2)}
                </span>
                <div className="flex items-center gap-2 min-w-0">
                  <div className="flex items-center gap-1" aria-label={`P2 rounds won: ${hud.p1.wins}`}>
                    {Array.from({ length: hud.roundsToWin }).map((_, i) => (
                      <span
                        key={i}
                        className={`inline-block h-2.5 w-2.5 rotate-45 border border-[#0d0818] ${
                          i < hud.p1.wins ? 'bg-[#ff6e59]' : 'bg-[#2a2038]'
                        }`}
                      />
                    ))}
                  </div>
                  <span
                    className={`font-arcade text-[10px] sm:text-xs truncate drop-shadow-[0_2px_0_#0d0818] ${
                      hud.coopMode
                        ? 'text-[#ffe169]'
                        : hud.isDinoBoss
                          ? 'text-[#7effa0]'
                          : 'text-[#ff6e59]'
                    }`}
                  >
                    {hud.p1.name}
                  </span>
                </div>
              </div>
              <div className="relative h-5 sm:h-6 w-full border-2 border-[#f4eadc] bg-[#160f24] shadow-[0_3px_0_#090611]">
                <div
                  className="absolute inset-y-0 right-0 bg-[#f5c84c] transition-all duration-150"
                  style={{ width: `${Math.max(0, Math.min(100, (hud.p1.trailHp / Math.max(1, hud.p1.maxHp)) * 100))}%` }}
                />
                <div
                  className={`absolute inset-y-0 right-0 ${
                    hud.coopMode
                      ? hud.p1.hp <= hud.p1.maxHp * 0.25
                        ? 'bg-[#ff5e57]'
                        : 'bg-[#36a89b]'
                      : hud.isDinoBoss
                        ? 'bg-[#36b36c]'
                        : hud.p1.hp <= hud.p1.maxHp * 0.25
                          ? 'bg-[#ff3b30]'
                          : 'bg-[#e2444d]'
                  }`}
                  style={{ width: `${Math.max(0, Math.min(100, (hud.p1.hp / Math.max(1, hud.p1.maxHp)) * 100))}%` }}
                />
                <div className="absolute inset-x-0 top-0 h-1 bg-white/25" />
              </div>
              <div className="mt-1 flex items-center justify-between">
                {hud.p1.combo >= 2 ? (
                  <span className="font-arcade text-[9px] text-[#ffe27a] tabular-nums drop-shadow-[0_2px_0_#0d0818]">
                    {hud.p1.combo} HIT
                  </span>
                ) : (
                  <span />
                )}
                <div
                  className={`relative h-1.5 w-2/3 border transition-colors duration-75 ${
                    hud.p1.staminaFlash
                      ? 'border-[#ff7369] bg-[#3a1622]'
                      : 'border-[#0d0818] bg-[#1a1326]'
                  }`}
                >
                  <div
                    className={`ml-auto h-full transition-colors duration-75 ${
                      hud.p1.staminaFlash ? 'bg-[#ff9c94]' : 'bg-[#ffbe6b]'
                    }`}
                    style={{ width: `${Math.max(0, Math.min(100, hud.p1.guard))}%` }}
                  />
                  <div className="pointer-events-none absolute inset-y-0 left-1/3 w-[1px] bg-[#0d0818]/85" />
                  <div className="pointer-events-none absolute inset-y-0 left-2/3 w-[1px] bg-[#0d0818]/85" />
                </div>
              </div>
              {/* P2 Elemental Special Bar (Red = Fire, Blue = Water) */}
              <div className="mt-1 flex items-center justify-end gap-1.5">
                <span
                  className={`font-pixel text-[8px] sm:text-[9px] tracking-wide whitespace-nowrap drop-shadow-[0_2px_0_#0d0818] tabular-nums ${
                    hud.p1.rageElement === 'water'
                      ? hud.p1.rage >= hud.p1.maxRage
                        ? 'text-[#b8f4ff]'
                        : 'text-[#66ccff]'
                      : hud.p1.rage >= hud.p1.maxRage
                        ? 'text-[#ffde6b]'
                        : 'text-[#ff6b6b]'
                  }`}
                >
                  {hud.p1.rage >= hud.p1.maxRage
                    ? mode === 'local' || mode === 'coopLocal'
                      ? hud.p1.rageElement === 'water'
                        ? 'J/ENT: WATER!'
                        : 'J/ENT: FIRE!'
                      : hud.p1.rageElement === 'water'
                        ? 'WATER FULL!'
                        : 'FIRE FULL!'
                    : `${hud.p1.rageElement === 'water' ? 'WATER' : 'FIRE'} ${Math.round(hud.p1.rage)}`}
                </span>
                <div
                  className={`relative h-2.5 w-3/4 border shadow-[0_2px_0_#090611] ${
                    hud.p1.rageElement === 'water'
                      ? hud.p1.rage >= hud.p1.maxRage
                        ? 'border-[#8ef0ff] bg-[#0a1829] animate-pulse'
                        : 'border-[#1f6da8] bg-[#0a1424]'
                      : hud.p1.rage >= hud.p1.maxRage
                        ? 'border-[#ffde6b] bg-[#240a0a] animate-pulse'
                        : 'border-[#a8242c] bg-[#1c0b0e]'
                  }`}
                >
                  <div
                    className={`ml-auto h-full transition-all duration-100 ${
                      hud.p1.rageElement === 'water'
                        ? hud.p1.rage >= hud.p1.maxRage
                          ? 'bg-gradient-to-l from-[#1d6dff] via-[#38d6ff] to-[#dcfbff]'
                          : 'bg-gradient-to-l from-[#0e4280] to-[#22a7ff]'
                        : hud.p1.rage >= hud.p1.maxRage
                          ? 'bg-gradient-to-l from-[#ff2d2d] via-[#ff7b2e] to-[#ffe885]'
                          : 'bg-gradient-to-l from-[#8c141c] to-[#ff2d2d]'
                    }`}
                    style={{
                      width: `${Math.max(0, Math.min(100, (hud.p1.rage / Math.max(1, hud.p1.maxRage)) * 100))}%`,
                    }}
                  />
                  <div className="absolute inset-x-0 top-0 h-[1px] bg-white/30" />
                </div>
              </div>
              {hud.extraEnemies &&
                hud.extraEnemies.some((ex) => ex.hp > 0) && (
                  <div className="mt-1.5 ml-auto flex w-3/4 flex-col gap-1">
                    {hud.extraEnemies.map(
                      (ex, exIdx) =>
                        ex.hp > 0 && (
                          <div key={`${ex.name}-${exIdx}`}>
                            <div className="flex items-baseline justify-between px-0.5 font-arcade text-[8px] drop-shadow-[0_2px_0_#0d0818] tabular-nums">
                              <span className="text-[#f4eadc]">{Math.ceil(ex.hp / 2)}</span>
                              <span className="text-[#d896ff]">{ex.name}</span>
                            </div>
                            <div className="h-2 w-full border border-[#d896ff] bg-[#160f24] shadow-[0_2px_0_#090611]">
                              <div
                                className="ml-auto h-full bg-[#a84ef0]"
                                style={{
                                  width: `${Math.max(0, Math.min(100, (ex.hp / Math.max(1, ex.maxHp)) * 100))}%`,
                                }}
                              />
                            </div>
                          </div>
                        ),
                    )}
                  </div>
                )}
              {(hud.p1.powerTimer > 0 || hud.p1.speedTimer > 0 || hud.p1.shieldActive) && (
                <div className="mt-1 flex items-center justify-end gap-2 font-pixel text-[9px] tracking-wide drop-shadow-[0_2px_0_#0d0818] tabular-nums">
                  {hud.p1.shieldActive && (
                    <span className="text-[#ffe169]">WARD</span>
                  )}
                  {hud.p1.speedTimer > 0 && (
                    <span className="text-[#8ef0ff]">SWIFT {Math.ceil(hud.p1.speedTimer)}S</span>
                  )}
                  {hud.p1.powerTimer > 0 && (
                    <span className="text-[#ff9c5a]">FURY {Math.ceil(hud.p1.powerTimer)}S</span>
                  )}
                </div>
              )}
            </div>
            )}
          </div>

          {/* TRIPLE BOSS 3 COMPACT LABELED HP BARS */}
          {hud.tripleBossMode && hud.tripleBosses && hud.tripleBosses.length > 0 && (
            <div className="mx-auto mt-0.5 flex w-full max-w-4xl items-center justify-center gap-2 sm:gap-3 px-1">
              {hud.tripleBosses.map((boss) => {
                const isCrimson = boss.id === 'crimson_fang';
                const isShadow = boss.id === 'shadow_shogun';
                const isRex = boss.id === 'blood_moon_rex';
                const pct = Math.max(0, Math.min(100, (boss.hp / Math.max(1, boss.maxHp)) * 100));
                const borderCls = boss.ko
                  ? 'border-[#4a4159]'
                  : isCrimson
                    ? 'border-[#ff6e59]'
                    : isShadow
                      ? 'border-[#8fb8ff]'
                      : boss.enraged
                        ? 'border-[#ff3b30]'
                        : 'border-[#d4a44a]';
                const fillCls = boss.ko
                  ? 'bg-[#362f42]'
                  : isCrimson
                    ? 'bg-gradient-to-r from-[#b82032] via-[#e64642] to-[#ff9b61]'
                    : isShadow
                      ? 'bg-gradient-to-r from-[#3a5cb8] via-[#6ca5ff] to-[#c4f0ff]'
                      : boss.enraged
                        ? 'bg-gradient-to-r from-[#ff2b3d] via-[#ff6a00] to-[#ffd85c]'
                        : 'bg-gradient-to-r from-[#b81d2c] via-[#e84a2a] to-[#ffbd38]';
                const textCls = boss.ko
                  ? 'text-[#7e748f]'
                  : isCrimson
                    ? 'text-[#ff8a75]'
                    : isShadow
                      ? 'text-[#a3d0ff]'
                      : boss.enraged
                        ? 'text-[#ffd85c]'
                        : 'text-[#ffe27a]';
                return (
                  <div
                    key={boss.id}
                    className={`flex-1 min-w-0 transition-opacity duration-200 ${boss.ko ? 'opacity-50' : 'opacity-100'}`}
                  >
                    <div className="mb-0.5 flex items-baseline justify-between gap-1 px-0.5 font-arcade text-[7px] sm:text-[8px] drop-shadow-[0_2px_0_#0d0818] tabular-nums">
                      <span className={`${textCls} truncate`}>
                        {isRex ? (boss.enraged ? 'REX · ENRAGED' : 'BLOOD MOON REX') : boss.name}
                      </span>
                      <span className={boss.ko ? 'text-[#ff7369] shrink-0' : 'text-[#f4eadc] shrink-0'}>
                        {boss.ko ? 'KO' : `${Math.ceil(pct)}%`}
                      </span>
                    </div>
                    <div className={`relative h-2.5 w-full overflow-hidden border bg-[#160f24] shadow-[0_2px_0_#090611] ${borderCls}`}>
                      <div className={`h-full transition-all duration-100 ${fillCls}`} style={{ width: `${pct}%` }} />
                      {!boss.ko && <div className="absolute inset-x-0 top-0 h-[1px] bg-white/25" />}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* CO-OP EXTREME TEAM ENEMY / BOSS BAR STRIP */}
          {hud.coopMode && hud.coopEnemies && hud.coopEnemies.length > 0 && (
            <div className="mx-auto mt-1 flex w-full max-w-2xl items-center justify-center gap-3 px-2">
              {hud.coopEnemies.map((en) => (
                <div key={en.name} className="flex-1 min-w-0">
                  <div className="flex items-baseline justify-between px-0.5 font-arcade text-[8px] sm:text-[9px] drop-shadow-[0_2px_0_#0d0818] tabular-nums">
                    <span className={en.isDino ? 'text-[#7effa0]' : en.isKage ? 'text-[#d896ff]' : 'text-[#ff7b6b]'}>
                      {en.isDino ? 'BOSS · KING REX' : en.name}
                    </span>
                    <span className="text-[#f4eadc]">{Math.max(0, Math.ceil(en.hp / 2))} / {Math.ceil(en.maxHp / 2)}</span>
                  </div>
                  <div
                    className={`h-3 w-full border-2 bg-[#160f24] shadow-[0_2px_0_#090611] ${
                      en.isDino ? 'border-[#7effa0]' : en.isKage ? 'border-[#c46bff]' : 'border-[#ff6e59]'
                    }`}
                  >
                    <div
                      className={`h-full transition-all duration-100 ${
                        en.isDino ? 'bg-[#36b36c]' : en.isKage ? 'bg-[#a84ef0]' : 'bg-[#e2444d]'
                      }`}
                      style={{
                        width: `${Math.max(0, Math.min(100, (en.hp / Math.max(1, en.maxHp)) * 100))}%`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
          </div>

          {/* Center Boss Incoming / Round Winner Announcement (INTRO animation is rendered on canvas!) */}

          {screen === 'PLAYING' && (hud.gauntletTransition ?? 0) > 0 && (
            <div className="flex flex-col items-center justify-center gap-1.5">
              <div className="font-arcade text-xl sm:text-3xl text-[#7effa0] drop-shadow-[0_5px_0_#100c1c] tracking-wider text-center">
                {hud.gauntletLabel || 'INCOMING: KING REX!'}
              </div>
              {hud.gauntletSubLabel && (
                <div className="border border-[#ffe27a]/70 bg-[#140d22]/90 px-3 py-1 shadow-[0_3px_0_#090611]">
                  <span className="font-arcade text-[10px] sm:text-xs tracking-wider text-[#ffe27a]">
                    {hud.gauntletSubLabel}
                  </span>
                </div>
              )}
            </div>
          )}

          {screen === 'PLAYING' && hud.roundPhase === 'ROUND_END' && (
            <div className="flex flex-col items-center justify-center">
              <div className="font-arcade text-xl sm:text-3xl text-[#ffe27a] drop-shadow-[0_5px_0_#100c1c]">
                {hud.roundWinner === -1
                  ? 'DOUBLE K.O.!'
                  : hud.roundWinner === 0
                    ? `${hud.p0.name} TAKES ROUND`
                    : `${hud.p1.name} TAKES ROUND`}
              </div>
            </div>
          )}

          {/* Transient Control Hint & Level 4 Crimson Fang Boss HP Bar */}
          <div className="flex flex-col items-center gap-2">
            {screen === 'PLAYING' && hud.activeBossId === 'crimson_fang' && (
              <div className="w-full max-w-lg px-2 pb-1">
                <div className="mb-1 flex items-baseline justify-between font-arcade text-[9px] sm:text-[10px] drop-shadow-[0_2px_0_#0d0818] tabular-nums">
                  <span className="flex items-center gap-1.5 text-[#ffd85c]">
                    <Skull className="h-3.5 w-3.5 text-[#ff4d4d]" />
                    <span>BOSS · {hud.p1.name}</span>
                  </span>
                  <span className="text-[#fff6df]">
                    {Math.max(0, Math.ceil(hud.p1.hp / 2))} / {Math.ceil(hud.p1.maxHp / 2)}
                  </span>
                </div>
                <div className="relative h-4 sm:h-5 w-full border-2 border-[#ffd85c] bg-[#1a0a10] shadow-[0_3px_0_#090611]">
                  <div
                    className="absolute inset-y-0 left-0 bg-[#ffe27a] transition-all duration-150"
                    style={{
                      width: `${Math.max(0, Math.min(100, (hud.p1.trailHp / Math.max(1, hud.p1.maxHp)) * 100))}%`,
                    }}
                  />
                  <div
                    className="absolute inset-y-0 left-0 bg-gradient-to-r from-[#8f101d] via-[#e22c39] to-[#ff7b3b]"
                    style={{
                      width: `${Math.max(0, Math.min(100, (hud.p1.hp / Math.max(1, hud.p1.maxHp)) * 100))}%`,
                    }}
                  />
                  <div className="absolute inset-x-0 top-0 h-1 bg-white/25" />
                </div>
              </div>
            )}

            {showControlHint && screen === 'PLAYING' && !isTouchDevice && (
              <p className="font-pixel text-[10px] sm:text-[11px] text-[#f4eadc]/90 drop-shadow-[0_2px_0_#0d0818] text-center">
                {mode === 'local' || mode === 'coopLocal'
                  ? formatLocalHints(keyBindings.localP1, keyBindings.localP2)
                  : formatPrimaryHints(keyBindings.primary)}
              </p>
            )}

            {/* Mobile Touch Controls (coarse pointer only) */}
            {isTouchDevice && screen === 'PLAYING' && mode !== 'local' && mode !== 'coopLocal' && (
              <div className="pointer-events-auto flex w-full items-end justify-between px-1 pb-1">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    {...bindTouch('left')}
                    className="h-12 w-12 border-2 border-[#f4eadc]/70 bg-[#1a1228]/70 font-arcade text-sm text-[#fff6df] active:bg-[#3ea4f5]"
                  >
                    &lt;
                  </button>
                  <button
                    type="button"
                    {...bindTouch('right')}
                    className="h-12 w-12 border-2 border-[#f4eadc]/70 bg-[#1a1228]/70 font-arcade text-sm text-[#fff6df] active:bg-[#3ea4f5]"
                  >
                    &gt;
                  </button>
                  <button
                    type="button"
                    {...bindTouch('up')}
                    className="h-12 w-12 border-2 border-[#f4eadc]/70 bg-[#1a1228]/70 font-arcade text-[10px] text-[#fff6df] active:bg-[#3ea4f5]"
                  >
                    JMP
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    {...bindTouch('heavy')}
                    className="h-11 w-12 border-2 border-[#f5b942]/70 bg-[#1a1228]/70 font-arcade text-[9px] text-[#ffe27a] active:bg-[#a86a1f]"
                  >
                    HVY
                  </button>
                  <button
                    type="button"
                    {...bindTouch('lunge')}
                    className="h-11 w-12 border-2 border-[#f4eadc]/70 bg-[#1a1228]/70 font-arcade text-[9px] text-[#8be3ff] active:bg-[#235d9e]"
                  >
                    DSH
                  </button>
                  <button
                    type="button"
                    {...bindTouch('slash')}
                    className={`col-span-2 h-11 w-full border-2 font-arcade text-[9px] text-[#fff8e7] ${
                      hud.p0.rage >= hud.p0.maxRage
                        ? hud.p0.rageElement === 'water'
                          ? 'border-[#8ef0ff] bg-[#1685e6] animate-pulse'
                          : 'border-[#ffde6b] bg-[#d92626] animate-pulse'
                        : 'border-[#ff6e59] bg-[#c83b45]/80 active:bg-[#ff6e59]'
                    }`}
                  >
                    {hud.p0.rage >= hud.p0.maxRage
                      ? hud.p0.rageElement === 'water'
                        ? 'WAVE'
                        : 'FIRE'
                      : 'CUT'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* PAUSE MODAL */}
      {screen === 'PAUSED' && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#0c0816]/70 p-4">
          <div className="pixel-border w-full max-w-xs bg-[#1a1228] p-6 text-center">
            <h2 className="font-arcade text-base text-[#ffe27a] mb-5">PAUSED</h2>
            <div className="flex flex-col gap-3">
              <button
                type="button"
                onClick={() => setScreen('PLAYING')}
                className="pixel-btn bg-[#235d9e] py-2.5 font-arcade text-[10px] text-[#fff8e7] hover:bg-[#2c72bf] cursor-pointer"
              >
                RESUME
              </button>
              <button
                type="button"
                onClick={() => openSettings('controls')}
                className="pixel-btn flex items-center justify-center gap-1.5 bg-[#2a213d] py-2.5 font-arcade text-[10px] text-[#ffe27a] hover:bg-[#3a2d54] cursor-pointer"
              >
                <Settings className="h-3.5 w-3.5" />
                <span>SETTINGS</span>
              </button>
              <button
                type="button"
                onClick={handleRematch}
                className="pixel-btn bg-[#35264a] py-2.5 font-arcade text-[10px] text-[#f4eadc] hover:bg-[#493466] cursor-pointer"
              >
                RESTART
              </button>
              <button
                type="button"
                onClick={handleReturnTitle}
                className="pixel-btn bg-[#6b2333] py-2.5 font-arcade text-[10px] text-[#fff8e7] hover:bg-[#852c40] cursor-pointer"
              >
                TITLE
              </button>
            </div>
            <p className="mt-4 text-[10px] text-[#bfb3cf] leading-relaxed">
              {mode === 'local' || mode === 'coopLocal'
                ? formatLocalHints(keyBindings.localP1, keyBindings.localP2)
                : formatPrimaryHints(keyBindings.primary)}
            </p>
          </div>
        </div>
      )}

      {/* MATCH OVER / STAGE CLEAR MODAL */}
      {screen === 'MATCH_OVER' && mode === 'solo' && (() => {
        const lvlId = hud.storyLevel ?? selectedStoryLevel;
        const lvl = getStoryLevel(lvlId);
        const cleared = hud.matchWinner === 0;
        const hasNext = lvlId < STORY_LEVELS.length;

        return (
          <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#0c0816]/76 p-4">
            <div className="pixel-border w-full max-w-sm bg-[#1a1228] p-6 text-center">
              <p
                className={`font-pixel text-[11px] mb-1 ${
                  cleared ? 'text-[#7effa0]' : 'text-[#ff8773]'
                }`}
              >
                {cleared && !hasNext
                  ? 'STORY COMPLETE'
                  : `${lvl.actLabel} · LEVEL ${lvl.id}`}
              </p>
              <h2
                className={`font-arcade text-xl mb-1.5 ${
                  cleared ? 'text-[#ffe27a]' : 'text-[#ff6e59]'
                }`}
              >
                {cleared && lvlId === 10
                  ? 'VICTORY!'
                  : cleared
                    ? 'STAGE CLEAR'
                    : 'STAGE FAILED'}
              </h2>
              <p className="font-pixel text-[10px] text-[#c8bcd6] mb-3">{lvl.title}</p>
              {cleared && lvlId === 10 && (
                <div className="mb-3 inline-block border-2 border-[#3fd48a] bg-[#0f2e22] px-3 py-1 shadow-[0_2px_0_#081812]">
                  <span className="font-arcade text-[9px] text-[#7effa0]">
                    PRIMAL BLADE UNLOCKED!
                  </span>
                </div>
              )}

              <div className="mb-5 flex items-center justify-center gap-6 border-y-2 border-[#352748] py-3 tabular-nums">
                <div>
                  <div className="font-arcade text-[10px] text-[#6bc4ff]">{hud.p0.name}</div>
                  <div className="font-arcade text-base text-[#fff6df] mt-1">
                    {Math.max(0, Math.ceil(hud.p0.hp / 2))} HP
                  </div>
                </div>
                <span className="font-arcade text-xs text-[#8f82a3]">VS</span>
                <div>
                  <div className="font-arcade text-[10px] text-[#ff6e59]">
                    {lvl.isBoss
                      ? lvl.waves[lvl.waves.length - 1][0].name
                      : `${lvl.waves.length} WAVES`}
                  </div>
                  <div className="font-arcade text-base text-[#fff6df] mt-1">
                    {cleared ? 'KO' : `${Math.max(0, Math.ceil(hud.p1.hp / 2))} HP`}
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-2.5">
                {cleared && hasNext && (
                  <button
                    type="button"
                    onClick={() => startStoryLevel(lvlId + 1)}
                    className="pixel-btn flex items-center justify-center gap-2 bg-[#237a57] py-3 font-arcade text-[11px] text-[#fff8e7] hover:bg-[#2c966c] cursor-pointer"
                  >
                    <Play className="h-4 w-4" />
                    <span>NEXT LEVEL</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => startStoryLevel(lvlId)}
                  className={`pixel-btn flex items-center justify-center gap-2 py-2.5 font-arcade text-[10px] text-[#fff8e7] cursor-pointer ${
                    cleared && hasNext
                      ? 'bg-[#35264a] hover:bg-[#493466]'
                      : 'bg-[#c83b45] hover:bg-[#dc4852] py-3 text-[11px]'
                  }`}
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>{cleared ? 'REPLAY' : 'RETRY'}</span>
                </button>
                <button
                  type="button"
                  onClick={openStoryLevelSelect}
                  className="pixel-btn bg-[#235d9e] py-2.5 font-arcade text-[10px] text-[#fff8e7] hover:bg-[#2c72bf] cursor-pointer"
                >
                  LEVEL SELECT
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* OPPONENT DISCONNECTED FALLBACK OVERLAY (Online 1v1) */}
      {(screen === 'PLAYING' || screen === 'MATCH_OVER') &&
        mode === 'online' &&
        onlineDisconnectedMsg && (
          <div className="absolute inset-0 z-40 flex items-center justify-center bg-[#0c0816]/82 p-4">
            <div className="pixel-border w-full max-w-sm bg-[#1a1228] p-6 text-center">
              <p className="font-pixel text-[10px] text-[#ff7369] mb-1">CONNECTION LOST</p>
              <h2 className="font-arcade text-base text-[#ffe27a] mb-3">
                OPPONENT DISCONNECTED
              </h2>
              <p className="font-pixel text-[10px] text-[#c8bcd6] mb-5 leading-relaxed">
                {onlineDisconnectedMsg}
              </p>
              <div className="flex flex-col gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    onlineSessionRef.current?.disconnect(false);
                    setOnlineStatus('idle');
                    setOnlineRoomCode('');
                    setOnlineSetup(null);
                    setOnlineDisconnectedMsg('');
                    setOnlineError('');
                    const demo = createMatchState('AZURE', 'CRIMSON', 1, 0, 0);
                    demo.roundPhase = 'FIGHT';
                    matchRef.current = demo;
                    rendererRef.current?.resetEffects(demo);
                    setMode('demo');
                    setScreen('ONLINE_LOBBY');
                  }}
                  className="pixel-btn bg-[#235d9e] py-2.5 font-arcade text-[10px] text-[#fff8e7] hover:bg-[#2c72bf] cursor-pointer"
                >
                  BACK TO ONLINE LOBBY
                </button>
                <button
                  type="button"
                  onClick={handleReturnTitle}
                  className="pixel-btn bg-[#2c213d] py-2.5 font-arcade text-[10px] text-[#f4eadc] hover:bg-[#3d2e55] cursor-pointer"
                >
                  TITLE
                </button>
              </div>
            </div>
          </div>
        )}

      {screen === 'MATCH_OVER' && mode === 'tripleBoss' && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#0c0816]/76 p-4">
          <div className="pixel-border w-full max-w-sm bg-[#1a1228] p-6 text-center">
            <p className="font-pixel text-[11px] text-[#52e6b0] mb-1">
              TRIPLE BOSS · BLOOD MOON SHRINE
            </p>
            <h2
              className={`font-arcade text-xl mb-2 ${
                hud.matchWinner === 0 ? 'text-[#ffe27a]' : 'text-[#ff6e59]'
              }`}
            >
              {hud.matchWinner === 0 ? 'VICTORY! TRIO SLAIN' : 'DEFEATED!'}
            </h2>
            {hud.matchWinner === 0 && tripleBossNewRecord && (
              <div className="mb-3 inline-block border-2 border-[#ffe27a] bg-[#3a280a] px-3 py-1 font-arcade text-[10px] text-[#ffe27a] animate-pulse">
                NEW RECORD!
              </div>
            )}

            <div className="mb-5 flex items-center justify-center gap-6 border-y-2 border-[#352748] py-3 tabular-nums">
              <div>
                <div className="font-pixel text-[9px] text-[#a79bb8]">
                  {hud.matchWinner === 0 ? 'CLEAR TIME' : 'SURVIVED'}
                </div>
                <div className="font-arcade text-base text-[#fff6df] mt-1">
                  {formatSpeedrunTime(tripleBossClearMs ?? hud.tripleBossElapsedMs ?? 0)}
                </div>
              </div>
              <span className="h-8 w-[2px] bg-[#352748]" />
              <div>
                <div className="font-pixel text-[9px] text-[#ffe27a]">BEST TIME</div>
                <div className="font-arcade text-base text-[#ffe27a] mt-1">
                  {formatSpeedrunTime(tripleBossBestMs)}
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-3">
              <button
                type="button"
                onClick={startTripleBossMatch}
                className="pixel-btn flex items-center justify-center gap-2 bg-[#236b54] py-3 font-arcade text-[11px] text-[#fff8e7] hover:bg-[#2c8568] cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" />
                <span>RETRY</span>
              </button>
              <button
                type="button"
                onClick={handleReturnTitle}
                className="pixel-btn bg-[#2c213d] py-2.5 font-arcade text-[10px] text-[#f4eadc] hover:bg-[#3d2e55] cursor-pointer"
              >
                MENU
              </button>
            </div>
          </div>
        </div>
      )}

      {screen === 'MATCH_OVER' && mode !== 'solo' && mode !== 'tripleBoss' && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#0c0816]/72 p-4">
          <div className="pixel-border w-full max-w-sm bg-[#1a1228] p-6 text-center">
            <p className="font-pixel text-[11px] text-[#f5b942] mb-1">
              {hud.coopMode
                ? 'CO-OP EXTREME'
                : mode === 'online'
                  ? `ONLINE 1V1 · BEST OF 3${onlineSetup ? ` · ${ARENAS[onlineSetup.arenaId].name.toUpperCase()}` : ''}`
                  : 'MATCH COMPLETE'}
            </p>
            <h2 className="font-arcade text-xl text-[#fff6df] mb-4">
              {hud.coopMode
                ? hud.matchWinner === 0
                  ? 'VICTORY! BOSS SLAIN'
                  : 'DEFEATED!'
                : hud.matchWinner === -1
                  ? 'DRAW!'
                  : hud.matchWinner === 0
                    ? `${hud.p0.name} WINS`
                    : `${hud.p1.name} WINS`}
            </h2>

            <div className="mb-5 flex items-center justify-center gap-6 border-y-2 border-[#352748] py-3 tabular-nums">
              <div>
                <div className="font-arcade text-[10px] text-[#6bc4ff]">{hud.p0.name}</div>
                {mode === 'online' && onlineSetup && (
                  <div className="font-pixel text-[8px] text-[#9be2ff] mt-0.5">
                    {CHARACTERS[onlineSetup.hostCharacterId].name}
                  </div>
                )}
                <div className="font-arcade text-lg text-[#fff6df] mt-1">
                  {hud.coopMode ? `${Math.max(0, Math.ceil(hud.p0.hp / 2))} HP` : hud.p0.wins}
                </div>
              </div>
              <span className="font-arcade text-xs text-[#8f82a3]">
                {hud.coopMode ? '+' : '—'}
              </span>
              <div>
                <div
                  className={`font-arcade text-[10px] ${
                    hud.coopMode ? 'text-[#ffe169]' : 'text-[#ff6e59]'
                  }`}
                >
                  {hud.p1.name}
                </div>
                {mode === 'online' && onlineSetup && (
                  <div className="font-pixel text-[8px] text-[#ffb6a3] mt-0.5">
                    {CHARACTERS[onlineSetup.guestCharacterId].name}
                  </div>
                )}
                <div className="font-arcade text-lg text-[#fff6df] mt-1">
                  {hud.coopMode ? `${Math.max(0, Math.ceil(hud.p1.hp / 2))} HP` : hud.p1.wins}
                </div>
              </div>
            </div>

            {mode === 'online' && opponentReady && !localReady && (
              <p className="mb-3 font-pixel text-[10px] text-[#7effa0] animate-pulse">
                OPPONENT WANTS A REMATCH!
              </p>
            )}

            <div className="flex flex-col gap-3">
              <button
                type="button"
                disabled={mode === 'online' && localReady}
                onClick={handleRematch}
                className="pixel-btn flex items-center justify-center gap-2 bg-[#c83b45] py-3 font-arcade text-[11px] text-[#fff8e7] hover:bg-[#dc4852] disabled:opacity-60 cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" />
                <span>
                  {mode === 'online' && localReady ? 'WAITING FOR OPPONENT...' : 'REMATCH'}
                </span>
              </button>
              <button
                type="button"
                onClick={handleReturnTitle}
                className="pixel-btn bg-[#2c213d] py-2.5 font-arcade text-[10px] text-[#f4eadc] hover:bg-[#3d2e55] cursor-pointer"
              >
                TITLE
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SETTINGS MODAL (Profile + Custom Key Controls) */}
      {settingsOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0b0714]/82 p-3 sm:p-4">
          <div className="pixel-border w-full max-w-2xl max-h-[90vh] flex flex-col bg-[#1a1228] overflow-hidden">
            {/* Header */}
            <div className="flex items-center justify-between border-b-2 border-[#35264a] bg-[#140d21] px-4 py-3">
              <div className="flex items-center gap-2">
                <Settings className="h-4 w-4 text-[#ffe27a]" />
                <h2 className="font-arcade text-xs sm:text-sm text-[#ffe27a]">SETTINGS</h2>
              </div>
              <button
                type="button"
                onClick={closeSettings}
                aria-label="Close Settings"
                className="pixel-btn flex h-8 w-8 items-center justify-center bg-[#2c213d] text-[#f4eadc] hover:bg-[#6b2333] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Primary Tabs */}
            <div className="grid grid-cols-2 border-b-2 border-[#35264a] bg-[#160f24]">
              <button
                type="button"
                onClick={() => {
                  setSettingsTab('profile');
                  setRebindingAction(null);
                }}
                className={`flex items-center justify-center gap-2 py-2.5 font-arcade text-[10px] cursor-pointer transition-colors ${
                  settingsTab === 'profile'
                    ? 'bg-[#281c3f] text-[#ffe27a] border-b-2 border-[#ffe27a]'
                    : 'text-[#9e91b3] hover:text-[#f4eadc]'
                }`}
              >
                <User className="h-3.5 w-3.5" />
                <span>PROFILE</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setSettingsTab('controls');
                  setRebindNotice('');
                }}
                className={`flex items-center justify-center gap-2 py-2.5 font-arcade text-[10px] cursor-pointer transition-colors ${
                  settingsTab === 'controls'
                    ? 'bg-[#281c3f] text-[#5ac8ff] border-b-2 border-[#5ac8ff]'
                    : 'text-[#9e91b3] hover:text-[#f4eadc]'
                }`}
              >
                <Keyboard className="h-3.5 w-3.5" />
                <span>CONTROLS</span>
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-5">
              {settingsTab === 'profile' ? (
                <div className="space-y-4">
                  {/* Live Profile Card Preview */}
                  <div className="flex items-center gap-3.5 border-2 border-[#4e3b6b] bg-[#120b1e] p-3 shadow-[0_3px_0_#090611]">
                    <PixelAvatar avatarId={profile.avatarId} className="w-16 h-16" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-arcade text-xs sm:text-sm text-[#fff6df] truncate">
                          {profile.name.trim() || 'RONIN'}
                        </span>
                        {profileSavedFlash && (
                          <span className="font-pixel text-[9px] text-[#7effa0]">SAVED!</span>
                        )}
                      </div>
                      <p className="mt-1 font-pixel text-[10px] text-[#c8bcd6] leading-snug break-words">
                        {profile.description.trim() || 'No description set.'}
                      </p>
                    </div>
                  </div>

                  {/* Name & Description Inputs */}
                  <div className="grid grid-cols-1 gap-3.5">
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label
                          htmlFor="profile-name-input"
                          className="font-pixel text-[9px] text-[#f5b942]"
                        >
                          FIGHTER NAME
                        </label>
                        <span className="font-pixel text-[8px] text-[#8a7d9e]">
                          {profile.name.length}/12
                        </span>
                      </div>
                      <input
                        id="profile-name-input"
                        type="text"
                        maxLength={12}
                        value={profile.name}
                        onChange={(e) => {
                          setProfile((prev) => ({
                            ...prev,
                            name: e.target.value.toUpperCase().slice(0, 12),
                          }));
                        }}
                        placeholder="RONIN"
                        className="w-full border-2 border-[#6b5344] bg-[#110b1c] px-3 py-2 font-arcade text-xs text-[#fff6df] outline-none focus:border-[#5ac8ff] uppercase"
                      />
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label
                          htmlFor="profile-desc-input"
                          className="font-pixel text-[9px] text-[#f5b942]"
                        >
                          DESCRIPTION
                        </label>
                        <span className="font-pixel text-[8px] text-[#8a7d9e]">
                          {profile.description.length}/100
                        </span>
                      </div>
                      <textarea
                        id="profile-desc-input"
                        rows={2}
                        maxLength={100}
                        value={profile.description}
                        onChange={(e) => {
                          setProfile((prev) => ({
                            ...prev,
                            description: e.target.value.slice(0, 100),
                          }));
                        }}
                        placeholder="Write your fighter bio..."
                        className="w-full resize-none border-2 border-[#6b5344] bg-[#110b1c] px-3 py-2 font-pixel text-[11px] text-[#f4eadc] outline-none focus:border-[#5ac8ff]"
                      />
                    </div>
                  </div>

                  {/* Avatar Selector Grid */}
                  <div>
                    <p className="font-pixel text-[9px] text-[#f5b942] mb-2">CHOOSE AVATAR</p>
                    <div className="grid grid-cols-4 gap-2 sm:gap-2.5">
                      {AVATAR_PRESETS.map((preset) => {
                        const selected = profile.avatarId === preset.id;
                        return (
                          <button
                            key={preset.id}
                            type="button"
                            onClick={() =>
                              setProfile((prev) => ({ ...prev, avatarId: preset.id }))
                            }
                            className={`flex flex-col items-center gap-1.5 border-2 p-2 cursor-pointer transition-colors ${
                              selected
                                ? 'border-[#ffe27a] bg-[#2c2142] shadow-[0_0_0_1px_#ffe27a]'
                                : 'border-[#3a2b52] bg-[#120b1e] hover:border-[#6f5a91]'
                            }`}
                          >
                            <PixelAvatar avatarId={preset.id} className="w-10 h-10 sm:w-12 sm:h-12" />
                            <span
                              className={`font-pixel text-[8px] ${
                                selected ? 'text-[#ffe27a]' : 'text-[#b5a7c9]'
                              }`}
                            >
                              {preset.label}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-3.5">
                  {/* Scheme Sub-tabs */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      {(
                        [
                          { id: 'primary', label: 'SOLO / ONLINE' },
                          { id: 'localP1', label: 'LOCAL P1' },
                          { id: 'localP2', label: 'LOCAL P2' },
                        ] as Array<{ id: ControlSchemeKey; label: string }>
                      ).map((tab) => (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => {
                            setControlSchemeTab(tab.id);
                            setRebindingAction(null);
                            setRebindNotice('');
                          }}
                          className={`pixel-btn px-2.5 py-1.5 font-arcade text-[8px] sm:text-[9px] cursor-pointer whitespace-nowrap ${
                            controlSchemeTab === tab.id
                              ? 'bg-[#235d9e] text-[#fff8e7]'
                              : 'bg-[#261b38] text-[#a99bc0] hover:bg-[#34254c]'
                          }`}
                        >
                          {tab.label}
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setKeyBindings((prev) => ({
                          ...prev,
                          [controlSchemeTab]: cloneDefaultScheme(controlSchemeTab),
                        }));
                        setRebindingAction(null);
                        setRebindNotice('RESET TO DEFAULT KEYS');
                      }}
                      className="pixel-btn flex items-center gap-1 bg-[#4f2638] px-2.5 py-1.5 font-arcade text-[8px] text-[#ffd4dc] hover:bg-[#69324a] cursor-pointer whitespace-nowrap"
                    >
                      <RotateCcw className="h-3 w-3" />
                      <span>RESET</span>
                    </button>
                  </div>

                  {/* Status / Notice Line */}
                  <div className="flex items-center justify-between gap-2 border-2 border-[#35264a] bg-[#120b1e] px-3 py-1.5">
                    <span className="font-pixel text-[9px] text-[#c8bcd6]">
                      {rebindingAction
                        ? `PRESS ANY KEY FOR ${CONTROL_ACTIONS.find((a) => a.key === rebindingAction)?.label || rebindingAction.toUpperCase()} (ESC TO CANCEL)`
                        : 'CLICK ANY KEY BUTTON TO REBIND. DUPLICATES SWAP AUTOMATICALLY.'}
                    </span>
                    {rebindNotice && !rebindingAction && (
                      <span className="font-pixel text-[9px] text-[#7effa0] whitespace-nowrap">
                        {rebindNotice}
                      </span>
                    )}
                  </div>

                  {/* Keybind Action Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {CONTROL_ACTIONS.map((action) => {
                      const listening = rebindingAction === action.key;
                      const currentCode = keyBindings[controlSchemeTab][action.key];
                      return (
                        <div
                          key={action.key}
                          className={`flex items-center justify-between gap-2 border-2 px-3 py-2 ${
                            listening
                              ? 'border-[#ffe27a] bg-[#2c2142]'
                              : 'border-[#33244a] bg-[#130c21]'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="font-arcade text-[9px] text-[#f4eadc] truncate">
                              {action.label}
                            </div>
                            <div
                              className={`font-pixel text-[8px] mt-0.5 ${
                                action.group === 'MOVE' ? 'text-[#6bc4ff]' : 'text-[#ff9c7a]'
                              }`}
                            >
                              {action.group}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setRebindNotice('');
                              setRebindingAction(listening ? null : action.key);
                            }}
                            className={`pixel-btn min-w-[92px] px-2.5 py-1.5 font-arcade text-[9px] cursor-pointer whitespace-nowrap ${
                              listening
                                ? 'bg-[#f5b942] text-[#170f24] animate-pulse'
                                : 'bg-[#2c213d] text-[#88f4ff] hover:bg-[#3f2f58]'
                            }`}
                          >
                            {listening ? 'PRESS KEY...' : formatKeyCode(currentCode)}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between gap-2 border-t-2 border-[#35264a] bg-[#140d21] px-4 py-3">
              <span className="font-pixel text-[9px] text-[#9688ad]">
                CHANGES SAVE AUTOMATICALLY
              </span>
              <div className="flex items-center gap-2">
                {settingsTab === 'profile' && (
                  <button
                    type="button"
                    onClick={() => {
                      saveProfile(profile);
                      setProfileSavedFlash(true);
                    }}
                    className="pixel-btn flex items-center gap-1.5 bg-[#236b54] px-3 py-2 font-arcade text-[9px] text-[#fff8e7] hover:bg-[#2d876a] cursor-pointer"
                  >
                    <Check className="h-3.5 w-3.5" />
                    <span>SAVE</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={closeSettings}
                  className="pixel-btn bg-[#235d9e] px-4 py-2 font-arcade text-[9px] text-[#fff8e7] hover:bg-[#2c72bf] cursor-pointer"
                >
                  DONE
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
