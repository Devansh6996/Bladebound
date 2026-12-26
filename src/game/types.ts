import type { ArenaId } from './arenas.ts';
import type { CharacterId } from './characters.ts';

export type GameMode = 'demo' | 'solo' | 'local' | 'coopLocal' | 'tripleBoss' | 'online';

export type SoloDifficulty = 'easy' | 'hard' | 'extreme';

export type FighterArchetype = 'ronin' | 'shogun' | 'kage' | 'dino';

export type ScreenPhase =
  | 'TITLE'
  | 'SOLO_SETUP'
  | 'LOCAL_SETUP'
  | 'ONLINE_LOBBY'
  | 'PLAYING'
  | 'PAUSED'
  | 'MATCH_OVER';

export type RoundPhase = 'INTRO' | 'FIGHT' | 'KO' | 'ROUND_END' | 'MATCH_END';

export type ElementType = 'fire' | 'water';

export type AttackKind = 'slash' | 'upSlash' | 'heavy' | 'lunge' | 'rage' | 'waterArt';

export type FighterPose =
  | 'idle'
  | 'run'
  | 'jump'
  | 'doubleJump'
  | 'fall'
  | 'guard'
  | 'attack'
  | 'hit'
  | 'stun'
  | 'ko'
  | 'victory';

export interface PlayerInput {
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
  slash: boolean;
  upSlash: boolean;
  heavy: boolean;
  lunge: boolean;
}

export interface PrevInput {
  up: boolean;
  down: boolean;
  slash: boolean;
  upSlash: boolean;
  heavy: boolean;
  lunge: boolean;
}

export interface Hitbox {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Afterimage {
  x: number;
  y: number;
  facing: 1 | -1;
  alpha: number;
  pose: FighterPose;
  attackKind: AttackKind | null;
  isDash?: boolean;
}

export interface ScarfNode {
  x: number;
  y: number;
}

export interface FighterState {
  id: 0 | 1;
  name: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  facing: 1 | -1;
  hp: number;
  maxHp: number;
  trailHp: number;
  guardMeter: number;
  maxGuard: number;
  grounded: boolean;
  onPlatform: boolean;
  jumpsLeft: number;
  coyoteTimer: number;
  jumpBufferTimer: number;
  attackBuffer: AttackKind | null;
  attackBufferTimer: number;
  dropThroughTimer: number;
  doubleJumpSpin: number;
  squashX: number;
  squashY: number;
  squashVx?: number;
  squashVy?: number;
  pose: FighterPose;
  animTime: number;
  attackKind: AttackKind | null;
  attackTimer: number;
  attackDuration: number;
  attackHasHit: boolean;
  attackClashed: boolean;
  comboStep: number;
  comboWindow: number;
  comboCount: number;
  comboResetTimer: number;
  guarding: boolean;
  autoBlockReady?: boolean;
  guardVisualTimer?: number;
  parryWindowTimer: number;
  guardCooldown: number;
  hurtTimer: number;
  stunTimer: number;
  flashTimer: number;
  invulnTimer: number;
  stepTimer: number;
  roundsWon: number;
  dashCooldown: number;
  dashTimer?: number;
  taikoBounceCooldown?: number;
  staminaRegenDelay?: number;
  staminaFlashTimer?: number;
  powerTimer: number;
  speedTimer: number;
  shieldActive: boolean;
  rage: number;
  maxRage: number;
  rageElement: ElementType;
  rageActiveTimer: number;
  archetype?: FighterArchetype;
  characterId?: CharacterId;
  bossId?: 'crimson_fang' | 'shadow_shogun' | 'blood_moon_rex' | 'crimson_bandit';
  damageMult?: number;
  speedMult?: number;
  defenseMult?: number;
  heavyMult?: number;
  lungeMult?: number;
  artChargeMult?: number;
  bossRapidHits?: number;
  bossRapidDecay?: number;
  bossEscapeCd?: number;
  prevInput: PrevInput;
}

export type CrimsonBossPattern =
  | 'idle'
  | 'dashTelegraph'
  | 'dashSlash'
  | 'leapRise'
  | 'leapPause'
  | 'leapSlam'
  | 'slamRecover';

export interface CrimsonBossState {
  pattern: CrimsonBossPattern;
  timer: number;
  cooldown: number;
  targetX: number;
  nextPattern: 'dash' | 'leap';
  shockwaveTimer: number;
  shockwaveX: number;
  shockwaveHit: boolean;
}

export type ShadowShogunPattern =
  | 'idle'
  | 'parryStance'
  | 'counterLunge'
  | 'moonMove'
  | 'moonCharge'
  | 'moonTelegraph'
  | 'moonFire'
  | 'moonRecover';

export interface ShadowShogunBossState {
  pattern: ShadowShogunPattern;
  timer: number;
  cooldown: number;
  parryCooldown: number;
  recentFrontalHits: number;
  recentHitDecay: number;
  beamY: number;
  beamDir: 1 | -1;
  beamHit: boolean;
  moveTargetX: number;
  phase2Triggered: boolean;
}

export type RexBossPattern =
  | 'idle'
  | 'tailWindup'
  | 'tailSweep'
  | 'stompWindup'
  | 'stompSlam'
  | 'roarPulse'
  | 'enrageTransition'
  | 'leapRise'
  | 'leapPause'
  | 'leapSlam'
  | 'vulnerableRecover';

export interface RexBossState {
  pattern: RexBossPattern;
  timer: number;
  cooldown: number;
  enraged: boolean;
  nextAttack: 'tail' | 'stomp' | 'roar' | 'leap';
  targetX: number;
  shockwaveTimer: number;
  shockwaveX: number;
  shockwaveHit: boolean;
  tailHit: boolean;
  roarRingTimer: number;
  roarRingX: number;
  roarHit: boolean;
}

export type PowerUpType = 'heal' | 'power' | 'speed' | 'shield' | 'rage' | 'water';

export type BirdPatternMode = 'sine' | 'swoop' | 'zigzag' | 'hover' | 'erratic';

export interface BirdEntity {
  id: number;
  x: number;
  y: number;
  baseY: number;
  targetY: number;
  vx: number;
  vy: number;
  speedBase: number;
  dir: 1 | -1;
  wingPhase: number;
  bounceAnim: number;
  bounceCooldown: number;
  patternMode: BirdPatternMode;
  patternTimer: number;
  amp: number;
  freq: number;
}

export interface SlimeEntity {
  id: number;
  x: number;
  y: number;
  vx: number;
  phase: 'emerging' | 'active' | 'retreating';
  stateTimer: number;
  emergeProgress: number;
  hopPhase: number;
  squashAnim: number;
  bounceCooldown: number;
  colorVariant: 'emerald' | 'cyan' | 'lime';
}

export interface PowerBlockEntity {
  id: number;
  type: PowerUpType;
  x: number;
  y: number;
  targetY: number;
  landed: boolean;
  life: number;
  bobPhase: number;
}

export type BreakablePropKind = 'crate' | 'lantern';

export type PropDropType = 'heal' | 'stamina' | 'art';

export interface BreakablePropEntity {
  id: number;
  kind: BreakablePropKind;
  arenaId: ArenaId;
  x: number;
  y: number;
  w: number;
  h: number;
  swayPhase: number;
  broken: boolean;
}

export interface PropDropEntity {
  id: number;
  type: PropDropType;
  x: number;
  y: number;
  vy: number;
  targetY: number;
  life: number;
  bobPhase: number;
}

export interface TaikoDrumEntity {
  id: number;
  arenaId: ArenaId;
  x: number;
  y: number;
  w: number;
  h: number;
  squashAnim: number;
}

export interface Platform {
  x: number;
  y: number;
  w: number;
  h: number;
}

export type CombatEventKind =
  | 'hit'
  | 'heavyHit'
  | 'block'
  | 'parry'
  | 'clash'
  | 'swing'
  | 'jump'
  | 'doubleJump'
  | 'land'
  | 'step'
  | 'lunge'
  | 'dash'
  | 'roundStart'
  | 'ko'
  | 'koSlam'
  | 'matchWin'
  | 'birdBounce'
  | 'powerSpawn'
  | 'powerPickup'
  | 'shieldBreak'
  | 'dinoRoar'
  | 'lowHpMeme'
  | 'memeBonk'
  | 'rageReady'
  | 'rageArt'
  | 'waterArt'
  | 'slimeSpawn'
  | 'slimeBounce'
  | 'bossTelegraph'
  | 'bossSlam'
  | 'moonbeamCharge'
  | 'moonbeamFire'
  | 'rexEnrage'
  | 'rexStep'
  | 'propBreak'
  | 'propDropPickup'
  | 'taikoBounce';

export interface CombatEvent {
  kind: CombatEventKind;
  x: number;
  y: number;
  attacker?: 0 | 1;
  defender?: 0 | 1;
  amount?: number;
  facing?: 1 | -1;
  attackKind?: AttackKind;
  powerType?: PowerUpType;
  element?: ElementType;
  propKind?: BreakablePropKind;
  propDropType?: PropDropType;
  arenaId?: ArenaId;
}

export interface MatchState {
  tick: number;
  round: number;
  roundsToWin: number;
  roundPhase: RoundPhase;
  phaseTimer: number;
  matchTimer: number;
  hitstopTimer: number;
  shakeMag: number;
  shakeX: number;
  shakeY: number;
  cameraX?: number;
  clashFlashTimer: number;
  clashPoint: { x: number; y: number } | null;
  clashCooldownTimer?: number;
  roundWinner: 0 | 1 | -1 | null;
  matchWinner: 0 | 1 | -1 | null;
  fighters: [FighterState, FighterState];
  extraEnemies?: FighterState[];
  gauntletStage?: number;
  gauntletLabel?: string;
  gauntletSubLabel?: string;
  gauntletTransition?: number;
  storyLevel?: number;
  waveIndex?: number;
  totalWaves?: number;
  arenaId?: ArenaId;
  bossTransitionToDino?: boolean;
  enemyAggression?: number;
  extraAggression?: number;
  crimsonBoss?: CrimsonBossState;
  shadowBoss?: ShadowShogunBossState;
  rexBoss?: RexBossState;
  slowMoTimer?: number;
  koFinaleTimer?: number;
  coopMode?: boolean;
  tripleBossMode?: boolean;
  tripleBossElapsedMs?: number;
  recentPlayerAttacks?: AttackKind[];
  trackedPlayerAttackKind?: AttackKind | null;
  trackedPlayerAttackTimer?: number;
  layoutSeed?: number;
  platforms?: Platform[];
  birds: BirdEntity[];
  slimes: SlimeEntity[];
  powerBlocks: PowerBlockEntity[];
  breakableProps?: BreakablePropEntity[];
  propDrops?: PropDropEntity[];
  taikoDrums?: TaikoDrumEntity[];
  birdSpawnTimer: number;
  slimeSpawnTimer: number;
  powerSpawnTimer: number;
  nextEntityId: number;
  events: CombatEvent[];
}

export interface SerializedFighter {
  id: 0 | 1;
  name: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  hp: number;
  maxHp?: number;
  trailHp: number;
  guardMeter: number;
  grounded: boolean;
  jumpsLeft: number;
  doubleJumpSpin: number;
  squashX: number;
  squashY: number;
  pose: FighterPose;
  animTime: number;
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
  roundsWon: number;
  dashTimer?: number;
  staminaFlashTimer?: number;
  powerTimer: number;
  speedTimer: number;
  shieldActive: boolean;
  rage: number;
  maxRage: number;
  rageElement: ElementType;
  rageActiveTimer: number;
  archetype?: FighterArchetype;
  characterId?: CharacterId;
}

export interface SerializedSnapshot {
  tick: number;
  round: number;
  roundsToWin: number;
  roundPhase: RoundPhase;
  phaseTimer: number;
  matchTimer: number;
  hitstopTimer: number;
  shakeMag: number;
  clashFlashTimer: number;
  clashPoint: { x: number; y: number } | null;
  roundWinner: 0 | 1 | -1 | null;
  matchWinner: 0 | 1 | -1 | null;
  coopMode?: boolean;
  gauntletStage?: number;
  gauntletLabel?: string;
  gauntletTransition?: number;
  fighters: [SerializedFighter, SerializedFighter];
  extraEnemies?: SerializedFighter[];
  birds: BirdEntity[];
  slimes: SlimeEntity[];
  powerBlocks: PowerBlockEntity[];
}

export interface OnlineRoomInfo {
  code: string;
  mode: 'pvp' | 'coop';
  playerSlot: 0 | 1;
  isQuickMatch?: boolean;
  isBotMatch?: boolean;
  players: { slot: 0 | 1; name: string; connected: boolean; rematchReady: boolean; isBot?: boolean }[];
  status: 'waiting' | 'playing' | 'match_over';
}

export const VIEWPORT_W = 640;
export const ARENA_W = VIEWPORT_W;
export const ARENA_H = 360;
export const WORLD_W = 1280;
export const WORLD_OFFSET = (WORLD_W - VIEWPORT_W) * 0.5;
export const FLOOR_Y = 312;
export const ARENA_LEFT = 28;
export const ARENA_RIGHT = WORLD_W - 28;

export const PLATFORMS: Platform[] = [
  // Left wing side balcony & rooftop sections
  { x: 44, y: 230, w: 112, h: 8 },
  { x: 190, y: 170, w: 100, h: 8 },
  { x: 68, y: 120, w: 86, h: 8 },
  // Centered main pagoda arena platforms
  { x: 354, y: 230, w: 102, h: 8 },
  { x: 824, y: 230, w: 102, h: 8 },
  { x: 586, y: 170, w: 108, h: 8 },
  { x: 428, y: 120, w: 86, h: 8 },
  { x: 766, y: 120, w: 86, h: 8 },
  // Right wing side balcony & rooftop sections
  { x: 1124, y: 230, w: 112, h: 8 },
  { x: 990, y: 170, w: 100, h: 8 },
  { x: 1126, y: 120, w: 86, h: 8 },
];

export const EMPTY_INPUT: PlayerInput = {
  left: false,
  right: false,
  up: false,
  down: false,
  slash: false,
  upSlash: false,
  heavy: false,
  lunge: false,
};
