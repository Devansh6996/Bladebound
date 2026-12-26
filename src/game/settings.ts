import type { PlayerInput } from './types.ts';

export type AvatarId =
  | 'ronin'
  | 'crimson'
  | 'kage'
  | 'shogun'
  | 'warlord'
  | 'primal'
  | 'spirit'
  | 'dino';

export interface AvatarPreset {
  id: AvatarId;
  label: string;
  bg: string;
  border: string;
}

export const AVATAR_PRESETS: AvatarPreset[] = [
  { id: 'ronin', label: 'RONIN', bg: '#132844', border: '#5ac8ff' },
  { id: 'crimson', label: 'FANG', bg: '#381320', border: '#ff6e59' },
  { id: 'kage', label: 'KAGE', bg: '#211438', border: '#c48bff' },
  { id: 'shogun', label: 'SHOGUN', bg: '#2e2211', border: '#f5b942' },
  { id: 'warlord', label: 'WARLORD', bg: '#260b14', border: '#e63946' },
  { id: 'primal', label: 'PRIMAL', bg: '#102e23', border: '#52e69c' },
  { id: 'spirit', label: 'SPIRIT', bg: '#1a2438', border: '#ffe27a' },
  { id: 'dino', label: 'REX', bg: '#162b1c', border: '#7effa0' },
];

export interface PlayerProfile {
  name: string;
  description: string;
  avatarId: AvatarId;
}

export const DEFAULT_PROFILE: PlayerProfile = {
  name: 'RONIN',
  description: 'Wandering blade beneath the moonlit pagoda.',
  avatarId: 'ronin',
};

export type KeyBindings = Record<keyof PlayerInput, string>;

export type ControlSchemeKey = 'primary' | 'localP1' | 'localP2';

export type AllKeyBindings = Record<ControlSchemeKey, KeyBindings>;

export const DEFAULT_KEY_BINDINGS: AllKeyBindings = {
  primary: {
    left: 'ArrowLeft',
    right: 'ArrowRight',
    up: 'ArrowUp',
    down: 'ArrowDown',
    slash: 'Space',
    upSlash: 'KeyW',
    heavy: 'KeyS',
    lunge: 'ShiftLeft',
  },
  localP1: {
    left: 'KeyA',
    right: 'KeyD',
    up: 'KeyW',
    down: 'KeyS',
    slash: 'KeyF',
    upSlash: 'KeyR',
    heavy: 'KeyG',
    lunge: 'KeyH',
  },
  localP2: {
    left: 'ArrowLeft',
    right: 'ArrowRight',
    up: 'ArrowUp',
    down: 'ArrowDown',
    slash: 'KeyJ',
    upSlash: 'KeyI',
    heavy: 'KeyK',
    lunge: 'KeyL',
  },
};

export interface ControlActionMeta {
  key: keyof PlayerInput;
  label: string;
  group: 'MOVE' | 'COMBAT';
}

export const CONTROL_ACTIONS: ControlActionMeta[] = [
  { key: 'left', label: 'MOVE LEFT', group: 'MOVE' },
  { key: 'right', label: 'MOVE RIGHT', group: 'MOVE' },
  { key: 'up', label: 'JUMP', group: 'MOVE' },
  { key: 'down', label: 'DROP / CROUCH', group: 'MOVE' },
  { key: 'slash', label: 'SLASH / ART', group: 'COMBAT' },
  { key: 'upSlash', label: 'UP-SLASH', group: 'COMBAT' },
  { key: 'heavy', label: 'HEAVY STRIKE', group: 'COMBAT' },
  { key: 'lunge', label: 'DASH', group: 'COMBAT' },
];

const PROFILE_STORAGE_KEY = 'bladebound_profile';
const NAME_STORAGE_KEY = 'bladebound_name';
const BINDINGS_STORAGE_KEY = 'bladebound_keybindings_v2';

const VALID_AVATAR_IDS = new Set<string>(AVATAR_PRESETS.map((a) => a.id));
const ACTION_KEYS: Array<keyof PlayerInput> = CONTROL_ACTIONS.map((a) => a.key);

export function cloneDefaultScheme(scheme: ControlSchemeKey): KeyBindings {
  return { ...DEFAULT_KEY_BINDINGS[scheme] };
}

export function cloneDefaultBindings(): AllKeyBindings {
  return {
    primary: { ...DEFAULT_KEY_BINDINGS.primary },
    localP1: { ...DEFAULT_KEY_BINDINGS.localP1 },
    localP2: { ...DEFAULT_KEY_BINDINGS.localP2 },
  };
}

export function loadProfile(): PlayerProfile {
  try {
    const raw = localStorage.getItem(PROFILE_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PlayerProfile>;
      const fallbackName = localStorage.getItem(NAME_STORAGE_KEY) || DEFAULT_PROFILE.name;
      return {
        name:
          typeof parsed.name === 'string'
            ? parsed.name.slice(0, 12).toUpperCase()
            : fallbackName.slice(0, 12).toUpperCase(),
        description:
          typeof parsed.description === 'string'
            ? parsed.description.slice(0, 100)
            : DEFAULT_PROFILE.description,
        avatarId:
          typeof parsed.avatarId === 'string' && VALID_AVATAR_IDS.has(parsed.avatarId)
            ? (parsed.avatarId as AvatarId)
            : DEFAULT_PROFILE.avatarId,
      };
    }
    const legacyName = localStorage.getItem(NAME_STORAGE_KEY);
    if (legacyName) {
      return {
        ...DEFAULT_PROFILE,
        name: legacyName.slice(0, 12).toUpperCase(),
      };
    }
  } catch {
    // ignore storage errors
  }
  return { ...DEFAULT_PROFILE };
}

export function saveProfile(profile: PlayerProfile): void {
  const sanitized: PlayerProfile = {
    name: profile.name.slice(0, 12).toUpperCase(),
    description: profile.description.slice(0, 100),
    avatarId: VALID_AVATAR_IDS.has(profile.avatarId) ? profile.avatarId : DEFAULT_PROFILE.avatarId,
  };
  try {
    localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(sanitized));
    localStorage.setItem(NAME_STORAGE_KEY, sanitized.name);
  } catch {
    // ignore storage errors
  }
}

export function loadKeyBindings(): AllKeyBindings {
  const result = cloneDefaultBindings();
  try {
    const raw = localStorage.getItem(BINDINGS_STORAGE_KEY);
    if (!raw) return result;
    const parsed = JSON.parse(raw) as Partial<Record<ControlSchemeKey, Partial<KeyBindings>>>;
    for (const scheme of ['primary', 'localP1', 'localP2'] as ControlSchemeKey[]) {
      const savedScheme = parsed[scheme];
      if (!savedScheme || typeof savedScheme !== 'object') continue;
      for (const action of ACTION_KEYS) {
        const val = savedScheme[action];
        if (typeof val === 'string' && val.length > 0 && val.length <= 24) {
          result[scheme][action] = val;
        }
      }
    }
  } catch {
    // ignore storage errors
  }
  return result;
}

export function saveKeyBindings(bindings: AllKeyBindings): void {
  try {
    localStorage.setItem(BINDINGS_STORAGE_KEY, JSON.stringify(bindings));
  } catch {
    // ignore storage errors
  }
}

export function formatKeyCode(code: string): string {
  if (!code) return 'NONE';
  switch (code) {
    case 'ArrowLeft':
      return '←';
    case 'ArrowRight':
      return '→';
    case 'ArrowUp':
      return '↑';
    case 'ArrowDown':
      return '↓';
    case 'Space':
      return 'SPACE';
    case 'Enter':
      return 'ENTER';
    case 'NumpadEnter':
      return 'NUM ENT';
    case 'ShiftLeft':
      return 'L-SHIFT';
    case 'ShiftRight':
      return 'R-SHIFT';
    case 'ControlLeft':
      return 'L-CTRL';
    case 'ControlRight':
      return 'R-CTRL';
    case 'AltLeft':
      return 'L-ALT';
    case 'AltRight':
      return 'R-ALT';
    case 'MetaLeft':
      return 'L-META';
    case 'MetaRight':
      return 'R-META';
    case 'Backspace':
      return 'BKSP';
    case 'Tab':
      return 'TAB';
    case 'CapsLock':
      return 'CAPS';
    case 'Slash':
      return '/';
    case 'Backslash':
      return '\\';
    case 'Period':
      return '.';
    case 'Comma':
      return ',';
    case 'Semicolon':
      return ';';
    case 'Quote':
      return "'";
    case 'BracketLeft':
      return '[';
    case 'BracketRight':
      return ']';
    case 'Minus':
      return '-';
    case 'Equal':
      return '=';
    case 'Backquote':
      return '`';
    case 'Delete':
      return 'DEL';
    case 'Insert':
      return 'INS';
    case 'PageUp':
      return 'PGUP';
    case 'PageDown':
      return 'PGDN';
    case 'Home':
      return 'HOME';
    case 'End':
      return 'END';
    default:
      break;
  }
  if (code.startsWith('Key') && code.length === 4) {
    return code.slice(3);
  }
  if (code.startsWith('Digit') && code.length === 6) {
    return code.slice(5);
  }
  if (code.startsWith('Numpad')) {
    return `NUM ${code.slice(6).toUpperCase()}`;
  }
  return code.toUpperCase().slice(0, 8);
}

export function getAvatarPreset(id: AvatarId): AvatarPreset {
  return AVATAR_PRESETS.find((a) => a.id === id) || AVATAR_PRESETS[0];
}

export function formatPrimaryHints(b: KeyBindings): string {
  const move = `${formatKeyCode(b.left)}${formatKeyCode(b.right)}${formatKeyCode(b.up)}${formatKeyCode(b.down)}`;
  return `${move} Move · Hold Back Block · ${formatKeyCode(b.slash)} Slash/Art · ${formatKeyCode(b.upSlash)} Rise · ${formatKeyCode(b.heavy)} Heavy · ${formatKeyCode(b.lunge)} Dash`;
}

export function formatLocalHints(p1: KeyBindings, p2: KeyBindings): string {
  const s1 = `P1: ${formatKeyCode(p1.left)}${formatKeyCode(p1.right)}${formatKeyCode(p1.up)}${formatKeyCode(p1.down)} + ${formatKeyCode(p1.slash)}/${formatKeyCode(p1.upSlash)}/${formatKeyCode(p1.heavy)}/${formatKeyCode(p1.lunge)}`;
  const s2 = `P2: ${formatKeyCode(p2.left)}${formatKeyCode(p2.right)}${formatKeyCode(p2.up)}${formatKeyCode(p2.down)} + ${formatKeyCode(p2.slash)}/${formatKeyCode(p2.upSlash)}/${formatKeyCode(p2.heavy)}/${formatKeyCode(p2.lunge)}`;
  return `${s1}  |  ${s2}  (Hold Back Block)`;
}
