import {
  ARENA_LEFT,
  ARENA_RIGHT,
  EMPTY_INPUT,
  FLOOR_Y,
  PLATFORMS,
  VIEWPORT_W,
  WORLD_OFFSET,
  WORLD_W,
} from './types.ts';
import type {
  AttackKind,
  BirdEntity,
  BirdPatternMode,
  BreakablePropEntity,
  BreakablePropKind,
  CombatEvent,
  ElementType,
  FighterState,
  Hitbox,
  MatchState,
  Platform,
  PlayerInput,
  PowerBlockEntity,
  PowerUpType,
  PropDropEntity,
  PropDropType,
  SerializedFighter,
  SerializedSnapshot,
  SlimeEntity,
  TaikoDrumEntity,
} from './types.ts';
import type { ArenaId } from './arenas.ts';
import { getStoryLevel } from './storyLevels.ts';
import type { StoryEnemySpec, StoryLevelConfig } from './storyLevels.ts';
import { CHARACTERS } from './characters.ts';
import type { CharacterId } from './characters.ts';
import type {
  OnlineCombatClashPayload,
  OnlineCombatHitPayload,
  OnlineMatchSetupPayload,
  OnlinePlayerStatePayload,
  OnlineRefereePayload,
} from './supabaseOnline.ts';

const GRAVITY = 780;
const MOVE_SPEED = 172;
const GROUND_FRICTION = 1350;
const AIR_DRAG = 300;
const JUMP_VEL = -362;
const DOUBLE_JUMP_VEL = -335;
const TRIPLE_JUMP_VEL = -302;
const MAX_JUMPS = 3;
const MAX_FALL_SPEED = 410;
const FAST_FALL_SPEED = 490;
const ROUND_TIME = 99;
const ROUNDS_TO_WIN = 2;

export interface AttackSpec {
  windup: number;
  active: number;
  recovery: number;
  damage: number;
  knockX: number;
  knockY: number;
  hitstop: number;
  rangeX: number;
  rangeY: number;
  offsetX: number;
  offsetY: number;
  lungeVx: number;
  lungeVy: number;
  guardDamage: number;
  guardBreak: boolean;
}

export const ATTACK_SPECS: Record<AttackKind, AttackSpec> = {
  slash: {
    windup: 0.052,
    active: 0.095,
    recovery: 0.135,
    damage: 9,
    knockX: 118,
    knockY: -78,
    hitstop: 0.042,
    rangeX: 44,
    rangeY: 26,
    offsetX: 6,
    offsetY: -28,
    lungeVx: 72,
    lungeVy: 0,
    guardDamage: 14,
    guardBreak: false,
  },
  upSlash: {
    windup: 0.062,
    active: 0.115,
    recovery: 0.175,
    damage: 11,
    knockX: 66,
    knockY: -220,
    hitstop: 0.052,
    rangeX: 38,
    rangeY: 42,
    offsetX: 2,
    offsetY: -46,
    lungeVx: 26,
    lungeVy: -108,
    guardDamage: 18,
    guardBreak: false,
  },
  heavy: {
    windup: 0.155,
    active: 0.118,
    recovery: 0.245,
    damage: 18,
    knockX: 215,
    knockY: -135,
    hitstop: 0.072,
    rangeX: 50,
    rangeY: 38,
    offsetX: 2,
    offsetY: -36,
    lungeVx: 108,
    lungeVy: 0,
    guardDamage: 38,
    guardBreak: true,
  },
  lunge: {
    windup: 0.078,
    active: 0.135,
    recovery: 0.185,
    damage: 13,
    knockX: 186,
    knockY: -96,
    hitstop: 0.058,
    rangeX: 48,
    rangeY: 18,
    offsetX: 8,
    offsetY: -24,
    lungeVx: 268,
    lungeVy: -16,
    guardDamage: 22,
    guardBreak: false,
  },
  rage: {
    windup: 0.36,
    active: 0.32,
    recovery: 0.24,
    damage: 34,
    knockX: 280,
    knockY: -220,
    hitstop: 0.095,
    rangeX: 136,
    rangeY: 88,
    offsetX: -14,
    offsetY: -88,
    lungeVx: 42,
    lungeVy: 0,
    guardDamage: 100,
    guardBreak: true,
  },
  waterArt: {
    windup: 0.36,
    active: 0.34,
    recovery: 0.24,
    damage: 34,
    knockX: 295,
    knockY: -205,
    hitstop: 0.095,
    rangeX: 148,
    rangeY: 84,
    offsetX: -12,
    offsetY: -84,
    lungeVx: 48,
    lungeVy: 0,
    guardDamage: 100,
    guardBreak: true,
  },
};

export function randomElement(): ElementType {
  return Math.random() < 0.5 ? 'fire' : 'water';
}

export function isSpecialArt(kind: AttackKind | null): boolean {
  return kind === 'rage' || kind === 'waterArt';
}

export function createFighter(id: 0 | 1, name: string, roundsWon = 0): FighterState {
  const startX = id === 0 ? WORLD_OFFSET + 196 : WORLD_OFFSET + 444;
  return {
    id,
    name,
    x: startX,
    y: FLOOR_Y,
    vx: 0,
    vy: 0,
    w: 18,
    h: 34,
    facing: id === 0 ? 1 : -1,
    hp: 200,
    maxHp: 200,
    trailHp: 200,
    guardMeter: 100,
    maxGuard: 100,
    grounded: true,
    onPlatform: false,
    jumpsLeft: MAX_JUMPS,
    coyoteTimer: 0,
    jumpBufferTimer: 0,
    attackBuffer: null,
    attackBufferTimer: 0,
    dropThroughTimer: 0,
    doubleJumpSpin: 0,
    squashX: 1,
    squashY: 1,
    pose: 'idle',
    animTime: id * 1.4,
    attackKind: null,
    attackTimer: 0,
    attackDuration: 0,
    attackHasHit: false,
    attackClashed: false,
    comboStep: 0,
    comboWindow: 0,
    comboCount: 0,
    comboResetTimer: 0,
    guarding: false,
    autoBlockReady: false,
    guardVisualTimer: 0,
    parryWindowTimer: 0,
    guardCooldown: 0,
    hurtTimer: 0,
    stunTimer: 0,
    flashTimer: 0,
    invulnTimer: 0,
    stepTimer: 0,
    roundsWon,
    dashCooldown: 0,
    dashTimer: 0,
    staminaRegenDelay: 0,
    staminaFlashTimer: 0,
    powerTimer: 0,
    speedTimer: 0,
    shieldActive: false,
    rage: 0,
    maxRage: 100,
    rageElement: randomElement(),
    rageActiveTimer: 0,
    characterId: 'default',
    prevInput: {
      up: false,
      down: false,
      slash: false,
      upSlash: false,
      heavy: false,
      lunge: false,
    },
  };
}

function createArenaBreakableProps(
  arenaId: ArenaId,
  nextId: () => number,
): BreakablePropEntity[] {
  const layouts: Record<ArenaId, Array<{ kind: BreakablePropKind; x: number; y: number }>> = {
    moonlit_pagoda: [
      { kind: 'crate', x: 376, y: 230 },
      { kind: 'lantern', x: 902, y: 230 },
      { kind: 'lantern', x: 336, y: FLOOR_Y },
    ],
    stormy_rooftops: [
      { kind: 'lantern', x: 378, y: 230 },
      { kind: 'crate', x: 904, y: 230 },
      { kind: 'crate', x: 944, y: FLOOR_Y },
    ],
    blood_moon_shrine: [
      { kind: 'lantern', x: 376, y: 230 },
      { kind: 'crate', x: 904, y: 230 },
      { kind: 'lantern', x: 942, y: FLOOR_Y },
    ],
  };

  const specs = layouts[arenaId] ?? layouts.moonlit_pagoda;
  return specs.map((spec, idx) => ({
    id: nextId(),
    kind: spec.kind,
    arenaId,
    x: spec.x,
    y: spec.y,
    w: spec.kind === 'crate' ? 16 : 14,
    h: spec.kind === 'crate' ? 16 : 20,
    swayPhase: idx * 2.1,
    broken: false,
  }));
}

function createArenaTaikoDrums(
  arenaId: ArenaId,
  nextId: () => number,
): TaikoDrumEntity[] {
  return [
    {
      id: nextId(),
      arenaId,
      x: 416,
      y: FLOOR_Y,
      w: 32,
      h: 22,
      squashAnim: 0,
    },
    {
      id: nextId(),
      arenaId,
      x: 864,
      y: FLOOR_Y,
      w: 32,
      h: 22,
      squashAnim: 0,
    },
  ];
}

let activeStepPlatforms: Platform[] = PLATFORMS;

function createSeededRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function generateTripleBossLayout(
  arenaId: ArenaId,
  seed: number,
  nextId: () => number,
): {
  platforms: Platform[];
  breakableProps: BreakablePropEntity[];
  taikoDrums: TaikoDrumEntity[];
} {
  const rng = createSeededRng(seed);
  const randRange = (min: number, max: number) => Math.round(min + rng() * (max - min));
  const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

  // Shift outer side platforms within guaranteed jump-reachable bounds; keep center platform (idx 5) fixed
  const platforms: Platform[] = PLATFORMS.map((p, idx) => {
    const out: Platform = { ...p };
    const maxX = ARENA_RIGHT - 8 - out.w;
    const minX = ARENA_LEFT + 8;
    if (idx === 0) {
      out.x = clamp(p.x + randRange(-10, 12), minX, 170 - out.w);
      out.y = clamp(p.y + randRange(-10, 12), 218, 242);
    } else if (idx === 1) {
      out.x = clamp(p.x + randRange(-12, 12), 180, 310 - out.w);
      out.y = clamp(p.y + randRange(-12, 14), 156, 184);
    } else if (idx === 2) {
      out.x = clamp(p.x + randRange(-12, 14), minX, 180 - out.w);
      out.y = clamp(p.y + randRange(-8, 12), 112, 134);
    } else if (idx === 3) {
      // Main courtyard left-low (stays cleanly left of center duel lane & player spawn)
      out.x = clamp(p.x + randRange(-14, 10), 336, 466 - out.w);
      out.y = clamp(p.y + randRange(-12, 14), 218, 244);
    } else if (idx === 4) {
      // Main courtyard right-low (stays cleanly right of center duel lane)
      out.x = clamp(p.x + randRange(-10, 14), 814, 944 - out.w);
      out.y = clamp(p.y + randRange(-12, 14), 218, 244);
    } else if (idx === 6) {
      // Main courtyard left-high (keeps clear gap from center mid platform)
      out.x = clamp(p.x + randRange(-18, 14), 400, 540 - out.w);
      out.y = clamp(p.y + randRange(-10, 14), 110, 134);
    } else if (idx === 7) {
      // Main courtyard right-high
      out.x = clamp(p.x + randRange(-14, 18), 740, 880 - out.w);
      out.y = clamp(p.y + randRange(-10, 14), 110, 134);
    } else if (idx === 8) {
      out.x = clamp(p.x + randRange(-12, 10), 1110, maxX);
      out.y = clamp(p.y + randRange(-10, 12), 218, 242);
    } else if (idx === 9) {
      out.x = clamp(p.x + randRange(-12, 12), 970, 1100 - out.w);
      out.y = clamp(p.y + randRange(-12, 14), 156, 184);
    } else if (idx === 10) {
      out.x = clamp(p.x + randRange(-14, 12), 1100, maxX);
      out.y = clamp(p.y + randRange(-8, 12), 112, 134);
    }
    return out;
  });

  // Shift Taiko Bounce Drums within outer left/right zones (never blocking center spawn or duel lane)
  const leftDrumX = randRange(366, 434);
  const rightDrumX = randRange(836, 912);
  const taikoDrums: TaikoDrumEntity[] = [
    {
      id: nextId(),
      arenaId,
      x: leftDrumX,
      y: FLOOR_Y,
      w: 32,
      h: 22,
      squashAnim: 0,
    },
    {
      id: nextId(),
      arenaId,
      x: rightDrumX,
      y: FLOOR_Y,
      w: 32,
      h: 22,
      squashAnim: 0,
    },
  ];

  // Place 3 breakable props strictly on shifted outer platforms or outer floor edges, zero overlap
  const leftPlat = platforms[3];
  const rightPlat = platforms[4];
  const pickKind = (): BreakablePropKind => (rng() < 0.5 ? 'crate' : 'lantern');
  const floorOnRight = rng() < 0.5;
  let floorX = floorOnRight ? randRange(936, 956) : randRange(324, 344);
  // Guarantee safe horizontal clearance from both Taiko drums (halfW 16 + halfW 8 + margin)
  if (Math.abs(floorX - leftDrumX) < 34) {
    floorX = clamp(leftDrumX - 36, ARENA_LEFT + 14, ARENA_RIGHT - 14);
  }
  if (Math.abs(floorX - rightDrumX) < 34) {
    floorX = clamp(rightDrumX + 36, ARENA_LEFT + 14, ARENA_RIGHT - 14);
  }

  const propSpecs: Array<{ kind: BreakablePropKind; x: number; y: number }> = [
    {
      kind: pickKind(),
      x: randRange(leftPlat.x + 18, leftPlat.x + leftPlat.w - 18),
      y: leftPlat.y,
    },
    {
      kind: pickKind(),
      x: randRange(rightPlat.x + 18, rightPlat.x + rightPlat.w - 18),
      y: rightPlat.y,
    },
    {
      kind: pickKind(),
      x: floorX,
      y: FLOOR_Y,
    },
  ];
  // Guarantee no overlapping props
  const accepted: BreakablePropEntity[] = [];
  for (let i = 0; i < propSpecs.length; i++) {
    const spec = propSpecs[i];
    if (accepted.some((a) => Math.abs(a.x - spec.x) < 26 && Math.abs(a.y - spec.y) < 24)) {
      continue;
    }
    accepted.push({
      id: nextId(),
      kind: spec.kind,
      arenaId,
      x: spec.x,
      y: spec.y,
      w: spec.kind === 'crate' ? 16 : 14,
      h: spec.kind === 'crate' ? 16 : 20,
      swayPhase: rng() * Math.PI * 2,
      broken: false,
    });
  }

  return { platforms, breakableProps: accepted, taikoDrums };
}

export function createMatchState(
  name0 = 'AZURE',
  name1 = 'CRIMSON',
  round = 1,
  wins0 = 0,
  wins1 = 0,
): MatchState {
  let nextId = 1;
  const breakableProps = createArenaBreakableProps('moonlit_pagoda', () => nextId++);
  const taikoDrums = createArenaTaikoDrums('moonlit_pagoda', () => nextId++);
  return {
    tick: 0,
    round,
    roundsToWin: ROUNDS_TO_WIN,
    roundPhase: 'INTRO',
    phaseTimer: 2.35,
    matchTimer: ROUND_TIME,
    hitstopTimer: 0,
    shakeMag: 0,
    shakeX: 0,
    shakeY: 0,
    cameraX: WORLD_OFFSET,
    clashFlashTimer: 0,
    clashPoint: null,
    koFinaleTimer: 0,
    roundWinner: null,
    matchWinner: null,
    fighters: [createFighter(0, name0, wins0), createFighter(1, name1, wins1)],
    birds: [],
    slimes: [],
    powerBlocks: [],
    breakableProps,
    propDrops: [],
    taikoDrums,
    birdSpawnTimer: 2.0,
    slimeSpawnTimer: 4.0,
    powerSpawnTimer: 3.5,
    nextEntityId: nextId,
    events: [{ kind: 'roundStart', x: WORLD_W * 0.5, y: 150 }],
  };
}

export function resetRound(match: MatchState): void {
  const f0 = match.fighters[0];
  const f1 = match.fighters[1];
  match.round += 1;
  match.roundPhase = 'INTRO';
  match.phaseTimer = 1.95;
  match.matchTimer = ROUND_TIME;
  match.hitstopTimer = 0;
  match.shakeMag = 0;
  match.cameraX = WORLD_OFFSET;
  match.clashFlashTimer = 0;
  match.clashPoint = null;
  match.koFinaleTimer = 0;
  match.roundWinner = null;
  match.fighters = [
    createFighter(0, f0.name, f0.roundsWon),
    createFighter(1, f1.name, f1.roundsWon),
  ];
  match.birds = [];
  match.slimes = [];
  match.powerBlocks = [];
  const arenaId: ArenaId = match.arenaId ?? 'moonlit_pagoda';
  match.breakableProps = createArenaBreakableProps(arenaId, () => match.nextEntityId++);
  match.propDrops = [];
  match.taikoDrums = createArenaTaikoDrums(arenaId, () => match.nextEntityId++);
  match.birdSpawnTimer = 2.2;
  match.slimeSpawnTimer = 4.5;
  match.powerSpawnTimer = 3.8;
  match.events.push({ kind: 'roundStart', x: WORLD_W * 0.5, y: 150 });
}

export function getAttackDuration(kind: AttackKind, comboStep = 0): number {
  const spec = ATTACK_SPECS[kind];
  const extra = kind === 'slash' && comboStep === 2 ? 0.05 : 0;
  return spec.windup + spec.active + spec.recovery + extra;
}

export function getAttackPhase(f: FighterState): 'none' | 'windup' | 'active' | 'recovery' {
  if (!f.attackKind) return 'none';
  const spec = ATTACK_SPECS[f.attackKind];
  if (f.attackTimer < spec.windup) return 'windup';
  if (f.attackTimer < spec.windup + spec.active) return 'active';
  return 'recovery';
}

export function getHurtbox(f: FighterState): Hitbox {
  return {
    x: f.x - f.w * 0.5,
    y: f.y - f.h,
    w: f.w,
    h: f.h,
  };
}

export function getAttackHitbox(f: FighterState): Hitbox | null {
  if (!f.attackKind) return null;
  if (getAttackPhase(f) !== 'active') return null;
  const spec = ATTACK_SPECS[f.attackKind];
  const isDino = f.archetype === 'dino';
  const isCrimsonBoss = f.bossId === 'crimson_fang';
  const isShadowBoss = f.bossId === 'shadow_shogun';
  const scaleX = isShadowBoss ? 1.75 : isCrimsonBoss ? 1.38 : isDino ? 1.18 : 1;
  const scaleY = isShadowBoss ? 1.72 : isCrimsonBoss ? 1.36 : isDino ? 1.16 : 1;
  const w = Math.round(spec.rangeX * scaleX);
  const h = Math.round(spec.rangeY * scaleY);
  const x = f.facing === 1 ? f.x + spec.offsetX : f.x - spec.offsetX - w;
  const y = f.y + spec.offsetY - (isShadowBoss ? 18 : isCrimsonBoss ? 10 : isDino ? 6 : 0);
  return { x, y, w, h };
}

function getClashHitbox(f: FighterState): Hitbox | null {
  if (!f.attackKind || isSpecialArt(f.attackKind) || f.attackClashed || f.attackHasHit) {
    return null;
  }
  const phase = getAttackPhase(f);
  const spec = ATTACK_SPECS[f.attackKind];
  const minWindup = f.attackKind === 'heavy' ? spec.windup * 0.42 : 0.01;
  if (phase !== 'active' && !(phase === 'windup' && f.attackTimer >= minWindup)) {
    return null;
  }
  const isDino = f.archetype === 'dino';
  const isCrimsonBoss = f.bossId === 'crimson_fang';
  const isShadowBoss = f.bossId === 'shadow_shogun';
  const scaleX = isShadowBoss ? 1.75 : isCrimsonBoss ? 1.38 : isDino ? 1.18 : 1;
  const scaleY = isShadowBoss ? 1.72 : isCrimsonBoss ? 1.36 : isDino ? 1.16 : 1;
  const w = Math.round(spec.rangeX * scaleX);
  const h = Math.round(spec.rangeY * scaleY);
  const x = f.facing === 1 ? f.x + spec.offsetX : f.x - spec.offsetX - w;
  const y = f.y + spec.offsetY - (isShadowBoss ? 18 : isCrimsonBoss ? 10 : isDino ? 6 : 0);
  return { x, y, w, h };
}

function resolveSwordClash(
  match: MatchState,
  a: FighterState,
  b: FighterState,
  clashX: number,
  clashY: number,
  shoveRemote = true,
): void {
  a.attackClashed = true;
  b.attackClashed = true;
  a.attackHasHit = true;
  b.attackHasHit = true;
  a.attackKind = null;
  b.attackKind = null;

  const dir = a.x === b.x ? (-a.facing as 1 | -1) : a.x < b.x ? -1 : 1;
  const nudgeA = a.archetype === 'dino' ? 4 : 7;
  a.x = Math.max(ARENA_LEFT, Math.min(ARENA_RIGHT, a.x + dir * nudgeA));
  a.vx = dir * (a.archetype === 'dino' ? 120 : 185);
  a.vy = a.archetype === 'dino' ? -56 : -94;
  a.grounded = false;
  a.onPlatform = false;
  a.flashTimer = 0.16;
  a.squashX = 0.76;
  a.squashY = 1.26;
  addRage(a, 10, match.events);

  if (shoveRemote) {
    const nudgeB = b.archetype === 'dino' ? 4 : 7;
    b.x = Math.max(ARENA_LEFT, Math.min(ARENA_RIGHT, b.x - dir * nudgeB));
    b.vx = -dir * (b.archetype === 'dino' ? 120 : 185);
    b.vy = b.archetype === 'dino' ? -56 : -94;
    b.grounded = false;
    b.onPlatform = false;
    b.flashTimer = 0.16;
    b.squashX = 0.76;
    b.squashY = 1.26;
    addRage(b, 10, match.events);
  }

  match.hitstopTimer = Math.max(match.hitstopTimer, 0.12);
  match.shakeMag = Math.max(match.shakeMag, 9.2);
  match.clashFlashTimer = 0.25;
  match.clashPoint = { x: clashX, y: clashY };
  match.events.push({
    kind: 'clash',
    x: clashX,
    y: clashY,
    attacker: a.id,
    defender: b.id,
  });
}

function boxesOverlap(a: Hitbox, b: Hitbox): boolean {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export function getSpecialZone(
  f: FighterState,
  kind: 'rage' | 'waterArt' = f.attackKind === 'waterArt' ? 'waterArt' : 'rage',
): Hitbox {
  const spec = ATTACK_SPECS[kind];
  const w = spec.rangeX;
  const h = spec.rangeY;
  const x = f.facing === 1 ? f.x + spec.offsetX : f.x - spec.offsetX - w;
  const y = f.y + spec.offsetY;
  return { x, y, w, h };
}

export function getRageFireZone(f: FighterState): Hitbox {
  return getSpecialZone(f, 'rage');
}

function addRage(f: FighterState, amount: number, events: CombatEvent[]): void {
  if (amount <= 0 || f.hp <= 0) return;
  const scaled = amount * (f.artChargeMult ?? 1);
  const prev = f.rage;
  f.rage = Math.min(f.maxRage, f.rage + scaled);
  if (prev < f.maxRage && f.rage >= f.maxRage) {
    events.push({
      kind: 'rageReady',
      x: f.x,
      y: f.y - 42,
      attacker: f.id,
      element: f.rageElement,
    });
  }
}

function startAttack(f: FighterState, kind: AttackKind, events: CombatEvent[]): void {
  if (kind === 'lunge' && f.dashCooldown > 0) return;
  if (isSpecialArt(kind) && f.rage < f.maxRage) return;

  if (kind === 'slash' && f.comboWindow > 0) {
    f.comboStep = (f.comboStep + 1) % 3;
  } else {
    f.comboStep = 0;
  }

  f.attackKind = kind;
  f.attackTimer = 0;
  f.attackDuration = getAttackDuration(kind, f.comboStep);
  f.attackHasHit = false;
  f.attackClashed = false;
  f.guarding = false;
  f.parryWindowTimer = 0;

  const spec = ATTACK_SPECS[kind];
  if (kind === 'rage' || kind === 'waterArt') {
    const isWater = kind === 'waterArt';
    f.rage = 0;
    f.rageActiveTimer = spec.windup + spec.active + 0.16;
    f.invulnTimer = spec.windup + spec.active;
    f.vx = f.facing * spec.lungeVx * 0.6;
    f.vy = Math.min(f.vy, 0);
    f.squashX = 1.24;
    f.squashY = 0.78;
    // Randomly roll the next special element (fire red bar or water blue bar)!
    f.rageElement = randomElement();
    const zone = getSpecialZone(f, kind);
    events.push({
      kind: isWater ? 'waterArt' : 'rageArt',
      x: zone.x + zone.w * 0.5,
      y: zone.y + zone.h * 0.75,
      attacker: f.id,
      facing: f.facing,
      attackKind: kind,
      element: isWater ? 'water' : 'fire',
    });
  } else if (kind === 'lunge') {
    f.dashCooldown = f.speedTimer > 0 ? 0.34 : 0.55;
    f.vx = f.facing * spec.lungeVx * (f.speedTimer > 0 ? 1.18 : 1);
    if (!f.grounded) f.vy = Math.min(f.vy, spec.lungeVy);
    f.squashX = 1.28;
    f.squashY = 0.78;
    events.push({
      kind: 'lunge',
      x: f.x,
      y: f.y - 16,
      attacker: f.id,
      facing: f.facing,
      attackKind: kind,
    });
  } else {
    f.vx = f.facing * spec.lungeVx * (f.grounded ? 1 : 0.45);
    if (kind === 'upSlash') {
      f.vy = Math.min(f.vy, f.grounded ? spec.lungeVy * 1.45 : spec.lungeVy);
      f.grounded = false;
      f.onPlatform = false;
      f.squashX = 0.8;
      f.squashY = 1.24;
    } else if (kind === 'heavy' && !f.grounded) {
      f.vy = Math.max(f.vy, 175);
      f.squashX = 0.84;
      f.squashY = 1.2;
    }
    events.push({
      kind: 'swing',
      x: f.x + f.facing * 18,
      y: f.y - 20,
      attacker: f.id,
      facing: f.facing,
      attackKind: kind,
    });
  }
}

function trackPlayerAttackHistory(match: MatchState, player: FighterState): void {
  const kind = player.attackKind;
  const prevKind = match.trackedPlayerAttackKind ?? null;
  const prevTimer = match.trackedPlayerAttackTimer ?? 0;
  if (kind && (kind !== prevKind || player.attackTimer < prevTimer)) {
    if (!isSpecialArt(kind)) {
      const arr = match.recentPlayerAttacks ?? [];
      arr.push(kind);
      if (arr.length > 3) arr.shift();
      match.recentPlayerAttacks = arr;
    }
  }
  match.trackedPlayerAttackKind = kind;
  match.trackedPlayerAttackTimer = player.attackTimer;
}

function getPlayerSpamState(match: MatchState): {
  spammedKind: AttackKind | null;
  repeatCount: number;
} {
  const arr = match.recentPlayerAttacks;
  if (!arr || arr.length < 2) return { spammedKind: null, repeatCount: 0 };
  const last = arr[arr.length - 1];
  let count = 1;
  for (let i = arr.length - 2; i >= 0; i--) {
    if (arr[i] === last) count += 1;
    else break;
  }
  return count >= 2 ? { spammedKind: last, repeatCount: count } : { spammedKind: null, repeatCount: 0 };
}

function resolveHit(
  match: MatchState,
  attacker: FighterState,
  defender: FighterState,
  hitX: number,
  hitY: number,
): void {
  const kind = attacker.attackKind;
  if (!kind) return;
  const isRage = isSpecialArt(kind);

  // Post-hit i-frames (~250ms) prevent 1 attack swing from hitting multiple times and prevent rapid melting
  if (defender.invulnTimer > 0) {
    return;
  }

  const spec = ATTACK_SPECS[kind];
  const isComboFinisher = kind === 'slash' && attacker.comboStep === 2;
  const baseDmg = isComboFinisher ? spec.damage + 5 : spec.damage;
  const moveMult =
    kind === 'heavy'
      ? (attacker.heavyMult ?? 1)
      : kind === 'lunge'
        ? (attacker.lungeMult ?? 1)
        : 1;
  const mult =
    (attacker.damageMult ?? 1) *
    moveMult *
    (attacker.powerTimer > 0 ? 1.45 : 1) *
    (defender.defenseMult ?? 1);
  const dmg = Math.max(1, Math.round(baseDmg * mult));
  const knockX = isComboFinisher ? spec.knockX * 1.38 : spec.knockX;
  const knockY = isComboFinisher ? spec.knockY * 1.25 : spec.knockY;
  const hitstop = isComboFinisher ? spec.hitstop + 0.024 : spec.hitstop;

  if (!isRage) {
    attacker.attackHasHit = true;
  }

  // Rage Art fire CANNOT be parried, blocked, or warded — only dodged out of the fire!
  if (!isRage) {
    const isFrontal =
      (attacker.x >= defender.x && defender.facing === 1) ||
      (attacker.x < defender.x && defender.facing === -1);

    // Shadow Shogun active parry stance & frontal-slash spam counter!
    if (defender.bossId === 'shadow_shogun' && match.shadowBoss) {
      const sb = match.shadowBoss;
      if (sb.pattern === 'parryStance') {
        attacker.attackKind = null;
        attacker.stunTimer = 0.42;
        attacker.vx = -attacker.facing * 155;
        attacker.vy = -58;
        attacker.flashTimer = 0.14;
        defender.flashTimer = 0.16;
        defender.guardMeter = defender.maxGuard;
        match.hitstopTimer = Math.max(match.hitstopTimer, 0.088);
        match.shakeMag = Math.max(match.shakeMag, 6.8);
        match.clashFlashTimer = 0.18;
        match.clashPoint = { x: hitX, y: hitY };
        match.events.push({
          kind: 'parry',
          x: hitX,
          y: hitY,
          attacker: attacker.id,
          defender: defender.id,
          facing: attacker.facing,
        });
        // Trigger immediate swift counter-lunge after the shimmer parry!
        sb.pattern = 'counterLunge';
        sb.timer = 0.36;
        sb.parryCooldown = 5.4;
        sb.recentFrontalHits = 0;
        defender.guarding = false;
        defender.facing = attacker.x >= defender.x ? 1 : -1;
        defender.attackKind = 'lunge';
        defender.attackTimer = 0.055;
        defender.attackDuration = 0.38;
        defender.attackHasHit = false;
        defender.attackClashed = false;
        defender.vx = defender.facing * 320;
        match.events.push({
          kind: 'lunge',
          x: defender.x,
          y: defender.y - 22,
          attacker: defender.id,
          facing: defender.facing,
        });
        return;
      }

      if (sb.pattern === 'idle' && isFrontal && (kind === 'slash' || kind === 'lunge')) {
        sb.recentFrontalHits += 1;
        sb.recentHitDecay = 1.9;
        if (sb.recentFrontalHits >= 2 && sb.parryCooldown <= 0 && Math.random() < 0.72) {
          sb.pattern = 'parryStance';
          sb.timer = 0.42;
          sb.recentFrontalHits = 0;
          sb.parryCooldown = 5.2;
          defender.facing = attacker.x >= defender.x ? 1 : -1;
          defender.guarding = true;
          defender.parryWindowTimer = 0.42;
          defender.attackKind = null;
          defender.vx = -defender.facing * 36;
          defender.flashTimer = 0.14;
          match.events.push({
            kind: 'bossTelegraph',
            x: defender.x,
            y: defender.y - 28,
            attacker: defender.id,
            facing: defender.facing,
          });
        }
      }
    }

    const isBossSlamHit =
      (attacker.bossId === 'crimson_fang' || attacker.bossId === 'blood_moon_rex') &&
      kind === 'heavy';
    const canHoldBackBlock =
      isFrontal &&
      Boolean(defender.autoBlockReady) &&
      defender.stunTimer <= 0 &&
      defender.guardCooldown <= 0 &&
      defender.guardMeter > 0;

    // Boss slams break guard unless dodged with DASH or jumped over
    if (isBossSlamHit && defender.autoBlockReady) {
      defender.autoBlockReady = false;
      defender.guarding = false;
      defender.guardVisualTimer = 0;
      defender.guardCooldown = 0.85;
      defender.guardMeter = Math.max(0, defender.guardMeter - 35);
    } else if (canHoldBackBlock) {
      // Unblocked Heavy Strike breaks normal hold-back guard cleanly with a crisp stagger window
      if (spec.guardBreak) {
        defender.autoBlockReady = false;
        defender.guarding = false;
        defender.guardVisualTimer = 0;
        defender.parryWindowTimer = 0;
        defender.stunTimer = 0.64;
        defender.guardCooldown = 1.0;
        defender.guardMeter = Math.max(0, defender.guardMeter - 40);
        const breakDmg = Math.max(4, Math.round(dmg * 0.78));
        defender.hp = Math.max(0, defender.hp - breakDmg);
        defender.invulnTimer = Math.max(defender.invulnTimer, 0.15);
        defender.vx = attacker.facing * knockX * 0.42;
        defender.vy = -68;
        defender.grounded = false;
        defender.onPlatform = false;
        defender.hurtTimer = 0.28;
        defender.flashTimer = 0.16;
        addRage(attacker, 14, match.events);
        addRage(defender, 16, match.events);
        match.hitstopTimer = Math.max(match.hitstopTimer, 0.078);
        match.shakeMag = Math.max(match.shakeMag, 7.2);
        match.clashFlashTimer = Math.max(match.clashFlashTimer, 0.12);
        match.clashPoint = { x: hitX, y: hitY };
        match.events.push({
          kind: 'heavyHit',
          x: hitX,
          y: hitY,
          attacker: attacker.id,
          defender: defender.id,
          amount: breakDmg,
          facing: attacker.facing,
        });
        return;
      }

      // Perfect Guard (Just-Block within ~0.18s of holding back)
      if (defender.parryWindowTimer > 0) {
        attacker.attackKind = null;
        attacker.stunTimer = 0.45;
        attacker.vx = -attacker.facing * 140;
        attacker.vy = -58;
        attacker.flashTimer = 0.14;
        defender.guardMeter = Math.min(defender.maxGuard, defender.guardMeter + 26);
        defender.guardVisualTimer = 0.18;
        defender.guarding = true;
        defender.flashTimer = 0.15;
        defender.squashX = 1.24;
        defender.squashY = 0.84;
        const isStoryPlayer = match.storyLevel !== undefined && defender.id === 0;
        const parryHeal = isStoryPlayer ? Math.min(12, defender.maxHp - defender.hp) : 0;
        if (parryHeal > 0) {
          defender.hp = Math.min(defender.maxHp, defender.hp + parryHeal);
        }
        addRage(defender, isStoryPlayer ? 26 : 18, match.events);
        match.hitstopTimer = Math.max(match.hitstopTimer, 0.088);
        match.shakeMag = Math.max(match.shakeMag, 6.2);
        match.clashFlashTimer = 0.18;
        match.clashPoint = { x: hitX, y: hitY };
        match.events.push({
          kind: 'parry',
          x: hitX,
          y: hitY,
          attacker: attacker.id,
          defender: defender.id,
          amount: parryHeal > 0 ? parryHeal : undefined,
          facing: attacker.facing,
        });
        return;
      }

      // Normal Hold-Back Block: ~80% damage reduction, small stamina drain, slight knockback, prevents stun-lock
      const staminaCost = Math.max(8, Math.round(spec.guardDamage * 0.45));
      defender.guardMeter = Math.max(0, defender.guardMeter - staminaCost);
      if (defender.guardMeter <= 0) {
        defender.autoBlockReady = false;
        defender.guarding = false;
        defender.guardVisualTimer = 0;
        defender.stunTimer = 0.52;
        defender.guardCooldown = 0.85;
        const guardBreakDmg = Math.max(2, Math.round(dmg * 0.45));
        defender.hp = Math.max(0, defender.hp - guardBreakDmg);
        defender.invulnTimer = Math.max(defender.invulnTimer, 0.25);
        defender.vx = attacker.facing * knockX * 0.7;
        defender.flashTimer = 0.14;
        addRage(attacker, 10, match.events);
        addRage(defender, 14, match.events);
        match.hitstopTimer = Math.max(match.hitstopTimer, 0.068);
        match.shakeMag = Math.max(match.shakeMag, 6);
        match.events.push({
          kind: 'heavyHit',
          x: hitX,
          y: hitY,
          attacker: attacker.id,
          defender: defender.id,
          amount: guardBreakDmg,
          facing: attacker.facing,
        });
      } else {
        const chip = Math.max(1, Math.round(dmg * 0.2));
        defender.hp = Math.max(1, defender.hp - chip);
        defender.invulnTimer = Math.max(defender.invulnTimer, 0.25);
        defender.vx = attacker.facing * knockX * 0.45;
        defender.hurtTimer = 0;
        defender.stunTimer = 0;
        defender.guardVisualTimer = 0.18;
        defender.guarding = true;
        defender.flashTimer = 0.06;
        defender.squashX = 0.86;
        defender.squashY = 1.12;
        addRage(attacker, 6, match.events);
        addRage(defender, 10, match.events);
        match.hitstopTimer = Math.max(match.hitstopTimer, 0.036);
        match.shakeMag = Math.max(match.shakeMag, 3.2);
        match.events.push({
          kind: 'block',
          x: hitX,
          y: hitY,
          attacker: attacker.id,
          defender: defender.id,
          amount: chip,
          facing: attacker.facing,
        });
      }
      return;
    }

    // Golden Shield Ward absorbs most of the next clean hit!
    if (defender.shieldActive) {
      defender.shieldActive = false;
      defender.guardMeter = defender.maxGuard;
      const reduced = Math.max(2, Math.round(dmg * 0.35));
      defender.hp = Math.max(0, defender.hp - reduced);
      defender.hurtTimer = 0.16;
      defender.flashTimer = 0.14;
      defender.vx = attacker.facing * knockX * 0.55;
      defender.vy = -58;
      addRage(attacker, 10, match.events);
      addRage(defender, 12, match.events);
      match.hitstopTimer = Math.max(match.hitstopTimer, 0.056);
      match.shakeMag = Math.max(match.shakeMag, 5.2);
      match.events.push({
        kind: 'shieldBreak',
        x: hitX,
        y: hitY,
        attacker: attacker.id,
        defender: defender.id,
        amount: reduced,
        facing: attacker.facing,
      });
      return;
    }
  } else {
    // Rage Art rips straight through guards & shields!
    defender.guarding = false;
    defender.autoBlockReady = false;
    defender.guardVisualTimer = 0;
    defender.shieldActive = false;
    defender.invulnTimer = 0.38;
  }

  // Clean hit (or unstoppable Rage Art fire damage)!
  const prevHp = defender.hp;
  defender.hp = Math.max(0, defender.hp - dmg);
  defender.attackKind = null;
  defender.guarding = false;
  defender.autoBlockReady = false;
  defender.guardVisualTimer = 0;
  defender.hurtTimer = isRage ? 0.45 : kind === 'heavy' || isComboFinisher ? 0.34 : 0.24;
  defender.stunTimer = 0;
  defender.flashTimer = isRage ? 0.18 : 0.11;
  defender.vx = attacker.facing * knockX;
  defender.vy = knockY;
  defender.grounded = false;
  defender.onPlatform = false;
  defender.squashX = isRage ? 0.7 : 0.76;
  defender.squashY = isRage ? 1.36 : 1.28;
  // Brief post-hit i-frames (~250ms) so 1 attack swing deals damage only once per target and prevents rapid melting
  defender.invulnTimer = Math.max(defender.invulnTimer, 0.25);
  if (match.storyLevel !== undefined && defender.id === 0) {
    defender.invulnTimer = Math.max(defender.invulnTimer, isRage ? 0.52 : 0.45);
  }

  attacker.comboCount += 1;
  attacker.comboResetTimer = 1.25;

  // Build Rage when giving damage (except Rage Art itself) or receiving damage!
  const isHeavy = isRage || kind === 'heavy' || isComboFinisher || dmg >= 14;
  if (!isRage) {
    addRage(attacker, isHeavy ? 22 : 16, match.events);
  }
  addRage(defender, isRage ? 18 : isHeavy ? 24 : 20, match.events);

  match.hitstopTimer = Math.max(match.hitstopTimer, hitstop);
  match.shakeMag = Math.max(match.shakeMag, isRage ? 10.5 : isHeavy ? 7.2 : 4.2);

  match.events.push({
    kind: isHeavy ? 'heavyHit' : 'hit',
    x: hitX,
    y: hitY,
    attacker: attacker.id,
    defender: defender.id,
    amount: dmg,
    facing: attacker.facing,
    attackKind: kind,
  });

  // Boss Anti-Stunlock: prevent infinite slash stunlock after 3-4 rapid hits within ~1.6s
  if (
    !isRage &&
    defender.hp > 0 &&
    (defender.bossId === 'crimson_fang' ||
      defender.bossId === 'shadow_shogun' ||
      defender.bossId === 'blood_moon_rex')
  ) {
    defender.bossRapidHits = (defender.bossRapidHits ?? 0) + 1;
    defender.bossRapidDecay = 1.6;
    const rapidThreshold = getPlayerSpamState(match).repeatCount >= 2 ? 3 : 4;
    if (defender.bossRapidHits >= rapidThreshold && (defender.bossEscapeCd ?? 0) <= 0) {
      defender.bossRapidHits = 0;
      defender.bossEscapeCd = 3.4;
      defender.hurtTimer = 0;
      defender.stunTimer = 0;
      defender.invulnTimer = Math.max(defender.invulnTimer, 0.42);
      defender.flashTimer = 0.2;
      const pushDir: 1 | -1 = attacker.x >= defender.x ? 1 : -1;
      attacker.attackKind = null;
      attacker.vx = pushDir * 210;
      attacker.vy = Math.min(attacker.vy, -95);
      attacker.grounded = false;
      attacker.onPlatform = false;
      match.shakeMag = Math.max(match.shakeMag, 6.2);

      if (defender.bossId === 'shadow_shogun' && match.shadowBoss) {
        const sb = match.shadowBoss;
        if (sb.pattern === 'idle') {
          sb.pattern = 'parryStance';
          sb.timer = 0.36;
          sb.parryCooldown = 3.6;
          defender.facing = pushDir;
          defender.guarding = true;
          defender.parryWindowTimer = 0.36;
          defender.vx = -pushDir * 125;
        }
        match.events.push({
          kind: 'parry',
          x: defender.x,
          y: defender.y - 24,
          attacker: defender.id,
          defender: attacker.id,
          facing: defender.facing,
        });
      } else if (defender.bossId === 'crimson_fang' && match.crimsonBoss) {
        const bs = match.crimsonBoss;
        defender.vx = -pushDir * 285;
        defender.vy = -125;
        defender.grounded = false;
        bs.cooldown = Math.min(bs.cooldown, 0.52);
        match.events.push({
          kind: 'bossTelegraph',
          x: defender.x,
          y: defender.y - 34,
          attacker: defender.id,
          facing: -pushDir as 1 | -1,
        });
      } else if (defender.bossId === 'blood_moon_rex' && match.rexBoss) {
        const rb = match.rexBoss;
        rb.roarRingTimer = 0.38;
        rb.roarRingX = defender.x;
        rb.roarHit = true; // Pure space-making knockback ring without unfair instant damage
        rb.cooldown = Math.min(rb.cooldown, 0.55);
        match.events.push({
          kind: 'dinoRoar',
          x: defender.x,
          y: defender.y - 26,
          attacker: defender.id,
        });
      }
    }
  }

  // Trigger funny BRUH meme event when fighter crosses below 32% HP!
  if (prevHp > Math.round(defender.maxHp * 0.32) && defender.hp > 0 && defender.hp <= Math.round(defender.maxHp * 0.32)) {
    match.events.push({
      kind: 'lowHpMeme',
      x: defender.x,
      y: defender.y - 24,
      defender: defender.id,
    });
  }
}

function updateFighterPhysics(
  f: FighterState,
  opponent: FighterState,
  input: PlayerInput,
  dt: number,
  canAct: boolean,
  events: CombatEvent[],
  parryWindowDuration = 0.18,
  forceOpponentThreat = false,
): void {
  f.animTime += dt;
  if (f.flashTimer > 0) f.flashTimer = Math.max(0, f.flashTimer - dt);
  if (f.invulnTimer > 0) f.invulnTimer = Math.max(0, f.invulnTimer - dt);
  if (f.dashCooldown > 0) f.dashCooldown = Math.max(0, f.dashCooldown - dt);
  if ((f.dashTimer ?? 0) > 0) f.dashTimer = Math.max(0, (f.dashTimer ?? 0) - dt);
  if ((f.guardVisualTimer ?? 0) > 0) {
    f.guardVisualTimer = Math.max(0, (f.guardVisualTimer ?? 0) - dt);
  }
  if ((f.staminaRegenDelay ?? 0) > 0) {
    f.staminaRegenDelay = Math.max(0, (f.staminaRegenDelay ?? 0) - dt);
  }
  if ((f.staminaFlashTimer ?? 0) > 0) {
    f.staminaFlashTimer = Math.max(0, (f.staminaFlashTimer ?? 0) - dt);
  }
  if (f.dropThroughTimer > 0) f.dropThroughTimer = Math.max(0, f.dropThroughTimer - dt);
  if (f.guardCooldown > 0) f.guardCooldown = Math.max(0, f.guardCooldown - dt);
  if (f.comboWindow > 0) f.comboWindow = Math.max(0, f.comboWindow - dt);
  if (f.comboResetTimer > 0) {
    f.comboResetTimer -= dt;
    if (f.comboResetTimer <= 0) f.comboCount = 0;
  }
  if (f.parryWindowTimer > 0) f.parryWindowTimer = Math.max(0, f.parryWindowTimer - dt);
  if (f.doubleJumpSpin > 0) f.doubleJumpSpin = Math.max(0, f.doubleJumpSpin - dt * 2.9);
  if (f.powerTimer > 0) f.powerTimer = Math.max(0, f.powerTimer - dt);
  if (f.speedTimer > 0) f.speedTimer = Math.max(0, f.speedTimer - dt);
  if (f.rageActiveTimer > 0) f.rageActiveTimer = Math.max(0, f.rageActiveTimer - dt);
  if ((f.bossRapidDecay ?? 0) > 0) {
    f.bossRapidDecay = Math.max(0, (f.bossRapidDecay ?? 0) - dt);
    if ((f.bossRapidDecay ?? 0) <= 0) f.bossRapidHits = 0;
  }
  if ((f.bossEscapeCd ?? 0) > 0) {
    f.bossEscapeCd = Math.max(0, (f.bossEscapeCd ?? 0) - dt);
  }

  // Smooth delayed damage bar
  if (f.trailHp > f.hp) {
    f.trailHp = Math.max(f.hp, f.trailHp - Math.max(18, (f.trailHp - f.hp) * 2.8) * dt);
  } else {
    f.trailHp = f.hp;
  }

  // Damped spring squash & stretch settling smoothly toward (1, 1) in ~150ms
  const squashK = 320;
  const squashDamp = 26;
  const nextSvx =
    (f.squashVx ?? 0) + ((1 - f.squashX) * squashK - (f.squashVx ?? 0) * squashDamp) * dt;
  const nextSvy =
    (f.squashVy ?? 0) + ((1 - f.squashY) * squashK - (f.squashVy ?? 0) * squashDamp) * dt;
  f.squashX = Math.max(0.65, Math.min(1.45, f.squashX + nextSvx * dt));
  f.squashY = Math.max(0.65, Math.min(1.45, f.squashY + nextSvy * dt));
  if (Math.abs(1 - f.squashX) < 0.004 && Math.abs(nextSvx) < 0.02) {
    f.squashX = 1;
    f.squashVx = 0;
  } else {
    f.squashVx = nextSvx;
  }
  if (Math.abs(1 - f.squashY) < 0.004 && Math.abs(nextSvy) < 0.02) {
    f.squashY = 1;
    f.squashVy = 0;
  } else {
    f.squashVy = nextSvy;
  }

  // Recover stamina bar smoothly (~2.7s full refill) after dash delay when not actively blocking
  if (
    !f.guarding &&
    f.stunTimer <= 0 &&
    (f.dashTimer ?? 0) <= 0 &&
    (f.staminaRegenDelay ?? 0) <= 0
  ) {
    f.guardMeter = Math.min(f.maxGuard, f.guardMeter + 37 * dt);
  }

  // Edge detection
  const justJump = input.up && !f.prevInput.up;
  const justDown = input.down && !f.prevInput.down;
  const justSlash = input.slash && !f.prevInput.slash;
  const justUpSlash = input.upSlash && !f.prevInput.upSlash;
  const justHeavy = input.heavy && !f.prevInput.heavy;
  const justLunge = input.lunge && !f.prevInput.lunge;

  f.prevInput = {
    up: input.up,
    down: input.down,
    slash: input.slash,
    upSlash: input.upSlash,
    heavy: input.heavy,
    lunge: input.lunge,
  };

  if (canAct) {
    if (justJump) f.jumpBufferTimer = 0.13;
    if (justSlash) {
      f.attackBuffer =
        f.rage >= f.maxRage ? (f.rageElement === 'water' ? 'waterArt' : 'rage') : 'slash';
      f.attackBufferTimer = 0.14;
    } else if (justUpSlash) {
      f.attackBuffer = 'upSlash';
      f.attackBufferTimer = 0.14;
    } else if (justHeavy) {
      f.attackBuffer = 'heavy';
      f.attackBufferTimer = 0.14;
    }
  }

  if (f.jumpBufferTimer > 0) f.jumpBufferTimer = Math.max(0, f.jumpBufferTimer - dt);
  if (f.attackBufferTimer > 0) {
    f.attackBufferTimer = Math.max(0, f.attackBufferTimer - dt);
    if (f.attackBufferTimer <= 0) f.attackBuffer = null;
  }

  if (f.hurtTimer > 0) f.hurtTimer = Math.max(0, f.hurtTimer - dt);
  if (f.stunTimer > 0) f.stunTimer = Math.max(0, f.stunTimer - dt);

  const locked = f.hurtTimer > 0 || f.stunTimer > 0 || f.pose === 'ko' || !canAct;

  // Stamina-based Q Dash (1/3 bar per dash, 3 charges from full, ground & midair, brief i-frames)
  if (
    !locked &&
    justLunge &&
    !isSpecialArt(f.attackKind) &&
    (f.dashTimer ?? 0) <= 0 &&
    f.dashCooldown <= 0
  ) {
    const dashCost = f.maxGuard / 3;
    if (f.guardMeter >= dashCost - 0.05) {
      if (input.left && !input.right) f.facing = -1;
      else if (input.right && !input.left) f.facing = 1;
      f.guardMeter = Math.max(0, f.guardMeter - dashCost);
      f.attackKind = null;
      f.attackTimer = 0;
      f.attackBuffer = null;
      f.attackBufferTimer = 0;
      f.guarding = false;
      f.autoBlockReady = false;
      f.guardVisualTimer = 0;
      f.parryWindowTimer = 0;
      f.dashTimer = 0.2;
      f.dashCooldown = 0.2;
      f.staminaRegenDelay = 0.3;
      f.invulnTimer = Math.max(f.invulnTimer, 0.2);
      const dashSpeed = (f.speedTimer > 0 ? 450 : 395) * (f.speedMult ?? 1);
      f.vx = f.facing * dashSpeed;
      f.vy = 0;
      f.squashX = 1.32;
      f.squashY = 0.74;
      events.push({
        kind: 'dash',
        x: f.x,
        y: f.y - 16,
        attacker: f.id,
        facing: f.facing,
      });
    } else {
      f.staminaFlashTimer = 0.28;
    }
  }

  const isDashing = (f.dashTimer ?? 0) > 0;

  // Drop through one-way platforms
  if (!locked && !isDashing && justDown && f.onPlatform && !f.attackKind) {
    f.dropThroughTimer = 0.22;
    f.grounded = false;
    f.onPlatform = false;
    f.y += 2;
    f.vy = Math.max(f.vy, 75);
  }

  // Update active attack
  if (f.attackKind) {
    f.attackTimer += dt;
    const spec = ATTACK_SPECS[f.attackKind];
    // Allow cancel into next combo hit during late recovery of slash
    if (
      canAct &&
      f.attackKind === 'slash' &&
      f.attackTimer > spec.windup + spec.active + 0.04 &&
      f.attackBuffer === 'slash' &&
      f.comboStep < 2
    ) {
      f.comboWindow = 0.35;
      f.attackBuffer = null;
      f.attackBufferTimer = 0;
      startAttack(f, 'slash', events);
    } else if (f.attackTimer >= f.attackDuration) {
      if (f.attackKind === 'slash') {
        f.comboWindow = 0.28;
      }
      f.attackKind = null;
      f.attackTimer = 0;
    }
  }

  // Threat-aware hold-back auto-block & zero-moonwalk facing logic
  const inputDir = ((input.right ? 1 : 0) - (input.left ? 1 : 0)) as -1 | 0 | 1;
  const oppDir: 1 | -1 = opponent.x >= f.x ? 1 : -1;
  const isHoldingAway = inputDir !== 0 && inputDir === -oppDir;
  const oppDistX = Math.abs(opponent.x - f.x);
  const oppDistY = Math.abs(opponent.y - f.y);
  const opponentThreatening =
    forceOpponentThreat ||
    (Boolean(opponent.attackKind) && oppDistX <= 120 && oppDistY <= 68);
  const canAutoBlock =
    !locked &&
    !isDashing &&
    !f.attackKind &&
    f.grounded &&
    !f.bossId &&
    f.guardCooldown <= 0 &&
    f.guardMeter > 0 &&
    isHoldingAway &&
    opponentThreatening;

  if (canAutoBlock) {
    if (!f.autoBlockReady) {
      f.parryWindowTimer = parryWindowDuration;
    }
    f.autoBlockReady = true;
  } else {
    f.autoBlockReady = false;
  }

  // Facing logic:
  // - Always face movement direction while running/jumping/dashing (zero moonwalking).
  // - Face opponent while actively blocking/parrying an incoming threat or when standing still (idle).
  if (!locked && !isDashing && !f.attackKind) {
    if ((f.guardVisualTimer ?? 0) > 0 && oppDistX > 4) {
      f.facing = oppDir;
    } else if (canAutoBlock) {
      f.facing = oppDir;
    } else if (inputDir !== 0) {
      f.facing = inputDir;
    } else if (oppDistX > 4) {
      f.facing = oppDir;
    }
  }

  // Only show guard animation briefly when an incoming attack actually connects (or Shadow Shogun parryStance)
  if (!f.bossId) {
    f.guarding = (f.guardVisualTimer ?? 0) > 0;
  }

  // Start buffered attack
  if (!locked && !isDashing && !f.attackKind && f.attackBuffer) {
    const kind = f.attackBuffer;
    f.attackBuffer = null;
    f.attackBufferTimer = 0;
    if (Math.abs(opponent.x - f.x) > 6 && !(input.left || input.right)) {
      f.facing = opponent.x >= f.x ? 1 : -1;
    }
    startAttack(f, kind, events);
  }

  const maxJumps = f.bossId === 'shadow_shogun' ? 1 : MAX_JUMPS;

  // Coyote time
  if (f.grounded) {
    f.coyoteTimer = 0.095;
    f.jumpsLeft = maxJumps;
  } else if (f.coyoteTimer > 0) {
    f.coyoteTimer = Math.max(0, f.coyoteTimer - dt);
  }

  // Higher Jump + Double Jump + Triple Air-Flip for easy corner escapes! (Shadow Shogun: heavy single jump only)
  if (!locked && !isDashing && !f.attackKind && f.jumpBufferTimer > 0) {
    if (f.coyoteTimer > 0) {
      f.vy = f.bossId === 'shadow_shogun' ? JUMP_VEL * 0.94 : JUMP_VEL;
      f.grounded = false;
      f.onPlatform = false;
      f.coyoteTimer = 0;
      f.jumpsLeft = maxJumps - 1;
      f.jumpBufferTimer = 0;
      f.squashX = 0.88;
      f.squashY = 1.14;
      f.squashVx = -0.6;
      f.squashVy = 0.6;
      events.push({ kind: 'jump', x: f.x, y: f.y, attacker: f.id });
    } else if (f.jumpsLeft > 0) {
      f.vy = f.jumpsLeft >= 2 ? DOUBLE_JUMP_VEL : TRIPLE_JUMP_VEL;
      f.jumpsLeft -= 1;
      f.jumpBufferTimer = 0;
      f.doubleJumpSpin = 1;
      f.squashX = 0.88;
      f.squashY = 1.14;
      f.squashVx = -0.6;
      f.squashVy = 0.6;
      if (input.left) f.vx = Math.min(f.vx, -MOVE_SPEED * 0.96);
      if (input.right) f.vx = Math.max(f.vx, MOVE_SPEED * 0.96);
      events.push({ kind: 'doubleJump', x: f.x, y: f.y - 6, attacker: f.id });
    }
  }

  // Horizontal movement
  const moveDir = locked ? 0 : (input.right ? 1 : 0) - (input.left ? 1 : 0);
  if (isDashing) {
    const dashSpeed = (f.speedTimer > 0 ? 450 : 395) * (f.speedMult ?? 1);
    f.vx = f.facing * dashSpeed;
    f.vy = 0;
  } else if (f.attackKind) {
    const drag = f.attackKind === 'lunge' ? 420 : 540;
    if (f.vx > 0) f.vx = Math.max(0, f.vx - drag * dt);
    else if (f.vx < 0) f.vx = Math.min(0, f.vx + drag * dt);
  } else if (f.guarding) {
    const friction = GROUND_FRICTION * 1.1;
    if (f.vx > 0) f.vx = Math.max(0, f.vx - friction * dt);
    else if (f.vx < 0) f.vx = Math.min(0, f.vx + friction * dt);
  } else if (moveDir !== 0) {
    const spdMult = (f.speedTimer > 0 ? 1.32 : 1) * (f.speedMult ?? 1);
    const targetVx = moveDir * MOVE_SPEED * spdMult;
    const sameDirFaster =
      Math.sign(f.vx) === moveDir && Math.abs(f.vx) > Math.abs(targetVx);
    if (sameDirFaster) {
      // Smoothly bleed off extra external momentum (lunge/boost/knockback) back to constant run speed
      const excessDrag = 900;
      if (f.vx > targetVx) f.vx = Math.max(targetVx, f.vx - excessDrag * dt);
      else if (f.vx < targetVx) f.vx = Math.min(targetVx, f.vx + excessDrag * dt);
    } else {
      // Constant instant running speed on both ground and air
      f.vx = targetVx;
    }
  } else if (locked) {
    // Preserve knockback/hitstun sliding decay when locked
    const decel = f.grounded ? GROUND_FRICTION : AIR_DRAG;
    if (f.vx > 0) f.vx = Math.max(0, f.vx - decel * dt);
    else if (f.vx < 0) f.vx = Math.min(0, f.vx + decel * dt);
  } else if (f.grounded) {
    f.vx = 0;
  } else {
    if (f.vx > 0) f.vx = Math.max(0, f.vx - AIR_DRAG * dt);
    else if (f.vx < 0) f.vx = Math.min(0, f.vx + AIR_DRAG * dt);
  }

  // Gravity & fast fall (paused during brief air/ground dash burst)
  const prevY = f.y;
  if (!isDashing) {
    const maxFall = input.down && !f.grounded ? FAST_FALL_SPEED : MAX_FALL_SPEED;
    f.vy = Math.min(maxFall, f.vy + GRAVITY * dt);
  }

  f.x += f.vx * dt;
  f.y += f.vy * dt;

  // Arena sky ceiling (keeps slime mega-jumps at the very top of the arena!)
  const minY = f.bossId === 'shadow_shogun' ? 92 : 46;
  if (f.y < minY) {
    f.y = minY;
    if (f.vy < 0) f.vy = 0;
  }

  // Arena walls
  if (f.x < ARENA_LEFT) {
    f.x = ARENA_LEFT;
    if (f.vx < 0) f.vx = 0;
  } else if (f.x > ARENA_RIGHT) {
    f.x = ARENA_RIGHT;
    if (f.vx > 0) f.vx = 0;
  }

  // Platform & floor collisions
  const wasGrounded = f.grounded;
  f.grounded = false;
  f.onPlatform = false;

  if (f.vy >= 0 && f.dropThroughTimer <= 0) {
    for (const plat of activeStepPlatforms) {
      if (
        f.x + f.w * 0.35 > plat.x &&
        f.x - f.w * 0.35 < plat.x + plat.w &&
        prevY <= plat.y + 3 &&
        f.y >= plat.y
      ) {
        f.y = plat.y;
        if (!wasGrounded && f.vy > 110) {
          f.squashX = 1.16;
          f.squashY = 0.84;
          f.squashVx = 0.8;
          f.squashVy = -0.8;
          events.push({ kind: 'land', x: f.x, y: f.y, attacker: f.id });
        }
        f.vy = 0;
        f.grounded = true;
        f.onPlatform = true;
        break;
      }
    }
  }

  if (f.y >= FLOOR_Y) {
    f.y = FLOOR_Y;
    if (!wasGrounded && f.vy > 110) {
      f.squashX = 1.16;
      f.squashY = 0.84;
      f.squashVx = 0.8;
      f.squashVy = -0.8;
      events.push({ kind: 'land', x: f.x, y: f.y, attacker: f.id });
    }
    f.vy = 0;
    f.grounded = true;
    f.onPlatform = false;
  }

  // Footstep sound trigger while running
  if (f.grounded && Math.abs(f.vx) > 55 && !isDashing && !f.attackKind && !f.guarding && !locked) {
    f.stepTimer -= dt;
    if (f.stepTimer <= 0) {
      f.stepTimer = 0.24;
      events.push({ kind: 'step', x: f.x, y: f.y, attacker: f.id });
    }
  } else {
    f.stepTimer = 0.08;
  }

  // Derive visual pose
  if (f.hp <= 0) {
    f.pose = 'ko';
  } else if (f.stunTimer > 0) {
    f.pose = 'stun';
  } else if (f.hurtTimer > 0) {
    f.pose = 'hit';
  } else if (f.attackKind) {
    f.pose = 'attack';
  } else if (isDashing) {
    f.pose = 'run';
  } else if (f.guarding) {
    f.pose = 'guard';
  } else if (!f.grounded) {
    if (f.doubleJumpSpin > 0.08) f.pose = 'doubleJump';
    else f.pose = f.vy < 0 ? 'jump' : 'fall';
  } else if (Math.abs(f.vx) > 18) {
    f.pose = 'run';
  } else {
    f.pose = 'idle';
  }
}

function separateFighters(f0: FighterState, f1: FighterState): void {
  if ((f0.dashTimer ?? 0) > 0 || (f1.dashTimer ?? 0) > 0) {
    return;
  }
  const dx = f1.x - f0.x;
  const dy = Math.abs(f1.y - f0.y);
  const minDist = 17;
  // Allow clean airborne jump-overs so players can always escape corners!
  if (dy < 18 && Math.abs(dx) < minDist) {
    const push = (minDist - Math.abs(dx)) * 0.5;
    const dir = dx >= 0 ? 1 : -1;
    f0.x -= dir * push;
    f1.x += dir * push;
    f0.x = Math.max(ARENA_LEFT, Math.min(ARENA_RIGHT, f0.x));
    f1.x = Math.max(ARENA_LEFT, Math.min(ARENA_RIGHT, f1.x));
  }
}

function tickKoFinaleSlowMo(match: MatchState, dt: number): number {
  if ((match.koFinaleTimer ?? 0) > 0) {
    match.koFinaleTimer = Math.max(0, (match.koFinaleTimer ?? 0) - dt);
    if (match.koFinaleTimer <= 0) {
      match.shakeMag = Math.max(match.shakeMag, 9.0);
      match.events.push({
        kind: 'koSlam',
        x: WORLD_W * 0.5,
        y: 145,
        attacker:
          match.roundWinner === 0 || match.roundWinner === 1 ? match.roundWinner : undefined,
      });
    }
    return dt * 0.16;
  }
  if ((match.slowMoTimer ?? 0) > 0) {
    match.slowMoTimer = Math.max(0, (match.slowMoTimer ?? 0) - dt);
    return dt * 0.28;
  }
  return dt * 0.42;
}

export function updateMatchCamera(match: MatchState, dt: number, isDemo = false): number {
  const maxCam = WORLD_W - VIEWPORT_W;
  const cur = match.cameraX ?? WORLD_OFFSET;
  let focusX = WORLD_W * 0.5;

  if (!isDemo && (match.storyLevel !== undefined || (match.gauntletStage !== undefined && !match.coopMode))) {
    const p0 = match.fighters[0];
    const velBias = Math.max(-22, Math.min(22, p0.vx * 0.065));
    const facingBias = p0.facing * 26;
    const lookAhead = Math.max(-48, Math.min(48, facingBias + velBias));
    focusX = p0.x + lookAhead;
  } else if (match.coopMode) {
    const p0 = match.fighters[0];
    const p1 = match.fighters[1];
    if (p0.hp > 0 && p1.hp > 0) focusX = (p0.x + p1.x) * 0.5;
    else if (p1.hp > 0) focusX = p1.x;
    else focusX = p0.x;
  } else {
    focusX = (match.fighters[0].x + match.fighters[1].x) * 0.5;
  }

  const targetCam = Math.max(0, Math.min(maxCam, focusX - VIEWPORT_W * 0.5));
  const alpha = Math.min(1, 1 - Math.exp(-7.2 * Math.max(dt, 0)));
  const next = Math.max(0, Math.min(maxCam, cur + (targetCam - cur) * alpha));
  match.cameraX = next;
  return next;
}

function clampFighterToViewport(f: FighterState, camX: number): void {
  const minX = Math.max(ARENA_LEFT, camX + 18);
  const maxX = Math.min(ARENA_RIGHT, camX + VIEWPORT_W - 18);
  if (f.x < minX) {
    f.x = minX;
    if (f.vx < 0) f.vx = 0;
  } else if (f.x > maxX) {
    f.x = maxX;
    if (f.vx > 0) f.vx = 0;
  }
}

export function stepMatch(
  match: MatchState,
  input0: PlayerInput,
  input1: PlayerInput,
  rawDt: number,
  isDemo = false,
): CombatEvent[] {
  const dt = Math.min(Math.max(rawDt, 0), 0.05);
  match.tick += 1;
  match.events = [];

  // Decay screen shake & clash flash even during hitstop
  if (match.clashFlashTimer > 0) {
    match.clashFlashTimer = Math.max(0, match.clashFlashTimer - dt);
  }
  if (match.shakeMag > 0) {
    match.shakeMag = Math.max(0, match.shakeMag - dt * 28);
    match.shakeX = (Math.random() * 2 - 1) * match.shakeMag;
    match.shakeY = (Math.random() * 2 - 1) * match.shakeMag;
  } else {
    match.shakeX = 0;
    match.shakeY = 0;
  }

  // Hitstop freeze frames for crisp impact feel
  if (match.hitstopTimer > 0) {
    match.hitstopTimer = Math.max(0, match.hitstopTimer - dt);
    return match.events;
  }

  const [f0, f1] = match.fighters;

  // Phase management
  if (match.roundPhase === 'INTRO') {
    match.phaseTimer -= dt;
    updateFighterPhysics(f0, f1, EMPTY_INPUT, dt, false, match.events);
    updateFighterPhysics(f1, f0, EMPTY_INPUT, dt, false, match.events);
    updateMatchCamera(match, dt, isDemo);
    if (match.phaseTimer <= 0) {
      match.roundPhase = 'FIGHT';
    }
    return match.events;
  }

  if (match.roundPhase === 'KO') {
    match.phaseTimer -= dt;
    const slowDt = tickKoFinaleSlowMo(match, dt);
    updateFighterPhysics(f0, f1, EMPTY_INPUT, slowDt, false, match.events);
    updateFighterPhysics(f1, f0, EMPTY_INPUT, slowDt, false, match.events);
    updateMatchCamera(match, dt, isDemo);
    if (match.phaseTimer <= 0) {
      if (isDemo) {
        match.roundWinner = null;
        match.matchWinner = null;
        match.cameraX = WORLD_OFFSET;
        match.fighters = [createFighter(0, 'AZURE', 0), createFighter(1, 'CRIMSON', 0)];
        match.roundPhase = 'FIGHT';
        match.matchTimer = ROUND_TIME;
        return match.events;
      }

      if (match.roundWinner === 0) f0.roundsWon += 1;
      else if (match.roundWinner === 1) f1.roundsWon += 1;

      if (f0.roundsWon >= match.roundsToWin || f1.roundsWon >= match.roundsToWin) {
        match.matchWinner = f0.roundsWon >= match.roundsToWin ? 0 : 1;
        match.roundPhase = 'MATCH_END';
        match.phaseTimer = 999;
        match.fighters[match.matchWinner].pose = 'victory';
        match.events.push({ kind: 'matchWin', x: WORLD_W * 0.5, y: 150, attacker: match.matchWinner });
      } else {
        match.roundPhase = 'ROUND_END';
        match.phaseTimer = 1.6;
        if (match.roundWinner === 0) f0.pose = 'victory';
        else if (match.roundWinner === 1) f1.pose = 'victory';
      }
    }
    return match.events;
  }

  if (match.roundPhase === 'ROUND_END') {
    match.phaseTimer -= dt;
    updateFighterPhysics(f0, f1, EMPTY_INPUT, dt, false, match.events);
    updateFighterPhysics(f1, f0, EMPTY_INPUT, dt, false, match.events);
    updateMatchCamera(match, dt, isDemo);
    if (match.phaseTimer <= 0) {
      resetRound(match);
    }
    return match.events;
  }

  if (match.roundPhase === 'MATCH_END') {
    updateFighterPhysics(f0, f1, EMPTY_INPUT, dt, false, match.events);
    updateFighterPhysics(f1, f0, EMPTY_INPUT, dt, false, match.events);
    updateMatchCamera(match, dt, isDemo);
    if (match.matchWinner === 0) f0.pose = 'victory';
    if (match.matchWinner === 1) f1.pose = 'victory';
    return match.events;
  }

  // Active FIGHT phase
  if (!isDemo) {
    match.matchTimer = Math.max(0, match.matchTimer - dt);
  }

  updateFighterPhysics(f0, f1, input0, dt, true, match.events);
  updateFighterPhysics(f1, f0, input1, dt, true, match.events);
  separateFighters(f0, f1);
  const camX = updateMatchCamera(match, dt, isDemo);
  clampFighterToViewport(f0, camX);
  clampFighterToViewport(f1, camX);

  // Sword Hitboxes & Clashes
  const box0 = getAttackHitbox(f0);
  const box1 = getAttackHitbox(f1);
  const clashBox0 = getClashHitbox(f0);
  const clashBox1 = getClashHitbox(f1);
  const hurt0 = getHurtbox(f0);
  const hurt1 = getHurtbox(f1);

  // Check sword-on-sword CLASH first (Rage/Water Art cannot be clashed!)
  if (
    clashBox0 &&
    clashBox1 &&
    (boxesOverlap(clashBox0, clashBox1) ||
      (boxesOverlap(clashBox0, hurt1) && boxesOverlap(clashBox1, hurt0)))
  ) {
    const cx =
      (Math.max(clashBox0.x, clashBox1.x) +
        Math.min(clashBox0.x + clashBox0.w, clashBox1.x + clashBox1.w)) *
      0.5;
    const cy =
      (Math.max(clashBox0.y, clashBox1.y) +
        Math.min(clashBox0.y + clashBox0.h, clashBox1.y + clashBox1.h)) *
      0.5;
    const clashX = Number.isFinite(cx) ? cx : (f0.x + f1.x) * 0.5;
    const clashY = Number.isFinite(cy) ? cy : Math.min(f0.y, f1.y) - 22;
    resolveSwordClash(match, f0, f1, clashX, clashY, true);
  } else {
    // Check individual hits
    if (box0 && !f0.attackHasHit && !f0.attackClashed && boxesOverlap(box0, hurt1)) {
      const hitX = (Math.max(box0.x, hurt1.x) + Math.min(box0.x + box0.w, hurt1.x + hurt1.w)) * 0.5;
      const hitY = (Math.max(box0.y, hurt1.y) + Math.min(box0.y + box0.h, hurt1.y + hurt1.h)) * 0.5;
      resolveHit(match, f0, f1, hitX, hitY);
    }
    if (box1 && !f1.attackHasHit && !f1.attackClashed && boxesOverlap(box1, hurt0)) {
      const hitX = (Math.max(box1.x, hurt0.x) + Math.min(box1.x + box1.w, hurt0.x + hurt0.w)) * 0.5;
      const hitY = (Math.max(box1.y, hurt0.y) + Math.min(box1.y + box1.h, hurt0.y + hurt0.h)) * 0.5;
      resolveHit(match, f1, f0, hitX, hitY);
    }
  }

  // Update interactive spring-bounce birds and random power blocks!
  updateWorldInteractables(match, dt, box0, box1, isDemo);

  // Check KO or Timeout
  if (f0.hp <= 0 || f1.hp <= 0 || (!isDemo && match.matchTimer <= 0)) {
    if (isDemo) {
      f0.hp = Math.max(f0.hp, 24);
      f1.hp = Math.max(f1.hp, 24);
      return match.events;
    }
    const isHitKo = f0.hp <= 0 || f1.hp <= 0;
    match.roundPhase = 'KO';
    match.phaseTimer = isHitKo ? 1.85 : 1.45;
    match.koFinaleTimer = isHitKo ? 0.5 : 0;
    match.hitstopTimer = isHitKo ? 0.04 : 0.08;
    match.shakeMag = 10;
    if (f0.hp <= 0 && f1.hp <= 0) match.roundWinner = -1;
    else if (f0.hp <= 0) match.roundWinner = 1;
    else if (f1.hp <= 0) match.roundWinner = 0;
    else if (f0.hp > f1.hp) match.roundWinner = 0;
    else if (f1.hp > f0.hp) match.roundWinner = 1;
    else match.roundWinner = -1;

    match.events.push({
      kind: 'ko',
      x: match.roundWinner === 1 ? f0.x : f1.x,
      y: match.roundWinner === 1 ? f0.y - 20 : f1.y - 20,
      attacker: match.roundWinner === 0 || match.roundWinner === 1 ? match.roundWinner : undefined,
    });
  }

  return match.events;
}

function isNpcOrBoss(match: MatchState, f: FighterState): boolean {
  if (f.bossId || f.archetype === 'dino') return true;
  if (match.extraEnemies?.includes(f)) return true;
  if (match.coopMode) return false;
  if (match.storyLevel !== undefined || match.gauntletStage !== undefined) {
    return f === match.fighters[1];
  }
  return false;
}

function updateWorldInteractables(
  match: MatchState,
  dt: number,
  box0: Hitbox | null,
  box1: Hitbox | null,
  isDemo: boolean,
): void {
  const [f0, f1] = match.fighters;

  // --- Flying Spring-Bounce Birds (CALM, UNPREDICTABLE GLIDE PATTERNS! Max 2 on screen) ---
  match.birdSpawnTimer -= dt;
  if (match.birdSpawnTimer <= 0 && match.birds.length < 2) {
    const dir: 1 | -1 = Math.random() > 0.5 ? 1 : -1;
    const baseY = 96 + Math.random() * 140;
    const modes: BirdPatternMode[] = ['sine', 'swoop', 'zigzag', 'hover', 'erratic'];
    const speedBase = 20 + Math.random() * 16;
    const bird: BirdEntity = {
      id: match.nextEntityId++,
      x: dir === 1 ? -24 : WORLD_W + 24,
      y: baseY,
      baseY,
      targetY: 88 + Math.random() * 154,
      vx: dir * speedBase,
      vy: 0,
      speedBase,
      dir,
      wingPhase: Math.random() * Math.PI * 2,
      bounceAnim: 0,
      bounceCooldown: 0,
      patternMode: modes[Math.floor(Math.random() * modes.length)],
      patternTimer: 1.8 + Math.random() * 2.0,
      amp: 10 + Math.random() * 18,
      freq: 0.4 + Math.random() * 0.55,
    };
    match.birds.push(bird);
    match.birdSpawnTimer = isDemo ? 3.2 + Math.random() * 2.2 : 3.8 + Math.random() * 2.6;
  }

  const allLiving = [f0, f1, ...(match.extraEnemies ?? [])].filter((f) => f.pose !== 'ko' && f.hp > 0);

  for (let i = match.birds.length - 1; i >= 0; i--) {
    const b = match.birds[i];
    b.patternTimer -= dt;
    if (b.patternTimer <= 0) {
      const modes: BirdPatternMode[] = ['sine', 'swoop', 'zigzag', 'hover', 'erratic'];
      b.patternMode = modes[Math.floor(Math.random() * modes.length)];
      b.patternTimer = 1.8 + Math.random() * 2.1;
      b.targetY = 80 + Math.random() * 164;
      b.amp = 10 + Math.random() * 18;
      b.freq = 0.4 + Math.random() * 0.55;
      // Occasional calm mid-air direction flip while inside the arena
      if (b.x > 160 && b.x < WORLD_W - 160 && Math.random() < 0.18) {
        b.dir = b.dir === 1 ? -1 : 1;
      }
      b.speedBase = 18 + Math.random() * 18;
    }

    if (b.patternMode === 'hover') {
      b.vx = b.dir * b.speedBase * 0.35;
      b.vy += ((b.targetY - b.y) * 1.0 - b.vy) * Math.min(1, dt * 2.2);
      b.y += b.vy * dt + Math.sin(b.wingPhase * 0.55) * 9 * dt;
    } else if (b.patternMode === 'swoop') {
      b.vx = b.dir * b.speedBase * 1.05;
      b.vy = (b.targetY - b.y) * 1.15;
      b.y += Math.max(-42, Math.min(42, b.vy)) * dt;
      if (Math.abs(b.targetY - b.y) < 12) {
        b.targetY = 80 + Math.random() * 164;
      }
    } else if (b.patternMode === 'zigzag') {
      b.vx = b.dir * b.speedBase * 0.9;
      const dirY = b.targetY >= b.y ? 1 : -1;
      b.y += dirY * 28 * dt;
      if (Math.abs(b.targetY - b.y) < 10) {
        b.targetY = b.y > 165 ? 80 + Math.random() * 60 : 185 + Math.random() * 60;
      }
    } else if (b.patternMode === 'erratic') {
      b.vx = b.dir * (b.speedBase * (0.72 + Math.sin(this_tick(match) * 0.05 + b.id) * 0.25));
      b.y += (Math.sin(b.wingPhase * 0.8 + b.id) * 24 + (b.targetY - b.y) * 0.65) * dt;
    } else {
      // Randomized smooth slow wave glide
      b.vx = b.dir * b.speedBase;
      b.baseY += (b.targetY - b.baseY) * Math.min(1, dt * 0.45);
      b.y = b.baseY + Math.sin(b.wingPhase * b.freq) * b.amp + b.bounceAnim * 6;
    }

    b.y = Math.max(66, Math.min(FLOOR_Y - 56, b.y));
    b.x += b.vx * dt;
    b.wingPhase += dt * (b.bounceAnim > 0 ? 14 : b.patternMode === 'swoop' ? 6.5 : 5.0);
    if (b.bounceAnim > 0) b.bounceAnim = Math.max(0, b.bounceAnim - dt * 2.8);
    if (b.bounceCooldown > 0) b.bounceCooldown = Math.max(0, b.bounceCooldown - dt);

    // Remove off-screen birds
    if (b.x < -48 || b.x > WORLD_W + 48) {
      match.birds.splice(i, 1);
      continue;
    }

    // Check if any fighter lands on top of the bird to spring-bounce!
    if (b.bounceCooldown <= 0) {
      for (const f of allLiving) {
        const nearX = Math.abs(f.x - b.x) < 20;
        const prevFeetY = f.y - f.vy * dt;
        const crossingTop =
          f.vy >= -20 && f.y >= b.y - 10 && f.y <= b.y + 12 && prevFeetY <= b.y + 6;
        if (nearX && crossingTop) {
          f.vy = -396;
          f.grounded = false;
          f.onPlatform = false;
          f.jumpsLeft = MAX_JUMPS;
          f.doubleJumpSpin = 0.9;
          f.squashX = 0.72;
          f.squashY = 1.32;
          const birdHeal = isNpcOrBoss(match, f) ? 0 : 16;
          const healed = Math.min(birdHeal, f.maxHp - f.hp);
          if (birdHeal > 0) {
            f.hp = Math.min(f.maxHp, f.hp + birdHeal);
          }
          match.events.push({
            kind: 'birdBounce',
            x: b.x,
            y: b.y - 2,
            attacker: f.id,
            amount: healed,
          });
          match.birds.splice(i, 1);
          break;
        }
      }
    }
  }

  // --- Random Ground Slime Creature (MEGA SUPER-JUMP to very top! Max 1 on screen) ---
  match.slimeSpawnTimer -= dt;
  if (match.slimeSpawnTimer <= 0 && match.slimes.length < 1) {
    let sx = 120 + Math.random() * (WORLD_W - 240);
    for (let attempt = 0; attempt < 8; attempt++) {
      const cand = 110 + Math.random() * (WORLD_W - 220);
      if (!match.slimes.some((sl) => Math.abs(sl.x - cand) < 92)) {
        sx = cand;
        break;
      }
    }
    const variants: SlimeEntity['colorVariant'][] = ['emerald', 'cyan', 'lime'];
    const slime: SlimeEntity = {
      id: match.nextEntityId++,
      x: sx,
      y: FLOOR_Y,
      vx: (Math.random() > 0.5 ? 1 : -1) * (14 + Math.random() * 14),
      phase: 'emerging',
      stateTimer: 0.48,
      emergeProgress: 0,
      hopPhase: Math.random() * Math.PI * 2,
      squashAnim: 0,
      bounceCooldown: 0.35,
      colorVariant: variants[Math.floor(Math.random() * variants.length)],
    };
    match.slimes.push(slime);
    match.slimeSpawnTimer = isDemo ? 5.0 + Math.random() * 3.0 : 5.5 + Math.random() * 4.5;
    match.events.push({
      kind: 'slimeSpawn',
      x: slime.x,
      y: FLOOR_Y,
    });
  }

  for (let i = match.slimes.length - 1; i >= 0; i--) {
    const sl = match.slimes[i];
    sl.hopPhase += dt * 7.5;
    if (sl.squashAnim > 0) sl.squashAnim = Math.max(0, sl.squashAnim - dt * 2.4);
    if (sl.bounceCooldown > 0) sl.bounceCooldown = Math.max(0, sl.bounceCooldown - dt);

    if (sl.phase === 'emerging') {
      sl.emergeProgress = Math.min(1, sl.emergeProgress + dt / 0.48);
      sl.stateTimer -= dt;
      if (sl.stateTimer <= 0) {
        sl.phase = 'active';
        sl.stateTimer = 7.5 + Math.random() * 4.0;
      }
    } else if (sl.phase === 'active') {
      sl.x += sl.vx * dt;
      if (sl.x < ARENA_LEFT + 34) {
        sl.x = ARENA_LEFT + 34;
        sl.vx = Math.abs(sl.vx);
      } else if (sl.x > ARENA_RIGHT - 34) {
        sl.x = ARENA_RIGHT - 34;
        sl.vx = -Math.abs(sl.vx);
      }
      sl.stateTimer -= dt;
      if (sl.stateTimer <= 0) {
        sl.phase = 'retreating';
        sl.stateTimer = 0.48;
      }
    } else {
      sl.emergeProgress = Math.max(0, sl.emergeProgress - dt / 0.48);
      sl.stateTimer -= dt;
      if (sl.stateTimer <= 0 || sl.emergeProgress <= 0) {
        match.slimes.splice(i, 1);
        continue;
      }
    }

    // Mega Spring-Jump launch when fighter jumps or lands onto the slime!
    if (sl.emergeProgress > 0.55 && sl.bounceCooldown <= 0) {
      for (const f of allLiving) {
        const nearX = Math.abs(f.x - sl.x) < 22;
        const nearSlimeTop = f.y >= FLOOR_Y - 24 && f.y <= FLOOR_Y + 4;
        if (nearX && nearSlimeTop && f.vy >= -90) {
          // Launches fighter straight up to the highest point of the sky!
          f.vy = -608;
          f.grounded = false;
          f.onPlatform = false;
          f.jumpsLeft = MAX_JUMPS;
          f.doubleJumpSpin = 1.0;
          f.squashX = 0.66;
          f.squashY = 1.4;
          const slimeHeal = isNpcOrBoss(match, f) ? 0 : 16;
          const healed = Math.min(slimeHeal, f.maxHp - f.hp);
          if (slimeHeal > 0) {
            f.hp = Math.min(f.maxHp, f.hp + slimeHeal);
          }
          match.shakeMag = Math.max(match.shakeMag, 3.6);
          match.events.push({
            kind: 'slimeBounce',
            x: sl.x,
            y: FLOOR_Y - 12,
            attacker: f.id,
            amount: healed,
          });
          match.slimes.splice(i, 1);
          break;
        }
      }
    }
  }

  // --- Descending Power Blocks / Relic Crates ---
  match.powerSpawnTimer -= dt;
  if (match.powerSpawnTimer <= 0 && match.powerBlocks.length < 3) {
    const spots = [
      ...(match.platforms ?? PLATFORMS).map((p) => ({ x: Math.round(p.x + p.w * 0.5), y: p.y - 10 })),
      { x: 164, y: FLOOR_Y - 10 }, // Left wing courtyard
      { x: WORLD_OFFSET + 188, y: FLOOR_Y - 10 }, // Courtyard left-mid
      { x: WORLD_W * 0.5, y: FLOOR_Y - 10 }, // Courtyard center
      { x: WORLD_OFFSET + 452, y: FLOOR_Y - 10 }, // Courtyard right-mid
      { x: WORLD_W - 164, y: FLOOR_Y - 10 }, // Right wing courtyard
    ];
    const openSpots = spots.filter(
      (s) => !match.powerBlocks.some((pb) => Math.abs(pb.x - s.x) < 34),
    );
    const chosen = openSpots[Math.floor(Math.random() * openSpots.length)] ?? spots[0];
    const types: PowerUpType[] = [
      'heal',
      'power',
      'speed',
      'shield',
      'rage',
      'rage',
      'water',
      'water',
    ];
    const pType = types[Math.floor(Math.random() * types.length)];
    const block: PowerBlockEntity = {
      id: match.nextEntityId++,
      type: pType,
      x: chosen.x,
      y: -18,
      targetY: chosen.y,
      landed: false,
      life: 13.5,
      bobPhase: Math.random() * Math.PI * 2,
    };
    match.powerBlocks.push(block);
    match.powerSpawnTimer = isDemo ? 5.2 + Math.random() * 2.5 : 6.8 + Math.random() * 3.4;
    match.events.push({
      kind: 'powerSpawn',
      x: block.x,
      y: Math.max(36, block.targetY),
      powerType: block.type,
    });
  }

  for (let i = match.powerBlocks.length - 1; i >= 0; i--) {
    const pb = match.powerBlocks[i];
    pb.bobPhase += dt * 4.5;
    if (!pb.landed) {
      pb.y += 58 * dt;
      if (pb.y >= pb.targetY) {
        pb.y = pb.targetY;
        pb.landed = true;
      }
    } else {
      pb.life -= dt;
      if (pb.life <= 0) {
        match.powerBlocks.splice(i, 1);
        continue;
      }
    }

    const pbBox: Hitbox = { x: pb.x - 10, y: pb.y - 10, w: 20, h: 20 };
    let claimedBy: FighterState | null = null;

    // Only human/non-NPC/non-boss fighters can claim or slash objects (power blocks)
    if (
      !isNpcOrBoss(match, f0) &&
      f0.pose !== 'ko' &&
      (boxesOverlap(getHurtbox(f0), pbBox) || (box0 && boxesOverlap(box0, pbBox)))
    ) {
      claimedBy = f0;
    } else if (
      !isNpcOrBoss(match, f1) &&
      f1.pose !== 'ko' &&
      (boxesOverlap(getHurtbox(f1), pbBox) || (box1 && boxesOverlap(box1, pbBox)))
    ) {
      claimedBy = f1;
    }

    if (claimedBy) {
      applyPowerUp(claimedBy, pb.type, match.events);
      match.events.push({
        kind: 'powerPickup',
        x: pb.x,
        y: pb.y,
        attacker: claimedBy.id,
        powerType: pb.type,
      });
      match.powerBlocks.splice(i, 1);
    }
  }

  // --- Interactive Breakable Props & Drops (Story Mode / Local Arenas only) ---
  if (!isDemo && match.breakableProps && match.breakableProps.length > 0) {
    if (box0 && !isNpcOrBoss(match, f0) && f0.pose !== 'ko') {
      breakPropsByHitbox(match, box0);
    }
    if (box1 && !isNpcOrBoss(match, f1) && f1.pose !== 'ko') {
      breakPropsByHitbox(match, box1);
    }
  }

  if (!isDemo && match.propDrops && match.propDrops.length > 0) {
    for (let i = match.propDrops.length - 1; i >= 0; i--) {
      const drop = match.propDrops[i];
      drop.bobPhase += dt * 5.2;
      drop.life -= dt;
      if (drop.life <= 0) {
        match.propDrops.splice(i, 1);
        continue;
      }

      if (drop.y < drop.targetY || drop.vy < 0) {
        drop.vy += 420 * dt;
        drop.y += drop.vy * dt;
        if (drop.y >= drop.targetY) {
          drop.y = drop.targetY;
          drop.vy = 0;
        }
      }

      const dropBox: Hitbox = { x: drop.x - 8, y: drop.y - 8, w: 16, h: 16 };
      let picker: FighterState | null = null;
      if (!isNpcOrBoss(match, f0) && f0.pose !== 'ko' && boxesOverlap(getHurtbox(f0), dropBox)) {
        picker = f0;
      } else if (
        !isNpcOrBoss(match, f1) &&
        f1.pose !== 'ko' &&
        boxesOverlap(getHurtbox(f1), dropBox)
      ) {
        picker = f1;
      }

      if (picker) {
        let amount = 0;
        if (drop.type === 'heal') {
          amount = Math.ceil(picker.maxHp * 0.1);
          picker.hp = Math.min(picker.maxHp, picker.hp + amount);
        } else if (drop.type === 'stamina') {
          const dashCharge = picker.maxGuard / 3;
          picker.guardMeter = Math.min(picker.maxGuard, picker.guardMeter + dashCharge);
          amount = Math.round(dashCharge);
        } else {
          const prev = picker.rage;
          const gain = picker.maxRage * 0.2;
          picker.rage = Math.min(picker.maxRage, picker.rage + gain);
          amount = Math.round(gain);
          if (prev < picker.maxRage && picker.rage >= picker.maxRage) {
            match.events.push({
              kind: 'rageReady',
              x: picker.x,
              y: picker.y - 42,
              attacker: picker.id,
              element: picker.rageElement,
            });
          }
        }
        picker.squashX = 1.12;
        picker.squashY = 0.9;
        match.events.push({
          kind: 'propDropPickup',
          x: drop.x,
          y: drop.y,
          attacker: picker.id,
          propDropType: drop.type,
          amount,
        });
        match.propDrops.splice(i, 1);
      }
    }
  }

  // --- Interactive Taiko Bounce Drums (Story Mode / Local Arenas only) ---
  if (match.taikoDrums && match.taikoDrums.length > 0) {
    for (const f of allLiving) {
      if ((f.taikoBounceCooldown ?? 0) > 0) {
        f.taikoBounceCooldown = Math.max(0, (f.taikoBounceCooldown ?? 0) - dt);
      }
    }
    for (const drum of match.taikoDrums) {
      if (drum.squashAnim > 0) {
        drum.squashAnim = Math.max(0, drum.squashAnim - dt / 0.22);
      }
      if (isDemo) continue;
      const drumTop = drum.y - drum.h;
      const halfSpan = drum.w * 0.5 + 8;
      for (const f of allLiving) {
        if (f.archetype === 'dino' || f.pose === 'ko') continue;
        if ((f.taikoBounceCooldown ?? 0) > 0) continue;
        if (f.vy <= 0) continue;
        const nearX = Math.abs(f.x - drum.x) <= halfSpan;
        const touchingTop = f.y >= drumTop - 6 && f.y <= drumTop + 14;
        if (nearX && touchingTop) {
          f.y = drumTop;
          f.vy = JUMP_VEL * 1.4;
          f.grounded = false;
          f.onPlatform = false;
          f.squashX = 1.16;
          f.squashY = 0.84;
          f.squashVx = 1.1;
          f.squashVy = -1.1;
          f.taikoBounceCooldown = 0.25;
          drum.squashAnim = 1.0;
          match.shakeMag = Math.max(match.shakeMag, 2.4);
          match.events.push({
            kind: 'taikoBounce',
            x: drum.x,
            y: drumTop,
            attacker: f.id,
            arenaId: drum.arenaId,
          });
        }
      }
    }
  }
}

function getPropHitbox(p: BreakablePropEntity): Hitbox {
  return { x: p.x - p.w * 0.5, y: p.y - p.h, w: p.w, h: p.h };
}

function triggerBreakableProp(match: MatchState, prop: BreakablePropEntity): void {
  if (prop.broken) return;
  prop.broken = true;
  const midY = prop.y - prop.h * 0.5;
  match.shakeMag = Math.max(match.shakeMag, 2.2);
  match.events.push({
    kind: 'propBreak',
    x: prop.x,
    y: midY,
    propKind: prop.kind,
    arenaId: prop.arenaId,
  });

  if (!match.propDrops) {
    match.propDrops = [];
  }
  const roll = Math.random();
  const type: PropDropType = roll < 0.4 ? 'heal' : roll < 0.7 ? 'stamina' : 'art';
  const drop: PropDropEntity = {
    id: match.nextEntityId++,
    type,
    x: prop.x,
    y: midY,
    vy: -108,
    targetY: prop.y - 9,
    life: 12,
    bobPhase: Math.random() * Math.PI * 2,
  };
  match.propDrops.push(drop);
}

function breakPropsByHitbox(match: MatchState, hit: Hitbox): void {
  if (!match.breakableProps) return;
  for (const prop of match.breakableProps) {
    if (prop.broken) continue;
    if (boxesOverlap(hit, getPropHitbox(prop))) {
      triggerBreakableProp(match, prop);
    }
  }
}

function breakPropsNearSlam(
  match: MatchState,
  slamX: number,
  slamY: number,
  radius: number,
): void {
  if (!match.breakableProps) return;
  for (const prop of match.breakableProps) {
    if (prop.broken) continue;
    const dx = Math.abs(prop.x - slamX);
    const dy = Math.abs(prop.y - slamY);
    if (dx <= radius && dy <= 105) {
      triggerBreakableProp(match, prop);
    }
  }
}

function this_tick(match: MatchState): number {
  return match.tick;
}

export function createExtremeGauntletMatch(playerName = 'AZURE'): MatchState {
  const player = createFighter(0, playerName, 0);
  player.x = WORLD_OFFSET + 148;
  player.hp = 230;
  player.maxHp = 230;
  player.trailHp = 230;
  player.archetype = 'ronin';

  const oni = createFighter(1, 'ONI', 0);
  oni.x = WORLD_OFFSET + 428;
  oni.hp = 180;
  oni.maxHp = 180;
  oni.trailHp = 180;
  oni.archetype = 'shogun';
  oni.damageMult = 0.85;

  const kage = createFighter(1, 'KAGE', 0);
  kage.x = WORLD_OFFSET + 532;
  kage.hp = 164;
  kage.maxHp = 164;
  kage.trailHp = 164;
  kage.archetype = 'kage';
  kage.damageMult = 0.78;

  const m = createMatchState(playerName, 'ONI', 1, 0, 0);
  m.roundsToWin = 1;
  m.fighters = [player, oni];
  m.extraEnemies = [kage];
  m.gauntletStage = 1;
  m.gauntletLabel = 'WAVE 1 · 2 BOTS';
  m.gauntletTransition = 0;
  m.matchTimer = 160;
  m.powerSpawnTimer = 3.2;
  return m;
}

function createDinoBoss(hp = 410, startX = WORLD_OFFSET + 480): FighterState {
  const dino = createFighter(1, 'KING REX', 0);
  dino.x = startX;
  dino.y = FLOOR_Y;
  dino.w = 30;
  dino.h = 44;
  dino.hp = hp;
  dino.maxHp = hp;
  dino.trailHp = hp;
  dino.archetype = 'dino';
  dino.damageMult = 1.12;
  return dino;
}

function applyCharacterStats(f: FighterState, charId: CharacterId): void {
  const cfg = CHARACTERS[charId];
  if (!cfg) return;
  f.characterId = charId;
  f.damageMult = (f.damageMult ?? 1) * cfg.stats.damageMult;
  f.speedMult = (f.speedMult ?? 1) * cfg.stats.moveSpeedMult;
  f.defenseMult = (f.defenseMult ?? 1) * cfg.stats.defenseMult;
  f.heavyMult = cfg.stats.heavyMult;
  f.lungeMult = cfg.stats.lungeMult;
  f.artChargeMult = cfg.stats.artChargeMult;
}

function isStoryActBossId(bossId?: FighterState['bossId']): boolean {
  return (
    bossId === 'crimson_fang' ||
    bossId === 'shadow_shogun' ||
    bossId === 'blood_moon_rex'
  );
}

function buildStoryEnemy(
  spec: StoryEnemySpec,
  fallbackCharId: CharacterId,
  spawnX: number,
  facing: 1 | -1,
  isEdgeSpawn: boolean,
): FighterState {
  const charId: CharacterId = spec.characterId ?? fallbackCharId;
  const enemyHp = spec.hp * 2;
  let f: FighterState;
  if (spec.archetype === 'dino') {
    const dino = createDinoBoss(enemyHp, spawnX);
    dino.name = spec.name;
    dino.damageMult = spec.damageMult;
    if (spec.speedMult !== undefined) dino.speedMult = spec.speedMult;
    if (spec.defenseMult !== undefined) dino.defenseMult = spec.defenseMult;
    applyCharacterStats(dino, charId);
    f = dino;
  } else {
    f = createFighter(1, spec.name, 0);
    f.x = spawnX;
    f.hp = enemyHp;
    f.maxHp = enemyHp;
    f.trailHp = enemyHp;
    f.archetype = spec.archetype;
    f.damageMult = spec.damageMult;
    if (spec.speedMult !== undefined) f.speedMult = spec.speedMult;
    if (spec.defenseMult !== undefined) f.defenseMult = spec.defenseMult;
    applyCharacterStats(f, charId);
  }
  f.facing = facing;
  if (spec.bossId) {
    f.bossId = spec.bossId;
    if (spec.bossId === 'crimson_fang') {
      f.w = 27;
      f.h = 60;
    } else if (spec.bossId === 'shadow_shogun') {
      f.w = 34;
      f.h = 84;
      f.speedMult = 0.78;
      f.jumpsLeft = 1;
    } else if (spec.bossId === 'blood_moon_rex') {
      f.w = 64;
      f.h = 80;
    }
  }
  if (isEdgeSpawn) {
    f.flashTimer = 0.42;
    f.invulnTimer = 0.45;
    f.vx = facing * 64;
  }
  return f;
}

function configureBossStateForEnemy(
  match: MatchState,
  primaryEnemy: FighterState,
  playerX: number,
): void {
  match.crimsonBoss = undefined;
  match.shadowBoss = undefined;
  match.rexBoss = undefined;
  if (primaryEnemy.bossId === 'crimson_fang') {
    match.crimsonBoss = {
      pattern: 'idle',
      timer: 0,
      cooldown: 1.55,
      targetX: playerX,
      nextPattern: 'dash',
      shockwaveTimer: 0,
      shockwaveX: primaryEnemy.x,
      shockwaveHit: false,
    };
  } else if (primaryEnemy.bossId === 'shadow_shogun') {
    match.shadowBoss = {
      pattern: 'idle',
      timer: 0,
      cooldown: 2.65,
      parryCooldown: 2.4,
      recentFrontalHits: 0,
      recentHitDecay: 0,
      beamY: FLOOR_Y - 36,
      beamDir: -1,
      beamHit: false,
      moveTargetX: WORLD_W * 0.5,
      phase2Triggered: false,
    };
  } else if (primaryEnemy.bossId === 'blood_moon_rex') {
    match.rexBoss = {
      pattern: 'idle',
      timer: 0,
      cooldown: 1.4,
      enraged: false,
      nextAttack: 'tail',
      targetX: playerX,
      shockwaveTimer: 0,
      shockwaveX: primaryEnemy.x,
      shockwaveHit: false,
      tailHit: false,
      roarRingTimer: 0,
      roarRingX: primaryEnemy.x,
      roarHit: false,
    };
  }
}

function pickWaveEdgeSpawns(count: number, playerX: number): number[] {
  const leftEdge = ARENA_LEFT + 26;
  const rightEdge = ARENA_RIGHT - 26;
  const farEdge =
    Math.abs(rightEdge - playerX) >= Math.abs(leftEdge - playerX) ? rightEdge : leftEdge;
  const otherEdge = farEdge === rightEdge ? leftEdge : rightEdge;
  const farDir = farEdge === rightEdge ? -1 : 1;
  const otherSafe =
    Math.abs(otherEdge - playerX) >= 115 ? otherEdge : farEdge + farDir * 44;

  if (count <= 1) return [farEdge];
  if (count === 2) return [farEdge, otherSafe];
  const thirdEdge = farEdge + farDir * 36;
  return [farEdge, otherSafe, thirdEdge];
}

function spawnStoryWave(
  match: MatchState,
  level: StoryLevelConfig,
  waveIdx: number,
  fromEdges: boolean,
): void {
  const waveSpecs = level.waves[waveIdx] ?? level.waves[0];
  const player = match.fighters[0];
  const edgeSpawns = fromEdges ? pickWaveEdgeSpawns(waveSpecs.length, player.x) : null;

  const builtEnemies: FighterState[] = waveSpecs.map((spec, idx) => {
    const fallbackCharId: CharacterId =
      level.enemyCharacterIds?.[idx] ?? level.enemyCharacterId ?? 'default';
    const spawnX = edgeSpawns ? edgeSpawns[idx] : WORLD_OFFSET + spec.startX;
    const facing: 1 | -1 = spawnX >= player.x ? -1 : 1;
    return buildStoryEnemy(spec, fallbackCharId, spawnX, facing, fromEdges);
  });

  const primaryEnemy = builtEnemies[0];
  const extras = builtEnemies.slice(1);
  match.fighters = [player, primaryEnemy];
  match.extraEnemies = extras.length > 0 ? extras : undefined;
  match.waveIndex = waveIdx;
  match.totalWaves = level.waves.length;
  match.enemyAggression = waveSpecs[0]?.aggression ?? 0.55;
  match.extraAggression = waveSpecs[1]?.aggression ?? waveSpecs[0]?.aggression ?? 0.55;
  match.gauntletLabel =
    isStoryActBossId(primaryEnemy.bossId) && level.bossTag
      ? `${level.bossTag} · ${level.title}`
      : `LVL ${level.id} · ${level.title}`;
  match.gauntletSubLabel = undefined;
  configureBossStateForEnemy(match, primaryEnemy, player.x);

  if (fromEdges && primaryEnemy.bossId === 'blood_moon_rex') {
    match.shakeMag = Math.max(match.shakeMag, 9);
    match.events.push({ kind: 'dinoRoar', x: primaryEnemy.x, y: primaryEnemy.y - 30 });
  }
}

export function createStoryLevelMatch(level: StoryLevelConfig, playerName = 'RONIN'): MatchState {
  const boostedPlayerHp = Math.round(level.playerHp * 1.25) * 2;
  const player = createFighter(0, playerName, 0);
  player.x = WORLD_OFFSET + 148;
  player.hp = boostedPlayerHp;
  player.maxHp = boostedPlayerHp;
  player.trailHp = boostedPlayerHp;
  player.archetype = 'ronin';
  applyCharacterStats(player, 'default');
  player.artChargeMult = (player.artChargeMult ?? 1) * 1.22;

  const firstSpec = level.waves[0]?.[0];
  const m = createMatchState(playerName, firstSpec?.name ?? 'FOE', 1, 0, 0);
  m.roundsToWin = 1;
  m.fighters = [player, m.fighters[1]];
  m.storyLevel = level.id;
  m.bossTransitionToDino = false;
  m.gauntletStage = 1;
  m.gauntletTransition = 0;
  const storyArenaId: ArenaId = level.arenaId ?? 'moonlit_pagoda';
  m.arenaId = storyArenaId;
  spawnStoryWave(m, level, 0, false);

  m.matchTimer = level.matchTimer;
  m.powerSpawnTimer = level.powerSpawnTimer;
  m.breakableProps = createArenaBreakableProps(storyArenaId, () => m.nextEntityId++);
  m.propDrops = [];
  m.taikoDrums = createArenaTaikoDrums(storyArenaId, () => m.nextEntityId++);
  return m;
}

export function createCoopExtremeMatch(name0 = 'AZURE', name1 = 'CRIMSON'): MatchState {
  const p0 = createFighter(0, name0, 0);
  p0.x = WORLD_OFFSET + 122;
  p0.hp = 240;
  p0.maxHp = 240;
  p0.trailHp = 240;
  p0.archetype = 'ronin';

  const p1 = createFighter(1, name1, 0);
  p1.x = WORLD_OFFSET + 198;
  p1.facing = 1;
  p1.hp = 240;
  p1.maxHp = 240;
  p1.trailHp = 240;
  p1.archetype = 'shogun';

  const oni = createFighter(1, 'ONI', 0);
  oni.x = WORLD_OFFSET + 452;
  oni.hp = 260;
  oni.maxHp = 260;
  oni.trailHp = 260;
  oni.archetype = 'shogun';
  oni.damageMult = 0.88;

  const kage = createFighter(1, 'KAGE', 0);
  kage.x = WORLD_OFFSET + 552;
  kage.hp = 240;
  kage.maxHp = 240;
  kage.trailHp = 240;
  kage.archetype = 'kage';
  kage.damageMult = 0.82;

  const m = createMatchState(name0, name1, 1, 0, 0);
  m.roundsToWin = 1;
  m.coopMode = true;
  m.fighters = [p0, p1];
  m.extraEnemies = [oni, kage];
  m.gauntletStage = 1;
  m.gauntletLabel = 'CO-OP WAVE 1 · 2 BOTS';
  m.gauntletTransition = 0;
  m.matchTimer = 180;
  m.powerSpawnTimer = 3.0;
  return m;
}

export function createTripleBossMatch(
  playerName = 'RONIN',
  charId: CharacterId = 'default',
): MatchState {
  const playerHp = 260 * 2;
  const player = createFighter(0, playerName, 0);
  player.x = WORLD_OFFSET + 148;
  player.archetype = 'ronin';
  applyCharacterToFighter(player, charId);
  player.hp = playerHp;
  player.maxHp = playerHp;
  player.trailHp = playerHp;
  player.artChargeMult = (player.artChargeMult ?? 1) * 1.22;

  const crimsonFang = createFighter(1, 'CRIMSON FANG', 0);
  crimsonFang.x = WORLD_OFFSET + 380;
  crimsonFang.hp = 230 * 2;
  crimsonFang.maxHp = 230 * 2;
  crimsonFang.trailHp = 230 * 2;
  crimsonFang.archetype = 'shogun';
  crimsonFang.damageMult = 0.92;
  crimsonFang.speedMult = 0.76;
  crimsonFang.defenseMult = 0.85;
  crimsonFang.bossId = 'crimson_fang';
  crimsonFang.w = 27;
  crimsonFang.h = 60;
  applyCharacterStats(crimsonFang, 'crimson_fang');

  const shadowShogun = createFighter(1, 'SHADOW SHOGUN', 0);
  shadowShogun.x = WORLD_OFFSET + 530;
  shadowShogun.hp = 260 * 2;
  shadowShogun.maxHp = 260 * 2;
  shadowShogun.trailHp = 260 * 2;
  shadowShogun.archetype = 'shogun';
  shadowShogun.damageMult = 0.92;
  shadowShogun.speedMult = 0.78;
  shadowShogun.jumpsLeft = 1;
  shadowShogun.bossId = 'shadow_shogun';
  shadowShogun.w = 34;
  shadowShogun.h = 84;
  applyCharacterStats(shadowShogun, 'shadow_shogun');

  const bloodMoonRex = createDinoBoss(290 * 2, WORLD_OFFSET + 690);
  bloodMoonRex.name = 'BLOOD MOON REX';
  bloodMoonRex.damageMult = 0.88;
  bloodMoonRex.speedMult = 0.98;
  bloodMoonRex.bossId = 'blood_moon_rex';
  bloodMoonRex.w = 64;
  bloodMoonRex.h = 80;
  applyCharacterStats(bloodMoonRex, 'primal_blade');

  const m = createMatchState(playerName, 'BOSS TRIO', 1, 0, 0);
  m.roundsToWin = 1;
  m.arenaId = 'blood_moon_shrine';
  m.fighters = [player, crimsonFang];
  m.extraEnemies = [shadowShogun, bloodMoonRex];
  m.tripleBossMode = true;
  m.tripleBossElapsedMs = 0;
  m.bossTransitionToDino = false;
  m.gauntletStage = 1;
  m.gauntletLabel = 'TRIPLE BOSS';
  m.gauntletTransition = 0;
  m.enemyAggression = 0.56;
  m.matchTimer = 999;
  m.powerSpawnTimer = 3.2;

  m.crimsonBoss = {
    pattern: 'idle',
    timer: 0,
    cooldown: 0.8,
    targetX: player.x,
    nextPattern: 'dash',
    shockwaveTimer: 0,
    shockwaveX: crimsonFang.x,
    shockwaveHit: false,
  };
  m.shadowBoss = {
    pattern: 'idle',
    timer: 0,
    cooldown: 1.7,
    parryCooldown: 2.4,
    recentFrontalHits: 0,
    recentHitDecay: 0,
    beamY: FLOOR_Y - 36,
    beamDir: -1,
    beamHit: false,
    moveTargetX: WORLD_W * 0.5,
    phase2Triggered: false,
  };
  m.rexBoss = {
    pattern: 'idle',
    timer: 0,
    cooldown: 2.6,
    enraged: false,
    nextAttack: 'tail',
    targetX: player.x,
    shockwaveTimer: 0,
    shockwaveX: bloodMoonRex.x,
    shockwaveHit: false,
    tailHit: false,
    roarRingTimer: 0,
    roarRingX: bloodMoonRex.x,
    roarHit: false,
  };

  const layoutSeed = ((Math.floor(Math.random() * 0xffffffff) >>> 0) || 1);
  const layout = generateTripleBossLayout('blood_moon_shrine', layoutSeed, () => m.nextEntityId++);
  m.layoutSeed = layoutSeed;
  m.platforms = layout.platforms;
  m.breakableProps = layout.breakableProps;
  m.propDrops = [];
  m.taikoDrums = layout.taikoDrums;
  return m;
}

export function stepTripleBossMatch(
  match: MatchState,
  playerInput: PlayerInput,
  botMem1: BotMemory,
  botMem2: BotMemory,
  botMem3: BotMemory,
  rawDt: number,
): CombatEvent[] {
  activeStepPlatforms = match.platforms ?? PLATFORMS;
  try {
    return stepTripleBossMatchInner(match, playerInput, botMem1, botMem2, botMem3, rawDt);
  } finally {
    activeStepPlatforms = PLATFORMS;
  }
}

function stepTripleBossMatchInner(
  match: MatchState,
  playerInput: PlayerInput,
  botMem1: BotMemory,
  botMem2: BotMemory,
  botMem3: BotMemory,
  rawDt: number,
): CombatEvent[] {
  const dt = Math.min(Math.max(rawDt, 0), 0.05);
  match.tick += 1;
  match.events = [];

  if (match.clashFlashTimer > 0) match.clashFlashTimer = Math.max(0, match.clashFlashTimer - dt);
  if (match.shakeMag > 0) {
    match.shakeMag = Math.max(0, match.shakeMag - dt * 28);
    match.shakeX = (Math.random() * 2 - 1) * match.shakeMag;
    match.shakeY = (Math.random() * 2 - 1) * match.shakeMag;
  } else {
    match.shakeX = 0;
    match.shakeY = 0;
  }

  if (match.hitstopTimer > 0) {
    match.hitstopTimer = Math.max(0, match.hitstopTimer - dt);
    return match.events;
  }

  const p0 = match.fighters[0];
  const e1 = match.fighters[1];
  const extras = match.extraEnemies ?? [];
  const allEnemies: FighterState[] = [e1, ...extras];
  const botMems: BotMemory[] = [botMem1, botMem2, botMem3];

  if (match.roundPhase === 'INTRO') {
    match.phaseTimer -= dt;
    updateFighterPhysics(p0, e1, EMPTY_INPUT, dt, false, match.events);
    for (const en of allEnemies) {
      updateFighterPhysics(en, p0, EMPTY_INPUT, dt, false, match.events);
    }
    updateMatchCamera(match, dt, false);
    if (match.phaseTimer <= 0) {
      match.roundPhase = 'FIGHT';
      const rex = allEnemies.find((en) => en.bossId === 'blood_moon_rex');
      if (rex) {
        match.shakeMag = Math.max(match.shakeMag, 8);
        match.events.push({ kind: 'dinoRoar', x: rex.x, y: rex.y - 30 });
      }
    }
    return match.events;
  }

  if (match.roundPhase === 'KO' || match.roundPhase === 'MATCH_END') {
    const slowDt = match.roundPhase === 'KO' ? tickKoFinaleSlowMo(match, dt) : dt;
    if (match.roundPhase === 'KO') {
      match.phaseTimer -= dt;
      if (match.phaseTimer <= 0) {
        match.roundPhase = 'MATCH_END';
        if (match.matchWinner === 0) p0.pose = 'victory';
        match.events.push({
          kind: 'matchWin',
          x: WORLD_W * 0.5,
          y: 150,
          attacker: match.matchWinner === 0 ? 0 : 1,
        });
      }
    }
    updateFighterPhysics(p0, e1, EMPTY_INPUT, slowDt, false, match.events);
    for (const en of allEnemies) {
      updateFighterPhysics(en, p0, EMPTY_INPUT, slowDt, false, match.events);
    }
    updateMatchCamera(match, dt, false);
    return match.events;
  }

  // Live count-UP speedrun stopwatch during active FIGHT phase
  match.tripleBossElapsedMs = (match.tripleBossElapsedMs ?? 0) + dt * 1000;

  const livingEnemies = allEnemies.filter((e) => e.hp > 0);
  const nearestEnemy =
    livingEnemies.slice().sort((a, b) => Math.abs(a.x - p0.x) - Math.abs(b.x - p0.x))[0] ?? e1;

  const rexBossUnit = allEnemies.find((e) => e.bossId === 'blood_moon_rex');
  const shadowBossUnit = allEnemies.find((e) => e.bossId === 'shadow_shogun');
  const hasEnemyThreat =
    livingEnemies.some(
      (en) =>
        en.attackKind !== null &&
        Math.abs(en.x - p0.x) <= 120 &&
        Math.abs(en.y - p0.y) <= 68,
    ) ||
    Boolean(
      shadowBossUnit &&
        shadowBossUnit.hp > 0 &&
        match.shadowBoss &&
        (match.shadowBoss.pattern === 'moonTelegraph' ||
          match.shadowBoss.pattern === 'moonCharge' ||
          match.shadowBoss.pattern === 'moonFire'),
    ) ||
    Boolean(
      rexBossUnit &&
        rexBossUnit.hp > 0 &&
        match.rexBoss &&
        (match.rexBoss.pattern === 'tailWindup' ||
          match.rexBoss.pattern === 'tailSweep' ||
          match.rexBoss.pattern === 'stompWindup' ||
          match.rexBoss.pattern === 'stompSlam' ||
          match.rexBoss.pattern === 'leapSlam') &&
        Math.abs(rexBossUnit.x - p0.x) <= 135,
    );

  updateFighterPhysics(p0, nearestEnemy, playerInput, dt, true, match.events, 0.18, hasEnemyThreat);
  trackPlayerAttackHistory(match, p0);
  updateMatchCamera(match, dt, false);

  // Route every boss independently through its own AI + BotMemory
  for (let i = 0; i < allEnemies.length; i++) {
    const en = allEnemies[i];
    const mem = botMems[i] ?? botMem1;
    if (en.hp <= 0) {
      if (en.bossId === 'crimson_fang' && match.crimsonBoss) {
        match.crimsonBoss.pattern = 'idle';
        match.crimsonBoss.shockwaveTimer = 0;
      } else if (en.bossId === 'shadow_shogun' && match.shadowBoss) {
        match.shadowBoss.pattern = 'idle';
      } else if (en.bossId === 'blood_moon_rex' && match.rexBoss) {
        match.rexBoss.pattern = 'idle';
        match.rexBoss.shockwaveTimer = 0;
        match.rexBoss.roarRingTimer = 0;
      }
      updateFighterPhysics(en, p0, EMPTY_INPUT, dt, false, match.events);
      continue;
    }

    if (en.bossId === 'crimson_fang' && match.crimsonBoss) {
      stepCrimsonFangBoss(match, en, p0, mem, dt, 0.52);
    } else if (en.bossId === 'shadow_shogun' && match.shadowBoss) {
      stepShadowShogunBoss(match, en, p0, mem, dt, 0.62);
    } else if (en.bossId === 'blood_moon_rex' && match.rexBoss) {
      stepRexBoss(match, en, p0, mem, dt, 0.62);
    } else {
      const ie = computeBotInput(en, p0, mem, dt, 0.62, 1.0);
      updateFighterPhysics(en, p0, ie, dt, true, match.events);
    }
  }

  // Soft separation between player and all living bosses, and every boss pair
  for (const en of livingEnemies) {
    separateFighters(p0, en);
  }
  for (let i = 0; i < livingEnemies.length; i++) {
    for (let j = i + 1; j < livingEnemies.length; j++) {
      separateFighters(livingEnemies[i], livingEnemies[j]);
    }
  }

  // Player attacks vs every living boss (+ sword clashes!)
  const box0 = getAttackHitbox(p0);
  const clashBox0 = getClashHitbox(p0);
  const hurt0 = getHurtbox(p0);

  for (const en of livingEnemies) {
    const boxE = getAttackHitbox(en);
    const isBossLeapSlam =
      (en.bossId === 'crimson_fang' && match.crimsonBoss?.pattern === 'leapSlam') ||
      (en.bossId === 'blood_moon_rex' && match.rexBoss?.pattern === 'leapSlam');
    const clashBoxE = isBossLeapSlam ? null : getClashHitbox(en);
    const hurtE = getHurtbox(en);

    if (
      clashBox0 &&
      clashBoxE &&
      (boxesOverlap(clashBox0, clashBoxE) ||
        (boxesOverlap(clashBox0, hurtE) && boxesOverlap(clashBoxE, hurt0)))
    ) {
      const clashX = (p0.x + en.x) * 0.5;
      const clashY = Math.min(p0.y, en.y) - 22;
      resolveSwordClash(match, p0, en, clashX, clashY, true);
      continue;
    }

    if (box0 && !p0.attackHasHit && !p0.attackClashed && boxesOverlap(box0, hurtE)) {
      const hitX = (Math.max(box0.x, hurtE.x) + Math.min(box0.x + box0.w, hurtE.x + hurtE.w)) * 0.5;
      const hitY = (Math.max(box0.y, hurtE.y) + Math.min(box0.y + box0.h, hurtE.y + hurtE.h)) * 0.5;
      resolveHit(match, p0, en, hitX, hitY);
      if (livingEnemies.length > 1 || isSpecialArt(p0.attackKind)) {
        p0.attackHasHit = false;
      }
    }
    if (boxE && !en.attackHasHit && !en.attackClashed && boxesOverlap(boxE, hurt0)) {
      const hitX = (Math.max(boxE.x, hurt0.x) + Math.min(boxE.x + boxE.w, hurt0.x + hurt0.w)) * 0.5;
      const hitY = (Math.max(boxE.y, hurt0.y) + Math.min(boxE.y + boxE.h, hurt0.y + hurt0.h)) * 0.5;
      resolveHit(match, en, p0, hitX, hitY);
    }
  }

  updateWorldInteractables(match, dt, box0, getAttackHitbox(e1), false);

  // Player defeated — freeze stopwatch immediately
  if (p0.hp <= 0) {
    match.roundPhase = 'KO';
    match.phaseTimer = 1.85;
    match.koFinaleTimer = 0.5;
    match.hitstopTimer = 0.04;
    match.shakeMag = 10;
    match.roundWinner = 1;
    match.matchWinner = 1;
    e1.roundsWon = 1;
    match.events.push({ kind: 'ko', x: p0.x, y: p0.y - 20, attacker: 1 });
    return match.events;
  }

  // All 3 bosses defeated — freeze stopwatch immediately
  const remaining = allEnemies.filter((e) => e.hp > 0);
  if (remaining.length === 0) {
    match.roundPhase = 'KO';
    match.phaseTimer = 2.4;
    match.koFinaleTimer = 0.5;
    match.hitstopTimer = 0.14;
    match.shakeMag = 14;
    match.clashFlashTimer = 0.36;
    match.clashPoint = { x: nearestEnemy.x, y: nearestEnemy.y - 26 };
    match.slowMoTimer = 1.8;
    match.roundWinner = 0;
    match.matchWinner = 0;
    p0.roundsWon = 1;
    match.events.push({ kind: 'ko', x: nearestEnemy.x, y: nearestEnemy.y - 28, attacker: 0 });
  }

  return match.events;
}

export function stepGauntletMatch(
  match: MatchState,
  playerInput: PlayerInput,
  botMem1: BotMemory,
  botMem2: BotMemory,
  rawDt: number,
  botMem3?: BotMemory,
): CombatEvent[] {
  const dt = Math.min(Math.max(rawDt, 0), 0.05);
  match.tick += 1;
  match.events = [];

  if (match.clashFlashTimer > 0) match.clashFlashTimer = Math.max(0, match.clashFlashTimer - dt);
  if (match.shakeMag > 0) {
    match.shakeMag = Math.max(0, match.shakeMag - dt * 28);
    match.shakeX = (Math.random() * 2 - 1) * match.shakeMag;
    match.shakeY = (Math.random() * 2 - 1) * match.shakeMag;
  } else {
    match.shakeX = 0;
    match.shakeY = 0;
  }

  if (match.hitstopTimer > 0) {
    match.hitstopTimer = Math.max(0, match.hitstopTimer - dt);
    return match.events;
  }

  const p0 = match.fighters[0];
  const e1 = match.fighters[1];
  const extras = match.extraEnemies ?? [];
  const allEnemies: FighterState[] = [e1, ...extras];

  if (match.roundPhase === 'INTRO') {
    match.phaseTimer -= dt;
    updateFighterPhysics(p0, e1, EMPTY_INPUT, dt, false, match.events);
    for (const en of allEnemies) {
      updateFighterPhysics(en, p0, EMPTY_INPUT, dt, false, match.events);
    }
    updateMatchCamera(match, dt, false);
    if (match.phaseTimer <= 0) {
      match.roundPhase = 'FIGHT';
      if (e1.archetype === 'dino') {
        match.shakeMag = Math.max(match.shakeMag, 8);
        match.events.push({ kind: 'dinoRoar', x: e1.x, y: e1.y - 30 });
      }
    }
    return match.events;
  }

  if (match.roundPhase === 'KO' || match.roundPhase === 'MATCH_END') {
    const slowDt = match.roundPhase === 'KO' ? tickKoFinaleSlowMo(match, dt) : dt;
    if (match.roundPhase === 'KO') {
      match.phaseTimer -= dt;
      if (match.phaseTimer <= 0) {
        match.roundPhase = 'MATCH_END';
        if (match.matchWinner === 0) p0.pose = 'victory';
        match.events.push({
          kind: 'matchWin',
          x: WORLD_W * 0.5,
          y: 150,
          attacker: match.matchWinner === 0 ? 0 : 1,
        });
      }
    }
    updateFighterPhysics(p0, e1, EMPTY_INPUT, slowDt, false, match.events);
    for (const en of allEnemies) {
      updateFighterPhysics(en, p0, EMPTY_INPUT, slowDt, false, match.events);
    }
    updateMatchCamera(match, dt, false);
    return match.events;
  }

  // Wave / Boss transition pause
  if ((match.gauntletTransition ?? 0) > 0) {
    match.gauntletTransition = Math.max(0, (match.gauntletTransition ?? 0) - dt);
    updateFighterPhysics(p0, e1, playerInput, dt, true, match.events);
    for (const en of allEnemies) {
      updateFighterPhysics(en, p0, EMPTY_INPUT, dt, false, match.events);
    }
    if (match.storyLevel !== undefined) {
      updateWorldInteractables(match, dt, getAttackHitbox(p0), null, false);
    }
    updateMatchCamera(match, dt, false);

    if (match.gauntletTransition <= 0) {
      if (match.storyLevel !== undefined) {
        const levelCfg = getStoryLevel(match.storyLevel);
        const nextWaveIdx = (match.waveIndex ?? 0) + 1;
        if (nextWaveIdx < levelCfg.waves.length) {
          const healAmt = Math.round(p0.maxHp * 0.15);
          if (healAmt > 0 && p0.hp < p0.maxHp) {
            p0.hp = Math.min(p0.maxHp, p0.hp + healAmt);
            match.events.push({
              kind: 'propDropPickup',
              x: p0.x,
              y: p0.y - 26,
              propDropType: 'heal',
              amount: healAmt,
            });
          }
          spawnStoryWave(match, levelCfg, nextWaveIdx, true);
        }
      } else if (match.gauntletStage === 1) {
        match.gauntletStage = 2;
        match.gauntletLabel = 'BOSS · KING REX';
        match.round = 2;
        match.extraEnemies = [];
        match.fighters[1] = createDinoBoss();
        p0.hp = Math.min(p0.maxHp, p0.hp + 70);
        p0.guardMeter = p0.maxGuard;
        match.matchTimer = 140;
        match.shakeMag = 9;
        match.events.push({ kind: 'dinoRoar', x: match.fighters[1].x, y: match.fighters[1].y - 30 });
      }
    }
    return match.events;
  }

  // Active Fight
  match.matchTimer = Math.max(0, match.matchTimer - dt);

  // Pick nearest living enemy for player auto-facing
  const livingEnemies = allEnemies.filter((e) => e.hp > 0);
  const nearestEnemy =
    livingEnemies.sort((a, b) => Math.abs(a.x - p0.x) - Math.abs(b.x - p0.x))[0] ?? e1;

  const isStory = match.storyLevel !== undefined;
  const hasEnemyThreat =
    allEnemies.some(
      (en) =>
        en.hp > 0 &&
        en.attackKind !== null &&
        Math.abs(en.x - p0.x) <= 120 &&
        Math.abs(en.y - p0.y) <= 68,
    ) ||
    (match.shadowBoss !== undefined &&
      (match.shadowBoss.pattern === 'moonTelegraph' ||
        match.shadowBoss.pattern === 'moonCharge' ||
        match.shadowBoss.pattern === 'moonFire')) ||
    (match.rexBoss !== undefined &&
      (match.rexBoss.pattern === 'tailWindup' ||
        match.rexBoss.pattern === 'tailSweep' ||
        match.rexBoss.pattern === 'stompWindup' ||
        match.rexBoss.pattern === 'stompSlam' ||
        match.rexBoss.pattern === 'leapSlam') &&
      Math.abs(nearestEnemy.x - p0.x) <= 135);
  updateFighterPhysics(
    p0,
    nearestEnemy,
    playerInput,
    dt,
    true,
    match.events,
    isStory ? 0.2 : 0.18,
    hasEnemyThreat,
  );
  trackPlayerAttackHistory(match, p0);
  updateMatchCamera(match, dt, false);

  // Fair crowd AI (anti-stunlock): stagger swings and cap simultaneous non-boss attackers at 2
  const enemyCdMult = isStory ? 1.24 : 1.0;
  const storyLevelCfg = isStory ? getStoryLevel(match.storyLevel!) : undefined;
  const currentWaveSpecs = storyLevelCfg?.waves[match.waveIndex ?? 0];
  const spamState = getPlayerSpamState(match);
  const storyAct = storyLevelCfg?.act ?? 2;
  const waveIdx = match.waveIndex ?? 0;
  let activeMeleeAttackers = livingEnemies.filter(
    (en) => !isStoryActBossId(en.bossId) && en.attackKind !== null,
  ).length;

  const applyCrowdGuard = (
    en: FighterState,
    inp: PlayerInput,
    mem: BotMemory,
    enemyIndex: number,
  ): PlayerInput => {
    if (!isStory || isStoryActBossId(en.bossId) || livingEnemies.length < 2) return inp;
    const wantsAttack = inp.slash || inp.upSlash || inp.heavy || inp.lunge;
    if (wantsAttack) {
      if (activeMeleeAttackers >= 2) {
        inp.slash = false;
        inp.upSlash = false;
        inp.heavy = false;
        inp.lunge = false;
        mem.actCd = Math.max(mem.actCd, 0.24 + enemyIndex * 0.08);
        // Reposition outward briefly so non-attacking enemies flank instead of stacking
        const otherClose = livingEnemies.some(
          (other) => other !== en && Math.abs(other.x - en.x) < 34,
        );
        if (otherClose && Math.abs(en.x - p0.x) < 72) {
          inp.left = en.x <= p0.x;
          inp.right = en.x > p0.x;
        }
      } else {
        activeMeleeAttackers += 1;
      }
    }
    return inp;
  };

  if (e1.bossId === 'crimson_fang' && match.crimsonBoss && e1.hp > 0) {
    stepCrimsonFangBoss(match, e1, p0, botMem1, dt, match.enemyAggression ?? 0.48);
  } else if (e1.bossId === 'shadow_shogun' && match.shadowBoss && e1.hp > 0) {
    stepShadowShogunBoss(match, e1, p0, botMem1, dt, match.enemyAggression ?? 0.64);
  } else if (e1.bossId === 'blood_moon_rex' && match.rexBoss && e1.hp > 0) {
    stepRexBoss(match, e1, p0, botMem1, dt, match.enemyAggression ?? 0.66);
  } else {
    const isBoss = e1.archetype === 'dino';
    const e1Agg = currentWaveSpecs?.[0]?.aggression ?? match.enemyAggression ?? (isBoss ? 0.72 : 0.68);
    const e1Opts: BotAiOptions = {
      act: storyAct,
      waveIndex: waveIdx,
      spammedKind: spamState.spammedKind,
      spamRepeats: spamState.repeatCount,
      livingEnemyCount: livingEnemies.length,
    };
    const i1 =
      e1.hp > 0
        ? applyCrowdGuard(
            e1,
            computeBotInput(e1, p0, botMem1, dt, e1Agg, enemyCdMult, e1Opts),
            botMem1,
            0,
          )
        : EMPTY_INPUT;
    updateFighterPhysics(e1, p0, i1, dt, e1.hp > 0, match.events);
  }

  const extraMems = [botMem2, botMem3 ?? botMem2];
  extras.forEach((extra, idx) => {
    const mem = extraMems[idx] ?? botMem2;
    const extraAgg = currentWaveSpecs?.[idx + 1]?.aggression ?? match.extraAggression ?? 0.58;
    const anchorEnemy = e1.hp > 0 ? e1 : livingEnemies[0];
    const flankSide: -1 | 1 | undefined =
      livingEnemies.length >= 2 && anchorEnemy && anchorEnemy !== extra
        ? anchorEnemy.x >= p0.x
          ? -1
          : 1
        : undefined;
    const extraOpts: BotAiOptions = {
      act: storyAct,
      waveIndex: waveIdx,
      spammedKind: spamState.spammedKind,
      spamRepeats: spamState.repeatCount,
      flankSide,
      livingEnemyCount: livingEnemies.length,
    };
    const ie =
      extra.hp > 0
        ? applyCrowdGuard(
            extra,
            computeBotInput(extra, p0, mem, dt, extraAgg, enemyCdMult, extraOpts),
            mem,
            idx + 1,
          )
        : EMPTY_INPUT;
    updateFighterPhysics(extra, p0, ie, dt, extra.hp > 0, match.events);
  });

  // Soft separation across all living enemies so crowds spread naturally
  for (const en of livingEnemies) {
    separateFighters(p0, en);
  }
  for (let i = 0; i < livingEnemies.length; i++) {
    for (let j = i + 1; j < livingEnemies.length; j++) {
      separateFighters(livingEnemies[i], livingEnemies[j]);
    }
  }

  // Player attacks vs every living enemy (+ clashes!)
  const box0 = getAttackHitbox(p0);
  const clashBox0 = getClashHitbox(p0);
  const hurt0 = getHurtbox(p0);

  for (const en of livingEnemies) {
    const boxE = getAttackHitbox(en);
    const isBossLeapSlam =
      (en.bossId === 'crimson_fang' && match.crimsonBoss?.pattern === 'leapSlam') ||
      (en.bossId === 'blood_moon_rex' && match.rexBoss?.pattern === 'leapSlam');
    const clashBoxE = isBossLeapSlam ? null : getClashHitbox(en);
    const hurtE = getHurtbox(en);

    if (
      clashBox0 &&
      clashBoxE &&
      (boxesOverlap(clashBox0, clashBoxE) ||
        (boxesOverlap(clashBox0, hurtE) && boxesOverlap(clashBoxE, hurt0)))
    ) {
      const clashX = (p0.x + en.x) * 0.5;
      const clashY = Math.min(p0.y, en.y) - 22;
      resolveSwordClash(match, p0, en, clashX, clashY, true);
      continue;
    }

    if (box0 && !p0.attackHasHit && !p0.attackClashed && boxesOverlap(box0, hurtE)) {
      const hitX = (Math.max(box0.x, hurtE.x) + Math.min(box0.x + box0.w, hurtE.x + hurtE.w)) * 0.5;
      const hitY = (Math.max(box0.y, hurtE.y) + Math.min(box0.y + box0.h, hurtE.y + hurtE.h)) * 0.5;
      resolveHit(match, p0, en, hitX, hitY);
      // Allow single swing to cleave slightly more reliably against multiple enemies
      if (livingEnemies.length > 1 || isSpecialArt(p0.attackKind)) {
        p0.attackHasHit = false;
      }
    }
    if (boxE && !en.attackHasHit && !en.attackClashed && boxesOverlap(boxE, hurt0)) {
      const hitX = (Math.max(boxE.x, hurt0.x) + Math.min(boxE.x + boxE.w, hurt0.x + hurt0.w)) * 0.5;
      const hitY = (Math.max(boxE.y, hurt0.y) + Math.min(boxE.y + boxE.h, hurt0.y + hurt0.h)) * 0.5;
      resolveHit(match, en, p0, hitX, hitY);
    }
  }

  // Birds & Power Blocks!
  updateWorldInteractables(match, dt, box0, getAttackHitbox(e1), false);

  // Check defeat or wave clear
  if (p0.hp <= 0 || match.matchTimer <= 0) {
    const isHitKo = p0.hp <= 0;
    match.roundPhase = 'KO';
    match.phaseTimer = isHitKo ? 1.85 : 1.45;
    match.koFinaleTimer = isHitKo ? 0.5 : 0;
    match.hitstopTimer = isHitKo ? 0.04 : 0.08;
    match.shakeMag = 10;
    match.roundWinner = 1;
    match.matchWinner = 1;
    e1.roundsWon = 1;
    match.events.push({ kind: 'ko', x: p0.x, y: p0.y - 20, attacker: 1 });
    return match.events;
  }

  const remaining = allEnemies.filter((e) => e.hp > 0);
  if (remaining.length === 0) {
    const curWave = match.waveIndex ?? 0;
    const totWaves = match.totalWaves ?? 1;
    if (isStory && curWave + 1 < totWaves && storyLevelCfg) {
      const nextWave = storyLevelCfg.waves[curWave + 1];
      const nextFirst = nextWave?.[0];
      const nextIsBoss = nextFirst ? isStoryActBossId(nextFirst.bossId) : false;
      match.gauntletTransition = 1.4;
      match.gauntletLabel = 'WAVE CLEAR!';
      match.gauntletSubLabel = nextIsBoss
        ? `WAVE ${curWave + 2} / ${totWaves} · ${nextFirst.name}`
        : `WAVE ${curWave + 2} / ${totWaves}`;
    } else if (!isStory && match.gauntletStage === 1 && match.bossTransitionToDino !== false) {
      // Transition cleanly to KING REX Dinosaur Boss!
      match.gauntletTransition = 1.65;
      match.gauntletLabel = 'INCOMING: KING REX!';
      match.events.push({ kind: 'memeBonk', x: p0.x, y: p0.y - 28 });
    } else {
      // VICTORY over level encounter!
      const isFinalRex = match.storyLevel === 10 && e1.bossId === 'blood_moon_rex';
      match.roundPhase = 'KO';
      match.phaseTimer = isFinalRex ? 2.65 : 1.95;
      match.koFinaleTimer = 0.5;
      match.hitstopTimer = isFinalRex ? 0.14 : 0.04;
      match.shakeMag = isFinalRex ? 14 : 11;
      if (isFinalRex) {
        match.clashFlashTimer = 0.36;
        match.clashPoint = { x: e1.x, y: e1.y - 26 };
        match.slowMoTimer = 2.0;
      }
      match.roundWinner = 0;
      match.matchWinner = 0;
      p0.roundsWon = 1;
      const lastTarget = extras.length > 0 ? extras[extras.length - 1] : e1;
      match.events.push({ kind: 'ko', x: lastTarget.x, y: lastTarget.y - 28, attacker: 0 });
    }
  }

  return match.events;
}

function stepCrimsonFangBoss(
  match: MatchState,
  boss: FighterState,
  player: FighterState,
  botMem: BotMemory,
  dt: number,
  aggression: number,
): void {
  const bs = match.crimsonBoss;
  if (!bs) return;

  // Tick expanding slam shockwave and resolve parryable/jumpable floor hit
  if (bs.shockwaveTimer > 0) {
    bs.shockwaveTimer = Math.max(0, bs.shockwaveTimer - dt);
    const prog = 1 - bs.shockwaveTimer / 0.34;
    const halfW = 16 + prog * 74;
    const inWaveX = Math.abs(player.x - bs.shockwaveX) <= halfW;
    const nearGround = player.y >= FLOOR_Y - 30;
    if (!bs.shockwaveHit && inWaveX && nearGround && player.hp > 0 && player.invulnTimer <= 0) {
      bs.shockwaveHit = true;
      const dir = player.x >= bs.shockwaveX ? 1 : -1;
      // Boss Slam shockwave breaks guard unless jumped over or dodged with DASH!
      if (player.autoBlockReady) {
        player.autoBlockReady = false;
        player.guardCooldown = 0.85;
        player.guardMeter = Math.max(0, player.guardMeter - 30);
      }
      const waveDmg = 14;
      player.hp = Math.max(0, player.hp - waveDmg);
      player.attackKind = null;
      player.guarding = false;
      player.guardVisualTimer = 0;
      player.hurtTimer = 0.34;
      player.invulnTimer = 0.45;
      player.flashTimer = 0.16;
      player.vx = dir * 205;
      player.vy = -240;
      player.grounded = false;
      player.onPlatform = false;
      player.squashX = 0.7;
      player.squashY = 1.34;
      addRage(player, 24, match.events);
      match.hitstopTimer = Math.max(match.hitstopTimer, 0.082);
      match.shakeMag = Math.max(match.shakeMag, 11);
      match.events.push({
        kind: 'heavyHit',
        x: player.x,
        y: player.y - 14,
        attacker: boss.id,
        defender: player.id,
        amount: waveDmg,
        facing: dir,
      });
    }
  }

  // Boss AI state machine
  if (bs.pattern === 'idle') {
    const cfPhase2 = boss.hp <= boss.maxHp * 0.5;
    bs.cooldown = Math.max(0, bs.cooldown - dt * (cfPhase2 ? 1.12 : 1.0));
    botMem.spamReactCd = Math.max(0, (botMem.spamReactCd ?? 0) - dt);

    // Anti-camp chase tracking if player stays on high platform or far edge > 2s
    const playerCamping = Math.abs(player.x - boss.x) > 195 || player.y < FLOOR_Y - 48;
    if (playerCamping) {
      botMem.campTimer = (botMem.campTimer ?? 0) + dt;
    } else {
      botMem.campTimer = Math.max(0, (botMem.campTimer ?? 0) - dt * 1.5);
    }

    // Anti-Spam Adaptation (~65-80% chance when player repeats same move 2+ times)
    const spam = getPlayerSpamState(match);
    const spamChance = spam.repeatCount >= 3 ? 0.8 : 0.68;
    if (
      spam.spammedKind !== null &&
      player.attackKind === spam.spammedKind &&
      Math.abs(player.x - boss.x) < 110 &&
      Math.abs(player.y - boss.y) < 62 &&
      (botMem.spamReactCd ?? 0) <= 0 &&
      boss.hurtTimer <= 0 &&
      boss.stunTimer <= 0
    ) {
      botMem.spamReactCd = 0.82;
      if (Math.random() < spamChance) {
        const r = Math.random();
        const dirToP: 1 | -1 = player.x >= boss.x ? 1 : -1;
        if (r < 0.34 && spam.spammedKind !== 'heavy') {
          botMem.guardTimer = 0.34;
          boss.parryWindowTimer = 0.22;
          boss.facing = dirToP;
        } else if (r < 0.72) {
          // Dash through behind player and counter
          boss.dashTimer = 0.22;
          boss.invulnTimer = Math.max(boss.invulnTimer, 0.24);
          boss.vx = dirToP * 355;
          boss.facing = -dirToP as 1 | -1;
          bs.cooldown = Math.min(bs.cooldown, 0.35);
          botMem.actCd = 0.14;
          match.events.push({ kind: 'dash', x: boss.x, y: boss.y - 16, attacker: boss.id, facing: dirToP });
        } else {
          bs.cooldown = 0;
        }
      }
    }

    const inp = computeBotInput(boss, player, botMem, dt, aggression + (cfPhase2 ? 0.1 : 0));
    updateFighterPhysics(boss, player, inp, dt, true, match.events);

    const antiCampTrigger = (botMem.campTimer ?? 0) >= 2.0;
    if ((bs.cooldown <= 0 || antiCampTrigger) && boss.grounded && boss.hurtTimer <= 0 && boss.stunTimer <= 0) {
      boss.facing = player.x >= boss.x ? 1 : -1;
      boss.attackKind = null;
      boss.guarding = false;
      boss.vx = 0;

      const useLeap = antiCampTrigger || bs.nextPattern !== 'dash';
      if (antiCampTrigger) botMem.campTimer = 0;

      if (!useLeap) {
        bs.pattern = 'dashTelegraph';
        bs.timer = cfPhase2 ? 0.58 : 0.7;
        bs.nextPattern = 'leap';
        boss.flashTimer = 0.2;
        match.events.push({
          kind: 'bossTelegraph',
          x: boss.x,
          y: boss.y - 36,
          attacker: boss.id,
          facing: boss.facing,
        });
      } else {
        bs.pattern = 'leapRise';
        bs.timer = 0.44;
        bs.nextPattern = 'dash';
        bs.targetX = Math.max(ARENA_LEFT + 38, Math.min(ARENA_RIGHT - 38, player.x));
        boss.vy = player.y < FLOOR_Y - 48 ? -460 : -425;
        boss.grounded = false;
        boss.onPlatform = false;
        boss.squashX = 0.72;
        boss.squashY = 1.32;
        boss.flashTimer = 0.18;
        match.events.push({
          kind: 'bossTelegraph',
          x: boss.x,
          y: boss.y - 36,
          attacker: boss.id,
          facing: boss.facing,
        });
      }
    }
    return;
  }

  if (bs.pattern === 'dashTelegraph') {
    bs.timer -= dt;
    boss.facing = player.x >= boss.x ? 1 : -1;
    boss.guarding = false;
    boss.attackKind = null;
    boss.flashTimer = 0.08;
    boss.squashX = 1.18;
    boss.squashY = 0.84;
    boss.vx *= 0.82;
    updateFighterPhysics(boss, player, EMPTY_INPUT, dt, false, match.events);
    if (bs.timer <= 0) {
      bs.pattern = 'dashSlash';
      bs.timer = 0.34;
      boss.attackKind = 'lunge';
      boss.attackTimer = 0.075;
      boss.attackDuration = 0.4;
      boss.attackHasHit = false;
      boss.attackClashed = false;
      boss.vx = boss.facing * 355;
      boss.squashX = 1.28;
      boss.squashY = 0.78;
      match.events.push({
        kind: 'lunge',
        x: boss.x,
        y: boss.y - 26,
        attacker: boss.id,
        facing: boss.facing,
      });
    }
    return;
  }

  if (bs.pattern === 'dashSlash') {
    bs.timer -= dt;
    // Heavy, unstoppable momentum dash across the courtyard
    boss.vx = boss.facing * 345;
    updateFighterPhysics(boss, player, EMPTY_INPUT, dt, false, match.events);
    if (bs.timer > 0) {
      boss.vx = boss.facing * 340;
    }
    const hitWall =
      (boss.facing === 1 && boss.x >= ARENA_RIGHT - 28) ||
      (boss.facing === -1 && boss.x <= ARENA_LEFT + 28);
    if (bs.timer <= 0 || hitWall) {
      const cfPhase2 = boss.hp <= boss.maxHp * 0.5;
      boss.attackKind = null;
      boss.vx *= 0.25;
      bs.pattern = 'slamRecover';
      bs.timer = cfPhase2 ? 0.62 : 0.76;
      bs.cooldown = cfPhase2 ? 1.75 + Math.random() * 0.45 : 2.35 + Math.random() * 0.55;
    }
    return;
  }

  if (bs.pattern === 'leapRise') {
    bs.timer -= dt;
    const dx = bs.targetX - boss.x;
    boss.vx = Math.max(-180, Math.min(180, dx * 2.2));
    updateFighterPhysics(boss, player, EMPTY_INPUT, dt, false, match.events);
    if (bs.timer <= 0 || boss.vy >= -25) {
      bs.pattern = 'leapPause';
      bs.timer = 0.58;
      // Lock onto player's current X as the fair telegraph landing point
      bs.targetX = Math.max(ARENA_LEFT + 34, Math.min(ARENA_RIGHT - 34, player.x));
      boss.vx = 0;
      boss.vy = 0;
      boss.flashTimer = 0.2;
      boss.facing = player.x >= boss.x ? 1 : -1;
      match.events.push({
        kind: 'bossTelegraph',
        x: boss.x,
        y: boss.y - 36,
        attacker: boss.id,
        facing: boss.facing,
      });
    }
    return;
  }

  if (bs.pattern === 'leapPause') {
    bs.timer -= dt;
    boss.vx = 0;
    boss.vy = 0;
    boss.flashTimer = 0.08;
    boss.pose = 'jump';
    if (bs.timer <= 0) {
      bs.pattern = 'leapSlam';
      bs.timer = 1.2;
      boss.attackKind = 'heavy';
      boss.attackTimer = 0.14;
      boss.attackDuration = 0.65;
      boss.attackHasHit = false;
      boss.attackClashed = false;
      boss.vy = 560;
      boss.onPlatform = false;
      boss.dropThroughTimer = 0.55;
      boss.squashX = 0.7;
      boss.squashY = 1.38;
    }
    return;
  }

  if (bs.pattern === 'leapSlam') {
    bs.timer -= dt;
    const dx = bs.targetX - boss.x;
    boss.vx = Math.max(-220, Math.min(220, dx * 4.5));
    boss.vy = Math.max(boss.vy, 540);
    boss.dropThroughTimer = 0.2;
    updateFighterPhysics(boss, player, EMPTY_INPUT, dt, false, match.events);
    if (boss.grounded || boss.y >= FLOOR_Y - 1 || bs.timer <= 0) {
      boss.y = FLOOR_Y;
      boss.grounded = true;
      boss.vy = 0;
      boss.vx = 0;
      boss.attackKind = null;
      boss.squashX = 1.42;
      boss.squashY = 0.68;
      match.shakeMag = Math.max(match.shakeMag, 9.6);
      bs.shockwaveTimer = 0.34;
      bs.shockwaveX = boss.x;
      bs.shockwaveHit = false;
      const cfPhase2 = boss.hp <= boss.maxHp * 0.5;
      bs.pattern = 'slamRecover';
      bs.timer = cfPhase2 ? 0.92 : 1.12;
      bs.cooldown = cfPhase2 ? 1.75 + Math.random() * 0.45 : 2.35 + Math.random() * 0.55;
      match.events.push({
        kind: 'bossSlam',
        x: boss.x,
        y: FLOOR_Y - 6,
        attacker: boss.id,
      });
      breakPropsNearSlam(match, boss.x, FLOOR_Y, 130);
    }
    return;
  }

  if (bs.pattern === 'slamRecover') {
    bs.timer -= dt;
    boss.guarding = false;
    boss.attackKind = null;
    if (boss.hurtTimer <= 0) {
      boss.pose = 'stun';
    }
    updateFighterPhysics(boss, player, EMPTY_INPUT, dt, false, match.events);
    if (bs.timer <= 0) {
      bs.pattern = 'idle';
      if (boss.hurtTimer <= 0) boss.pose = 'idle';
    }
  }
}

function stepShadowShogunBoss(
  match: MatchState,
  boss: FighterState,
  player: FighterState,
  botMem: BotMemory,
  dt: number,
  aggression: number,
): void {
  const sb = match.shadowBoss;
  if (!sb) return;

  sb.parryCooldown = Math.max(0, sb.parryCooldown - dt);
  if (sb.recentHitDecay > 0) {
    sb.recentHitDecay -= dt;
    if (sb.recentHitDecay <= 0) sb.recentFrontalHits = 0;
  }

  const inPhase2 = boss.hp <= boss.maxHp * 0.5;
  if (inPhase2 && !sb.phase2Triggered) {
    sb.phase2Triggered = true;
    sb.cooldown = Math.min(sb.cooldown, 1.0);
  }

  // Idle combat + active pagoda platforming
  if (sb.pattern === 'idle') {
    if (inPhase2) {
      sb.cooldown = Math.max(0, sb.cooldown - dt * 1.22);
    }
    botMem.spamReactCd = Math.max(0, (botMem.spamReactCd ?? 0) - dt);

    // Anti-camp chase tracking if player camps on high platform or far edge > 2s
    const playerCamping = Math.abs(player.x - boss.x) > 195 || player.y < FLOOR_Y - 48;
    if (playerCamping) {
      botMem.campTimer = (botMem.campTimer ?? 0) + dt;
    } else {
      botMem.campTimer = Math.max(0, (botMem.campTimer ?? 0) - dt * 1.5);
    }

    // Anti-Spam Adaptation (~65-80% chance when player repeats same move 2+ times)
    const spam = getPlayerSpamState(match);
    const spamChance = spam.repeatCount >= 3 ? 0.8 : 0.68;
    if (
      spam.spammedKind !== null &&
      player.attackKind === spam.spammedKind &&
      Math.abs(player.x - boss.x) < 110 &&
      Math.abs(player.y - boss.y) < 62 &&
      (botMem.spamReactCd ?? 0) <= 0 &&
      boss.hurtTimer <= 0 &&
      boss.stunTimer <= 0
    ) {
      botMem.spamReactCd = 0.82;
      if (Math.random() < spamChance) {
        const r = Math.random();
        const dirToP: 1 | -1 = player.x >= boss.x ? 1 : -1;
        if (r < 0.44 && sb.parryCooldown <= 0) {
          sb.pattern = 'parryStance';
          sb.timer = 0.38;
          sb.parryCooldown = 3.8;
          boss.facing = dirToP;
          boss.guarding = true;
          boss.parryWindowTimer = 0.38;
          boss.attackKind = null;
          boss.vx = -dirToP * 32;
          boss.flashTimer = 0.14;
          match.events.push({ kind: 'bossTelegraph', x: boss.x, y: boss.y - 28, attacker: boss.id, facing: boss.facing });
          return;
        } else if (r < 0.78) {
          // Shadow dash through behind player and counter
          boss.dashTimer = 0.22;
          boss.invulnTimer = Math.max(boss.invulnTimer, 0.24);
          boss.vx = dirToP * 340;
          boss.facing = -dirToP as 1 | -1;
          botMem.actCd = 0.12;
          match.events.push({ kind: 'dash', x: boss.x, y: boss.y - 16, attacker: boss.id, facing: dirToP });
        } else {
          botMem.actCd = 0;
        }
      }
    }

    const baseInp = computeBotInput(boss, player, botMem, dt, aggression + (inPhase2 ? 0.14 : 0.04));
    const inp: PlayerInput = { ...baseInp };

    // Extra active platforming: chase player across pagoda roofs cleanly
    const playerAbove = player.y < boss.y - 44;
    const playerBelow = player.y > boss.y + 44;
    if (playerAbove && boss.grounded && boss.hurtTimer <= 0 && Math.abs(player.x - boss.x) < 220) {
      if (Math.random() < dt * 3.8) {
        inp.up = true;
      }
      if (Math.abs(player.x - boss.x) < 62 && Math.random() < dt * 2.8) {
        inp.upSlash = true;
      }
    } else if (playerBelow && boss.onPlatform && boss.hurtTimer <= 0 && Math.random() < dt * 2.2) {
      inp.down = true;
    }

    // Active anti-camp platform dash if player camps > 2s
    if ((botMem.campTimer ?? 0) >= 2.0 && boss.hurtTimer <= 0 && boss.stunTimer <= 0) {
      botMem.campTimer = 0;
      if (inPhase2 && sb.cooldown <= 1.2 && boss.grounded) {
        sb.cooldown = 0;
      } else {
        const dirToP: 1 | -1 = player.x >= boss.x ? 1 : -1;
        boss.facing = dirToP;
        boss.dashTimer = 0.22;
        boss.invulnTimer = Math.max(boss.invulnTimer, 0.22);
        boss.vx = dirToP * 320;
        if (player.y < boss.y - 24 && boss.grounded) {
          boss.vy = -395;
          boss.grounded = false;
          boss.onPlatform = false;
        }
        match.events.push({ kind: 'dash', x: boss.x, y: boss.y - 16, attacker: boss.id, facing: dirToP });
      }
    }

    const wasGrounded = boss.grounded;
    updateFighterPhysics(boss, player, inp, dt, true, match.events);
    // Heavy 2x boss landing thud!
    if (!wasGrounded && boss.grounded) {
      match.shakeMag = Math.max(match.shakeMag, 4.2);
    }

    // Phase 2 Signature Attack: Moonbeam!
    if (
      inPhase2 &&
      sb.cooldown <= 0 &&
      boss.grounded &&
      boss.hurtTimer <= 0 &&
      boss.stunTimer <= 0
    ) {
      sb.pattern = 'moonMove';
      sb.timer = 0.6;
      sb.moveTargetX = WORLD_W * 0.5;
      boss.attackKind = null;
      boss.guarding = false;
      boss.facing = player.x >= boss.x ? 1 : -1;
    }
    return;
  }

  // Brief shimmer parry stance before counter-lunging
  if (sb.pattern === 'parryStance') {
    sb.timer -= dt;
    boss.facing = player.x >= boss.x ? 1 : -1;
    boss.guarding = true;
    boss.parryWindowTimer = Math.max(0.08, sb.timer);
    boss.vx *= 0.85;
    updateFighterPhysics(boss, player, EMPTY_INPUT, dt, false, match.events);
    if (sb.timer <= 0) {
      sb.pattern = 'counterLunge';
      sb.timer = 0.34;
      boss.guarding = false;
      boss.attackKind = 'lunge';
      boss.attackTimer = 0.055;
      boss.attackDuration = 0.36;
      boss.attackHasHit = false;
      boss.attackClashed = false;
      boss.vx = boss.facing * 315;
      match.events.push({
        kind: 'lunge',
        x: boss.x,
        y: boss.y - 22,
        attacker: boss.id,
        facing: boss.facing,
      });
    }
    return;
  }

  if (sb.pattern === 'counterLunge') {
    sb.timer -= dt;
    boss.vx = boss.facing * 305;
    updateFighterPhysics(boss, player, EMPTY_INPUT, dt, false, match.events);
    if (sb.timer <= 0) {
      boss.attackKind = null;
      boss.vx *= 0.35;
      sb.pattern = 'idle';
    }
    return;
  }

  // Smooth dash toward center moon pillar before charging Moonbeam
  if (sb.pattern === 'moonMove') {
    sb.timer -= dt;
    const dx = sb.moveTargetX - boss.x;
    if (Math.abs(dx) > 18 && sb.timer > 0) {
      boss.facing = dx >= 0 ? 1 : -1;
      boss.vx = boss.facing * 240;
      boss.pose = 'run';
      updateFighterPhysics(boss, player, EMPTY_INPUT, dt, false, match.events);
    } else {
      boss.vx = 0;
      boss.facing = player.x >= boss.x ? 1 : -1;
      boss.attackKind = null;
      boss.guarding = false;
      boss.flashTimer = 0.16;
      sb.pattern = 'moonCharge';
      sb.timer = 1.68;
      sb.beamHit = false;
      sb.beamY = Math.max(118, Math.min(FLOOR_Y - 22, Math.round(player.y - 22)));
      match.events.push({
        kind: 'moonbeamCharge',
        x: boss.x,
        y: boss.y - 34,
        attacker: boss.id,
        facing: boss.facing,
      });
    }
    return;
  }

  // Charge (~1.68s): stand tall with katana skyward pulling moonlight straight down from the moon
  if (sb.pattern === 'moonCharge') {
    sb.timer -= dt;
    boss.vx = 0;
    boss.vy = 0;
    boss.attackKind = null;
    boss.guarding = false;
    boss.pose = 'idle';
    boss.facing = player.x >= boss.x ? 1 : -1;
    const desiredY = Math.max(118, Math.min(FLOOR_Y - 22, player.y - 22));
    sb.beamY += (desiredY - sb.beamY) * Math.min(1, dt * 4.5);
    match.shakeMag = Math.max(match.shakeMag, 1.3);
    updateFighterPhysics(boss, player, EMPTY_INPUT, dt, false, match.events);
    if (sb.timer <= 0) {
      sb.pattern = 'moonTelegraph';
      sb.timer = 0.82;
      sb.beamY = Math.round(Math.max(118, Math.min(FLOOR_Y - 22, player.y - 22)));
      sb.beamDir = player.x >= boss.x ? 1 : -1;
      boss.flashTimer = 0.18;
    }
    return;
  }

  // Telegraph (~0.62s): faint horizontal cyan-violet aiming line locked at player's height
  if (sb.pattern === 'moonTelegraph') {
    sb.timer -= dt;
    boss.vx = 0;
    boss.vy = 0;
    boss.attackKind = null;
    boss.guarding = false;
    boss.pose = 'idle';
    boss.flashTimer = 0.08;
    updateFighterPhysics(boss, player, EMPTY_INPUT, dt, false, match.events);
    if (sb.timer <= 0) {
      sb.pattern = 'moonFire';
      sb.timer = 0.92;
      sb.beamHit = false;
      match.shakeMag = Math.max(match.shakeMag, 7.5);
      match.events.push({
        kind: 'moonbeamFire',
        x: boss.x,
        y: sb.beamY,
        attacker: boss.id,
        facing: sb.beamDir,
      });
    }
    return;
  }

  // Fire (~0.92s): wide horizontal cyan-violet Moonbeam across the entire arena!
  if (sb.pattern === 'moonFire') {
    sb.timer -= dt;
    boss.vx = 0;
    boss.vy = 0;
    boss.attackKind = null;
    boss.guarding = false;
    boss.pose = 'attack';
    match.shakeMag = Math.max(match.shakeMag, 3.8);
    updateFighterPhysics(boss, player, EMPTY_INPUT, dt, false, match.events);

    const playerCenterY = player.y - 20;
    const beamHalfH = 20;
    if (
      !sb.beamHit &&
      Math.abs(playerCenterY - sb.beamY) <= beamHalfH + 12 &&
      player.hp > 0 &&
      player.invulnTimer <= 0
    ) {
      sb.beamHit = true;
      const knockDir: 1 | -1 = player.x >= boss.x ? 1 : -1;
      const beamFrontal =
        (boss.x >= player.x && player.facing === 1) ||
        (boss.x < player.x && player.facing === -1);
      if (
        beamFrontal &&
        player.autoBlockReady &&
        player.parryWindowTimer > 0 &&
        player.stunTimer <= 0 &&
        player.guardCooldown <= 0
      ) {
        const pHeal = Math.min(12, player.maxHp - player.hp);
        if (pHeal > 0) player.hp = Math.min(player.maxHp, player.hp + pHeal);
        player.guardMeter = Math.min(player.maxGuard, player.guardMeter + 32);
        player.guardVisualTimer = 0.18;
        player.guarding = true;
        player.flashTimer = 0.16;
        addRage(player, 28, match.events);
        match.hitstopTimer = Math.max(match.hitstopTimer, 0.08);
        match.shakeMag = Math.max(match.shakeMag, 6.5);
        match.events.push({
          kind: 'parry',
          x: player.x,
          y: player.y - 20,
          attacker: boss.id,
          defender: player.id,
          amount: pHeal > 0 ? pHeal : undefined,
        });
      } else {
        if (player.autoBlockReady) {
          player.autoBlockReady = false;
          player.guardCooldown = 0.85;
          player.guardMeter = Math.max(0, player.guardMeter - 28);
        }
        const dmg = 17;
        player.hp = Math.max(0, player.hp - dmg);
        player.attackKind = null;
        player.guarding = false;
        player.guardVisualTimer = 0;
        player.hurtTimer = 0.4;
        player.invulnTimer = 0.55;
        player.flashTimer = 0.18;
        player.vx = knockDir * 245;
        player.vy = -195;
        player.grounded = false;
        player.onPlatform = false;
        player.squashX = 0.68;
        player.squashY = 1.36;
        addRage(player, 24, match.events);
        match.hitstopTimer = Math.max(match.hitstopTimer, 0.085);
        match.shakeMag = Math.max(match.shakeMag, 10.5);
        match.events.push({
          kind: 'heavyHit',
          x: player.x,
          y: player.y - 20,
          attacker: boss.id,
          defender: player.id,
          amount: dmg,
          facing: knockDir,
        });
      }
    }

    if (sb.timer <= 0) {
      sb.pattern = 'moonRecover';
      sb.timer = 1.18;
      sb.cooldown = 5.8 + Math.random() * 1.4;
      boss.pose = 'stun';
    }
    return;
  }

  // Punish Window (~1.05s): dimmed aura & open stance so the player can rush in!
  if (sb.pattern === 'moonRecover') {
    sb.timer -= dt;
    boss.guarding = false;
    boss.attackKind = null;
    if (boss.hurtTimer <= 0) {
      boss.pose = 'stun';
    }
    updateFighterPhysics(boss, player, EMPTY_INPUT, dt, false, match.events);
    if (sb.timer <= 0) {
      sb.pattern = 'idle';
      boss.pose = 'idle';
    }
  }
}

function stepRexBoss(
  match: MatchState,
  boss: FighterState,
  player: FighterState,
  botMem: BotMemory,
  dt: number,
  aggression: number,
): void {
  const rb = match.rexBoss;
  if (!rb) return;

  // Tick expanding low ground shockwave (dodge by jumping or parry!)
  if (rb.shockwaveTimer > 0) {
    rb.shockwaveTimer = Math.max(0, rb.shockwaveTimer - dt);
    const maxTime = rb.enraged ? 0.44 : 0.42;
    const prog = 1 - rb.shockwaveTimer / maxTime;
    const maxReach = rb.enraged ? 132 : 106;
    const halfW = 18 + prog * maxReach;
    const inX = Math.abs(player.x - rb.shockwaveX) <= halfW;
    const nearFloor = player.y >= FLOOR_Y - 26;
    if (!rb.shockwaveHit && inX && nearFloor && player.hp > 0 && player.invulnTimer <= 0) {
      rb.shockwaveHit = true;
      const dir: 1 | -1 = player.x >= rb.shockwaveX ? 1 : -1;
      // Rex Slam shockwave breaks guard unless jumped over or dodged with DASH!
      if (player.autoBlockReady) {
        player.autoBlockReady = false;
        player.guardCooldown = 0.85;
        player.guardMeter = Math.max(0, player.guardMeter - 30);
      }
      const dmg = rb.enraged ? 15 : 12;
      player.hp = Math.max(0, player.hp - dmg);
      player.attackKind = null;
      player.guarding = false;
      player.guardVisualTimer = 0;
      player.hurtTimer = 0.34;
      player.invulnTimer = 0.45;
      player.flashTimer = 0.16;
      player.vx = dir * 215;
      player.vy = -225;
      player.grounded = false;
      player.onPlatform = false;
      addRage(player, 24, match.events);
      match.hitstopTimer = Math.max(match.hitstopTimer, 0.075);
      match.shakeMag = Math.max(match.shakeMag, 9.5);
      match.events.push({ kind: 'heavyHit', x: player.x, y: player.y - 14, attacker: boss.id, defender: player.id, amount: dmg, facing: dir });
    }
  }

  // Tick expanding Roar Pulse ring (pushes player back slightly if too close)
  if (rb.roarRingTimer > 0) {
    rb.roarRingTimer = Math.max(0, rb.roarRingTimer - dt);
    const prog = 1 - rb.roarRingTimer / 0.44;
    const radius = 24 + prog * 124;
    const dist = Math.hypot(player.x - rb.roarRingX, (player.y - 20) - (boss.y - 30));
    if (!rb.roarHit && dist <= radius && dist <= 148 && player.hp > 0 && player.invulnTimer <= 0) {
      rb.roarHit = true;
      const dir: 1 | -1 = player.x >= rb.roarRingX ? 1 : -1;
      const dmg = 3;
      player.hp = Math.max(1, player.hp - dmg);
      player.vx = dir * 225;
      player.vy = -105;
      player.grounded = false;
      player.onPlatform = false;
      player.hurtTimer = 0.18;
      match.shakeMag = Math.max(match.shakeMag, 6.0);
      match.events.push({ kind: 'hit', x: player.x, y: player.y - 18, attacker: boss.id, defender: player.id, amount: dmg, facing: dir });
    }
  }

  // Dramatic Phase 2 Enraged transition when HP drops below 50%
  if (!rb.enraged && boss.hp <= boss.maxHp * 0.5 && rb.pattern !== 'enrageTransition') {
    rb.pattern = 'enrageTransition';
    rb.timer = 1.05;
    rb.enraged = true;
    boss.attackKind = null;
    boss.guarding = false;
    boss.vx = 0;
    boss.vy = 0;
    boss.flashTimer = 0.28;
    boss.speedMult = (boss.speedMult ?? 1) * 1.15;
    boss.damageMult = (boss.damageMult ?? 1) * 1.1;
    match.shakeMag = Math.max(match.shakeMag, 10.5);
    match.events.push({ kind: 'rexEnrage', x: boss.x, y: boss.y - 26, attacker: boss.id });
    match.events.push({ kind: 'dinoRoar', x: boss.x, y: boss.y - 20, attacker: boss.id });
    return;
  }

  // Helper: advance to next attack in Phase 1 or Phase 2
  const pickNextAttack = (current: 'tail' | 'stomp' | 'roar' | 'leap') => {
    if (rb.enraged) {
      if (current === 'tail') rb.nextAttack = 'leap';
      else if (current === 'leap') rb.nextAttack = 'stomp';
      else if (current === 'stomp') rb.nextAttack = 'roar';
      else rb.nextAttack = 'tail';
    } else {
      if (current === 'tail') rb.nextAttack = 'stomp';
      else if (current === 'stomp') rb.nextAttack = 'roar';
      else rb.nextAttack = 'tail';
    }
  };

  // Phase 2 Enrage Transition pause (~1s)
  if (rb.pattern === 'enrageTransition') {
    rb.timer -= dt;
    boss.pose = 'victory';
    boss.vx = 0;
    boss.flashTimer = 0.12;
    match.shakeMag = Math.max(match.shakeMag, 3.2);
    updateFighterPhysics(boss, player, EMPTY_INPUT, dt, false, match.events);
    if (rb.timer <= 0) {
      rb.pattern = 'idle';
      rb.cooldown = 0.9;
      rb.nextAttack = 'leap';
      boss.pose = 'idle';
    }
    return;
  }

  // Idle movement + heavy footsteps + pattern triggers
  if (rb.pattern === 'idle') {
    rb.cooldown = Math.max(0, rb.cooldown - dt * (rb.enraged ? 1.12 : 1.0));
    botMem.spamReactCd = Math.max(0, (botMem.spamReactCd ?? 0) - dt);

    // Anti-camp chase tracking if player hides on high platform or far edge > 2s
    const playerCamping = Math.abs(player.x - boss.x) > 195 || player.y < FLOOR_Y - 48;
    if (playerCamping) {
      botMem.campTimer = (botMem.campTimer ?? 0) + dt;
    } else {
      botMem.campTimer = Math.max(0, (botMem.campTimer ?? 0) - dt * 1.5);
    }

    // Anti-Spam Adaptation (~65-80% chance when player repeats same move 2+ times)
    const spam = getPlayerSpamState(match);
    const spamChance = spam.repeatCount >= 3 ? 0.8 : 0.68;
    if (
      spam.spammedKind !== null &&
      player.attackKind === spam.spammedKind &&
      Math.abs(player.x - boss.x) < 112 &&
      Math.abs(player.y - boss.y) < 62 &&
      (botMem.spamReactCd ?? 0) <= 0 &&
      boss.hurtTimer <= 0 &&
      boss.stunTimer <= 0
    ) {
      botMem.spamReactCd = 0.85;
      if (Math.random() < spamChance) {
        const r = Math.random();
        if (r < 0.34 && spam.spammedKind !== 'heavy') {
          botMem.guardTimer = 0.32;
          boss.parryWindowTimer = 0.2;
        } else if (r < 0.7) {
          rb.cooldown = 0;
          rb.nextAttack = Math.abs(player.x - boss.x) < 110 ? 'tail' : 'roar';
        } else {
          rb.cooldown = 0;
          rb.nextAttack = 'leap';
        }
      }
    }

    const inp = computeBotInput(boss, player, botMem, dt, aggression + (rb.enraged ? 0.14 : 0.04));
    const wasGrounded = boss.grounded;
    const prevStep = boss.stepTimer;
    updateFighterPhysics(boss, player, inp, dt, true, match.events);

    // Heavy footstep ember/dust puffs + micro shake
    if (boss.grounded && Math.abs(boss.vx) > 48 && boss.stepTimer > prevStep) {
      match.shakeMag = Math.max(match.shakeMag, rb.enraged ? 2.1 : 1.5);
      match.events.push({ kind: 'rexStep', x: boss.x, y: boss.y, attacker: boss.id });
    }
    if (!wasGrounded && boss.grounded) {
      match.shakeMag = Math.max(match.shakeMag, 4.8);
      match.events.push({ kind: 'rexStep', x: boss.x, y: boss.y, attacker: boss.id });
    }

    const antiCampTrigger = (botMem.campTimer ?? 0) >= 2.0;
    if ((rb.cooldown <= 0 || antiCampTrigger) && boss.grounded && boss.hurtTimer <= 0 && boss.stunTimer <= 0) {
      boss.facing = player.x >= boss.x ? 1 : -1;
      boss.attackKind = null;
      boss.guarding = false;
      boss.vx = 0;
      const dist = Math.abs(player.x - boss.x);
      let atk = antiCampTrigger ? 'leap' : rb.nextAttack;
      if (antiCampTrigger) botMem.campTimer = 0;
      // Keep Roar Pulse sensible if player is very far away
      if (atk === 'roar' && dist > 165) {
        atk = rb.enraged ? 'leap' : 'stomp';
      }
      pickNextAttack(atk);
      if (atk === 'tail') {
        rb.pattern = 'tailWindup';
        rb.timer = rb.enraged ? 0.54 : 0.65;
        rb.tailHit = false;
        boss.flashTimer = 0.16;
        match.events.push({ kind: 'bossTelegraph', x: boss.x, y: boss.y - 20, attacker: boss.id, facing: boss.facing });
      } else if (atk === 'stomp') {
        rb.pattern = 'stompWindup';
        rb.timer = rb.enraged ? 0.54 : 0.65;
        boss.flashTimer = 0.16;
        match.events.push({ kind: 'bossTelegraph', x: boss.x, y: boss.y - 12, attacker: boss.id, facing: boss.facing });
      } else if (atk === 'roar') {
        rb.pattern = 'roarPulse';
        rb.timer = 0.52;
        rb.roarRingTimer = 0.44;
        rb.roarRingX = boss.x;
        rb.roarHit = false;
        match.shakeMag = Math.max(match.shakeMag, 6.8);
        match.events.push({ kind: 'dinoRoar', x: boss.x, y: boss.y - 24, attacker: boss.id });
      } else {
        rb.pattern = 'leapRise';
        rb.timer = 0.42;
        rb.targetX = Math.max(ARENA_LEFT + 38, Math.min(ARENA_RIGHT - 38, player.x));
        boss.vy = player.y < FLOOR_Y - 48 ? -480 : -445;
        boss.grounded = false;
        boss.onPlatform = false;
        boss.squashX = 0.72;
        boss.squashY = 1.32;
        match.events.push({ kind: 'bossTelegraph', x: boss.x, y: boss.y - 28, attacker: boss.id, facing: boss.facing });
      }
    }
    return;
  }

  // Pattern 1: Telegraphed Tail Sweep (crouch/glint -> wide low sweep, jump to dodge!)
  if (rb.pattern === 'tailWindup') {
    rb.timer -= dt;
    boss.vx *= 0.78;
    boss.squashX = 1.24;
    boss.squashY = 0.76;
    boss.flashTimer = 0.08;
    updateFighterPhysics(boss, player, EMPTY_INPUT, dt, false, match.events);
    if (rb.timer <= 0) {
      rb.pattern = 'tailSweep';
      rb.timer = 0.32;
      rb.tailHit = false;
      boss.pose = 'attack';
      boss.squashX = 1.3;
      boss.squashY = 0.8;
      match.shakeMag = Math.max(match.shakeMag, 5.5);
      match.events.push({ kind: 'lunge', x: boss.x, y: boss.y - 12, attacker: boss.id, facing: boss.facing });
    }
    return;
  }

  if (rb.pattern === 'tailSweep') {
    rb.timer -= dt;
    boss.vx = boss.facing * 95;
    updateFighterPhysics(boss, player, EMPTY_INPUT, dt, false, match.events);
    const inRangeX = Math.abs(player.x - boss.x) <= 108;
    const isLow = player.y >= boss.y - 32;
    if (!rb.tailHit && inRangeX && isLow && player.hp > 0 && player.invulnTimer <= 0) {
      rb.tailHit = true;
      const dir: 1 | -1 = player.x >= boss.x ? 1 : -1;
      const tailFrontal =
        (boss.x >= player.x && player.facing === 1) ||
        (boss.x < player.x && player.facing === -1);
      if (
        tailFrontal &&
        player.autoBlockReady &&
        player.parryWindowTimer > 0 &&
        player.stunTimer <= 0 &&
        player.guardCooldown <= 0
      ) {
        const pHeal = Math.min(12, player.maxHp - player.hp);
        if (pHeal > 0) player.hp = Math.min(player.maxHp, player.hp + pHeal);
        player.guardMeter = Math.min(player.maxGuard, player.guardMeter + 24);
        player.guardVisualTimer = 0.18;
        player.guarding = true;
        player.flashTimer = 0.15;
        addRage(player, 24, match.events);
        match.hitstopTimer = Math.max(match.hitstopTimer, 0.08);
        match.events.push({ kind: 'parry', x: player.x, y: player.y - 14, attacker: boss.id, defender: player.id, amount: pHeal > 0 ? pHeal : undefined });
      } else if (
        tailFrontal &&
        player.autoBlockReady &&
        player.stunTimer <= 0 &&
        player.guardCooldown <= 0 &&
        player.guardMeter > 0
      ) {
        const dmg = rb.enraged ? 14 : 12;
        const chip = Math.max(1, Math.round(dmg * 0.2));
        player.hp = Math.max(1, player.hp - chip);
        player.guardMeter = Math.max(0, player.guardMeter - 14);
        player.vx = dir * 135;
        player.hurtTimer = 0;
        player.stunTimer = 0;
        player.guardVisualTimer = 0.18;
        player.guarding = true;
        match.events.push({ kind: 'block', x: player.x, y: player.y - 14, attacker: boss.id, defender: player.id, amount: chip });
      } else {
        const dmg = rb.enraged ? 14 : 12;
        player.hp = Math.max(0, player.hp - dmg);
        player.attackKind = null;
        player.guarding = false;
        player.autoBlockReady = false;
        player.guardVisualTimer = 0;
        player.hurtTimer = 0.34;
        player.invulnTimer = 0.45;
        player.vx = dir * 225;
        player.vy = -195;
        player.grounded = false;
        player.onPlatform = false;
        addRage(player, 22, match.events);
        match.hitstopTimer = Math.max(match.hitstopTimer, 0.075);
        match.shakeMag = Math.max(match.shakeMag, 8.2);
        match.events.push({ kind: 'heavyHit', x: player.x, y: player.y - 12, attacker: boss.id, defender: player.id, amount: dmg, facing: dir });
      }
    }
    if (rb.timer <= 0) {
      rb.pattern = 'idle';
      rb.cooldown = rb.enraged ? 1.18 + Math.random() * 0.3 : 1.6 + Math.random() * 0.4;
      boss.pose = 'idle';
    }
    return;
  }

  // Pattern 2: Ground Stomp (raises foot -> slams sending low ground shockwave)
  if (rb.pattern === 'stompWindup') {
    rb.timer -= dt;
    boss.vx = 0;
    boss.squashX = 0.84;
    boss.squashY = 1.18;
    boss.flashTimer = 0.08;
    updateFighterPhysics(boss, player, EMPTY_INPUT, dt, false, match.events);
    if (rb.timer <= 0) {
      rb.pattern = 'stompSlam';
      rb.timer = 0.28;
      rb.shockwaveTimer = rb.enraged ? 0.44 : 0.42;
      rb.shockwaveX = boss.x;
      rb.shockwaveHit = false;
      boss.squashX = 1.42;
      boss.squashY = 0.68;
      match.shakeMag = Math.max(match.shakeMag, 9.6);
      match.events.push({ kind: 'bossSlam', x: boss.x, y: FLOOR_Y - 6, attacker: boss.id });
      match.events.push({ kind: 'rexStep', x: boss.x, y: FLOOR_Y, attacker: boss.id });
      breakPropsNearSlam(match, boss.x, FLOOR_Y, 145);
    }
    return;
  }

  if (rb.pattern === 'stompSlam') {
    rb.timer -= dt;
    updateFighterPhysics(boss, player, EMPTY_INPUT, dt, false, match.events);
    if (rb.timer <= 0) {
      rb.pattern = 'idle';
      rb.cooldown = rb.enraged ? 1.2 + Math.random() * 0.32 : 1.65 + Math.random() * 0.4;
      boss.pose = 'idle';
    }
    return;
  }

  // Pattern 3: Roar Pulse
  if (rb.pattern === 'roarPulse') {
    rb.timer -= dt;
    boss.vx = 0;
    boss.pose = 'victory';
    updateFighterPhysics(boss, player, EMPTY_INPUT, dt, false, match.events);
    if (rb.timer <= 0) {
      rb.pattern = 'idle';
      rb.cooldown = rb.enraged ? 1.15 + Math.random() * 0.3 : 1.55 + Math.random() * 0.38;
      boss.pose = 'idle';
    }
    return;
  }

  // Phase 2 Signature Pattern: Leaping Slam -> 1.2s vulnerable punish recovery!
  if (rb.pattern === 'leapRise') {
    rb.timer -= dt;
    const dx = rb.targetX - boss.x;
    boss.vx = Math.max(-200, Math.min(200, dx * 2.4));
    updateFighterPhysics(boss, player, EMPTY_INPUT, dt, false, match.events);
    if (rb.timer <= 0 || boss.vy >= -20) {
      rb.pattern = 'leapPause';
      rb.timer = 0.54;
      rb.targetX = Math.max(ARENA_LEFT + 34, Math.min(ARENA_RIGHT - 34, player.x));
      boss.vx = 0;
      boss.vy = 0;
      boss.flashTimer = 0.16;
      boss.facing = player.x >= boss.x ? 1 : -1;
      match.events.push({ kind: 'bossTelegraph', x: boss.x, y: boss.y - 36, attacker: boss.id, facing: boss.facing });
    }
    return;
  }

  if (rb.pattern === 'leapPause') {
    rb.timer -= dt;
    boss.vx = 0;
    boss.vy = 0;
    boss.pose = 'jump';
    boss.flashTimer = 0.08;
    if (rb.timer <= 0) {
      rb.pattern = 'leapSlam';
      rb.timer = 1.1;
      boss.attackKind = 'heavy';
      boss.attackTimer = 0.14;
      boss.attackDuration = 0.65;
      boss.attackHasHit = false;
      boss.attackClashed = false;
      boss.vy = 560;
      boss.onPlatform = false;
      boss.dropThroughTimer = 0.55;
      boss.squashX = 0.72;
      boss.squashY = 1.35;
    }
    return;
  }

  if (rb.pattern === 'leapSlam') {
    rb.timer -= dt;
    const dx = rb.targetX - boss.x;
    boss.vx = Math.max(-220, Math.min(220, dx * 4.4));
    boss.vy = Math.max(boss.vy, 540);
    boss.dropThroughTimer = 0.2;
    updateFighterPhysics(boss, player, EMPTY_INPUT, dt, false, match.events);
    if (boss.grounded || boss.y >= FLOOR_Y - 1 || rb.timer <= 0) {
      boss.y = FLOOR_Y;
      boss.grounded = true;
      boss.vy = 0;
      boss.vx = 0;
      boss.attackKind = null;
      boss.squashX = 1.46;
      boss.squashY = 0.65;
      match.shakeMag = Math.max(match.shakeMag, 11.5);
      rb.shockwaveTimer = 0.44;
      rb.shockwaveX = boss.x;
      rb.shockwaveHit = false;
      rb.pattern = 'vulnerableRecover';
      rb.timer = rb.enraged ? 1.15 : 1.32;
      rb.cooldown = rb.enraged ? 1.35 + Math.random() * 0.35 : 1.5 + Math.random() * 0.38;
      match.events.push({ kind: 'bossSlam', x: boss.x, y: FLOOR_Y - 6, attacker: boss.id });
      match.events.push({ kind: 'rexStep', x: boss.x, y: FLOOR_Y, attacker: boss.id });
      breakPropsNearSlam(match, boss.x, FLOOR_Y, 165);
    }
    return;
  }

  // Vulnerable stunned recovery (~1.22s steam/spark punish cue!)
  if (rb.pattern === 'vulnerableRecover') {
    rb.timer -= dt;
    boss.guarding = false;
    boss.attackKind = null;
    if (boss.hurtTimer <= 0) boss.pose = 'stun';
    updateFighterPhysics(boss, player, EMPTY_INPUT, dt, false, match.events);
    if (rb.timer <= 0) {
      rb.pattern = 'idle';
      boss.pose = 'idle';
    }
  }
}

export function stepCoopExtremeMatch(
  match: MatchState,
  input0: PlayerInput,
  input1: PlayerInput,
  botMem1: BotMemory,
  botMem2: BotMemory,
  rawDt: number,
): CombatEvent[] {
  const dt = Math.min(Math.max(rawDt, 0), 0.05);
  match.tick += 1;
  match.events = [];

  if (match.clashFlashTimer > 0) match.clashFlashTimer = Math.max(0, match.clashFlashTimer - dt);
  if (match.shakeMag > 0) {
    match.shakeMag = Math.max(0, match.shakeMag - dt * 28);
    match.shakeX = (Math.random() * 2 - 1) * match.shakeMag;
    match.shakeY = (Math.random() * 2 - 1) * match.shakeMag;
  } else {
    match.shakeX = 0;
    match.shakeY = 0;
  }

  if (match.hitstopTimer > 0) {
    match.hitstopTimer = Math.max(0, match.hitstopTimer - dt);
    return match.events;
  }

  const p0 = match.fighters[0];
  const p1 = match.fighters[1];
  const players = [p0, p1];
  const enemies = match.extraEnemies ?? [];
  const livingEnemies = enemies.filter((e) => e.hp > 0);
  const livingPlayers = players.filter((p) => p.hp > 0);
  const fallbackEnemy = livingEnemies[0] ?? enemies[0] ?? p1;

  if (match.roundPhase === 'INTRO') {
    match.phaseTimer -= dt;
    updateFighterPhysics(p0, fallbackEnemy, EMPTY_INPUT, dt, false, match.events);
    updateFighterPhysics(p1, fallbackEnemy, EMPTY_INPUT, dt, false, match.events);
    for (const en of enemies) {
      updateFighterPhysics(en, p0, EMPTY_INPUT, dt, false, match.events);
    }
    updateMatchCamera(match, dt, false);
    if (match.phaseTimer <= 0) {
      match.roundPhase = 'FIGHT';
    }
    return match.events;
  }

  if (match.roundPhase === 'KO' || match.roundPhase === 'MATCH_END') {
    const slowDt = match.roundPhase === 'KO' ? tickKoFinaleSlowMo(match, dt) : dt;
    if (match.roundPhase === 'KO') {
      match.phaseTimer -= dt;
      if (match.phaseTimer <= 0) {
        match.roundPhase = 'MATCH_END';
        if (match.matchWinner === 0) {
          if (p0.hp > 0) p0.pose = 'victory';
          if (p1.hp > 0) p1.pose = 'victory';
        }
        match.events.push({
          kind: 'matchWin',
          x: WORLD_W * 0.5,
          y: 150,
          attacker: match.matchWinner === 0 ? 0 : 1,
        });
      }
    }
    updateFighterPhysics(p0, fallbackEnemy, EMPTY_INPUT, slowDt, false, match.events);
    updateFighterPhysics(p1, fallbackEnemy, EMPTY_INPUT, slowDt, false, match.events);
    for (const en of enemies) {
      updateFighterPhysics(en, p0, EMPTY_INPUT, slowDt, false, match.events);
    }
    updateMatchCamera(match, dt, false);
    return match.events;
  }

  // Dramatic transition into Wave 2: KING REX boss (+ auto-revive downed teammate!)
  if ((match.gauntletTransition ?? 0) > 0) {
    match.gauntletTransition = Math.max(0, (match.gauntletTransition ?? 0) - dt);
    updateFighterPhysics(p0, fallbackEnemy, p0.hp > 0 ? input0 : EMPTY_INPUT, dt, p0.hp > 0, match.events);
    updateFighterPhysics(p1, fallbackEnemy, p1.hp > 0 ? input1 : EMPTY_INPUT, dt, p1.hp > 0, match.events);
    updateMatchCamera(match, dt, false);
    if (match.gauntletTransition <= 0 && match.gauntletStage === 1) {
      match.gauntletStage = 2;
      match.gauntletLabel = 'BOSS · KING REX';
      match.round = 2;
      const boss = createDinoBoss(580, WORLD_OFFSET + 490);
      boss.damageMult = 1.18;
      match.extraEnemies = [boss];
      for (const pl of players) {
        if (pl.hp <= 0) {
          pl.hp = 120;
          pl.trailHp = 120;
          pl.pose = 'idle';
        } else {
          pl.hp = Math.min(pl.maxHp, pl.hp + 80);
        }
        pl.guardMeter = pl.maxGuard;
      }
      match.matchTimer = 170;
      match.shakeMag = 10;
      match.events.push({ kind: 'dinoRoar', x: boss.x, y: boss.y - 30 });
    }
    return match.events;
  }

  // Active Co-op Fight
  match.matchTimer = Math.max(0, match.matchTimer - dt);

  const nearestFor = (pl: FighterState): FighterState =>
    [...livingEnemies].sort((a, b) => Math.abs(a.x - pl.x) - Math.abs(b.x - pl.x))[0] ?? fallbackEnemy;

  const nearestPlayerFor = (en: FighterState): FighterState =>
    [...livingPlayers].sort((a, b) => Math.abs(a.x - en.x) - Math.abs(b.x - en.x))[0] ?? p0;

  updateFighterPhysics(p0, nearestFor(p0), p0.hp > 0 ? input0 : EMPTY_INPUT, dt, p0.hp > 0, match.events);
  updateFighterPhysics(p1, nearestFor(p1), p1.hp > 0 ? input1 : EMPTY_INPUT, dt, p1.hp > 0, match.events);
  const coopCamX = updateMatchCamera(match, dt, false);
  if (p0.hp > 0) clampFighterToViewport(p0, coopCamX);
  if (p1.hp > 0) clampFighterToViewport(p1, coopCamX);

  // Enemies target whichever living player is closest
  const mems = [botMem1, botMem2];
  for (let idx = 0; idx < enemies.length; idx++) {
    const en = enemies[idx];
    const target = nearestPlayerFor(en);
    const isBoss = en.archetype === 'dino';
    const ai = en.hp > 0 ? computeBotInput(en, target, mems[idx % 2], dt, isBoss ? 0.78 : 0.68) : EMPTY_INPUT;
    updateFighterPhysics(en, target, ai, dt, en.hp > 0, match.events);
  }

  // Soft ground separation (no friendly-fire lockouts!)
  if (p0.hp > 0 && p1.hp > 0) separateFighters(p0, p1);
  for (const en of livingEnemies) {
    for (const pl of livingPlayers) {
      separateFighters(pl, en);
    }
  }
  if (livingEnemies.length >= 2) {
    separateFighters(livingEnemies[0], livingEnemies[1]);
  }

  // Players vs Enemies hit/clash resolution (ZERO friendly fire between P1 and P2!)
  for (const pl of livingPlayers) {
    const boxP = getAttackHitbox(pl);
    const clashBoxP = getClashHitbox(pl);
    const hurtP = getHurtbox(pl);
    for (const en of livingEnemies) {
      const boxE = getAttackHitbox(en);
      const clashBoxE = getClashHitbox(en);
      const hurtE = getHurtbox(en);
      if (
        clashBoxP &&
        clashBoxE &&
        (boxesOverlap(clashBoxP, clashBoxE) ||
          (boxesOverlap(clashBoxP, hurtE) && boxesOverlap(clashBoxE, hurtP)))
      ) {
        const cx = (pl.x + en.x) * 0.5;
        const cy = Math.min(pl.y, en.y) - 22;
        resolveSwordClash(match, pl, en, cx, cy, true);
      } else {
        if (boxP && !pl.attackClashed && !pl.attackHasHit && boxesOverlap(boxP, hurtE)) {
          const hitX = (Math.max(boxP.x, hurtE.x) + Math.min(boxP.x + boxP.w, hurtE.x + hurtE.w)) * 0.5;
          const hitY = (Math.max(boxP.y, hurtE.y) + Math.min(boxP.y + boxP.h, hurtE.y + hurtE.h)) * 0.5;
          resolveHit(match, pl, en, hitX, hitY);
          // Allow cleaving through multiple enemies in one swing
          if (livingEnemies.length > 1 || isSpecialArt(pl.attackKind)) pl.attackHasHit = false;
        }
        if (boxE && !en.attackClashed && !en.attackHasHit && boxesOverlap(boxE, hurtP)) {
          const hitX = (Math.max(boxE.x, hurtP.x) + Math.min(boxE.x + boxE.w, hurtP.x + hurtP.w)) * 0.5;
          const hitY = (Math.max(boxE.y, hurtP.y) + Math.min(boxE.y + boxE.h, hurtP.y + hurtP.h)) * 0.5;
          resolveHit(match, en, pl, hitX, hitY);
          // Allow Dino boss chomp/stomp to cleave if both players stand right next to him
          if (en.archetype === 'dino' && livingPlayers.length > 1) en.attackHasHit = false;
        }
      }
    }
  }

  // Birds & Power-ups (both players can bounce/claim them!)
  updateWorldInteractables(match, dt, getAttackHitbox(p0), getAttackHitbox(p1), false);

  // Team loss only if BOTH players are KO'd or timer runs out
  if ((p0.hp <= 0 && p1.hp <= 0) || match.matchTimer <= 0) {
    const isHitKo = p0.hp <= 0 && p1.hp <= 0;
    match.roundPhase = 'KO';
    match.phaseTimer = isHitKo ? 1.85 : 1.45;
    match.koFinaleTimer = isHitKo ? 0.5 : 0;
    match.hitstopTimer = isHitKo ? 0.04 : 0.08;
    match.shakeMag = 10;
    match.roundWinner = 1;
    match.matchWinner = 1;
    match.events.push({ kind: 'ko', x: p0.x, y: p0.y - 20, attacker: 1 });
    return match.events;
  }

  const remaining = enemies.filter((e) => e.hp > 0);
  if (remaining.length === 0) {
    if (match.gauntletStage === 1) {
      match.gauntletTransition = 1.75;
      match.gauntletLabel = 'INCOMING: KING REX!';
      match.events.push({ kind: 'memeBonk', x: WORLD_W * 0.5, y: 180 });
    } else {
      match.roundPhase = 'KO';
      match.phaseTimer = 1.95;
      match.koFinaleTimer = 0.5;
      match.hitstopTimer = 0.04;
      match.shakeMag = 11;
      match.roundWinner = 0;
      match.matchWinner = 0;
      p0.roundsWon = 1;
      p1.roundsWon = 1;
      const deadBoss = enemies[0] ?? p1;
      match.events.push({ kind: 'ko', x: deadBoss.x, y: deadBoss.y - 28, attacker: 0 });
    }
  }

  return match.events;
}

function applyPowerUp(f: FighterState, type: PowerUpType, events: CombatEvent[]): void {
  switch (type) {
    case 'heal':
      f.hp = Math.min(f.maxHp, f.hp + 50);
      break;
    case 'power':
      f.powerTimer = 7.0;
      break;
    case 'speed':
      f.speedTimer = 7.0;
      break;
    case 'shield':
      f.shieldActive = true;
      f.guardMeter = f.maxGuard;
      break;
    case 'rage':
      f.rageElement = 'fire';
      addRage(f, 45, events);
      break;
    case 'water':
      f.rageElement = 'water';
      addRage(f, 45, events);
      break;
  }
  f.flashTimer = 0.1;
  f.squashX = 1.18;
  f.squashY = 0.86;
}

// Bot AI used for Solo Duel sparring, Story waves, and the animated Title Screen demo
export interface BotMemory {
  timer: number;
  jumpCd: number;
  actCd: number;
  guardTimer: number;
  strafeDir: number;
  pauseTimer?: number;
  spamReactCd?: number;
  campTimer?: number;
}

export interface BotAiOptions {
  act?: 1 | 2 | 3;
  waveIndex?: number;
  spammedKind?: AttackKind | null;
  spamRepeats?: number;
  flankSide?: -1 | 1;
  livingEnemyCount?: number;
}

export function createBotMemory(): BotMemory {
  return {
    timer: 0,
    jumpCd: 0.4,
    actCd: 0.35,
    guardTimer: 0,
    strafeDir: 1,
    pauseTimer: 0,
    spamReactCd: 0,
    campTimer: 0,
  };
}

export function computeBotInput(
  self: FighterState,
  enemy: FighterState,
  mem: BotMemory,
  dt: number,
  aggression = 0.62,
  attackCooldownMult = 1.0,
  opts?: BotAiOptions,
): PlayerInput {
  mem.timer += dt;
  mem.jumpCd = Math.max(0, mem.jumpCd - dt);
  mem.actCd = Math.max(0, mem.actCd - dt);
  mem.guardTimer = Math.max(0, mem.guardTimer - dt);
  mem.pauseTimer = Math.max(0, (mem.pauseTimer ?? 0) - dt);
  mem.spamReactCd = Math.max(0, (mem.spamReactCd ?? 0) - dt);

  const inp: PlayerInput = { ...EMPTY_INPUT };
  const dx = enemy.x - self.x;
  const dist = Math.abs(dx);
  const dy = enemy.y - self.y;
  const dirToEnemy: 1 | -1 = dx >= 0 ? 1 : -1;

  const act = opts?.act ?? 2;
  const waveIdx = opts?.waveIndex ?? 0;
  const spammedKind = opts?.spammedKind ?? null;
  const spamRepeats = opts?.spamRepeats ?? 0;

  const enemyAttacking = enemy.attackKind !== null && getAttackPhase(enemy) !== 'recovery';
  const enemyWhiffedHeavy =
    enemy.attackKind === 'heavy' && getAttackPhase(enemy) === 'recovery' && !enemy.attackHasHit;

  // Act-scaled tactical responsiveness
  const guardChance = act === 1 ? 0.14 : act === 2 ? 0.24 : 0.34;
  const whiffPunishChance = act === 1 ? 0.38 : act === 2 ? 0.66 : 0.88;
  const antiSpamChance =
    waveIdx >= 1 || act >= 2
      ? (act >= 3 ? 0.54 : 0.44) + (spamRepeats >= 3 ? 0.08 : 0)
      : 0.18;

  // Anti-Spam Adaptation for Normal Enemies (Wave 2+ / Act II-III)
  if (
    spammedKind !== null &&
    enemyAttacking &&
    enemy.attackKind === spammedKind &&
    dist < 96 &&
    Math.abs(dy) < 54 &&
    (mem.spamReactCd ?? 0) <= 0
  ) {
    mem.spamReactCd = 0.55;
    if (Math.random() < antiSpamChance) {
      if (spammedKind === 'heavy') {
        // Heavy breaks guard — evade with back-dash or jump over & punish!
        if (self.dashCooldown <= 0 && self.guardMeter >= self.maxGuard / 3 && Math.random() < 0.58) {
          if (dirToEnemy === 1) inp.left = true;
          else inp.right = true;
          inp.lunge = true;
          mem.actCd = 0.16;
          return inp;
        } else if (mem.jumpCd <= 0) {
          inp.up = true;
          if (dirToEnemy === 1) inp.right = true;
          else inp.left = true;
          mem.jumpCd = 0.6;
          mem.actCd = 0.14;
          return inp;
        }
      } else {
        const roll = Math.random();
        if (roll < 0.42) {
          mem.guardTimer = 0.32;
        } else if (roll < 0.74 && self.dashCooldown <= 0 && self.guardMeter >= self.maxGuard / 3) {
          if (dirToEnemy === 1) inp.left = true;
          else inp.right = true;
          inp.lunge = true;
          mem.actCd = 0.18;
          return inp;
        } else if (mem.jumpCd <= 0) {
          inp.up = true;
          if (dirToEnemy === 1) inp.right = true;
          else inp.left = true;
          mem.jumpCd = 0.55;
          mem.actCd = 0.12;
          return inp;
        }
      }
    }
  }

  // Punish whiffed Heavy Strikes eagerly in Act II-III
  if (enemyWhiffedHeavy && dist < 118 && Math.abs(dy) < 48 && Math.random() < whiffPunishChance) {
    mem.pauseTimer = 0;
    mem.guardTimer = 0;
    if (dist > 54 && self.dashCooldown <= 0 && self.guardMeter >= self.maxGuard / 3) {
      if (dirToEnemy === 1) inp.right = true;
      else inp.left = true;
      inp.lunge = true;
      mem.actCd = 0.25 * attackCooldownMult;
      return inp;
    }
    mem.actCd = Math.min(mem.actCd, 0.04);
  }

  // Defensive hold-back block or back-dash when opponent winds up near us
  if (enemyAttacking && dist < 76 && Math.abs(dy) < 52 && mem.guardTimer <= 0) {
    if (enemy.attackKind === 'heavy' && act >= 2 && dist < 64 && self.dashCooldown <= 0 && self.guardMeter >= self.maxGuard / 3 && Math.random() < 0.24 * aggression) {
      if (dirToEnemy === 1) inp.left = true;
      else inp.right = true;
      inp.lunge = true;
      return inp;
    }
    if (enemy.attackKind !== 'heavy' && Math.random() < aggression * guardChance) {
      mem.guardTimer = 0.24 + Math.random() * 0.14;
    }
  }

  if (mem.guardTimer > 0) {
    if (dirToEnemy === 1) inp.left = true;
    else inp.right = true;
    return inp;
  }

  // Occasional mid-range spacing pause so bots don't blindly sprint into blades
  if (!enemyAttacking && !enemyWhiffedHeavy && dist >= 54 && dist <= 96 && (mem.pauseTimer ?? 0) <= 0) {
    if (Math.random() < dt * (act === 1 ? 0.55 : 0.42)) {
      mem.pauseTimer = 0.2 + Math.random() * 0.22;
    }
  }

  // Flank behind the player when 2+ enemies are alive
  const flankSide = opts?.flankSide;
  const onWrongFlank =
    flankSide !== undefined &&
    ((flankSide === 1 && self.x < enemy.x + 14) || (flankSide === -1 && self.x > enemy.x - 14));

  // Movement & vertical positioning (avoid walking blindly into active sword swings)
  const avoidSwingStepIn = enemyAttacking && dist > 48 && dist < 88 && Math.abs(dy) < 48;
  if (onWrongFlank && !self.attackKind && !enemyAttacking) {
    const flankTargetX = Math.max(ARENA_LEFT + 28, Math.min(ARENA_RIGHT - 28, enemy.x + flankSide * 48));
    if (flankTargetX > self.x + 4) inp.right = true;
    else if (flankTargetX < self.x - 4) inp.left = true;
    // Dash through or jump over to get behind player cleanly
    if (dist < 92 && Math.abs(dy) < 38) {
      if (act >= 2 && self.dashCooldown <= 0 && self.guardMeter >= self.maxGuard / 3 && Math.random() < 0.08) {
        inp.lunge = true;
        return inp;
      }
      if (mem.jumpCd <= 0 && Math.random() < 0.1) {
        inp.up = true;
        mem.jumpCd = 0.7;
      }
    }
  } else if (avoidSwingStepIn) {
    // Pause outside active swing arc or step slightly back
    if (dist < 58 && Math.random() < 0.35) {
      if (dirToEnemy === 1) inp.left = true;
      else inp.right = true;
    }
  } else if ((mem.pauseTimer ?? 0) <= 0 || enemyWhiffedHeavy) {
    if (dist > 44) {
      if (dirToEnemy === 1) inp.right = true;
      else inp.left = true;
    } else if (dist < 22 && Math.random() < 0.05) {
      if (dirToEnemy === 1) inp.left = true;
      else inp.right = true;
    }
  }

  // Double jump to reach elevated opponent or perform dramatic aerial duels
  if (mem.jumpCd <= 0) {
    const enemyHigh = dy < -42 && dist < 130;
    const randomHop = dist < 110 && Math.random() < 0.012 * aggression;
    const doubleJumpFollow =
      self.bossId !== 'shadow_shogun' &&
      !self.grounded &&
      self.jumpsLeft > 0 &&
      dy < -20 &&
      self.vy > -40;
    if (enemyHigh || randomHop || doubleJumpFollow) {
      inp.up = true;
      mem.jumpCd = doubleJumpFollow ? 0.45 : 0.72 + Math.random() * 0.65;
    }
  }

  // Drop down from platform if enemy is below
  if (self.onPlatform && dy > 44 && Math.random() < 0.04) {
    inp.down = true;
  }

  // Attack choices
  if (mem.actCd <= 0 && !self.attackKind) {
    if (dist < 56 && Math.abs(dy) < 38) {
      const roll = Math.random();
      if (dy < -16) {
        inp.upSlash = true;
        mem.actCd = 0.45 * attackCooldownMult;
      } else if (roll < 0.52) {
        inp.slash = true;
        mem.actCd = (0.26 + Math.random() * 0.2) * attackCooldownMult;
      } else if (roll < 0.78) {
        inp.heavy = true;
        mem.actCd = (0.58 + Math.random() * 0.25) * attackCooldownMult;
      } else {
        inp.upSlash = true;
        mem.actCd = (0.46 + Math.random() * 0.22) * attackCooldownMult;
      }
    } else if (
      dist >= 62 &&
      dist < 126 &&
      Math.abs(dy) < 28 &&
      !enemyAttacking &&
      self.dashCooldown <= 0 &&
      Math.random() < 0.038 * aggression
    ) {
      inp.lunge = true;
      mem.actCd = (0.55 + Math.random() * 0.28) * attackCooldownMult;
    }
  }

  // Keep demo/solo lively even near edges
  if (self.x < ARENA_LEFT + 28 && !enemyAttacking) {
    inp.right = true;
    inp.left = false;
  } else if (self.x > ARENA_RIGHT - 28 && !enemyAttacking) {
    inp.left = true;
    inp.right = false;
  }

  return inp;
}

function serializeFighter(f: FighterState): SerializedFighter {
  return {
    id: f.id,
    name: f.name,
    x: Math.round(f.x * 10) / 10,
    y: Math.round(f.y * 10) / 10,
    vx: Math.round(f.vx * 10) / 10,
    vy: Math.round(f.vy * 10) / 10,
    facing: f.facing,
    hp: f.hp,
    maxHp: f.maxHp,
    trailHp: Math.round(f.trailHp * 10) / 10,
    guardMeter: Math.round(f.guardMeter * 10) / 10,
    grounded: f.grounded,
    jumpsLeft: f.jumpsLeft,
    doubleJumpSpin: Math.round(f.doubleJumpSpin * 100) / 100,
    squashX: Math.round(f.squashX * 100) / 100,
    squashY: Math.round(f.squashY * 100) / 100,
    pose: f.pose,
    animTime: Math.round(f.animTime * 100) / 100,
    attackKind: f.attackKind,
    attackTimer: Math.round(f.attackTimer * 1000) / 1000,
    attackDuration: f.attackDuration,
    comboStep: f.comboStep,
    comboCount: f.comboCount,
    guarding: f.guarding,
    autoBlockReady: Boolean(f.autoBlockReady),
    parryWindowTimer: Math.round(f.parryWindowTimer * 1000) / 1000,
    hurtTimer: Math.round(f.hurtTimer * 1000) / 1000,
    stunTimer: Math.round(f.stunTimer * 1000) / 1000,
    flashTimer: Math.round(f.flashTimer * 1000) / 1000,
    roundsWon: f.roundsWon,
    dashTimer: Math.round((f.dashTimer ?? 0) * 1000) / 1000,
    staminaFlashTimer: Math.round((f.staminaFlashTimer ?? 0) * 1000) / 1000,
    powerTimer: Math.round(f.powerTimer * 10) / 10,
    speedTimer: Math.round(f.speedTimer * 10) / 10,
    shieldActive: f.shieldActive,
    rage: Math.round(f.rage),
    maxRage: f.maxRage,
    rageElement: f.rageElement,
    rageActiveTimer: Math.round(f.rageActiveTimer * 100) / 100,
    archetype: f.archetype,
    characterId: f.characterId,
  };
}

export function serializeSnapshot(match: MatchState): SerializedSnapshot {
  return {
    tick: match.tick,
    round: match.round,
    roundsToWin: match.roundsToWin,
    roundPhase: match.roundPhase,
    phaseTimer: Math.round(match.phaseTimer * 100) / 100,
    matchTimer: Math.round(match.matchTimer * 10) / 10,
    hitstopTimer: match.hitstopTimer,
    shakeMag: match.shakeMag,
    clashFlashTimer: match.clashFlashTimer,
    clashPoint: match.clashPoint,
    roundWinner: match.roundWinner,
    matchWinner: match.matchWinner,
    coopMode: match.coopMode,
    gauntletStage: match.gauntletStage,
    gauntletLabel: match.gauntletLabel,
    gauntletTransition: match.gauntletTransition,
    fighters: [serializeFighter(match.fighters[0]), serializeFighter(match.fighters[1])],
    extraEnemies: match.extraEnemies ? match.extraEnemies.map(serializeFighter) : undefined,
    birds: match.birds.map((b) => ({
      ...b,
      x: Math.round(b.x * 10) / 10,
      y: Math.round(b.y * 10) / 10,
      wingPhase: Math.round(b.wingPhase * 100) / 100,
      bounceAnim: Math.round(b.bounceAnim * 100) / 100,
    })),
    slimes: match.slimes.map((sl) => ({
      ...sl,
      x: Math.round(sl.x * 10) / 10,
      emergeProgress: Math.round(sl.emergeProgress * 100) / 100,
      hopPhase: Math.round(sl.hopPhase * 100) / 100,
      squashAnim: Math.round(sl.squashAnim * 100) / 100,
    })),
    powerBlocks: match.powerBlocks.map((pb) => ({
      ...pb,
      y: Math.round(pb.y * 10) / 10,
      life: Math.round(pb.life * 10) / 10,
      bobPhase: Math.round(pb.bobPhase * 100) / 100,
    })),
  };
}

function applyFighterSnap(df: FighterState, sf: SerializedFighter): void {
  df.name = sf.name;
  df.x = sf.x;
  df.y = sf.y;
  df.vx = sf.vx;
  df.vy = sf.vy;
  df.facing = sf.facing;
  df.hp = sf.hp;
  if (sf.maxHp !== undefined) df.maxHp = sf.maxHp;
  df.trailHp = sf.trailHp;
  df.guardMeter = sf.guardMeter;
  df.grounded = sf.grounded;
  df.jumpsLeft = sf.jumpsLeft;
  df.doubleJumpSpin = sf.doubleJumpSpin;
  df.squashX = sf.squashX;
  df.squashY = sf.squashY;
  df.pose = sf.pose;
  df.animTime = sf.animTime;
  df.attackKind = sf.attackKind;
  df.attackTimer = sf.attackTimer;
  df.attackDuration = sf.attackDuration;
  df.comboStep = sf.comboStep;
  df.comboCount = sf.comboCount;
  df.guarding = sf.guarding;
  df.autoBlockReady = Boolean(sf.autoBlockReady);
  df.parryWindowTimer = sf.parryWindowTimer;
  df.hurtTimer = sf.hurtTimer;
  df.stunTimer = sf.stunTimer;
  df.flashTimer = sf.flashTimer;
  df.roundsWon = sf.roundsWon;
  df.dashTimer = sf.dashTimer ?? 0;
  df.staminaFlashTimer = sf.staminaFlashTimer ?? 0;
  df.powerTimer = sf.powerTimer ?? 0;
  df.speedTimer = sf.speedTimer ?? 0;
  df.shieldActive = Boolean(sf.shieldActive);
  df.rage = sf.rage ?? 0;
  df.maxRage = sf.maxRage ?? 100;
  df.rageElement = sf.rageElement === 'water' ? 'water' : 'fire';
  df.rageActiveTimer = sf.rageActiveTimer ?? 0;
  if (sf.archetype !== undefined) df.archetype = sf.archetype;
  if (sf.characterId !== undefined) df.characterId = sf.characterId;
}

export function applySnapshot(match: MatchState, snap: SerializedSnapshot): void {
  match.tick = snap.tick;
  match.round = snap.round;
  match.roundsToWin = snap.roundsToWin;
  match.roundPhase = snap.roundPhase;
  match.phaseTimer = snap.phaseTimer;
  match.matchTimer = snap.matchTimer;
  match.hitstopTimer = snap.hitstopTimer;
  match.shakeMag = snap.shakeMag;
  match.clashFlashTimer = snap.clashFlashTimer;
  match.clashPoint = snap.clashPoint;
  match.roundWinner = snap.roundWinner;
  match.matchWinner = snap.matchWinner;
  match.coopMode = snap.coopMode;
  match.gauntletStage = snap.gauntletStage;
  match.gauntletLabel = snap.gauntletLabel;
  match.gauntletTransition = snap.gauntletTransition;
  match.birds = snap.birds ?? [];
  match.slimes = snap.slimes ?? [];
  match.powerBlocks = snap.powerBlocks ?? [];
  for (let i = 0; i < 2; i++) {
    applyFighterSnap(match.fighters[i], snap.fighters[i]);
  }
  if (snap.extraEnemies) {
    match.extraEnemies = snap.extraEnemies.map((se) => {
      const f = createFighter(se.id, se.name, se.roundsWon);
      applyFighterSnap(f, se);
      return f;
    });
  } else {
    match.extraEnemies = undefined;
  }
}

export function applyCharacterToFighter(f: FighterState, characterId: CharacterId): void {
  const cfg = CHARACTERS[characterId] ?? CHARACTERS.default;
  f.characterId = cfg.id;
  f.damageMult = cfg.stats.damageMult;
  f.speedMult = cfg.stats.moveSpeedMult;
  f.heavyMult = cfg.stats.heavyMult;
  f.lungeMult = cfg.stats.lungeMult;
  f.artChargeMult = cfg.stats.artChargeMult;
  f.defenseMult = cfg.stats.defenseMult;
  if (cfg.element === 'WATER') f.rageElement = 'water';
  else if (cfg.element === 'FIRE') f.rageElement = 'fire';
}

export function createOnlineMatchState(setup: OnlineMatchSetupPayload): MatchState {
  const m = createMatchState(setup.hostName, setup.guestName, 1, 0, 0);
  m.roundsToWin = setup.roundsToWin || ROUNDS_TO_WIN;
  m.arenaId = setup.arenaId;
  m.roundPhase = 'INTRO';
  m.phaseTimer = 3.1;
  m.breakableProps = undefined;
  m.propDrops = undefined;
  m.taikoDrums = undefined;
  applyCharacterToFighter(m.fighters[0], setup.hostCharacterId);
  applyCharacterToFighter(m.fighters[1], setup.guestCharacterId);
  return m;
}

export function resetOnlineRound(match: MatchState): void {
  const prev0 = match.fighters[0];
  const prev1 = match.fighters[1];
  const char0 = prev0.characterId ?? 'default';
  const char1 = prev1.characterId ?? 'default';
  match.round += 1;
  match.roundPhase = 'INTRO';
  match.phaseTimer = 2.1;
  match.matchTimer = ROUND_TIME;
  match.hitstopTimer = 0;
  match.shakeMag = 0;
  match.cameraX = WORLD_OFFSET;
  match.clashFlashTimer = 0;
  match.clashPoint = null;
  match.clashCooldownTimer = 0;
  match.koFinaleTimer = 0;
  match.roundWinner = null;
  match.fighters = [
    createFighter(0, prev0.name, prev0.roundsWon),
    createFighter(1, prev1.name, prev1.roundsWon),
  ];
  applyCharacterToFighter(match.fighters[0], char0);
  applyCharacterToFighter(match.fighters[1], char1);
  match.birds = [];
  match.slimes = [];
  match.powerBlocks = [];
  match.breakableProps = undefined;
  match.propDrops = undefined;
  match.taikoDrums = undefined;
  match.birdSpawnTimer = 2.4;
  match.slimeSpawnTimer = 4.5;
  match.powerSpawnTimer = 4.0;
  match.events.push({ kind: 'roundStart', x: WORLD_W * 0.5, y: 150 });
}

export function extractOnlinePlayerState(f: FighterState): OnlinePlayerStatePayload {
  return {
    slot: f.id,
    x: Math.round(f.x * 10) / 10,
    y: Math.round(f.y * 10) / 10,
    vx: Math.round(f.vx * 10) / 10,
    vy: Math.round(f.vy * 10) / 10,
    facing: f.facing,
    hp: Math.round(f.hp),
    stamina: Math.round(f.guardMeter * 10) / 10,
    artMeter: Math.round(f.rage * 10) / 10,
    state: {
      pose: f.pose,
      attackKind: f.attackKind,
      attackTimer: Math.round(f.attackTimer * 1000) / 1000,
      attackDuration: f.attackDuration,
      comboStep: f.comboStep,
      comboCount: f.comboCount,
      guarding: f.guarding,
      autoBlockReady: Boolean(f.autoBlockReady),
      parryWindowTimer: Math.round(f.parryWindowTimer * 1000) / 1000,
      hurtTimer: Math.round(f.hurtTimer * 1000) / 1000,
      stunTimer: Math.round(f.stunTimer * 1000) / 1000,
      flashTimer: Math.round(f.flashTimer * 1000) / 1000,
      dashTimer: Math.round((f.dashTimer ?? 0) * 1000) / 1000,
      doubleJumpSpin: Math.round(f.doubleJumpSpin * 100) / 100,
      shieldActive: f.shieldActive,
      powerTimer: Math.round(f.powerTimer * 10) / 10,
      speedTimer: Math.round(f.speedTimer * 10) / 10,
      rageElement: f.rageElement,
      rageActiveTimer: Math.round(f.rageActiveTimer * 100) / 100,
      wins: f.roundsWon,
    },
    ts: Date.now(),
  };
}

export interface RemoteTargetSnapshot {
  payload: OnlinePlayerStatePayload;
  receivedAtPerf: number;
}

export function interpolateOnlineRemoteFighter(
  remote: FighterState,
  target: RemoteTargetSnapshot | null,
  dt: number,
  nowPerf: number,
): void {
  remote.animTime += dt;
  if (remote.trailHp > remote.hp) {
    remote.trailHp = Math.max(remote.hp, remote.trailHp - Math.max(18, (remote.trailHp - remote.hp) * 2.8) * dt);
  } else {
    remote.trailHp = remote.hp;
  }
  remote.squashX += (1 - remote.squashX) * Math.min(1, dt * 15);
  remote.squashY += (1 - remote.squashY) * Math.min(1, dt * 15);

  if (!target) return;
  const p = target.payload;
  const ageSec = Math.min(0.12, Math.max(0, (nowPerf - target.receivedAtPerf) / 1000));
  const predX = Math.max(ARENA_LEFT, Math.min(ARENA_RIGHT, p.x + p.vx * ageSec * 0.65));
  const predY = Math.max(46, Math.min(FLOOR_Y, p.y + p.vy * ageSec * 0.45));

  const dist = Math.hypot(predX - remote.x, predY - remote.y);
  if (dist > 110) {
    remote.x = predX;
    remote.y = predY;
  } else {
    const alpha = Math.min(1, 1 - Math.exp(-20 * dt));
    remote.x += (predX - remote.x) * alpha;
    remote.y += (predY - remote.y) * alpha;
  }

  remote.vx = p.vx;
  remote.vy = p.vy;
  remote.facing = p.facing;
  remote.hp = p.hp;
  remote.guardMeter = p.stamina;
  remote.rage = p.artMeter;
  remote.grounded = remote.y >= FLOOR_Y - 1 || Math.abs(p.vy) < 4;

  const st = p.state;
  const prevAttack = remote.attackKind;
  remote.pose = st.pose;
  remote.attackKind = st.attackKind;
  remote.attackDuration = st.attackDuration;
  if (st.attackKind && prevAttack === st.attackKind) {
    remote.attackTimer = Math.min(st.attackDuration, remote.attackTimer + dt);
    if (Math.abs(remote.attackTimer - st.attackTimer) > 0.09) {
      remote.attackTimer = st.attackTimer;
    }
  } else {
    remote.attackTimer = st.attackTimer;
  }
  remote.comboStep = st.comboStep;
  remote.comboCount = st.comboCount;
  remote.guarding = st.guarding;
  remote.autoBlockReady = Boolean(st.autoBlockReady);
  remote.parryWindowTimer = st.parryWindowTimer;
  remote.hurtTimer = st.hurtTimer;
  remote.stunTimer = st.stunTimer;
  remote.flashTimer = st.flashTimer;
  remote.dashTimer = st.dashTimer;
  remote.doubleJumpSpin = st.doubleJumpSpin;
  remote.shieldActive = st.shieldActive;
  remote.powerTimer = st.powerTimer;
  remote.speedTimer = st.speedTimer;
  remote.rageElement = st.rageElement;
  remote.rageActiveTimer = st.rageActiveTimer;
}

export function extractOnlineRefereePayload(match: MatchState): OnlineRefereePayload {
  return {
    round: match.round,
    roundPhase: match.roundPhase,
    phaseTimer: Math.round(match.phaseTimer * 100) / 100,
    koFinaleTimer: match.koFinaleTimer ? Math.round(match.koFinaleTimer * 100) / 100 : 0,
    matchTimer: Math.round(match.matchTimer * 10) / 10,
    roundWinner: match.roundWinner,
    matchWinner: match.matchWinner,
    wins0: match.fighters[0].roundsWon,
    wins1: match.fighters[1].roundsWon,
    birds: match.birds.map((b) => ({
      ...b,
      x: Math.round(b.x * 10) / 10,
      y: Math.round(b.y * 10) / 10,
      wingPhase: Math.round(b.wingPhase * 100) / 100,
      bounceAnim: Math.round(b.bounceAnim * 100) / 100,
    })),
    slimes: match.slimes.map((sl) => ({
      ...sl,
      x: Math.round(sl.x * 10) / 10,
      emergeProgress: Math.round(sl.emergeProgress * 100) / 100,
      hopPhase: Math.round(sl.hopPhase * 100) / 100,
      squashAnim: Math.round(sl.squashAnim * 100) / 100,
    })),
    powerBlocks: match.powerBlocks.map((pb) => ({
      ...pb,
      y: Math.round(pb.y * 10) / 10,
      life: Math.round(pb.life * 10) / 10,
      bobPhase: Math.round(pb.bobPhase * 100) / 100,
    })),
  };
}

export function applyOnlineRefereePayload(
  match: MatchState,
  ref: OnlineRefereePayload,
): boolean {
  const prevPhase = match.roundPhase;
  const roundChanged = match.round !== ref.round;
  if (roundChanged) {
    const f0 = match.fighters[0];
    const f1 = match.fighters[1];
    const char0 = f0.characterId ?? 'default';
    const char1 = f1.characterId ?? 'default';
    match.fighters = [
      createFighter(0, f0.name, ref.wins0),
      createFighter(1, f1.name, ref.wins1),
    ];
    applyCharacterToFighter(match.fighters[0], char0);
    applyCharacterToFighter(match.fighters[1], char1);
    match.koFinaleTimer = 0;
    match.cameraX = WORLD_OFFSET;
    match.events.push({ kind: 'roundStart', x: WORLD_W * 0.5, y: 150 });
  }
  match.round = ref.round;
  match.roundPhase = ref.roundPhase;
  match.phaseTimer = ref.phaseTimer;
  if (prevPhase !== 'KO' && ref.roundPhase === 'KO') {
    match.koFinaleTimer = ref.koFinaleTimer ?? 0;
  } else if (ref.roundPhase !== 'KO') {
    match.koFinaleTimer = 0;
  }
  match.matchTimer = ref.matchTimer;
  match.roundWinner = ref.roundWinner;
  match.matchWinner = ref.matchWinner;
  match.fighters[0].roundsWon = ref.wins0;
  match.fighters[1].roundsWon = ref.wins1;
  match.birds = ref.birds ?? [];
  match.slimes = ref.slimes ?? [];
  match.powerBlocks = ref.powerBlocks ?? [];
  return roundChanged;
}

export function applyIncomingOnlineHit(
  match: MatchState,
  localSlot: 0 | 1,
  hit: OnlineCombatHitPayload,
): { events: CombatEvent[]; outgoingClash: OnlineCombatClashPayload | null } {
  const remoteSlot: 0 | 1 = localSlot === 0 ? 1 : 0;
  const localF = match.fighters[localSlot];
  const remoteF = match.fighters[remoteSlot];
  const prevLen = match.events.length;

  // Latency-safe Sword CLASH!: if local fighter is simultaneously slashing within melee range, clash instead of taking damage
  const localCanClash =
    localF.hp > 0 &&
    !isSpecialArt(hit.attackKind) &&
    localF.attackKind !== null &&
    !isSpecialArt(localF.attackKind) &&
    !localF.attackClashed &&
    !localF.attackHasHit &&
    getAttackPhase(localF) !== 'recovery' &&
    Math.abs(localF.x - remoteF.x) <= 88 &&
    Math.abs(localF.y - remoteF.y) <= 58;

  if (localCanClash) {
    if ((match.clashCooldownTimer ?? 0) <= 0) {
      match.clashCooldownTimer = 0.24;
      resolveSwordClash(match, localF, remoteF, hit.hitX, hit.hitY, false);
      return {
        events: match.events.slice(prevLen),
        outgoingClash: {
          fromSlot: localSlot,
          clashX: hit.hitX,
          clashY: hit.hitY,
        },
      };
    }
    return { events: [], outgoingClash: null };
  }

  const proxyAttacker: FighterState = {
    ...remoteF,
    facing: hit.facing,
    attackKind: hit.attackKind,
    comboStep: hit.comboStep,
    damageMult: hit.damageMult,
    heavyMult: hit.heavyMult,
    lungeMult: hit.lungeMult,
    powerTimer: hit.powerTimer,
  };

  resolveHit(match, proxyAttacker, localF, hit.hitX, hit.hitY);
  return { events: match.events.slice(prevLen), outgoingClash: null };
}

export function applyIncomingOnlineClash(
  match: MatchState,
  localSlot: 0 | 1,
  clash: OnlineCombatClashPayload,
): CombatEvent[] {
  if ((match.clashCooldownTimer ?? 0) > 0) return [];
  const remoteSlot: 0 | 1 = localSlot === 0 ? 1 : 0;
  const localF = match.fighters[localSlot];
  const remoteF = match.fighters[remoteSlot];
  const prevLen = match.events.length;
  match.clashCooldownTimer = 0.24;
  resolveSwordClash(match, localF, remoteF, clash.clashX, clash.clashY, false);
  return match.events.slice(prevLen);
}

export function stepOnlineMatch(
  match: MatchState,
  localSlot: 0 | 1,
  isHost: boolean,
  localInput: PlayerInput,
  remoteTarget: RemoteTargetSnapshot | null,
  rawDt: number,
  nowPerf: number,
): {
  events: CombatEvent[];
  outgoingHits: OnlineCombatHitPayload[];
  outgoingClash: OnlineCombatClashPayload | null;
  refereeDirty: boolean;
} {
  const dt = Math.min(Math.max(rawDt, 0), 0.05);
  match.tick += 1;
  match.events = [];
  const outgoingHits: OnlineCombatHitPayload[] = [];
  let outgoingClash: OnlineCombatClashPayload | null = null;
  let refereeDirty = false;

  if ((match.clashCooldownTimer ?? 0) > 0) {
    match.clashCooldownTimer = Math.max(0, (match.clashCooldownTimer ?? 0) - dt);
  }
  if (match.clashFlashTimer > 0) {
    match.clashFlashTimer = Math.max(0, match.clashFlashTimer - dt);
  }
  if (match.shakeMag > 0) {
    match.shakeMag = Math.max(0, match.shakeMag - dt * 28);
    match.shakeX = (Math.random() * 2 - 1) * match.shakeMag;
    match.shakeY = (Math.random() * 2 - 1) * match.shakeMag;
  } else {
    match.shakeX = 0;
    match.shakeY = 0;
  }

  if (match.hitstopTimer > 0) {
    match.hitstopTimer = Math.max(0, match.hitstopTimer - dt);
    return { events: match.events, outgoingHits, outgoingClash, refereeDirty };
  }

  const remoteSlot: 0 | 1 = localSlot === 0 ? 1 : 0;
  const localF = match.fighters[localSlot];
  const remoteF = match.fighters[remoteSlot];

  if (match.roundPhase === 'INTRO') {
    if (isHost) {
      match.phaseTimer -= dt;
      if (match.phaseTimer <= 0) {
        match.roundPhase = 'FIGHT';
        refereeDirty = true;
      }
    }
    updateFighterPhysics(localF, remoteF, EMPTY_INPUT, dt, false, match.events);
    interpolateOnlineRemoteFighter(remoteF, remoteTarget, dt, nowPerf);
    updateMatchCamera(match, dt, false);
    return { events: match.events, outgoingHits, outgoingClash, refereeDirty };
  }

  if (match.roundPhase === 'KO') {
    const slowDt = tickKoFinaleSlowMo(match, dt);
    updateFighterPhysics(localF, remoteF, EMPTY_INPUT, slowDt, false, match.events);
    interpolateOnlineRemoteFighter(remoteF, remoteTarget, slowDt, nowPerf);
    updateMatchCamera(match, dt, false);
    if (isHost) {
      match.phaseTimer -= dt;
      if (match.phaseTimer <= 0) {
        if (match.roundWinner === 0) match.fighters[0].roundsWon += 1;
        else if (match.roundWinner === 1) match.fighters[1].roundsWon += 1;

        if (
          match.fighters[0].roundsWon >= match.roundsToWin ||
          match.fighters[1].roundsWon >= match.roundsToWin
        ) {
          match.matchWinner =
            match.fighters[0].roundsWon >= match.roundsToWin ? 0 : 1;
          match.roundPhase = 'MATCH_END';
          match.phaseTimer = 999;
          match.fighters[match.matchWinner].pose = 'victory';
          match.events.push({
            kind: 'matchWin',
            x: WORLD_W * 0.5,
            y: 150,
            attacker: match.matchWinner,
          });
        } else {
          match.roundPhase = 'ROUND_END';
          match.phaseTimer = 1.6;
          if (match.roundWinner === 0) match.fighters[0].pose = 'victory';
          else if (match.roundWinner === 1) match.fighters[1].pose = 'victory';
        }
        refereeDirty = true;
      }
    }
    return { events: match.events, outgoingHits, outgoingClash, refereeDirty };
  }

  if (match.roundPhase === 'ROUND_END') {
    updateFighterPhysics(localF, remoteF, EMPTY_INPUT, dt, false, match.events);
    interpolateOnlineRemoteFighter(remoteF, remoteTarget, dt, nowPerf);
    updateMatchCamera(match, dt, false);
    if (isHost) {
      match.phaseTimer -= dt;
      if (match.phaseTimer <= 0) {
        resetOnlineRound(match);
        refereeDirty = true;
      }
    }
    return { events: match.events, outgoingHits, outgoingClash, refereeDirty };
  }

  if (match.roundPhase === 'MATCH_END') {
    updateFighterPhysics(localF, remoteF, EMPTY_INPUT, dt, false, match.events);
    interpolateOnlineRemoteFighter(remoteF, remoteTarget, dt, nowPerf);
    updateMatchCamera(match, dt, false);
    if (match.matchWinner === 0) match.fighters[0].pose = 'victory';
    if (match.matchWinner === 1) match.fighters[1].pose = 'victory';
    return { events: match.events, outgoingHits, outgoingClash, refereeDirty };
  }

  // Active FIGHT phase
  if (isHost) {
    match.matchTimer = Math.max(0, match.matchTimer - dt);
  }

  updateFighterPhysics(localF, remoteF, localInput, dt, true, match.events);
  interpolateOnlineRemoteFighter(remoteF, remoteTarget, dt, nowPerf);
  const onlineCamX = updateMatchCamera(match, dt, false);
  clampFighterToViewport(localF, onlineCamX);

  // Soft local-only body separation when neither fighter is dashing
  if ((localF.dashTimer ?? 0) <= 0 && (remoteF.dashTimer ?? 0) <= 0) {
    const dx = localF.x - remoteF.x;
    const dy = Math.abs(localF.y - remoteF.y);
    if (dy < 18 && Math.abs(dx) < 17) {
      const dir = dx >= 0 ? 1 : -1;
      localF.x = Math.max(
        ARENA_LEFT,
        Math.min(ARENA_RIGHT, localF.x + dir * (17 - Math.abs(dx)) * 0.5),
      );
    }
  }

  // Check sword-on-sword CLASH first before resolving hits!
  const localBox = getAttackHitbox(localF);
  const localClashBox = getClashHitbox(localF);
  const remoteClashBox = getClashHitbox(remoteF);
  const localHurt = getHurtbox(localF);
  const remoteHurt = getHurtbox(remoteF);

  if (
    (match.clashCooldownTimer ?? 0) <= 0 &&
    localClashBox &&
    remoteClashBox &&
    (boxesOverlap(localClashBox, remoteClashBox) ||
      (boxesOverlap(localClashBox, remoteHurt) && boxesOverlap(remoteClashBox, localHurt)))
  ) {
    const cx =
      (Math.max(localClashBox.x, remoteClashBox.x) +
        Math.min(localClashBox.x + localClashBox.w, remoteClashBox.x + remoteClashBox.w)) *
      0.5;
    const cy =
      (Math.max(localClashBox.y, remoteClashBox.y) +
        Math.min(localClashBox.y + localClashBox.h, remoteClashBox.y + remoteClashBox.h)) *
      0.5;
    const clashX = Number.isFinite(cx) ? cx : (localF.x + remoteF.x) * 0.5;
    const clashY = Number.isFinite(cy) ? cy : Math.min(localF.y, remoteF.y) - 22;

    match.clashCooldownTimer = 0.24;
    resolveSwordClash(match, localF, remoteF, clashX, clashY, false);
    outgoingClash = {
      fromSlot: localSlot,
      clashX,
      clashY,
    };
  } else if (
    localBox &&
    localF.attackKind &&
    !localF.attackHasHit &&
    !localF.attackClashed &&
    boxesOverlap(localBox, remoteHurt)
  ) {
    localF.attackHasHit = true;
    const hitX =
      (Math.max(localBox.x, remoteHurt.x) +
        Math.min(localBox.x + localBox.w, remoteHurt.x + remoteHurt.w)) *
      0.5;
    const hitY =
      (Math.max(localBox.y, remoteHurt.y) +
        Math.min(localBox.y + localBox.h, remoteHurt.y + remoteHurt.h)) *
      0.5;

    const spec = ATTACK_SPECS[localF.attackKind];
    if (!isSpecialArt(localF.attackKind)) {
      const isFinisher = localF.attackKind === 'slash' && localF.comboStep === 2;
      addRage(localF, localF.attackKind === 'heavy' || isFinisher ? 20 : 14, match.events);
      match.hitstopTimer = Math.max(match.hitstopTimer, spec.hitstop * 0.65);
      match.shakeMag = Math.max(match.shakeMag, localF.attackKind === 'heavy' ? 5.5 : 3.4);
    }

    outgoingHits.push({
      fromSlot: localSlot,
      attackKind: localF.attackKind,
      comboStep: localF.comboStep,
      facing: localF.facing,
      hitX,
      hitY,
      damageMult: localF.damageMult ?? 1,
      heavyMult: localF.heavyMult ?? 1,
      lungeMult: localF.lungeMult ?? 1,
      powerTimer: localF.powerTimer,
    });
  }

  if (isHost) {
    const box0 = localSlot === 0 ? localBox : getAttackHitbox(match.fighters[0]);
    const box1 = localSlot === 1 ? localBox : getAttackHitbox(match.fighters[1]);
    updateWorldInteractables(match, dt, box0, box1, false);

    const [f0, f1] = match.fighters;
    if (f0.hp <= 0 || f1.hp <= 0 || match.matchTimer <= 0) {
      const isHitKo = f0.hp <= 0 || f1.hp <= 0;
      match.roundPhase = 'KO';
      match.phaseTimer = isHitKo ? 1.85 : 1.45;
      match.koFinaleTimer = isHitKo ? 0.5 : 0;
      match.hitstopTimer = isHitKo ? 0.04 : 0.08;
      match.shakeMag = 10;
      if (f0.hp <= 0 && f1.hp <= 0) match.roundWinner = -1;
      else if (f0.hp <= 0) match.roundWinner = 1;
      else if (f1.hp <= 0) match.roundWinner = 0;
      else if (f0.hp > f1.hp) match.roundWinner = 0;
      else if (f1.hp > f0.hp) match.roundWinner = 1;
      else match.roundWinner = -1;

      match.events.push({
        kind: 'ko',
        x: match.roundWinner === 1 ? f0.x : f1.x,
        y: match.roundWinner === 1 ? f0.y - 20 : f1.y - 20,
        attacker:
          match.roundWinner === 0 || match.roundWinner === 1 ? match.roundWinner : undefined,
      });
      refereeDirty = true;
    }
  } else {
    // Guest checks local interactions with host-synced critters & relics
    for (let i = match.birds.length - 1; i >= 0; i--) {
      const b = match.birds[i];
      const nearX = Math.abs(localF.x - b.x) < 20;
      const prevFeetY = localF.y - localF.vy * dt;
      if (
        nearX &&
        localF.vy >= -20 &&
        localF.y >= b.y - 10 &&
        localF.y <= b.y + 12 &&
        prevFeetY <= b.y + 6
      ) {
        localF.vy = -396;
        localF.grounded = false;
        localF.onPlatform = false;
        localF.jumpsLeft = MAX_JUMPS;
        localF.doubleJumpSpin = 0.9;
        const healed = Math.min(16, localF.maxHp - localF.hp);
        localF.hp = Math.min(localF.maxHp, localF.hp + 16);
        match.events.push({
          kind: 'birdBounce',
          x: b.x,
          y: b.y - 2,
          attacker: localF.id,
          amount: healed,
        });
        match.birds.splice(i, 1);
        break;
      }
    }
    for (let i = match.slimes.length - 1; i >= 0; i--) {
      const sl = match.slimes[i];
      if (
        sl.emergeProgress > 0.55 &&
        Math.abs(localF.x - sl.x) < 22 &&
        localF.y >= FLOOR_Y - 24 &&
        localF.y <= FLOOR_Y + 4 &&
        localF.vy >= -90
      ) {
        localF.vy = -608;
        localF.grounded = false;
        localF.onPlatform = false;
        localF.jumpsLeft = MAX_JUMPS;
        localF.doubleJumpSpin = 1.0;
        const healed = Math.min(16, localF.maxHp - localF.hp);
        localF.hp = Math.min(localF.maxHp, localF.hp + 16);
        match.events.push({
          kind: 'slimeBounce',
          x: sl.x,
          y: FLOOR_Y - 12,
          attacker: localF.id,
          amount: healed,
        });
        match.slimes.splice(i, 1);
        break;
      }
    }
  }

  return { events: match.events, outgoingHits, outgoingClash, refereeDirty };
}

