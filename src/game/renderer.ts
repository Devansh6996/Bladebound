import { ARENA_H, ARENA_W, FLOOR_Y, PLATFORMS, VIEWPORT_W, WORLD_OFFSET, WORLD_W } from './types.ts';
import type {
  Afterimage,
  BirdEntity,
  BreakablePropEntity,
  BreakablePropKind,
  CombatEvent,
  FighterState,
  MatchState,
  PowerBlockEntity,
  PowerUpType,
  PropDropEntity,
  PropDropType,
  ScarfNode,
  SlimeEntity,
  TaikoDrumEntity,
} from './types.ts';
import { ATTACK_SPECS, getSpecialZone } from './simulation.ts';
import { ARENAS } from './arenas.ts';
import type { ArenaId, ArenaTheme } from './arenas.ts';
import { CHARACTERS } from './characters.ts';
import type { CharacterId } from './characters.ts';
import { getStoryLevel } from './storyLevels.ts';
import {
  getLoadedBloodMoonRexAttacksStrip,
  getLoadedBloodMoonRexPhase2Strip,
  getLoadedBloodMoonRexWalkStrip,
  getLoadedCrimsonBanditAirHurtStrip,
  getLoadedCrimsonBanditAttacksStrip,
  getLoadedCrimsonBanditIdleMetaStrip,
  getLoadedCrimsonBanditRunStrip,
  getLoadedCrimsonFangAirHurtStrip,
  getLoadedCrimsonFangAttacksStrip,
  getLoadedCrimsonFangIdleMetaStrip,
  getLoadedCrimsonFangRunStrip,
  getLoadedIronBruteAirHurtStrip,
  getLoadedIronBruteAttacksStrip,
  getLoadedIronBruteIdleMetaStrip,
  getLoadedIronBruteRunStrip,
  getLoadedPrimalBladeAirHurtStrip,
  getLoadedPrimalBladeAttacksStrip,
  getLoadedPrimalBladeIdleMetaStrip,
  getLoadedPrimalBladeRunStrip,
  getLoadedRoninAirHurtStrip,
  getLoadedRoninAttacksStrip,
  getLoadedRoninIdleMetaStrip,
  getLoadedRoninRunStrip,
  getLoadedShadowShogunAirHurtStrip,
  getLoadedShadowShogunAttacksStrip,
  getLoadedShadowShogunIdleMetaStrip,
  getLoadedShadowShogunRunStrip,
  getLoadedSpriteSheet,
  preloadFighterSprites,
  resolveFighterSpriteId,
  selectAfterimageFrame,
  selectRexFrame,
  selectShadowShogunFrame,
  selectStandardFighterFrame,
} from './sprites.ts';
import type { SpriteSheetId } from './sprites.ts';

type ParticleType = 'petal' | 'rain' | 'ember' | 'dust' | 'splinter';
type GlowColor = 'amber' | 'cyan' | 'crimson' | 'mint';

const PARTICLE_TYPES: readonly ParticleType[] = ['petal', 'rain', 'ember', 'dust', 'splinter'];

interface PooledParticle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  scale: number;
  rot: number;
  alpha: number;
  life: number;
  maxLife: number;
  vRot: number;
  gravity: number;
  bounce: number;
  grow: number;
  drag: number;
}

interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

interface Shockwave {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  life: number;
  maxLife: number;
  color: string;
}

interface BannerNode {
  x: number;
  y: number;
  oldX: number;
  oldY: number;
}

interface SilkBanner {
  anchorX: number;
  anchorY: number;
  segLen: number;
  width: number;
  phase: number;
  kind: 'hanging' | 'pole';
  nodes: BannerNode[];
}

interface LanternSpring {
  x: number;
  y: number;
  phase: number;
  angle: number;
  angVel: number;
}

interface BannerTheme {
  fill: string;
  shade: string;
  highlight: string;
  trim: string;
  outline: string;
  rod: string;
}

const BANNER_THEMES: Record<ArenaId, BannerTheme> = {
  moonlit_pagoda: {
    fill: '#2f3775',
    shade: '#1f2452',
    highlight: '#4d59ab',
    trim: '#e8c266',
    outline: '#0c0a1a',
    rod: '#42282d',
  },
  stormy_rooftops: {
    fill: '#2f4157',
    shade: '#1f2c3d',
    highlight: '#4e6c8e',
    trim: '#66e6ff',
    outline: '#080e18',
    rod: '#2d384a',
  },
  blood_moon_shrine: {
    fill: '#7c1a2a',
    shade: '#500f1b',
    highlight: '#b02d41',
    trim: '#f0c45e',
    outline: '#14060a',
    rod: '#3d1920',
  },
};

interface GroundWave {
  x: number;
  y: number;
  halfW: number;
  maxHalfW: number;
  life: number;
  maxLife: number;
  color: string;
}

interface LightningSegment {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  isBranch: boolean;
}

interface CrackSegment {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  isBranch: boolean;
}

interface GroundCrackDecal {
  x: number;
  y: number;
  life: number;
  maxLife: number;
  segments: CrackSegment[];
}

const OUTLINE = '#0e0817';

const P1_PAL = {
  armor: '#2e5185',
  armorLight: '#4979b8',
  armorDark: '#192a48',
  trim: '#73d0ff',
  gold: '#f0c766',
  skin: '#f0c9a3',
  scarf: '#3ea4f5',
  scarfShade: '#1d5da3',
  hat: '#c8a36a',
  hatShade: '#8c693d',
  hatRim: '#6bd1ff',
  cloth: '#dcebf7',
  blade: '#f0fbff',
  bladeEdge: '#5ac8ff',
  crest: '#87ddff',
  indicator: '#5ac8ff',
  eye: '#b5f0ff',
};

const P2_PAL = {
  armor: '#7d2232',
  armorLight: '#a63345',
  armorDark: '#3f111c',
  trim: '#f5b942',
  gold: '#f7c957',
  skin: '#e8bc96',
  scarf: '#e2444d',
  scarfShade: '#8f1b28',
  hat: '#261a24',
  hatShade: '#170f18',
  hatRim: '#f5b942',
  cloth: '#f2d9c2',
  blade: '#fff5df',
  bladeEdge: '#ff8a3d',
  crest: '#ffd166',
  indicator: '#ff6e59',
  eye: '#ffcf5c',
};

const KAGE_PAL = {
  armor: '#4d2d6b',
  armorLight: '#6e4596',
  armorDark: '#251636',
  trim: '#c46bff',
  gold: '#e8b954',
  skin: '#e0b894',
  scarf: '#a84ef0',
  scarfShade: '#5d2091',
  hat: '#291a3d',
  hatShade: '#190f26',
  hatRim: '#d896ff',
  cloth: '#d9c9f0',
  blade: '#f8e6ff',
  bladeEdge: '#d896ff',
  crest: '#d896ff',
  indicator: '#c46bff',
  eye: '#ff70c8',
};

const DINO_PAL = {
  scale: '#2e7d52',
  scaleLight: '#44ad71',
  scaleDark: '#1b4a32',
  belly: '#dfd49f',
  bellyShade: '#b8aa75',
  spike: '#f7c957',
  spikeShade: '#b87f24',
  crown: '#ffd85c',
  gem: '#ff4f5e',
  mouth: '#781d2c',
  tooth: '#fff8e3',
  eye: '#ffae33',
  indicator: '#6bff95',
};

const SHADOW_SHOGUN_PAL = {
  armor: '#251e3b',
  armorLight: '#433569',
  armorDark: '#120e21',
  trim: '#6952ad',
  sash: '#4674d6',
  sashLight: '#68b4ff',
  horn: '#57e3ff',
  hornCore: '#d9fbff',
  eye: '#6cf2ff',
  cape: '#6437bd',
  capeBright: '#a469ff',
  capeCyan: '#5be6ff',
  blade: '#b8d7f0',
  bladeEdge: '#66ecff',
  bladeHot: '#f5fdff',
};

const COOP_P2_PAL = {
  armor: '#2c6b66',
  armorLight: '#469c92',
  armorDark: '#163838',
  trim: '#ffd866',
  gold: '#ffe169',
  skin: '#f0c9a3',
  scarf: '#f5b942',
  scarfShade: '#a6741e',
  hat: '#1f2c33',
  hatShade: '#111a20',
  hatRim: '#ffe169',
  cloth: '#e8f5ee',
  blade: '#fff9e6',
  bladeEdge: '#ffd85c',
  crest: '#ffe899',
  indicator: '#ffd85c',
  eye: '#a6ffec',
};

const STARS = Array.from({ length: 76 }, (_, i) => ({
  x: (i * 113 + 23) % (VIEWPORT_W + 96),
  y: (i * 53 + 9) % 142,
  phase: i * 1.13,
  bright: i % 3 === 0,
}));

const AMBIENT_SEEDS = Array.from({ length: 48 }, (_, i) => ({
  x: (i * 137 + 19) % (VIEWPORT_W + 80),
  y: (i * 73 + 11) % FLOOR_Y,
  speed: 0.72 + ((i * 29) % 100) / 160,
  phase: i * 1.67,
  size: i % 3 === 0 ? 2 : 1,
}));

function mixHex(hexA: string, hexB: string, t: number): string {
  const c = Math.max(0, Math.min(1, t));
  const a = parseInt(hexA.slice(1), 16);
  const b = parseInt(hexB.slice(1), 16);
  const r = Math.round(((a >> 16) & 255) + (((b >> 16) & 255) - ((a >> 16) & 255)) * c);
  const g = Math.round(((a >> 8) & 255) + (((b >> 8) & 255) - ((a >> 8) & 255)) * c);
  const bl = Math.round((a & 255) + ((b & 255) - (a & 255)) * c);
  return `#${((1 << 24) + (r << 16) + (g << 8) + bl).toString(16).slice(1)}`;
}

function getActiveArena(match: MatchState, isDemo: boolean): ArenaTheme {
  if (!isDemo && match.arenaId && ARENAS[match.arenaId]) {
    return ARENAS[match.arenaId];
  }
  if (!isDemo && match.storyLevel !== undefined) {
    const level = getStoryLevel(match.storyLevel);
    if (level.arenaId && ARENAS[level.arenaId]) {
      return ARENAS[level.arenaId];
    }
  }
  return ARENAS.moonlit_pagoda;
}

function buildCharacterPalette(base: typeof P1_PAL, charId: CharacterId): typeof P1_PAL {
  const cfg = CHARACTERS[charId];
  return {
    ...base,
    armor: cfg.bodyColor,
    armorLight: mixHex(cfg.bodyColor, '#ffffff', 0.22),
    armorDark: mixHex(cfg.bodyColor, '#090611', 0.45),
    trim: cfg.accentColor,
    scarf: cfg.accentColor,
    scarfShade: mixHex(cfg.accentColor, '#090611', 0.42),
    hatRim: cfg.accentColor,
    bladeEdge: cfg.trailColor,
    crest: cfg.accentColor,
    indicator: cfg.accentColor,
    eye: cfg.trailColor,
  };
}

function getFighterPalette(f: FighterState, slot: 0 | 1, match: MatchState): typeof P1_PAL {
  if (match.coopMode && slot === 1) {
    return COOP_P2_PAL;
  }
  const base = slot === 0 ? P1_PAL : f.archetype === 'kage' ? KAGE_PAL : P2_PAL;
  const charId = f.characterId ?? 'default';
  let pal: typeof P1_PAL;
  if (f.archetype === 'dino') {
    pal = { ...base, scarf: DINO_PAL.scaleLight, bladeEdge: CHARACTERS[charId].trailColor };
  } else if (charId !== 'default') {
    pal = buildCharacterPalette(base, charId);
  } else if (slot === 0) {
    pal = buildCharacterPalette(P1_PAL, 'default');
  } else {
    pal = base;
  }
  if (match.storyLevel !== undefined) {
    if (slot === 0) {
      return { ...pal, indicator: P1_PAL.indicator };
    }
    const enemyIndicator =
      f.characterId === 'shadow_shogun' || f.bossId === 'shadow_shogun' || f.archetype === 'kage'
        ? KAGE_PAL.indicator
        : f.characterId === 'iron_brute'
          ? CHARACTERS.iron_brute.accentColor
          : f.characterId === 'crimson_fang' || f.bossId === 'crimson_fang'
            ? CHARACTERS.crimson_fang.accentColor
            : P2_PAL.indicator;
    return { ...pal, indicator: enemyIndicator };
  }
  return pal;
}

export class PixelArenaRenderer {
  private readonly MAX_PARTICLES = 60;
  private readonly poolCapacities: Record<ParticleType, number> = {
    petal: 16,
    rain: 22,
    ember: 32,
    dust: 18,
    splinter: 12,
  };
  private particlePools: Record<ParticleType, PooledParticle[]>;
  private particleStamps: Record<ParticleType, HTMLCanvasElement | null>;
  private glowStamps: Record<GlowColor, HTMLCanvasElement | null>;
  private reflectionCanvas: HTMLCanvasElement | null = null;
  private reflectionCtx: CanvasRenderingContext2D | null = null;
  private activeParticleCount = 0;
  private rainAmbientTimer = 0;
  private texts: FloatingText[] = [];
  private shockwaves: Shockwave[] = [];
  private groundWaves: GroundWave[] = [];
  private afterimages: [Afterimage[], Afterimage[]] = [[], []];
  private scarves: [ScarfNode[], ScarfNode[]];
  private silkBanners: SilkBanner[] = [];
  private lanternSprings: LanternSpring[] = [];
  private ambientTimer = 0;
  private worldTime = 0;
  private afterimageTimer = 0;
  private prevRoundPhase = 'FIGHT';
  private fightPopTimer = 0;
  private koSlamTimer = 0;
  private introDustFired = false;
  private lastCamX = WORLD_OFFSET;
  private activeArenaId: ArenaId = 'moonlit_pagoda';
  private lightningCooldown = 9 + Math.random() * 5;
  private lightningFlashTimer = 0;
  private lightningSegments: LightningSegment[] = [];
  private groundCracks: GroundCrackDecal[] = [];
  private readonly MAX_GROUND_CRACKS = 6;
  private shrineBrazierCooldowns: [number, number] = [0, 0];
  private shrineBrazierFlare: [number, number] = [0, 0];
  private readonly shrineBrazierXs: [number, number] = [336, 968];
  private bloodMoonShrineBg: HTMLImageElement | null = null;
  private stormyRooftopsBg: HTMLImageElement | null = null;
  private moonlitPagodaBg: HTMLImageElement | null = null;

  constructor() {
    preloadFighterSprites();
    if (typeof window !== 'undefined') {
      const bg = new Image();
      bg.src = '/backgrounds/blood_moon_shrine.png';
      this.bloodMoonShrineBg = bg;

      const roofBg = new Image();
      roofBg.src = '/backgrounds/stormy_rooftops.png';
      this.stormyRooftopsBg = roofBg;

      const pagodaBg = new Image();
      pagodaBg.src = '/backgrounds/moonlit_pagoda.png';
      this.moonlitPagodaBg = pagodaBg;
    }
    this.scarves = [
      this.initScarf(WORLD_OFFSET + 196, FLOOR_Y - 22),
      this.initScarf(WORLD_OFFSET + 444, FLOOR_Y - 22),
    ];
    this.initArenaCloth();
    this.particlePools = this.createParticlePools();
    this.particleStamps = this.createParticleStamps();
    this.glowStamps = this.createGlowStamps();
    if (typeof document !== 'undefined') {
      const rc = document.createElement('canvas');
      rc.width = VIEWPORT_W;
      rc.height = ARENA_H - FLOOR_Y;
      this.reflectionCanvas = rc;
      this.reflectionCtx = rc.getContext('2d');
      if (this.reflectionCtx) {
        this.reflectionCtx.imageSmoothingEnabled = false;
      }
    }
    // Seed gentle falling petals across Moonlit Pagoda courtyard from reusable pool
    for (let i = 0; i < 14; i++) {
      this.spawnParticle('petal', {
        x: Math.random() * WORLD_W,
        y: Math.random() * FLOOR_Y,
        vx: -10 - Math.random() * 14,
        vy: 10 + Math.random() * 12,
        scale: 0.78 + Math.random() * 0.48,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 2.2,
        alpha: 0.72 + Math.random() * 0.24,
        life: 4 + Math.random() * 5,
        maxLife: 9,
        gravity: 0,
        bounce: 0,
      });
    }
  }

  private createParticlePools(): Record<ParticleType, PooledParticle[]> {
    const makePool = (count: number): PooledParticle[] =>
      Array.from({ length: count }, () => ({
        active: false,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        scale: 1,
        rot: 0,
        alpha: 1,
        life: 0,
        maxLife: 1,
        vRot: 0,
        gravity: 0,
        bounce: 0,
        grow: 0,
        drag: 0,
      }));
    return {
      petal: makePool(this.poolCapacities.petal),
      rain: makePool(this.poolCapacities.rain),
      ember: makePool(this.poolCapacities.ember),
      dust: makePool(this.poolCapacities.dust),
      splinter: makePool(this.poolCapacities.splinter),
    };
  }

  private createParticleStamps(): Record<ParticleType, HTMLCanvasElement | null> {
    if (typeof document === 'undefined') {
      return { petal: null, rain: null, ember: null, dust: null, splinter: null };
    }
    const make = (w: number, h: number, draw: (c: CanvasRenderingContext2D) => void): HTMLCanvasElement => {
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const c = canvas.getContext('2d');
      if (c) {
        c.imageSmoothingEnabled = false;
        draw(c);
      }
      return canvas;
    };

    // Crisp pixel cherry blossom petal (8x6, zero shadowBlur)
    const petal = make(8, 6, (c) => {
      c.fillStyle = '#cf6b8c';
      c.fillRect(2, 1, 4, 4);
      c.fillRect(1, 2, 6, 2);
      c.fillStyle = '#f5a3be';
      c.fillRect(2, 1, 3, 3);
      c.fillRect(5, 2, 1, 2);
      c.fillStyle = '#ffe0eb';
      c.fillRect(2, 1, 2, 1);
      c.fillRect(1, 2, 1, 1);
    });

    // Crisp pixel rain streak (4x14, vertical; rotated diagonally per instance)
    const rain = make(4, 14, (c) => {
      c.fillStyle = '#5c8ec4';
      c.fillRect(1, 0, 1, 4);
      c.fillStyle = '#9bc9f2';
      c.fillRect(1, 4, 1, 5);
      c.fillStyle = '#e6f5ff';
      c.fillRect(1, 9, 1, 4);
      c.fillRect(2, 11, 1, 2);
    });

    // Crisp pixel ember spark diamond (8x8, blazing core + warm rim)
    const ember = make(8, 8, (c) => {
      c.fillStyle = '#ff4838';
      c.fillRect(3, 1, 2, 6);
      c.fillRect(1, 3, 6, 2);
      c.fillStyle = '#ffaa3b';
      c.fillRect(2, 2, 4, 4);
      c.fillStyle = '#fff6cc';
      c.fillRect(3, 3, 2, 2);
    });

    // Crisp pixel dust puff cluster (10x10)
    const dust = make(10, 10, (c) => {
      c.fillStyle = '#7d6f67';
      c.fillRect(2, 6, 6, 2);
      c.fillRect(1, 4, 2, 3);
      c.fillStyle = '#b3a393';
      c.fillRect(2, 3, 6, 4);
      c.fillRect(1, 4, 8, 2);
      c.fillRect(3, 2, 4, 1);
      c.fillStyle = '#dfd4c7';
      c.fillRect(3, 2, 3, 2);
      c.fillRect(2, 3, 2, 2);
    });

    // Crisp pixel wood splinter shard (10x5)
    const splinter = make(10, 5, (c) => {
      c.fillStyle = '#59381d';
      c.fillRect(1, 3, 7, 1);
      c.fillRect(0, 2, 2, 1);
      c.fillStyle = '#a8743d';
      c.fillRect(1, 2, 8, 1);
      c.fillRect(2, 1, 5, 1);
      c.fillStyle = '#e3bc7c';
      c.fillRect(2, 1, 4, 1);
      c.fillRect(7, 2, 2, 1);
    });

    return { petal, rain, ember, dust, splinter };
  }

  private createGlowStamps(): Record<GlowColor, HTMLCanvasElement | null> {
    if (typeof document === 'undefined') {
      return { amber: null, cyan: null, crimson: null, mint: null };
    }
    const size = 64;
    const half = size * 0.5;
    const makeGlow = (
      inner: string,
      mid: string,
      outer: string,
    ): HTMLCanvasElement => {
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const c = canvas.getContext('2d');
      if (c) {
        const g = c.createRadialGradient(half, half, 1, half, half, half);
        g.addColorStop(0, inner);
        g.addColorStop(0.38, mid);
        g.addColorStop(1, outer);
        c.fillStyle = g;
        c.fillRect(0, 0, size, size);
      }
      return canvas;
    };

    return {
      amber: makeGlow('rgba(255, 224, 150, 0.95)', 'rgba(255, 168, 56, 0.45)', 'rgba(255, 118, 28, 0)'),
      cyan: makeGlow('rgba(214, 252, 255, 0.95)', 'rgba(92, 212, 255, 0.45)', 'rgba(38, 128, 255, 0)'),
      crimson: makeGlow('rgba(255, 178, 148, 0.95)', 'rgba(255, 58, 66, 0.48)', 'rgba(180, 16, 40, 0)'),
      mint: makeGlow('rgba(218, 255, 232, 0.95)', 'rgba(90, 245, 172, 0.45)', 'rgba(24, 190, 118, 0)'),
    };
  }

  private stampGlow(
    ctx: CanvasRenderingContext2D,
    color: GlowColor,
    x: number,
    y: number,
    radius: number,
    alpha: number,
  ): void {
    const stamp = this.glowStamps[color];
    if (!stamp || alpha <= 0.005 || radius <= 0) return;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = Math.max(0, Math.min(0.32, alpha));
    ctx.drawImage(stamp, x - radius, y - radius, radius * 2, radius * 2);
    ctx.restore();
  }

  private stampGlowEllipse(
    ctx: CanvasRenderingContext2D,
    color: GlowColor,
    x: number,
    y: number,
    rx: number,
    ry: number,
    alpha: number,
  ): void {
    const stamp = this.glowStamps[color];
    if (!stamp || alpha <= 0.005 || rx <= 0 || ry <= 0) return;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = Math.max(0, Math.min(0.32, alpha));
    ctx.drawImage(stamp, x - rx, y - ry, rx * 2, ry * 2);
    ctx.restore();
  }

  private deactivateParticle(p: PooledParticle): void {
    if (p.active) {
      p.active = false;
      this.activeParticleCount = Math.max(0, this.activeParticleCount - 1);
    }
  }

  private clearParticlePool(type: ParticleType): void {
    const pool = this.particlePools[type];
    for (let i = 0; i < pool.length; i++) {
      this.deactivateParticle(pool[i]);
    }
  }

  private findLowestLifeActive(pool: PooledParticle[]): PooledParticle | null {
    let best: PooledParticle | null = null;
    for (let i = 0; i < pool.length; i++) {
      const p = pool[i];
      if (!p.active) continue;
      if (!best || p.life < best.life) {
        best = p;
      }
    }
    return best;
  }

  private spawnParticle(
    type: ParticleType,
    opts: {
      x: number;
      y: number;
      vx: number;
      vy: number;
      scale?: number;
      rot?: number;
      vRot?: number;
      alpha?: number;
      life: number;
      maxLife?: number;
      gravity?: number;
      bounce?: number;
      grow?: number;
      drag?: number;
      ambient?: boolean;
    },
  ): PooledParticle | null {
    const pool = this.particlePools[type];
    let slot: PooledParticle | null = null;
    for (let i = 0; i < pool.length; i++) {
      if (!pool[i].active) {
        slot = pool[i];
        break;
      }
    }

    // Enforce global active instance cap (60 total) without allocating
    if (this.activeParticleCount >= this.MAX_PARTICLES) {
      if (opts.ambient) return null;
      // Reclaim oldest ambient instance first so combat bursts stay crisp
      const reclaimOrder: readonly ParticleType[] = ['rain', 'petal', 'dust', 'ember', 'splinter'];
      for (const rt of reclaimOrder) {
        const victim = this.findLowestLifeActive(this.particlePools[rt]);
        if (victim) {
          this.deactivateParticle(victim);
          if (!slot && rt === type) slot = victim;
          break;
        }
      }
      if (this.activeParticleCount >= this.MAX_PARTICLES) return null;
    }

    if (!slot) {
      if (opts.ambient) return null;
      const recycled = this.findLowestLifeActive(pool);
      if (!recycled) return null;
      this.deactivateParticle(recycled);
      slot = recycled;
    }

    slot.active = true;
    this.activeParticleCount++;
    slot.x = opts.x;
    slot.y = opts.y;
    slot.vx = opts.vx;
    slot.vy = opts.vy;
    slot.scale = opts.scale ?? 1;
    slot.rot = opts.rot ?? 0;
    slot.vRot = opts.vRot ?? 0;
    slot.alpha = opts.alpha ?? 1;
    slot.life = opts.life;
    slot.maxLife = opts.maxLife ?? opts.life;
    slot.gravity = opts.gravity ?? 0;
    slot.bounce = opts.bounce ?? 0;
    slot.grow = opts.grow ?? 0;
    slot.drag = opts.drag ?? 0;
    return slot;
  }

  private initScarf(x: number, y: number): ScarfNode[] {
    return Array.from({ length: 6 }, (_, i) => ({ x: x + i * 3, y }));
  }

  private createSilkBanner(
    anchorX: number,
    anchorY: number,
    segLen: number,
    width: number,
    phase: number,
    kind: 'hanging' | 'pole',
    nodeCount = 6,
  ): SilkBanner {
    const nodes: BannerNode[] = Array.from({ length: nodeCount }, (_, i) => ({
      x: anchorX,
      y: anchorY + i * segLen,
      oldX: anchorX,
      oldY: anchorY + i * segLen,
    }));
    return { anchorX, anchorY, segLen, width, phase, kind, nodes };
  }

  private initArenaCloth(): void {
    this.silkBanners = [
      // Left & right courtyard edge hanging silk banners (never blocking center duel lane)
      this.createSilkBanner(WORLD_OFFSET + 22, 62, 14, 14, 0.3, 'hanging', 6),
      this.createSilkBanner(WORLD_W - WORLD_OFFSET - 22, 62, 14, 14, 2.4, 'hanging', 6),
      // Flanking world-edge Torii wing pole banners
      this.createSilkBanner(34, 210, 10, 11, 0.9, 'pole', 6),
      this.createSilkBanner(WORLD_W - 34, 210, 10, 11, 3.1, 'pole', 6),
    ];
    this.lanternSprings = [
      { x: 104, y: 158, phase: 0.4, angle: 0, angVel: 0 },
      { x: 248, y: 102, phase: 1.7, angle: 0, angVel: 0 },
      { x: 372, y: 162, phase: 2.3, angle: 0, angVel: 0 },
      { x: 482, y: 102, phase: 3.1, angle: 0, angVel: 0 },
      { x: 798, y: 102, phase: 4.0, angle: 0, angVel: 0 },
      { x: 908, y: 162, phase: 5.2, angle: 0, angVel: 0 },
      { x: 1032, y: 102, phase: 1.1, angle: 0, angVel: 0 },
      { x: 1176, y: 158, phase: 2.8, angle: 0, angVel: 0 },
    ];
  }

  private applyClothImpulse(
    x: number,
    y: number,
    fx: number,
    fy: number,
    radius: number,
    radial = false,
  ): void {
    const r2 = radius * radius;
    const kickScale = 0.015;
    for (const banner of this.silkBanners) {
      for (let i = 1; i < banner.nodes.length; i++) {
        const node = banner.nodes[i];
        const dx = node.x - x;
        const dy = node.y - y;
        const d2 = dx * dx + dy * dy;
        if (d2 >= r2) continue;
        const d = Math.sqrt(d2) || 1;
        const t = 1 - d / radius;
        const falloff = t * t * (0.65 + i * 0.12);
        const ix = radial ? (dx / d) * fx * falloff : (fx + (dx / d) * Math.abs(fx) * 0.35) * falloff;
        const iy = radial ? (dy / d) * Math.abs(fy) * falloff : fy * falloff;
        const kx = Math.max(-7.5, Math.min(7.5, ix * kickScale));
        const ky = Math.max(-5.5, Math.min(5.5, iy * kickScale));
        node.oldX -= kx;
        node.oldY -= ky;
      }
    }
    const lanternRadius = radius * 1.35;
    const lr2 = lanternRadius * lanternRadius;
    for (const l of this.lanternSprings) {
      const dx = l.x - x;
      const dy = l.y - y;
      const d2 = dx * dx + dy * dy;
      if (d2 >= lr2) continue;
      const d = Math.sqrt(d2) || 1;
      const t = 1 - d / lanternRadius;
      const falloff = t * t;
      const dir = radial ? (dx >= 0 ? 1 : -1) : fx >= 0 ? 1 : -1;
      const mag = radial ? Math.abs(fx) : Math.abs(fx) * 0.7 + Math.abs(fy) * 0.25;
      l.angVel = Math.max(-4.5, Math.min(4.5, l.angVel + dir * mag * falloff * 0.011));
    }
  }

  private capParticles(): void {
    // Pool capacities and activeParticleCount enforce MAX_PARTICLES (60) at spawn time.
  }

  private generateLightningBolt(): LightningSegment[] {
    const startX = 72 + Math.random() * (VIEWPORT_W - 144);
    const endX = startX + (Math.random() - 0.5) * 96;
    const endY = 172 + Math.random() * 56;
    const subdivide = (
      pts: Array<{ x: number; y: number }>,
      depth: number,
      jitter: number,
    ): Array<{ x: number; y: number }> => {
      let cur = pts;
      let j = jitter;
      for (let d = 0; d < depth; d++) {
        const next: Array<{ x: number; y: number }> = [cur[0]];
        for (let i = 0; i < cur.length - 1; i++) {
          const a = cur[i];
          const b = cur[i + 1];
          const mx = (a.x + b.x) * 0.5 + (Math.random() - 0.5) * 2 * j;
          const my = (a.y + b.y) * 0.5 + (Math.random() - 0.5) * j * 0.35;
          next.push({ x: mx, y: my }, b);
        }
        cur = next;
        j *= 0.5;
      }
      return cur;
    };

    const trunk = subdivide(
      [
        { x: startX, y: 0 },
        { x: endX, y: endY },
      ],
      4,
      26,
    );
    const segments: LightningSegment[] = [];
    for (let i = 0; i < trunk.length - 1; i++) {
      segments.push({
        x0: trunk[i].x,
        y0: trunk[i].y,
        x1: trunk[i + 1].x,
        y1: trunk[i + 1].y,
        isBranch: false,
      });
    }

    const branchCount = Math.random() < 0.55 ? 2 : 1;
    const usedIndices = new Set<number>();
    for (let b = 0; b < branchCount; b++) {
      const idx = 2 + Math.floor(Math.random() * Math.max(1, trunk.length - 5));
      if (usedIndices.has(idx)) continue;
      usedIndices.add(idx);
      const root = trunk[idx];
      const dir = Math.random() < 0.5 ? -1 : 1;
      const bPts = subdivide(
        [
          root,
          {
            x: root.x + dir * (22 + Math.random() * 26),
            y: root.y + 28 + Math.random() * 28,
          },
        ],
        2,
        10,
      );
      for (let i = 0; i < bPts.length - 1; i++) {
        segments.push({
          x0: bPts[i].x,
          y0: bPts[i].y,
          x1: bPts[i + 1].x,
          y1: bPts[i + 1].y,
          isBranch: true,
        });
      }
    }
    return segments;
  }

  private spawnGroundCrack(worldX: number, scale = 1.0): void {
    const cx = Math.max(44, Math.min(WORLD_W - 44, Math.round(worldX)));
    const segments: CrackSegment[] = [];
    // Left & right jagged surface-to-stone fissure arms (4 main segments + 1-2 short branches = 5-6 total)
    for (const dir of [-1, 1]) {
      const x1 = dir * (8 + Math.random() * 7) * scale;
      const y1 = (2 + Math.random() * 3) * scale;
      const x2 = x1 + dir * (7 + Math.random() * 8) * scale;
      const y2 = y1 + (3 + Math.random() * 4) * scale;
      segments.push({ x0: 0, y0: 0, x1, y1, isBranch: false });
      segments.push({ x0: x1, y0: y1, x1: x2, y1: y2, isBranch: false });
      if (dir === -1 || Math.random() < 0.7) {
        const bx = x1 + (Math.random() - 0.5) * 6 * scale;
        const by = y1 + (6 + Math.random() * 7) * scale;
        segments.push({ x0: x1, y0: y1, x1: bx, y1: by, isBranch: true });
      }
    }
    this.groundCracks.push({
      x: cx,
      y: FLOOR_Y,
      life: 2.5,
      maxLife: 2.5,
      segments,
    });
    if (this.groundCracks.length > this.MAX_GROUND_CRACKS) {
      this.groundCracks.splice(0, this.groundCracks.length - this.MAX_GROUND_CRACKS);
    }
  }

  public resetEffects(match: MatchState): void {
    this.shockwaves = [];
    this.groundWaves = [];
    this.texts = [];
    this.afterimages = [[], []];
    this.scarves = [
      this.initScarf(match.fighters[0].x, match.fighters[0].y - 24),
      this.initScarf(match.fighters[1].x, match.fighters[1].y - 24),
    ];
    this.initArenaCloth();
    this.prevRoundPhase = match.roundPhase;
    this.fightPopTimer = 0;
    this.koSlamTimer = 0;
    this.introDustFired = false;
    this.lightningCooldown = 8 + Math.random() * 6;
    this.lightningFlashTimer = 0;
    this.lightningSegments = [];
    this.groundCracks = [];
    this.shrineBrazierCooldowns = [0, 0];
    this.shrineBrazierFlare = [0, 0];
    this.capParticles();
  }

  public ingestEvents(events: CombatEvent[]): void {
    for (const evt of events) {
      switch (evt.kind) {
        case 'clash':
          this.spawnClashBurst(evt.x, evt.y);
          this.spawnText(evt.x, evt.y - 30, 'CLASH!', '#fff078', 0.75);
          this.shockwaves.push({
            x: evt.x,
            y: evt.y,
            radius: 5,
            maxRadius: 62,
            life: 0.3,
            maxLife: 0.3,
            color: '#fff6cc',
          });
          this.shockwaves.push({
            x: evt.x,
            y: evt.y,
            radius: 3,
            maxRadius: 40,
            life: 0.22,
            maxLife: 0.22,
            color: '#ff9638',
          });
          break;
        case 'parry':
          this.spawnParryBurst(evt.x, evt.y);
          this.spawnText(
            evt.x,
            evt.y - 26,
            evt.amount && evt.amount > 0 ? `PERFECT! +${evt.amount}` : 'PERFECT!',
            evt.amount && evt.amount > 0 ? '#7effa0' : '#ffffff',
            0.66,
          );
          this.shockwaves.push({
            x: evt.x,
            y: evt.y,
            radius: 4,
            maxRadius: 36,
            life: 0.25,
            maxLife: 0.25,
            color: '#ffffff',
          });
          break;
        case 'block':
          this.spawnHitSparks(evt.x, evt.y, 12, '#fff0b8', evt.facing ?? 1, false);
          this.spawnText(evt.x, evt.y - 26, 'GUARD', '#e2e8f5', 0.42);
          break;
        case 'hit':
          this.spawnHitSparks(
            evt.x,
            evt.y,
            16,
            evt.attacker === 0 ? '#7ed5ff' : '#ff9a52',
            evt.facing ?? 1,
            false,
          );
          if (evt.amount) {
            this.spawnText(evt.x, evt.y - 24, `-${evt.amount}`, '#fff6e3', 0.48);
          }
          break;
        case 'heavyHit':
          this.spawnHitSparks(evt.x, evt.y, 28, '#ffd257', evt.facing ?? 1, true);
          if (evt.y >= FLOOR_Y - 48) {
            this.spawnGroundCrack(evt.x, 0.75);
          }
          this.shockwaves.push({
            x: evt.x,
            y: evt.y,
            radius: 3,
            maxRadius: 30,
            life: 0.22,
            maxLife: 0.22,
            color: '#ffae42',
          });
          if (evt.amount) {
            this.spawnText(evt.x, evt.y - 26, `-${evt.amount}!`, '#ffde6b', 0.58);
          }
          if (Math.random() < 0.45) {
            const quips = ['BONK!', 'OOF!', 'SHEESH!'];
            const q = quips[Math.floor(Math.random() * quips.length)];
            this.spawnText(evt.x + (Math.random() - 0.5) * 14, evt.y - 44, q, '#ffe985', 0.58);
          }
          break;
        case 'jump':
          this.spawnDust(evt.x, evt.y, 6, 1.0);
          this.applyClothImpulse(evt.x, evt.y - 10, (evt.facing ?? 1) * 55, -75, 130, true);
          break;
        case 'doubleJump':
          this.shockwaves.push({
            x: evt.x,
            y: evt.y + 8,
            radius: 3,
            maxRadius: 19,
            life: 0.22,
            maxLife: 0.22,
            color: '#d9eeff',
          });
          this.spawnDust(evt.x, evt.y + 6, 9, 1.25);
          this.applyClothImpulse(evt.x, evt.y, 120, -100, 165, true);
          break;
        case 'land':
          this.spawnDirectionalGroundDust(evt.x, evt.y, 5);
          this.applyClothImpulse(evt.x, evt.y - 8, 70, -40, 120, true);
          if (this.activeArenaId === 'stormy_rooftops') {
            this.spawnRainSplashTicks(evt.x, evt.y, 5);
          }
          break;
        case 'swing': {
          const dir = evt.facing ?? 1;
          this.pushAmbientParticles(evt.x + dir * 10, evt.y, 68, 82, dir);
          this.tryFlareShrineBraziers(evt.x + dir * 14, evt.y);
          this.applyClothImpulse(
            evt.x + dir * 16,
            evt.y - 18,
            dir * (evt.attackKind === 'heavy' ? 195 : 125),
            evt.attackKind === 'upSlash' ? -115 : -24,
            evt.attackKind === 'heavy' ? 175 : 145,
          );
          if (evt.attackKind === 'upSlash') {
            // Upward rising wind sparks
            for (let i = 0; i < 5; i++) {
              const vx = dir * (14 + Math.random() * 24);
              const vy = -90 - Math.random() * 95;
              this.spawnParticle('ember', {
                x: evt.x - dir * 8 + (Math.random() - 0.5) * 14,
                y: evt.y + 8 + Math.random() * 10,
                vx,
                vy,
                scale: 0.48 + (i % 2) * 0.2,
                rot: Math.atan2(vy, vx),
                alpha: 0.9,
                life: 0.22 + Math.random() * 0.16,
                maxLife: 0.38,
                gravity: -40,
                bounce: 0,
              });
            }
          } else if (evt.attackKind === 'heavy') {
            // Ground slam dust & golden warning sparks
            this.spawnDirectionalGroundDust(evt.x + dir * 10, evt.y + 20, 6);
            if (evt.y >= FLOOR_Y - 48) {
              this.spawnGroundCrack(evt.x + dir * 14, 0.8);
            }
            for (let i = 0; i < 5; i++) {
              this.spawnParticle('ember', {
                x: evt.x + dir * (4 + Math.random() * 14),
                y: evt.y - 6 + Math.random() * 12,
                vx: dir * (30 + Math.random() * 75),
                vy: -35 - Math.random() * 55,
                scale: 0.65 + Math.random() * 0.28,
                rot: Math.random() * Math.PI,
                vRot: (Math.random() - 0.5) * 6,
                alpha: 0.95,
                life: 0.2 + Math.random() * 0.16,
                maxLife: 0.36,
                gravity: 220,
                bounce: 0.2,
              });
            }
          } else {
            // Crisp quick slash ember wisps
            for (let i = 0; i < 3; i++) {
              this.spawnParticle('ember', {
                x: evt.x + (Math.random() - 0.5) * 8,
                y: evt.y + (Math.random() - 0.5) * 10,
                vx: dir * (55 + Math.random() * 65),
                vy: (Math.random() - 0.5) * 40,
                scale: 0.42 + Math.random() * 0.2,
                rot: Math.random() * Math.PI,
                alpha: 0.8,
                life: 0.14 + Math.random() * 0.1,
                maxLife: 0.24,
                gravity: 0,
                bounce: 0,
              });
            }
          }
          break;
        }
        case 'lunge':
        case 'dash': {
          const dir = evt.facing ?? 1;
          const isQuickDash = evt.kind === 'dash';
          this.pushAmbientParticles(evt.x, evt.y, 78, 95, dir);
          this.applyClothImpulse(evt.x, evt.y - 16, dir * (isQuickDash ? 210 : 185), -20, 190);
          this.spawnDirectionalGroundDust(evt.x, evt.y + 14, isQuickDash ? 4 : 5);
          this.shockwaves.push({
            x: evt.x + dir * 4,
            y: evt.y,
            radius: 3,
            maxRadius: isQuickDash ? 18 : 20,
            life: isQuickDash ? 0.17 : 0.2,
            maxLife: isQuickDash ? 0.17 : 0.2,
            color: isQuickDash ? '#b8f4ff' : '#9ce8ff',
          });
          // High-velocity horizontal speed sparks behind the dash/thrust
          for (let i = 0; i < (isQuickDash ? 6 : 5); i++) {
            this.spawnParticle('ember', {
              x: evt.x - dir * (3 + Math.random() * 14),
              y: evt.y - 10 + Math.random() * 20,
              vx: -dir * (85 + Math.random() * 115),
              vy: (Math.random() - 0.5) * 22,
              scale: 0.45 + (i % 2) * 0.22,
              rot: dir > 0 ? Math.PI : 0,
              alpha: 0.9,
              life: 0.16 + Math.random() * 0.12,
              maxLife: 0.28,
              gravity: 0,
              bounce: 0,
            });
          }
          break;
        }
        case 'step':
          this.spawnDust(evt.x, evt.y, 2, 0.5);
          if (this.activeArenaId === 'stormy_rooftops') {
            this.spawnRainSplashTicks(evt.x, evt.y, 3);
          }
          break;
        case 'ko':
          this.spawnClashBurst(evt.x, evt.y);
          this.shockwaves.push({
            x: evt.x,
            y: evt.y,
            radius: 5,
            maxRadius: 72,
            life: 0.45,
            maxLife: 0.45,
            color: '#ff694a',
          });
          break;
        case 'koSlam': {
          this.koSlamTimer = 1.15;
          const slamX = Math.round(this.lastCamX + VIEWPORT_W * 0.5);
          this.shockwaves.push({
            x: slamX,
            y: Math.round(ARENA_H * 0.43),
            radius: 8,
            maxRadius: 138,
            life: 0.42,
            maxLife: 0.42,
            color: '#ff5c4a',
          });
          this.shockwaves.push({
            x: slamX,
            y: Math.round(ARENA_H * 0.43),
            radius: 4,
            maxRadius: 90,
            life: 0.3,
            maxLife: 0.3,
            color: '#ffe27a',
          });
          break;
        }
        case 'birdBounce':
          this.spawnFeathers(evt.x, evt.y);
          this.spawnFeathers(evt.x + 2, evt.y - 3);
          this.shockwaves.push({
            x: evt.x,
            y: evt.y,
            radius: 3,
            maxRadius: 24,
            life: 0.28,
            maxLife: 0.28,
            color: evt.amount && evt.amount > 0 ? '#7effa0' : '#fff4d6',
          });
          this.spawnText(
            evt.x,
            evt.y - 14,
            evt.amount && evt.amount > 0 ? `+${Math.ceil(evt.amount / 2)} HP` : 'SPRING!',
            evt.amount && evt.amount > 0 ? '#7effa0' : '#fff4c2',
            0.56,
          );
          break;
        case 'powerSpawn':
          this.spawnPowerSparks(evt.x, evt.y - 12, evt.powerType ?? 'power', 8);
          break;
        case 'powerPickup': {
          const pType = evt.powerType ?? 'power';
          this.spawnPowerSparks(evt.x, evt.y, pType, 22);
          const meta = this.getPowerMeta(pType);
          this.shockwaves.push({
            x: evt.x,
            y: evt.y,
            radius: 4,
            maxRadius: 34,
            life: 0.28,
            maxLife: 0.28,
            color: meta.color,
          });
          this.spawnText(evt.x, evt.y - 16, meta.label, meta.text, 0.85);
          break;
        }
        case 'shieldBreak':
          this.spawnPowerSparks(evt.x, evt.y, 'shield', 24);
          this.shockwaves.push({
            x: evt.x,
            y: evt.y,
            radius: 4,
            maxRadius: 36,
            life: 0.26,
            maxLife: 0.26,
            color: '#ffe073',
          });
          this.spawnText(evt.x, evt.y - 16, 'WARDED!', '#ffe585', 0.65);
          break;
        case 'dinoRoar':
          this.applyClothImpulse(evt.x, evt.y - 18, 360, -90, 520, true);
          this.spawnText(evt.x, evt.y - 44, 'RAWR!!', '#7effa0', 1.25);
          this.shockwaves.push({
            x: evt.x,
            y: evt.y - 18,
            radius: 6,
            maxRadius: 92,
            life: 0.55,
            maxLife: 0.55,
            color: '#7effa0',
          });
          this.shockwaves.push({
            x: evt.x,
            y: evt.y - 18,
            radius: 4,
            maxRadius: 56,
            life: 0.38,
            maxLife: 0.38,
            color: '#ffd85c',
          });
          break;
        case 'lowHpMeme':
          this.spawnText(evt.x, evt.y - 40, 'BRUH...', '#ffe169', 0.95);
          break;
        case 'memeBonk':
          this.spawnText(evt.x, evt.y - 24, 'BONK!', '#ffe27a', 0.72);
          break;
        case 'rageReady': {
          const isWater = evt.element === 'water';
          this.spawnPowerSparks(evt.x, evt.y, isWater ? 'water' : 'rage', 20);
          if (isWater) {
            this.spawnWaterSplash(evt.x, evt.y, 16);
          }
          this.shockwaves.push({
            x: evt.x,
            y: evt.y + 12,
            radius: 4,
            maxRadius: 34,
            life: 0.34,
            maxLife: 0.34,
            color: isWater ? '#40d4ff' : '#ff5238',
          });
          this.spawnText(
            evt.x,
            evt.y - 34,
            isWater ? 'WATER READY!' : 'FIRE READY!',
            isWater ? '#7eeeff' : '#ffdd6b',
            0.76,
          );
          break;
        }
        case 'rageArt':
          this.applyClothImpulse(evt.x, evt.y - 18, 340, -80, 480, true);
          this.spawnText(evt.x, evt.y - 48, 'FIRE ART!!', '#ff5238', 1.1);
          this.shockwaves.push({
            x: evt.x,
            y: evt.y,
            radius: 8,
            maxRadius: 96,
            life: 0.55,
            maxLife: 0.55,
            color: '#ff6e38',
          });
          this.spawnClashBurst(evt.x, evt.y);
          break;
        case 'waterArt':
          this.applyClothImpulse(evt.x, evt.y - 18, 340, -80, 480, true);
          this.spawnText(evt.x, evt.y - 48, 'WATER ART!!', '#40d4ff', 1.1);
          this.shockwaves.push({
            x: evt.x,
            y: evt.y,
            radius: 8,
            maxRadius: 102,
            life: 0.58,
            maxLife: 0.58,
            color: '#22a7ff',
          });
          this.spawnWaterSplash(evt.x, evt.y, 38);
          break;
        case 'slimeSpawn':
          this.spawnSlimePuff(evt.x, evt.y, 10);
          break;
        case 'slimeBounce':
          this.spawnSlimePuff(evt.x, evt.y, 26);
          this.shockwaves.push({
            x: evt.x,
            y: evt.y,
            radius: 4,
            maxRadius: 34,
            life: 0.32,
            maxLife: 0.32,
            color: evt.amount && evt.amount > 0 ? '#7effa0' : '#6bffb0',
          });
          this.spawnText(
            evt.x,
            evt.y - 18,
            evt.amount && evt.amount > 0 ? `+${Math.ceil(evt.amount / 2)} HP` : 'MEGA JUMP!',
            evt.amount && evt.amount > 0 ? '#7effa0' : '#7effc0',
            0.72,
          );
          break;
        case 'bossTelegraph':
          this.shockwaves.push({
            x: evt.x,
            y: evt.y,
            radius: 4,
            maxRadius: 28,
            life: 0.24,
            maxLife: 0.24,
            color: '#ff3b30',
          });
          this.spawnPowerSparks(evt.x, evt.y, 'rage', 10);
          break;
        case 'bossSlam':
          this.applyClothImpulse(evt.x, evt.y - 8, 320, -110, 460, true);
          this.spawnGroundCrack(evt.x, 1.08);
          this.shockwaves.push({
            x: evt.x,
            y: evt.y,
            radius: 6,
            maxRadius: 68,
            life: 0.34,
            maxLife: 0.34,
            color: '#ff6e38',
          });
          // Wider low dust/ember shockwave skimming along the floor
          this.groundWaves.push({
            x: evt.x,
            y: FLOOR_Y - 2,
            halfW: 10,
            maxHalfW: 108,
            life: 0.38,
            maxLife: 0.38,
            color: this.activeArenaId === 'stormy_rooftops' ? '#a6c8e6' : '#ff8c42',
          });
          this.spawnDirectionalGroundDust(evt.x, FLOOR_Y, 6);
          this.spawnPowerSparks(evt.x, evt.y - 4, 'rage', 10);
          this.spawnText(evt.x, evt.y - 36, 'SLAM!', '#ffd85c', 0.85);
          break;
        case 'moonbeamCharge':
          this.shockwaves.push({
            x: evt.x,
            y: evt.y,
            radius: 6,
            maxRadius: 56,
            life: 0.42,
            maxLife: 0.42,
            color: '#6cf2ff',
          });
          this.spawnPowerSparks(evt.x, evt.y - 12, 'water', 16);
          this.spawnText(evt.x, evt.y - 46, 'MOONBEAM!', '#9df5ff', 1.0);
          break;
        case 'moonbeamFire':
          this.applyClothImpulse(evt.x, evt.y, 290, -45, 420, true);
          this.shockwaves.push({
            x: evt.x,
            y: evt.y,
            radius: 8,
            maxRadius: 68,
            life: 0.36,
            maxLife: 0.36,
            color: '#a469ff',
          });
          this.spawnPowerSparks(evt.x, evt.y, 'water', 22);
          break;
        case 'rexEnrage':
          this.applyClothImpulse(evt.x, evt.y - 20, 390, -120, 560, true);
          this.shockwaves.push({
            x: evt.x,
            y: evt.y - 20,
            radius: 10,
            maxRadius: 118,
            life: 0.58,
            maxLife: 0.58,
            color: '#ff2b3d',
          });
          this.shockwaves.push({
            x: evt.x,
            y: evt.y - 20,
            radius: 6,
            maxRadius: 84,
            life: 0.44,
            maxLife: 0.44,
            color: '#ffd85c',
          });
          this.spawnPowerSparks(evt.x, evt.y - 14, 'rage', 16);
          for (let i = 0; i < 12; i++) {
            this.spawnParticle('ember', {
              x: evt.x + (Math.random() - 0.5) * 56,
              y: evt.y - Math.random() * 18,
              vx: (Math.random() - 0.5) * 90,
              vy: -90 - Math.random() * 150,
              scale: 0.65 + Math.random() * 0.45,
              rot: Math.random() * Math.PI,
              vRot: (Math.random() - 0.5) * 4,
              alpha: 0.96,
              life: 0.55 + Math.random() * 0.45,
              maxLife: 1.0,
              gravity: -40,
              bounce: 0,
            });
          }
          this.spawnText(evt.x, evt.y - 68, 'ENRAGED!', '#ff6b4a', 1.15);
          break;
        case 'rexStep':
          this.applyClothImpulse(evt.x, evt.y - 6, 125, -35, 240, true);
          for (let i = 0; i < 6; i++) {
            const side = i % 2 === 0 ? -1 : 1;
            this.spawnParticle(i === 0 ? 'ember' : 'dust', {
              x: evt.x + side * (6 + Math.random() * 14),
              y: evt.y - 2,
              vx: side * (18 + Math.random() * 52),
              vy: -14 - Math.random() * 38,
              scale: i === 0 ? 0.68 : 0.72 + Math.random() * 0.42,
              rot: Math.random() * Math.PI * 2,
              vRot: side * (1.2 + Math.random() * 2.2),
              alpha: i === 0 ? 0.95 : 0.85,
              life: 0.28 + Math.random() * 0.22,
              maxLife: 0.5,
              gravity: 120,
              bounce: 0.25,
              grow: i === 0 ? 0 : 0.55,
            });
          }
          break;
        case 'propBreak':
          this.spawnPropBreakParticles(
            evt.x,
            evt.y,
            evt.propKind ?? 'crate',
            evt.arenaId ?? 'moonlit_pagoda',
          );
          this.shockwaves.push({
            x: evt.x,
            y: evt.y,
            radius: 3,
            maxRadius: evt.propKind === 'lantern' ? 22 : 18,
            life: 0.22,
            maxLife: 0.22,
            color:
              evt.propKind === 'lantern'
                ? evt.arenaId === 'blood_moon_shrine'
                  ? '#ff7a45'
                  : '#ffd166'
                : '#d8b482',
          });
          break;
        case 'propDropPickup': {
          const dropType: PropDropType = evt.propDropType ?? 'heal';
          const col =
            dropType === 'heal'
              ? '#7effa0'
              : dropType === 'stamina'
                ? '#7eeeff'
                : '#ffdd6b';
          const label =
            dropType === 'heal'
              ? `+${Math.ceil((evt.amount ?? 0) / 2)} HP`
              : dropType === 'stamina'
                ? '+1 DASH'
                : '+20% ART';
          this.spawnDropPickupSparks(evt.x, evt.y, col, 10);
          this.spawnText(evt.x, evt.y - 12, label, col, 0.72);
          break;
        }
        case 'taikoBounce': {
          const ringColor =
            evt.arenaId === 'stormy_rooftops'
              ? '#8ed8ff'
              : evt.arenaId === 'blood_moon_shrine'
                ? '#ff6b52'
                : '#ffd978';
          this.shockwaves.push({
            x: evt.x,
            y: evt.y,
            radius: 6,
            maxRadius: 34,
            life: 0.28,
            maxLife: 0.28,
            color: ringColor,
          });
          this.spawnTaikoBounceParticles(evt.x, evt.y, evt.arenaId ?? 'moonlit_pagoda');
          this.spawnDirectionalGroundDust(evt.x, evt.y, 4);
          break;
        }
      }
    }
    this.capParticles();
  }

  private getPowerMeta(type: PowerUpType): { color: string; bg: string; text: string; label: string } {
    switch (type) {
      case 'heal':
        return { color: '#45e69a', bg: '#184735', text: '#8cffc7', label: '+25 HP!' };
      case 'power':
        return { color: '#ff7043', bg: '#571e1a', text: '#ffbc6b', label: 'FURY!' };
      case 'speed':
        return { color: '#4dd2ff', bg: '#163c54', text: '#9eeeff', label: 'SWIFT!' };
      case 'shield':
        return { color: '#ffd147', bg: '#4f3a15', text: '#fff0a6', label: 'WARD!' };
      case 'rage':
        return { color: '#ff3b30', bg: '#4a1214', text: '#ffdd6b', label: '+45 FIRE!' };
      case 'water':
        return { color: '#1ea7ff', bg: '#0e2c4a', text: '#b8f4ff', label: '+45 WATER!' };
    }
  }

  private spawnWaterSplash(x: number, y: number, count: number): void {
    const n = Math.min(count, 14);
    for (let i = 0; i < n; i++) {
      const ang = (Math.PI * 2 * i) / n + (Math.random() - 0.5) * 0.3;
      const spd = 55 + Math.random() * 175;
      this.spawnParticle(i % 3 === 0 ? 'dust' : 'rain', {
        x: x + (Math.random() - 0.5) * 24,
        y: y + (Math.random() - 0.5) * 14,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 65,
        scale: i % 3 === 0 ? 0.65 + Math.random() * 0.3 : 0.48 + Math.random() * 0.35,
        rot: ang + Math.PI * 0.5,
        vRot: (Math.random() - 0.5) * 3,
        alpha: 0.9,
        life: 0.3 + Math.random() * 0.35,
        maxLife: 0.65,
        gravity: 340,
        bounce: 0.25,
      });
    }
  }

  private spawnSlimePuff(x: number, y: number, count: number): void {
    const n = Math.min(count, 10);
    for (let i = 0; i < n; i++) {
      this.spawnParticle(i % 2 === 0 ? 'dust' : 'ember', {
        x: x + (Math.random() - 0.5) * 18,
        y: y - 2,
        vx: (Math.random() - 0.5) * 105,
        vy: -35 - Math.random() * 95,
        scale: i % 2 === 0 ? 0.6 + Math.random() * 0.35 : 0.45 + Math.random() * 0.25,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 4,
        alpha: 0.9,
        life: 0.32 + Math.random() * 0.3,
        maxLife: 0.62,
        gravity: 220,
        bounce: 0.35,
        grow: i % 2 === 0 ? 0.45 : 0,
      });
    }
  }

  private spawnFeathers(x: number, y: number): void {
    for (let i = 0; i < 8; i++) {
      this.spawnParticle('petal', {
        x: x + (Math.random() - 0.5) * 14,
        y: y + (Math.random() - 0.5) * 6,
        vx: (Math.random() - 0.5) * 90,
        vy: -20 - Math.random() * 65,
        scale: 0.68 + Math.random() * 0.38,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 5,
        alpha: 0.92,
        life: 0.55 + Math.random() * 0.4,
        maxLife: 0.95,
        gravity: 85,
        bounce: 0.2,
      });
    }
  }

  private spawnPowerSparks(x: number, y: number, type: PowerUpType, count: number): void {
    const n = Math.min(count, 16);
    for (let i = 0; i < n; i++) {
      const ang = (Math.PI * 2 * i) / n + (Math.random() - 0.5) * 0.3;
      const spd = 45 + Math.random() * 125;
      this.spawnParticle('ember', {
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 18,
        scale: 0.5 + Math.random() * 0.38,
        rot: ang,
        vRot: (Math.random() - 0.5) * 6,
        alpha: 0.96,
        life: 0.28 + Math.random() * 0.32,
        maxLife: 0.6,
        gravity: type === 'heal' ? -60 : 120,
        bounce: 0.3,
      });
    }
  }

  private spawnPropBreakParticles(
    x: number,
    y: number,
    kind: BreakablePropKind,
    _arenaId: ArenaId,
  ): void {
    const count = 8;
    for (let i = 0; i < count; i++) {
      const ang = -Math.PI * 0.15 - Math.random() * Math.PI * 0.7;
      const spd = 48 + Math.random() * 98;
      const isCrate = kind === 'crate';
      const pType: ParticleType = isCrate
        ? i < 6
          ? 'splinter'
          : 'dust'
        : i < 5
          ? 'ember'
          : i < 7
            ? 'splinter'
            : 'dust';
      this.spawnParticle(pType, {
        x: x + (Math.random() - 0.5) * 10,
        y: y + (Math.random() - 0.5) * 10,
        vx: Math.cos(ang) * spd + (Math.random() - 0.5) * 32,
        vy: Math.sin(ang) * spd - 24,
        scale: pType === 'splinter' ? 0.8 + Math.random() * 0.45 : 0.68 + Math.random() * 0.32,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 14,
        alpha: 0.98,
        life: 0.36 + Math.random() * 0.32,
        maxLife: 0.68,
        gravity: pType === 'dust' ? 85 : 340,
        bounce: pType === 'splinter' ? 0.36 : 0.28,
        grow: pType === 'dust' ? 0.5 : 0,
      });
    }
  }

  private spawnDropPickupSparks(
    x: number,
    y: number,
    _color: string,
    count: number,
  ): void {
    const n = Math.min(count, 8);
    for (let i = 0; i < n; i++) {
      const ang = (Math.PI * 2 * i) / n + (Math.random() - 0.5) * 0.25;
      const spd = 34 + Math.random() * 68;
      this.spawnParticle('ember', {
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 16,
        scale: 0.48 + (i % 2) * 0.22,
        rot: ang,
        alpha: 0.95,
        life: 0.22 + Math.random() * 0.22,
        maxLife: 0.44,
        gravity: 60,
        bounce: 0.2,
      });
    }
  }

  private spawnTaikoBounceParticles(x: number, y: number, _arenaId: ArenaId): void {
    const count = 6;
    for (let i = 0; i < count; i++) {
      const side = i < 3 ? -1 : 1;
      const spread = ((i % 3) + 0.5) / 3;
      const pType: ParticleType = i % 3 === 0 ? 'dust' : 'ember';
      this.spawnParticle(pType, {
        x: x + side * (5 + Math.random() * 7),
        y: y + 1,
        vx: side * (22 + spread * 46),
        vy: -28 - Math.random() * 44,
        scale: pType === 'dust' ? 0.65 + Math.random() * 0.25 : 0.48 + Math.random() * 0.22,
        rot: Math.random() * Math.PI * 2,
        vRot: side * (1.8 + Math.random() * 2.5),
        alpha: 0.92,
        life: 0.26 + Math.random() * 0.18,
        maxLife: 0.44,
        gravity: 190,
        bounce: 0.2,
        grow: pType === 'dust' ? 0.45 : 0,
      });
    }
  }

  private spawnDirectionalGroundDust(x: number, y: number, count = 5): void {
    const n = Math.min(count, 6);
    for (let i = 0; i < n; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const spd = 28 + Math.random() * 44;
      this.spawnParticle('dust', {
        x: x + side * (2 + Math.random() * 6),
        y: y - 3,
        vx: side * spd,
        vy: -12 - Math.random() * 20,
        scale: 0.58 + (i % 3) * 0.18,
        rot: Math.random() * Math.PI * 2,
        vRot: side * (1.2 + Math.random() * 1.8),
        alpha: 0.85,
        life: 0.22 + Math.random() * 0.16,
        maxLife: 0.38,
        gravity: 115,
        bounce: 0,
        grow: 0.65,
      });
    }
  }

  private spawnRainSplashTicks(x: number, y: number, count: number): void {
    const n = Math.min(count, 4);
    for (let i = 0; i < n; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      this.spawnParticle('rain', {
        x: x + (Math.random() - 0.5) * 10,
        y: y - 2,
        vx: side * (18 + Math.random() * 34),
        vy: -28 - Math.random() * 28,
        scale: 0.35 + (i % 2) * 0.15,
        rot: side * 0.55,
        alpha: 0.72,
        life: 0.14 + Math.random() * 0.08,
        maxLife: 0.22,
        gravity: 260,
        bounce: 0,
      });
    }
  }

  private pushAmbientParticles(
    x: number,
    y: number,
    radius: number,
    strength: number,
    dirBias = 0,
  ): void {
    for (const type of ['petal', 'ember'] as const) {
      const pool = this.particlePools[type];
      for (let i = 0; i < pool.length; i++) {
        const p = pool[i];
        if (!p.active) continue;
        const dx = p.x - x;
        const dy = p.y - y;
        const dist = Math.hypot(dx, dy);
        if (dist > 0.1 && dist < radius) {
          const falloff = 1 - dist / radius;
          p.vx += ((dx / dist) * strength + dirBias * 38) * falloff;
          p.vy += ((dy / dist) * strength - 18) * falloff;
          p.vRot += dirBias * 3.5 * falloff;
        }
      }
    }
  }

  private tryFlareShrineBraziers(x: number, y: number): void {
    if (this.activeArenaId !== 'blood_moon_shrine') return;
    for (let i = 0; i < this.shrineBrazierXs.length; i++) {
      if (this.shrineBrazierCooldowns[i] > 0) continue;
      const bx = this.shrineBrazierXs[i];
      if (Math.abs(x - bx) <= 58 && Math.abs(y - (FLOOR_Y - 14)) <= 56) {
        this.shrineBrazierCooldowns[i] = 3.0;
        this.shrineBrazierFlare[i] = 0.48;
        for (let k = 0; k < 6; k++) {
          this.spawnParticle('ember', {
            x: bx + (Math.random() - 0.5) * 10,
            y: FLOOR_Y - 14,
            vx: (Math.random() - 0.5) * 58,
            vy: -42 - Math.random() * 68,
            scale: 0.55 + Math.random() * 0.35,
            rot: Math.random() * Math.PI,
            vRot: (Math.random() - 0.5) * 5,
            alpha: 0.95,
            life: 0.42 + Math.random() * 0.34,
            maxLife: 0.76,
            gravity: -28,
            bounce: 0,
          });
        }
      }
    }
  }

  private spawnClashBurst(x: number, y: number): void {
    const n = 22;
    for (let i = 0; i < n; i++) {
      const ang = (Math.PI * 2 * i) / n + (Math.random() - 0.5) * 0.28;
      const spd = 85 + Math.random() * 245;
      this.spawnParticle(i % 5 === 0 ? 'dust' : 'ember', {
        x: x + (Math.random() - 0.5) * 6,
        y: y + (Math.random() - 0.5) * 6,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 42,
        scale: i % 5 === 0 ? 0.85 : 0.62 + Math.random() * 0.45,
        rot: ang,
        vRot: (Math.random() - 0.5) * 8,
        alpha: 1,
        life: 0.3 + Math.random() * 0.42,
        maxLife: 0.72,
        gravity: 340,
        bounce: 0.45,
        grow: i % 5 === 0 ? 0.6 : 0,
      });
    }
  }

  private spawnParryBurst(x: number, y: number): void {
    const n = 14;
    for (let i = 0; i < n; i++) {
      const ang = (Math.PI * 2 * i) / n;
      const spd = 70 + Math.random() * 145;
      this.spawnParticle('ember', {
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 20,
        scale: 0.55 + Math.random() * 0.35,
        rot: ang,
        vRot: (Math.random() - 0.5) * 6,
        alpha: 1,
        life: 0.28 + Math.random() * 0.26,
        maxLife: 0.54,
        gravity: 220,
        bounce: 0.4,
      });
    }
  }

  private spawnHitSparks(
    x: number,
    y: number,
    count: number,
    _tint: string,
    dir: 1 | -1,
    heavy: boolean,
  ): void {
    const n = Math.min(count, heavy ? 12 : 8);
    for (let i = 0; i < n; i++) {
      const spread = (Math.random() - 0.5) * 1.4;
      const ang = (dir === 1 ? 0 : Math.PI) + spread;
      const spd = (heavy ? 85 : 55) + Math.random() * (heavy ? 185 : 120);
      this.spawnParticle('ember', {
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 24,
        scale: heavy ? 0.62 + Math.random() * 0.38 : 0.45 + Math.random() * 0.28,
        rot: ang,
        vRot: (Math.random() - 0.5) * 7,
        alpha: 1,
        life: 0.18 + Math.random() * (heavy ? 0.32 : 0.22),
        maxLife: 0.5,
        gravity: 340,
        bounce: 0.38,
      });
    }
  }

  private spawnDust(x: number, y: number, count: number, scale: number): void {
    const n = Math.min(count, 5);
    for (let i = 0; i < n; i++) {
      this.spawnParticle('dust', {
        x: x + (Math.random() - 0.5) * 12,
        y: y - 2,
        vx: (Math.random() - 0.5) * 58 * scale,
        vy: -12 - Math.random() * 28 * scale,
        scale: 0.45 + scale * 0.32 + Math.random() * 0.18,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 2.5,
        alpha: 0.82,
        life: 0.24 + Math.random() * 0.22,
        maxLife: 0.46,
        gravity: 40,
        bounce: 0,
        grow: 0.55,
      });
    }
  }

  private spawnText(x: number, y: number, text: string, color: string, life: number): void {
    this.texts.push({
      x: Math.max(36, Math.min(WORLD_W - 36, x)),
      y: Math.max(34, y - 6),
      vy: -38,
      text,
      color,
      life,
      maxLife: life,
    });
  }

  public updateVisuals(match: MatchState, rawDt: number): void {
    const dt = Math.min(rawDt, 0.05);
    this.worldTime += dt;

    // Update billowing scarves even during slight motion
    for (let i = 0; i < 2; i++) {
      const f = match.fighters[i];
      const nodes = this.scarves[i];
      const anchorX = f.x - f.facing * 4;
      const anchorY = f.y - (f.pose === 'ko' ? 8 : 23) + Math.sin(this.worldTime * 5 + i) * 0.8;
      nodes[0].x = anchorX;
      nodes[0].y = anchorY;
      for (let n = 1; n < nodes.length; n++) {
        const prev = nodes[n - 1];
        const cur = nodes[n];
        // Wind drags backward + slight gentle wave
        cur.x += (-f.facing * 24 - 16 - f.vx * 0.14) * dt;
        cur.y += (Math.sin(this.worldTime * 11 + n * 0.8 + i * 2) * 18 + 6) * dt;
        const dx = cur.x - prev.x;
        const dy = cur.y - prev.y;
        const dist = Math.hypot(dx, dy) || 0.001;
        const maxLen = 3.6;
        if (dist > maxLen) {
          cur.x = prev.x + (dx / dist) * maxLen;
          cur.y = prev.y + (dy / dist) * maxLen;
        }
      }
    }

    // Update Verlet cloth physics for hanging silk banners & spring lanterns
    const cDt = Math.min(dt, 0.033);
    const dt2 = cDt * cDt;
    const isStormy = this.activeArenaId === 'stormy_rooftops';
    const isCrimson = this.activeArenaId === 'blood_moon_shrine';
    const windBase = isStormy ? 26 : isCrimson ? 14 : 9;
    const windAmp = isStormy ? 30 : isCrimson ? 16 : 12;
    const windFreq = isStormy ? 3.2 : isCrimson ? 2.3 : 1.7;
    const allUnits: FighterState[] = match.extraEnemies
      ? [...match.fighters, ...match.extraEnemies]
      : match.fighters;

    for (const banner of this.silkBanners) {
      const nodes = banner.nodes;
      nodes[0].x = banner.anchorX;
      nodes[0].y = banner.anchorY;
      nodes[0].oldX = banner.anchorX;
      nodes[0].oldY = banner.anchorY;
      for (let i = 1; i < nodes.length; i++) {
        const n = nodes[i];
        const vx = Math.max(-7, Math.min(7, (n.x - n.oldX) * 0.935));
        const vy = Math.max(-7, Math.min(7, (n.y - n.oldY) * 0.935));
        n.oldX = n.x;
        n.oldY = n.y;
        const gust =
          windBase +
          Math.sin(this.worldTime * windFreq + banner.phase + i * 0.65) * windAmp +
          Math.sin(this.worldTime * (windFreq * 2.1) + i * 1.15 + banner.phase) * (windAmp * 0.42);
        let ax = gust * (0.55 + i * 0.16);
        let ay = 420;
        // Subtle continuous slipstream when fighters dash/move/jump close to a banner
        for (let u = 0; u < allUnits.length; u++) {
          const f = allUnits[u];
          const speed = Math.abs(f.vx);
          if (speed < 85 && (f.dashTimer ?? 0) <= 0 && f.grounded) continue;
          const dx = n.x - f.x;
          const dy = n.y - (f.y - 22);
          const dist = Math.hypot(dx, dy);
          if (dist < 105) {
            const p = (1 - dist / 105) * (0.5 + i * 0.12);
            ax += f.vx * 1.2 * p;
            ay += f.vy * 0.25 * p;
          }
        }
        n.x += vx + ax * dt2;
        n.y += vy + ay * dt2;
      }
      // Relax distance constraints (3 passes) so cloth stays crisp and never stretches
      const maxSwayX = banner.segLen * (nodes.length - 1) * 0.72;
      for (let iter = 0; iter < 3; iter++) {
        nodes[0].x = banner.anchorX;
        nodes[0].y = banner.anchorY;
        for (let i = 1; i < nodes.length; i++) {
          const prev = nodes[i - 1];
          const cur = nodes[i];
          const dx = cur.x - prev.x;
          const dy = cur.y - prev.y;
          const dist = Math.hypot(dx, dy) || 0.001;
          const diff = (dist - banner.segLen) / dist;
          if (i === 1) {
            cur.x -= dx * diff;
            cur.y -= dy * diff;
          } else {
            prev.x += dx * diff * 0.25;
            prev.y += dy * diff * 0.25;
            cur.x -= dx * diff * 0.75;
            cur.y -= dy * diff * 0.75;
          }
          cur.x = Math.max(
            banner.anchorX - maxSwayX,
            Math.min(banner.anchorX + maxSwayX, cur.x),
          );
          if (cur.y < banner.anchorY + 2) cur.y = banner.anchorY + 2;
        }
      }
    }

    // Damped spring pendulum update for hanging paper lanterns
    for (const l of this.lanternSprings) {
      const targetWave =
        Math.sin(this.worldTime * (isStormy ? 2.9 : 1.9) + l.phase) * (isStormy ? 0.14 : 0.075);
      let torque = -24 * (l.angle - targetWave) - 3.2 * l.angVel;
      for (let u = 0; u < allUnits.length; u++) {
        const f = allUnits[u];
        if (Math.abs(f.vx) < 95 && (f.dashTimer ?? 0) <= 0) continue;
        const dist = Math.hypot(l.x - f.x, l.y - (f.y - 22));
        if (dist < 115) {
          torque += f.vx * 0.008 * (1 - dist / 115);
        }
      }
      l.angVel += torque * cDt;
      l.angle = Math.max(-0.42, Math.min(0.42, l.angle + l.angVel * cDt));
    }

    // Lunge afterimages
    this.afterimageTimer += dt;
    if (this.afterimageTimer >= 0.025) {
      this.afterimageTimer = 0;
      for (let i = 0; i < 2; i++) {
        const f = match.fighters[i];
        const isQuickDash = (f.dashTimer ?? 0) > 0;
        const isShadowDash =
          f.bossId === 'shadow_shogun' &&
          (Math.abs(f.vx) > 130 || !f.grounded || f.attackKind === 'lunge');
        if (isQuickDash || f.attackKind === 'lunge' || f.doubleJumpSpin > 0.25 || isShadowDash) {
          this.afterimages[i].push({
            x: f.x,
            y: f.y,
            facing: f.facing,
            alpha: isQuickDash ? 0.65 : isShadowDash ? 0.48 : 0.55,
            pose: f.pose,
            attackKind: f.attackKind,
            isDash: isQuickDash,
          });
        }
      }
    }
    for (let i = 0; i < 2; i++) {
      this.afterimages[i] = this.afterimages[i].filter((img) => {
        img.alpha -= dt * 3.4;
        return img.alpha > 0;
      });
    }

    // Update reactive arena timers (lightning & Blood Moon Shrine brazier flare cooldowns)
    if (this.activeArenaId === 'stormy_rooftops') {
      if (this.lightningFlashTimer > 0) {
        this.lightningFlashTimer = Math.max(0, this.lightningFlashTimer - dt);
        if (this.lightningFlashTimer === 0) {
          this.lightningSegments = [];
        }
      } else {
        this.lightningCooldown -= dt;
        if (this.lightningCooldown <= 0) {
          this.lightningFlashTimer = 0.22;
          this.lightningSegments = this.generateLightningBolt();
          this.lightningCooldown = 8 + Math.random() * 6;
        }
      }
    } else {
      this.lightningFlashTimer = 0;
      this.lightningSegments = [];
    }
    for (let i = this.groundCracks.length - 1; i >= 0; i--) {
      const c = this.groundCracks[i];
      c.life -= dt;
      if (c.life <= 0) {
        this.groundCracks.splice(i, 1);
      }
    }
    for (let i = 0; i < 2; i++) {
      if (this.shrineBrazierCooldowns[i] > 0) {
        this.shrineBrazierCooldowns[i] = Math.max(0, this.shrineBrazierCooldowns[i] - dt);
      }
      if (this.shrineBrazierFlare[i] > 0) {
        this.shrineBrazierFlare[i] = Math.max(0, this.shrineBrazierFlare[i] - dt);
      }
    }

    // Ambient petals, rain streaks & brazier embers (strictly pooled & capped at 60 total)
    this.ambientTimer += dt;
    if (this.ambientTimer >= 0.14) {
      this.ambientTimer = 0;
      if (this.activeParticleCount < this.MAX_PARTICLES - 8) {
        if (this.activeArenaId === 'moonlit_pagoda') {
          this.spawnParticle('petal', {
            x: Math.random() * (WORLD_W + 40),
            y: 12 + Math.random() * 140,
            vx: -14 - Math.random() * 12,
            vy: 11 + Math.random() * 9,
            scale: 0.72 + Math.random() * 0.48,
            rot: Math.random() * Math.PI * 2,
            vRot: (Math.random() - 0.5) * 2.4,
            alpha: 0.78 + Math.random() * 0.2,
            life: 6 + Math.random() * 3,
            maxLife: 9,
            gravity: 0,
            bounce: 0,
            ambient: true,
          });
        } else if (this.activeArenaId === 'blood_moon_shrine') {
          const brazierSpots = [
            this.shrineBrazierXs[0],
            this.shrineBrazierXs[1],
            WORLD_OFFSET + 46,
            WORLD_W - WORLD_OFFSET - 46,
          ];
          const brazierX = brazierSpots[Math.floor(Math.random() * brazierSpots.length)];
          this.spawnParticle('ember', {
            x: brazierX + (Math.random() - 0.5) * 16,
            y: FLOOR_Y - 14,
            vx: (Math.random() - 0.5) * 18 - 4,
            vy: -22 - Math.random() * 28,
            scale: 0.42 + Math.random() * 0.34,
            rot: Math.random() * Math.PI,
            vRot: (Math.random() - 0.5) * 2.5,
            alpha: 0.72 + Math.random() * 0.22,
            life: 0.85 + Math.random() * 0.65,
            maxLife: 1.5,
            gravity: -14,
            bounce: 0,
            ambient: true,
          });
        }
      }
    }

    // Pooled diagonal rain streaks for Stormy Rooftops
    if (this.activeArenaId === 'stormy_rooftops') {
      this.rainAmbientTimer += dt;
      if (this.rainAmbientTimer >= 0.055) {
        this.rainAmbientTimer = 0;
        if (this.activeParticleCount < this.MAX_PARTICLES - 10) {
          const spawnX = this.lastCamX - 24 + Math.random() * (VIEWPORT_W + 96);
          const speedMult = 0.86 + Math.random() * 0.36;
          this.spawnParticle('rain', {
            x: spawnX,
            y: -14 - Math.random() * 22,
            vx: -74 * speedMult,
            vy: 235 * speedMult,
            scale: 0.72 + Math.random() * 0.48,
            rot: 0.305,
            alpha: 0.24 + Math.random() * 0.24,
            life: 1.5,
            maxLife: 1.5,
            gravity: 0,
            bounce: 0,
            ambient: true,
          });
        }
      }
    }

    // Update fixed-size particle pools in place (zero GC allocations)
    for (let tIdx = 0; tIdx < PARTICLE_TYPES.length; tIdx++) {
      const type = PARTICLE_TYPES[tIdx];
      const pool = this.particlePools[type];
      for (let i = 0; i < pool.length; i++) {
        const p = pool[i];
        if (!p.active) continue;
        p.life -= dt;
        if (p.life <= 0) {
          this.deactivateParticle(p);
          continue;
        }
        if (type === 'petal') {
          if (p.gravity > 0) {
            // Feather / airborne flutter
            p.vy += p.gravity * dt;
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.rot += p.vRot * dt;
            if (p.y >= FLOOR_Y) {
              p.y = FLOOR_Y;
              p.vy = -p.vy * p.bounce;
              p.vx *= 0.75;
            }
          } else {
            // Gently damp any dash/slash swirl impulse back toward calm drift
            p.vx += (-14 - p.vx) * Math.min(1, dt * 1.9);
            p.vy += (14 - p.vy) * Math.min(1, dt * 1.9);
            p.x += (p.vx + Math.sin(this.worldTime * 2.4 + i) * 10) * dt;
            p.y += p.vy * dt;
            p.rot += (p.vRot + Math.sin(this.worldTime * 1.8 + i) * 0.6) * dt;
            if (p.y > FLOOR_Y + 2 || p.x < -12 || p.x > WORLD_W + 20) {
              this.deactivateParticle(p);
            }
          }
          continue;
        }
        p.vy += p.gravity * dt;
        if (p.drag > 0) {
          const damp = Math.max(0, 1 - p.drag * dt);
          p.vx *= damp;
          p.vy *= damp;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rot += p.vRot * dt;
        if (p.grow !== 0) {
          p.scale += p.grow * dt;
        }
        if (type === 'rain' && p.y >= FLOOR_Y) {
          this.deactivateParticle(p);
          continue;
        }
        if ((type === 'ember' || type === 'splinter') && p.y >= FLOOR_Y) {
          p.y = FLOOR_Y;
          p.vy = -p.vy * p.bounce;
          p.vx *= 0.72;
          p.vRot *= 0.6;
        }
      }
    }

    // Shockwaves
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const s = this.shockwaves[i];
      s.life -= dt;
      if (s.life <= 0) {
        this.shockwaves.splice(i, 1);
        continue;
      }
      const prog = 1 - s.life / s.maxLife;
      s.radius = s.maxRadius * (1 - Math.pow(1 - prog, 2.2));
    }

    // Low floor shockwaves (boss slams)
    for (let i = this.groundWaves.length - 1; i >= 0; i--) {
      const gw = this.groundWaves[i];
      gw.life -= dt;
      if (gw.life <= 0) {
        this.groundWaves.splice(i, 1);
        continue;
      }
      const prog = 1 - gw.life / gw.maxLife;
      gw.halfW = gw.maxHalfW * (1 - Math.pow(1 - prog, 2.4));
    }

    // Floating texts
    for (let i = this.texts.length - 1; i >= 0; i--) {
      const t = this.texts[i];
      t.life -= dt;
      t.y += t.vy * dt;
      t.vy *= 0.92;
      if (t.life <= 0) this.texts.splice(i, 1);
    }

    // Track INTRO -> FIGHT transition for crisp arcade starting burst!
    if (this.fightPopTimer > 0) {
      this.fightPopTimer = Math.max(0, this.fightPopTimer - dt);
    }
    if (this.koSlamTimer > 0) {
      this.koSlamTimer = Math.max(0, this.koSlamTimer - dt);
    }
    if (match.roundPhase !== 'KO') {
      this.koSlamTimer = 0;
    }
    if (this.prevRoundPhase !== 'INTRO' && match.roundPhase === 'INTRO') {
      this.introDustFired = false;
    } else if (this.prevRoundPhase === 'INTRO' && match.roundPhase === 'FIGHT') {
      this.fightPopTimer = 0.62;
      this.shockwaves.push({
        x: (match.cameraX ?? WORLD_OFFSET) + VIEWPORT_W * 0.5,
        y: ARENA_H * 0.46,
        radius: 10,
        maxRadius: 120,
        life: 0.42,
        maxLife: 0.42,
        color: '#ffe27a',
      });
    }
    this.prevRoundPhase = match.roundPhase;
  }

  public render(ctx: CanvasRenderingContext2D, match: MatchState, isDemo = false): void {
    ctx.imageSmoothingEnabled = false;
    ctx.save();

    // Camera shake offset (integer snapped for crisp pixels)
    const sx = Math.round(match.shakeX);
    const sy = Math.round(match.shakeY);
    ctx.translate(sx, sy);

    const camX = Math.max(0, Math.min(WORLD_W - VIEWPORT_W, match.cameraX ?? WORLD_OFFSET));
    this.lastCamX = camX;
    const camXInt = Math.round(camX);
    const camOffset = camX - WORLD_OFFSET;
    const arena = getActiveArena(match, isDemo);
    if (this.activeArenaId !== arena.id) {
      this.activeArenaId = arena.id;
      if (arena.id !== 'moonlit_pagoda') {
        this.clearParticlePool('petal');
      }
      if (arena.id !== 'stormy_rooftops') {
        this.clearParticlePool('rain');
      }
    }

    if (arena.id === 'blood_moon_shrine') {
      this.drawBloodMoonShrineBackground(ctx, match);
    } else if (arena.id === 'stormy_rooftops') {
      this.drawStormyRooftopsBackground(ctx, match);
    } else if (arena.id === 'moonlit_pagoda') {
      this.drawMoonlitPagodaBackground(ctx, match);
    } else {
      // Layer 1 (Far, 0.1x scroll): Sky, twinkling stars, moon with stepped pixel halo, drifting clouds
      this.drawSkyAndMoon(ctx, camOffset, arena);
      // Layer 2 (Mid, 0.35x scroll): Hazy mountain ridges, distant pagoda silhouette & balustrade
      this.drawMountainsAndCitadel(ctx, camOffset, arena);
    }
    // Smoothly recedes the BLADEBOUND title wordmark into a barely-visible back-screen watermark on match start
    if (!isDemo) {
      this.drawBackdropBrandWatermark(ctx, match, camOffset);
    }
    // Subtle volumetric diagonal god rays (behind platforms & fighters, in front of background)
    this.drawGodRays(ctx, arena, camOffset);
    this.drawAmbientBackdropParticles(ctx, arena, camOffset);

    // Layer 3 (Foreground, 1.0x scroll): World-space arena, lanterns, braziers, fighters & combat FX
    ctx.save();
    ctx.translate(-camXInt, 0);

    this.drawHangingLanterns(ctx, arena);
    this.drawHangingSilkBanners(ctx, arena);
    this.drawArenaFloorAndPlatforms(ctx, arena, match.platforms ?? PLATFORMS);
    this.drawFloorReflections(ctx, arena, match, camXInt, camOffset, isDemo);
    this.drawGroundCracks(ctx, arena);
    this.drawBraziers(ctx);
    if (arena.id === 'blood_moon_shrine') {
      this.drawShrineBraziers(ctx);
    }

    // Interactive arena breakable props (crates & lanterns) and reward drops
    this.drawBreakableProps(ctx, match.breakableProps ?? []);
    this.drawPropDrops(ctx, match.propDrops ?? []);
    this.drawTaikoDrums(ctx, match.taikoDrums ?? []);

    // Interactive spring-bounce spirit birds
    this.drawBirds(ctx, match.birds);

    // Interactive ground Spirit Slimes (mega high jump!)
    this.drawSlimes(ctx, match.slimes ?? []);

    // Interactive descending / resting power-up relic crates
    this.drawPowerBlocks(ctx, match.powerBlocks);

    // Subtle ground shadows under fighters (including extra gauntlet enemies)
    const allFighters: FighterState[] = match.extraEnemies
      ? [...match.fighters, ...match.extraEnemies]
      : [...match.fighters];

    // Dramatic elemental spotlight tint when someone casts Fire Art or Water Art!
    const rageCasters = allFighters.filter(
      (f) => f.pose !== 'ko' && (f.attackKind === 'rage' || f.attackKind === 'waterArt'),
    );
    if (rageCasters.length > 0) {
      const hasWater = rageCasters.some((c) => c.attackKind === 'waterArt');
      ctx.fillStyle = hasWater ? 'rgba(4, 18, 38, 0.36)' : 'rgba(22, 4, 8, 0.34)';
      ctx.fillRect(camXInt - 16, -16, VIEWPORT_W + 32, ARENA_H + 32);
    }

    // Dramatic darkening + 0.5s slow-mo flash behind the two fighters on KO finale
    if (!isDemo && match.roundPhase === 'KO') {
      const finaleRem = Math.max(0, match.koFinaleTimer ?? 0);
      const darkAlpha =
        finaleRem > 0
          ? 0.44
          : 0.26 * Math.min(1, Math.max(0, match.phaseTimer / 0.9));
      if (darkAlpha > 0.01) {
        ctx.fillStyle = `rgba(6, 4, 14, ${darkAlpha.toFixed(3)})`;
        ctx.fillRect(camXInt - 16, -16, VIEWPORT_W + 32, ARENA_H + 32);
      }
      if (finaleRem > 0) {
        const prog = finaleRem / 0.5;
        const flashAlpha = prog > 0.62 ? ((prog - 0.62) / 0.38) * 0.42 : prog * 0.14;
        if (flashAlpha > 0.01) {
          ctx.fillStyle = `rgba(255, 244, 214, ${flashAlpha.toFixed(3)})`;
          ctx.fillRect(camXInt - 16, -16, VIEWPORT_W + 32, ARENA_H + 32);
        }
      }
    }

    // Draw telegraphed Fire/Water Art warning zone BEHIND fighters during windup
    for (const rc of rageCasters) {
      const spec = rc.attackKind === 'waterArt' ? ATTACK_SPECS.waterArt : ATTACK_SPECS.rage;
      if (rc.attackTimer < spec.windup) {
        if (rc.attackKind === 'waterArt') {
          this.drawWaterWaveZone(ctx, rc, 'windup');
        } else {
          this.drawRageFireZone(ctx, rc, 'windup');
        }
      }
    }

    for (const f of allFighters) {
      const dist = Math.max(0, FLOOR_Y - f.y);
      const scale = Math.max(0.32, 1 - dist / 160);
      const baseW =
        f.bossId === 'shadow_shogun'
          ? 56
          : f.archetype === 'dino' || f.bossId === 'crimson_fang'
            ? 38
            : 22;
      const sw = Math.round(baseW * scale);
      ctx.fillStyle = 'rgba(10, 6, 18, 0.56)';
      ctx.fillRect(
        Math.round(f.x - sw / 2),
        FLOOR_Y - 1,
        sw,
        f.bossId === 'shadow_shogun'
          ? 5
          : f.archetype === 'dino' || f.bossId === 'crimson_fang'
            ? 4
            : 3,
      );
    }

    // Afterimages matching fighter silhouette & character trail color
    for (let i = 0; i < 2; i++) {
      const f = match.fighters[i];
      const pal = getFighterPalette(f, i === 0 ? 0 : 1, match);
      const isCrimsonBoss = f.bossId === 'crimson_fang';
      const isShadowBoss = f.bossId === 'shadow_shogun';
      const spriteId = resolveFighterSpriteId(f, match, false);
      const spriteSheet = spriteId ? getLoadedSpriteSheet(spriteId) : null;
      for (const img of this.afterimages[i]) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, img.alpha * (isShadowBoss ? 0.44 : img.isDash ? 0.62 : 0.52));
        ctx.translate(Math.round(img.x), Math.round(img.y));
        if (spriteId) {
          const roninDashAfterimage =
            spriteId === 'default' && (img.isDash || img.attackKind === 'lunge')
              ? getLoadedRoninAirHurtStrip()
              : spriteId === 'crimson_bandit' && (img.isDash || img.attackKind === 'lunge')
                ? getLoadedCrimsonBanditAirHurtStrip()
                : spriteId === 'iron_brute' && (img.isDash || img.attackKind === 'lunge')
                  ? getLoadedIronBruteAirHurtStrip()
                  : spriteId === 'crimson_fang' && (img.isDash || img.attackKind === 'lunge')
                    ? getLoadedCrimsonFangAirHurtStrip()
                    : spriteId === 'shadow_shogun' && (img.isDash || img.attackKind === 'lunge')
                      ? getLoadedShadowShogunAirHurtStrip()
                      : spriteId === 'primal_blade' && (img.isDash || img.attackKind === 'lunge')
                        ? getLoadedPrimalBladeAirHurtStrip()
                        : null;
          if (roninDashAfterimage) {
            const cellInfo = roninDashAfterimage.cells?.[3];
            const sw = cellInfo?.sw ?? roninDashAfterimage.frameW;
            const sx = cellInfo?.sx ?? 3 * roninDashAfterimage.frameW;
            const pivotX = cellInfo?.pivotX ?? sw * 0.5;
            const footY = cellInfo?.footY ?? roninDashAfterimage.frameH * 0.76;
            const s =
              roninDashAfterimage.baseScale *
              (spriteId === 'crimson_fang' && isCrimsonBoss
                ? 1.42 / 1.15
                : spriteId === 'shadow_shogun' && isShadowBoss
                  ? 1.6 / 1.18
                  : 1.0);
            ctx.scale(img.facing, 1);
            ctx.imageSmoothingEnabled = false;
            const src = roninDashAfterimage.dashCanvas ?? roninDashAfterimage.image;
            ctx.drawImage(
              src,
              sx,
              0,
              sw,
              roninDashAfterimage.frameH,
              -Math.round(pivotX * s),
              -Math.round(footY * s),
              Math.round(sw * s),
              Math.round(roninDashAfterimage.frameH * s),
            );
            ctx.restore();
            continue;
          }
          const roninRunAfterimage =
            spriteId === 'default' && img.pose === 'run' && !img.isDash && !img.attackKind
              ? getLoadedRoninRunStrip()
              : null;
          if (roninRunAfterimage) {
            const frameIndex = Math.floor(f.animTime * 12) % roninRunAfterimage.cols;
            const anchor = roninRunAfterimage.anchors[frameIndex] ?? {
              pivotX: roninRunAfterimage.frameW * 0.5,
              footY: roninRunAfterimage.frameH * 0.72,
            };
            const s = roninRunAfterimage.baseScale;
            const dstW = Math.round(roninRunAfterimage.frameW * s);
            const dstH = Math.round(roninRunAfterimage.frameH * s);
            ctx.scale(img.facing, 1);
            ctx.imageSmoothingEnabled = false;
            const src = roninRunAfterimage.dashCanvas ?? roninRunAfterimage.image;
            ctx.drawImage(
              src,
              frameIndex * roninRunAfterimage.frameW,
              0,
              roninRunAfterimage.frameW,
              roninRunAfterimage.frameH,
              -Math.round(anchor.pivotX * s),
              -Math.round(anchor.footY * s),
              dstW,
              dstH,
            );
            ctx.restore();
            continue;
          }
          if (spriteSheet) {
            const cell = selectAfterimageFrame(spriteId, img.pose, img.attackKind, img.isDash);
            const anchor = spriteSheet.anchors[cell.row]?.[cell.col] ?? {
              pivotX: spriteSheet.frameW * 0.5,
              footY: spriteSheet.frameH * 0.9,
            };
            const s =
              spriteSheet.baseScale *
              (isCrimsonBoss ? 1.8 : isShadowBoss ? 1.9 : 1.0);
            const dstW = Math.round(spriteSheet.frameW * s);
            const dstH = Math.round(spriteSheet.frameH * s);
            ctx.scale(img.facing, 1);
            ctx.imageSmoothingEnabled = false;
            const src = spriteSheet.dashCanvas ?? spriteSheet.image;
            ctx.drawImage(
              src,
              cell.col * spriteSheet.frameW,
              cell.row * spriteSheet.frameH,
              spriteSheet.frameW,
              spriteSheet.frameH,
              -Math.round(anchor.pivotX * s),
              -Math.round(anchor.footY * s),
              dstW,
              dstH,
            );
            ctx.restore();
            continue;
          }
        }
        ctx.scale(
          img.facing * (isCrimsonBoss ? 1.5 : isShadowBoss ? 2.0 : 1),
          isCrimsonBoss ? 1.5 : isShadowBoss ? 2.0 : 1,
        );
        ctx.fillStyle = isCrimsonBoss
          ? '#ff1f4b'
          : isShadowBoss
            ? img.alpha > 0.26
              ? SHADOW_SHOGUN_PAL.capeCyan
              : SHADOW_SHOGUN_PAL.capeBright
            : img.isDash
              ? img.alpha > 0.34
                ? '#d9f8ff'
                : '#64d8ff'
              : pal.bladeEdge;
        if (img.isDash) {
          ctx.fillRect(-16, -24, 9, 1);
          ctx.fillRect(-19, -17, 11, 1);
        }
        // Head + distinct silhouette
        if (i === 0) {
          ctx.fillRect(-10, -37, 20, 4);
          ctx.fillRect(-5, -40, 10, 3);
        } else if (isCrimsonBoss) {
          // Broad horned boss warlord silhouette
          ctx.fillRect(-13, -30, 26, 16);
          ctx.fillRect(-6, -40, 12, 10);
          ctx.fillRect(-10, -48, 3, 9);
          ctx.fillRect(7, -48, 3, 9);
        } else if (isShadowBoss) {
          // Broad muscular horned-kabuto + billowing cape silhouette
          ctx.fillRect(-20, -30, 12, 20);
          ctx.fillRect(-14, -34, 28, 16);
          ctx.fillRect(-6, -42, 12, 10);
          ctx.fillRect(-9, -49, 3, 8);
          ctx.fillRect(6, -49, 3, 8);
        } else if (match.fighters[1].archetype === 'dino') {
          ctx.fillRect(-12, -32, 24, 20);
          ctx.fillRect(4, -46, 18, 14);
          ctx.fillRect(-24, -20, 14, 7);
        } else {
          ctx.fillRect(-7, -38, 14, 7);
          ctx.fillRect(-8, -44, 3, 6);
          ctx.fillRect(5, -44, 3, 6);
        }
        // Torso & legs
        ctx.fillRect(
          isShadowBoss ? -10 : isCrimsonBoss ? -8 : -6,
          -28,
          isShadowBoss ? 20 : isCrimsonBoss ? 16 : 12,
          14,
        );
        ctx.fillRect(-7, -14, 5, 14);
        ctx.fillRect(2, -14, 5, 14);
        ctx.restore();
      }
    }

    // Compute visual-only fighter dash-in offsets during match/round starting animation
    const isIntro = !isDemo && match.roundPhase === 'INTRO';
    const introTotal = match.arenaId
      ? match.round === 1
        ? 3.1
        : 2.1
      : match.round === 1
        ? 2.35
        : 1.95;
    const introElapsed = isIntro ? Math.max(0, introTotal - match.phaseTimer) : introTotal;
    const dashProg = isIntro ? Math.min(1, introElapsed / 0.58) : 1;
    const dashEase = 1 - Math.pow(1 - dashProg, 3);
    const introSlide = Math.round((1 - dashEase) * 145);

    if (isIntro && dashProg >= 0.92 && !this.introDustFired) {
      this.introDustFired = true;
      for (const f of match.fighters) {
        const isWater = f.rageElement === 'water';
        this.spawnPowerSparks(f.x, f.y - 12, isWater ? 'water' : 'rage', 14);
        this.shockwaves.push({
          x: f.x,
          y: f.y - 8,
          radius: 4,
          maxRadius: 28,
          life: 0.28,
          maxLife: 0.28,
          color: isWater ? '#40d4ff' : '#ff5238',
        });
      }
    }

    // Render extra gauntlet / co-op enemies first (behind primary players)
    if (match.extraEnemies) {
      for (const ef of match.extraEnemies) {
        const efPal = getFighterPalette(ef, 1, match);
        ctx.save();
        if (isIntro) ctx.translate(introSlide, 0);
        this.drawFighter(ctx, ef, efPal, isDemo, false, match, true);
        this.drawFighterBuffAura(ctx, ef);
        ctx.restore();
      }
    }

    // Render primary fighters + active power-up auras
    for (let i = 0; i < 2; i++) {
      const f = match.fighters[i];
      const pal = getFighterPalette(f, i === 0 ? 0 : 1, match);
      const slideX = isIntro ? (i === 0 || match.coopMode ? -introSlide : introSlide) : 0;
      ctx.save();
      if (slideX !== 0) ctx.translate(slideX, 0);
      // Subtle invulnerability blink for Story Mode player after taking damage
      const showStoryIframes =
        match.storyLevel !== undefined &&
        i === 0 &&
        f.invulnTimer > 0 &&
        (f.dashTimer ?? 0) <= 0 &&
        f.pose !== 'ko' &&
        f.attackKind !== 'rage' &&
        f.attackKind !== 'waterArt';
      if (showStoryIframes && Math.floor(this.worldTime * 20) % 2 === 0) {
        ctx.globalAlpha = 0.52;
      }
      const primarySpriteId = resolveFighterSpriteId(f, match, false);
      const hasLoadedPrimarySprite =
        (f.pose !== 'ko' ||
          (primarySpriteId === 'default' && getLoadedRoninAirHurtStrip() !== null) ||
          (primarySpriteId === 'crimson_bandit' && getLoadedCrimsonBanditAirHurtStrip() !== null) ||
          (primarySpriteId === 'iron_brute' && getLoadedIronBruteAirHurtStrip() !== null) ||
          (primarySpriteId === 'crimson_fang' && getLoadedCrimsonFangAirHurtStrip() !== null) ||
          (primarySpriteId === 'shadow_shogun' && getLoadedShadowShogunAirHurtStrip() !== null) ||
          (primarySpriteId === 'primal_blade' && getLoadedPrimalBladeAirHurtStrip() !== null) ||
          (primarySpriteId === 'blood_moon_rex' && getLoadedBloodMoonRexPhase2Strip() !== null)) &&
        (getLoadedSpriteSheet(primarySpriteId) !== null ||
          (primarySpriteId === 'crimson_fang' && getLoadedCrimsonFangIdleMetaStrip() !== null));
      if (
        !hasLoadedPrimarySprite &&
        f.archetype !== 'dino' &&
        f.bossId !== 'crimson_fang' &&
        f.bossId !== 'shadow_shogun'
      ) {
        this.drawScarf(ctx, this.scarves[i], pal);
      }
      const rexEnraged = f.bossId === 'blood_moon_rex' && Boolean(match.rexBoss?.enraged);
      const rexTransition =
        f.bossId === 'blood_moon_rex' && match.rexBoss?.pattern === 'enrageTransition';
      if (f.bossId === 'shadow_shogun') {
        this.drawShadowShogunBoss(ctx, f, match);
      } else {
        this.drawFighter(ctx, f, pal, isDemo, rexEnraged, match, false);
      }
      this.drawFighterBuffAura(ctx, f, rexEnraged, rexTransition);
      ctx.restore();

      if (f.bossId === 'crimson_fang' && match.crimsonBoss) {
        this.drawCrimsonBossFX(ctx, f, match);
      }
      if (f.bossId === 'shadow_shogun' && match.shadowBoss) {
        this.drawShadowShogunFX(ctx, f, match);
      }
      if (f.bossId === 'blood_moon_rex' && match.rexBoss) {
        this.drawRexBossFX(ctx, f, match);
      }

      // Hovering pixel character nameplate during starting animation
      if (isIntro && dashProg > 0.45) {
        const nx = Math.round(f.x + slideX);
        const ny = Math.round(
          f.y - (f.bossId === 'crimson_fang' ? 76 : f.bossId === 'shadow_shogun' ? 106 : f.archetype === 'dino' ? 62 : 54),
        );
        const tagAlpha = Math.min(1, (dashProg - 0.45) / 0.35);
        ctx.save();
        ctx.globalAlpha = tagAlpha;
        ctx.font = 'bold 8px "Silkscreen", monospace';
        ctx.textAlign = 'center';
        const label = (f.name || (i === 0 ? 'P1' : 'P2')).slice(0, 12);
        const tw = Math.max(28, ctx.measureText(label).width + 8);
        ctx.fillStyle = '#0e0818';
        ctx.fillRect(nx - Math.round(tw / 2), ny - 9, tw, 12);
        ctx.strokeStyle =
          f.rageElement === 'water' ? '#40d4ff' : '#ff5238';
        ctx.lineWidth = 1;
        ctx.strokeRect(nx - Math.round(tw / 2) + 0.5, ny - 8.5, tw - 1, 11);
        ctx.fillStyle = i === 0 ? '#b8e7ff' : match.coopMode ? '#9bffdd' : '#ffe27a';
        ctx.fillText(label, nx, ny);
        ctx.restore();
      }
    }

    // Render active Fire Art inferno / Water Art tsunami ON TOP of arena & fighters!
    for (const rc of rageCasters) {
      const isWater = rc.attackKind === 'waterArt';
      const spec = isWater ? ATTACK_SPECS.waterArt : ATTACK_SPECS.rage;
      if (rc.attackTimer >= spec.windup) {
        const isActive = rc.attackTimer < spec.windup + spec.active;
        if (isWater) {
          this.drawWaterWaveZone(ctx, rc, isActive ? 'active' : 'recovery');
        } else {
          this.drawRageFireZone(ctx, rc, isActive ? 'active' : 'recovery');
        }
        // Restrained additive bloom over active elemental Art bursts
        const zone = getSpecialZone(rc, isWater ? 'waterArt' : 'rage');
        const glowColor: GlowColor =
          rc.characterId === 'primal_blade'
            ? 'mint'
            : rc.characterId === 'shadow_shogun'
              ? 'cyan'
              : isWater
                ? 'cyan'
                : 'amber';
        const bloomAlpha = isActive ? 0.28 : 0.16;
        this.stampGlowEllipse(
          ctx,
          glowColor,
          zone.x + zone.w * 0.5,
          zone.y + zone.h * 0.55,
          zone.w * 0.62,
          zone.h * 0.6,
          bloomAlpha,
        );
      }
    }

    // Shockwaves
    for (const s of this.shockwaves) {
      const alpha = Math.max(0, s.life / s.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = s.color;
      ctx.lineWidth = s.life > s.maxLife * 0.6 ? 2 : 1;
      ctx.beginPath();
      ctx.arc(Math.round(s.x), Math.round(s.y), Math.round(s.radius), 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Low horizontal floor shockwaves from boss ground slams (crisp pixel bars, no shadowBlur)
    for (const gw of this.groundWaves) {
      const alpha = Math.max(0, gw.life / gw.maxLife);
      const hw = Math.round(gw.halfW);
      const gx = Math.round(gw.x);
      const gy = Math.round(gw.y);
      ctx.globalAlpha = alpha * 0.85;
      ctx.fillStyle = gw.color;
      ctx.fillRect(gx - hw, gy - 2, 12, 3);
      ctx.fillRect(gx + hw - 12, gy - 2, 12, 3);
      ctx.globalAlpha = alpha * 0.45;
      ctx.fillStyle = '#fff0c4';
      ctx.fillRect(gx - hw, gy, hw * 2, 1);
    }
    ctx.globalAlpha = 1;

    // Sword Clash starburst flash
    if (match.clashFlashTimer > 0 && match.clashPoint) {
      this.drawClashStar(
        ctx,
        Math.round(match.clashPoint.x),
        Math.round(match.clashPoint.y),
        Math.min(1.15, match.clashFlashTimer / 0.25),
      );
    }

    // Pooled instanced offscreen-stamp particles (tight loop per type, zero shadowBlur)
    ctx.imageSmoothingEnabled = false;
    for (let tIdx = 0; tIdx < PARTICLE_TYPES.length; tIdx++) {
      const type = PARTICLE_TYPES[tIdx];
      const stamp = this.particleStamps[type];
      if (!stamp) continue;
      const pool = this.particlePools[type];
      const hw = stamp.width * 0.5;
      const hh = stamp.height * 0.5;
      for (let i = 0; i < pool.length; i++) {
        const p = pool[i];
        if (!p.active) continue;
        const fade = type === 'petal' && p.gravity === 0 ? 1 : Math.min(1, p.life / Math.min(p.maxLife, 0.35));
        const a = p.alpha * fade;
        if (a <= 0.01) continue;
        ctx.save();
        ctx.globalAlpha = a;
        ctx.translate(p.x, p.y);
        if (p.rot !== 0) ctx.rotate(p.rot);
        if (p.scale !== 1) ctx.scale(p.scale, p.scale);
        ctx.drawImage(stamp, -hw, -hh);
        ctx.restore();
      }
    }
    ctx.globalAlpha = 1;

    // Floating combat callouts (hidden on Title Screen background demo for a clean hero view)
    if (!isDemo) {
      ctx.textAlign = 'center';
      ctx.font = 'bold 7px "Silkscreen", monospace';
      for (const t of this.texts) {
        const a = Math.min(0.96, (t.life / t.maxLife) * 2.1);
        ctx.globalAlpha = a;
        this.drawOutlinedPixelText(ctx, t.text, Math.round(t.x), Math.round(t.y), t.color, '#090512');
      }
      ctx.globalAlpha = 1;
    }

    ctx.restore(); // End -cameraX world-space translation

    // Subtle distant lightning flash for Stormy Rooftops (brief low-opacity ~0.15, never blinding)
    if (arena.id === 'stormy_rooftops' && this.lightningFlashTimer > 0) {
      const prog = this.lightningFlashTimer / 0.22;
      const flicker = prog > 0.65 || (prog > 0.25 && prog < 0.45) ? 1 : 0.35;
      const flashAlpha = Math.min(0.15, prog * 0.15 * flicker);
      ctx.fillStyle = `rgba(210, 232, 255, ${flashAlpha.toFixed(3)})`;
      ctx.fillRect(-10, -10, VIEWPORT_W + 20, ARENA_H + 20);
    }

    // Fixed screen-space overlays (always anchored cleanly to 0..VIEWPORT_W)
    // Off-screen enemy/boss directional arrows (Story Mode only)
    if (!isDemo && match.storyLevel !== undefined && match.roundPhase === 'FIGHT') {
      this.drawOffscreenEnemyIndicators(ctx, match, camX);
    }

    // Brief clash impact screen tint
    if (match.clashFlashTimer > 0.16) {
      ctx.fillStyle = 'rgba(255, 245, 205, 0.22)';
      ctx.fillRect(-10, -10, VIEWPORT_W + 20, ARENA_H + 20);
    }

    // Cinematic arcade match starting animation & FIGHT! reveal
    if (!isDemo && (match.roundPhase === 'INTRO' || this.fightPopTimer > 0)) {
      this.drawMatchIntroAnimation(ctx, match);
    }

    // Delayed K.O.! arcade slam banner after 0.5s slow-mo flash
    if (!isDemo && match.roundPhase === 'KO' && (match.koFinaleTimer ?? 0) <= 0) {
      this.drawKoSlamBanner(ctx, match);
    }

    ctx.restore();
  }

  private drawOffscreenEnemyIndicators(
    ctx: CanvasRenderingContext2D,
    match: MatchState,
    camX: number,
  ): void {
    const enemies = [match.fighters[1], ...(match.extraEnemies ?? [])].filter((e) => e.hp > 0);
    if (enemies.length === 0) return;
    const pulse = 0.68 + 0.32 * Math.sin(this.worldTime * 11);

    ctx.save();
    for (const en of enemies) {
      const offLeft = en.x + 12 < camX;
      const offRight = en.x - 12 > camX + VIEWPORT_W;
      if (!offLeft && !offRight) continue;

      const isBoss = Boolean(en.bossId || en.archetype === 'dino');
      const iy = Math.max(68, Math.min(FLOOR_Y - 14, Math.round(en.y - 22)));
      const ix = offLeft ? 12 : VIEWPORT_W - 12;
      const dir = offLeft ? -1 : 1;
      const fill = isBoss ? '#ff4d42' : '#ffd166';

      ctx.globalAlpha = pulse;
      // Dark pixel outline backing triangle
      ctx.fillStyle = '#090512';
      for (let col = 0; col < 6; col++) {
        const px = ix - dir * (col - 2);
        const h = 11 - col * 2;
        if (h > 0) ctx.fillRect(px - 1, iy - Math.floor(h / 2) - 1, 3, h + 2);
      }
      // Crisp pixel arrow core pointing toward the off-screen enemy
      ctx.fillStyle = fill;
      for (let col = 0; col < 5; col++) {
        const px = ix - dir * (col - 2);
        const h = 9 - col * 2;
        if (h > 0) ctx.fillRect(px, iy - Math.floor(h / 2), 1, h);
      }
      // Small crown dot accent for bosses
      if (isBoss) {
        ctx.fillStyle = '#ffe875';
        ctx.fillRect(ix + dir * 2 - 1, iy - 1, 2, 2);
      }
    }
    ctx.restore();
  }

  private drawKoSlamBanner(ctx: CanvasRenderingContext2D, match: MatchState): void {
    const slamProg =
      this.koSlamTimer > 0
        ? Math.min(1, Math.max(0, (1.15 - this.koSlamTimer) / 0.13))
        : 1;
    const scale = 2.35 - 1.35 * (1 - Math.pow(1 - slamProg, 3));
    const cx = Math.round(ARENA_W * 0.5);
    const cy = Math.round(ARENA_H * 0.43);
    const label = match.roundWinner === -1 ? 'DOUBLE K.O.!' : 'K.O.!';

    ctx.save();
    // Brief crimson-gold slash flash streak as K.O.! slams in
    if (this.koSlamTimer > 0.92) {
      const streakA = (this.koSlamTimer - 0.92) / 0.23;
      ctx.fillStyle = `rgba(255, 240, 195, ${(streakA * 0.55).toFixed(3)})`;
      ctx.fillRect(-16, cy - 16, ARENA_W + 32, 32);
    }

    ctx.fillStyle = 'rgba(10, 6, 18, 0.55)';
    ctx.fillRect(-16, cy - 22, ARENA_W + 32, 44);
    ctx.fillStyle = '#ff4d42';
    ctx.fillRect(-16, cy - 22, ARENA_W + 32, 2);
    ctx.fillRect(-16, cy + 20, ARENA_W + 32, 2);

    ctx.translate(cx, cy + 10);
    ctx.scale(scale, scale);
    ctx.textAlign = 'center';
    ctx.font = match.roundWinner === -1 ? 'bold 22px "Silkscreen", monospace' : 'bold 30px "Silkscreen", monospace';
    // Thick retro pixel drop-shadow & outline
    ctx.fillStyle = '#120514';
    ctx.fillText(label, 3, 3);
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#1c0814';
    ctx.strokeText(label, 0, 0);
    // Fiery crimson-gold arcade fill
    ctx.fillStyle = slamProg < 0.75 ? '#fff7d1' : '#ff4d42';
    ctx.fillText(label, 0, 0);
    ctx.fillStyle = '#ffd166';
    ctx.fillRect(-52, -26, 104, 2);
    ctx.restore();
  }

  private drawMatchIntroAnimation(ctx: CanvasRenderingContext2D, match: MatchState): void {
    const isIntro = match.roundPhase === 'INTRO';
    const introTotal =
      match.arenaId && !match.tripleBossMode
        ? match.round === 1
          ? 3.1
          : 2.1
        : match.round === 1
          ? 2.35
          : 1.95;
    const elapsed = isIntro ? Math.max(0, introTotal - match.phaseTimer) : introTotal;

    // 1. Cinema letterbox bars slide in on intro and retract as FIGHT! explodes
    const barOpen = isIntro
      ? Math.min(1, elapsed / 0.22) * (match.phaseTimer < 0.35 ? match.phaseTimer / 0.35 : 1)
      : Math.max(0, (this.fightPopTimer - 0.35) / 0.27);
    const barH = Math.round(barOpen * 26);
    if (barH > 0) {
      ctx.fillStyle = '#090611';
      ctx.fillRect(-16, -12, ARENA_W + 32, barH + 12);
      ctx.fillRect(-16, ARENA_H - barH, ARENA_W + 32, barH + 12);
      ctx.fillStyle = '#f5b942';
      ctx.globalAlpha = 0.65 * barOpen;
      ctx.fillRect(-16, barH, ARENA_W + 32, 1);
      ctx.fillRect(-16, ARENA_H - barH - 1, ARENA_W + 32, 1);
      ctx.globalAlpha = 1;
    }

    const cy = Math.round(ARENA_H * 0.45);
    const cx = Math.round(ARENA_W * 0.5);

    // 2. Split VS Banner phase (slides in cleanly, holds, then slices out before FIGHT!)
    const inBanner = isIntro && match.phaseTimer > 0.55;
    if (inBanner) {
      const enter = Math.min(1, Math.max(0, (elapsed - 0.14) / 0.28));
      const enterEase = 1 - Math.pow(1 - enter, 3);
      const exit = match.phaseTimer < 0.8 ? Math.max(0, (0.8 - match.phaseTimer) / 0.25) : 0;
      const slideOut = Math.pow(exit, 2) * 340;
      const offsetL = Math.round((1 - enterEase) * -320 - slideOut);
      const offsetR = Math.round((1 - enterEase) * 320 + slideOut);

      // Center dim strip & fast arcade speed lines
      ctx.save();
      ctx.fillStyle = `rgba(10, 6, 20, ${0.52 * enterEase * (1 - exit * 0.7)})`;
      ctx.fillRect(-16, cy - 42, ARENA_W + 32, 84);

      ctx.fillStyle = 'rgba(255, 240, 195, 0.32)';
      for (let i = 0; i < 8; i++) {
        const ly = cy - 36 + i * 10;
        const lx = Math.round(((this.worldTime * 680 + i * 97) % (ARENA_W + 120)) - 120);
        ctx.fillRect(lx, ly, 46 + (i % 3) * 18, 1);
      }

      // Left angled azure ribbon (P1)
      const leftName = (match.fighters[0].name || 'PLAYER 1').toUpperCase().slice(0, 12);
      const leftColor = match.fighters[0].rageElement === 'water' ? '#22a7ff' : '#ff4b3b';
      ctx.fillStyle = '#174880';
      ctx.beginPath();
      ctx.moveTo(offsetL - 20, cy - 22);
      ctx.lineTo(cx - 26 + offsetL, cy - 22);
      ctx.lineTo(cx - 46 + offsetL, cy + 20);
      ctx.lineTo(offsetL - 20, cy + 20);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#6bd1ff';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Right angled crimson/emerald ribbon (P2 / Enemies)
      const rightName = match.tripleBossMode
        ? 'BOSS TRIO'
        : match.coopMode
          ? `${(match.fighters[1].name || 'P2').toUpperCase().slice(0, 10)}`
          : match.storyLevel !== undefined
            ? (match.extraEnemies && match.extraEnemies.length > 0
                ? `${match.fighters[1].name} +${match.extraEnemies.length}`
                : (match.fighters[1].name || 'FOE')
              ).toUpperCase().slice(0, 12)
            : match.gauntletStage === 1
              ? 'ONI & KAGE'
              : (match.fighters[1].name || 'CRIMSON').toUpperCase().slice(0, 12);
      const rightBg = match.coopMode ? '#185441' : '#6e1925';
      const rightEdge = match.coopMode ? '#52e6b0' : '#ff7b59';
      const rightElColor = match.fighters[1].rageElement === 'water' ? '#22a7ff' : '#ff4b3b';
      ctx.fillStyle = rightBg;
      ctx.beginPath();
      ctx.moveTo(cx + 46 + offsetR, cy - 22);
      ctx.lineTo(ARENA_W + 20 + offsetR, cy - 22);
      ctx.lineTo(ARENA_W + 20 + offsetR, cy + 20);
      ctx.lineTo(cx + 26 + offsetR, cy + 20);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = rightEdge;
      ctx.lineWidth = 2;
      ctx.stroke();

      // Fighter custom names inside banners
      ctx.font = 'bold 14px "Press Start 2P", monospace';
      ctx.textAlign = 'right';
      ctx.fillStyle = '#0d0818';
      ctx.fillText(leftName, cx - 54 + offsetL + 2, cy + 6 + 2);
      ctx.fillStyle = '#fff6df';
      ctx.fillText(leftName, cx - 54 + offsetL, cy + 6);
      // Small element diamond marker
      ctx.fillStyle = leftColor;
      ctx.fillRect(cx - 50 + offsetL, cy - 16, 6, 6);

      ctx.textAlign = 'left';
      ctx.fillStyle = '#0d0818';
      ctx.fillText(rightName, cx + 54 + offsetR + 2, cy + 6 + 2);
      ctx.fillStyle = '#fff6df';
      ctx.fillText(rightName, cx + 54 + offsetR, cy + 6);
      ctx.fillStyle = match.coopMode ? rightElColor : '#ffcf5c';
      ctx.fillRect(cx + 44 + offsetR, cy - 16, 6, 6);

      // Crossed pixel blades + center diamond VS emblem
      const vsPop = Math.min(1.25, enterEase * 1.15);
      ctx.save();
      ctx.translate(cx, cy - 1);
      ctx.scale(vsPop, vsPop);
      // Crossed katanas
      ctx.rotate(-0.62);
      ctx.fillStyle = '#eef8ff';
      ctx.fillRect(-34, -2, 68, 4);
      ctx.fillStyle = '#f5b942';
      ctx.fillRect(-10, -5, 4, 10);
      ctx.rotate(1.24);
      ctx.fillStyle = '#eef8ff';
      ctx.fillRect(-34, -2, 68, 4);
      ctx.fillStyle = '#f5b942';
      ctx.fillRect(6, -5, 4, 10);
      ctx.rotate(-0.62);

      // Gold diamond backing
      ctx.fillStyle = '#181026';
      ctx.beginPath();
      ctx.moveTo(0, -26);
      ctx.lineTo(28, 0);
      ctx.lineTo(0, 26);
      ctx.lineTo(-28, 0);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#ffe27a';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.font = 'bold 14px "Press Start 2P", monospace';
      ctx.fillStyle = '#ff6e59';
      ctx.fillText(match.coopMode ? 'CO' : 'VS', 1, 6);
      ctx.fillStyle = '#fff6df';
      ctx.fillText(match.coopMode ? 'CO' : 'VS', 0, 5);
      ctx.restore();

      // Upper arcade round/wave tag (plus 3-2-1 countdown in Online 1v1)
      const roundLabel = match.gauntletLabel || `ROUND ${match.round}`;
      ctx.textAlign = 'center';
      ctx.font = 'bold 10px "Press Start 2P", monospace';
      ctx.globalAlpha = enterEase * (1 - exit);
      ctx.fillStyle = '#0d0818';
      ctx.fillText(roundLabel, cx + 2, cy - 50 + 2);
      ctx.fillStyle = '#ffe27a';
      ctx.fillText(roundLabel, cx, cy - 50);

      if (match.arenaId && !match.tripleBossMode) {
        const c0 = CHARACTERS[match.fighters[0].characterId ?? 'default'].name;
        const c1 = CHARACTERS[match.fighters[1].characterId ?? 'default'].name;
        ctx.font = 'bold 7px "Press Start 2P", monospace';
        ctx.textAlign = 'right';
        ctx.fillStyle = '#8ef0ff';
        ctx.fillText(c0, cx - 54 + offsetL, cy + 16);
        ctx.textAlign = 'left';
        ctx.fillStyle = '#ffbc9c';
        ctx.fillText(c1, cx + 54 + offsetR, cy + 16);

        const countNum = Math.max(1, Math.min(3, Math.ceil((match.phaseTimer - 0.55) / 0.85)));
        ctx.textAlign = 'center';
        ctx.font = 'bold 20px "Press Start 2P", monospace';
        ctx.fillStyle = '#0d0818';
        ctx.fillText(String(countNum), cx + 2, cy + 58);
        ctx.fillStyle = '#fff6df';
        ctx.fillText(String(countNum), cx, cy + 56);
      }

      ctx.restore();
    }

    // 3. Dramatic FIGHT! slash-burst reveal!
    const showFight = (isIntro && match.phaseTimer <= 0.65) || this.fightPopTimer > 0;
    if (showFight) {
      const fProg = isIntro
        ? Math.min(1, (0.65 - match.phaseTimer) / 0.25)
        : Math.min(1, 1 - this.fightPopTimer / 0.62);
      const scale = isIntro
        ? 0.55 + Math.sin(fProg * Math.PI * 0.68) * 0.72
        : 1.0 + Math.sin(Math.min(1, fProg * 1.4) * Math.PI) * 0.14;
      const alpha = isIntro ? 1 : Math.max(0, this.fightPopTimer / 0.45);

      ctx.save();
      ctx.globalAlpha = alpha;
      // Horizontal white/gold slash flash beam behind wordmark
      const beamH = Math.round(isIntro ? 22 * (1 - fProg * 0.5) : 14 * alpha);
      ctx.fillStyle = '#fff2a6';
      ctx.globalAlpha = alpha * 0.36;
      ctx.fillRect(-16, cy - Math.round(beamH / 2), ARENA_W + 32, beamH);

      ctx.globalAlpha = alpha;
      ctx.translate(cx, cy + 4);
      ctx.scale(scale, scale);
      ctx.textAlign = 'center';
      ctx.font = 'bold 34px "Press Start 2P", monospace';
      ctx.fillStyle = '#120a1c';
      ctx.fillText('FIGHT!', 4, 14);
      ctx.fillStyle = '#ff4b3b';
      ctx.fillText('FIGHT!', 2, 12);
      ctx.fillStyle = '#ffe875';
      ctx.fillText('FIGHT!', 0, 10);
      ctx.restore();
    }
  }

  private drawBackdropBrandWatermark(
    ctx: CanvasRenderingContext2D,
    match: MatchState,
    parallax: number,
  ): void {
    if (match.roundPhase === 'FIGHT' || match.roundPhase === 'KO') return;
    const isIntro = match.roundPhase === 'INTRO';
    const introTotal = match.round === 1 ? 2.35 : 1.95;
    // Smoothly transition from prominent foreground-sky position on match start
    // back into a barely-visible engraved dojo watermark behind the arena!
    const t =
      isIntro && match.round === 1
        ? Math.min(1, Math.max(0, (introTotal - match.phaseTimer) / 1.75))
        : 1;
    const ease = 1 - Math.pow(1 - t, 3);
    const scale = 1.42 - ease * 0.46;
    const wy = Math.round(146 - ease * 42);
    const wx = Math.round(VIEWPORT_W * 0.5 - parallax * 0.35);
    const alpha = 0.54 - ease * 0.45; // settles cleanly to ~0.09 (barely visible!)

    ctx.save();
    ctx.translate(wx, wy);
    ctx.scale(scale, scale);
    ctx.globalAlpha = Math.max(0.085, alpha);
    ctx.textAlign = 'center';

    // Subtle decorative horizontal sword hairline behind watermark
    ctx.fillStyle = '#d8e6f5';
    ctx.fillRect(-156, -4, 312, 2);
    ctx.fillStyle = '#f5b942';
    ctx.fillRect(-162, -7, 6, 8);
    ctx.fillRect(156, -7, 6, 8);

    // Engraved BLADEBOUND back-screen wordmark
    ctx.font = 'bold 28px "Press Start 2P", monospace';
    ctx.fillStyle = '#120b20';
    ctx.fillText('BLADEBOUND', 2, 10);
    ctx.fillStyle = '#e8d9c5';
    ctx.fillText('BLADEBOUND', 0, 8);
    ctx.restore();
  }

  private drawBloodMoonShrineBackground(ctx: CanvasRenderingContext2D, match: MatchState): void {
    const bg = this.bloodMoonShrineBg;
    if (!bg || !bg.complete || bg.naturalWidth <= 0) {
      return;
    }
    const imgW = bg.naturalWidth || bg.width;
    const imgH = bg.naturalHeight || bg.height;

    const drawHeight = ARENA_H;
    const drawWidth = Math.max(drawHeight * (imgW / imgH), VIEWPORT_W * 1.2);

    const camX = Math.max(0, Math.min(WORLD_W - VIEWPORT_W, match.cameraX ?? WORLD_OFFSET));
    const maxCamScroll = WORLD_W - VIEWPORT_W;
    const camProgress = maxCamScroll > 0 ? camX / maxCamScroll : 0;

    const bgX = Math.round(-camProgress * (drawWidth - VIEWPORT_W));
    const drawY = 0;

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(bg, bgX, drawY, drawWidth, drawHeight);

    // Subtle dark translucent overlay (~0.18 - 0.22 black opacity) for crisp readability
    ctx.fillStyle = 'rgba(0, 0, 0, 0.20)';
    ctx.fillRect(bgX, drawY, drawWidth, drawHeight);
    ctx.restore();
  }

  private drawStormyRooftopsBackground(ctx: CanvasRenderingContext2D, match: MatchState): void {
    const bg = this.stormyRooftopsBg;
    if (!bg || !bg.complete || bg.naturalWidth <= 0) {
      return;
    }
    const viewportWidth = VIEWPORT_W;
    const viewportHeight = ARENA_H;
    const worldWidth = WORLD_W;
    const cameraX = Math.max(0, Math.min(worldWidth - viewportWidth, match.cameraX ?? WORLD_OFFSET));

    const scale = Math.max(viewportHeight / bg.naturalHeight, (viewportWidth * 1.18) / bg.naturalWidth);
    const drawW = bg.naturalWidth * scale;
    const drawH = bg.naturalHeight * scale;
    const maxScroll = Math.max(1, worldWidth - viewportWidth);
    const progress = Math.max(0, Math.min(1, cameraX / maxScroll));
    const drawX = -progress * Math.max(0, drawW - viewportWidth);
    const drawY = Math.min(0, (viewportHeight - drawH) * 0.25);

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(bg, drawX, drawY, drawW, drawH);

    // Readability overlay: subtle rgba(0, 0, 0, 0.16) overlay directly over the background image
    ctx.fillStyle = 'rgba(0, 0, 0, 0.16)';
    ctx.fillRect(drawX, drawY, drawW, drawH);

    // Procedural jagged lightning bolt in the far background (low opacity <=0.55 so fighters stay readable)
    if (this.lightningFlashTimer > 0 && this.lightningSegments.length > 0) {
      const prog = Math.max(0, this.lightningFlashTimer / 0.22);
      const flicker = prog > 0.65 || (prog > 0.25 && prog < 0.45) ? 1 : 0.45;
      const coreAlpha = Math.min(0.55, prog * 0.55 * flicker);
      const haloAlpha = coreAlpha * 0.52;
      ctx.lineCap = 'square';
      ctx.lineJoin = 'miter';
      ctx.strokeStyle = `rgba(138, 212, 255, ${haloAlpha.toFixed(3)})`;
      for (const isBranchPass of [false, true]) {
        ctx.lineWidth = isBranchPass ? 1.5 : 2.5;
        ctx.beginPath();
        for (const seg of this.lightningSegments) {
          if (seg.isBranch !== isBranchPass) continue;
          ctx.moveTo(Math.round(seg.x0), Math.round(seg.y0));
          ctx.lineTo(Math.round(seg.x1), Math.round(seg.y1));
        }
        ctx.stroke();
      }
      ctx.strokeStyle = `rgba(238, 248, 255, ${coreAlpha.toFixed(3)})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (const seg of this.lightningSegments) {
        ctx.moveTo(Math.round(seg.x0), Math.round(seg.y0));
        ctx.lineTo(Math.round(seg.x1), Math.round(seg.y1));
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawGroundCracks(ctx: CanvasRenderingContext2D, arena: ArenaTheme): void {
    if (this.groundCracks.length === 0) return;
    const edgeColor =
      arena.id === 'blood_moon_shrine'
        ? '#ff5a36'
        : arena.id === 'stormy_rooftops'
          ? '#7fd8ff'
          : '#f0c05a';
    ctx.save();
    ctx.lineCap = 'square';
    for (const crack of this.groundCracks) {
      const lifeProg = Math.max(0, Math.min(1, crack.life / crack.maxLife));
      const fadeAlpha = lifeProg > 0.65 ? 1 : lifeProg / 0.65;
      const glowAlpha = Math.pow(lifeProg, 1.35) * 0.62;
      const ox = Math.round(crack.x);
      const oy = Math.round(crack.y);
      // Faint glowing ember / wet-dust edge slightly offset beneath crack
      ctx.globalAlpha = glowAlpha;
      ctx.strokeStyle = edgeColor;
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (const s of crack.segments) {
        ctx.moveTo(ox + Math.round(s.x0), oy + Math.round(s.y0) + 1);
        ctx.lineTo(ox + Math.round(s.x1), oy + Math.round(s.y1) + 1);
      }
      ctx.stroke();
      // Jagged dark stone crack core
      ctx.globalAlpha = fadeAlpha * 0.88;
      ctx.strokeStyle = '#0d0812';
      for (const isBranchPass of [false, true]) {
        ctx.lineWidth = isBranchPass ? 1 : 2;
        ctx.beginPath();
        for (const s of crack.segments) {
          if (s.isBranch !== isBranchPass) continue;
          ctx.moveTo(ox + Math.round(s.x0), oy + Math.round(s.y0));
          ctx.lineTo(ox + Math.round(s.x1), oy + Math.round(s.y1));
        }
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  private drawMoonlitPagodaBackground(ctx: CanvasRenderingContext2D, match: MatchState): void {
    const bg = this.moonlitPagodaBg;
    if (!bg || !bg.complete || bg.naturalWidth <= 0) {
      return;
    }
    const viewportWidth = VIEWPORT_W;
    const viewportHeight = ARENA_H;
    const worldWidth = WORLD_W;
    const cameraX = Math.max(0, Math.min(worldWidth - viewportWidth, match.cameraX ?? WORLD_OFFSET));

    const scale = Math.max(viewportHeight / bg.naturalHeight, (viewportWidth * 1.18) / bg.naturalWidth);
    const drawW = bg.naturalWidth * scale;
    const drawH = bg.naturalHeight * scale;
    const maxScroll = Math.max(1, worldWidth - viewportWidth);
    const progress = Math.max(0, Math.min(1, cameraX / maxScroll));
    const drawX = -progress * Math.max(0, drawW - viewportWidth);
    const drawY = Math.min(0, (viewportHeight - drawH) * 0.25);

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(bg, drawX, drawY, drawW, drawH);

    // Readability overlay: subtle rgba(0, 0, 0, 0.16) overlay directly over the background image
    ctx.fillStyle = 'rgba(0, 0, 0, 0.16)';
    ctx.fillRect(drawX, drawY, drawW, drawH);
    ctx.restore();
  }

  private drawSkyAndMoon(ctx: CanvasRenderingContext2D, camOffset: number, arena: ArenaTheme): void {
    const bandColors = [
      mixHex(arena.skyTop, '#090612', 0.2),
      arena.skyTop,
      mixHex(arena.skyTop, arena.skyMid, 0.5),
      arena.skyMid,
      mixHex(arena.skyMid, arena.skyHorizon, 0.42),
      mixHex(arena.skyMid, arena.skyHorizon, 0.78),
      arena.skyHorizon,
    ];
    const bands = [
      { y: 0, h: 58, color: bandColors[0] },
      { y: 58, h: 48, color: bandColors[1] },
      { y: 106, h: 46, color: bandColors[2] },
      { y: 152, h: 42, color: bandColors[3] },
      { y: 194, h: 38, color: bandColors[4] },
      { y: 232, h: 38, color: bandColors[5] },
      { y: 270, h: 54, color: bandColors[6] },
    ];
    for (const b of bands) {
      ctx.fillStyle = b.color;
      ctx.fillRect(-16, b.y, VIEWPORT_W + 32, b.h);
    }

    // Subtle pixel checkerboard dither seams
    for (let bIdx = 0; bIdx < bands.length - 1; bIdx++) {
      const seamY = bands[bIdx + 1].y;
      ctx.fillStyle = bands[bIdx + 1].color;
      for (let x = -8; x < VIEWPORT_W + 8; x += 4) {
        ctx.fillRect(x, seamY - 2, 2, 2);
        ctx.fillRect(x + 2, seamY - 4, 2, 2);
      }
    }

    // Twinkling stars in upper sky scrolling slowly at 0.1x parallax
    const skyScroll = camOffset * 0.1;
    const starSpan = VIEWPORT_W + 96;
    const starDim = arena.particleType === 'rain' ? 0.42 : 0.72;
    for (const s of STARS) {
      const pulse = 0.45 + 0.55 * Math.sin(this.worldTime * 2.2 + s.phase);
      ctx.globalAlpha = pulse * (s.bright ? 0.8 : 0.45) * starDim;
      ctx.fillStyle =
        arena.id === 'blood_moon_shrine'
          ? s.bright ? '#ffd6d6' : '#c97b87'
          : arena.id === 'stormy_rooftops'
            ? s.bright ? '#e6f2ff' : '#8fb6e8'
            : s.bright ? '#fff3d6' : '#c7c2ff';
      const sx = (((s.x - skyScroll) % starSpan) + starSpan) % starSpan - 48;
      ctx.fillRect(Math.round(sx), s.y, s.bright ? 2 : 1, s.bright ? 2 : 1);
    }
    ctx.globalAlpha = 1;

    // Arena moon with 3 clean stepped translucent pixel circles (0.1x parallax)
    const moonX = Math.round(VIEWPORT_W * 0.5 - skyScroll);
    const moonY = 124;
    const moonHaloSteps = [
      { r: 68, alpha: 0.13 },
      { r: 56, alpha: 0.23 },
      { r: 46, alpha: 0.36 },
    ];
    ctx.save();
    ctx.fillStyle = arena.moonGlow;
    for (const step of moonHaloSteps) {
      ctx.globalAlpha = step.alpha;
      ctx.beginPath();
      ctx.arc(moonX, moonY, step.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    ctx.fillStyle = arena.moonCore;
    ctx.beginPath();
    ctx.arc(moonX, moonY, 40, 0, Math.PI * 2);
    ctx.fill();

    // Subtle crisp inner moon rim highlight
    ctx.fillStyle = mixHex(arena.moonCore, '#ffffff', 0.45);
    ctx.globalAlpha = 0.55;
    ctx.beginPath();
    ctx.arc(moonX - 2, moonY - 2, 37, -Math.PI * 0.85, -Math.PI * 0.15);
    ctx.lineWidth = 1;
    ctx.strokeStyle = mixHex(arena.moonCore, '#ffffff', 0.45);
    ctx.stroke();
    ctx.globalAlpha = 1;

    if (arena.id === 'blood_moon_shrine') {
      // Dramatic eclipse shadow disc with glowing crimson corona
      ctx.fillStyle = mixHex(arena.skyTop, '#170408', 0.4);
      ctx.beginPath();
      ctx.arc(moonX + 3, moonY - 1, 33, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ff6b6b';
      ctx.globalAlpha = 0.28;
      ctx.beginPath();
      ctx.arc(moonX - 24, moonY - 10, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    } else {
      // Subtle pixel moon craters tinted to the moon core
      ctx.fillStyle = mixHex(arena.moonCore, arena.skyMid, 0.22);
      ctx.fillRect(moonX - 18, moonY - 14, 12, 9);
      ctx.fillRect(moonX + 8, moonY - 2, 14, 11);
      ctx.fillRect(moonX - 9, moonY + 14, 11, 7);
    }

    // Drifting pixel clouds tinted to the active sky
    const cloudOffset = (this.worldTime * (arena.particleType === 'rain' ? 11 : 4)) % (VIEWPORT_W + 180);
    this.drawCloud(
      ctx,
      Math.round(VIEWPORT_W + 80 - cloudOffset - skyScroll * 1.2),
      90,
      74,
      mixHex(arena.skyTop, arena.skyMid, 0.65),
    );
    this.drawCloud(
      ctx,
      Math.round(((VIEWPORT_W + 300 - cloudOffset * 0.7) % (VIEWPORT_W + 200)) - 70 - skyScroll * 1.1),
      142,
      96,
      mixHex(arena.skyMid, arena.skyHorizon, 0.25),
    );
  }

  private drawCloud(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, color: string): void {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, 6);
    ctx.fillRect(x + 8, y - 4, w - 16, 4);
    ctx.fillRect(x + 16, y - 7, w - 34, 3);
  }

  private drawMountainsAndCitadel(
    ctx: CanvasRenderingContext2D,
    camOffset: number,
    arena: ArenaTheme,
  ): void {
    // Midground layer softened in contrast and scrolled at ~0.35x parallax
    ctx.save();
    ctx.globalAlpha = 0.74;

    // Far hazy mountain range (~0.24x parallax, extended past both edges for seamless pan)
    const mpFar = Math.round(camOffset * 0.24);
    ctx.fillStyle = mixHex('#2e1c38', arena.skyHorizon, 0.18);
    ctx.beginPath();
    ctx.moveTo(-220 - mpFar, FLOOR_Y);
    ctx.lineTo(-140 - mpFar, 194);
    ctx.lineTo(-60 - mpFar, 226);
    ctx.lineTo(18 - mpFar, 198);
    ctx.lineTo(106 - mpFar, 232);
    ctx.lineTo(192 - mpFar, 178);
    ctx.lineTo(290 - mpFar, 218);
    ctx.lineTo(392 - mpFar, 170);
    ctx.lineTo(482 - mpFar, 214);
    ctx.lineTo(568 - mpFar, 182);
    ctx.lineTo(664 - mpFar, 212);
    ctx.lineTo(758 - mpFar, 180);
    ctx.lineTo(860 - mpFar, 220);
    ctx.lineTo(860 - mpFar, FLOOR_Y);
    ctx.closePath();
    ctx.fill();

    // Closer mountain ridge silhouette (0.35x parallax)
    const mpMid = Math.round(camOffset * 0.35);
    ctx.fillStyle = mixHex('#211429', arena.skyMid, 0.14);
    ctx.beginPath();
    ctx.moveTo(-240 - mpMid, FLOOR_Y);
    ctx.lineTo(-150 - mpMid, 218);
    ctx.lineTo(-42 - mpMid, 246);
    ctx.lineTo(48 - mpMid, 224);
    ctx.lineTo(140 - mpMid, 252);
    ctx.lineTo(234 - mpMid, 210);
    ctx.lineTo(324 - mpMid, 240);
    ctx.lineTo(426 - mpMid, 206);
    ctx.lineTo(526 - mpMid, 242);
    ctx.lineTo(626 - mpMid, 218);
    ctx.lineTo(732 - mpMid, 248);
    ctx.lineTo(840 - mpMid, 214);
    ctx.lineTo(880 - mpMid, FLOOR_Y);
    ctx.closePath();
    ctx.fill();

    // Midground pagoda citadel silhouette at 0.35x parallax
    const cp = mpMid;
    const roofMoonRim = mixHex(arena.moonCore, '#ffffff', 0.28);
    ctx.fillStyle = '#181020';
    // Main fortress keep centered behind the moon rim
    const keepX = VIEWPORT_W / 2 - cp;
    ctx.fillRect(keepX - 50, 244, 100, 68);
    // Roof tiers with tile ridges and crisp 1px moonlight rim-highlight
    this.drawPagodaRoof(ctx, keepX, 244, 126, 12, '#140c1b', '#44242f', roofMoonRim);
    ctx.fillRect(keepX - 34, 212, 68, 32);
    this.drawPagodaRoof(ctx, keepX, 212, 94, 11, '#140c1b', '#44242f', roofMoonRim);
    ctx.fillRect(keepX - 22, 188, 44, 24);
    this.drawPagodaRoof(ctx, keepX, 188, 68, 9, '#140c1b', '#522936', roofMoonRim);
    // Spire finial on top tier
    ctx.fillStyle = '#2d1a2c';
    ctx.fillRect(keepX - 2, 173, 4, 8);
    ctx.fillStyle = roofMoonRim;
    ctx.fillRect(keepX - 1, 172, 2, 2);

    // Softened warm paper windows inside keep
    ctx.fillStyle = '#bd7f3c';
    ctx.fillRect(keepX - 12, 198, 6, 7);
    ctx.fillRect(keepX + 6, 198, 6, 7);
    ctx.fillRect(keepX - 22, 222, 7, 8);
    ctx.fillRect(keepX - 3, 222, 7, 8);
    ctx.fillRect(keepX + 15, 222, 7, 8);

    // Side watchtowers + distant outer shrines flanking wide courtyard
    for (const tx of [-96, 96, VIEWPORT_W - 96, VIEWPORT_W + 96]) {
      const px = tx - cp;
      if (px < -70 || px > VIEWPORT_W + 70) continue;
      ctx.fillStyle = '#181020';
      ctx.fillRect(px - 26, 228, 52, 86);
      this.drawPagodaRoof(ctx, px, 228, 72, 9, '#120b19', '#3a1e2a', roofMoonRim);
      ctx.fillStyle = '#b36b32';
      ctx.fillRect(px - 5, 242, 10, 10);
    }

    // Distant atmospheric horizon mist band separating midground silhouette from sharp foreground
    ctx.globalAlpha = 0.2;
    ctx.fillStyle = mixHex(arena.skyHorizon, arena.moonCore, 0.35);
    ctx.fillRect(-16, FLOOR_Y - 40, VIEWPORT_W + 32, 18);
    ctx.globalAlpha = 0.74;

    // Courtyard low balustrade scrolled smoothly in mid-background
    const wallShift = ((Math.round(camOffset * 0.5) % 32) + 32) % 32;
    ctx.fillStyle = '#1e1427';
    ctx.fillRect(-16, FLOOR_Y - 22, VIEWPORT_W + 32, 22);
    ctx.fillStyle = '#2f1f33';
    ctx.fillRect(-16, FLOOR_Y - 24, VIEWPORT_W + 32, 3);
    for (let x = 8 - wallShift; x < VIEWPORT_W + 32; x += 32) {
      ctx.fillStyle = '#140d1c';
      ctx.fillRect(x, FLOOR_Y - 21, 12, 21);
    }

    ctx.restore();
  }

  private drawPagodaRoof(
    ctx: CanvasRenderingContext2D,
    cx: number,
    y: number,
    w: number,
    h: number,
    bodyColor: string,
    rimColor: string,
    moonRimColor?: string,
  ): void {
    const left = Math.round(cx - w / 2);
    ctx.fillStyle = bodyColor;
    ctx.fillRect(left, y - 2, w, 4);
    ctx.fillRect(left + 8, y - h + 2, w - 16, h - 2);
    // Subtle pixel roof-tile ridges across the roof slope
    ctx.fillStyle = mixHex(bodyColor, '#3b243c', 0.45);
    for (let rx = left + 10; rx < left + w - 10; rx += 6) {
      ctx.fillRect(rx, y - h + 4, 2, h - 5);
    }
    // Upturned eaves
    ctx.fillStyle = bodyColor;
    ctx.fillRect(left - 4, y - 5, 6, 4);
    ctx.fillRect(left + w - 2, y - 5, 6, 4);
    ctx.fillStyle = rimColor;
    ctx.fillRect(left + 8, y - h + 2, w - 16, 2);
    // Crisp 1px moonlight rim-highlight along top rooftop ridge and upturned eave tips
    if (moonRimColor) {
      ctx.save();
      ctx.globalAlpha = 0.62;
      ctx.fillStyle = moonRimColor;
      ctx.fillRect(left + 8, y - h + 1, w - 16, 1);
      ctx.fillRect(left - 4, y - 6, 4, 1);
      ctx.fillRect(left + w, y - 6, 4, 1);
      ctx.restore();
    }
  }

  private drawSilkBannerRibbon(
    ctx: CanvasRenderingContext2D,
    banner: SilkBanner,
    theme: BannerTheme,
  ): void {
    const nodes = banner.nodes;
    const halfBase = banner.width * 0.5;
    for (let i = 0; i < nodes.length - 1; i++) {
      const n0 = nodes[i];
      const n1 = nodes[i + 1];
      const isTail = i === nodes.length - 2;
      const dx = n1.x - n0.x;
      const dy = Math.max(1, n1.y - n0.y);
      const steps = Math.max(2, Math.ceil(dy / 2));
      for (let s = 0; s < steps; s++) {
        const t = s / steps;
        const sy = Math.round(n0.y + dy * t);
        const cx = Math.round(n0.x + dx * t);
        const rowH = s === steps - 1 ? Math.max(2, Math.round(n1.y) - sy + 1) : 2;
        const hw = Math.max(2, Math.round(halfBase - (isTail ? 0 : 0)));
        const left = cx - hw;
        const w = hw * 2 + 1;
        const leaningRight = dx >= 0.4;
        if (isTail && t >= 0.48) {
          // Crisp notched swallowtail bottom split into two pixel-stepped tails
          const notchHalf = Math.max(1, Math.round((t - 0.45) * 4.5));
          const leftW = Math.max(2, hw - notchHalf + 1);
          const rightX = cx + notchHalf;
          const rightW = Math.max(2, hw - notchHalf + 1);
          ctx.fillStyle = theme.outline;
          ctx.fillRect(left - 1, sy, leftW + 2, rowH);
          ctx.fillRect(rightX - 1, sy, rightW + 2, rowH);
          ctx.fillStyle = theme.shade;
          ctx.fillRect(left, sy, leftW, rowH);
          ctx.fillStyle = theme.fill;
          ctx.fillRect(rightX, sy, rightW, rowH);
          ctx.fillStyle = theme.trim;
          ctx.fillRect(left, sy, 1, rowH);
          ctx.fillRect(rightX + rightW - 1, sy, 1, rowH);
        } else {
          // Dark pixel outline left/right
          ctx.fillStyle = theme.outline;
          ctx.fillRect(left - 1, sy, w + 2, rowH);
          // Main silk body + subtle windward/shadow fold shading
          ctx.fillStyle = i % 2 === 1 ? theme.shade : theme.fill;
          ctx.fillRect(left, sy, w, rowH);
          ctx.fillStyle = leaningRight ? theme.highlight : theme.shade;
          ctx.fillRect(leaningRight ? left + 2 : left + w - 4, sy, 2, rowH);
          // Arena trim stripes (gold or cyan) along edges
          ctx.fillStyle = theme.trim;
          ctx.fillRect(left + 1, sy, 1, rowH);
          ctx.fillRect(left + w - 2, sy, 1, rowH);
        }
      }
    }
    // Small woven crest emblem on upper-middle segment (integer snapped)
    const crestNode = nodes[1];
    const crestNext = nodes[2];
    const cx = Math.round((crestNode.x + crestNext.x) * 0.5);
    const cy = Math.round((crestNode.y + crestNext.y) * 0.5);
    ctx.fillStyle = theme.outline;
    ctx.fillRect(cx - 3, cy - 3, 7, 7);
    ctx.fillStyle = theme.trim;
    ctx.fillRect(cx - 1, cy - 3, 3, 7);
    ctx.fillRect(cx - 3, cy - 1, 7, 3);
    ctx.fillStyle = theme.shade;
    ctx.fillRect(cx - 1, cy - 1, 3, 3);
    // Tiny swaying bottom tassels at tip corners
    const tip = nodes[nodes.length - 1];
    const tx = Math.round(tip.x);
    const ty = Math.round(tip.y) + 1;
    const hw = Math.round(halfBase);
    ctx.fillStyle = theme.outline;
    ctx.fillRect(tx - hw, ty, 3, 4);
    ctx.fillRect(tx + hw - 2, ty, 3, 4);
    ctx.fillStyle = theme.trim;
    ctx.fillRect(tx - hw + 1, ty, 1, 3);
    ctx.fillRect(tx + hw - 1, ty, 1, 3);
  }

  private drawHangingSilkBanners(ctx: CanvasRenderingContext2D, arena: ArenaTheme): void {
    const theme = BANNER_THEMES[arena.id] ?? BANNER_THEMES.moonlit_pagoda;
    ctx.save();
    for (const banner of this.silkBanners) {
      if (banner.kind !== 'hanging') continue;
      const ax = Math.round(banner.anchorX);
      const ay = Math.round(banner.anchorY);
      const rodHalf = Math.round(banner.width * 0.5) + 3;
      // Thin dark cord connecting to top eaves behind HUD
      ctx.globalAlpha = 0.55;
      ctx.fillStyle = theme.outline;
      ctx.fillRect(ax - 3, 0, 1, ay);
      ctx.fillRect(ax + 3, 0, 1, ay);
      ctx.globalAlpha = 0.9;
      // Silk cloth ribbon first, topped by crisp mounting crossbar & trim endcaps
      this.drawSilkBannerRibbon(ctx, banner, theme);
      ctx.fillStyle = theme.outline;
      ctx.fillRect(ax - rodHalf - 1, ay - 2, rodHalf * 2 + 3, 4);
      ctx.fillStyle = theme.rod;
      ctx.fillRect(ax - rodHalf, ay - 1, rodHalf * 2 + 1, 2);
      ctx.fillStyle = theme.trim;
      ctx.fillRect(ax - rodHalf - 1, ay - 1, 2, 2);
      ctx.fillRect(ax + rodHalf, ay - 1, 2, 2);
    }
    ctx.restore();
  }

  private drawBanner(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    _color: string,
    _phase: number,
    arenaId?: ArenaId,
  ): void {
    const theme = BANNER_THEMES[arenaId ?? this.activeArenaId] ?? BANNER_THEMES.moonlit_pagoda;
    ctx.fillStyle = '#2d1c1e';
    ctx.fillRect(x - 1, y - 16, 3, 96);
    ctx.fillRect(x - 8, y - 12, 17, 2);
    ctx.fillStyle = theme.trim;
    ctx.fillRect(x - 8, y - 12, 2, 2);
    ctx.fillRect(x + 7, y - 12, 2, 2);
    const poleBanner = this.silkBanners.find(
      (b) => b.kind === 'pole' && Math.abs(b.anchorX - x) < 8,
    );
    if (poleBanner) {
      this.drawSilkBannerRibbon(ctx, poleBanner, theme);
    }
  }

  private drawToriiGate(ctx: CanvasRenderingContext2D, cx: number, arena: ArenaTheme): void {
    const moonHighlight = mixHex(arena.moonCore, '#ffffff', 0.32);
    const woodMain =
      arena.id === 'blood_moon_shrine'
        ? '#5b1922'
        : arena.id === 'stormy_rooftops'
          ? '#2b3248'
          : '#5a2328';
    const woodTrim =
      arena.id === 'blood_moon_shrine'
        ? '#8f2533'
        : arena.id === 'stormy_rooftops'
          ? '#465475'
          : '#7d2f33';
    ctx.save();
    ctx.globalAlpha = 0.78;
    // Left & right main pillars + stone base plinths
    for (const px of [cx - 26, cx + 20]) {
      ctx.fillStyle = '#18111c';
      ctx.fillRect(px - 2, FLOOR_Y - 12, 10, 12);
      ctx.fillStyle = '#100a14';
      ctx.fillRect(px - 1, FLOOR_Y - 108, 8, 96);
      ctx.fillStyle = woodMain;
      ctx.fillRect(px, FLOOR_Y - 108, 6, 96);
      ctx.fillStyle = woodTrim;
      ctx.fillRect(px + 1, FLOOR_Y - 108, 2, 96);
    }
    // Lower crossbeam (nuki)
    ctx.fillStyle = '#100a14';
    ctx.fillRect(cx - 34, FLOOR_Y - 88, 68, 7);
    ctx.fillStyle = woodMain;
    ctx.fillRect(cx - 33, FLOOR_Y - 87, 66, 5);
    // Center plaque
    ctx.fillStyle = '#160d18';
    ctx.fillRect(cx - 5, FLOOR_Y - 104, 10, 18);
    ctx.fillStyle = '#c88c4b';
    ctx.fillRect(cx - 3, FLOOR_Y - 102, 6, 14);
    // Upper lintel (kasagi) with upturned ends + 1px moonlight rim
    ctx.fillStyle = '#100a14';
    ctx.fillRect(cx - 42, FLOOR_Y - 114, 84, 9);
    ctx.fillRect(cx - 46, FLOOR_Y - 117, 10, 5);
    ctx.fillRect(cx + 36, FLOOR_Y - 117, 10, 5);
    ctx.fillStyle = woodTrim;
    ctx.fillRect(cx - 41, FLOOR_Y - 113, 82, 6);
    ctx.fillRect(cx - 45, FLOOR_Y - 116, 8, 3);
    ctx.fillRect(cx + 37, FLOOR_Y - 116, 8, 3);
    ctx.fillStyle = moonHighlight;
    ctx.globalAlpha = 0.45;
    ctx.fillRect(cx - 40, FLOOR_Y - 114, 80, 1);
    ctx.fillRect(cx - 45, FLOOR_Y - 117, 6, 1);
    ctx.fillRect(cx + 39, FLOOR_Y - 117, 6, 1);
    ctx.restore();
  }

  private drawArenaFloorAndPlatforms(
    ctx: CanvasRenderingContext2D,
    arena: ArenaTheme,
    platforms = PLATFORMS,
  ): void {
    const moonHighlight = mixHex(arena.moonCore, '#ffffff', 0.36);

    // Matching side wing Torii shrine archways, wooden railings & flanking banners (in world space)
    this.drawToriiGate(ctx, 134, arena);
    this.drawToriiGate(ctx, WORLD_W - 134, arena);
    ctx.save();
    ctx.globalAlpha = 0.68;
    // Wooden courtyard railings under side balconies
    for (const rxStart of [34, WORLD_W - 166]) {
      ctx.fillStyle = '#160d18';
      ctx.fillRect(rxStart, FLOOR_Y - 15, 132, 3);
      ctx.fillStyle = '#472c36';
      ctx.fillRect(rxStart, FLOOR_Y - 14, 132, 1);
      for (let px = rxStart + 4; px <= rxStart + 126; px += 22) {
        ctx.fillStyle = '#251722';
        ctx.fillRect(px, FLOOR_Y - 17, 3, 17);
      }
    }
    this.drawBanner(ctx, 34, 220, '#3286c9', 0, arena.id);
    this.drawBanner(ctx, WORLD_W - 34, 220, '#ba3a42', 2.1, arena.id);
    ctx.restore();

    // Stone floor deck across full 1280px side-scrolling arena
    ctx.fillStyle = '#3f2f3c';
    ctx.fillRect(-16, FLOOR_Y, WORLD_W + 32, 6);
    ctx.fillStyle = '#5a4350';
    ctx.fillRect(-16, FLOOR_Y, WORLD_W + 32, 2);
    // Crisp 1px moonlight rim along the floor surface
    ctx.fillStyle = moonHighlight;
    ctx.globalAlpha = 0.42;
    ctx.fillRect(-16, FLOOR_Y, WORLD_W + 32, 1);
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#241a26';
    ctx.fillRect(-16, FLOOR_Y + 6, WORLD_W + 32, ARENA_H - FLOOR_Y + 16);

    // Individual carved stone slabs
    for (let x = 0; x < WORLD_W; x += 24) {
      ctx.fillStyle = x % 48 === 0 ? '#4e3946' : '#45323e';
      ctx.fillRect(x + 1, FLOOR_Y + 1, 22, 4);
      ctx.fillStyle = '#2f2130';
      ctx.fillRect(x + 1, FLOOR_Y + 7, 22, 12);
      if (x % 72 === 0) {
        ctx.fillStyle = '#5b6c4a'; // subtle moss tuft
        ctx.fillRect(x + 4, FLOOR_Y, 4, 2);
      }
    }

    // Center inlaid duel emblem line + subtle wing court markers
    ctx.fillStyle = '#d4a059';
    ctx.fillRect(WORLD_W / 2 - 2, FLOOR_Y, 4, 6);
    ctx.fillRect(WORLD_W / 2 - 14, FLOOR_Y + 1, 28, 2);
    ctx.fillStyle = '#8b6844';
    ctx.fillRect(WORLD_OFFSET - 1, FLOOR_Y + 1, 2, 4);
    ctx.fillRect(WORLD_W - WORLD_OFFSET - 1, FLOOR_Y + 1, 2, 4);

    // Elevated one-way dueling platforms (exact flat collision top at p.y, wood planks & corner brackets)
    for (const p of platforms) {
      // Corner support brackets tucked cleanly under left and right edges
      ctx.fillStyle = '#120b18';
      ctx.fillRect(p.x + 3, p.y + p.h, 7, 6);
      ctx.fillRect(p.x + p.w - 10, p.y + p.h, 7, 6);
      ctx.fillStyle = '#523842';
      ctx.fillRect(p.x + 4, p.y + p.h, 5, 4);
      ctx.fillRect(p.x + p.w - 9, p.y + p.h, 5, 4);
      ctx.fillStyle = '#c88c4b';
      ctx.fillRect(p.x + 5, p.y + p.h + 1, 2, 2);
      ctx.fillRect(p.x + p.w - 7, p.y + p.h + 1, 2, 2);

      // Dark outer frame & underside shadow
      ctx.fillStyle = '#140d1b';
      ctx.fillRect(p.x - 1, p.y + 1, p.w + 2, p.h);

      // Timber body + alternating pixel wood plank segments & grain lines
      ctx.fillStyle = '#4e3541';
      ctx.fillRect(p.x, p.y + 2, p.w, p.h - 2);
      for (let px = p.x + 3; px < p.x + p.w - 3; px += 12) {
        const plankW = Math.min(11, p.x + p.w - 3 - px);
        ctx.fillStyle = ((px - p.x) / 12) % 2 === 0 ? '#5c3f49' : '#462f3b';
        ctx.fillRect(px, p.y + 2, plankW, p.h - 3);
        // Vertical seam & horizontal wood grain accent
        ctx.fillStyle = '#291a26';
        ctx.fillRect(px + plankW, p.y + 2, 1, p.h - 2);
        ctx.fillStyle = '#6f4e56';
        ctx.fillRect(px + 2, p.y + 4, Math.max(1, plankW - 4), 1);
      }
      // Subtle underside depth shadow
      ctx.fillStyle = '#291a26';
      ctx.fillRect(p.x, p.y + p.h - 1, p.w, 1);

      // Flat collision top edge + crisp 1px moonlight rim-highlight
      ctx.fillStyle = '#9c7880';
      ctx.fillRect(p.x, p.y + 1, p.w, 1);
      ctx.fillStyle = moonHighlight;
      ctx.fillRect(p.x + 1, p.y, p.w - 2, 1);
      ctx.fillStyle = '#ffffff';
      ctx.globalAlpha = 0.45;
      ctx.fillRect(p.x + 3, p.y, p.w - 6, 1);
      ctx.globalAlpha = 1;

      // Brass/gold trim endcaps
      ctx.fillStyle = '#c88c4b';
      ctx.fillRect(p.x, p.y + 1, 3, p.h - 1);
      ctx.fillRect(p.x + p.w - 3, p.y + 1, 3, p.h - 1);
      ctx.fillStyle = '#ffe29a';
      ctx.fillRect(p.x + 1, p.y + 2, 1, 2);
      ctx.fillRect(p.x + p.w - 2, p.y + 2, 1, 2);
    }
  }

  private drawBraziers(ctx: CanvasRenderingContext2D): void {
    const positions = [58, WORLD_OFFSET + 46, WORLD_W - WORLD_OFFSET - 46, WORLD_W - 58];
    for (let idx = 0; idx < positions.length; idx++) {
      const bx = positions[idx];
      // Pedestal
      ctx.fillStyle = '#1f1526';
      ctx.fillRect(bx - 6, FLOOR_Y - 24, 12, 24);
      ctx.fillStyle = '#3b2938';
      ctx.fillRect(bx - 8, FLOOR_Y - 27, 16, 4);
      ctx.fillRect(bx - 10, FLOOR_Y - 30, 20, 3);

      // Flickering flame glow
      const flicker = Math.sin(this.worldTime * 14 + idx * 3.1) * 2;
      const glowR = 26 + flicker;
      const grad = ctx.createRadialGradient(bx, FLOOR_Y - 36, 2, bx, FLOOR_Y - 36, glowR);
      grad.addColorStop(0, 'rgba(255, 196, 86, 0.34)');
      grad.addColorStop(1, 'rgba(255, 110, 40, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(bx, FLOOR_Y - 36, glowR, 0, Math.PI * 2);
      ctx.fill();

      // Pixel flames
      const h = 11 + Math.round(Math.abs(Math.sin(this.worldTime * 12 + idx)));
      ctx.fillStyle = '#e85a2b';
      ctx.fillRect(bx - 6, FLOOR_Y - 30 - h + 4, 12, h - 2);
      ctx.fillStyle = '#ff9e38';
      ctx.fillRect(bx - 4, FLOOR_Y - 30 - h + 2, 8, h - 2);
      ctx.fillStyle = '#fff0a6';
      ctx.fillRect(bx - 2, FLOOR_Y - 30 - h + 6, 4, h - 6);
    }
  }

  private drawShrineBraziers(ctx: CanvasRenderingContext2D): void {
    for (let i = 0; i < this.shrineBrazierXs.length; i++) {
      const bx = this.shrineBrazierXs[i];
      const flare = this.shrineBrazierFlare[i];
      const pulse = 0.72 + Math.sin(this.worldTime * 5.2 + i * 2.3) * 0.18 + flare * 0.55;

      // Ground contact shadow
      ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
      ctx.fillRect(bx - 9, FLOOR_Y - 1, 18, 2);

      // Subtle additive radial glow stamp behind brazier fire bowl
      this.stampGlow(
        ctx,
        'amber',
        bx,
        FLOOR_Y - 13,
        28 + flare * 12,
        Math.min(0.32, 0.22 * pulse + flare * 0.08),
      );
      if (flare > 0.04) {
        this.stampGlow(ctx, 'crimson', bx, FLOOR_Y - 14, 22 + flare * 10, 0.18 * Math.min(1, flare * 2));
      }

      // Compact stone Shrine Brazier pedestal & wide fire bowl grounded on FLOOR_Y
      this.drawOutlinedRect(ctx, bx - 4, FLOOR_Y - 6, 8, 6, '#2b2029');
      ctx.fillStyle = '#4a3843';
      ctx.fillRect(bx - 3, FLOOR_Y - 5, 6, 2);
      this.drawOutlinedRect(ctx, bx - 7, FLOOR_Y - 11, 14, 5, '#3b2933');
      ctx.fillStyle = '#664a55';
      ctx.fillRect(bx - 6, FLOOR_Y - 11, 12, 1);

      // Crimson-orange coals & flickering pixel flame
      const h = 5 + Math.round(Math.abs(Math.sin(this.worldTime * 10 + i * 1.9)) * 2) + Math.round(flare * 6);
      ctx.fillStyle = '#d93829';
      ctx.fillRect(bx - 5, FLOOR_Y - 11 - h + 2, 10, h - 1);
      ctx.fillStyle = '#ff8c2e';
      ctx.fillRect(bx - 3, FLOOR_Y - 11 - h, 6, h);
      ctx.fillStyle = '#ffe38f';
      ctx.fillRect(bx - 1, FLOOR_Y - 11 - Math.max(2, h - 2), 2, Math.max(2, h - 2));
    }
  }

  private drawScarf(ctx: CanvasRenderingContext2D, nodes: ScarfNode[], pal: typeof P1_PAL): void {
    // Subtle dark pixel outline pass
    ctx.fillStyle = OUTLINE;
    for (let i = nodes.length - 1; i >= 1; i--) {
      const n = nodes[i];
      const w = i < 3 ? 6 : i < 5 ? 5 : 4;
      const h = i < 4 ? 5 : 4;
      ctx.fillRect(Math.round(n.x - w / 2) - 1, Math.round(n.y - h / 2) - 1, w + 2, h + 2);
    }
    // Colored flowing cloth pass
    for (let i = nodes.length - 1; i >= 1; i--) {
      const n = nodes[i];
      const w = i < 3 ? 5 : i < 5 ? 4 : 3;
      const h = i < 4 ? 4 : 3;
      ctx.fillStyle = i % 2 === 0 ? pal.scarf : pal.scarfShade;
      ctx.fillRect(Math.round(n.x - w / 2), Math.round(n.y - h / 2), w, h);
    }
    // Highlight edge on base of scarf/cloak
    ctx.fillStyle = pal.trim;
    ctx.fillRect(Math.round(nodes[1].x - 1), Math.round(nodes[1].y - 1), 2, 1);
  }

  private drawOutlinedRect(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    fill: string,
    outline = OUTLINE,
  ): void {
    const rx = Math.round(x);
    const ry = Math.round(y);
    const rw = Math.round(w);
    const rh = Math.round(h);
    ctx.fillStyle = outline;
    ctx.fillRect(rx - 1, ry - 1, rw + 2, rh + 2);
    ctx.fillStyle = fill;
    ctx.fillRect(rx, ry, rw, rh);
  }

  private drawOutlinedPixelText(
    ctx: CanvasRenderingContext2D,
    text: string,
    x: number,
    y: number,
    fillColor: string,
    outlineColor = '#090512',
  ): void {
    const px = Math.round(x);
    const py = Math.round(y);
    ctx.fillStyle = outlineColor;
    ctx.fillText(text, px - 1, py);
    ctx.fillText(text, px + 1, py);
    ctx.fillText(text, px, py - 1);
    ctx.fillText(text, px, py + 1);
    ctx.fillText(text, px + 1, py + 1);
    ctx.fillStyle = fillColor;
    ctx.fillText(text, px, py);
  }

  private drawFighterSprite(
    ctx: CanvasRenderingContext2D,
    f: FighterState,
    match: MatchState | undefined,
    sheetId: SpriteSheetId,
    _flash: boolean,
    isBossShadow = false,
  ): boolean {
    const sheet = getLoadedSpriteSheet(sheetId);
    const loadedAirHurt =
      sheetId === 'default'
        ? getLoadedRoninAirHurtStrip()
        : sheetId === 'crimson_bandit'
          ? getLoadedCrimsonBanditAirHurtStrip()
          : sheetId === 'iron_brute'
            ? getLoadedIronBruteAirHurtStrip()
            : sheetId === 'crimson_fang'
              ? getLoadedCrimsonFangAirHurtStrip()
              : sheetId === 'shadow_shogun'
                ? getLoadedShadowShogunAirHurtStrip()
                : sheetId === 'primal_blade'
                  ? getLoadedPrimalBladeAirHurtStrip()
                  : sheetId === 'blood_moon_rex' && f.bossId === 'blood_moon_rex'
                    ? getLoadedBloodMoonRexPhase2Strip()
                    : null;

    const isAirHurtPose =
      loadedAirHurt !== null &&
      (f.pose === 'ko' ||
        f.hurtTimer > 0 ||
        f.stunTimer > 0 ||
        f.pose === 'hit' ||
        f.pose === 'stun' ||
        (f.dashTimer ?? 0) > 0 ||
        f.attackKind === 'lunge' ||
        (!f.attackKind &&
          (!f.grounded ||
            f.pose === 'jump' ||
            f.pose === 'doubleJump' ||
            f.pose === 'fall')));
    const roninAirHurtStrip = sheetId === 'default' && isAirHurtPose ? loadedAirHurt : null;
    const crimsonBanditAirHurtStrip =
      sheetId === 'crimson_bandit' && isAirHurtPose ? loadedAirHurt : null;
    const ironBruteAirHurtStrip =
      sheetId === 'iron_brute' && isAirHurtPose ? loadedAirHurt : null;

    const canUseRoninStrip =
      sheetId === 'default' &&
      !roninAirHurtStrip &&
      f.pose !== 'ko' &&
      (f.dashTimer ?? 0) <= 0 &&
      f.hurtTimer <= 0 &&
      f.stunTimer <= 0;
    const roninAttacksStrip =
      canUseRoninStrip &&
      (f.attackKind === 'slash' ||
        f.attackKind === 'upSlash' ||
        f.attackKind === 'heavy' ||
        f.attackKind === 'rage' ||
        f.attackKind === 'waterArt')
        ? getLoadedRoninAttacksStrip()
        : null;
    const roninRunStrip =
      canUseRoninStrip && f.grounded && !f.attackKind && f.pose === 'run'
        ? getLoadedRoninRunStrip()
        : null;
    const roninIdleMetaStrip =
      canUseRoninStrip &&
      f.grounded &&
      !f.attackKind &&
      (f.pose === 'idle' || f.pose === 'guard' || f.pose === 'victory')
        ? getLoadedRoninIdleMetaStrip()
        : null;
    const canUseBanditStrip =
      sheetId === 'crimson_bandit' &&
      !crimsonBanditAirHurtStrip &&
      f.pose !== 'ko' &&
      (f.dashTimer ?? 0) <= 0 &&
      f.hurtTimer <= 0 &&
      f.stunTimer <= 0;
    const crimsonBanditAttacksStrip =
      canUseBanditStrip &&
      (f.attackKind === 'slash' ||
        f.attackKind === 'upSlash' ||
        f.attackKind === 'heavy' ||
        f.attackKind === 'rage' ||
        f.attackKind === 'waterArt')
        ? getLoadedCrimsonBanditAttacksStrip()
        : null;
    const crimsonBanditRunStrip =
      canUseBanditStrip && f.grounded && !f.attackKind && f.pose === 'run'
        ? getLoadedCrimsonBanditRunStrip()
        : null;
    const crimsonBanditIdleMetaStrip =
      canUseBanditStrip &&
      f.grounded &&
      !f.attackKind &&
      (f.pose === 'idle' || f.pose === 'guard' || f.pose === 'victory')
        ? getLoadedCrimsonBanditIdleMetaStrip()
        : null;
    const ironBruteIdleMetaStrip =
      sheetId === 'iron_brute' &&
      f.grounded &&
      !f.attackKind &&
      (f.dashTimer ?? 0) <= 0 &&
      f.hurtTimer <= 0 &&
      f.stunTimer <= 0 &&
      (f.pose === 'idle' || f.pose === 'guard' || f.pose === 'victory')
        ? getLoadedIronBruteIdleMetaStrip()
        : null;
    const ironBruteAttacksStrip =
      sheetId === 'iron_brute' &&
      !ironBruteAirHurtStrip &&
      (f.dashTimer ?? 0) <= 0 &&
      f.hurtTimer <= 0 &&
      f.stunTimer <= 0 &&
      f.pose !== 'ko' &&
      (f.attackKind === 'slash' ||
        f.attackKind === 'upSlash' ||
        f.attackKind === 'heavy' ||
        f.attackKind === 'rage' ||
        f.attackKind === 'waterArt')
        ? getLoadedIronBruteAttacksStrip()
        : null;
    const ironBruteRunStrip =
      sheetId === 'iron_brute' &&
      !ironBruteAirHurtStrip &&
      f.grounded &&
      !f.attackKind &&
      (f.dashTimer ?? 0) <= 0 &&
      f.hurtTimer <= 0 &&
      f.stunTimer <= 0 &&
      f.pose === 'run'
        ? getLoadedIronBruteRunStrip()
        : null;
    const crimsonFangBossPattern =
      sheetId === 'crimson_fang' && f.bossId === 'crimson_fang'
        ? match?.crimsonBoss?.pattern
        : undefined;
    const isCrimsonFangAirHurtBoss =
      crimsonFangBossPattern === 'leapRise' ||
      crimsonFangBossPattern === 'leapPause' ||
      crimsonFangBossPattern === 'dashSlash' ||
      crimsonFangBossPattern === 'slamRecover';
    const crimsonFangAirHurtStrip =
      sheetId === 'crimson_fang' &&
      (isAirHurtPose || (loadedAirHurt !== null && isCrimsonFangAirHurtBoss))
        ? loadedAirHurt
        : null;
    const isCrimsonFangLeapSlam = crimsonFangBossPattern === 'leapSlam';
    const crimsonFangAttacksStrip =
      sheetId === 'crimson_fang' &&
      !crimsonFangAirHurtStrip &&
      (f.dashTimer ?? 0) <= 0 &&
      f.hurtTimer <= 0 &&
      f.stunTimer <= 0 &&
      f.pose !== 'ko' &&
      (isCrimsonFangLeapSlam ||
        f.attackKind === 'slash' ||
        f.attackKind === 'upSlash' ||
        f.attackKind === 'heavy' ||
        f.attackKind === 'rage' ||
        f.attackKind === 'waterArt')
        ? getLoadedCrimsonFangAttacksStrip()
        : null;
    const crimsonFangRunStrip =
      sheetId === 'crimson_fang' &&
      !crimsonFangAirHurtStrip &&
      f.grounded &&
      !f.attackKind &&
      (f.dashTimer ?? 0) <= 0 &&
      f.hurtTimer <= 0 &&
      f.stunTimer <= 0 &&
      f.pose === 'run'
        ? getLoadedCrimsonFangRunStrip()
        : null;
    const crimsonFangIdleMetaStrip =
      sheetId === 'crimson_fang' &&
      !crimsonFangAirHurtStrip &&
      !crimsonFangAttacksStrip &&
      !crimsonFangRunStrip &&
      f.pose !== 'ko' &&
      (f.dashTimer ?? 0) <= 0 &&
      f.hurtTimer <= 0 &&
      f.stunTimer <= 0
        ? getLoadedCrimsonFangIdleMetaStrip()
        : null;
    const shadowShogunBossPattern =
      sheetId === 'shadow_shogun' && isBossShadow ? match?.shadowBoss?.pattern : undefined;
    const isShadowAirHurtBoss =
      shadowShogunBossPattern === 'counterLunge' || shadowShogunBossPattern === 'moonRecover';
    const shadowShogunAirHurtStrip =
      sheetId === 'shadow_shogun' &&
      (isAirHurtPose || (loadedAirHurt !== null && isShadowAirHurtBoss))
        ? loadedAirHurt
        : null;
    const isShadowParry = shadowShogunBossPattern === 'parryStance';
    const isShadowMoonWindup =
      shadowShogunBossPattern === 'moonCharge' || shadowShogunBossPattern === 'moonTelegraph';
    const isShadowMoonFire = shadowShogunBossPattern === 'moonFire';
    const isShadowAttackBoss = isShadowMoonWindup || isShadowMoonFire;
    const isOtherShadowBossPattern = isShadowAttackBoss || isShadowAirHurtBoss;
    const shadowShogunAttacksStrip =
      sheetId === 'shadow_shogun' &&
      !shadowShogunAirHurtStrip &&
      !isShadowAirHurtBoss &&
      (f.dashTimer ?? 0) <= 0 &&
      f.hurtTimer <= 0 &&
      f.stunTimer <= 0 &&
      f.pose !== 'ko' &&
      (isShadowAttackBoss ||
        f.attackKind === 'slash' ||
        f.attackKind === 'upSlash' ||
        f.attackKind === 'heavy' ||
        f.attackKind === 'rage' ||
        f.attackKind === 'waterArt')
        ? getLoadedShadowShogunAttacksStrip()
        : null;
    const shadowShogunRunStrip =
      sheetId === 'shadow_shogun' &&
      !shadowShogunAirHurtStrip &&
      !isOtherShadowBossPattern &&
      f.grounded &&
      !f.attackKind &&
      (f.dashTimer ?? 0) <= 0 &&
      f.hurtTimer <= 0 &&
      f.stunTimer <= 0 &&
      f.pose === 'run'
        ? getLoadedShadowShogunRunStrip()
        : null;
    const shadowShogunIdleMetaStrip =
      sheetId === 'shadow_shogun' &&
      !shadowShogunAirHurtStrip &&
      !isOtherShadowBossPattern &&
      f.grounded &&
      !f.attackKind &&
      (f.dashTimer ?? 0) <= 0 &&
      f.hurtTimer <= 0 &&
      f.stunTimer <= 0 &&
      (f.pose === 'idle' || f.pose === 'guard' || f.pose === 'victory' || isShadowParry)
        ? getLoadedShadowShogunIdleMetaStrip()
        : null;
    const primalBladeAirHurtStrip =
      sheetId === 'primal_blade' && isAirHurtPose ? loadedAirHurt : null;
    const primalBladeAttacksStrip =
      sheetId === 'primal_blade' &&
      !primalBladeAirHurtStrip &&
      (f.dashTimer ?? 0) <= 0 &&
      f.hurtTimer <= 0 &&
      f.stunTimer <= 0 &&
      f.pose !== 'ko' &&
      (f.attackKind === 'slash' ||
        f.attackKind === 'upSlash' ||
        f.attackKind === 'heavy' ||
        f.attackKind === 'rage' ||
        f.attackKind === 'waterArt')
        ? getLoadedPrimalBladeAttacksStrip()
        : null;
    const primalBladeRunStrip =
      sheetId === 'primal_blade' &&
      !primalBladeAirHurtStrip &&
      f.grounded &&
      !f.attackKind &&
      (f.dashTimer ?? 0) <= 0 &&
      f.hurtTimer <= 0 &&
      f.stunTimer <= 0 &&
      f.pose === 'run'
        ? getLoadedPrimalBladeRunStrip()
        : null;
    const primalBladeIdleMetaStrip =
      sheetId === 'primal_blade' &&
      !primalBladeAirHurtStrip &&
      f.grounded &&
      !f.attackKind &&
      (f.dashTimer ?? 0) <= 0 &&
      f.hurtTimer <= 0 &&
      f.stunTimer <= 0 &&
      (f.pose === 'idle' || f.pose === 'guard' || f.pose === 'victory')
        ? getLoadedPrimalBladeIdleMetaStrip()
        : null;
    const rexBossPattern =
      sheetId === 'blood_moon_rex' && f.bossId === 'blood_moon_rex'
        ? match?.rexBoss?.pattern
        : undefined;
    const isRexSpecialPattern =
      rexBossPattern === 'leapRise' ||
      rexBossPattern === 'leapPause' ||
      rexBossPattern === 'leapSlam' ||
      rexBossPattern === 'stompWindup' ||
      rexBossPattern === 'stompSlam' ||
      rexBossPattern === 'tailWindup' ||
      rexBossPattern === 'tailSweep' ||
      rexBossPattern === 'roarPulse' ||
      rexBossPattern === 'enrageTransition' ||
      rexBossPattern === 'vulnerableRecover';
    const bloodMoonRexWalkStrip =
      sheetId === 'blood_moon_rex' &&
      f.bossId === 'blood_moon_rex' &&
      !isRexSpecialPattern &&
      f.pose !== 'ko' &&
      f.hurtTimer <= 0 &&
      f.stunTimer <= 0 &&
      f.pose !== 'hit' &&
      f.pose !== 'stun' &&
      (f.pose === 'run' || Math.abs(f.vx) > 10)
        ? getLoadedBloodMoonRexWalkStrip()
        : null;
    const isRexAttackStripPattern =
      rexBossPattern === 'roarPulse' ||
      rexBossPattern === 'enrageTransition' ||
      rexBossPattern === 'tailWindup' ||
      rexBossPattern === 'tailSweep' ||
      rexBossPattern === 'stompWindup' ||
      rexBossPattern === 'stompSlam';
    const isRexOtherSheetPattern =
      rexBossPattern === 'leapRise' ||
      rexBossPattern === 'leapPause' ||
      rexBossPattern === 'leapSlam' ||
      rexBossPattern === 'vulnerableRecover';
    const isRexPhase2StripPattern =
      rexBossPattern === 'leapRise' ||
      rexBossPattern === 'leapPause' ||
      rexBossPattern === 'leapSlam' ||
      rexBossPattern === 'vulnerableRecover';
    const bloodMoonRexPhase2Strip =
      sheetId === 'blood_moon_rex' &&
      f.bossId === 'blood_moon_rex' &&
      (f.pose === 'ko' ||
        f.hurtTimer > 0 ||
        f.stunTimer > 0 ||
        f.pose === 'hit' ||
        f.pose === 'stun' ||
        isRexPhase2StripPattern)
        ? loadedAirHurt
        : null;
    const bloodMoonRexAttacksStrip =
      sheetId === 'blood_moon_rex' &&
      f.bossId === 'blood_moon_rex' &&
      !bloodMoonRexPhase2Strip &&
      !bloodMoonRexWalkStrip &&
      !isRexOtherSheetPattern &&
      f.pose !== 'ko' &&
      f.hurtTimer <= 0 &&
      f.stunTimer <= 0 &&
      f.pose !== 'hit' &&
      f.pose !== 'stun' &&
      (isRexAttackStripPattern || (f.pose !== 'run' && Math.abs(f.vx) <= 10))
        ? getLoadedBloodMoonRexAttacksStrip()
        : null;
    const activeStrip =
      roninAirHurtStrip ??
      crimsonBanditAirHurtStrip ??
      ironBruteAirHurtStrip ??
      crimsonFangAirHurtStrip ??
      shadowShogunAirHurtStrip ??
      primalBladeAirHurtStrip ??
      bloodMoonRexPhase2Strip ??
      roninAttacksStrip ??
      roninRunStrip ??
      roninIdleMetaStrip ??
      crimsonBanditAttacksStrip ??
      crimsonBanditRunStrip ??
      crimsonBanditIdleMetaStrip ??
      ironBruteAttacksStrip ??
      ironBruteRunStrip ??
      ironBruteIdleMetaStrip ??
      crimsonFangAttacksStrip ??
      crimsonFangRunStrip ??
      crimsonFangIdleMetaStrip ??
      shadowShogunAttacksStrip ??
      shadowShogunRunStrip ??
      shadowShogunIdleMetaStrip ??
      primalBladeAttacksStrip ??
      primalBladeRunStrip ??
      primalBladeIdleMetaStrip ??
      bloodMoonRexAttacksStrip ??
      bloodMoonRexWalkStrip;

    if (f.pose === 'ko' && !loadedAirHurt) return false;
    if (!activeStrip && !sheet) return false;

    const cell =
      sheetId === 'blood_moon_rex'
        ? selectRexFrame(f, match)
        : sheetId === 'shadow_shogun'
          ? selectShadowShogunFrame(f, match, isBossShadow)
          : selectStandardFighterFrame(f, match, sheetId);
    const stripFrameIndex =
      roninAirHurtStrip ||
      crimsonBanditAirHurtStrip ||
      ironBruteAirHurtStrip ||
      crimsonFangAirHurtStrip ||
      shadowShogunAirHurtStrip ||
      primalBladeAirHurtStrip
        ? f.pose === 'ko'
          ? 5
          : crimsonFangBossPattern === 'slamRecover' ||
              shadowShogunBossPattern === 'moonRecover' ||
              f.hurtTimer > 0 ||
              f.stunTimer > 0 ||
              f.pose === 'hit' ||
              f.pose === 'stun'
            ? 4
            : crimsonFangBossPattern === 'dashSlash' ||
                shadowShogunBossPattern === 'counterLunge' ||
                (f.dashTimer ?? 0) > 0 ||
                f.attackKind === 'lunge'
              ? 3
              : crimsonFangBossPattern === 'leapPause'
                ? 2
                : crimsonFangBossPattern === 'leapRise'
                  ? 0
                  : f.pose === 'doubleJump'
                    ? 1
                    : f.pose === 'fall'
                      ? 2
                      : 0
        : roninAttacksStrip
        ? f.attackKind === 'slash'
          ? f.comboStep === 2
            ? 1
            : 0
          : f.attackKind === 'upSlash'
            ? 2
            : f.attackKind === 'waterArt'
              ? 5
              : f.attackTimer < 0.16
                ? 3
                : 4
        : crimsonBanditAttacksStrip
          ? f.attackKind === 'slash'
            ? f.comboStep === 2
              ? 1
              : 0
            : f.attackKind === 'upSlash'
              ? 2
              : f.attackKind === 'rage' || f.attackKind === 'waterArt'
                ? 5
                : f.attackTimer < 0.16
                  ? 3
                  : 4
          : ironBruteAttacksStrip
            ? f.attackKind === 'slash'
              ? f.comboStep === 2
                ? 1
                : 0
              : f.attackKind === 'upSlash'
                ? 2
                : f.attackKind === 'rage' || f.attackKind === 'waterArt'
                  ? 5
                  : f.attackTimer < 0.18
                    ? 3
                    : 4
            : crimsonFangAttacksStrip
              ? isCrimsonFangLeapSlam
                ? 4
                : f.attackKind === 'slash'
                  ? f.comboStep === 2
                    ? 1
                    : 0
                  : f.attackKind === 'upSlash'
                    ? 2
                    : f.attackKind === 'rage' || f.attackKind === 'waterArt'
                      ? 5
                      : f.attackTimer < 0.18
                        ? 3
                        : 4
              : shadowShogunAttacksStrip
                ? isShadowMoonWindup
                  ? 3
                  : isShadowMoonFire
                    ? 4
                    : f.attackKind === 'slash'
                      ? f.comboStep === 2
                        ? 1
                        : 0
                      : f.attackKind === 'upSlash'
                        ? 2
                        : f.attackKind === 'rage' || f.attackKind === 'waterArt'
                          ? 5
                          : f.attackTimer < 0.16
                            ? 3
                            : 4
                : primalBladeAttacksStrip
                  ? f.attackKind === 'slash'
                    ? f.comboStep === 2
                      ? 1
                      : 0
                    : f.attackKind === 'upSlash'
                      ? 2
                      : f.attackKind === 'rage' || f.attackKind === 'waterArt'
                        ? 5
                        : f.attackTimer < 0.16
                          ? 3
                          : 4
                  : roninRunStrip
              ? Math.floor(f.animTime * 12) % roninRunStrip.cols
            : crimsonBanditRunStrip
              ? Math.floor(f.animTime * 12) % crimsonBanditRunStrip.cols
              : ironBruteRunStrip
                ? Math.floor(f.animTime * 10) % ironBruteRunStrip.cols
                : crimsonFangRunStrip
                  ? Math.floor(f.animTime * 11) % crimsonFangRunStrip.cols
                  : shadowShogunRunStrip
                    ? Math.floor(f.animTime * 11) % shadowShogunRunStrip.cols
                    : primalBladeRunStrip
                      ? Math.floor(f.animTime * 12) % primalBladeRunStrip.cols
                    : bloodMoonRexPhase2Strip
                      ? f.pose === 'ko'
                        ? 5
                        : rexBossPattern === 'vulnerableRecover'
                          ? 3
                          : f.hurtTimer > 0 ||
                              f.stunTimer > 0 ||
                              f.pose === 'hit' ||
                              f.pose === 'stun'
                            ? 4
                            : rexBossPattern === 'leapPause'
                              ? 1
                              : rexBossPattern === 'leapSlam'
                                ? 2
                                : 0
                    : bloodMoonRexAttacksStrip
                      ? rexBossPattern === 'roarPulse' || rexBossPattern === 'enrageTransition'
                        ? 1
                        : rexBossPattern === 'tailWindup'
                          ? 2
                          : rexBossPattern === 'tailSweep'
                            ? 3
                            : rexBossPattern === 'stompWindup'
                              ? 4
                              : rexBossPattern === 'stompSlam'
                                ? 5
                                : 0
                      : bloodMoonRexWalkStrip
                        ? Math.floor(f.animTime * 8) % bloodMoonRexWalkStrip.cols
                        : roninIdleMetaStrip ||
                          crimsonBanditIdleMetaStrip ||
                          ironBruteIdleMetaStrip ||
                          crimsonFangIdleMetaStrip ||
                          shadowShogunIdleMetaStrip ||
                          primalBladeIdleMetaStrip
                        ? f.pose === 'guard' || (Boolean(shadowShogunIdleMetaStrip) && isShadowParry)
                          ? 2
                          : f.pose === 'victory'
                            ? 3
                            : Math.floor(f.animTime * 2.5) % 2
                        : 0;
    const stripCell = activeStrip?.cells?.[stripFrameIndex];
    const anchor = activeStrip
      ? stripCell
        ? { pivotX: stripCell.pivotX, footY: stripCell.footY }
        : (activeStrip.anchors[stripFrameIndex] ?? {
            pivotX: activeStrip.frameW * 0.5,
            footY: activeStrip.frameH * 0.85,
          })
      : (sheet!.anchors[cell.row]?.[cell.col] ?? {
          pivotX: sheet!.frameW * 0.5,
          footY: sheet!.frameH * 0.9,
        });
    const isBossScale = Boolean(f.bossId && f.bossId !== 'crimson_bandit');
    const koScaleGuard =
      (roninAirHurtStrip ||
        crimsonBanditAirHurtStrip ||
        ironBruteAirHurtStrip ||
        crimsonFangAirHurtStrip ||
        shadowShogunAirHurtStrip ||
        primalBladeAirHurtStrip) &&
      f.pose === 'ko'
        ? 0.9
        : 1.0;
    const stripBossMult =
      activeStrip && sheetId === 'crimson_fang' && f.bossId === 'crimson_fang'
        ? 1.42 / 1.15
        : activeStrip && sheetId === 'shadow_shogun' && isBossShadow
          ? 1.6 / 1.18
          : 1.0;
    const scale = activeStrip
      ? activeStrip.baseScale * koScaleGuard * stripBossMult
      : sheet!.baseScale * (isBossShadow ? 1.9 : isBossScale ? 1.8 : 1.0);

    ctx.save();

    // Procedural juice: Breathing, squash/stretch, run bounce, rotation tilt
    let breathY = 1.0;
    let breathX = 1.0;
    let tilt = 0;
    let liftY = 0;

    if (
      roninAirHurtStrip ||
      crimsonBanditAirHurtStrip ||
      ironBruteAirHurtStrip ||
      crimsonFangAirHurtStrip ||
      shadowShogunAirHurtStrip ||
      primalBladeAirHurtStrip ||
      roninAttacksStrip ||
      crimsonBanditAttacksStrip ||
      ironBruteAttacksStrip ||
      crimsonFangAttacksStrip ||
      shadowShogunAttacksStrip ||
      primalBladeAttacksStrip
    ) {
      tilt = 0;
    } else if (
      roninIdleMetaStrip ||
      crimsonBanditIdleMetaStrip ||
      ironBruteIdleMetaStrip ||
      crimsonFangIdleMetaStrip ||
      shadowShogunIdleMetaStrip ||
      primalBladeIdleMetaStrip
    ) {
      tilt = f.pose === 'guard' || (Boolean(shadowShogunIdleMetaStrip) && isShadowParry) ? -0.02 : 0;
    } else if (f.pose === 'idle') {
      const b = Math.sin(f.animTime * 4.2);
      breathY = 1.0 + b * 0.03;
      breathX = 1.0 - b * 0.02;
    } else if (
      roninRunStrip ||
      crimsonBanditRunStrip ||
      ironBruteRunStrip ||
      crimsonFangRunStrip ||
      shadowShogunRunStrip ||
      primalBladeRunStrip
    ) {
      tilt = 0.03;
    } else if (bloodMoonRexWalkStrip || bloodMoonRexAttacksStrip || bloodMoonRexPhase2Strip) {
      tilt = 0;
    } else if (f.pose === 'run') {
      const runCycle = Math.sin(f.animTime * 16);
      liftY = -Math.round(Math.abs(Math.cos(f.animTime * 16)) * 3);
      tilt = runCycle * 0.1;
      breathY = 1.02;
      breathX = 0.98;
    } else if (!f.grounded) {
      if (f.vy < -20) {
        breathY = 1.14;
        breathX = 0.88;
      } else if (f.vy > 20) {
        breathY = 0.94;
        breathX = 1.06;
      }
    } else if ((f.dashTimer ?? 0) > 0 || f.attackKind === 'lunge') {
      tilt = 0.18;
      breathY = 0.92;
      breathX = 1.14;
    } else if (f.hurtTimer > 0 || f.pose === 'hit' || f.pose === 'stun') {
      tilt = -0.12;
      breathY = 1.04;
      breathX = 0.96;
    } else if (f.guarding) {
      tilt = -0.06;
    }

    if (liftY !== 0) {
      ctx.translate(0, liftY);
    }
    if (tilt !== 0) {
      ctx.rotate(tilt * f.facing);
    }

    ctx.scale(f.squashX * breathX, f.squashY * breathY);

    const frameW = activeStrip ? (stripCell?.sw ?? activeStrip.frameW) : sheet!.frameW;
    const frameH = activeStrip ? activeStrip.frameH : sheet!.frameH;
    const drawImg = activeStrip ? activeStrip.image : sheet!.image;
    const flashImg = activeStrip ? activeStrip.flashCanvas : sheet!.flashCanvas;
    const dstW = Math.round(frameW * scale);
    const dstH = Math.round(frameH * scale);
    const drawX = -Math.round(anchor.pivotX * scale);
    const drawY = -Math.round(anchor.footY * scale);
    const sx = activeStrip
      ? (stripCell?.sx ?? stripFrameIndex * activeStrip.frameW)
      : cell.col * sheet!.frameW;
    const sy = activeStrip ? 0 : cell.row * sheet!.frameH;

    const isRex = sheetId === 'blood_moon_rex';
    const isHurtFlash = f.hurtTimer > 0 && f.flashTimer > 0;

    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(drawImg, sx, sy, frameW, frameH, drawX, drawY, dstW, dstH);
    if (isHurtFlash) {
      ctx.save();
      ctx.globalAlpha = 0.42;
      ctx.drawImage(flashImg || drawImg, sx, sy, frameW, frameH, drawX, drawY, dstW, dstH);
      ctx.restore();
    }

    if (
      isRex &&
      match?.rexBoss?.pattern &&
      match.rexBoss.pattern !== 'idle' &&
      match.rexBoss.pattern !== 'vulnerableRecover'
    ) {
      ctx.save();
      const pulse = 0.12 + 0.13 * Math.sin(this.worldTime * 24);
      ctx.globalAlpha = pulse;
      ctx.fillStyle = match.rexBoss.enraged ? '#ff2b3d' : '#ff7b24';
      ctx.globalCompositeOperation = 'source-atop';
      ctx.fillRect(drawX, drawY, dstW, dstH);
      ctx.restore();
    } else if (
      sheetId === 'crimson_fang' &&
      f.bossId === 'crimson_fang' &&
      (match?.crimsonBoss?.pattern === 'dashTelegraph' || match?.crimsonBoss?.pattern === 'leapPause')
    ) {
      ctx.save();
      const pulse = 0.18 + 0.2 * Math.sin(this.worldTime * 26);
      ctx.globalAlpha = pulse;
      ctx.drawImage(flashImg || drawImg, sx, sy, frameW, frameH, drawX, drawY, dstW, dstH);
      ctx.restore();
    }

    // Velocity-based tapered 6-point slash ribbon following facing & swing direction (~180ms fade)
    if (
      f.attackKind &&
      f.attackKind !== 'rage' &&
      f.attackKind !== 'waterArt' &&
      f.attackTimer > 0 &&
      f.attackTimer < 0.18
    ) {
      const aProg = f.attackTimer / 0.18;
      const life = Math.max(0, 1 - aProg);
      const isReverse = f.attackKind === 'slash' && f.comboStep === 2;
      const isUp = f.attackKind === 'upSlash' || isReverse;
      const isHeavy = f.attackKind === 'heavy';
      const isLunge = f.attackKind === 'lunge';
      const velStretch = Math.min(10, Math.abs(f.vx) * 0.026);
      const vyTilt = Math.max(-0.22, Math.min(0.22, f.vy * 0.0008));
      const baseAngle = isLunge
        ? -0.05 + vyTilt
        : isUp
          ? 0.92 - aProg * 2.15 + vyTilt
          : isHeavy
            ? -1.42 + aProg * 2.42 + vyTilt
            : -1.06 + aProg * 1.9 + vyTilt;
      const arcSpan = isLunge ? 0.56 : isHeavy ? 1.55 : isUp ? 1.38 : 1.24;
      const sweepSign = isUp ? 1 : -1;
      const radiusOuter = (isHeavy ? 34 : isLunge ? 31 : 29) + velStretch;
      const maxThick = (isHeavy ? 11 : isLunge ? 7 : 8.5) * (0.45 + life * 0.55);
      const cx = (isLunge ? 14 : 9) + velStretch * 0.45;
      const cy = isHeavy ? -25 : isUp ? -22 : -20;

      const edgeColor =
        f.characterId === 'primal_blade'
          ? '#4effa8'
          : f.characterId === 'shadow_shogun' || f.bossId === 'shadow_shogun'
            ? '#64ecff'
            : f.characterId === 'crimson_fang' || f.bossId === 'crimson_fang'
              ? '#ff4d61'
              : f.rageElement === 'water'
                ? '#48c8ff'
                : '#ff7a33';
      const coreColor =
        f.rageElement === 'water' || f.characterId === 'shadow_shogun'
          ? '#e8fbff'
          : f.characterId === 'primal_blade'
            ? '#e8fff2'
            : '#fff5bf';

      const pointCount = 6;
      const outerPts: Array<{ x: number; y: number }> = [];
      const innerPts: Array<{ x: number; y: number }> = [];
      for (let i = 0; i < pointCount; i++) {
        const t = i / (pointCount - 1); // 0 = tapered tail, 1 = bright leading edge
        const ang = baseAngle + sweepSign * arcSpan * (1 - t);
        const rx = radiusOuter * (isLunge ? 1.28 : 1.0);
        const ry = radiusOuter * (isLunge ? 0.56 : 0.94);
        const thick = maxThick * Math.pow(t, 0.78);
        const ox = cx + Math.cos(ang) * rx;
        const oy = cy + Math.sin(ang) * ry;
        const ix = cx + Math.cos(ang) * Math.max(6, rx - thick);
        const iy = cy + Math.sin(ang) * Math.max(5, ry - thick * 0.92);
        outerPts.push({ x: ox, y: oy });
        innerPts.push({ x: ix, y: iy });
      }

      ctx.save();
      ctx.globalAlpha = life * 0.86;
      ctx.fillStyle = edgeColor;
      ctx.beginPath();
      ctx.moveTo(outerPts[0].x, outerPts[0].y);
      for (let i = 1; i < pointCount; i++) {
        ctx.lineTo(outerPts[i].x, outerPts[i].y);
      }
      for (let i = pointCount - 1; i >= 0; i--) {
        ctx.lineTo(innerPts[i].x, innerPts[i].y);
      }
      ctx.closePath();
      ctx.fill();

      // Bright inner leading-edge highlight streak
      ctx.globalAlpha = life * 0.95;
      ctx.strokeStyle = coreColor;
      ctx.lineWidth = isHeavy ? 2 : 1.5;
      ctx.beginPath();
      ctx.moveTo(outerPts[2].x, outerPts[2].y);
      for (let i = 3; i < pointCount; i++) {
        ctx.lineTo(outerPts[i].x, outerPts[i].y);
      }
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
    return true;
  }

  private drawFighter(
    ctx: CanvasRenderingContext2D,
    f: FighterState,
    pal: typeof P1_PAL,
    isDemo: boolean,
    rexEnraged = false,
    match?: MatchState,
    isExtra = false,
  ): void {
    const flash = f.flashTimer > 0 && Math.floor(f.flashTimer * 40) % 2 === 0;
    const isDino = f.archetype === 'dino';
    const isRonin = f.archetype === 'kage' ? true : f.archetype === 'shogun' ? false : f.id === 0;
    const spriteId = match ? resolveFighterSpriteId(f, match, isExtra) : null;
    ctx.save();
    ctx.translate(Math.round(f.x), Math.round(f.y));

    // Double jump somersault rotation
    if (f.pose === 'doubleJump') {
      ctx.translate(0, isDino ? -24 : -19);
      ctx.rotate((1 - f.doubleJumpSpin) * Math.PI * 2 * f.facing);
      ctx.translate(0, isDino ? 24 : 19);
    }

    ctx.scale(f.facing * f.squashX, f.squashY);

    const allowKoSprite =
      (spriteId === 'default' && getLoadedRoninAirHurtStrip() !== null) ||
      (spriteId === 'crimson_bandit' && getLoadedCrimsonBanditAirHurtStrip() !== null) ||
      (spriteId === 'iron_brute' && getLoadedIronBruteAirHurtStrip() !== null) ||
      (spriteId === 'crimson_fang' && getLoadedCrimsonFangAirHurtStrip() !== null) ||
      (spriteId === 'shadow_shogun' && getLoadedShadowShogunAirHurtStrip() !== null) ||
      (spriteId === 'primal_blade' && getLoadedPrimalBladeAirHurtStrip() !== null) ||
      (spriteId === 'blood_moon_rex' &&
        f.bossId === 'blood_moon_rex' &&
        getLoadedBloodMoonRexPhase2Strip() !== null);
    if (spriteId && (f.pose !== 'ko' || allowKoSprite)) {
      ctx.save();
      if (
        spriteId === 'default' &&
        !getLoadedRoninAirHurtStrip() &&
        (f.pose === 'hit' || f.pose === 'stun')
      ) {
        ctx.translate(0, -18);
        ctx.rotate(-0.16);
        ctx.translate(0, 18);
      }
      const drewSprite = this.drawFighterSprite(ctx, f, match, spriteId, flash, false);
      if (drewSprite) {
        this.drawGuardShield(ctx, f, pal, 0);
        ctx.restore();
        if (f.stunTimer > 0 && f.pose !== 'ko') {
          const stunStarRadius = f.bossId === 'crimson_fang' ? 14 : 10;
          const stunStarY = f.bossId === 'crimson_fang' ? -84 : -54;
          for (let i = 0; i < 3; i++) {
            const a = f.animTime * 8 + (i * Math.PI * 2) / 3;
            const sx = Math.round(Math.cos(a) * stunStarRadius);
            const sy = Math.round(stunStarY + Math.sin(a) * 2.5);
            ctx.fillStyle = OUTLINE;
            ctx.fillRect(sx - 1, sy - 1, 4, 4);
            ctx.fillStyle = '#ffe169';
            ctx.fillRect(sx, sy, 2, 2);
          }
        }
        ctx.restore();
        if (!isDemo && f.pose !== 'ko') {
          const py = Math.round(
            f.y -
              (f.bossId === 'crimson_fang'
                ? 76
                : spriteId === 'iron_brute' || spriteId === 'crimson_fang'
                  ? 64
                  : spriteId === 'crimson_bandit'
                    ? 60
                    : 56),
          );
          ctx.fillStyle = OUTLINE;
          ctx.fillRect(Math.round(f.x - 4), py - 1, 8, 5);
          ctx.fillStyle = pal.indicator;
          ctx.beginPath();
          ctx.moveTo(Math.round(f.x - 3), py);
          ctx.lineTo(Math.round(f.x + 3), py);
          ctx.lineTo(Math.round(f.x), py + 3);
          ctx.closePath();
          ctx.fill();
        }
        return;
      }
      ctx.restore();
    }

    // KO fallen silhouettes distinct per fighter
    if (f.pose === 'ko') {
      if (isDino) {
        // Toppled green dinosaur boss with X eye and knocked golden crown!
        this.drawOutlinedRect(ctx, -28, -11, 20, 7, flash ? '#ffffff' : DINO_PAL.scaleDark); // tail
        this.drawOutlinedRect(ctx, -14, -15, 26, 13, flash ? '#ffffff' : DINO_PAL.scale); // body
        ctx.fillStyle = flash ? '#ffffff' : DINO_PAL.belly;
        ctx.fillRect(-10, -7, 18, 4);
        this.drawOutlinedRect(ctx, 10, -14, 18, 12, flash ? '#ffffff' : DINO_PAL.scale); // head
        ctx.fillStyle = OUTLINE; // X eye
        ctx.fillRect(19, -11, 1, 1);
        ctx.fillRect(21, -11, 1, 1);
        ctx.fillRect(20, -10, 1, 1);
        ctx.fillRect(19, -9, 1, 1);
        ctx.fillRect(21, -9, 1, 1);
        // Tongue sticking out comically
        ctx.fillStyle = '#ff6b81';
        ctx.fillRect(27, -5, 4, 2);
        // Knocked royal crown resting off to the side
        this.drawOutlinedRect(ctx, 22, -20, 9, 4, DINO_PAL.crown);
        ctx.fillStyle = DINO_PAL.crown;
        ctx.fillRect(22, -22, 2, 2);
        ctx.fillRect(26, -23, 2, 3);
        ctx.fillRect(29, -22, 2, 2);
      } else if (isRonin) {
        this.drawOutlinedRect(ctx, -16, -7, 28, 6, flash ? '#ffffff' : pal.armorDark);
        this.drawOutlinedRect(ctx, -10, -10, 15, 5, flash ? '#ffffff' : pal.armor);
        ctx.fillStyle = flash ? '#ffffff' : pal.scarf;
        ctx.fillRect(-4, -9, 3, 5);
        // Fallen bamboo hat resting beside ronin
        this.drawOutlinedRect(ctx, -20, -12, 13, 3, flash ? '#ffffff' : pal.hat);
        this.drawOutlinedRect(ctx, -17, -14, 7, 2, flash ? '#ffffff' : pal.hatShade);
        // Dropped katana
        ctx.fillStyle = pal.blade;
        ctx.fillRect(8, -2, 18, 1);
        ctx.fillStyle = pal.gold;
        ctx.fillRect(6, -3, 2, 3);
      } else {
        this.drawOutlinedRect(ctx, -18, -9, 32, 8, flash ? '#ffffff' : pal.armorDark);
        this.drawOutlinedRect(ctx, -12, -13, 18, 6, flash ? '#ffffff' : pal.armor);
        ctx.fillStyle = flash ? '#ffffff' : pal.gold;
        ctx.fillRect(-8, -12, 10, 2);
        // Fallen horned kabuto
        this.drawOutlinedRect(ctx, -19, -15, 9, 6, flash ? '#ffffff' : pal.hat);
        ctx.fillStyle = flash ? '#ffffff' : pal.crest;
        ctx.fillRect(-20, -19, 2, 5);
        ctx.fillRect(-13, -19, 2, 5);
        // Greatblade beside shogun
        ctx.fillStyle = pal.blade;
        ctx.fillRect(10, -3, 20, 2);
      }
      ctx.restore();
      return;
    }

    // Pose kinematics — unique, readable full-body stances for every attack move!
    const breathe = f.pose === 'idle' ? Math.sin(f.animTime * 4.4) * 1.1 : 0;
    const bob = Math.round(breathe);
    const runSin = f.pose === 'run' ? Math.sin(f.animTime * 16) : 0;
    const runCos = f.pose === 'run' ? Math.cos(f.animTime * 16) : 0;

    let atkPhase: 'none' | 'windup' | 'active' | 'recovery' = 'none';
    if (f.attackKind) {
      const sp = ATTACK_SPECS[f.attackKind];
      atkPhase =
        f.attackTimer < sp.windup
          ? 'windup'
          : f.attackTimer < sp.windup + sp.active
            ? 'active'
            : 'recovery';
    }

    let lean = 0.03;
    let crouchY = 0;
    let backLegX = -5;
    let frontLegX = 2;
    let backFootY = 0;
    let frontFootY = 0;

    if (f.attackKind === 'slash') {
      if (f.comboStep === 1) {
        // Combo 2: Rising reverse backhand flick
        lean = atkPhase === 'windup' ? 0.16 : atkPhase === 'active' ? -0.14 : -0.05;
        crouchY = atkPhase === 'windup' ? 2 : 0;
        backLegX = -5;
        frontLegX = 5;
      } else if (f.comboStep === 2) {
        // Combo 3: Deep lunging wide finisher cleave
        lean = atkPhase === 'windup' ? -0.18 : atkPhase === 'active' ? 0.3 : 0.18;
        crouchY = atkPhase === 'active' ? 3 : 1;
        backLegX = -10;
        frontLegX = 6;
      } else {
        // Combo 1: Crisp forward diagonal cross-cut
        lean = atkPhase === 'windup' ? -0.12 : atkPhase === 'active' ? 0.2 : 0.1;
        crouchY = atkPhase === 'active' ? 1 : 0;
        backLegX = -7;
        frontLegX = 5;
      }
    } else if (f.attackKind === 'upSlash') {
      // W: Coiled crouch -> tall skyward rising dragon uppercut!
      lean = atkPhase === 'windup' ? 0.22 : atkPhase === 'active' ? -0.24 : -0.1;
      crouchY = atkPhase === 'windup' ? 4 : -2;
      backLegX = -6;
      frontLegX = 3;
      backFootY = atkPhase === 'active' ? -5 : 0;
      frontFootY = atkPhase === 'active' ? -1 : 0;
    } else if (f.attackKind === 'heavy') {
      // S: Dramatic overhead pull-back -> crashing earthbreaker slam!
      lean = atkPhase === 'windup' ? -0.26 : atkPhase === 'active' ? 0.35 : 0.24;
      crouchY = atkPhase === 'windup' ? -1 : 4;
      backLegX = -9;
      frontLegX = 6;
    } else if (f.attackKind === 'lunge') {
      // Q: Tight rear spring -> horizontal piercing torpedo thrust!
      lean = atkPhase === 'windup' ? -0.14 : atkPhase === 'active' ? 0.42 : 0.22;
      crouchY = atkPhase === 'windup' ? 2 : 3;
      backLegX = atkPhase === 'active' ? -12 : -7;
      frontLegX = atkPhase === 'active' ? 8 : 3;
      backFootY = atkPhase === 'active' ? -3 : 0;
    } else if (f.attackKind === 'rage') {
      // Fire Art: High blazing charge -> braced magma ground slam!
      lean = atkPhase === 'windup' ? -0.28 : atkPhase === 'active' ? 0.36 : 0.2;
      crouchY = atkPhase === 'windup' ? -1 : 4;
      backLegX = -10;
      frontLegX = 8;
    } else if (f.attackKind === 'waterArt') {
      // Water Art: Flowing coil -> sweeping wide tidal wave stance!
      lean = atkPhase === 'windup' ? -0.24 : atkPhase === 'active' ? 0.3 : 0.14;
      crouchY = atkPhase === 'windup' ? 1 : 2;
      backLegX = -9;
      frontLegX = 7;
    } else if ((f.dashTimer ?? 0) > 0) {
      lean = 0.38;
      crouchY = 3;
      backLegX = -11;
      frontLegX = 7;
      backFootY = -3;
    } else if (f.pose === 'run') {
      lean = 0.14;
      crouchY = Math.abs(Math.round(runCos * 1.5));
      backLegX = Math.round(-2 - runSin * 6);
      frontLegX = Math.round(1 + runSin * 6);
      backFootY = runCos < 0 ? -3 : 0;
      frontFootY = runCos > 0 ? -3 : 0;
    } else if (f.pose === 'jump' || f.pose === 'doubleJump') {
      backLegX = -6;
      frontLegX = 3;
      backFootY = -4;
      frontFootY = -2;
    } else if (f.pose === 'fall') {
      backLegX = -4;
      frontLegX = 2;
      backFootY = -2;
      frontFootY = 0;
    } else if (f.pose === 'guard') {
      lean = -0.06;
      crouchY = 2;
      backLegX = -6;
      frontLegX = 3;
    } else if (f.pose === 'hit') {
      lean = -0.22;
      backLegX = -6;
      frontLegX = 1;
    } else if (f.pose === 'stun') {
      lean = -0.1;
    } else if (f.pose === 'victory') {
      backLegX = -5;
      frontLegX = 3;
    }

    if (isDino) {
      this.drawDinoBossBody(ctx, f, flash, bob, crouchY, lean, runSin, runCos, rexEnraged);
    } else if (isRonin) {
      this.drawRoninBody(ctx, f, pal, flash, bob, crouchY, lean, backLegX, frontLegX, backFootY, frontFootY);
    } else {
      this.drawShogunBody(ctx, f, pal, flash, bob, crouchY, lean, backLegX, frontLegX, backFootY, frontFootY);
    }

    // Stun spinning stars above helm/hat
    if (f.stunTimer > 0) {
      for (let i = 0; i < 3; i++) {
        const a = f.animTime * 8 + (i * Math.PI * 2) / 3;
        const sx = Math.round(Math.cos(a) * (isDino ? 13 : 10));
        const sy = Math.round((isDino ? -58 : -48) + Math.sin(a) * 2.5);
        ctx.fillStyle = OUTLINE;
        ctx.fillRect(sx - 1, sy - 1, 4, 4);
        ctx.fillStyle = '#ffe169';
        ctx.fillRect(sx, sy, 2, 2);
      }
    }

    ctx.restore();

    // Subtle crisp player pointer above fighter during active play
    if (!isDemo) {
      const py = Math.round(f.y - (isDino ? 62 : isRonin ? 50 : 54));
      ctx.fillStyle = OUTLINE;
      ctx.fillRect(Math.round(f.x - 4), py - 1, 8, 5);
      ctx.fillStyle = isDino ? DINO_PAL.indicator : pal.indicator;
      ctx.beginPath();
      ctx.moveTo(Math.round(f.x - 3), py);
      ctx.lineTo(Math.round(f.x + 3), py);
      ctx.lineTo(Math.round(f.x), py + 3);
      ctx.closePath();
      ctx.fill();
    }
  }

  // BOSS: KING REX — Giant Pixel T-Rex Warlord with golden crown, dorsal spikes, stubby arms & snapping jaw!
  private drawDinoBossBody(
    ctx: CanvasRenderingContext2D,
    f: FighterState,
    flash: boolean,
    bob: number,
    crouchY: number,
    lean: number,
    runSin: number,
    runCos: number,
    enraged = false,
  ): void {
    const scale = flash ? '#ffffff' : DINO_PAL.scale;
    const scaleHi = flash ? '#ffffff' : DINO_PAL.scaleLight;
    const scaleDk = flash ? '#e8fff0' : DINO_PAL.scaleDark;
    const belly = flash ? '#ffffff' : DINO_PAL.belly;
    const bellyS = flash ? '#fff6dd' : DINO_PAL.bellyShade;
    const spike = flash ? '#ffffff' : DINO_PAL.spike;
    const yBase = crouchY;

    const backStepX = f.pose === 'run' ? Math.round(-6 - runSin * 6) : -8;
    const frontStepX = f.pose === 'run' ? Math.round(2 + runSin * 6) : 2;
    const backLift = f.pose === 'run' && runCos < 0 ? -4 : f.pose === 'jump' ? -5 : 0;
    const frontLift = f.pose === 'run' && runCos > 0 ? -4 : f.pose === 'jump' ? -3 : 0;

    // 1. Thick Stomping Back Hind Leg + Clawed Foot
    this.drawOutlinedRect(ctx, backStepX, -18 + yBase + backLift * 0.5, 9, 10, scaleDk);
    this.drawOutlinedRect(ctx, backStepX + 1, -9 + yBase + backLift, 7, 7, scaleDk);
    this.drawOutlinedRect(ctx, backStepX, -3 + backLift, 11, 3, scaleDk);
    ctx.fillStyle = DINO_PAL.tooth;
    ctx.fillRect(backStepX + 9, -2 + backLift, 2, 2);

    // Upper body tilts slightly with chomps and stomps
    ctx.save();
    ctx.translate(0, -16 + yBase);
    ctx.rotate(lean * 0.75);
    ctx.translate(0, 16 - yBase);

    // 2. Heavy Muscular Tail swinging behind with golden dorsal spikes
    const tailWave = Math.round(Math.sin(f.animTime * 6.5) * 2);
    this.drawOutlinedRect(ctx, -20, -24 + bob + yBase + tailWave * 0.4, 14, 10, scaleDk);
    this.drawOutlinedRect(ctx, -31, -22 + bob + yBase + tailWave, 13, 7, scale);
    this.drawOutlinedRect(ctx, -38, -20 + bob + yBase + tailWave, 9, 4, scale);
    ctx.fillStyle = bellyS;
    ctx.fillRect(-30, -17 + bob + yBase + tailWave, 12, 2);
    ctx.fillRect(-19, -17 + bob + yBase + tailWave * 0.4, 11, 3);
    // Tail spikes
    ctx.fillStyle = OUTLINE;
    ctx.fillRect(-28, -26 + bob + yBase + tailWave, 4, 4);
    ctx.fillRect(-19, -28 + bob + yBase + tailWave * 0.4, 4, 4);
    ctx.fillStyle = spike;
    ctx.fillRect(-27, -25 + bob + yBase + tailWave, 2, 3);
    ctx.fillRect(-18, -27 + bob + yBase + tailWave * 0.4, 2, 3);

    // 3. Massive T-Rex Torso with Ribbed Cream Belly
    this.drawOutlinedRect(ctx, -11, -33 + bob + yBase, 22, 19, scale);
    ctx.fillStyle = scaleHi;
    ctx.fillRect(-8, -32 + bob + yBase, 14, 7);
    // Scale spots along flank
    ctx.fillStyle = scaleDk;
    ctx.fillRect(-7, -25 + bob + yBase, 3, 2);
    ctx.fillRect(-2, -28 + bob + yBase, 3, 2);
    ctx.fillRect(-4, -21 + bob + yBase, 2, 2);
    // Cream ribbed belly
    this.drawOutlinedRect(ctx, 2, -29 + bob + yBase, 9, 14, belly);
    ctx.fillStyle = bellyS;
    ctx.fillRect(3, -25 + bob + yBase, 7, 1);
    ctx.fillRect(3, -21 + bob + yBase, 7, 1);
    ctx.fillRect(3, -17 + bob + yBase, 7, 1);

    // Dorsal golden back spikes
    for (let i = 0; i < 3; i++) {
      const sy = -36 + bob + yBase + i * 3;
      const sx = -12 + i * 2;
      this.drawOutlinedRect(ctx, sx, sy, 3, 4, spike);
    }

    // 4. Tiny Comical Stubby T-Rex Arms waving forward
    const armBob = Math.round(Math.sin(f.animTime * 9) * 1.5);
    const armLift = f.pose === 'attack' ? -3 : armBob;
    this.drawOutlinedRect(ctx, 9, -26 + bob + yBase + armLift, 7, 3, scaleHi);
    ctx.fillStyle = DINO_PAL.tooth;
    ctx.fillRect(15, -26 + bob + yBase + armLift, 2, 1);
    ctx.fillRect(15, -24 + bob + yBase + armLift, 2, 1);

    // 5. Huge Snapping Dinosaur Head & Jaw
    const isBiting = f.pose === 'attack';
    const isWindup = f.attackKind !== null && f.attackTimer < ATTACK_SPECS[f.attackKind].windup;
    const jawDrop = isBiting && !isWindup ? 5 : f.pose === 'victory' ? 4 : isWindup ? 2 : 0;

    // Upper skull & snout
    this.drawOutlinedRect(ctx, -2, -48 + bob + yBase, 23, 12, scale);
    ctx.fillStyle = scaleHi;
    ctx.fillRect(0, -47 + bob + yBase, 19, 4);
    // Heavy brow ridge
    this.drawOutlinedRect(ctx, 2, -49 + bob + yBase, 9, 4, scaleDk);
    // Snout nostril with tiny puff of smoke
    ctx.fillStyle = OUTLINE;
    ctx.fillRect(17, -44 + bob + yBase, 2, 2);
    if (Math.sin(this.worldTime * 8) > 0.35) {
      ctx.fillStyle = 'rgba(255, 240, 210, 0.72)';
      ctx.fillRect(20, -47 + bob + yBase, 3, 2);
    }
    // Fierce fiery amber eye (shifts to glowing crimson-gold when Blood Moon Rex is enraged)
    ctx.fillStyle = enraged ? '#3b0810' : '#120a1c';
    ctx.fillRect(5, -45 + bob + yBase, 5, 4);
    ctx.fillStyle = f.pose === 'hit' ? '#ffffff' : enraged ? '#ff2b3d' : DINO_PAL.eye;
    ctx.fillRect(6, -44 + bob + yBase, 3, 2);
    ctx.fillStyle = enraged ? '#ffe169' : '#fff9d6';
    ctx.fillRect(8, -44 + bob + yBase, 1, 1);
    if (enraged && !flash) {
      ctx.save();
      ctx.fillStyle = 'rgba(255, 65, 54, 0.55)';
      ctx.fillRect(4, -46 + bob + yBase, 7, 6);
      ctx.fillStyle = '#ff2b3d';
      ctx.fillRect(6, -44 + bob + yBase, 3, 2);
      ctx.fillStyle = '#ffe985';
      ctx.fillRect(8, -44 + bob + yBase, 1, 1);
      ctx.restore();
    }

    // Dark roaring mouth cavity & upper white razor teeth
    ctx.fillStyle = DINO_PAL.mouth;
    ctx.fillRect(6, -37 + bob + yBase, 14, 3 + jawDrop);
    ctx.fillStyle = DINO_PAL.tooth;
    for (let tx = 7; tx <= 18; tx += 3) {
      ctx.fillRect(tx, -36 + bob + yBase, 2, 2);
    }

    // Lower snapping jaw
    this.drawOutlinedRect(ctx, 2, -34 + bob + yBase + jawDrop, 18, 5, scaleDk);
    ctx.fillStyle = belly;
    ctx.fillRect(4, -30 + bob + yBase + jawDrop, 14, 1);
    ctx.fillStyle = DINO_PAL.tooth;
    for (let tx = 8; tx <= 17; tx += 3) {
      ctx.fillRect(tx, -35 + bob + yBase + jawDrop, 2, 2);
    }

    // 6. Tilted Golden Royal War-Crown!
    const cy = -53 + bob + yBase;
    this.drawOutlinedRect(ctx, -1, cy + 2, 11, 4, DINO_PAL.crown);
    ctx.fillStyle = OUTLINE;
    ctx.fillRect(-1, cy - 1, 3, 3);
    ctx.fillRect(3, cy - 3, 3, 5);
    ctx.fillRect(7, cy - 1, 3, 3);
    ctx.fillStyle = DINO_PAL.crown;
    ctx.fillRect(0, cy, 2, 3);
    ctx.fillRect(4, cy - 2, 2, 5);
    ctx.fillRect(8, cy, 2, 3);
    ctx.fillStyle = DINO_PAL.gem;
    ctx.fillRect(4, cy + 3, 2, 2);

    // 7. Dino Attack Smears & Guard Glow
    this.drawDinoAttacks(ctx, f, yBase);
    this.drawGuardShield(ctx, f, P2_PAL, yBase);

    ctx.restore();

    // 8. Front Thick Hind Leg + Claws (drawn in front of body for chunky depth)
    this.drawOutlinedRect(ctx, frontStepX - 1, -18 + yBase + frontLift * 0.5, 10, 10, scale);
    ctx.fillStyle = scaleHi;
    ctx.fillRect(frontStepX + 4, -17 + yBase + frontLift * 0.5, 4, 6);
    this.drawOutlinedRect(ctx, frontStepX, -9 + yBase + frontLift, 8, 7, scale);
    this.drawOutlinedRect(ctx, frontStepX, -3 + frontLift, 12, 3, scaleDk);
    ctx.fillStyle = DINO_PAL.tooth;
    ctx.fillRect(frontStepX + 10, -2 + frontLift, 2, 2);
  }

  private drawDinoAttacks(ctx: CanvasRenderingContext2D, f: FighterState, yBase: number): void {
    if (!f.attackKind) return;
    const spec = ATTACK_SPECS[f.attackKind];
    const t = f.attackTimer;
    if (t < spec.windup) {
      // Roar telegraph glint near jaw
      ctx.fillStyle = '#ffe585';
      ctx.fillRect(19, -40 + yBase, 3, 8);
      ctx.fillRect(16, -37 + yBase, 9, 2);
      return;
    }
    const isActive = t >= spec.windup && t < spec.windup + spec.active;
    if (!isActive) return;

    ctx.save();
    if (f.attackKind === 'heavy') {
      // Fiery stomp / tail-slam shock crescent!
      ctx.fillStyle = '#ff9d3b';
      ctx.globalAlpha = 0.86;
      ctx.beginPath();
      ctx.arc(10, -14 + yBase, 46, -1.45, 0.75);
      ctx.arc(10, -14 + yBase, 20, 0.6, -1.35, true);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fff9d6';
      ctx.fillRect(10, -6 + yBase, 40, 5);
    } else if (f.attackKind === 'upSlash') {
      // Rising roar chomp arc
      ctx.fillStyle = '#7effa0';
      ctx.globalAlpha = 0.82;
      ctx.beginPath();
      ctx.arc(8, -28 + yBase, 39, 0.6, -1.8, true);
      ctx.arc(8, -28 + yBase, 19, -1.6, 0.45);
      ctx.closePath();
      ctx.fill();
    } else if (f.attackKind === 'lunge') {
      // Head-down charging rush streak
      ctx.fillStyle = '#ffd85c';
      ctx.globalAlpha = 0.88;
      ctx.fillRect(10, -44 + yBase, 38, 12);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(16, -40 + yBase, 30, 4);
    } else {
      // Giant snapping jaw bite slash!
      ctx.fillStyle = '#ff6e59';
      ctx.globalAlpha = 0.85;
      ctx.beginPath();
      ctx.arc(14, -26 + yBase, 36, -0.85, 0.78);
      ctx.arc(14, -26 + yBase, 18, 0.65, -0.75, true);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fff9d6';
      ctx.fillRect(18, -32 + yBase, 26, 3);
      ctx.fillRect(18, -22 + yBase, 24, 3);
    }
    ctx.restore();
  }

  // P1: AZURE — Agile Wind-Ronin (conical bamboo kasa hat, flowing haori, pleated hakama, hip scabbard, curved katana)
  private drawRoninBody(
    ctx: CanvasRenderingContext2D,
    f: FighterState,
    pal: typeof P1_PAL,
    flash: boolean,
    bob: number,
    crouchY: number,
    lean: number,
    backLegX: number,
    frontLegX: number,
    backFootY: number,
    frontFootY: number,
  ): void {
    const body = flash ? '#ffffff' : pal.armor;
    const bodyHi = flash ? '#ffffff' : pal.armorLight;
    const bodyDark = flash ? '#e8f5ff' : pal.armorDark;
    const trim = flash ? '#ffffff' : pal.trim;
    const skin = flash ? '#ffffff' : pal.skin;
    const cloth = flash ? '#ffffff' : pal.cloth;
    const hatC = flash ? '#ffffff' : pal.hat;
    const hatS = flash ? '#fff6dd' : pal.hatShade;
    const yBase = crouchY;

    // 1. Back Leg (hakama thigh + calf wrap + tabi sandal)
    this.drawOutlinedRect(ctx, backLegX - 1, -14 + yBase, 6, 8, bodyDark);
    this.drawOutlinedRect(ctx, backLegX, -7 + backFootY + yBase * 0.5, 4, 6, cloth);
    ctx.fillStyle = OUTLINE;
    ctx.fillRect(backLegX - 1, -2 + backFootY, 7, 2);
    ctx.fillStyle = '#3b2c3d';
    ctx.fillRect(backLegX, -2 + backFootY, 5, 1);

    // 2. Curved Katana Scabbard (saya) slung across hip
    ctx.save();
    ctx.translate(-3, -15 + bob + yBase);
    ctx.rotate(-0.42);
    this.drawOutlinedRect(ctx, -16, -1, 18, 2, '#1d2738');
    ctx.fillStyle = pal.gold;
    ctx.fillRect(-16, -1, 2, 2);
    ctx.fillStyle = pal.trim;
    ctx.fillRect(-5, -1, 2, 2);
    ctx.restore();

    // 3. Front Leg (wider pleated hakama leg with cyan hem stripe)
    this.drawOutlinedRect(ctx, frontLegX - 1, -14 + yBase, 6, 8, body);
    ctx.fillStyle = bodyHi;
    ctx.fillRect(frontLegX + 2, -13 + yBase, 2, 6);
    ctx.fillStyle = trim;
    ctx.fillRect(frontLegX - 1, -7 + yBase, 6, 1);
    this.drawOutlinedRect(ctx, frontLegX, -7 + frontFootY + yBase * 0.5, 4, 6, cloth);
    ctx.fillStyle = OUTLINE;
    ctx.fillRect(frontLegX - 1, -2 + frontFootY, 7, 2);
    ctx.fillStyle = pal.armorDark;
    ctx.fillRect(frontLegX, -2 + frontFootY, 5, 1);

    // Upper body tilts smoothly with action momentum
    ctx.save();
    ctx.translate(0, -14 + yBase);
    ctx.rotate(lean);
    ctx.translate(0, 14 - yBase);

    // 4. Back fluttering haori tail
    const coatSway = f.pose === 'run' ? -3 : Math.round(Math.sin(f.animTime * 6) * 1);
    this.drawOutlinedRect(ctx, -9 + coatSway, -17 + bob + yBase, 5, 7, bodyDark);

    // 5. Back Arm (extended for balance or gripping hilt)
    const backArmX = f.pose === 'attack' ? -9 : f.guarding ? 4 : -8;
    const backArmY = f.pose === 'run' ? -24 + bob + yBase : -23 + bob + yBase;
    this.drawOutlinedRect(ctx, backArmX, backArmY, 5, 7, bodyDark);
    ctx.fillStyle = skin;
    ctx.fillRect(backArmX + 1, backArmY + 6, 3, 2);

    // 6. Sculpted Torso — Sleek Haori Jacket & Crossed White Under-collar
    this.drawOutlinedRect(ctx, -6, -27 + bob + yBase, 12, 13, body);
    // Chest shading highlight
    ctx.fillStyle = bodyHi;
    ctx.fillRect(1, -26 + bob + yBase, 4, 9);
    // V-neck wrapped white collar
    ctx.fillStyle = cloth;
    ctx.fillRect(-1, -27 + bob + yBase, 4, 2);
    ctx.fillRect(0, -25 + bob + yBase, 3, 2);
    ctx.fillRect(1, -23 + bob + yBase, 2, 2);
    // Crisp waist obi sash with hanging knot
    this.drawOutlinedRect(ctx, -6, -17 + bob + yBase, 13, 3, flash ? '#ffffff' : pal.scarf);
    ctx.fillStyle = pal.gold;
    ctx.fillRect(1, -17 + bob + yBase, 3, 3);
    ctx.fillStyle = pal.scarfShade;
    ctx.fillRect(-5, -14 + bob + yBase, 2, 4);
    // Shoulder sash wrap
    ctx.fillStyle = trim;
    ctx.fillRect(-6, -27 + bob + yBase, 4, 2);
    ctx.fillRect(3, -27 + bob + yBase, 3, 2);

    // 7. Neck, Head, Dark Cloth Mask & Sharp Eyes
    ctx.fillStyle = OUTLINE;
    ctx.fillRect(-2, -30 + bob + yBase, 4, 3);
    this.drawOutlinedRect(ctx, -4, -36 + bob + yBase, 8, 7, skin);
    // Dark cloth lower mask over mouth/jaw
    ctx.fillStyle = bodyDark;
    ctx.fillRect(-4, -32 + bob + yBase, 8, 3);
    ctx.fillStyle = pal.scarf;
    ctx.fillRect(-4, -30 + bob + yBase, 8, 1);
    // Shadow cast by bamboo hat across brow
    ctx.fillStyle = '#2c2230';
    ctx.fillRect(-4, -36 + bob + yBase, 8, 2);
    // Sharp expressive eye
    ctx.fillStyle = f.pose === 'hit' ? '#ffffff' : pal.eye;
    ctx.fillRect(1, -33 + bob + yBase, 3, 1);
    // Flowing dark ponytail behind neck
    ctx.fillStyle = OUTLINE;
    ctx.fillRect(-8, -33 + bob + yBase, 4, 5);
    ctx.fillStyle = '#222638';
    ctx.fillRect(-7, -32 + bob + yBase, 3, 4);

    // 8. Wide Iconic Woven Bamboo Kasa Hat with Cyan Rim!
    const hy = -36 + bob + yBase;
    this.drawOutlinedRect(ctx, -13, hy, 26, 2, hatS);
    this.drawOutlinedRect(ctx, -10, hy - 2, 20, 2, hatC);
    this.drawOutlinedRect(ctx, -6, hy - 4, 12, 2, hatC);
    this.drawOutlinedRect(ctx, -2, hy - 5, 4, 1, hatS);
    // Subtle sunlit woven rib highlights
    ctx.fillStyle = '#e6c88e';
    ctx.fillRect(-3, hy - 3, 7, 1);
    ctx.fillRect(2, hy - 1, 7, 1);
    // Glowing cyan wind rim trim
    ctx.fillStyle = flash ? '#ffffff' : pal.hatRim;
    ctx.fillRect(-12, hy + 1, 24, 1);
    // Tiny hanging talisman tassel at front edge of brim
    const tasselSway = Math.round(Math.sin(f.animTime * 9) * 1);
    ctx.fillStyle = pal.scarf;
    ctx.fillRect(11 + tasselSway, hy + 2, 1, 4);
    ctx.fillStyle = pal.gold;
    ctx.fillRect(11 + tasselSway, hy + 5, 1, 1);

    // 9. Front Arm & Forearm Bracer leading to Sword
    const { handX, handY, armTilt } = this.getArmPose(f, bob + yBase, false);
    ctx.save();
    ctx.translate(2, -24 + bob + yBase);
    ctx.rotate(armTilt);
    this.drawOutlinedRect(ctx, -1, -1, 5, 5, bodyHi);
    this.drawOutlinedRect(ctx, 2, 0, 5, 3, bodyDark);
    ctx.fillStyle = trim;
    ctx.fillRect(4, 0, 2, 3);
    ctx.fillStyle = skin;
    ctx.fillRect(7, 0, 2, 3);
    ctx.restore();

    // 10. Sword, Crescent Arcs & Guard Glint
    this.drawSwordAndArc(ctx, f, pal, handX, handY, flash, true);
    this.drawGuardShield(ctx, f, pal, yBase);

    ctx.restore();
  }

  // P2: CRIMSON — Horned Oni Shogun (heavy armored kabuto + stag horns, oni mask, tiered sode pauldrons, greatblade)
  private drawShogunBody(
    ctx: CanvasRenderingContext2D,
    f: FighterState,
    pal: typeof P1_PAL,
    flash: boolean,
    bob: number,
    crouchY: number,
    lean: number,
    backLegX: number,
    frontLegX: number,
    backFootY: number,
    frontFootY: number,
  ): void {
    const body = flash ? '#ffffff' : pal.armor;
    const bodyHi = flash ? '#ffffff' : pal.armorLight;
    const bodyDark = flash ? '#ffe8e8' : pal.armorDark;
    const gold = flash ? '#ffffff' : pal.gold;
    const hatC = flash ? '#ffffff' : pal.hat;
    const yBase = crouchY;

    // 1. Back Leg (heavy armored thigh + plated greave + war boot)
    this.drawOutlinedRect(ctx, backLegX - 2, -15 + yBase, 7, 8, bodyDark);
    this.drawOutlinedRect(ctx, backLegX - 1, -8 + backFootY + yBase * 0.5, 5, 6, hatC);
    ctx.fillStyle = gold;
    ctx.fillRect(backLegX, -6 + backFootY + yBase * 0.5, 3, 2);
    ctx.fillStyle = OUTLINE;
    ctx.fillRect(backLegX - 2, -2 + backFootY, 8, 2);
    ctx.fillStyle = bodyDark;
    ctx.fillRect(backLegX - 1, -2 + backFootY, 6, 1);

    // 2. Front Leg (broader plated greave + gold knee cop)
    this.drawOutlinedRect(ctx, frontLegX - 1, -15 + yBase, 7, 8, body);
    ctx.fillStyle = gold;
    ctx.fillRect(frontLegX, -9 + yBase, 5, 2); // knee guard
    this.drawOutlinedRect(ctx, frontLegX, -8 + frontFootY + yBase * 0.5, 5, 6, bodyDark);
    ctx.fillStyle = gold;
    ctx.fillRect(frontLegX + 3, -7 + frontFootY + yBase * 0.5, 2, 5); // shin stripe
    ctx.fillStyle = OUTLINE;
    ctx.fillRect(frontLegX - 1, -2 + frontFootY, 8, 2);
    ctx.fillStyle = '#291a1c';
    ctx.fillRect(frontLegX, -2 + frontFootY, 6, 1);

    ctx.save();
    ctx.translate(0, -15 + yBase);
    ctx.rotate(lean);
    ctx.translate(0, 15 - yBase);

    // 3. Tattered Armored Waist Tassets (Kusazuri) draping over hips
    this.drawOutlinedRect(ctx, -8, -16 + bob + yBase, 5, 7, bodyDark);
    this.drawOutlinedRect(ctx, -3, -15 + bob + yBase, 6, 7, body);
    this.drawOutlinedRect(ctx, 3, -16 + bob + yBase, 5, 7, bodyDark);
    ctx.fillStyle = gold;
    ctx.fillRect(-8, -11 + bob + yBase, 16, 1);

    // 4. Back Heavy Arm
    const backArmX = f.pose === 'attack' ? -10 : f.guarding ? 4 : -9;
    this.drawOutlinedRect(ctx, backArmX, -25 + bob + yBase, 5, 8, bodyDark);
    ctx.fillStyle = gold;
    ctx.fillRect(backArmX, -19 + bob + yBase, 5, 2);

    // 5. Broad Sculpted Chest Cuirass (Do) with Gold Lacing
    this.drawOutlinedRect(ctx, -7, -29 + bob + yBase, 14, 14, body);
    // Upper armored pectoral plate highlight
    ctx.fillStyle = bodyHi;
    ctx.fillRect(-5, -28 + bob + yBase, 10, 5);
    // Horizontal lamellar lacing ribs
    ctx.fillStyle = bodyDark;
    ctx.fillRect(-6, -22 + bob + yBase, 12, 1);
    ctx.fillRect(-6, -19 + bob + yBase, 12, 1);
    // Center gold sunburst crest & cord
    ctx.fillStyle = gold;
    ctx.fillRect(-1, -28 + bob + yBase, 3, 12);
    ctx.fillRect(-3, -25 + bob + yBase, 7, 2);
    // Crimson waist belt rope
    ctx.fillStyle = pal.scarf;
    ctx.fillRect(-7, -17 + bob + yBase, 14, 2);

    // 6. Tiered Heavy Shoulder Armor (Sode)
    this.drawOutlinedRect(ctx, -10, -29 + bob + yBase, 5, 7, bodyDark);
    ctx.fillStyle = bodyHi;
    ctx.fillRect(-10, -28 + bob + yBase, 5, 2);
    ctx.fillStyle = gold;
    ctx.fillRect(-10, -26 + bob + yBase, 5, 1);
    ctx.fillRect(-10, -23 + bob + yBase, 5, 1);

    this.drawOutlinedRect(ctx, 4, -29 + bob + yBase, 5, 6, body);
    ctx.fillStyle = gold;
    ctx.fillRect(4, -29 + bob + yBase, 5, 1);
    ctx.fillRect(4, -25 + bob + yBase, 5, 1);

    // 7. Fierce Head — Oni Half-Mask (Menpo) & Glowing Amber Eyes
    this.drawOutlinedRect(ctx, -5, -36 + bob + yBase, 10, 7, hatC);
    // Oni lower face jaw plate with ivory tusks!
    ctx.fillStyle = flash ? '#ffffff' : '#b82534';
    ctx.fillRect(-3, -32 + bob + yBase, 8, 3);
    ctx.fillStyle = flash ? '#ffffff' : '#fff4d4';
    ctx.fillRect(3, -31 + bob + yBase, 1, 2); // sharp fang pixel
    ctx.fillRect(0, -31 + bob + yBase, 1, 1);
    // Glowing fierce golden eyes under brow
    ctx.fillStyle = f.pose === 'hit' ? '#ffffff' : pal.eye;
    ctx.fillRect(1, -34 + bob + yBase, 3, 2);
    ctx.fillStyle = '#fff9d6';
    ctx.fillRect(3, -34 + bob + yBase, 1, 1);

    // 8. Ornate Black-Lacquer Kabuto Helmet + Flared Neck Guard (Shikoro) + Twin Golden Antlers!
    const hy = -40 + bob + yBase;
    // Sweeping back neck guard
    this.drawOutlinedRect(ctx, -9, hy + 4, 5, 6, hatC);
    ctx.fillStyle = gold;
    ctx.fillRect(-9, hy + 8, 5, 1);
    // Main kabuto dome
    this.drawOutlinedRect(ctx, -6, hy, 12, 6, hatC);
    ctx.fillStyle = '#473345';
    ctx.fillRect(-3, hy + 1, 6, 2);
    // Forehead visor rim
    ctx.fillStyle = gold;
    ctx.fillRect(-6, hy + 5, 13, 1);
    // Dramatic twin sweeping golden stag horns!
    ctx.fillStyle = OUTLINE;
    ctx.fillRect(-9, hy - 8, 4, 9);
    ctx.fillRect(5, hy - 9, 4, 10);
    ctx.fillStyle = flash ? '#ffffff' : pal.crest;
    ctx.fillRect(-8, hy - 5, 2, 6);
    ctx.fillRect(-9, hy - 7, 2, 3);
    ctx.fillRect(6, hy - 5, 2, 6);
    ctx.fillRect(7, hy - 8, 2, 4);
    ctx.fillRect(4, hy - 6, 2, 2); // inner horn prong
    // Center blazing gold crest medallion
    ctx.fillStyle = gold;
    ctx.fillRect(-1, hy - 2, 3, 4);
    ctx.fillStyle = '#fff6c2';
    ctx.fillRect(0, hy - 1, 1, 2);

    // 9. Front Armored Gauntlet Arm leading to Greatblade
    const { handX, handY, armTilt } = this.getArmPose(f, bob + yBase, true);
    ctx.save();
    ctx.translate(2, -25 + bob + yBase);
    ctx.rotate(armTilt);
    this.drawOutlinedRect(ctx, -1, -1, 6, 5, body);
    this.drawOutlinedRect(ctx, 3, 0, 5, 4, hatC);
    ctx.fillStyle = gold;
    ctx.fillRect(5, 0, 2, 4);
    ctx.restore();

    // 10. Heavy Greatblade, Sweeping Fiery Arcs & Guard Shield
    this.drawSwordAndArc(ctx, f, pal, handX, handY, flash, false);
    this.drawGuardShield(ctx, f, pal, yBase);

    ctx.restore();
  }

  private getArmPose(
    f: FighterState,
    yOff: number,
    isHeavy: boolean,
  ): { handX: number; handY: number; armTilt: number } {
    if (f.pose === 'victory') {
      return isHeavy
        ? { handX: 10, handY: -22 + yOff, armTilt: 0.1 }
        : { handX: 2, handY: -27 + yOff, armTilt: -1.1 };
    }
    if (f.guarding) {
      return { handX: 8, handY: -21 + yOff, armTilt: -0.35 };
    }
    if (f.attackKind) {
      const spec = ATTACK_SPECS[f.attackKind];
      const isWindup = f.attackTimer < spec.windup;
      const isActive = f.attackTimer < spec.windup + spec.active;
      if (f.attackKind === 'slash') {
        if (f.comboStep === 1) {
          if (isWindup) return { handX: -1, handY: -13 + yOff, armTilt: 1.25 };
          if (isActive) return { handX: 8, handY: -27 + yOff, armTilt: -0.62 };
          return { handX: 6, handY: -30 + yOff, armTilt: -0.95 };
        }
        if (f.comboStep === 2) {
          if (isWindup) return { handX: -6, handY: -24 + yOff, armTilt: -2.1 };
          if (isActive) return { handX: 11, handY: -18 + yOff, armTilt: 0.14 };
          return { handX: 8, handY: -14 + yOff, armTilt: 0.68 };
        }
        if (isWindup) return { handX: -4, handY: -28 + yOff, armTilt: -1.65 };
        if (isActive) return { handX: 9, handY: -20 + yOff, armTilt: 0.25 };
        return { handX: 8, handY: -15 + yOff, armTilt: 0.62 };
      }
      if (f.attackKind === 'upSlash') {
        if (isWindup) return { handX: 3, handY: -11 + yOff, armTilt: 1.48 };
        if (isActive) return { handX: 6, handY: -32 + yOff, armTilt: -1.35 };
        return { handX: 5, handY: -30 + yOff, armTilt: -1.12 };
      }
      if (f.attackKind === 'heavy') {
        if (isWindup) return { handX: -3, handY: -32 + yOff, armTilt: -2.35 };
        if (isActive) return { handX: 10, handY: -14 + yOff, armTilt: 0.88 };
        return { handX: 9, handY: -12 + yOff, armTilt: 1.05 };
      }
      if (f.attackKind === 'lunge') {
        if (isWindup) return { handX: -6, handY: -19 + yOff, armTilt: 0.18 };
        if (isActive) return { handX: 13, handY: -21 + yOff, armTilt: 0.0 };
        return { handX: 9, handY: -21 + yOff, armTilt: -0.08 };
      }
      if (f.attackKind === 'rage' || f.attackKind === 'waterArt') {
        if (isWindup) return { handX: -2, handY: -32 + yOff, armTilt: -1.95 };
        if (isActive) return { handX: 11, handY: -18 + yOff, armTilt: 0.62 };
        return { handX: 9, handY: -15 + yOff, armTilt: 0.85 };
      }
    }
    if (f.pose === 'run') {
      return { handX: 4, handY: -21 + yOff, armTilt: 0.48 };
    }
    if (f.pose === 'hit') {
      return { handX: 1, handY: -24 + yOff, armTilt: -0.85 };
    }
    return { handX: 6, handY: -20 + yOff, armTilt: 0.22 };
  }

  private drawGuardShield(
    ctx: CanvasRenderingContext2D,
    f: FighterState,
    pal: typeof P1_PAL,
    yBase: number,
  ): void {
    if (!f.guarding) return;
    const isPerfect = f.parryWindowTimer > 0;
    ctx.fillStyle = isPerfect ? '#9cf8ff' : pal.bladeEdge;
    ctx.globalAlpha = isPerfect ? 0.95 : 0.45;
    ctx.fillRect(10, -35 + yBase, 3, 28);
    ctx.globalAlpha = 1;
    if (isPerfect) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(8, -24 + yBase, 8, 2);
      ctx.fillRect(11, -29 + yBase, 2, 12);
    }
  }

  private drawBladeShape(
    ctx: CanvasRenderingContext2D,
    pal: typeof P1_PAL,
    isKatana: boolean,
    length: number,
    flash: boolean,
  ): void {
    // Handle wrap
    ctx.fillStyle = OUTLINE;
    ctx.fillRect(-6, -2, 6, 4);
    ctx.fillStyle = pal.scarf;
    ctx.fillRect(-5, -1, 4, 2);

    // Guard (Tsuba)
    ctx.fillStyle = OUTLINE;
    ctx.fillRect(-1, -4, 4, 8);
    ctx.fillStyle = pal.gold;
    ctx.fillRect(0, -3, 2, 6);

    if (isKatana) {
      // Sleek curved Odachi / Katana blade
      ctx.fillStyle = OUTLINE;
      ctx.fillRect(2, -2, length, 4);
      ctx.fillRect(length - 2, -3, 4, 3);
      ctx.fillStyle = flash ? '#ffffff' : pal.bladeEdge;
      ctx.fillRect(2, -1, length - 1, 2);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(2, -1, length - 2, 1);
      // Slight upturned kissaki tip
      ctx.fillStyle = flash ? '#ffffff' : pal.blade;
      ctx.fillRect(length - 2, -2, 3, 2);
    } else {
      // Broad heavy notched Greatblade (Nodachi)
      ctx.fillStyle = OUTLINE;
      ctx.fillRect(2, -3, length + 2, 6);
      ctx.fillRect(length + 3, -2, 3, 4);
      ctx.fillStyle = '#40262c'; // dark heavy iron spine
      ctx.fillRect(2, -2, length, 2);
      ctx.fillStyle = flash ? '#ffffff' : pal.bladeEdge;
      ctx.fillRect(2, 0, length + 1, 2);
      ctx.fillStyle = pal.blade;
      ctx.fillRect(2, 1, length, 1);
      // Notched power fuller marks
      ctx.fillStyle = pal.gold;
      ctx.fillRect(6, -1, 2, 1);
      ctx.fillRect(11, -1, 2, 1);
    }
  }

  private drawSwordAndArc(
    ctx: CanvasRenderingContext2D,
    f: FighterState,
    pal: typeof P1_PAL,
    handX: number,
    handY: number,
    flash: boolean,
    isKatana: boolean,
  ): void {
    const bladeLen = isKatana ? 23 : 26;

    // Distinct victory weapon stances!
    if (f.pose === 'victory') {
      ctx.save();
      if (isKatana) {
        // Rest curved katana coolly across shoulder
        ctx.translate(2, -27);
        ctx.rotate(-2.45);
        this.drawBladeShape(ctx, pal, true, bladeLen, false);
      } else {
        // Plant heavy greatblade vertically into stone courtyard
        ctx.translate(12, -26);
        ctx.rotate(Math.PI / 2);
        this.drawBladeShape(ctx, pal, false, bladeLen + 2, false);
      }
      ctx.restore();
      return;
    }

    if (!f.attackKind) {
      if (f.guarding) {
        ctx.save();
        ctx.translate(9, -15);
        ctx.rotate(-1.5);
        this.drawBladeShape(ctx, pal, isKatana, bladeLen, flash);
        ctx.restore();
      } else {
        ctx.save();
        ctx.translate(handX, handY);
        const tilt =
          f.pose === 'run'
            ? 0.52
            : f.pose === 'hit'
              ? -0.95
              : f.pose === 'jump'
                ? -0.35
                : isKatana
                  ? 0.18
                  : 0.34;
        ctx.rotate(tilt);
        this.drawBladeShape(ctx, pal, isKatana, bladeLen, flash);
        ctx.restore();
      }
      return;
    }

    const spec = ATTACK_SPECS[f.attackKind];
    const t = f.attackTimer;
    const isWindup = t < spec.windup;
    const isActive = t >= spec.windup && t < spec.windup + spec.active;
    const activeProg = isActive ? (t - spec.windup) / spec.active : 0;

    // Windup telegraph glow — unique coil angle & flash per move!
    if (isWindup) {
      ctx.save();
      ctx.translate(handX - 4, handY - 3);
      const isSpecial = f.attackKind === 'rage' || f.attackKind === 'waterArt';
      const isWater = f.attackKind === 'waterArt';
      const backAngle = isSpecial
        ? -1.85
        : f.attackKind === 'heavy'
          ? -2.42
          : f.attackKind === 'upSlash'
            ? 1.42
            : f.attackKind === 'lunge'
              ? 0.04
              : f.comboStep === 1
                ? 1.25
                : f.comboStep === 2
                  ? -2.18
                  : -1.72;
      ctx.rotate(backAngle);
      this.drawBladeShape(ctx, pal, isKatana, bladeLen + (isSpecial ? 5 : f.attackKind === 'lunge' ? 3 : 1), flash);
      if (f.attackKind === 'heavy' || isSpecial || f.attackKind === 'lunge') {
        ctx.fillStyle = isWater
          ? '#22a7ff'
          : f.attackKind === 'rage'
            ? '#ff3b30'
            : f.attackKind === 'lunge'
              ? pal.bladeEdge
              : '#fff5b0';
        ctx.fillRect(bladeLen - 2, -6, 3, 12);
        ctx.fillRect(bladeLen - 7, -1, 12, 3);
        if (isSpecial) {
          ctx.fillStyle = isWater ? '#dcfbff' : '#fff5b0';
          ctx.fillRect(bladeLen - 4, -4, 6, 8);
        }
      }
      ctx.restore();
      return;
    }

    // Sweeping pixel crescent sword smears during active frames
    if (isActive) {
      ctx.save();
      if (f.attackKind === 'rage') {
        // Dramatic blazing solar-slash ring bursting from the slam!
        ctx.fillStyle = '#ff6b2e';
        ctx.globalAlpha = 0.9;
        ctx.beginPath();
        ctx.arc(8, -18, 46, -1.65, 0.95);
        ctx.arc(8, -18, 16, 0.85, -1.55, true);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#fff9d6';
        ctx.globalAlpha = 1;
        ctx.beginPath();
        ctx.arc(10, -18, 46, -1.4, 0.72);
        ctx.arc(10, -18, 36, 0.62, -1.3, true);
        ctx.closePath();
        ctx.fill();
      } else if (f.attackKind === 'waterArt') {
        // Sweeping hydro-dragon crescent wave slash!
        ctx.fillStyle = '#1d8fff';
        ctx.globalAlpha = 0.92;
        ctx.beginPath();
        ctx.arc(8, -18, 48, -1.65, 0.95);
        ctx.arc(8, -18, 14, 0.85, -1.55, true);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#6ee7ff';
        ctx.globalAlpha = 0.96;
        ctx.beginPath();
        ctx.arc(10, -18, 48, -1.45, 0.8);
        ctx.arc(10, -18, 32, 0.68, -1.35, true);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.globalAlpha = 1;
        ctx.beginPath();
        ctx.arc(11, -18, 48, -1.25, 0.58);
        ctx.arc(11, -18, 40, 0.5, -1.18, true);
        ctx.closePath();
        ctx.fill();
      } else if (f.attackKind === 'slash') {
        if (f.comboStep === 1) {
          // Step 2: Crisp inverted RISING backhand snap arc!
          ctx.fillStyle = pal.bladeEdge;
          ctx.globalAlpha = 0.9;
          ctx.beginPath();
          ctx.arc(7, -23, 35, 0.85, -1.18, true);
          ctx.arc(7, -23, 18, -1.05, 0.72);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.globalAlpha = 0.96;
          ctx.beginPath();
          ctx.arc(8, -23, 35, 0.62, -1.02, true);
          ctx.arc(8, -23, 28, -0.92, 0.5);
          ctx.closePath();
          ctx.fill();
        } else if (f.comboStep === 2) {
          // Step 3: Bold double-ring FINISHER wide cleave + gold glint star!
          ctx.fillStyle = '#ffbc42';
          ctx.globalAlpha = 0.88;
          ctx.beginPath();
          ctx.arc(10, -18, 43, -1.15, 0.95);
          ctx.arc(10, -18, 16, 0.82, -1.0, true);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = pal.bladeEdge;
          ctx.globalAlpha = 0.92;
          ctx.beginPath();
          ctx.arc(11, -18, 39, -0.95, 0.78);
          ctx.arc(11, -18, 23, 0.66, -0.84, true);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.globalAlpha = 1;
          ctx.beginPath();
          ctx.arc(12, -18, 43, -0.82, 0.62);
          ctx.arc(12, -18, 36, 0.54, -0.74, true);
          ctx.closePath();
          ctx.fill();
          // Crisp finisher star spark at tip
          ctx.fillStyle = '#fff5b0';
          ctx.fillRect(43, -24, 3, 12);
          ctx.fillRect(38, -19, 13, 3);
        } else {
          // Step 1: Fast forehand diagonal slash crescent
          ctx.fillStyle = pal.bladeEdge;
          ctx.globalAlpha = 0.86;
          ctx.beginPath();
          ctx.arc(8, -19, 34, -1.02, 0.66);
          ctx.arc(8, -19, 17, 0.54, -0.9, true);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.globalAlpha = 0.96;
          ctx.beginPath();
          ctx.arc(9, -19, 34, -0.82, 0.48);
          ctx.arc(9, -19, 27, 0.4, -0.72, true);
          ctx.closePath();
          ctx.fill();
        }
      } else if (f.attackKind === 'upSlash') {
        // W: Towering vertical rising dragon-spiral slash ribbon!
        const lift = Math.round(activeProg * 14);
        ctx.fillStyle = pal.bladeEdge;
        ctx.globalAlpha = 0.9;
        ctx.beginPath();
        ctx.arc(4, -22 - lift * 0.4, 37, 0.88, -1.78, true);
        ctx.arc(4, -22 - lift * 0.4, 15, -1.62, 0.72);
        ctx.closePath();
        ctx.fill();
        // Rising corkscrew wind rings
        ctx.fillStyle = '#ffffff';
        ctx.globalAlpha = 0.92;
        ctx.fillRect(2, -46 - lift, 18, 3);
        ctx.fillRect(-4, -30 - lift, 22, 2);
        ctx.fillStyle = pal.bladeEdge;
        ctx.fillRect(0, -16 - lift * 0.7, 16, 2);
        // Core crescent highlight
        ctx.fillStyle = '#ffffff';
        ctx.globalAlpha = 1;
        ctx.beginPath();
        ctx.arc(6, -22 - lift * 0.4, 37, 0.45, -1.62, true);
        ctx.arc(6, -22 - lift * 0.4, 29, -1.5, 0.35);
        ctx.closePath();
        ctx.fill();
      } else if (f.attackKind === 'heavy') {
        // S: Colossal overhead Earthbreaker smash + ground shockwave seam!
        ctx.fillStyle = isKatana ? '#5ac8ff' : '#ff8a2e';
        ctx.globalAlpha = 0.92;
        ctx.beginPath();
        ctx.arc(6, -15, 44, -1.95, 0.95);
        ctx.arc(6, -15, 16, 0.82, -1.78, true);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#fff5b0';
        ctx.globalAlpha = 1;
        ctx.beginPath();
        ctx.arc(8, -15, 44, -1.55, 0.74);
        ctx.arc(8, -15, 34, 0.64, -1.42, true);
        ctx.closePath();
        ctx.fill();
        // Impact shockwave bar slamming into ground directly in front!
        const slamW = Math.round(28 + activeProg * 28);
        ctx.fillStyle = '#ffde6b';
        ctx.fillRect(10, -4, slamW, 4);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(12, -6, Math.round(slamW * 0.65), 2);
      } else if (f.attackKind === 'lunge') {
        // Q: Piercing horizontal lance-cone + nested mach shock rings!
        const stretch = Math.round(16 + Math.sin(activeProg * Math.PI) * 20);
        ctx.fillStyle = pal.bladeEdge;
        ctx.globalAlpha = 0.88;
        ctx.beginPath();
        ctx.moveTo(8, -28);
        ctx.lineTo(36 + stretch, -21);
        ctx.lineTo(8, -14);
        ctx.closePath();
        ctx.fill();
        // Inner white laser spear core
        ctx.fillStyle = '#ffffff';
        ctx.globalAlpha = 1;
        ctx.fillRect(10, -23, 24 + stretch, 4);
        // Nested piercing wind cone rings around blade!
        ctx.strokeStyle = pal.bladeEdge;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.ellipse(22 + Math.round(activeProg * 14), -21, 3, 10, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(12 + Math.round(activeProg * 8), -21, 2.5, 7, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Sword drawn at crisp move-specific follow-through angle!
    ctx.save();
    ctx.translate(handX + 2, handY);
    const isSpecialFollow = f.attackKind === 'rage' || f.attackKind === 'waterArt';
    const angle =
      isSpecialFollow
        ? 0.92
        : f.attackKind === 'upSlash'
          ? -1.42
          : f.attackKind === 'heavy'
            ? 0.95
            : f.attackKind === 'lunge'
              ? 0
              : f.comboStep === 1
                ? -0.58
                : f.comboStep === 2
                  ? 0.14
                  : 0.42;
    ctx.rotate(angle);
    this.drawBladeShape(
      ctx,
      pal,
      isKatana,
      bladeLen + (isSpecialFollow ? 6 : f.attackKind === 'lunge' ? 4 : 2),
      flash,
    );
    ctx.restore();
  }

  private drawClashStar(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    intensity: number,
  ): void {
    const r = Math.round(20 + intensity * 36);
    ctx.save();
    ctx.translate(x, y);
    ctx.globalAlpha = Math.min(1, intensity * 1.45);
    // Bright gold-orange outer rays
    ctx.fillStyle = '#ff9c33';
    ctx.fillRect(-r, -2, r * 2, 4);
    ctx.fillRect(-2, -r, 4, r * 2);
    // White hot inner cross & steel core flash
    const ir = Math.round(r * 0.8);
    ctx.fillStyle = '#fffce6';
    ctx.fillRect(-ir, -1, ir * 2, 3);
    ctx.fillRect(-1, -ir, 3, ir * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-5, -5, 10, 10);
    // Diagonal steel glint beams
    ctx.rotate(Math.PI / 4);
    const dr = Math.round(r * 0.72);
    ctx.fillStyle = '#ffe585';
    ctx.fillRect(-dr, -1, dr * 2, 3);
    ctx.fillRect(-1, -dr, 3, dr * 2);
    ctx.restore();
  }

  private drawHangingLanterns(ctx: CanvasRenderingContext2D, arena: ArenaTheme): void {
    const outerColor = mixHex(arena.lanternColor, arena.skyMid, 0.42);
    const cordPivotLen = 32;
    ctx.save();
    for (const l of this.lanternSprings) {
      const swayX = Math.sin(l.angle) * cordPivotLen;
      const swayY = (Math.cos(l.angle) - 1) * cordPivotLen;
      const lx = Math.round(l.x + swayX);
      const ly = Math.round(l.y + swayY);
      // Subtle additive radial bloom over emissive hanging lantern
      const lanternGlowColor: GlowColor =
        arena.id === 'stormy_rooftops'
          ? 'cyan'
          : arena.id === 'blood_moon_shrine'
            ? 'crimson'
            : 'amber';
      this.stampGlow(
        ctx,
        lanternGlowColor,
        lx,
        ly + 6,
        22,
        0.2 + 0.04 * Math.sin(this.worldTime * 3.2 + l.phase),
      );
      // Faint translucent ground-glow ellipse on the floor directly below
      ctx.globalAlpha = 0.14 + 0.04 * Math.sin(this.worldTime * 3.2 + l.phase);
      ctx.fillStyle = arena.lanternColor;
      ctx.beginPath();
      ctx.ellipse(lx, FLOOR_Y + 3, 22, 4, 0, 0, Math.PI * 2);
      ctx.fill();
      // Subtle cord pushed into background (upper vertical + angled lower segment to swaying lantern)
      ctx.globalAlpha = 0.36;
      ctx.fillStyle = '#2a1a28';
      const pivotY = Math.max(0, l.y - cordPivotLen);
      ctx.fillRect(l.x, 0, 1, pivotY);
      const segSteps = Math.max(2, Math.ceil((ly - pivotY) / 4));
      for (let s = 0; s < segSteps; s++) {
        const t = s / segSteps;
        ctx.fillRect(Math.round(l.x + swayX * t), Math.round(pivotY + (ly - pivotY) * t), 1, 4);
      }
      // Paper lantern body (softened)
      ctx.globalAlpha = 0.72;
      this.drawOutlinedRect(ctx, lx - 3, ly + 1, 7, 7, outerColor);
      ctx.fillStyle = arena.lanternColor;
      ctx.fillRect(lx - 2, ly + 3, 5, 3);
      ctx.fillStyle = '#2a1a28';
      ctx.fillRect(lx - 2, ly, 5, 1);
      ctx.fillRect(lx - 2, ly + 8, 5, 1);
    }
    ctx.restore();
  }

  private drawFloorReflections(
    ctx: CanvasRenderingContext2D,
    arena: ArenaTheme,
    match: MatchState,
    camXInt: number,
    camOffset: number,
    isDemo: boolean,
  ): void {
    const t = this.worldTime;

    // 2-3 shallow reflective puddle / polished-stone bands strictly below FLOOR_Y
    const bands: Array<{ x: number; y: number; w: number; h: number; r: number }> =
      arena.id === 'stormy_rooftops'
        ? [
            { x: 210, y: FLOOR_Y + 3, w: 210, h: 19, r: 9 },
            { x: 520, y: FLOOR_Y + 2, w: 245, h: 21, r: 10 },
            { x: 865, y: FLOOR_Y + 3, w: 220, h: 18, r: 9 },
          ]
        : arena.id === 'blood_moon_shrine'
          ? [
              { x: 185, y: FLOOR_Y + 3, w: 225, h: 18, r: 9 },
              { x: 495, y: FLOOR_Y + 2, w: 300, h: 20, r: 10 },
              { x: 875, y: FLOOR_Y + 3, w: 235, h: 17, r: 8 },
            ]
          : [
              // Moonlit Pagoda: polished courtyard water strips
              { x: 130, y: FLOOR_Y + 2, w: 410, h: 21, r: 8 },
              { x: 690, y: FLOOR_Y + 2, w: 445, h: 21, r: 8 },
            ];

    const traceBands = (target: CanvasRenderingContext2D): void => {
      target.beginPath();
      for (let i = 0; i < bands.length; i++) {
        const b = bands[i];
        const r = Math.min(b.r, b.h * 0.5, b.w * 0.5);
        target.moveTo(b.x + r, b.y);
        target.lineTo(b.x + b.w - r, b.y);
        target.quadraticCurveTo(b.x + b.w, b.y, b.x + b.w, b.y + r);
        target.lineTo(b.x + b.w, b.y + b.h - r);
        target.quadraticCurveTo(b.x + b.w, b.y + b.h, b.x + b.w - r, b.y + b.h);
        target.lineTo(b.x + r, b.y + b.h);
        target.quadraticCurveTo(b.x, b.y + b.h, b.x, b.y + b.h - r);
        target.lineTo(b.x, b.y + r);
        target.quadraticCurveTo(b.x, b.y, b.x + r, b.y);
      }
      target.closePath();
    };

    const tintFill =
      arena.id === 'stormy_rooftops'
        ? 'rgba(30, 56, 82, 0.30)'
        : arena.id === 'blood_moon_shrine'
          ? 'rgba(72, 12, 22, 0.34)'
          : 'rgba(42, 58, 92, 0.24)';
    const rimHighlight =
      arena.id === 'stormy_rooftops'
        ? 'rgba(176, 218, 248, 0.16)'
        : arena.id === 'blood_moon_shrine'
          ? 'rgba(255, 112, 88, 0.15)'
          : 'rgba(216, 232, 255, 0.16)';

    ctx.save();
    traceBands(ctx);
    ctx.clip();

    // Base dark wet surface sheen inside the puddle/stone bands
    ctx.fillStyle = tintFill;
    ctx.fillRect(camXInt - 8, FLOOR_Y, VIEWPORT_W + 16, 28);

    // Subtle shimmering surface highlight along top edge of each band
    ctx.fillStyle = rimHighlight;
    for (let i = 0; i < bands.length; i++) {
      const b = bands[i];
      const shimmerShift = Math.sin(t * 2.1 + i * 1.7) * 8;
      ctx.fillRect(Math.round(b.x + 12 + shimmerShift * 0.25), b.y + 1, b.w - 24, 1);
      ctx.fillRect(Math.round(b.x + 36 - shimmerShift * 0.4), b.y + 6, Math.round(b.w * 0.36), 1);
    }

    // 1. Flipped, squashed Moon / Blood Moon reflection (0.18-0.24 alpha)
    const moonRipple = Math.sin(t * 4 + 0.6) * 1.4;
    const moonScreenX =
      arena.id === 'blood_moon_shrine'
        ? 320
        : arena.id === 'stormy_rooftops'
          ? 445
          : 356;
    const moonWorldX = camXInt + moonScreenX - camOffset * 0.14 + moonRipple;
    const moonOuter =
      arena.id === 'blood_moon_shrine'
        ? '#e02838'
        : arena.id === 'stormy_rooftops'
          ? '#82a9cc'
          : '#b8d4ff';
    const moonCore =
      arena.id === 'blood_moon_shrine'
        ? '#ff9066'
        : arena.id === 'stormy_rooftops'
          ? '#cce4f5'
          : '#eef6ff';
    ctx.save();
    ctx.translate(moonWorldX, FLOOR_Y + 12);
    ctx.scale(1, -0.42);
    ctx.globalAlpha = arena.id === 'stormy_rooftops' ? 0.16 : 0.22;
    ctx.fillStyle = moonOuter;
    ctx.beginPath();
    ctx.arc(0, 0, arena.id === 'blood_moon_shrine' ? 46 : 36, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = arena.id === 'stormy_rooftops' ? 0.18 : 0.25;
    ctx.fillStyle = moonCore;
    ctx.beginPath();
    ctx.arc(0, 0, arena.id === 'blood_moon_shrine' ? 28 : 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 2. Flipped, squashed glowing lantern reflections (0.18-0.24 alpha)
    const cordPivotLen = 32;
    for (let i = 0; i < this.lanternSprings.length; i++) {
      const l = this.lanternSprings[i];
      const swayX = Math.sin(l.angle) * cordPivotLen;
      const swayY = (Math.cos(l.angle) - 1) * cordPivotLen;
      const lx = l.x + swayX;
      const ly = l.y + swayY;
      if (lx < camXInt - 24 || lx > camXInt + VIEWPORT_W + 24) continue;
      const rippleX = Math.sin(t * 4 + i * 1.35) * 1.4;
      const refY = FLOOR_Y + 8 + Math.min(8, Math.max(0, (FLOOR_Y - ly) * 0.028));
      ctx.save();
      ctx.translate(lx + rippleX, refY);
      ctx.scale(1, -0.42);
      ctx.globalAlpha = 0.2;
      ctx.fillStyle = arena.lanternGlow;
      ctx.beginPath();
      ctx.arc(0, 0, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 0.24;
      ctx.fillStyle = arena.lanternColor;
      ctx.fillRect(-3, -4, 6, 8);
      ctx.restore();
    }

    // 3. Flipped, squashed fighter reflections rendered once onto reusable scratch canvas
    //    so inner drawFighter/boss globalAlpha resets never bleed through the puddle opacity.
    const rCanvas = this.reflectionCanvas;
    const rCtx = this.reflectionCtx;
    if (rCanvas && rCtx) {
      const rh = rCanvas.height;
      rCtx.clearRect(0, 0, VIEWPORT_W, rh);
      rCtx.save();
      rCtx.translate(-camXInt, 2 + 0.42 * FLOOR_Y);
      rCtx.scale(1, -0.42);

      const isIntro = !isDemo && match.roundPhase === 'INTRO';
      let introSlide = 0;
      if (isIntro) {
        const introTotal = match.arenaId
          ? match.round === 1
            ? 3.1
            : 2.1
          : match.round === 1
            ? 2.35
            : 1.95;
        const introElapsed = Math.max(0, introTotal - match.phaseTimer);
        const dashProg = Math.min(1, introElapsed / 0.58);
        const dashEase = 1 - Math.pow(1 - dashProg, 3);
        introSlide = Math.round((1 - dashEase) * 145);
      }

      const drawReflectedFighter = (
        f: FighterState,
        slot: 0 | 1,
        isExtra: boolean,
        slideX: number,
      ): void => {
        if (Math.abs(FLOOR_Y - f.y) > 96) return;
        if (f.x + slideX < camXInt - 90 || f.x + slideX > camXInt + VIEWPORT_W + 90) return;
        rCtx.save();
        if (slideX !== 0) rCtx.translate(slideX, 0);
        if (f.bossId === 'shadow_shogun') {
          this.drawShadowShogunBoss(rCtx, f, match);
        } else {
          const pal = getFighterPalette(f, slot, match);
          const rexEnraged = f.bossId === 'blood_moon_rex' && Boolean(match.rexBoss?.enraged);
          this.drawFighter(rCtx, f, pal, isDemo, rexEnraged, match, isExtra);
        }
        rCtx.restore();
      };

      if (match.extraEnemies) {
        for (let i = 0; i < match.extraEnemies.length; i++) {
          drawReflectedFighter(match.extraEnemies[i], 1, true, isIntro ? introSlide : 0);
        }
      }
      for (let i = 0; i < 2; i++) {
        const f = match.fighters[i];
        const slideX = isIntro ? (i === 0 || match.coopMode ? -introSlide : introSlide) : 0;
        drawReflectedFighter(f, i === 0 ? 0 : 1, false, slideX);
      }
      rCtx.restore();

      // Blit scratch reflection canvas in 4 subtle sine-rippled horizontal bands inside the clip
      const baseAlpha =
        arena.id === 'stormy_rooftops'
          ? 0.24
          : arena.id === 'blood_moon_shrine'
            ? 0.22
            : 0.20;
      const stripH = 6;
      ctx.imageSmoothingEnabled = false;
      for (let band = 0; band < 4; band++) {
        const sy = band * stripH;
        const rippleShift = Math.sin(t * 4 + band * 1.45) * 1.4;
        ctx.globalAlpha = baseAlpha * (1 - band * 0.14);
        ctx.drawImage(
          rCanvas,
          0,
          sy,
          VIEWPORT_W,
          stripH,
          camXInt + rippleShift,
          FLOOR_Y + sy,
          VIEWPORT_W,
          stripH,
        );
      }
    }

    ctx.restore();
  }

  private drawGodRays(
    ctx: CanvasRenderingContext2D,
    arena: ArenaTheme,
    camOffset: number,
  ): void {
    const t = this.worldTime;
    const drift = Math.sin(t * 0.25) * 18;
    const parX = camOffset * 0.2;

    // Theme-matched volumetric light palettes (strictly low alpha so combat stays 100% readable)
    let rgb = '210, 230, 255';
    let shafts: Array<{
      xTop: number;
      wTop: number;
      xBotOffset: number;
      wBot: number;
      alpha: number;
      phase: number;
    }>;

    if (arena.id === 'stormy_rooftops') {
      rgb = '166, 204, 232';
      let lightningPulse = 0;
      if (this.lightningFlashTimer > 0) {
        const prog = Math.max(0, this.lightningFlashTimer / 0.22);
        const flicker = prog > 0.65 || (prog > 0.25 && prog < 0.45) ? 1 : 0.45;
        lightningPulse = prog * flicker;
      }
      const boost = lightningPulse * 0.09; // 0.05 base -> up to 0.14 peak on lightning strikes
      shafts = [
        { xTop: 120, wTop: 56, xBotOffset: -115, wBot: 118, alpha: Math.min(0.14, 0.05 + boost), phase: 0.0 },
        { xTop: 315, wTop: 72, xBotOffset: -125, wBot: 146, alpha: Math.min(0.14, 0.042 + boost * 0.92), phase: 1.7 },
        { xTop: 515, wTop: 48, xBotOffset: -108, wBot: 102, alpha: Math.min(0.14, 0.036 + boost * 0.8), phase: 3.1 },
      ];
    } else if (arena.id === 'blood_moon_shrine') {
      rgb = '255, 118, 82';
      shafts = [
        { xTop: 170, wTop: 52, xBotOffset: -110, wBot: 112, alpha: 0.072, phase: 0.4 },
        { xTop: 325, wTop: 84, xBotOffset: -92, wBot: 168, alpha: 0.098, phase: 2.0 },
        { xTop: 485, wTop: 58, xBotOffset: -74, wBot: 124, alpha: 0.08, phase: 3.8 },
      ];
    } else {
      // Moonlit Pagoda (and default fallback): cool pale silver-blue moonlight shafts
      rgb = '214, 232, 255';
      shafts = [
        { xTop: 145, wTop: 54, xBotOffset: -102, wBot: 116, alpha: 0.064, phase: 0.2 },
        { xTop: 345, wTop: 82, xBotOffset: -118, wBot: 164, alpha: 0.088, phase: 1.5 },
        { xTop: 525, wTop: 60, xBotOffset: -96, wBot: 126, alpha: 0.074, phase: 2.9 },
      ];
    }

    const yTop = -12;
    const yBot = FLOOR_Y + 28;

    ctx.save();
    for (let i = 0; i < shafts.length; i++) {
      const s = shafts[i];
      // Slow breathing shimmer + requested slow horizontal drift
      const sway = drift + Math.sin(t * 0.25 + s.phase) * 4 - parX;
      const pulse = 0.88 + 0.12 * Math.sin(t * 0.55 + s.phase);
      const peakA = s.alpha * pulse;

      const x0 = s.xTop + sway;
      const x1 = x0 + s.wTop;
      const xb0 = x0 + s.xBotOffset;
      const xb1 = xb0 + s.wBot;

      const grad = ctx.createLinearGradient(
        (x0 + x1) * 0.5,
        yTop,
        (xb0 + xb1) * 0.5,
        yBot,
      );
      grad.addColorStop(0, `rgba(${rgb}, ${(peakA * 0.55).toFixed(4)})`);
      grad.addColorStop(0.28, `rgba(${rgb}, ${peakA.toFixed(4)})`);
      grad.addColorStop(0.68, `rgba(${rgb}, ${(peakA * 0.45).toFixed(4)})`);
      grad.addColorStop(1, `rgba(${rgb}, 0)`);

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(x0, yTop);
      ctx.lineTo(x1, yTop);
      ctx.lineTo(xb1, yBot);
      ctx.lineTo(xb0, yBot);
      ctx.closePath();
      ctx.fill();

      // Narrower soft inner core to feather shaft edges naturally without blur
      const coreInsetTop = s.wTop * 0.24;
      const coreInsetBot = s.wBot * 0.24;
      const coreGrad = ctx.createLinearGradient(
        (x0 + x1) * 0.5,
        yTop,
        (xb0 + xb1) * 0.5,
        yBot * 0.88,
      );
      coreGrad.addColorStop(0, `rgba(${rgb}, ${(peakA * 0.22).toFixed(4)})`);
      coreGrad.addColorStop(0.32, `rgba(${rgb}, ${(peakA * 0.34).toFixed(4)})`);
      coreGrad.addColorStop(1, `rgba(${rgb}, 0)`);

      ctx.fillStyle = coreGrad;
      ctx.beginPath();
      ctx.moveTo(x0 + coreInsetTop, yTop);
      ctx.lineTo(x1 - coreInsetTop, yTop);
      ctx.lineTo(xb1 - coreInsetBot, yBot * 0.92);
      ctx.lineTo(xb0 + coreInsetBot, yBot * 0.92);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  private drawAmbientBackdropParticles(
    ctx: CanvasRenderingContext2D,
    arena: ArenaTheme,
    camOffset: number,
  ): void {
    const t = this.worldTime;
    const parX = camOffset * 0.65;
    ctx.save();

    if (arena.particleType === 'fireflies') {
      // Gentle drifting golden fireflies (trimmed count for crisp combat readability)
      const span = VIEWPORT_W + 20;
      for (let i = 0; i < 14; i++) {
        const s = AMBIENT_SEEDS[i];
        const x =
          ((((s.x - parX + t * (5 * s.speed) + Math.sin(t * 0.8 + s.phase) * 14) % span) + span) % span) -
          10;
        const y = 78 + ((s.y + Math.sin(t * 1.15 * s.speed + s.phase * 1.7) * 18) % (FLOOR_Y - 90));
        const blink = 0.25 + 0.75 * Math.max(0, Math.sin(t * 2.2 * s.speed + s.phase * 3.1));
        const px = Math.round(x);
        const py = Math.round(y);
        ctx.globalAlpha = blink * 0.22;
        ctx.fillStyle = '#ffcf5c';
        ctx.fillRect(px - 2, py - 2, s.size + 4, s.size + 4);
        ctx.globalAlpha = blink * 0.68;
        ctx.fillStyle = '#fff3b0';
        ctx.fillRect(px, py, s.size, s.size);
      }
    }
    // Rain streaks & rising shrine embers are rendered via pre-rendered pooled stamps (<=60 active total).

    ctx.globalAlpha = 1;
    ctx.restore();
  }

  private drawBirds(ctx: CanvasRenderingContext2D, birds: BirdEntity[]): void {
    for (const b of birds) {
      ctx.save();
      ctx.translate(Math.round(b.x), Math.round(b.y));
      ctx.scale(b.dir, 1);

      const flap = Math.sin(b.wingPhase);
      const wingUp = flap > 0.15;
      const wingDown = flap < -0.2;

      // Subtle bounce-ready glow beneath feet when hovering high
      ctx.fillStyle = 'rgba(255, 244, 194, 0.16)';
      ctx.beginPath();
      ctx.ellipse(0, -1, 14, 7, 0, 0, Math.PI * 2);
      ctx.fill();

      // Tail feathers
      this.drawOutlinedRect(ctx, -14, -2, 6, 3, '#d7dbe6');
      ctx.fillStyle = '#312b3d';
      ctx.fillRect(-15, -1, 3, 2);

      // Back wing (flapping upward or tucked)
      if (wingUp) {
        this.drawOutlinedRect(ctx, -7, -11, 8, 6, '#e9ecf5');
        ctx.fillStyle = '#292233';
        ctx.fillRect(-8, -12, 4, 2);
      } else if (wingDown) {
        this.drawOutlinedRect(ctx, -6, 2, 8, 5, '#cfd6e6');
      }

      // Crane body (white plumage, plump bounceable back!)
      this.drawOutlinedRect(ctx, -8, -4, 15, 7, '#fffdf7');
      ctx.fillStyle = '#e6eaf2';
      ctx.fillRect(-7, 0, 12, 2);

      // Subtle golden jump-pad shimmer line on bird's back
      ctx.fillStyle = b.bounceAnim > 0 ? '#ffe169' : '#fff3c4';
      ctx.fillRect(-6, -5, 11, 1);

      // Front wing
      if (wingUp) {
        this.drawOutlinedRect(ctx, -3, -9, 9, 5, '#fffdf7');
        ctx.fillStyle = '#292233';
        ctx.fillRect(-4, -10, 3, 2);
      } else if (wingDown) {
        this.drawOutlinedRect(ctx, -3, 1, 9, 6, '#f2f4fa');
        ctx.fillStyle = '#292233';
        ctx.fillRect(-4, 5, 3, 2);
      } else {
        this.drawOutlinedRect(ctx, -5, -3, 10, 4, '#fffdf7');
      }

      // Neck, Head, Red Crane Crest & Golden Beak
      this.drawOutlinedRect(ctx, 6, -7, 5, 6, '#fffdf7');
      ctx.fillStyle = '#e04141'; // iconic Japanese red-crowned crane spot
      ctx.fillRect(7, -8, 3, 2);
      ctx.fillStyle = '#120a1c'; // eye
      ctx.fillRect(9, -6, 1, 1);
      ctx.fillStyle = '#f5b942'; // golden beak
      ctx.fillRect(11, -5, 4, 2);

      ctx.restore();
    }
  }

  private drawPowerBlocks(ctx: CanvasRenderingContext2D, blocks: PowerBlockEntity[]): void {
    for (const pb of blocks) {
      const meta = this.getPowerMeta(pb.type);
      const bob = pb.landed ? Math.round(Math.sin(pb.bobPhase) * 2) : 0;
      const x = Math.round(pb.x);
      const y = Math.round(pb.y + bob);

      // Blink gently when about to expire
      if (pb.landed && pb.life < 2.8 && Math.floor(this.worldTime * 10) % 2 === 0) {
        ctx.globalAlpha = 0.45;
      }

      // Descending drop-beam & tiny spirit parachute while falling
      if (!pb.landed) {
        ctx.fillStyle = meta.color;
        ctx.globalAlpha = 0.14;
        ctx.fillRect(x - 6, y, 12, Math.max(0, pb.targetY - y + 10));
        ctx.globalAlpha = 1;
        // Parachute ropes
        ctx.fillStyle = '#d9cfb8';
        ctx.fillRect(x - 6, y - 13, 1, 5);
        ctx.fillRect(x + 5, y - 13, 1, 5);
        // Parachute canopy
        this.drawOutlinedRect(ctx, x - 9, y - 17, 18, 4, meta.color);
        ctx.fillStyle = '#fff9d6';
        ctx.fillRect(x - 3, y - 17, 6, 3);
      }

      // Soft pulsing aura behind relic crate
      const pulse = 13 + Math.sin(this.worldTime * 7 + pb.bobPhase) * 2.5;
      const grad = ctx.createRadialGradient(x, y, 2, x, y, pulse);
      grad.addColorStop(0, `${meta.color}66`);
      grad.addColorStop(1, `${meta.color}00`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, pulse, 0, Math.PI * 2);
      ctx.fill();

      // Ornate outlined relic power block
      this.drawOutlinedRect(ctx, x - 8, y - 8, 16, 16, meta.bg);
      // Gold corner brackets
      ctx.fillStyle = '#f5c762';
      ctx.fillRect(x - 8, y - 8, 3, 2);
      ctx.fillRect(x - 8, y - 8, 2, 3);
      ctx.fillRect(x + 5, y - 8, 3, 2);
      ctx.fillRect(x + 6, y - 8, 2, 3);
      ctx.fillRect(x - 8, y + 6, 3, 2);
      ctx.fillRect(x - 8, y + 5, 2, 3);
      ctx.fillRect(x + 5, y + 6, 3, 2);
      ctx.fillRect(x + 6, y + 5, 2, 3);
      // Inner colored border
      ctx.strokeStyle = meta.color;
      ctx.lineWidth = 1;
      ctx.strokeRect(x - 6.5, y - 6.5, 13, 13);

      // Crisp pixel emblem inside crate
      ctx.fillStyle = '#ffffff';
      if (pb.type === 'heal') {
        ctx.fillStyle = meta.text;
        ctx.fillRect(x - 1, y - 4, 2, 8);
        ctx.fillRect(x - 4, y - 1, 8, 2);
      } else if (pb.type === 'power') {
        ctx.fillStyle = meta.color;
        ctx.fillRect(x - 3, y - 1, 6, 5);
        ctx.fillRect(x - 2, y - 3, 4, 3);
        ctx.fillStyle = '#fff5a6';
        ctx.fillRect(x - 1, y - 1, 2, 4);
        ctx.fillRect(x, y - 5, 1, 3);
      } else if (pb.type === 'speed') {
        ctx.fillStyle = meta.text;
        ctx.fillRect(x + 0, y - 5, 3, 3);
        ctx.fillRect(x - 2, y - 2, 5, 2);
        ctx.fillRect(x - 3, y, 4, 2);
        ctx.fillRect(x - 1, y + 2, 2, 3);
      } else if (pb.type === 'rage') {
        // Blazing crimson-red Fire Star emblem
        ctx.fillStyle = meta.color;
        ctx.fillRect(x - 1, y - 5, 2, 10);
        ctx.fillRect(x - 4, y - 1, 8, 5);
        ctx.fillRect(x - 3, y - 3, 6, 6);
        ctx.fillStyle = '#ff9c33';
        ctx.fillRect(x - 2, y - 2, 4, 4);
        ctx.fillStyle = '#fff5b0';
        ctx.fillRect(x - 1, y, 2, 3);
      } else if (pb.type === 'water') {
        // Crisp ocean-blue Water Droplet / Wave Crest emblem
        ctx.fillStyle = meta.color;
        ctx.fillRect(x - 1, y - 5, 2, 2);
        ctx.fillRect(x - 2, y - 3, 4, 2);
        ctx.fillRect(x - 4, y - 1, 8, 4);
        ctx.fillRect(x - 3, y + 3, 6, 2);
        ctx.fillStyle = '#7eeeff';
        ctx.fillRect(x - 2, y, 4, 3);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(x - 2, y - 1, 2, 2);
      } else {
        // Golden Shield diamond
        ctx.fillStyle = meta.color;
        ctx.fillRect(x - 3, y - 4, 6, 5);
        ctx.fillRect(x - 2, y + 1, 4, 2);
        ctx.fillRect(x - 1, y + 3, 2, 2);
        ctx.fillStyle = '#fff9d6';
        ctx.fillRect(x - 1, y - 3, 2, 4);
      }

      ctx.globalAlpha = 1;
    }
  }

  private drawBreakableProps(
    ctx: CanvasRenderingContext2D,
    props: BreakablePropEntity[],
  ): void {
    for (const prop of props) {
      if (prop.broken) continue;
      const x = Math.round(prop.x);
      const baseY = Math.round(prop.y);

      if (prop.kind === 'crate') {
        const pal =
          prop.arenaId === 'stormy_rooftops'
            ? {
                body: '#3e4756',
                plankDark: '#262d38',
                plankLight: '#5a6578',
                trim: '#1f2530',
                accent: '#90abc7',
              }
            : prop.arenaId === 'blood_moon_shrine'
              ? {
                  body: '#3b2128',
                  plankDark: '#211016',
                  plankLight: '#5c3138',
                  trim: '#b8323c',
                  accent: '#e3b25d',
                }
              : {
                  body: '#9c6e3b',
                  plankDark: '#694521',
                  plankLight: '#cfa161',
                  trim: '#4d6b38',
                  accent: '#f0cc81',
                };

        // Ground contact shadow
        ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
        ctx.fillRect(x - 9, baseY - 1, 18, 2);

        // Clean outlined 16x16 crate grounded flush on baseY
        this.drawOutlinedRect(ctx, x - 8, baseY - 16, 16, 16, pal.body);

        // Inner plank seams
        ctx.fillStyle = pal.plankDark;
        ctx.fillRect(x - 7, baseY - 11, 14, 1);
        ctx.fillRect(x - 7, baseY - 6, 14, 1);
        // Side slats / frame
        ctx.fillRect(x - 8, baseY - 16, 2, 16);
        ctx.fillRect(x + 6, baseY - 16, 2, 16);

        // Top rim highlight
        ctx.fillStyle = pal.plankLight;
        ctx.fillRect(x - 7, baseY - 15, 14, 1);
        ctx.fillRect(x - 5, baseY - 10, 10, 1);
        ctx.fillRect(x - 5, baseY - 5, 10, 1);

        // Diagonal brace / bamboo or seal strap
        ctx.fillStyle = pal.trim;
        if (prop.arenaId === 'blood_moon_shrine') {
          // Vermilion shrine seal band across center
          ctx.fillRect(x - 8, baseY - 9, 16, 3);
          ctx.fillStyle = pal.accent;
          ctx.fillRect(x - 2, baseY - 9, 4, 3);
        } else {
          ctx.fillRect(x - 8, baseY - 12, 16, 2);
          ctx.fillRect(x - 8, baseY - 5, 16, 2);
        }

        // Crisp corner rivets / sheen
        ctx.fillStyle = pal.accent;
        ctx.fillRect(x - 6, baseY - 14, 1, 1);
        ctx.fillRect(x + 5, baseY - 14, 1, 1);
        ctx.fillRect(x - 6, baseY - 3, 1, 1);
        ctx.fillRect(x + 5, baseY - 3, 1, 1);
        if (prop.arenaId === 'stormy_rooftops') {
          // Subtle rain wetness glint along top edge
          ctx.fillStyle = 'rgba(186, 218, 255, 0.55)';
          ctx.fillRect(x - 6, baseY - 16, 7, 1);
        }
      } else {
        // Grounded standing lantern with subtle gentle pulse & tiny idle sway
        const pal =
          prop.arenaId === 'stormy_rooftops'
            ? {
                glow: 'rgba(255, 184, 72, 0.24)',
                glowCore: '#fff0ad',
                paper: '#ffab3d',
                paperShade: '#c96f1d',
                frame: '#232b38',
                frameLight: '#495870',
              }
            : prop.arenaId === 'blood_moon_shrine'
              ? {
                  glow: 'rgba(255, 92, 62, 0.26)',
                  glowCore: '#ffe28f',
                  paper: '#e84338',
                  paperShade: '#9e1d26',
                  frame: '#240f17',
                  frameLight: '#d9a452',
                }
              : {
                  glow: 'rgba(255, 208, 102, 0.24)',
                  glowCore: '#fff9d6',
                  paper: '#ffc857',
                  paperShade: '#cf822b',
                  frame: '#3d2817',
                  frameLight: '#7a5230',
                };

        const sway = Math.sin(this.worldTime * 2.1 + prop.swayPhase) * 0.9;
        const pulse = 0.85 + Math.sin(this.worldTime * 3.8 + prop.swayPhase) * 0.15;
        const lx = Math.round(x + sway);

        // Ground contact shadow
        ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
        ctx.fillRect(x - 7, baseY - 1, 14, 2);

        // Soft warm ambient pulse behind lantern (no shadowBlur!)
        ctx.save();
        ctx.globalAlpha = pulse;
        ctx.fillStyle = pal.glow;
        ctx.beginPath();
        ctx.arc(lx, baseY - 11, 13, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Pedestal base grounded flush on baseY
        this.drawOutlinedRect(ctx, x - 5, baseY - 4, 10, 4, pal.frame);
        ctx.fillStyle = pal.frameLight;
        ctx.fillRect(x - 4, baseY - 4, 8, 1);

        // Short neck post
        this.drawOutlinedRect(ctx, x - 2, baseY - 7, 4, 3, pal.frame);

        // Swaying glowing paper/glass body
        this.drawOutlinedRect(ctx, lx - 5, baseY - 17, 10, 10, pal.paper);
        // Inner warm core
        ctx.fillStyle = pal.glowCore;
        ctx.fillRect(lx - 3, baseY - 15, 6, 6);
        // Horizontal paper ribs / iron bars
        ctx.fillStyle = pal.paperShade;
        ctx.fillRect(lx - 5, baseY - 14, 10, 1);
        ctx.fillRect(lx - 5, baseY - 10, 10, 1);
        if (prop.arenaId === 'stormy_rooftops') {
          ctx.fillStyle = pal.frame;
          ctx.fillRect(lx - 5, baseY - 17, 1, 10);
          ctx.fillRect(lx + 4, baseY - 17, 1, 10);
        }

        // Top cap & finial
        this.drawOutlinedRect(ctx, lx - 6, baseY - 19, 12, 2, pal.frame);
        ctx.fillStyle = pal.frameLight;
        ctx.fillRect(lx - 4, baseY - 20, 8, 1);
        ctx.fillStyle = pal.frame;
        ctx.fillRect(lx - 1, baseY - 21, 2, 1);
      }
    }
  }

  private drawPropDrops(ctx: CanvasRenderingContext2D, drops: PropDropEntity[]): void {
    for (const drop of drops) {
      const bob = Math.round(Math.sin(drop.bobPhase) * 2);
      const x = Math.round(drop.x);
      const y = Math.round(drop.y + bob);

      if (drop.life < 2.6 && Math.floor(this.worldTime * 10) % 2 === 0) {
        ctx.globalAlpha = 0.45;
      }

      const pal =
        drop.type === 'heal'
          ? { outer: '#45e69a', mid: '#8cffc7', bg: '#184735' }
          : drop.type === 'stamina'
            ? { outer: '#4dd2ff', mid: '#c4f5ff', bg: '#143c54' }
            : { outer: '#ffbe3b', mid: '#fff3a8', bg: '#4f3312' };

      // Restrained additive bloom stamp for emissive pickup orb
      const orbGlowColor: GlowColor =
        drop.type === 'heal' ? 'mint' : drop.type === 'stamina' ? 'cyan' : 'amber';
      this.stampGlow(
        ctx,
        orbGlowColor,
        x,
        y,
        16 + Math.sin(drop.bobPhase) * 1.4,
        0.25 * ctx.globalAlpha,
      );

      // Outlined small pixel pickup orb
      this.drawOutlinedRect(ctx, x - 4, y - 4, 8, 8, pal.bg);
      ctx.fillStyle = pal.outer;
      ctx.fillRect(x - 3, y - 3, 6, 6);

      if (drop.type === 'heal') {
        ctx.fillStyle = pal.mid;
        ctx.fillRect(x - 1, y - 3, 2, 6);
        ctx.fillRect(x - 3, y - 1, 6, 2);
      } else if (drop.type === 'stamina') {
        // Crisp dash chevron
        ctx.fillStyle = pal.mid;
        ctx.fillRect(x - 2, y - 2, 2, 2);
        ctx.fillRect(x, y - 1, 2, 2);
        ctx.fillRect(x - 2, y + 1, 2, 2);
      } else {
        // Crisp elemental art spark diamond
        ctx.fillStyle = pal.mid;
        ctx.fillRect(x - 1, y - 3, 2, 6);
        ctx.fillRect(x - 2, y - 1, 4, 2);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(x - 1, y - 1, 2, 2);
      }

      ctx.globalAlpha = 1;
    }
  }

  private drawTaikoDrums(ctx: CanvasRenderingContext2D, drums: TaikoDrumEntity[]): void {
    for (const drum of drums) {
      const x = Math.round(drum.x);
      const baseY = Math.round(drum.y);
      const pal =
        drum.arenaId === 'stormy_rooftops'
          ? {
              wood: '#2e3340',
              woodDark: '#1b1f29',
              woodLight: '#4c576b',
              head: '#d8e3ed',
              headShade: '#a4b7c9',
              trim: '#5289a8',
              trimHi: '#9ad8ff',
              rimGlow: 'rgba(130, 212, 255, 0.55)',
              stand: '#212630',
              standLight: '#3c4557',
            }
          : drum.arenaId === 'blood_moon_shrine'
            ? {
                wood: '#29151c',
                woodDark: '#160a0e',
                woodLight: '#4a2430',
                head: '#ebd2ae',
                headShade: '#bf9b6d',
                trim: '#b82c3a',
                trimHi: '#f0b854',
                rimGlow: 'rgba(255, 118, 72, 0.58)',
                stand: '#1c0d12',
                standLight: '#3d1c26',
              }
            : {
                wood: '#5c3324',
                woodDark: '#361b12',
                woodLight: '#875038',
                head: '#f2e4c4',
                headShade: '#cbb58d',
                trim: '#3a4b8c',
                trimHi: '#f0c45d',
                rimGlow: 'rgba(255, 214, 112, 0.55)',
                stand: '#331d14',
                standLight: '#5c3728',
              };

      // Squash down smoothly on bounce, then spring slightly above rest before settling
      const sq = drum.squashAnim;
      const bounceOffset = sq > 0 ? Math.sin(sq * Math.PI * 1.5) * 4.5 * sq : 0;
      const squashW = sq > 0 ? Math.round(Math.sin(sq * Math.PI) * 3) : 0;
      const topY = Math.round(baseY - drum.h + bounceOffset);
      const bodyH = Math.max(10, baseY - 5 - topY);
      const halfW = 14 + squashW;
      const pulse = 0.62 + Math.sin(this.worldTime * 4.0 + drum.x * 0.03) * 0.25;

      // Ground contact shadow
      ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
      ctx.fillRect(x - 17, baseY - 1, 34, 2);

      // Short traditional wooden taiko stand legs
      this.drawOutlinedRect(ctx, x - 12, baseY - 6, 4, 6, pal.stand);
      this.drawOutlinedRect(ctx, x + 8, baseY - 6, 4, 6, pal.stand);
      this.drawOutlinedRect(ctx, x - 11, baseY - 4, 22, 2, pal.standLight);

      // Main cylindrical barrel body (grounded on stand)
      this.drawOutlinedRect(ctx, x - halfW, topY + 3, halfW * 2, bodyH, pal.wood);
      // Curved stave shading
      ctx.fillStyle = pal.woodDark;
      ctx.fillRect(x - halfW, topY + 3, 3, bodyH);
      ctx.fillRect(x + halfW - 3, topY + 3, 3, bodyH);
      ctx.fillRect(x - 5, topY + 4, 1, bodyH - 1);
      ctx.fillRect(x + 4, topY + 4, 1, bodyH - 1);
      ctx.fillStyle = pal.woodLight;
      ctx.fillRect(x - halfW + 4, topY + 4, 4, bodyH - 2);

      // Arena-themed upper & lower decorative trim bands
      ctx.fillStyle = pal.trim;
      ctx.fillRect(x - halfW, topY + 4, halfW * 2, 3);
      ctx.fillRect(x - halfW, topY + bodyH - 1, halfW * 2, 3);

      // Crisp studs along the trim (byou tacks)
      ctx.fillStyle = pal.trimHi;
      for (const sx of [-10, -5, 0, 5, 10]) {
        ctx.fillRect(x + sx, topY + 5, 1, 1);
        ctx.fillRect(x + sx, topY + bodyH, 1, 1);
      }

      // Subtle glowing top rim aura (no shadowBlur!)
      ctx.save();
      ctx.globalAlpha = pulse;
      ctx.fillStyle = pal.rimGlow;
      ctx.fillRect(x - halfW - 1, topY - 2, halfW * 2 + 2, 3);
      ctx.restore();

      // Taut drumhead top surface
      this.drawOutlinedRect(ctx, x - halfW + 1, topY, (halfW - 1) * 2, 4, pal.head);
      ctx.fillStyle = pal.headShade;
      ctx.fillRect(x - halfW + 1, topY + 3, (halfW - 1) * 2, 1);
      // Crisp bright bounce-pad rim sheen across top
      ctx.fillStyle = '#ffffff';
      ctx.globalAlpha = 0.45 + pulse * 0.35;
      ctx.fillRect(x - halfW + 4, topY, (halfW - 4) * 2, 1);
      ctx.globalAlpha = 1;
      // Subtle center crest mark on drum skin
      ctx.fillStyle = pal.trim;
      ctx.fillRect(x - 2, topY + 1, 4, 2);
      if (drum.arenaId === 'stormy_rooftops') {
        ctx.fillStyle = 'rgba(186, 224, 255, 0.5)';
        ctx.fillRect(x - halfW + 2, topY + 4, 6, 1);
      }
    }
  }

  private drawSlimes(ctx: CanvasRenderingContext2D, slimes: SlimeEntity[]): void {
    for (const sl of slimes) {
      const x = Math.round(sl.x);
      const p = sl.emergeProgress;
      const palette =
        sl.colorVariant === 'cyan'
          ? { body: '#2bc4c9', light: '#7ef7fa', dark: '#146970', core: '#cfffff' }
          : sl.colorVariant === 'lime'
            ? { body: '#63d938', light: '#aaff75', dark: '#2c7519', core: '#e9ffd1' }
            : { body: '#36d687', light: '#7effc0', dark: '#177549', core: '#d4ffea' };

      // Ground ripple / emerging soil ring
      ctx.fillStyle = '#120a1c';
      ctx.fillRect(x - 15, FLOOR_Y - 1, 30, 3);
      ctx.fillStyle = palette.light;
      ctx.globalAlpha = 0.55;
      ctx.fillRect(x - Math.round(11 * p + 3), FLOOR_Y, Math.round(22 * p + 6), 1);
      ctx.globalAlpha = 1;

      if (p <= 0.05) continue;

      const wobble = Math.sin(sl.hopPhase) * 1.6;
      const squash = sl.squashAnim;
      const scaleX = 1 + squash * 0.45 + (sl.phase === 'active' ? -wobble * 0.05 : 0);
      const scaleY = Math.max(0.28, (p - squash * 0.42 + (sl.phase === 'active' ? wobble * 0.07 : 0)));

      ctx.save();
      ctx.translate(x, FLOOR_Y);
      ctx.scale(scaleX, scaleY);

      // Soft translucent glow beneath bounce dome
      const grad = ctx.createRadialGradient(0, -10, 2, 0, -10, 20);
      grad.addColorStop(0, `${palette.light}55`);
      grad.addColorStop(1, `${palette.body}00`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, -10, 20, 0, Math.PI * 2);
      ctx.fill();

      // Outlined plump slime dome silhouette
      this.drawOutlinedRect(ctx, -12, -8, 24, 8, palette.body);
      this.drawOutlinedRect(ctx, -10, -14, 20, 6, palette.body);
      this.drawOutlinedRect(ctx, -7, -18, 14, 4, palette.light);
      this.drawOutlinedRect(ctx, -4, -20, 8, 2, palette.light);

      // Shaded lower belly rim
      ctx.fillStyle = palette.dark;
      ctx.fillRect(-11, -3, 22, 3);
      // Glossy top-left jelly specular highlight
      ctx.fillStyle = palette.core;
      ctx.fillRect(-6, -16, 4, 2);
      ctx.fillRect(-8, -13, 2, 3);

      // Cute bouncing sprout leaf on top
      const leafTilt = Math.round(Math.sin(sl.hopPhase * 1.4) * 1);
      ctx.fillStyle = OUTLINE;
      ctx.fillRect(-1, -24, 2, 4);
      ctx.fillStyle = '#ffe169';
      ctx.fillRect(0 + leafTilt, -23, 3, 2);
      ctx.fillRect(-3 + leafTilt, -23, 2, 2);

      // Blinking cute pixel eyes & happy mouth
      const blinking = Math.sin(this.worldTime * 3.1 + sl.id * 2) > 0.94;
      ctx.fillStyle = OUTLINE;
      if (blinking) {
        ctx.fillRect(-5, -9, 3, 1);
        ctx.fillRect(2, -9, 3, 1);
      } else {
        ctx.fillRect(-5, -11, 2, 3);
        ctx.fillRect(3, -11, 2, 3);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(-5, -11, 1, 1);
        ctx.fillRect(3, -11, 1, 1);
      }
      ctx.fillStyle = '#120a1c';
      ctx.fillRect(-1, -7, 2, 1);

      ctx.restore();

      // Hovering upward jump-chevron indicator above active slime
      if (sl.phase === 'active' && p > 0.85) {
        const cy = Math.round(FLOOR_Y - 29 + Math.sin(this.worldTime * 10 + sl.id) * 2.5);
        ctx.fillStyle = OUTLINE;
        ctx.fillRect(x - 1, cy - 3, 3, 2);
        ctx.fillRect(x - 3, cy - 1, 7, 2);
        ctx.fillStyle = '#fff5a6';
        ctx.fillRect(x, cy - 2, 1, 1);
        ctx.fillRect(x - 2, cy - 1, 2, 1);
        ctx.fillRect(x + 1, cy - 1, 2, 1);
      }
    }
  }

  private drawRageFireZone(
    ctx: CanvasRenderingContext2D,
    f: FighterState,
    phase: 'windup' | 'active' | 'recovery',
  ): void {
    const zone = getSpecialZone(f, 'rage');
    const zx = Math.round(zone.x);
    const zy = Math.round(zone.y);
    const zw = Math.round(zone.w);
    const zh = Math.round(zone.h);
    const spec = ATTACK_SPECS.rage;

    ctx.save();
    if (phase === 'windup') {
      const prog = Math.min(1, f.attackTimer / spec.windup);
      const pulse = 0.55 + Math.sin(this.worldTime * 36) * 0.35;

      // Ground danger scorch bar filling toward eruption!
      ctx.fillStyle = `rgba(255, 62, 32, ${0.18 + prog * 0.24})`;
      ctx.fillRect(zx, zy, zw, zh);

      // Glowing warning border frame showing exact zone to dodge!
      ctx.strokeStyle = prog > 0.65 ? '#fff2a6' : '#ff4d4d';
      ctx.lineWidth = 2;
      ctx.globalAlpha = pulse;
      ctx.strokeRect(zx + 1, zy + 1, zw - 2, zh - 2);

      // Bright magma ground seam charging up!
      ctx.globalAlpha = 0.95;
      ctx.fillStyle = '#ff3824';
      ctx.fillRect(zx, zy + zh - 6, zw, 6);
      ctx.fillStyle = '#ffd24d';
      const fillW = Math.round(zw * prog);
      ctx.fillRect(zx + Math.round((zw - fillW) / 2), zy + zh - 4, fillW, 4);

      // Rising warning flame pips inside the zone
      for (let i = 0; i < 9; i++) {
        const px = zx + 8 + ((i * 15) % (zw - 14));
        const py = zy + zh - 8 - Math.round(((this.worldTime * 90 + i * 21) % (zh - 14)));
        ctx.fillStyle = i % 2 === 0 ? '#ffe169' : '#ff5e3a';
        ctx.fillRect(px, py, 2, 4);
      }

      // Crisp telegraph warning word above zone
      ctx.textAlign = 'center';
      ctx.font = 'bold 9px "Silkscreen", monospace';
      this.drawOutlinedPixelText(ctx, 'DODGE FIRE!', zx + zw / 2, Math.max(24, zy - 6), '#ffe875', '#120a1c');
    } else if (phase === 'active') {
      const aProg = (f.attackTimer - spec.windup) / spec.active;
      const flicker = Math.sin(this.worldTime * 55);

      // Faint translucent fiery ground-glow ellipse beneath active Fire Art
      ctx.save();
      ctx.globalAlpha = 0.24 * (1 - aProg * 0.45);
      ctx.fillStyle = '#ff6e28';
      ctx.beginPath();
      ctx.ellipse(zx + zw / 2, zy + zh + 2, zw * 0.56, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 0.18 * (1 - aProg * 0.45);
      ctx.fillStyle = '#ffe566';
      ctx.beginPath();
      ctx.ellipse(zx + zw / 2, zy + zh + 2, zw * 0.36, 4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Blazing full-column inferno glow!
      const grad = ctx.createLinearGradient(0, zy + zh, 0, zy);
      grad.addColorStop(0, 'rgba(255, 248, 175, 0.95)');
      grad.addColorStop(0.28, 'rgba(255, 132, 32, 0.92)');
      grad.addColorStop(0.75, 'rgba(218, 32, 42, 0.8)');
      grad.addColorStop(1, 'rgba(255, 80, 20, 0.08)');
      ctx.fillStyle = grad;
      ctx.fillRect(zx, zy, zw, zh);

      // Dramatic multi-layered rising pixel flame pillars across entire fire zone
      const cols = Math.floor(zw / 8);
      for (let c = 0; c < cols; c++) {
        const cx = zx + c * 8;
        const hSeed = Math.sin(this.worldTime * 34 + c * 1.9);
        const colH = Math.round(zh * (0.68 + 0.3 * Math.abs(hSeed)) * (1 - aProg * 0.2));
        // Outer crimson tongue
        ctx.fillStyle = c % 2 === 0 ? '#e62e3d' : '#ff5a1f';
        ctx.fillRect(cx, zy + zh - colH, 8, colH);
        // Mid orange tongue
        const midH = Math.round(colH * 0.72);
        ctx.fillStyle = '#ff9d2e';
        ctx.fillRect(cx + 1, zy + zh - midH, 6, midH);
        // White-gold inferno core
        const coreH = Math.round(colH * 0.42);
        ctx.fillStyle = '#fff5b0';
        ctx.fillRect(cx + 2, zy + zh - coreH, 4, coreH);
      }

      // Blazing white-hot crescent dragon-slash sweeping across the fire
      ctx.fillStyle = '#ffffff';
      ctx.globalAlpha = 0.88 - aProg * 0.4;
      const beamY = zy + zh - 32 + Math.round(flicker * 4);
      ctx.fillRect(zx + 4, beamY, zw - 8, 6);
      ctx.fillStyle = '#ffe566';
      ctx.fillRect(zx, beamY - 4, zw, 4);
      ctx.fillRect(zx, beamY + 6, zw, 4);

      // Ground magma eruption strip
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#fff9d6';
      ctx.fillRect(zx - 4, zy + zh - 5, zw + 8, 5);
    } else {
      // Cooling embers & scorched ground smoke
      const rProg = Math.min(1, (f.attackTimer - spec.windup - spec.active) / spec.recovery);
      ctx.globalAlpha = Math.max(0, 0.75 * (1 - rProg));
      ctx.fillStyle = '#3d161b';
      ctx.fillRect(zx, zy + zh - 5, zw, 5);
      for (let i = 0; i < 10; i++) {
        const px = zx + 6 + i * 13;
        const py = zy + zh - 10 - Math.round(rProg * 46 + (i % 3) * 12);
        ctx.fillStyle = i % 2 === 0 ? '#ffae42' : '#ff4d4d';
        ctx.fillRect(px, py, 2, 2);
      }
    }
    ctx.restore();
  }

  private drawWaterWaveZone(
    ctx: CanvasRenderingContext2D,
    f: FighterState,
    phase: 'windup' | 'active' | 'recovery',
  ): void {
    const zone = getSpecialZone(f, 'waterArt');
    const zx = Math.round(zone.x);
    const zy = Math.round(zone.y);
    const zw = Math.round(zone.w);
    const zh = Math.round(zone.h);
    const spec = ATTACK_SPECS.waterArt;
    const dir = f.facing;

    ctx.save();
    if (phase === 'windup') {
      const prog = Math.min(1, f.attackTimer / spec.windup);
      const pulse = 0.55 + Math.sin(this.worldTime * 32) * 0.32;

      // Shimmering aqua danger zone showing exact area to dodge!
      ctx.fillStyle = `rgba(22, 148, 255, ${0.18 + prog * 0.25})`;
      ctx.fillRect(zx, zy, zw, zh);

      // Pulsing cyan border frame
      ctx.strokeStyle = prog > 0.65 ? '#e0fbff' : '#33c3ff';
      ctx.lineWidth = 2;
      ctx.globalAlpha = pulse;
      ctx.strokeRect(zx + 1, zy + 1, zw - 2, zh - 2);

      // Churning floor tide meter charging toward tsunami eruption
      ctx.globalAlpha = 0.95;
      ctx.fillStyle = '#0e58b8';
      ctx.fillRect(zx, zy + zh - 6, zw, 6);
      ctx.fillStyle = '#7eeeff';
      const fillW = Math.round(zw * prog);
      ctx.fillRect(zx + Math.round((zw - fillW) / 2), zy + zh - 4, fillW, 4);

      // Rising bubbles & swirling mist pips inside zone
      for (let i = 0; i < 11; i++) {
        const px = zx + 8 + ((i * 13) % (zw - 14));
        const py = zy + zh - 8 - Math.round(((this.worldTime * 82 + i * 19) % (zh - 14)));
        ctx.fillStyle = i % 2 === 0 ? '#e0fbff' : '#33c3ff';
        ctx.fillRect(px, py, i % 3 === 0 ? 3 : 2, 2);
      }

      // Crisp telegraph warning text above wave zone
      ctx.textAlign = 'center';
      ctx.font = 'bold 9px "Silkscreen", monospace';
      this.drawOutlinedPixelText(ctx, 'DODGE WAVE!', zx + zw / 2, Math.max(24, zy - 6), '#9ef3ff', '#061326');
    } else if (phase === 'active') {
      const aProg = Math.min(1, (f.attackTimer - spec.windup) / spec.active);
      const rollShift = Math.round(aProg * 18) * dir;

      // Faint translucent aqua ground-glow ellipse beneath active Water Art
      ctx.save();
      ctx.globalAlpha = 0.24 * (1 - aProg * 0.45);
      ctx.fillStyle = '#2dc4ff';
      ctx.beginPath();
      ctx.ellipse(zx + zw / 2, zy + zh + 2, zw * 0.58, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 0.16 * (1 - aProg * 0.45);
      ctx.fillStyle = '#cfffff';
      ctx.beginPath();
      ctx.ellipse(zx + zw / 2, zy + zh + 2, zw * 0.36, 4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Full-zone deep ocean surge gradient backdrop
      const grad = ctx.createLinearGradient(0, zy + zh, 0, zy);
      grad.addColorStop(0, 'rgba(10, 74, 178, 0.95)');
      grad.addColorStop(0.45, 'rgba(28, 168, 255, 0.9)');
      grad.addColorStop(0.85, 'rgba(160, 240, 255, 0.72)');
      grad.addColorStop(1, 'rgba(255, 255, 255, 0.12)');
      ctx.fillStyle = grad;
      ctx.fillRect(zx, zy + 4, zw, zh - 4);

      // Dramatic multi-layered rising hydro-geyser spouts across the zone
      const cols = Math.floor(zw / 8);
      for (let c = 0; c < cols; c++) {
        const cx = zx + c * 8;
        const rel = dir === 1 ? c / Math.max(1, cols - 1) : 1 - c / Math.max(1, cols - 1);
        const crestCurve = 0.65 + 0.35 * Math.sin(rel * Math.PI + aProg * 1.4);
        const ripple = Math.sin(this.worldTime * 36 + c * 1.5);
        const colH = Math.round(zh * crestCurve * (0.86 + 0.14 * ripple) * (1 - aProg * 0.16));
        const topY = zy + zh - colH;

        // Deep cobalt body
        ctx.fillStyle = c % 2 === 0 ? '#0f52ba' : '#1675e0';
        ctx.fillRect(cx, topY, 8, colH);
        // Bright aqua inner rush
        const innerH = Math.round(colH * 0.78);
        ctx.fillStyle = '#2dc4ff';
        ctx.fillRect(cx + 1, zy + zh - innerH, 6, innerH);
        // Crisp white foam whitecaps along the crest!
        ctx.fillStyle = '#cfffff';
        ctx.fillRect(cx, topY, 8, 5);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(cx + 1, topY - 2, 6, 3);
      }

      // Sweeping high-pressure curling tidal crest ribbon!
      ctx.fillStyle = '#ffffff';
      ctx.globalAlpha = 0.92 - aProg * 0.35;
      const bandY = zy + zh - 36 + Math.round(Math.sin(this.worldTime * 42) * 3);
      ctx.fillRect(zx + 2, bandY, zw - 4, 6);
      ctx.fillStyle = '#8ef0ff';
      ctx.fillRect(zx, bandY - 4, zw, 4);
      ctx.fillRect(zx, bandY + 6, zw, 3);

      // Spraying pixel seafoam droplets leaping over the wave crest
      ctx.globalAlpha = 0.95;
      for (let i = 0; i < 14; i++) {
        const px = zx + ((i * 17 + Math.abs(rollShift) * 2) % Math.max(12, zw - 6));
        const py =
          zy +
          Math.max(
            0,
            Math.round(Math.sin(this.worldTime * 22 + i * 1.3) * 14 + 10 - aProg * 12),
          );
        ctx.fillStyle = i % 2 === 0 ? '#ffffff' : '#8ef0ff';
        ctx.fillRect(px, py, 3, 2);
      }

      // Churning floor foam base strip
      ctx.fillStyle = '#e8fbff';
      ctx.fillRect(zx - 4, zy + zh - 5, zw + 8, 5);
    } else {
      // Receding blue puddle & falling water mist droplets
      const rProg = Math.min(1, (f.attackTimer - spec.windup - spec.active) / spec.recovery);
      ctx.globalAlpha = Math.max(0, 0.78 * (1 - rProg));
      ctx.fillStyle = '#1b8fff';
      ctx.fillRect(zx, zy + zh - 5, zw, 5);
      ctx.fillStyle = '#cfffff';
      ctx.fillRect(zx + 6, zy + zh - 6, zw - 12, 2);
      for (let i = 0; i < 12; i++) {
        const px = zx + 6 + i * 12;
        const py = zy + zh - 14 - Math.round((1 - rProg) * 34 - (i % 3) * 10);
        ctx.fillStyle = i % 2 === 0 ? '#e8fbff' : '#38c7ff';
        ctx.fillRect(px, py, 2, 3);
      }
    }
    ctx.restore();
  }

  private drawCrimsonBossFX(
    ctx: CanvasRenderingContext2D,
    boss: FighterState,
    match: MatchState,
  ): void {
    const bs = match.crimsonBoss;
    if (!bs || boss.hp <= 0 || boss.pose === 'ko') return;
    ctx.save();

    if (bs.pattern === 'dashTelegraph') {
      // Bright red telegraph flash lane & directional chevron for Dash-Slash
      const dir = boss.facing;
      const pulse = 0.55 + 0.45 * Math.sin(this.worldTime * 36);
      const laneLen = 178;
      const startX = Math.round(boss.x + dir * 16);
      const laneY = Math.round(boss.y - 30);

      ctx.globalAlpha = 0.3 + pulse * 0.25;
      ctx.fillStyle = '#ff2a2a';
      ctx.fillRect(dir === 1 ? startX : startX - laneLen, laneY - 12, laneLen, 24);

      ctx.globalAlpha = 0.9;
      ctx.fillStyle = '#ffd85c';
      for (let d = 0; d < laneLen - 12; d += 18) {
        ctx.fillRect(startX + dir * d, laneY - 1, 10, 3);
      }
      // Warning glint star at blade tip
      ctx.fillStyle = '#fff5c2';
      const gx = Math.round(boss.x - dir * 10);
      const gy = Math.round(boss.y - 52);
      ctx.fillRect(gx - 10, gy - 1, 21, 3);
      ctx.fillRect(gx - 1, gy - 10, 3, 21);
      ctx.fillStyle = '#ff2d2d';
      ctx.fillRect(gx - 3, gy - 3, 7, 7);
    } else if (bs.pattern === 'leapPause') {
      // Midair golden warning star glint + floor landing target
      const pulse = 0.5 + 0.5 * Math.sin(this.worldTime * 34);
      const gx = Math.round(boss.x);
      const gy = Math.round(boss.y - 72);
      ctx.globalAlpha = 0.85 + pulse * 0.15;
      ctx.fillStyle = '#ff3b30';
      ctx.fillRect(gx - 12, gy - 2, 25, 5);
      ctx.fillRect(gx - 2, gy - 12, 5, 25);
      ctx.fillStyle = '#fff6b8';
      ctx.fillRect(gx - 8, gy - 1, 17, 3);
      ctx.fillRect(gx - 1, gy - 8, 3, 17);

      // Vertical danger line & target zone on floor
      const tx = Math.round(bs.targetX);
      ctx.globalAlpha = 0.35 + pulse * 0.3;
      ctx.fillStyle = '#ff4433';
      for (let y = Math.round(boss.y); y < FLOOR_Y - 2; y += 10) {
        ctx.fillRect(tx - 1, y, 3, 5);
      }
      ctx.globalAlpha = 0.55 + pulse * 0.35;
      ctx.fillStyle = '#ffd85c';
      ctx.fillRect(tx - 32, FLOOR_Y - 3, 64, 3);
      ctx.fillStyle = '#ff2d2d';
      ctx.fillRect(tx - 22, FLOOR_Y - 5, 44, 2);
    } else if (bs.pattern === 'slamRecover' && bs.timer > 0.22) {
      // Clear amber "OPEN!" punish window indicator
      const pulse = 0.55 + 0.45 * Math.sin(this.worldTime * 16);
      ctx.globalAlpha = 0.55 + pulse * 0.35;
      ctx.font = 'bold 8px "Press Start 2P", monospace';
      ctx.textAlign = 'center';
      this.drawOutlinedPixelText(ctx, 'OPEN!', Math.round(boss.x), Math.round(boss.y - 69), '#ffe27a', '#120816');
    }

    // Expanding crimson-gold floor shockwave after Leaping Slam
    if (bs.shockwaveTimer > 0) {
      const prog = 1 - bs.shockwaveTimer / 0.34;
      const dist = Math.round(18 + prog * 80);
      const waveH = Math.round(Math.max(5, (1 - prog * 0.52) * 32));
      const alpha = Math.max(0.15, 1 - prog * 0.85);
      ctx.globalAlpha = alpha;
      for (const side of [-1, 1] as const) {
        const wx = Math.round(bs.shockwaveX + side * dist);
        ctx.fillStyle = '#ff2d2d';
        ctx.fillRect(wx - 9, FLOOR_Y - waveH, 18, waveH);
        ctx.fillStyle = '#ffd85c';
        ctx.fillRect(wx - 5, FLOOR_Y - Math.round(waveH * 0.72), 10, Math.round(waveH * 0.72));
        ctx.fillStyle = '#fff9d6';
        ctx.fillRect(wx - 2, FLOOR_Y - Math.round(waveH * 0.42), 4, Math.round(waveH * 0.42));
      }
      ctx.fillStyle = '#ff6e38';
      ctx.fillRect(Math.round(bs.shockwaveX - dist), FLOOR_Y - 3, dist * 2, 3);
    }

    ctx.restore();
  }

  private drawShadowShogunBoss(
    ctx: CanvasRenderingContext2D,
    f: FighterState,
    match: MatchState,
  ): void {
    const P = SHADOW_SHOGUN_PAL;
    const sb = match.shadowBoss;
    const flash = f.flashTimer > 0 && Math.floor(f.flashTimer * 32) % 2 === 0;
    const t = f.animTime;
    const isKO = f.pose === 'ko';
    const isRecover = sb?.pattern === 'moonRecover' && f.hurtTimer <= 0;
    const isCharge = sb?.pattern === 'moonCharge' || sb?.pattern === 'moonTelegraph';
    const isFire = sb?.pattern === 'moonFire';
    const isParry = sb?.pattern === 'parryStance';
    const isRun = f.pose === 'run';
    const isJump = f.pose === 'jump' || f.pose === 'doubleJump' || f.pose === 'fall';
    const isAttack = f.pose === 'attack' && !isFire;
    const capeAlpha = isRecover ? 0.34 : isCharge || isFire ? 0.96 : 0.8;
    const bob = isKO ? 0 : isRun ? Math.abs(Math.sin(t * 14)) * 2 : isCharge ? 0 : Math.sin(this.worldTime * 4) * 1;
    const legStride = isRun ? Math.sin(t * 15) * 5 : isCharge || isFire ? 4 : isRecover ? 2 : 0;

    ctx.save();
    ctx.translate(Math.round(f.x), Math.round(f.y));

    const allowBossKoSprite = isKO && getLoadedShadowShogunAirHurtStrip() !== null;
    if ((!isKO || allowBossKoSprite) && getLoadedSpriteSheet('shadow_shogun')) {
      ctx.save();
      ctx.scale(f.facing * f.squashX, f.squashY);
      const drewBoss = this.drawFighterSprite(ctx, f, match, 'shadow_shogun', flash, true);
      if (drewBoss) {
        if (f.stunTimer > 0) {
          for (let i = 0; i < 3; i++) {
            const a = f.animTime * 8 + (i * Math.PI * 2) / 3;
            const sx = Math.round(Math.cos(a) * 14);
            const sy = Math.round(-98 + Math.sin(a) * 3.5);
            ctx.fillStyle = OUTLINE;
            ctx.fillRect(sx - 1, sy - 1, 5, 5);
            ctx.fillStyle = '#ffe169';
            ctx.fillRect(sx, sy, 3, 3);
          }
        }
        ctx.restore();
        ctx.restore();
        return;
      }
      ctx.restore();
    }

    // Massive 2x towering boss scale anchored cleanly at the feet
    ctx.scale(f.facing * f.squashX * 2.0, f.squashY * 2.0);

    if (isKO) {
      ctx.fillStyle = P.armorDark;
      ctx.fillRect(-20, -10, 32, 9);
      ctx.fillStyle = P.armor;
      ctx.fillRect(-16, -12, 22, 7);
      ctx.fillStyle = P.horn;
      ctx.fillRect(-22, -16, 4, 6);
      ctx.fillStyle = P.blade;
      ctx.fillRect(-6, -4, 30, 3);
      ctx.restore();
      return;
    }

    // Flowing violet-cyan energy cape & lightning wisps behind armor
    ctx.save();
    ctx.globalAlpha = capeAlpha;
    const wave1 = Math.round(Math.sin(this.worldTime * (isCharge ? 18 : 9)) * 3);
    const wave2 = Math.round(Math.cos(this.worldTime * (isCharge ? 15 : 7) + 1) * 4);
    ctx.fillStyle = P.cape;
    ctx.fillRect(-10, -32 + bob, 9, 18);
    ctx.fillRect(-18, -28 + bob + Math.round(wave1 * 0.4), 11, 14);
    ctx.fillRect(-24, -22 + bob + wave1, 9, 9);
    ctx.fillRect(-28, -16 + bob + wave2, 7, 5);
    // Bright energy rim & floating wisps
    ctx.fillStyle = P.capeBright;
    ctx.fillRect(-20, -29 + bob + Math.round(wave1 * 0.4), 10, 3);
    ctx.fillRect(-26, -23 + bob + wave1, 8, 2);
    ctx.fillStyle = P.capeCyan;
    ctx.fillRect(-29, -15 + bob + wave2, 5, 2);
    ctx.fillRect(-22 + (Math.floor(this.worldTime * 14) % 4), -26 + bob + wave1, 3, 2);
    ctx.fillRect(-14, -12 + bob - Math.round(wave2 * 0.5), 4, 2);
    // Subtle dark-violet energy lightning crackles when charging or in Phase 2
    if (isCharge || isFire || f.hp <= f.maxHp * 0.5) {
      ctx.fillStyle = Math.floor(this.worldTime * 18) % 2 === 0 ? P.capeCyan : P.capeBright;
      ctx.fillRect(-16 + wave1, -34 + bob, 2, 5);
      ctx.fillRect(-21, -24 + bob - wave1, 5, 1);
      ctx.fillRect(-27, -19 + bob + wave2, 3, 2);
    }
    ctx.restore();

    // Scabbard (saya) angled across left hip
    ctx.fillStyle = P.armorDark;
    ctx.fillRect(-15, -14 + bob, 14, 3);
    ctx.fillStyle = P.trim;
    ctx.fillRect(-16, -15 + bob, 3, 4);

    // Armored greaves & wide samurai stance legs
    ctx.fillStyle = flash ? '#fff6ff' : P.armorDark;
    ctx.fillRect(Math.round(-7 - legStride), -13 + (isJump ? -2 : 0), 6, 13);
    ctx.fillRect(Math.round(2 + legStride), -13 + (isJump ? -1 : 0), 6, 13);
    ctx.fillStyle = flash ? '#fff6ff' : P.armor;
    ctx.fillRect(Math.round(-6 - legStride), -11 + (isJump ? -2 : 0), 4, 7);
    ctx.fillRect(Math.round(3 + legStride), -11 + (isJump ? -1 : 0), 4, 7);
    ctx.fillStyle = P.trim;
    ctx.fillRect(Math.round(-6 - legStride), -6 + (isJump ? -2 : 0), 4, 2);
    ctx.fillRect(Math.round(3 + legStride), -6 + (isJump ? -1 : 0), 4, 2);

    // Tassets / kusazuri skirt plates
    const lean = isRecover ? 4 : isAttack ? 2 : 0;
    ctx.fillStyle = flash ? '#fff6ff' : P.armorDark;
    ctx.fillRect(-9 + lean, -19 + bob, 18, 7);
    ctx.fillStyle = flash ? '#fff6ff' : P.armor;
    ctx.fillRect(-8 + lean, -18 + bob, 5, 6);
    ctx.fillRect(-2 + lean, -18 + bob, 4, 6);
    ctx.fillRect(3 + lean, -18 + bob, 5, 6);

    // Bulky bare-chested bodybuilder upper body (NO upper-body armor/clothes!)
    const skinOutline = flash ? '#fff6ff' : '#3a2229';
    const skinShade = flash ? '#fff6ff' : '#734b4d';
    const skinBase = flash ? '#fff6ff' : '#a8786d';
    const skinLight = flash ? '#fff6ff' : '#d1a493';
    const skinRim = isCharge || isFire ? P.horn : '#84d8f2';

    // Wide trapezius muscles connecting thick shoulders to kabuto
    ctx.fillStyle = skinOutline;
    ctx.fillRect(-9 + lean, -35 + bob, 18, 5);
    ctx.fillStyle = skinBase;
    ctx.fillRect(-8 + lean, -34 + bob, 16, 4);
    ctx.fillStyle = skinLight;
    ctx.fillRect(-5 + lean, -34 + bob, 10, 2);

    // Massive V-taper torso outline
    ctx.fillStyle = skinOutline;
    ctx.fillRect(-11 + lean, -32 + bob, 22, 9);
    ctx.fillRect(-9 + lean, -24 + bob, 18, 5);

    // Sculpted broad pectorals (chest muscles)
    ctx.fillStyle = skinBase;
    ctx.fillRect(-10 + lean, -31 + bob, 20, 7);
    ctx.fillStyle = skinLight;
    ctx.fillRect(-9 + lean, -30 + bob, 8, 4);
    ctx.fillRect(1 + lean, -30 + bob, 8, 4);
    // Deep pectoral center & underside shadow creases
    ctx.fillStyle = skinShade;
    ctx.fillRect(-1 + lean, -30 + bob, 2, 10);
    ctx.fillRect(-9 + lean, -26 + bob, 8, 2);
    ctx.fillRect(1 + lean, -26 + bob, 8, 2);
    // Subtle cyan moonlight rim glint along top chest
    if (!flash && !isRecover) {
      ctx.fillStyle = skinRim;
      ctx.fillRect(-9 + lean, -31 + bob, 6, 1);
      ctx.fillRect(3 + lean, -31 + bob, 6, 1);
    }

    // Defined 6-pack abs & obliques tapering down into the samurai sash
    ctx.fillStyle = skinBase;
    ctx.fillRect(-8 + lean, -24 + bob, 16, 5);
    ctx.fillStyle = skinLight;
    ctx.fillRect(-4 + lean, -24 + bob, 3, 2);
    ctx.fillRect(1 + lean, -24 + bob, 3, 2);
    ctx.fillRect(-4 + lean, -21 + bob, 3, 1);
    ctx.fillRect(1 + lean, -21 + bob, 3, 1);
    ctx.fillStyle = skinShade;
    ctx.fillRect(-8 + lean, -24 + bob, 2, 4);
    ctx.fillRect(6 + lean, -24 + bob, 2, 4);
    ctx.fillRect(-5 + lean, -22 + bob, 10, 1);

    // Bulky bare muscular shoulders (deltoids) & thick biceps (NO shoulder armor!)
    const backArmUp = isCharge ? -4 : 0;
    const frontArmLift = isFire ? -2 : isParry ? -3 : 0;
    // Rear shoulder & bicep
    ctx.fillStyle = skinOutline;
    ctx.fillRect(-16 + lean, -33 + bob + backArmUp, 7, 11);
    ctx.fillStyle = skinShade;
    ctx.fillRect(-15 + lean, -32 + bob + backArmUp, 5, 9);
    ctx.fillStyle = skinBase;
    ctx.fillRect(-15 + lean, -32 + bob + backArmUp, 4, 5);
    ctx.fillStyle = skinLight;
    ctx.fillRect(-14 + lean, -31 + bob + backArmUp, 2, 3);
    // Front shoulder & bulging bicep
    ctx.fillStyle = skinOutline;
    ctx.fillRect(9 + lean, -33 + bob + frontArmLift, 7, 11);
    ctx.fillStyle = skinBase;
    ctx.fillRect(10 + lean, -32 + bob + frontArmLift, 5, 9);
    ctx.fillStyle = skinLight;
    ctx.fillRect(11 + lean, -31 + bob + frontArmLift, 3, 4);
    ctx.fillStyle = skinShade;
    ctx.fillRect(10 + lean, -27 + bob + frontArmLift, 5, 2);
    // Subtle dark wrist wraps
    ctx.fillStyle = P.armorDark;
    ctx.fillRect(-15 + lean, -24 + bob + backArmUp, 5, 2);
    ctx.fillRect(10 + lean, -24 + bob + frontArmLift, 5, 2);

    // Subtle Phase 2 / Moonbeam cyan-violet energy veins pulsing across his muscular chest
    if ((isCharge || isFire || f.hp <= f.maxHp * 0.5) && !isRecover) {
      ctx.fillStyle = Math.floor(this.worldTime * 16) % 2 === 0 ? P.eye : P.capeBright;
      ctx.fillRect(-7 + lean, -29 + bob, 2, 1);
      ctx.fillRect(-6 + lean, -28 + bob, 1, 2);
      ctx.fillRect(5 + lean, -29 + bob, 2, 1);
      ctx.fillRect(5 + lean, -28 + bob, 1, 2);
    }

    // Blue-violet sash / obi knot (kept same below bare muscular waist!)
    ctx.fillStyle = P.sash;
    ctx.fillRect(-9 + lean, -20 + bob, 18, 3);
    ctx.fillStyle = P.sashLight;
    ctx.fillRect(-2 + lean, -21 + bob, 4, 4);
    ctx.fillRect(-4 + lean, -17 + bob, 2, 4);

    // Helmeted head, menpo mask & glowing cyan eyes
    const hx = lean;
    const hy = Math.round(-41 + bob + (isRecover ? 3 : 0));
    // Kabuto neck guard (shikoro)
    ctx.fillStyle = flash ? '#fff6ff' : P.armorDark;
    ctx.fillRect(-9 + hx, hy + 5, 18, 6);
    ctx.fillStyle = P.armor;
    ctx.fillRect(-8 + hx, hy + 6, 16, 4);
    // Dome & face shadow
    ctx.fillStyle = flash ? '#fff6ff' : P.armorDark;
    ctx.fillRect(-7 + hx, hy, 14, 10);
    ctx.fillStyle = flash ? '#fff6ff' : P.armor;
    ctx.fillRect(-6 + hx, hy + 1, 12, 4);
    ctx.fillStyle = P.armorLight;
    ctx.fillRect(-4 + hx, hy + 1, 8, 2);
    // Menpo samurai jaw mask
    ctx.fillStyle = P.armor;
    ctx.fillRect(-5 + hx, hy + 7, 10, 4);
    ctx.fillStyle = P.trim;
    ctx.fillRect(-4 + hx, hy + 9, 8, 1);
    // Piercing glowing cyan eyes (dim slightly in punish window)
    ctx.fillStyle = isRecover ? '#3c7a91' : P.eye;
    ctx.fillRect(-4 + hx, hy + 5, 3, 2);
    ctx.fillRect(1 + hx, hy + 5, 3, 2);
    if (!isRecover) {
      ctx.fillStyle = P.hornCore;
      ctx.fillRect(-3 + hx, hy + 5, 1, 1);
      ctx.fillRect(2 + hx, hy + 5, 1, 1);
    }
    // Glowing cyan crescent kabuto horns (kuwagata)
    ctx.fillStyle = isRecover ? '#437994' : P.horn;
    ctx.fillRect(-2 + hx, hy - 2, 4, 3);
    ctx.fillRect(-8 + hx, hy - 6, 3, 6);
    ctx.fillRect(-10 + hx, hy - 9, 3, 4);
    ctx.fillRect(-6 + hx, hy - 3, 4, 2);
    ctx.fillRect(5 + hx, hy - 6, 3, 6);
    ctx.fillRect(7 + hx, hy - 9, 3, 4);
    ctx.fillRect(2 + hx, hy - 3, 4, 2);
    ctx.fillStyle = P.hornCore;
    ctx.fillRect(-9 + hx, hy - 8, 1, 3);
    ctx.fillRect(8 + hx, hy - 8, 1, 3);
    ctx.fillRect(-1 + hx, hy - 2, 2, 2);

    // Bright silver-cyan katana posed per combat/boss state!
    ctx.save();
    if (isCharge) {
      // Iconic Moonbeam charge pose: katana raised straight skyward pulling moonlight down!
      ctx.fillStyle = P.armor;
      ctx.fillRect(-11, -40 + bob, 4, 12);
      ctx.fillStyle = P.horn;
      ctx.fillRect(-12, -41 + bob, 6, 2);
      // Blade gleaming straight up into the pillar of moonlight
      ctx.fillStyle = P.bladeEdge;
      ctx.fillRect(-11, -76 + bob, 4, 35);
      ctx.fillStyle = P.blade;
      ctx.fillRect(-10, -76 + bob, 2, 35);
      ctx.fillStyle = P.bladeHot;
      ctx.fillRect(-9, -76 + bob, 1, 35);
    } else if (isFire) {
      // Level horizontal Moonbeam release slash stance!
      ctx.fillStyle = P.armor;
      ctx.fillRect(6, -26 + bob, 8, 4);
      ctx.fillStyle = P.horn;
      ctx.fillRect(14, -29 + bob, 2, 10);
      ctx.fillStyle = P.bladeEdge;
      ctx.fillRect(16, -26 + bob, 28, 4);
      ctx.fillStyle = P.bladeHot;
      ctx.fillRect(16, -25 + bob, 28, 2);
    } else if (isParry) {
      // High shimmer parry guard
      ctx.fillStyle = P.armor;
      ctx.fillRect(5, -28 + bob, 4, 10);
      ctx.fillStyle = P.horn;
      ctx.fillRect(4, -30 + bob, 6, 2);
      ctx.fillStyle = P.bladeEdge;
      ctx.fillRect(5, -52 + bob, 4, 22);
      ctx.fillStyle = P.bladeHot;
      ctx.fillRect(6, -52 + bob, 2, 22);
    } else if (isAttack) {
      // Swift forward silver-cyan slash
      ctx.fillStyle = P.armor;
      ctx.fillRect(8, -26 + bob, 6, 4);
      ctx.fillStyle = P.horn;
      ctx.fillRect(12, -29 + bob, 3, 9);
      ctx.fillStyle = P.bladeEdge;
      ctx.fillRect(14, -27 + bob, 32, 4);
      ctx.fillStyle = P.blade;
      ctx.fillRect(14, -26 + bob, 30, 2);
      ctx.fillStyle = P.bladeHot;
      ctx.fillRect(16, -26 + bob, 28, 1);
    } else if (isRecover) {
      // Lowered exhausted blade tip resting on the ground
      ctx.fillStyle = P.armor;
      ctx.fillRect(6 + lean, -16 + bob, 4, 8);
      ctx.fillStyle = P.blade;
      ctx.fillRect(10 + lean, -12 + bob, 20, 3);
      ctx.fillStyle = P.bladeEdge;
      ctx.fillRect(10 + lean, -10 + bob, 20, 1);
    } else {
      // Sleek resting diagonal samurai blade ready stance
      ctx.fillStyle = P.armor;
      ctx.fillRect(6, -24 + bob, 5, 4);
      ctx.fillStyle = P.horn;
      ctx.fillRect(9, -27 + bob, 2, 9);
      ctx.translate(11, -24 + bob);
      ctx.rotate(-0.48);
      ctx.fillStyle = P.bladeEdge;
      ctx.fillRect(0, -2, 28, 3);
      ctx.fillStyle = P.blade;
      ctx.fillRect(0, -1, 26, 2);
      ctx.fillStyle = P.bladeHot;
      ctx.fillRect(2, -1, 24, 1);
    }
    ctx.restore();

    ctx.restore();
  }

  private drawShadowShogunFX(
    ctx: CanvasRenderingContext2D,
    boss: FighterState,
    match: MatchState,
  ): void {
    const sb = match.shadowBoss;
    if (!sb || boss.hp <= 0 || boss.pose === 'ko') return;
    ctx.save();

    if (sb.pattern === 'parryStance') {
      // Crisp cyan-violet parry shimmer arc
      const pulse = 0.6 + 0.4 * Math.sin(this.worldTime * 36);
      const px = Math.round(boss.x + boss.facing * 12);
      const py = Math.round(boss.y - 30);
      ctx.globalAlpha = 0.72 * pulse;
      ctx.strokeStyle = '#6cf2ff';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(px, py, 20, -1.1, 1.1);
      ctx.stroke();
      ctx.fillStyle = '#e6fdff';
      ctx.fillRect(px - 2, py - 14, 4, 28);
      ctx.fillRect(px - 10, py - 2, 20, 4);
    } else if (sb.pattern === 'moonCharge') {
      // Iconic vertical pillar of cyan-violet moonlight pulled straight down from the moon!
      const prog = Math.max(0, Math.min(1, 1 - sb.timer / 1.5));
      const pulse = 0.65 + 0.35 * Math.sin(this.worldTime * 28);
      const bx = Math.round(boss.x);
      const baseY = Math.round(boss.y);
      const topY = 0;
      const outerW = Math.round(28 + prog * 28 + pulse * 6);
      const midW = Math.round(14 + prog * 18 + pulse * 4);
      const coreW = Math.round(6 + prog * 10 + pulse * 2);

      // Outer violet moonlight wash
      ctx.globalAlpha = 0.22 + prog * 0.2;
      ctx.fillStyle = '#8b5cf6';
      ctx.fillRect(bx - Math.round(outerW / 2), topY, outerW, baseY - topY);

      // Cyan-violet mid shaft
      ctx.globalAlpha = 0.42 + prog * 0.26;
      ctx.fillStyle = '#66b8ff';
      ctx.fillRect(bx - Math.round(midW / 2), topY, midW, baseY - topY);

      // Blinding pulsing white core
      ctx.globalAlpha = 0.78 + pulse * 0.22;
      ctx.fillStyle = '#f2fcff';
      ctx.fillRect(bx - Math.round(coreW / 2), topY, coreW, baseY - topY);

      // Spiraling violet-cyan energy ribbons & lightning arcs curling down the pillar
      for (let i = 0; i < 10; i++) {
        const yPos = baseY - ((this.worldTime * 160 + i * 34) % (baseY - 40));
        const swirl = Math.round(Math.sin(this.worldTime * 14 + i * 1.15) * (16 + prog * 14));
        ctx.fillStyle = i % 2 === 0 ? '#a469ff' : '#6cf2ff';
        ctx.globalAlpha = 0.85;
        ctx.fillRect(bx + swirl - 2, Math.round(yPos), 4, 12);
        ctx.fillStyle = '#f5fdff';
        ctx.fillRect(bx + swirl - 1, Math.round(yPos) + 3, 2, 5);
      }

      // Faint ground-glow ellipse & splash sparks at boss feet
      ctx.globalAlpha = 0.24 + pulse * 0.14;
      ctx.fillStyle = '#6cf2ff';
      ctx.beginPath();
      ctx.ellipse(bx, FLOOR_Y + 2, 42 + prog * 18, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 0.55 + pulse * 0.3;
      ctx.fillStyle = '#6cf2ff';
      ctx.fillRect(bx - Math.round(28 + prog * 18), baseY - 4, Math.round(56 + prog * 36), 4);
      ctx.fillStyle = '#f2fcff';
      ctx.fillRect(bx - Math.round(14 + prog * 10), baseY - 6, Math.round(28 + prog * 20), 3);

      // Restrained additive cyan bloom along Moonbeam charge pillar
      this.stampGlowEllipse(ctx, 'cyan', bx, baseY * 0.5, 44 + prog * 24, baseY * 0.56, 0.18 + prog * 0.1);
      this.stampGlow(ctx, 'cyan', bx, baseY - 36, 42 + prog * 18, 0.22 + pulse * 0.08);

      // Faint preview aiming shimmer at sb.beamY so player anticipates the dodge early
      const ty = Math.round(sb.beamY);
      ctx.globalAlpha = 0.16 + prog * 0.16;
      ctx.fillStyle = '#a469ff';
      ctx.fillRect(0, ty - 1, WORLD_W, 2);
    } else if (sb.pattern === 'moonTelegraph') {
      // Clear locked horizontal cyan-violet aiming line at player's height!
      const pulse = 0.5 + 0.5 * Math.sin(this.worldTime * 38);
      const ty = Math.round(sb.beamY);
      // Soft moonlight column still feeding blade
      ctx.globalAlpha = 0.3;
      ctx.fillStyle = '#8b5cf6';
      ctx.fillRect(Math.round(boss.x) - 18, 0, 36, Math.round(boss.y));
      ctx.globalAlpha = 0.65;
      ctx.fillStyle = '#f2fcff';
      ctx.fillRect(Math.round(boss.x) - 5, 0, 10, Math.round(boss.y));

      // Horizontal lock-on band + crisp aiming line
      ctx.globalAlpha = 0.18 + pulse * 0.16;
      ctx.fillStyle = '#6cf2ff';
      ctx.fillRect(0, ty - 12, WORLD_W, 24);
      ctx.globalAlpha = 0.72 + pulse * 0.28;
      ctx.fillStyle = '#d9fbff';
      ctx.fillRect(0, ty - 1, WORLD_W, 3);
      ctx.fillStyle = '#a469ff';
      for (let x = 16; x < WORLD_W; x += 28) {
        ctx.fillRect(x, ty - 5, 10, 2);
        ctx.fillRect(x, ty + 4, 10, 2);
      }
      // Warning diamond glints at blade center
      const bx = Math.round(boss.x);
      ctx.fillStyle = '#fff';
      ctx.fillRect(bx - 12, ty - 2, 24, 5);
      ctx.fillRect(bx - 2, ty - 12, 5, 24);
      this.stampGlow(ctx, 'cyan', bx, ty, 36 + pulse * 8, 0.24);
    } else if (sb.pattern === 'moonFire') {
      // Huge wide horizontal cyan-violet pixel Moonbeam with pulsing white core!
      const fade = Math.min(1, sb.timer / 0.18);
      const pulse = 0.5 + 0.5 * Math.sin(this.worldTime * 46);
      const ty = Math.round(sb.beamY);
      const outerH = Math.round((42 + pulse * 8) * fade);
      const midH = Math.round((28 + pulse * 6) * fade);
      const coreH = Math.round((14 + pulse * 4) * fade);

      // Faint translucent cyan-violet ground-glow ellipse beneath active Moonbeam
      ctx.globalAlpha = 0.22 * fade;
      ctx.fillStyle = '#6cf2ff';
      ctx.beginPath();
      ctx.ellipse(WORLD_W * 0.5, FLOOR_Y + 3, WORLD_W * 0.48, 7, 0, 0, Math.PI * 2);
      ctx.fill();

      // Outer violet beam aura
      ctx.globalAlpha = 0.42 * fade;
      ctx.fillStyle = '#7c3aed';
      ctx.fillRect(0, ty - Math.round(outerH / 2), WORLD_W, outerH);

      // Electric cyan mid band
      ctx.globalAlpha = 0.78 * fade;
      ctx.fillStyle = '#4be0ff';
      ctx.fillRect(0, ty - Math.round(midH / 2), WORLD_W, midH);

      // Blinding white pixel core
      ctx.globalAlpha = 0.96 * fade;
      ctx.fillStyle = '#f5feff';
      ctx.fillRect(0, ty - Math.round(coreH / 2), WORLD_W, coreH);

      // Crackling energy segments traveling across the beam
      for (let i = 0; i < 24; i++) {
        const sx = Math.round(((this.worldTime * 460 + i * 54) % (WORLD_W + 40)) - 20);
        const dy = Math.round(Math.sin(this.worldTime * 24 + i * 1.7) * 18);
        ctx.fillStyle = i % 2 === 0 ? '#d8b4fe' : '#9df5ff';
        ctx.globalAlpha = 0.85 * fade;
        ctx.fillRect(sx, ty + dy - 2, 16, 4);
      }

      // Origin & edge impact flares
      ctx.fillStyle = '#f5feff';
      ctx.globalAlpha = 0.9 * fade;
      const bx = Math.round(boss.x);
      ctx.fillRect(bx - 16, ty - 28, 32, 56);
      ctx.fillRect(0, ty - 24, 14, 48);
      ctx.fillRect(WORLD_W - 14, ty - 24, 14, 48);

      // Restrained additive bloom wrapping active horizontal Moonbeam
      this.stampGlowEllipse(ctx, 'cyan', WORLD_W * 0.5, ty, WORLD_W * 0.52, 34 + pulse * 6, 0.26 * fade);
      this.stampGlow(ctx, 'cyan', bx, ty, 52 + pulse * 8, 0.3 * fade);
    } else if (sb.pattern === 'moonRecover' && sb.timer > 0.2) {
      // Clear cyan-gold "OPEN!" punish window indicator
      const pulse = 0.55 + 0.45 * Math.sin(this.worldTime * 16);
      ctx.globalAlpha = 0.55 + pulse * 0.35;
      ctx.font = 'bold 8px "Press Start 2P", monospace';
      ctx.textAlign = 'center';
      this.drawOutlinedPixelText(ctx, 'OPEN!', Math.round(boss.x), Math.round(boss.y - 107), '#9df5ff', '#120816');
    }

    ctx.restore();
  }

  private drawRexBossFX(
    ctx: CanvasRenderingContext2D,
    boss: FighterState,
    match: MatchState,
  ): void {
    const rb = match.rexBoss;
    if (!rb || boss.pose === 'ko') return;

    ctx.save();
    const bx = Math.round(boss.x);
    const by = Math.round(boss.y);

    // 1. Expanding low ground shockwave (Stomp / Leap Slam)
    if (rb.shockwaveTimer > 0) {
      const maxTime = rb.enraged ? 0.44 : 0.42;
      const prog = Math.max(0, Math.min(1, 1 - rb.shockwaveTimer / maxTime));
      const maxReach = rb.enraged ? 132 : 106;
      const halfW = 18 + prog * maxReach;
      const alpha = (1 - prog) * 0.92;
      const sy = FLOOR_Y;
      ctx.globalAlpha = alpha;
      for (const dir of [-1, 1] as const) {
        const wx = Math.round(rb.shockwaveX + dir * halfW);
        // Cresting pixel wave
        ctx.fillStyle = rb.enraged ? '#ff2b3d' : '#ff6b35';
        ctx.fillRect(wx - 8, sy - 18 + Math.round(prog * 8), 16, 18 - Math.round(prog * 8));
        ctx.fillStyle = '#ffd85c';
        ctx.fillRect(wx - 5, sy - 22 + Math.round(prog * 10), 10, 6);
        ctx.fillStyle = '#fff6df';
        ctx.fillRect(wx - 3, sy - 10, 6, 6);
      }
      ctx.fillStyle = rb.enraged ? '#ff2b3d' : '#ff8c24';
      ctx.globalAlpha = alpha * 0.55;
      ctx.fillRect(Math.round(rb.shockwaveX - halfW), sy - 4, Math.round(halfW * 2), 4);
    }

    // 2. Expanding Roar Pulse ring
    if (rb.roarRingTimer > 0) {
      const prog = Math.max(0, Math.min(1, 1 - rb.roarRingTimer / 0.44));
      const radius = 24 + prog * 124;
      const alpha = (1 - prog) * 0.85;
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = rb.enraged ? '#ff2b3d' : '#ffd85c';
      ctx.lineWidth = Math.max(2, 6 * (1 - prog));
      ctx.beginPath();
      ctx.arc(Math.round(rb.roarRingX), Math.round(boss.y - 30), radius, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = '#fff6df';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(Math.round(rb.roarRingX), Math.round(boss.y - 30), Math.max(4, radius - 5), 0, Math.PI * 2);
      ctx.stroke();

      // Subtle additive crimson bloom on Rex's roar pulse
      this.stampGlow(
        ctx,
        rb.enraged ? 'crimson' : 'amber',
        Math.round(rb.roarRingX),
        Math.round(boss.y - 36),
        48 + prog * 28,
        0.28 * (1 - prog * 0.6),
      );
    }

    // 3. Pattern-specific telegraphs & attack arcs
    if (rb.pattern === 'tailWindup') {
      const pulse = 0.5 + 0.5 * Math.sin(this.worldTime * 34);
      ctx.globalAlpha = 0.35 + pulse * 0.35;
      ctx.fillStyle = '#ff2b3d';
      ctx.fillRect(bx - 108, FLOOR_Y - 10, 216, 8);
      ctx.fillStyle = '#ffd85c';
      ctx.fillRect(bx - 108, FLOOR_Y - 12, 216, 2);
    } else if (rb.pattern === 'tailSweep') {
      ctx.globalAlpha = 0.88;
      const sweepY = FLOOR_Y - 16;
      ctx.fillStyle = rb.enraged ? '#ff2b3d' : '#ff7b24';
      ctx.fillRect(bx - 108, sweepY, 216, 12);
      ctx.fillStyle = '#ffd85c';
      ctx.fillRect(bx - 100, sweepY + 3, 200, 6);
      ctx.fillStyle = '#fff6df';
      ctx.fillRect(bx - 88, sweepY + 5, 176, 2);
    } else if (rb.pattern === 'stompWindup') {
      const pulse = 0.5 + 0.5 * Math.sin(this.worldTime * 28);
      ctx.globalAlpha = 0.48 + pulse * 0.4;
      ctx.strokeStyle = rb.enraged ? '#ff2b3d' : '#ffd85c';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(bx, FLOOR_Y - 2, 26 + pulse * 10, 7, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#ff2b3d';
      ctx.fillRect(bx - 14, FLOOR_Y - 5, 28, 3);
    } else if (rb.pattern === 'enrageTransition') {
      const pulse = 0.5 + 0.5 * Math.sin(this.worldTime * 24);
      // Crimson-gold blood-moon pillar descending on Rex
      ctx.globalAlpha = 0.16 + pulse * 0.14;
      ctx.fillStyle = '#ff1f38';
      ctx.fillRect(bx - 42, 0, 84, FLOOR_Y);
      ctx.globalAlpha = 0.25 + pulse * 0.2;
      ctx.fillStyle = '#ffd85c';
      ctx.fillRect(bx - 18, 0, 36, FLOOR_Y);
      // Rising embers
      for (let i = 0; i < 12; i++) {
        const px = bx + Math.round(Math.sin(this.worldTime * 11 + i * 1.1) * 34);
        const py = Math.round(FLOOR_Y - ((this.worldTime * 120 + i * 24) % 140));
        ctx.globalAlpha = 0.9;
        ctx.fillStyle = i % 2 === 0 ? '#ffd85c' : '#ff3b30';
        ctx.fillRect(px, py, 3, 3);
      }
      this.stampGlowEllipse(ctx, 'crimson', bx, FLOOR_Y * 0.5, 64, FLOOR_Y * 0.54, 0.24 + pulse * 0.06);
      this.stampGlow(ctx, 'amber', bx, by - 36, 46, 0.18 + pulse * 0.06);
    } else if (rb.pattern === 'leapRise' || rb.pattern === 'leapSlam') {
      this.stampGlow(ctx, 'crimson', bx, by - 36, 46, rb.pattern === 'leapSlam' ? 0.28 : 0.2);
    } else if (rb.pattern === 'leapPause') {
      // Midair glint + floor landing target line
      const glint = 0.55 + 0.45 * Math.sin(this.worldTime * 36);
      ctx.globalAlpha = 0.85 * glint;
      ctx.fillStyle = '#ffd85c';
      ctx.fillRect(bx - 12, by - 58, 24, 3);
      ctx.fillRect(bx - 2, by - 68, 4, 24);
      ctx.fillStyle = '#ff2b3d';
      ctx.globalAlpha = 0.45 + glint * 0.35;
      const tx = Math.round(rb.targetX);
      ctx.fillRect(tx - 32, FLOOR_Y - 5, 64, 4);
      ctx.fillStyle = '#ffd85c';
      ctx.fillRect(tx - 24, FLOOR_Y - 7, 48, 2);
      this.stampGlow(ctx, 'crimson', bx, by - 46, 48 + glint * 10, 0.22 + glint * 0.08);
      this.stampGlowEllipse(ctx, 'crimson', tx, FLOOR_Y - 4, 44, 14, 0.2 + glint * 0.08);
    } else if (rb.pattern === 'vulnerableRecover') {
      // Clear steam/spark hiss cue + "OPEN!" punish prompt
      const pulse = 0.55 + 0.45 * Math.sin(this.worldTime * 18);
      for (let i = 0; i < 4; i++) {
        const sx = bx + Math.round(Math.sin(this.worldTime * 8 + i * 1.6) * 20);
        const sy = Math.round(by - 38 - ((this.worldTime * 38 + i * 12) % 24));
        ctx.globalAlpha = 0.7;
        ctx.fillStyle = i % 2 === 0 ? '#fff6df' : '#ffd85c';
        ctx.fillRect(sx, sy, 4, 3);
      }
      ctx.globalAlpha = 0.6 + pulse * 0.35;
      ctx.font = 'bold 8px "Press Start 2P", monospace';
      ctx.textAlign = 'center';
      this.drawOutlinedPixelText(ctx, 'OPEN!', bx, by - 69, '#ffe169', '#120816');
    }

    ctx.restore();
  }

  private drawFighterBuffAura(
    ctx: CanvasRenderingContext2D,
    f: FighterState,
    rexEnraged = false,
    rexTransition = false,
  ): void {
    if (f.pose === 'ko') return;
    const isCrimsonBoss = f.bossId === 'crimson_fang';
    const isRexBoss = f.bossId === 'blood_moon_rex';
    const cx = Math.round(f.x);
    const cy = Math.round(f.y - (isCrimsonBoss ? 31 : isRexBoss ? 28 : 20));

    // Fierce crimson-gold blood-moon rage aura for Level 10 Blood Moon Rex (Phase 2)
    if (isRexBoss && (rexEnraged || rexTransition)) {
      ctx.save();
      const pulse = 0.5 + 0.5 * Math.sin(this.worldTime * (rexTransition ? 18 : 10));
      this.stampGlow(ctx, 'crimson', cx, cy, 52 + pulse * 6, (rexTransition ? 0.24 : 0.18) + pulse * 0.06);

      ctx.strokeStyle = Math.floor(this.worldTime * 12) % 2 === 0 ? '#ffd85c' : '#ff2b3d';
      ctx.globalAlpha = (rexTransition ? 0.85 : 0.6) + pulse * 0.25;
      ctx.lineWidth = rexTransition ? 2.5 : 1.8;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 30, 34 + pulse * 3, 0, 0, Math.PI * 2);
      ctx.stroke();

      for (let i = 0; i < 8; i++) {
        const px = cx + Math.round(Math.sin(this.worldTime * 8 + i * 0.85) * 28);
        const py = Math.round(f.y - 6 - ((this.worldTime * 48 + i * 11) % 60));
        ctx.fillStyle = i % 2 === 0 ? '#ffd85c' : '#ff2b3d';
        ctx.globalAlpha = 0.85;
        ctx.fillRect(px, py, 2, 2);
      }
      ctx.restore();
    }

    // Distinct pulsing crimson & gold boss aura for Level 4 Crimson Fang (scaled for 1.5x body)
    if (isCrimsonBoss) {
      ctx.save();
      const pulse = 0.5 + 0.5 * Math.sin(this.worldTime * 8);
      ctx.globalAlpha = 0.16 + pulse * 0.12;
      ctx.fillStyle = '#ff1f4b';
      ctx.beginPath();
      ctx.ellipse(cx, cy, 30, 40 + pulse * 3, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = Math.floor(this.worldTime * 10) % 2 === 0 ? '#ffd85c' : '#ff1f4b';
      ctx.globalAlpha = 0.58 + pulse * 0.25;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 26, 36 + pulse * 3, 0, 0, Math.PI * 2);
      ctx.stroke();

      for (let i = 0; i < 8; i++) {
        const px = cx + Math.round(Math.sin(this.worldTime * 7 + i * 0.9) * 24);
        const py = Math.round(f.y - 4 - ((this.worldTime * 38 + i * 11) % 66));
        ctx.fillStyle = i % 2 === 0 ? '#ffd85c' : '#ff1f4b';
        ctx.globalAlpha = 0.82;
        ctx.fillRect(px, py, 2, 2);
      }
      ctx.restore();
    }

    // Armed Special Art aura shimmer when Bar is 100% FULL (Red Fire / Blue Water)!
    if (f.rage >= f.maxRage) {
      const isWater = f.rageElement === 'water';
      ctx.save();
      ctx.strokeStyle = isWater
        ? Math.floor(this.worldTime * 14) % 2 === 0
          ? '#a8f4ff'
          : '#1e90ff'
        : Math.floor(this.worldTime * 14) % 2 === 0
          ? '#ffde6b'
          : '#ff3b30';
      ctx.globalAlpha = 0.7 + Math.sin(this.worldTime * 12) * 0.22;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 15, 22 + Math.sin(this.worldTime * 18) * 2, 0, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 5; i++) {
        const px = cx + Math.round(Math.sin(this.worldTime * (isWater ? 9 : 11) + i * 1.4) * 13);
        const py = Math.round(f.y - 4 - ((this.worldTime * 46 + i * 12) % 38));
        ctx.fillStyle = isWater
          ? i % 2 === 0
            ? '#e8fbff'
            : '#2dc4ff'
          : i % 2 === 0
            ? '#fff2a6'
            : '#ff3b30';
        ctx.fillRect(px, py, isWater ? 2 : 2, isWater ? 2 : 3);
      }
      ctx.restore();
    }

    // Golden Ward Shield Ring
    if (f.shieldActive) {
      ctx.save();
      ctx.strokeStyle = '#ffd147';
      ctx.globalAlpha = 0.55 + Math.sin(this.worldTime * 8) * 0.2;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 17, 23, 0, 0, Math.PI * 2);
      ctx.stroke();
      // Orbiting shield spark dots
      const a1 = this.worldTime * 4;
      ctx.fillStyle = '#fff5b0';
      ctx.fillRect(Math.round(cx + Math.cos(a1) * 17) - 1, Math.round(cy + Math.sin(a1) * 23) - 1, 3, 3);
      ctx.fillRect(Math.round(cx - Math.cos(a1) * 17) - 1, Math.round(cy - Math.sin(a1) * 23) - 1, 3, 3);
      ctx.restore();
    }

    // Blade Fury rising ember sparkles
    if (f.powerTimer > 0) {
      ctx.fillStyle = Math.floor(this.worldTime * 16) % 2 === 0 ? '#ff7043' : '#ffd257';
      for (let i = 0; i < 3; i++) {
        const px = cx + Math.round(Math.sin(this.worldTime * 9 + i * 2.1) * 11);
        const py = Math.round(f.y - 6 - ((this.worldTime * 34 + i * 14) % 36));
        ctx.fillRect(px, py, 2, 2);
      }
    }

    // Swift Wind horizontal speed streaks
    if (f.speedTimer > 0) {
      ctx.fillStyle = '#8ef0ff';
      ctx.globalAlpha = 0.72;
      const sx = cx - f.facing * 12;
      const off = Math.round((this.worldTime * 40) % 8);
      ctx.fillRect(sx - f.facing * off, cy - 8, 6, 1);
      ctx.fillRect(sx - f.facing * ((off + 4) % 8), cy + 4, 8, 1);
      ctx.globalAlpha = 1;
    }
  }
}
