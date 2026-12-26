export type CharacterId =
  | 'default'
  | 'iron_brute'
  | 'crimson_fang'
  | 'shadow_shogun'
  | 'primal_blade';

export type CharacterElement = 'WATER' | 'FIRE' | 'SHADOW' | 'PRIMAL';

export type CharacterUnlockCondition =
  | 'default'
  | 'beat_level_2'
  | 'beat_level_4'
  | 'beat_level_7'
  | 'beat_level_10';

export interface CharacterStats {
  damageMult: number;
  moveSpeedMult: number;
  heavyMult: number;
  lungeMult: number;
  artChargeMult: number;
  defenseMult: number;
}

export interface CharacterConfig {
  id: CharacterId;
  name: string;
  unlockCondition: CharacterUnlockCondition;
  bodyColor: string;
  accentColor: string;
  trailColor: string;
  element: CharacterElement;
  stats: CharacterStats;
}

export const CHARACTERS: Record<CharacterId, CharacterConfig> = {
  default: {
    id: 'default',
    name: 'RONIN',
    unlockCondition: 'default',
    bodyColor: '#2563a8',
    accentColor: '#5ac8ff',
    trailColor: '#a6f0ff',
    element: 'WATER',
    stats: {
      damageMult: 1.0,
      moveSpeedMult: 1.0,
      heavyMult: 1.0,
      lungeMult: 1.0,
      artChargeMult: 1.0,
      defenseMult: 1.0,
    },
  },
  iron_brute: {
    id: 'iron_brute',
    name: 'IRON BRUTE',
    unlockCondition: 'beat_level_2',
    bodyColor: '#4c5866',
    accentColor: '#f5a642',
    trailColor: '#ffcb77',
    element: 'FIRE',
    stats: {
      damageMult: 1.07,
      moveSpeedMult: 0.94,
      heavyMult: 1.08,
      lungeMult: 0.98,
      artChargeMult: 1.0,
      defenseMult: 0.95,
    },
  },
  crimson_fang: {
    id: 'crimson_fang',
    name: 'CRIMSON FANG',
    unlockCondition: 'beat_level_4',
    bodyColor: '#8c1d2e',
    accentColor: '#f5c249',
    trailColor: '#ff6e59',
    element: 'FIRE',
    stats: {
      damageMult: 1.04,
      moveSpeedMult: 1.02,
      heavyMult: 1.08,
      lungeMult: 1.09,
      artChargeMult: 1.02,
      defenseMult: 1.03,
    },
  },
  shadow_shogun: {
    id: 'shadow_shogun',
    name: 'SHADOW SHOGUN',
    unlockCondition: 'beat_level_7',
    bodyColor: '#3a225c',
    accentColor: '#5ce1ff',
    trailColor: '#c46bff',
    element: 'SHADOW',
    stats: {
      damageMult: 1.0,
      moveSpeedMult: 1.08,
      heavyMult: 0.98,
      lungeMult: 1.04,
      artChargeMult: 1.1,
      defenseMult: 1.02,
    },
  },
  primal_blade: {
    id: 'primal_blade',
    name: 'PRIMAL BLADE',
    unlockCondition: 'beat_level_10',
    bodyColor: '#1f6e4d',
    accentColor: '#ff5252',
    trailColor: '#6bffb0',
    element: 'PRIMAL',
    stats: {
      damageMult: 1.05,
      moveSpeedMult: 1.05,
      heavyMult: 1.05,
      lungeMult: 1.05,
      artChargeMult: 1.06,
      defenseMult: 0.95,
    },
  },
};

export const CHARACTER_LIST: CharacterConfig[] = [
  CHARACTERS.default,
  CHARACTERS.iron_brute,
  CHARACTERS.crimson_fang,
  CHARACTERS.shadow_shogun,
  CHARACTERS.primal_blade,
];
