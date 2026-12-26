export type ArenaId = 'moonlit_pagoda' | 'stormy_rooftops' | 'blood_moon_shrine';

export type ArenaParticleType = 'fireflies' | 'rain' | 'embers';

export interface ArenaTheme {
  id: ArenaId;
  name: string;
  skyTop: string;
  skyMid: string;
  skyHorizon: string;
  moonCore: string;
  moonGlow: string;
  lanternColor: string;
  lanternGlow: string;
  particleType: ArenaParticleType;
}

export const ARENAS: Record<ArenaId, ArenaTheme> = {
  moonlit_pagoda: {
    id: 'moonlit_pagoda',
    name: 'Moonlit Pagoda',
    skyTop: '#1f163b',
    skyMid: '#5a3264',
    skyHorizon: '#e59a56',
    moonCore: '#fff2c2',
    moonGlow: 'rgba(255, 224, 150, 0.34)',
    lanternColor: '#ffd166',
    lanternGlow: 'rgba(255, 198, 92, 0.42)',
    particleType: 'fireflies',
  },
  stormy_rooftops: {
    id: 'stormy_rooftops',
    name: 'Stormy Rooftops',
    skyTop: '#0b1026',
    skyMid: '#182852',
    skyHorizon: '#314f7d',
    moonCore: '#dce8ff',
    moonGlow: 'rgba(176, 206, 255, 0.28)',
    lanternColor: '#c9e6ff',
    lanternGlow: 'rgba(150, 205, 255, 0.38)',
    particleType: 'rain',
  },
  blood_moon_shrine: {
    id: 'blood_moon_shrine',
    name: 'Blood Moon Shrine',
    skyTop: '#0a0408',
    skyMid: '#3a0d19',
    skyHorizon: '#8a1c28',
    moonCore: '#ff3b3b',
    moonGlow: 'rgba(255, 46, 56, 0.38)',
    lanternColor: '#ff4d57',
    lanternGlow: 'rgba(255, 58, 70, 0.42)',
    particleType: 'embers',
  },
};
