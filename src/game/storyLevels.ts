import type { ArenaId } from './arenas.ts';
import type { CharacterId } from './characters.ts';
import type { FighterArchetype, FighterState } from './types.ts';

export type StoryAct = 1 | 2 | 3;

export interface StoryEnemySpec {
  name: string;
  archetype: FighterArchetype;
  characterId?: CharacterId;
  bossId?: FighterState['bossId'];
  hp: number;
  damageMult: number;
  speedMult?: number;
  defenseMult?: number;
  aggression: number;
  startX: number;
}

export type WaveConfig = StoryEnemySpec[];

export interface StoryLevelConfig {
  id: number;
  act: StoryAct;
  actLabel: string;
  title: string;
  subtitle: string;
  isBoss?: boolean;
  bossTag?: 'BOSS 1' | 'BOSS 2' | 'FINAL BOSS';
  arenaId?: ArenaId;
  enemyCharacterId?: CharacterId;
  enemyCharacterIds?: CharacterId[];
  playerHp: number;
  matchTimer: number;
  powerSpawnTimer: number;
  waves: WaveConfig[];
}

export const STORY_ACT_NAMES: Record<StoryAct, string> = {
  1: 'ACT I · ASHEN COURTYARD',
  2: 'ACT II · CRIMSON PASS',
  3: 'ACT III · DINO CITADEL',
};

export const STORY_LEVELS: StoryLevelConfig[] = [
  // ACT I
  {
    id: 1,
    act: 1,
    actLabel: 'ACT I',
    title: 'DUEL OF DAWN',
    subtitle: '2 waves · Bandits & Iron Brutes',
    arenaId: 'moonlit_pagoda',
    enemyCharacterId: 'iron_brute',
    playerHp: 112,
    matchTimer: 125,
    powerSpawnTimer: 5.8,
    waves: [
      [
        {
          name: 'BANDIT',
          archetype: 'ronin',
          characterId: 'default',
          bossId: 'crimson_bandit',
          hp: 54,
          damageMult: 0.45,
          speedMult: 0.88,
          aggression: 0.28,
          startX: 454,
        },
        {
          name: 'SQUIRE',
          archetype: 'shogun',
          characterId: 'iron_brute',
          hp: 58,
          damageMult: 0.48,
          speedMult: 0.88,
          aggression: 0.26,
          startX: 530,
        },
      ],
      [
        {
          name: 'RAIDER',
          archetype: 'ronin',
          characterId: 'default',
          bossId: 'crimson_bandit',
          hp: 58,
          damageMult: 0.5,
          speedMult: 0.92,
          aggression: 0.34,
          startX: 468,
        },
        {
          name: 'IRON SQUIRE',
          archetype: 'shogun',
          characterId: 'iron_brute',
          hp: 64,
          damageMult: 0.52,
          speedMult: 0.9,
          aggression: 0.32,
          startX: 536,
        },
      ],
    ],
  },
  {
    id: 2,
    act: 1,
    actLabel: 'ACT I',
    title: 'STEEL TEST',
    subtitle: '2 waves · Escalating Bandit & Brute squad',
    arenaId: 'moonlit_pagoda',
    enemyCharacterId: 'iron_brute',
    playerHp: 114,
    matchTimer: 135,
    powerSpawnTimer: 5.2,
    waves: [
      [
        {
          name: 'BANDIT',
          archetype: 'ronin',
          characterId: 'default',
          bossId: 'crimson_bandit',
          hp: 62,
          damageMult: 0.52,
          speedMult: 0.94,
          aggression: 0.36,
          startX: 446,
        },
        {
          name: 'IRON BRUTE',
          archetype: 'shogun',
          characterId: 'iron_brute',
          hp: 70,
          damageMult: 0.56,
          speedMult: 0.92,
          aggression: 0.36,
          startX: 532,
        },
      ],
      [
        {
          name: 'OUTLAW',
          archetype: 'ronin',
          characterId: 'default',
          bossId: 'crimson_bandit',
          hp: 58,
          damageMult: 0.52,
          speedMult: 0.96,
          aggression: 0.38,
          startX: 432,
        },
        {
          name: 'GUARDIAN',
          archetype: 'shogun',
          characterId: 'iron_brute',
          hp: 68,
          damageMult: 0.56,
          speedMult: 0.94,
          aggression: 0.38,
          startX: 492,
        },
        {
          name: 'CUTTHROAT',
          archetype: 'ronin',
          characterId: 'default',
          bossId: 'crimson_bandit',
          hp: 54,
          damageMult: 0.5,
          speedMult: 0.98,
          aggression: 0.34,
          startX: 544,
        },
      ],
    ],
  },
  {
    id: 3,
    act: 1,
    actLabel: 'ACT I',
    title: 'TWIN BLADES',
    subtitle: '2 waves · Fast agile skirmishers',
    arenaId: 'moonlit_pagoda',
    enemyCharacterIds: ['crimson_fang', 'shadow_shogun'],
    playerHp: 115,
    matchTimer: 145,
    powerSpawnTimer: 4.5,
    waves: [
      [
        {
          name: 'KAZE',
          archetype: 'kage',
          characterId: 'default',
          bossId: 'crimson_bandit',
          hp: 58,
          damageMult: 0.5,
          speedMult: 1.06,
          aggression: 0.42,
          startX: 436,
        },
        {
          name: 'SORA',
          archetype: 'kage',
          characterId: 'shadow_shogun',
          hp: 56,
          damageMult: 0.48,
          speedMult: 1.06,
          aggression: 0.4,
          startX: 534,
        },
      ],
      [
        {
          name: 'HAYATE',
          archetype: 'ronin',
          characterId: 'default',
          bossId: 'crimson_bandit',
          hp: 60,
          damageMult: 0.52,
          speedMult: 1.02,
          aggression: 0.42,
          startX: 428,
        },
        {
          name: 'SHINOBI',
          archetype: 'kage',
          characterId: 'shadow_shogun',
          hp: 58,
          damageMult: 0.5,
          speedMult: 1.08,
          aggression: 0.44,
          startX: 492,
        },
        {
          name: 'VANGUARD',
          archetype: 'shogun',
          characterId: 'iron_brute',
          hp: 66,
          damageMult: 0.56,
          speedMult: 0.95,
          aggression: 0.4,
          startX: 544,
        },
      ],
    ],
  },
  {
    id: 4,
    act: 1,
    actLabel: 'ACT I',
    title: 'CRIMSON FANG',
    subtitle: 'Wave 1: Vanguard · Wave 2: Act I Boss',
    isBoss: true,
    bossTag: 'BOSS 1',
    arenaId: 'moonlit_pagoda',
    enemyCharacterId: 'crimson_fang',
    playerHp: 120,
    matchTimer: 165,
    powerSpawnTimer: 4.0,
    waves: [
      [
        {
          name: 'SCOUT',
          archetype: 'ronin',
          characterId: 'default',
          bossId: 'crimson_bandit',
          hp: 56,
          damageMult: 0.5,
          speedMult: 0.98,
          aggression: 0.4,
          startX: 426,
        },
        {
          name: 'SENTINEL',
          archetype: 'shogun',
          characterId: 'iron_brute',
          hp: 66,
          damageMult: 0.56,
          speedMult: 0.95,
          aggression: 0.42,
          startX: 492,
        },
        {
          name: 'ASHEN BLADE',
          archetype: 'kage',
          characterId: 'crimson_fang',
          hp: 60,
          damageMult: 0.52,
          speedMult: 1.04,
          aggression: 0.42,
          startX: 546,
        },
      ],
      [
        {
          name: 'CRIMSON FANG',
          archetype: 'shogun',
          characterId: 'crimson_fang',
          bossId: 'crimson_fang',
          hp: 230,
          damageMult: 0.92,
          speedMult: 0.76,
          defenseMult: 0.85,
          aggression: 0.48,
          startX: 492,
        },
      ],
    ],
  },

  // ACT II
  {
    id: 5,
    act: 2,
    actLabel: 'ACT II',
    title: 'WIND RUNNER',
    subtitle: '2 waves · Stormy rooftop ambush',
    arenaId: 'stormy_rooftops',
    enemyCharacterId: 'shadow_shogun',
    playerHp: 118,
    matchTimer: 145,
    powerSpawnTimer: 4.6,
    waves: [
      [
        {
          name: 'VIPER',
          archetype: 'kage',
          characterId: 'shadow_shogun',
          hp: 82,
          damageMult: 0.64,
          speedMult: 1.12,
          aggression: 0.5,
          startX: 448,
        },
        {
          name: 'RED GUARD',
          archetype: 'ronin',
          characterId: 'default',
          bossId: 'crimson_bandit',
          hp: 78,
          damageMult: 0.62,
          speedMult: 1.02,
          aggression: 0.48,
          startX: 532,
        },
      ],
      [
        {
          name: 'GALE',
          archetype: 'kage',
          characterId: 'default',
          bossId: 'crimson_bandit',
          hp: 74,
          damageMult: 0.62,
          speedMult: 1.12,
          aggression: 0.5,
          startX: 426,
        },
        {
          name: 'IRONCLAD',
          archetype: 'shogun',
          characterId: 'iron_brute',
          hp: 88,
          damageMult: 0.66,
          speedMult: 0.98,
          aggression: 0.5,
          startX: 492,
        },
        {
          name: 'NIGHTSHADE',
          archetype: 'kage',
          characterId: 'shadow_shogun',
          hp: 76,
          damageMult: 0.62,
          speedMult: 1.14,
          aggression: 0.52,
          startX: 544,
        },
      ],
    ],
  },
  {
    id: 6,
    act: 2,
    actLabel: 'ACT II',
    title: 'SHADOW PAIR',
    subtitle: '3 escalating waves on Stormy Rooftops',
    arenaId: 'stormy_rooftops',
    enemyCharacterIds: ['iron_brute', 'shadow_shogun'],
    playerHp: 120,
    matchTimer: 185,
    powerSpawnTimer: 4.0,
    waves: [
      [
        {
          name: 'KURO',
          archetype: 'shogun',
          characterId: 'iron_brute',
          hp: 78,
          damageMult: 0.62,
          speedMult: 1.0,
          aggression: 0.5,
          startX: 432,
        },
        {
          name: 'YUKI',
          archetype: 'kage',
          characterId: 'shadow_shogun',
          hp: 74,
          damageMult: 0.58,
          speedMult: 1.06,
          aggression: 0.48,
          startX: 534,
        },
      ],
      [
        {
          name: 'BLOODHOUND',
          archetype: 'shogun',
          characterId: 'crimson_fang',
          hp: 82,
          damageMult: 0.64,
          speedMult: 1.04,
          aggression: 0.52,
          startX: 432,
        },
        {
          name: 'RAIJIN',
          archetype: 'ronin',
          characterId: 'default',
          bossId: 'crimson_bandit',
          hp: 76,
          damageMult: 0.6,
          speedMult: 1.04,
          aggression: 0.5,
          startX: 534,
        },
      ],
      [
        {
          name: 'OBSIDIAN',
          archetype: 'shogun',
          characterId: 'iron_brute',
          hp: 82,
          damageMult: 0.66,
          speedMult: 1.02,
          aggression: 0.54,
          startX: 426,
        },
        {
          name: 'MIST',
          archetype: 'kage',
          characterId: 'shadow_shogun',
          hp: 74,
          damageMult: 0.62,
          speedMult: 1.1,
          aggression: 0.52,
          startX: 492,
        },
        {
          name: 'FANG ADEPT',
          archetype: 'ronin',
          characterId: 'crimson_fang',
          hp: 76,
          damageMult: 0.62,
          speedMult: 1.06,
          aggression: 0.52,
          startX: 544,
        },
      ],
    ],
  },
  {
    id: 7,
    act: 2,
    actLabel: 'ACT II',
    title: 'SHADOW SHOGUN',
    subtitle: 'Wave 1: Shadow Guard · Wave 2: Act II Boss',
    isBoss: true,
    bossTag: 'BOSS 2',
    arenaId: 'stormy_rooftops',
    enemyCharacterId: 'shadow_shogun',
    playerHp: 122,
    matchTimer: 180,
    powerSpawnTimer: 4.0,
    waves: [
      [
        {
          name: 'STORM RONIN',
          archetype: 'ronin',
          characterId: 'default',
          bossId: 'crimson_bandit',
          hp: 74,
          damageMult: 0.6,
          speedMult: 1.04,
          aggression: 0.5,
          startX: 426,
        },
        {
          name: 'STEEL ONI',
          archetype: 'shogun',
          characterId: 'iron_brute',
          hp: 84,
          damageMult: 0.64,
          speedMult: 0.98,
          aggression: 0.52,
          startX: 492,
        },
        {
          name: 'DUSK KAGE',
          archetype: 'kage',
          characterId: 'shadow_shogun',
          hp: 76,
          damageMult: 0.6,
          speedMult: 1.1,
          aggression: 0.52,
          startX: 544,
        },
      ],
      [
        {
          name: 'SHADOW SHOGUN',
          archetype: 'shogun',
          characterId: 'shadow_shogun',
          bossId: 'shadow_shogun',
          hp: 260,
          damageMult: 0.92,
          speedMult: 0.78,
          aggression: 0.64,
          startX: 492,
        },
      ],
    ],
  },

  // ACT III
  {
    id: 8,
    act: 3,
    actLabel: 'ACT III',
    title: 'OUTNUMBERED',
    subtitle: '3 escalating waves at Blood Moon Shrine',
    arenaId: 'blood_moon_shrine',
    enemyCharacterIds: ['iron_brute', 'shadow_shogun'],
    playerHp: 122,
    matchTimer: 195,
    powerSpawnTimer: 3.4,
    waves: [
      [
        {
          name: 'ONI',
          archetype: 'shogun',
          characterId: 'iron_brute',
          hp: 82,
          damageMult: 0.66,
          speedMult: 1.0,
          aggression: 0.54,
          startX: 432,
        },
        {
          name: 'KAGE',
          archetype: 'kage',
          characterId: 'shadow_shogun',
          hp: 76,
          damageMult: 0.62,
          speedMult: 1.06,
          aggression: 0.52,
          startX: 534,
        },
      ],
      [
        {
          name: 'BLOOD BANDIT',
          archetype: 'ronin',
          characterId: 'default',
          bossId: 'crimson_bandit',
          hp: 76,
          damageMult: 0.64,
          speedMult: 1.04,
          aggression: 0.54,
          startX: 426,
        },
        {
          name: 'SHRINE BRUTE',
          archetype: 'shogun',
          characterId: 'iron_brute',
          hp: 86,
          damageMult: 0.68,
          speedMult: 1.0,
          aggression: 0.54,
          startX: 492,
        },
        {
          name: 'ECLIPSE',
          archetype: 'kage',
          characterId: 'crimson_fang',
          hp: 78,
          damageMult: 0.64,
          speedMult: 1.08,
          aggression: 0.54,
          startX: 544,
        },
      ],
      [
        {
          name: 'FERAL GUARD',
          archetype: 'ronin',
          characterId: 'primal_blade',
          hp: 86,
          damageMult: 0.68,
          speedMult: 1.1,
          aggression: 0.58,
          startX: 426,
        },
        {
          name: 'WRAITH',
          archetype: 'kage',
          characterId: 'shadow_shogun',
          hp: 78,
          damageMult: 0.64,
          speedMult: 1.12,
          aggression: 0.56,
          startX: 492,
        },
        {
          name: 'CRUSHER',
          archetype: 'shogun',
          characterId: 'iron_brute',
          hp: 88,
          damageMult: 0.68,
          speedMult: 1.02,
          aggression: 0.56,
          startX: 544,
        },
      ],
    ],
  },
  {
    id: 9,
    act: 3,
    actLabel: 'ACT III',
    title: 'WARLORD GUARD',
    subtitle: '3 elite waves before the Citadel throne',
    arenaId: 'blood_moon_shrine',
    enemyCharacterIds: ['crimson_fang', 'shadow_shogun'],
    playerHp: 125,
    matchTimer: 205,
    powerSpawnTimer: 3.3,
    waves: [
      [
        {
          name: 'SHOGUN',
          archetype: 'shogun',
          characterId: 'crimson_fang',
          hp: 92,
          damageMult: 0.7,
          speedMult: 1.04,
          defenseMult: 0.9,
          aggression: 0.58,
          startX: 430,
        },
        {
          name: 'PHANTOM',
          archetype: 'kage',
          characterId: 'shadow_shogun',
          hp: 86,
          damageMult: 0.66,
          speedMult: 1.12,
          aggression: 0.56,
          startX: 534,
        },
      ],
      [
        {
          name: 'RED CAPTAIN',
          archetype: 'ronin',
          characterId: 'default',
          bossId: 'crimson_bandit',
          hp: 84,
          damageMult: 0.68,
          speedMult: 1.06,
          aggression: 0.58,
          startX: 426,
        },
        {
          name: 'TITAN',
          archetype: 'shogun',
          characterId: 'iron_brute',
          hp: 94,
          damageMult: 0.72,
          speedMult: 1.0,
          aggression: 0.58,
          startX: 492,
        },
        {
          name: 'WILD BLADE',
          archetype: 'kage',
          characterId: 'primal_blade',
          hp: 86,
          damageMult: 0.68,
          speedMult: 1.12,
          aggression: 0.58,
          startX: 544,
        },
      ],
      [
        {
          name: 'APEX RONIN',
          archetype: 'ronin',
          characterId: 'primal_blade',
          hp: 92,
          damageMult: 0.72,
          speedMult: 1.12,
          aggression: 0.62,
          startX: 426,
        },
        {
          name: 'BLOOD VASSAL',
          archetype: 'shogun',
          characterId: 'crimson_fang',
          hp: 94,
          damageMult: 0.72,
          speedMult: 1.06,
          aggression: 0.6,
          startX: 492,
        },
        {
          name: 'VOID KAGE',
          archetype: 'kage',
          characterId: 'shadow_shogun',
          hp: 86,
          damageMult: 0.68,
          speedMult: 1.14,
          aggression: 0.6,
          startX: 544,
        },
      ],
    ],
  },
  {
    id: 10,
    act: 3,
    actLabel: 'ACT III',
    title: 'BLOOD MOON REX',
    subtitle: 'Wave 1: Elite Guard · Wave 2: Final Boss',
    isBoss: true,
    bossTag: 'FINAL BOSS',
    arenaId: 'blood_moon_shrine',
    enemyCharacterId: 'primal_blade',
    playerHp: 128,
    matchTimer: 210,
    powerSpawnTimer: 3.4,
    waves: [
      [
        {
          name: 'APEX GUARD',
          archetype: 'ronin',
          characterId: 'primal_blade',
          hp: 88,
          damageMult: 0.68,
          speedMult: 1.1,
          aggression: 0.58,
          startX: 426,
        },
        {
          name: 'CHAMPION',
          archetype: 'shogun',
          characterId: 'crimson_fang',
          hp: 92,
          damageMult: 0.7,
          speedMult: 1.06,
          aggression: 0.58,
          startX: 492,
        },
        {
          name: 'MOON KAGE',
          archetype: 'kage',
          characterId: 'shadow_shogun',
          hp: 84,
          damageMult: 0.66,
          speedMult: 1.12,
          aggression: 0.58,
          startX: 544,
        },
      ],
      [
        {
          name: 'BLOOD MOON REX',
          archetype: 'dino',
          characterId: 'primal_blade',
          bossId: 'blood_moon_rex',
          hp: 290,
          damageMult: 0.88,
          speedMult: 0.98,
          aggression: 0.66,
          startX: 492,
        },
      ],
    ],
  },
];

export const STORY_PROGRESS_KEY = 'bladebound_story_progress';

export interface StoryProgress {
  unlockedLevel: number;
  clearedLevels: number[];
  unlockedCharacters?: string[];
}

export function getDefaultStoryProgress(): StoryProgress {
  return { unlockedLevel: 1, clearedLevels: [], unlockedCharacters: [] };
}

export function loadStoryProgress(): StoryProgress {
  try {
    const raw = localStorage.getItem(STORY_PROGRESS_KEY);
    if (!raw) return getDefaultStoryProgress();
    const parsed = JSON.parse(raw) as Partial<StoryProgress>;
    const unlocked =
      typeof parsed.unlockedLevel === 'number' && Number.isFinite(parsed.unlockedLevel)
        ? Math.max(1, Math.min(STORY_LEVELS.length, Math.floor(parsed.unlockedLevel)))
        : 1;
    const cleared = Array.isArray(parsed.clearedLevels)
      ? Array.from(
          new Set(
            parsed.clearedLevels.filter(
              (n): n is number =>
                typeof n === 'number' &&
                Number.isInteger(n) &&
                n >= 1 &&
                n <= STORY_LEVELS.length,
            ),
          ),
        ).sort((a, b) => a - b)
      : [];
    const unlockedChars = Array.isArray(parsed.unlockedCharacters)
      ? Array.from(new Set(parsed.unlockedCharacters.filter((s): s is string => typeof s === 'string')))
      : [];
    return { unlockedLevel: unlocked, clearedLevels: cleared, unlockedCharacters: unlockedChars };
  } catch {
    return getDefaultStoryProgress();
  }
}

export function saveStoryProgress(progress: StoryProgress): void {
  try {
    localStorage.setItem(STORY_PROGRESS_KEY, JSON.stringify(progress));
  } catch {
    // ignore storage errors
  }
}

export function resetStoryProgress(): StoryProgress {
  const fresh = getDefaultStoryProgress();
  saveStoryProgress(fresh);
  return fresh;
}

export function getStoryLevel(levelId: number): StoryLevelConfig {
  return STORY_LEVELS.find((lvl) => lvl.id === levelId) ?? STORY_LEVELS[0];
}
