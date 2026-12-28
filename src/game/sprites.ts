import type { AttackKind, FighterPose, FighterState, MatchState } from './types.ts';

export type SpriteSheetId =
  | 'default'
  | 'iron_brute'
  | 'crimson_fang'
  | 'shadow_shogun'
  | 'primal_blade'
  | 'blood_moon_rex'
  | 'crimson_bandit';

export interface SpriteCellAnchor {
  pivotX: number;
  footY: number;
}

export interface LoadedSpriteSheet {
  id: SpriteSheetId;
  url: string;
  image: HTMLImageElement;
  flashCanvas: HTMLCanvasElement | null;
  dashCanvas: HTMLCanvasElement | null;
  cols: number;
  rows: number;
  frameW: number;
  frameH: number;
  baseScale: number;
  anchors: SpriteCellAnchor[][];
}

export interface StripFrameCell {
  sx: number;
  sw: number;
  pivotX: number;
  footY: number;
  visibleH: number;
}

export interface LoadedSpriteStrip {
  url: string;
  image: HTMLImageElement;
  flashCanvas: HTMLCanvasElement | null;
  dashCanvas: HTMLCanvasElement | null;
  cols: number;
  rows: number;
  frameW: number;
  frameH: number;
  baseScale: number;
  avgVisibleH: number;
  anchors: SpriteCellAnchor[];
  cells?: StripFrameCell[];
}

const SHEET_URLS: Record<SpriteSheetId, string> = {
  default: '/sprites/ronin_sheet.png',
  iron_brute: '/sprites/iron_brute_sheet.png',
  crimson_fang: '/sprites/crimson_fang_sheet.png',
  shadow_shogun: '/sprites/shadow_shogun_sheet.png',
  primal_blade: '/sprites/primal_blade_sheet.png',
  blood_moon_rex: '/sprites/blood_moon_rex_sheet.png',
  crimson_bandit: '/sprites/crimson_bandit_sheet.png',
};

const SHEET_BASE_SCALES: Record<SpriteSheetId, number> = {
  default: 0.165,
  iron_brute: 0.172,
  crimson_fang: 0.185,
  shadow_shogun: 0.198,
  primal_blade: 0.168,
  blood_moon_rex: 0.23,
  crimson_bandit: 0.165,
};

const DEFAULT_ANCHORS: SpriteCellAnchor[][] = [
  [
    { pivotX: 169, footY: 345 },
    { pivotX: 235, footY: 344 },
    { pivotX: 234, footY: 345 },
    { pivotX: 101, footY: 315 },
  ],
  [
    { pivotX: 135, footY: 342 },
    { pivotX: 73, footY: 339 },
    { pivotX: 151, footY: 341 },
    { pivotX: 73, footY: 338 },
  ],
];

const SHEET_ANCHORS: Record<SpriteSheetId, SpriteCellAnchor[][]> = {
  default: DEFAULT_ANCHORS,
  iron_brute: DEFAULT_ANCHORS,
  crimson_fang: DEFAULT_ANCHORS,
  shadow_shogun: [
    [
      { pivotX: 175, footY: 340 },
      { pivotX: 167, footY: 338 },
      { pivotX: 216, footY: 377 },
      { pivotX: 111, footY: 322 },
    ],
    [
      { pivotX: 156, footY: 344 },
      { pivotX: 142, footY: 344 },
      { pivotX: 191, footY: 347 },
      { pivotX: 166, footY: 344 },
    ],
  ],
  primal_blade: DEFAULT_ANCHORS,
  blood_moon_rex: [
    [
      { pivotX: 168, footY: 377 },
      { pivotX: 168, footY: 377 },
      { pivotX: 168, footY: 377 },
      { pivotX: 168, footY: 377 },
    ],
    [
      { pivotX: 168, footY: 377 },
      { pivotX: 168, footY: 377 },
      { pivotX: 168, footY: 377 },
      { pivotX: 168, footY: 377 },
    ],
  ],
  crimson_bandit: DEFAULT_ANCHORS,
};

const loadedSheets = new Map<SpriteSheetId, LoadedSpriteSheet>();
let roninRunStrip: LoadedSpriteStrip | null = null;
let roninIdleMetaStrip: LoadedSpriteStrip | null = null;
let roninAttacksStrip: LoadedSpriteStrip | null = null;
let roninAirHurtStrip: LoadedSpriteStrip | null = null;
let crimsonBanditIdleMetaStrip: LoadedSpriteStrip | null = null;
let crimsonBanditRunStrip: LoadedSpriteStrip | null = null;
let crimsonBanditAttacksStrip: LoadedSpriteStrip | null = null;
let crimsonBanditAirHurtStrip: LoadedSpriteStrip | null = null;
let ironBruteIdleMetaStrip: LoadedSpriteStrip | null = null;
let ironBruteRunStrip: LoadedSpriteStrip | null = null;
let ironBruteAttacksStrip: LoadedSpriteStrip | null = null;
let ironBruteAirHurtStrip: LoadedSpriteStrip | null = null;
let crimsonFangIdleMetaStrip: LoadedSpriteStrip | null = null;
let crimsonFangRunStrip: LoadedSpriteStrip | null = null;
let crimsonFangAttacksStrip: LoadedSpriteStrip | null = null;
let crimsonFangAirHurtStrip: LoadedSpriteStrip | null = null;
let shadowShogunIdleMetaStrip: LoadedSpriteStrip | null = null;
let shadowShogunRunStrip: LoadedSpriteStrip | null = null;
let shadowShogunAttacksStrip: LoadedSpriteStrip | null = null;
let shadowShogunAirHurtStrip: LoadedSpriteStrip | null = null;
let primalBladeIdleMetaStrip: LoadedSpriteStrip | null = null;
let primalBladeRunStrip: LoadedSpriteStrip | null = null;
let primalBladeAttacksStrip: LoadedSpriteStrip | null = null;
let primalBladeAirHurtStrip: LoadedSpriteStrip | null = null;
let bloodMoonRexWalkStrip: LoadedSpriteStrip | null = null;
let bloodMoonRexAttacksStrip: LoadedSpriteStrip | null = null;
let bloodMoonRexPhase2Strip: LoadedSpriteStrip | null = null;
let roninIdleWorldH: number | null = null;
let preloadStarted = false;

const RONIN_RUN_URL = '/sprites/ronin_run.png';
const RONIN_IDLE_META_URL = '/sprites/ronin_idle_meta.png';
const RONIN_ATTACKS_URL = '/sprites/ronin_attacks.png';
const RONIN_AIR_HURT_URL = '/sprites/ronin_air_hurt.png';
const CRIMSON_BANDIT_IDLE_META_URL = '/sprites/crimson_bandit_idle_meta.png';
const CRIMSON_BANDIT_RUN_URL = '/sprites/crimson_bandit_run.png';
const CRIMSON_BANDIT_ATTACKS_URL = '/sprites/crimson_bandit_attacks.png';
const CRIMSON_BANDIT_AIR_HURT_URL = '/sprites/crimson_bandit_air_hurt.png';
const IRON_BRUTE_IDLE_META_URL = '/sprites/iron_brute_idle_meta.png';
const IRON_BRUTE_RUN_URL = '/sprites/iron_brute_run.png';
const IRON_BRUTE_ATTACKS_URL = '/sprites/iron_brute_attacks.png';
const IRON_BRUTE_AIR_HURT_URL = '/sprites/iron_brute_air_hurt.png';
const CRIMSON_FANG_IDLE_META_URL = '/sprites/crimson_fang_idle_meta.png';
const CRIMSON_FANG_RUN_URL = '/sprites/crimson_fang_run.png';
const CRIMSON_FANG_ATTACKS_URL = '/sprites/crimson_fang_attacks.png';
const CRIMSON_FANG_AIR_HURT_URL = '/sprites/crimson_fang_air_hurt.png';
const SHADOW_SHOGUN_IDLE_META_URL = '/sprites/shadow_shogun_idle_meta.png';
const SHADOW_SHOGUN_RUN_URL = '/sprites/shadow_shogun_run.png';
const SHADOW_SHOGUN_ATTACKS_URL = '/sprites/shadow_shogun_attacks.png';
const SHADOW_SHOGUN_AIR_HURT_URL = '/sprites/shadow_shogun_air_hurt.png';
const PRIMAL_BLADE_IDLE_META_URL = '/sprites/primal_blade_idle_meta.png';
const PRIMAL_BLADE_RUN_URL = '/sprites/primal_blade_run.png';
const PRIMAL_BLADE_ATTACKS_URL = '/sprites/primal_blade_attacks.png';
const PRIMAL_BLADE_AIR_HURT_URL = '/sprites/primal_blade_air_hurt.png';
const BLOOD_MOON_REX_WALK_URL = '/sprites/blood_moon_rex_walk.png';
const BLOOD_MOON_REX_ATTACKS_URL = '/sprites/blood_moon_rex_attacks.png';
const BLOOD_MOON_REX_PHASE2_URL = '/sprites/blood_moon_rex_phase2.png';
const FALLBACK_RONIN_IDLE_WORLD_H = 49.34;
const IRON_BRUTE_HEIGHT_MULT = 1.15;
const CRIMSON_FANG_HEIGHT_MULT = 1.15;
const SHADOW_SHOGUN_HEIGHT_MULT = 1.18;
const PRIMAL_BLADE_HEIGHT_MULT = 1.135;
const BLOOD_MOON_REX_WALK_HEIGHT_MULT = 2.08;

function processTransparency(img: HTMLImageElement, cols = 4, rows = 2): HTMLImageElement {
  if (typeof document === 'undefined') return img;
  const w = img.naturalWidth || img.width;
  const h = img.naturalHeight || img.height;
  if (w <= 0 || h <= 0) return img;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return img;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(img, 0, 0);
  const imgData = ctx.getImageData(0, 0, w, h);
  const data = imgData.data;

  // Sample all 4 outer corners to auto-detect background mode
  const cornerIndices = [
    0,
    (w - 1) * 4,
    (h - 1) * w * 4,
    ((h - 1) * w + (w - 1)) * 4,
  ];
  let transparentCorners = 0;
  let whiteCorners = 0;
  let blackCorners = 0;
  for (const p of cornerIndices) {
    const r = data[p];
    const g = data[p + 1];
    const b = data[p + 2];
    const a = data[p + 3];
    if (a < 20) {
      transparentCorners++;
    } else {
      const minC = Math.min(r, g, b);
      const maxC = Math.max(r, g, b);
      const sat = maxC - minC;
      if (minC > 200 && sat < 32) whiteCorners++;
      else if (maxC < 24) blackCorners++;
    }
  }

  let mode: 'transparent' | 'white' | 'black' | 'none' = 'none';
  if (transparentCorners === 4) {
    mode = 'transparent';
  } else if (whiteCorners > 0 && whiteCorners >= blackCorners) {
    mode = 'white';
  } else if (blackCorners > 0) {
    mode = 'black';
  }

  if (mode === 'none') {
    return img;
  }

  const runOuterFloodFill = (isBgPixel: (p: number) => boolean) => {
    const visited = new Uint8Array(w * h);
    const queue: number[] = [];

    const pushIfBg = (x: number, y: number) => {
      if (x < 0 || x >= w || y < 0 || y >= h) return;
      const idx = y * w + x;
      if (visited[idx]) return;
      visited[idx] = 1;
      const p = idx * 4;
      if (data[p + 3] > 0 && isBgPixel(p)) {
        queue.push(idx);
      }
    };

    for (let x = 0; x < w; x++) {
      pushIfBg(x, 0);
      pushIfBg(x, h - 1);
    }
    for (let y = 0; y < h; y++) {
      pushIfBg(0, y);
      pushIfBg(w - 1, y);
    }

    const cellW = w / cols;
    const cellH = h / rows;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const cx = Math.round(c * cellW);
        const cy = Math.round(r * cellH);
        const cw = Math.round(cellW);
        const ch = Math.round(cellH);
        const xEnd = Math.min(w - 1, cx + cw - 1);
        const yEnd = Math.min(h - 1, cy + ch - 1);
        for (let x = cx; x <= xEnd; x++) {
          pushIfBg(x, cy);
          pushIfBg(x, yEnd);
        }
        for (let y = cy; y <= yEnd; y++) {
          pushIfBg(cx, y);
          pushIfBg(xEnd, y);
        }
      }
    }

    let head = 0;
    while (head < queue.length) {
      const idx = queue[head++];
      const x = idx % w;
      const y = (idx / w) | 0;
      data[idx * 4 + 3] = 0;

      if (x > 0) pushIfBg(x - 1, y);
      if (x < w - 1) pushIfBg(x + 1, y);
      if (y > 0) pushIfBg(x, y - 1);
      if (y < h - 1) pushIfBg(x, y + 1);
    }
  };

  let modified = false;

  if (mode === 'white') {
    runOuterFloodFill((p) => {
      const r = data[p], g = data[p + 1], b = data[p + 2];
      const minC = Math.min(r, g, b);
      const maxC = Math.max(r, g, b);
      return minC > 200 && maxC - minC < 32;
    });

    // Trapped-pocket cleanup: clear enclosed neutral white pockets >= 12px while keeping 2-8px eye whites / glints
    const pocketVisited = new Uint8Array(w * h);
    const total = w * h;
    for (let start = 0; start < total; start++) {
      if (pocketVisited[start]) continue;
      const sp = start * 4;
      if (data[sp + 3] === 0) continue;
      const sr = data[sp], sg = data[sp + 1], sb = data[sp + 2];
      const sMin = Math.min(sr, sg, sb);
      const sMax = Math.max(sr, sg, sb);
      if (!(sMin > 220 && sMax - sMin < 24)) continue;

      const comp: number[] = [start];
      pocketVisited[start] = 1;
      let head = 0;
      while (head < comp.length) {
        const idx = comp[head++];
        const x = idx % w;
        const y = (idx / w) | 0;
        const tryPush = (nx: number, ny: number) => {
          const nIdx = ny * w + nx;
          if (pocketVisited[nIdx]) return;
          const np = nIdx * 4;
          if (data[np + 3] === 0) return;
          const nr = data[np], ng = data[np + 1], nb = data[np + 2];
          const nMin = Math.min(nr, ng, nb);
          const nMax = Math.max(nr, ng, nb);
          if (nMin > 220 && nMax - nMin < 24) {
            pocketVisited[nIdx] = 1;
            comp.push(nIdx);
          }
        };
        if (x > 0) tryPush(x - 1, y);
        if (x < w - 1) tryPush(x + 1, y);
        if (y > 0) tryPush(x, y - 1);
        if (y < h - 1) tryPush(x, y + 1);
      }

      if (comp.length >= 12) {
        for (let i = 0; i < comp.length; i++) {
          data[comp[i] * 4 + 3] = 0;
        }
      }
    }
    modified = true;
  } else if (mode === 'black') {
    // Black-background mode: outer + cell-border flood-fill only (no trapped-pocket removal so dark outlines stay solid)
    runOuterFloodFill((p) => {
      const r = data[p], g = data[p + 1], b = data[p + 2];
      return Math.max(r, g, b) < 20;
    });
    modified = true;
  }

  // Snapshot transparency before 1-pass edge defringe so cleanup never cascades inward
  const total = w * h;
  const wasTransparent = new Uint8Array(total);
  for (let i = 0; i < total; i++) {
    if (data[i * 4 + 3] < 20) wasTransparent[i] = 1;
  }

  if (mode === 'white' || mode === 'transparent') {
    for (let y = 0; y < h; y++) {
      const rowOff = y * w;
      for (let x = 0; x < w; x++) {
        const idx = rowOff + x;
        if (wasTransparent[idx]) continue;
        const touchesTransparent =
          (x > 0 && wasTransparent[idx - 1]) ||
          (x < w - 1 && wasTransparent[idx + 1]) ||
          (y > 0 && wasTransparent[idx - w]) ||
          (y < h - 1 && wasTransparent[idx + w]);
        if (!touchesTransparent) continue;
        const p = idx * 4;
        const r = data[p], g = data[p + 1], b = data[p + 2];
        const minC = Math.min(r, g, b);
        const maxC = Math.max(r, g, b);
        const sat = maxC - minC;
        if (minC > 195 && sat < 34) {
          data[p + 3] = 0;
          modified = true;
        } else if (minC > 155 && sat < 28) {
          data[p + 3] = Math.round(data[p + 3] * 0.35);
          modified = true;
        }
      }
    }
  } else if (mode === 'black') {
    for (let y = 0; y < h; y++) {
      const rowOff = y * w;
      for (let x = 0; x < w; x++) {
        const idx = rowOff + x;
        if (wasTransparent[idx]) continue;
        const touchesTransparent =
          (x > 0 && wasTransparent[idx - 1]) ||
          (x < w - 1 && wasTransparent[idx + 1]) ||
          (y > 0 && wasTransparent[idx - w]) ||
          (y < h - 1 && wasTransparent[idx + w]);
        if (!touchesTransparent) continue;
        const p = idx * 4;
        const maxC = Math.max(data[p], data[p + 1], data[p + 2]);
        if (maxC < 14) {
          data[p + 3] = 0;
          modified = true;
        }
      }
    }
  }

  if (!modified) {
    return img;
  }

  ctx.putImageData(imgData, 0, 0);
  const newImg = new Image();
  newImg.src = canvas.toDataURL('image/png');
  return newImg;
}

function buildTintedSilhouette(img: HTMLImageElement, color: string): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const w = img.naturalWidth || img.width;
  const h = img.naturalHeight || img.height;
  if (w <= 0 || h <= 0) return null;
  const off = document.createElement('canvas');
  off.width = w;
  off.height = h;
  const octx = off.getContext('2d');
  if (!octx) return null;
  octx.imageSmoothingEnabled = false;
  octx.drawImage(img, 0, 0);
  octx.globalCompositeOperation = 'source-in';
  octx.fillStyle = color;
  octx.fillRect(0, 0, w, h);
  octx.globalCompositeOperation = 'source-over';
  return off;
}

function measureOpaqueCellBounds(
  img: HTMLImageElement,
  cols: number,
  rows: number,
  col: number,
  row: number,
): { pivotX: number; footY: number; visibleH: number } | null {
  if (typeof document === 'undefined') return null;
  const w = img.naturalWidth || img.width;
  const h = img.naturalHeight || img.height;
  if (w <= 0 || h <= 0) return null;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(img, 0, 0);
  const x0 = Math.round((col * w) / cols);
  const x1 = Math.round(((col + 1) * w) / cols);
  const y0 = Math.round((row * h) / rows);
  const y1 = Math.round(((row + 1) * h) / rows);
  const cw = x1 - x0;
  const ch = y1 - y0;
  if (cw <= 0 || ch <= 0) return null;
  const data = ctx.getImageData(x0, y0, cw, ch).data;
  let minX = cw;
  let maxX = -1;
  let minY = ch;
  let maxY = -1;
  for (let y = 0; y < ch; y++) {
    for (let x = 0; x < cw; x++) {
      if (data[(y * cw + x) * 4 + 3] > 20) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < minX || maxY < minY) return null;
  return {
    pivotX: (minX + maxX) * 0.5,
    footY: maxY,
    visibleH: maxY - minY + 1,
  };
}

function detectStripFrameCells(
  img: HTMLImageElement,
  cols: number,
  useFeetPivot = false,
  customRanges?: Array<{ x0: number; x1: number }>,
): StripFrameCell[] | null {
  if (typeof document === 'undefined') return null;
  const w = img.naturalWidth || img.width;
  const h = img.naturalHeight || img.height;
  if (w <= 0 || h <= 0) return null;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(img, 0, 0);
  const data = ctx.getImageData(0, 0, w, h).data;

  let ranges: Array<{ x0: number; x1: number }>;
  if (customRanges && customRanges.length === cols) {
    ranges = customRanges;
  } else {
    // Detect contiguous non-transparent horizontal spans so slightly overhanging sword tips are never clipped
    const spans: Array<{ x0: number; x1: number }> = [];
    let inSpan = false;
    let spanStart = 0;
    for (let x = 0; x < w; x++) {
      let hasOpaque = false;
      for (let y = 0; y < h; y++) {
        if (data[(y * w + x) * 4 + 3] > 20) {
          hasOpaque = true;
          break;
        }
      }
      if (hasOpaque && !inSpan) {
        spanStart = x;
        inSpan = true;
      } else if (!hasOpaque && inSpan) {
        spans.push({ x0: spanStart, x1: x - 1 });
        inSpan = false;
      }
    }
    if (inSpan) {
      spans.push({ x0: spanStart, x1: w - 1 });
    }

    ranges =
      spans.length === cols
        ? spans
        : Array.from({ length: cols }, (_, c) => ({
            x0: Math.round((c * w) / cols),
            x1: Math.round(((c + 1) * w) / cols) - 1,
          }));
  }

  const cells: StripFrameCell[] = [];
  for (const r of ranges) {
    let minX = r.x1;
    let maxX = r.x0 - 1;
    let minY = h;
    let maxY = -1;
    for (let y = 0; y < h; y++) {
      for (let x = r.x0; x <= r.x1; x++) {
        if (data[(y * w + x) * 4 + 3] > 20) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }
    if (maxX < minX || maxY < minY) {
      const sw = r.x1 - r.x0 + 1;
      cells.push({ sx: r.x0, sw, pivotX: sw * 0.5, footY: h * 0.87, visibleH: h * 0.6 });
    } else {
      const sx = minX;
      const sw = maxX - minX + 1;
      let pivotX = sw * 0.5;
      if (useFeetPivot) {
        // Anchor horizontally on the grounded sandals (bottom 12 px) so long blade thrusts don't shift the body back
        let fl = maxX;
        let fr = minX;
        const footTop = Math.max(minY, maxY - 12);
        for (let y = footTop; y <= maxY; y++) {
          for (let x = minX; x <= maxX; x++) {
            if (data[(y * w + x) * 4 + 3] > 20) {
              if (x < fl) fl = x;
              if (x > fr) fr = x;
            }
          }
        }
        if (fr >= fl) {
          pivotX = (fl + fr) * 0.5 - sx;
        }
      }
      cells.push({
        sx,
        sw,
        pivotX,
        footY: maxY,
        visibleH: maxY - minY + 1,
      });
    }
  }
  return cells;
}

function separateCrimsonFangAirHurtOverlap(srcImg: HTMLImageElement): HTMLImageElement {
  if (typeof document === 'undefined') return srcImg;
  const w = srcImg.naturalWidth || srcImg.width;
  const h = srcImg.naturalHeight || srcImg.height;
  if (w !== 1493 || h <= 0) return srcImg;
  // Frame 0's raised sword tip (x<=263, y=164..226) overlaps horizontally with
  // frame 1's somersault sword tip (x>=249, y=345..386); separate cleanly with a 30px gap.
  const gapShift = 30;
  const c = document.createElement('canvas');
  c.width = w + gapShift;
  c.height = h;
  const ctx = c.getContext('2d');
  if (!ctx) return srcImg;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(srcImg, 0, 0, 264, h, 0, 0, 264, h);
  ctx.clearRect(249, 300, 16, h - 300);
  ctx.drawImage(srcImg, 249, 0, w - 249, h, 249 + gapShift, 0, w - 249, h);
  ctx.clearRect(249 + gapShift, 0, 16, 260);
  const out = new Image();
  out.src = c.toDataURL('image/png');
  return out;
}

function loadCrimsonFangAirHurtStrip(): void {
  if (typeof Image === 'undefined') return;
  const img = new Image();
  img.decoding = 'async';
  img.onload = () => {
    const cols = 6;
    const rows = 1;
    const processed = processTransparency(img, cols, rows);
    const finalize = (cleanImg: HTMLImageElement) => {
      const sep = separateCrimsonFangAirHurtOverlap(cleanImg);
      const storeStrip = (finalImg: HTMLImageElement) => {
        const w = finalImg.naturalWidth || finalImg.width;
        const h = finalImg.naturalHeight || finalImg.height;
        if (w <= 0 || h <= 0) return;
        const frameW = w / cols;
        const frameH = h / rows;
        const splitRanges: Array<{ x0: number; x1: number }> | undefined =
          w === 1523
            ? [
                { x0: 27, x1: 263 },
                { x0: 279, x1: 493 },
                { x0: 515, x1: 719 },
                { x0: 739, x1: 1023 },
                { x0: 1040, x1: 1227 },
                { x0: 1241, x1: 1497 },
              ]
            : undefined;
        const cells = detectStripFrameCells(finalImg, cols, false, splitRanges);
        const anchors: SpriteCellAnchor[] = cells
          ? cells.map((c) => ({ pivotX: c.pivotX, footY: c.footY }))
          : Array.from({ length: cols }, () => ({ pivotX: frameW * 0.5, footY: frameH * 0.72 }));
        // Measure reference height from non-KO frames (0..4 median) so horizontal KO doesn't inflate scale
        let refVisibleH = frameH * 0.35;
        if (cells && cells.length >= 5) {
          const sorted = cells
            .slice(0, 5)
            .map((c) => c.visibleH)
            .sort((a, b) => a - b);
          refVisibleH = sorted[Math.floor(sorted.length / 2)];
        }
        const targetWorldH =
          (roninIdleWorldH ?? FALLBACK_RONIN_IDLE_WORLD_H) * CRIMSON_FANG_HEIGHT_MULT;
        crimsonFangAirHurtStrip = {
          url: CRIMSON_FANG_AIR_HURT_URL,
          image: finalImg,
          flashCanvas: buildTintedSilhouette(finalImg, '#ffffff'),
          dashCanvas: buildTintedSilhouette(finalImg, '#ff6e59'),
          cols,
          rows,
          frameW,
          frameH,
          baseScale: targetWorldH / refVisibleH,
          avgVisibleH: refVisibleH,
          anchors,
          cells: cells ?? undefined,
        };
      };
      if (sep instanceof HTMLImageElement && sep.complete) {
        storeStrip(sep);
      } else {
        sep.onload = () => storeStrip(sep);
      }
    };
    if (processed instanceof HTMLImageElement && processed.complete) {
      finalize(processed);
    } else {
      processed.onload = () => finalize(processed);
    }
  };
  img.src = CRIMSON_FANG_AIR_HURT_URL;
}

function separateCrimsonFangAttacksOverlap(srcImg: HTMLImageElement): HTMLImageElement {
  if (typeof document === 'undefined') return srcImg;
  const w = srcImg.naturalWidth || srcImg.width;
  const h = srcImg.naturalHeight || srcImg.height;
  if (w !== 1493 || h <= 0) return srcImg;
  // Separate frame 0/1 (slash arc x<=305 y<=335 vs cape x>=299 y>=356)
  // and frame 4/5 (spark x<=1226 y>=390 vs cape x>=1213 y<=331) with clean 20px gaps.
  const gap1 = 20;
  const gap2 = 20;
  const c = document.createElement('canvas');
  c.width = w + gap1 + gap2;
  c.height = h;
  const ctx = c.getContext('2d');
  if (!ctx) return srcImg;
  ctx.imageSmoothingEnabled = false;
  // Frame 0 (x=0..305), clearing frame 1's cape tip (x=299..305, y>=345)
  ctx.drawImage(srcImg, 0, 0, 306, h, 0, 0, 306, h);
  ctx.clearRect(299, 345, 8, h - 345);
  // Frames 1..4 (x=299..1226) shifted by +gap1
  ctx.drawImage(srcImg, 299, 0, 928, h, 299 + gap1, 0, 928, h);
  ctx.clearRect(299 + gap1, 0, 8, 342);
  ctx.clearRect(1213 + gap1, 0, 14, 355);
  // Frame 5 (x=1213..w) shifted by +gap1+gap2
  ctx.drawImage(srcImg, 1213, 0, w - 1213, h, 1213 + gap1 + gap2, 0, w - 1213, h);
  ctx.clearRect(1213 + gap1 + gap2, 360, 15, h - 360);
  const out = new Image();
  out.src = c.toDataURL('image/png');
  return out;
}

function loadCrimsonFangAttacksStrip(): void {
  if (typeof Image === 'undefined') return;
  const img = new Image();
  img.decoding = 'async';
  img.onload = () => {
    const cols = 6;
    const rows = 1;
    const processed = processTransparency(img, cols, rows);
    const finalize = (cleanImg: HTMLImageElement) => {
      const sep = separateCrimsonFangAttacksOverlap(cleanImg);
      const storeStrip = (finalImg: HTMLImageElement) => {
        const w = finalImg.naturalWidth || finalImg.width;
        const h = finalImg.naturalHeight || finalImg.height;
        if (w <= 0 || h <= 0) return;
        const frameW = w / cols;
        const frameH = h / rows;
        const splitRanges: Array<{ x0: number; x1: number }> | undefined =
          w === 1533
            ? [
                { x0: 26, x1: 305 },
                { x0: 319, x1: 551 },
                { x0: 557, x1: 765 },
                { x0: 798, x1: 955 },
                { x0: 959, x1: 1246 },
                { x0: 1253, x1: 1504 },
              ]
            : undefined;
        const cells = detectStripFrameCells(finalImg, cols, true, splitRanges);
        if (w === 1533 && cells && cells[4]) {
          // Anchor frame 4 (slam) on boots ([966..1108] -> [986..1128] after shift) rather than the spark
          cells[4].pivotX = 98;
        }
        const anchors: SpriteCellAnchor[] = cells
          ? cells.map((c) => ({ pivotX: c.pivotX, footY: c.footY }))
          : Array.from({ length: cols }, () => ({ pivotX: frameW * 0.5, footY: frameH * 0.71 }));
        // Scale from grounded stance frames (0 & 4) so overhead arcs & flames don't shrink his body
        const refVisibleH =
          cells && cells.length >= 5
            ? (cells[0].visibleH + cells[4].visibleH) * 0.5
            : frameH * 0.315;
        const targetWorldH =
          (roninIdleWorldH ?? FALLBACK_RONIN_IDLE_WORLD_H) * CRIMSON_FANG_HEIGHT_MULT;
        crimsonFangAttacksStrip = {
          url: CRIMSON_FANG_ATTACKS_URL,
          image: finalImg,
          flashCanvas: buildTintedSilhouette(finalImg, '#ffffff'),
          dashCanvas: buildTintedSilhouette(finalImg, '#ff6e59'),
          cols,
          rows,
          frameW,
          frameH,
          baseScale: targetWorldH / refVisibleH,
          avgVisibleH: refVisibleH,
          anchors,
          cells: cells ?? undefined,
        };
      };
      if (sep instanceof HTMLImageElement && sep.complete) {
        storeStrip(sep);
      } else {
        sep.onload = () => storeStrip(sep);
      }
    };
    if (processed instanceof HTMLImageElement && processed.complete) {
      finalize(processed);
    } else {
      processed.onload = () => finalize(processed);
    }
  };
  img.src = CRIMSON_FANG_ATTACKS_URL;
}

function loadCrimsonFangRunStrip(): void {
  if (typeof Image === 'undefined') return;
  const img = new Image();
  img.decoding = 'async';
  img.onload = () => {
    const cols = 6;
    const rows = 1;
    const processed = processTransparency(img, cols, rows);
    const storeStrip = (finalImg: HTMLImageElement) => {
      const w = finalImg.naturalWidth || finalImg.width;
      const h = finalImg.naturalHeight || finalImg.height;
      if (w <= 0 || h <= 0) return;
      const frameW = w / cols;
      const frameH = h / rows;
      const cells = detectStripFrameCells(finalImg, cols, false);
      const anchors: SpriteCellAnchor[] = cells
        ? cells.map((c) => ({ pivotX: c.pivotX, footY: c.footY }))
        : Array.from({ length: cols }, () => ({ pivotX: frameW * 0.5, footY: frameH * 0.71 }));
      const avgVisibleH =
        cells && cells.length > 0
          ? cells.reduce((acc, c) => acc + c.visibleH, 0) / cells.length
          : frameH * 0.37;
      const targetWorldH =
        (roninIdleWorldH ?? FALLBACK_RONIN_IDLE_WORLD_H) * CRIMSON_FANG_HEIGHT_MULT;
      crimsonFangRunStrip = {
        url: CRIMSON_FANG_RUN_URL,
        image: finalImg,
        flashCanvas: buildTintedSilhouette(finalImg, '#ffffff'),
        dashCanvas: buildTintedSilhouette(finalImg, '#ff6e59'),
        cols,
        rows,
        frameW,
        frameH,
        baseScale: targetWorldH / avgVisibleH,
        avgVisibleH,
        anchors,
        cells: cells ?? undefined,
      };
    };
    if (processed instanceof HTMLImageElement && processed.complete) {
      storeStrip(processed);
    } else {
      processed.onload = () => storeStrip(processed);
    }
  };
  img.src = CRIMSON_FANG_RUN_URL;
}

function separateCrimsonFangIdleMetaOverlap(srcImg: HTMLImageElement): HTMLImageElement {
  if (typeof document === 'undefined') return srcImg;
  const w = srcImg.naturalWidth || srcImg.width;
  const h = srcImg.naturalHeight || srcImg.height;
  if (w !== 1493 || h <= 0) return srcImg;
  // Frame 0's crimson sword tip (x<=367, y=466..480) overlaps horizontally with frame 1's cape (x>=364, y=381..401).
  const gapShift = 20;
  const c = document.createElement('canvas');
  c.width = w + gapShift;
  c.height = h;
  const ctx = c.getContext('2d');
  if (!ctx) return srcImg;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(srcImg, 0, 0, 368, h, 0, 0, 368, h);
  ctx.clearRect(364, 0, 4, 440);
  ctx.drawImage(srcImg, 364, 0, w - 364, h, 364 + gapShift, 0, w - 364, h);
  ctx.clearRect(364 + gapShift, 450, 4, h - 450);
  const out = new Image();
  out.src = c.toDataURL('image/png');
  return out;
}

function loadCrimsonFangIdleMetaStrip(): void {
  if (typeof Image === 'undefined') return;
  const img = new Image();
  img.decoding = 'async';
  img.onload = () => {
    const cols = 4;
    const rows = 1;
    const processed = processTransparency(img, cols, rows);
    const finalize = (cleanImg: HTMLImageElement) => {
      const sep = separateCrimsonFangIdleMetaOverlap(cleanImg);
      const storeStrip = (finalImg: HTMLImageElement) => {
        const w = finalImg.naturalWidth || finalImg.width;
        const h = finalImg.naturalHeight || finalImg.height;
        if (w <= 0 || h <= 0) return;
        const frameW = w / cols;
        const frameH = h / rows;
        const splitRanges: Array<{ x0: number; x1: number }> | undefined =
          w === 1513
            ? [
                { x0: 33, x1: 367 },
                { x0: 384, x1: 758 },
                { x0: 759, x1: 1088 },
                { x0: 1113, x1: 1473 },
              ]
            : undefined;
        const cells = detectStripFrameCells(finalImg, cols, true, splitRanges);
        const anchors: SpriteCellAnchor[] = cells
          ? cells.map((c) => ({ pivotX: c.pivotX, footY: c.footY }))
          : Array.from({ length: cols }, () => ({ pivotX: frameW * 0.5, footY: frameH * 0.86 }));
        // Normal fighter height (~55–60 world px) based on idle frames 0 & 1; L4 boss scales up in renderer.ts
        const avgVisibleH =
          cells && cells.length >= 2
            ? (cells[0].visibleH + cells[1].visibleH) * 0.5
            : cells && cells.length > 0
              ? cells.reduce((acc, c) => acc + c.visibleH, 0) / cells.length
              : frameH * 0.67;
        const targetWorldH =
          (roninIdleWorldH ?? FALLBACK_RONIN_IDLE_WORLD_H) * CRIMSON_FANG_HEIGHT_MULT;
        crimsonFangIdleMetaStrip = {
          url: CRIMSON_FANG_IDLE_META_URL,
          image: finalImg,
          flashCanvas: buildTintedSilhouette(finalImg, '#ffffff'),
          dashCanvas: buildTintedSilhouette(finalImg, '#ff6e59'),
          cols,
          rows,
          frameW,
          frameH,
          baseScale: targetWorldH / avgVisibleH,
          avgVisibleH,
          anchors,
          cells: cells ?? undefined,
        };
      };
      if (sep instanceof HTMLImageElement && sep.complete) {
        storeStrip(sep);
      } else {
        sep.onload = () => storeStrip(sep);
      }
    };
    if (processed instanceof HTMLImageElement && processed.complete) {
      finalize(processed);
    } else {
      processed.onload = () => finalize(processed);
    }
  };
  img.src = CRIMSON_FANG_IDLE_META_URL;
}

function separateShadowShogunIdleMetaOverlap(srcImg: HTMLImageElement): HTMLImageElement {
  if (typeof document === 'undefined') return srcImg;
  const w = srcImg.naturalWidth || srcImg.width;
  const h = srcImg.naturalHeight || srcImg.height;
  if (w !== 1493 || h <= 0) return srcImg;
  // Frame 2's glowing cyan sword tip (x=1060..1092, y=170..226) overlaps horizontally
  // with frame 3's flowing cape (x=1074..1130, y=338..553), with a clean vertical gap at y=227..337.
  const gapShift = 30;
  const c = document.createElement('canvas');
  c.width = w + gapShift;
  c.height = h;
  const ctx = c.getContext('2d');
  if (!ctx) return srcImg;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(srcImg, 0, 0, 1105, h, 0, 0, 1105, h);
  ctx.clearRect(1068, 280, 37, h - 280);
  ctx.drawImage(srcImg, 1068, 280, w - 1068, h - 280, 1068 + gapShift, 280, w - 1068, h - 280);
  ctx.drawImage(srcImg, 1105, 0, w - 1105, 280, 1105 + gapShift, 0, w - 1105, 280);
  const out = new Image();
  out.src = c.toDataURL('image/png');
  return out;
}

function loadShadowShogunIdleMetaStrip(): void {
  if (typeof Image === 'undefined') return;
  const img = new Image();
  img.decoding = 'async';
  img.onload = () => {
    const cols = 4;
    const rows = 1;
    const processed = processTransparency(img, cols, rows);
    const finalize = (cleanImg: HTMLImageElement) => {
      const sep = separateShadowShogunIdleMetaOverlap(cleanImg);
      const storeStrip = (finalImg: HTMLImageElement) => {
        const w = finalImg.naturalWidth || finalImg.width;
        const h = finalImg.naturalHeight || finalImg.height;
        if (w <= 0 || h <= 0) return;
        const frameW = w / cols;
        const frameH = h / rows;
        const splitRanges: Array<{ x0: number; x1: number }> | undefined =
          w === 1523
            ? [
                { x0: 42, x1: 362 },
                { x0: 396, x1: 724 },
                { x0: 747, x1: 1092 },
                { x0: 1104, x1: 1481 },
              ]
            : undefined;
        const cells = detectStripFrameCells(finalImg, cols, true, splitRanges);
        const anchors: SpriteCellAnchor[] = cells
          ? cells.map((c) => ({ pivotX: c.pivotX, footY: c.footY }))
          : Array.from({ length: cols }, () => ({ pivotX: frameW * 0.5, footY: frameH * 0.86 }));
        // Normal fighter height (~56–62 world px) based on idle frames 0 & 1; Boss 2 scales up in renderer.ts
        const avgVisibleH =
          cells && cells.length >= 2
            ? (cells[0].visibleH + cells[1].visibleH) * 0.5
            : cells && cells.length > 0
              ? cells.reduce((acc, c) => acc + c.visibleH, 0) / cells.length
              : frameH * 0.66;
        const targetWorldH =
          (roninIdleWorldH ?? FALLBACK_RONIN_IDLE_WORLD_H) * SHADOW_SHOGUN_HEIGHT_MULT;
        shadowShogunIdleMetaStrip = {
          url: SHADOW_SHOGUN_IDLE_META_URL,
          image: finalImg,
          flashCanvas: buildTintedSilhouette(finalImg, '#ffffff'),
          dashCanvas: buildTintedSilhouette(finalImg, '#70e8ff'),
          cols,
          rows,
          frameW,
          frameH,
          baseScale: targetWorldH / avgVisibleH,
          avgVisibleH,
          anchors,
          cells: cells ?? undefined,
        };
      };
      if (sep instanceof HTMLImageElement && sep.complete) {
        storeStrip(sep);
      } else {
        sep.onload = () => storeStrip(sep);
      }
    };
    if (processed instanceof HTMLImageElement && processed.complete) {
      finalize(processed);
    } else {
      processed.onload = () => finalize(processed);
    }
  };
  img.src = SHADOW_SHOGUN_IDLE_META_URL;
}

function loadShadowShogunRunStrip(): void {
  if (typeof Image === 'undefined') return;
  const img = new Image();
  img.decoding = 'async';
  img.onload = () => {
    const cols = 6;
    const rows = 1;
    const processed = processTransparency(img, cols, rows);
    const storeStrip = (finalImg: HTMLImageElement) => {
      const w = finalImg.naturalWidth || finalImg.width;
      const h = finalImg.naturalHeight || finalImg.height;
      if (w <= 0 || h <= 0) return;
      const frameW = w / cols;
      const frameH = h / rows;
      // Exact cell ranges to preserve frame 4's left cape wisp (starts at x=992, 3px left of uniform boundary 995)
      const splitRanges: Array<{ x0: number; x1: number }> | undefined =
        w === 1493
          ? [
              { x0: 23, x1: 243 },
              { x0: 272, x1: 480 },
              { x0: 515, x1: 725 },
              { x0: 755, x1: 974 },
              { x0: 992, x1: 1212 },
              { x0: 1246, x1: 1457 },
            ]
          : undefined;
      const cells = detectStripFrameCells(finalImg, cols, false, splitRanges);
      const anchors: SpriteCellAnchor[] = cells
        ? cells.map((c) => ({ pivotX: c.pivotX, footY: c.footY }))
        : Array.from({ length: cols }, () => ({ pivotX: frameW * 0.5, footY: frameH * 0.69 }));
      const avgVisibleH =
        cells && cells.length > 0
          ? cells.reduce((acc, c) => acc + c.visibleH, 0) / cells.length
          : frameH * 0.36;
      const targetWorldH =
        (roninIdleWorldH ?? FALLBACK_RONIN_IDLE_WORLD_H) * SHADOW_SHOGUN_HEIGHT_MULT;
      shadowShogunRunStrip = {
        url: SHADOW_SHOGUN_RUN_URL,
        image: finalImg,
        flashCanvas: buildTintedSilhouette(finalImg, '#ffffff'),
        dashCanvas: buildTintedSilhouette(finalImg, '#70e8ff'),
        cols,
        rows,
        frameW,
        frameH,
        baseScale: targetWorldH / avgVisibleH,
        avgVisibleH,
        anchors,
        cells: cells ?? undefined,
      };
    };
    if (processed instanceof HTMLImageElement && processed.complete) {
      storeStrip(processed);
    } else {
      processed.onload = () => storeStrip(processed);
    }
  };
  img.src = SHADOW_SHOGUN_RUN_URL;
}

function separateShadowShogunAttacksOverlap(srcImg: HTMLImageElement): HTMLImageElement {
  if (typeof document === 'undefined') return srcImg;
  const w = srcImg.naturalWidth || srcImg.width;
  const h = srcImg.naturalHeight || srcImg.height;
  if (w !== 1493 || h <= 0) return srcImg;
  // Frame 0's cyan slash tip (x<=318, y=315..320) overlaps horizontally with frame 1's
  // purple cape (x>=314, y=380..395), with a clean vertical gap at y=324..371.
  const gapShift = 20;
  const c = document.createElement('canvas');
  c.width = w + gapShift;
  c.height = h;
  const ctx = c.getContext('2d');
  if (!ctx) return srcImg;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(srcImg, 0, 0, 320, h, 0, 0, 320, h);
  ctx.clearRect(312, 350, 8, h - 350);
  ctx.drawImage(srcImg, 312, 350, w - 312, h - 350, 312 + gapShift, 350, w - 312, h - 350);
  ctx.drawImage(srcImg, 320, 0, w - 320, 350, 320 + gapShift, 0, w - 320, 350);
  const out = new Image();
  out.src = c.toDataURL('image/png');
  return out;
}

function loadShadowShogunAttacksStrip(): void {
  if (typeof Image === 'undefined') return;
  const img = new Image();
  img.decoding = 'async';
  img.onload = () => {
    const cols = 6;
    const rows = 1;
    const processed = processTransparency(img, cols, rows);
    const finalize = (cleanImg: HTMLImageElement) => {
      const sep = separateShadowShogunAttacksOverlap(cleanImg);
      const storeStrip = (finalImg: HTMLImageElement) => {
        const w = finalImg.naturalWidth || finalImg.width;
        const h = finalImg.naturalHeight || finalImg.height;
        if (w <= 0 || h <= 0) return;
        const frameW = w / cols;
        const frameH = h / rows;
        const splitRanges: Array<{ x0: number; x1: number }> | undefined =
          w === 1513
            ? [
                { x0: 23, x1: 318 },
                { x0: 334, x1: 551 },
                { x0: 562, x1: 799 },
                { x0: 801, x1: 984 },
                { x0: 1000, x1: 1234 },
                { x0: 1250, x1: 1487 },
              ]
            : undefined;
        const cells = detectStripFrameCells(finalImg, cols, true, splitRanges);
        const anchors: SpriteCellAnchor[] = cells
          ? cells.map((c) => ({ pivotX: c.pivotX, footY: c.footY }))
          : Array.from({ length: cols }, () => ({ pivotX: frameW * 0.5, footY: frameH * 0.72 }));
        // Scale from grounded stance frames (0 & 1) so overhead arcs & shadow flames don't shrink his body
        const refVisibleH =
          cells && cells.length >= 2
            ? (cells[0].visibleH + cells[1].visibleH) * 0.5
            : frameH * 0.316;
        const targetWorldH =
          (roninIdleWorldH ?? FALLBACK_RONIN_IDLE_WORLD_H) * SHADOW_SHOGUN_HEIGHT_MULT;
        shadowShogunAttacksStrip = {
          url: SHADOW_SHOGUN_ATTACKS_URL,
          image: finalImg,
          flashCanvas: buildTintedSilhouette(finalImg, '#ffffff'),
          dashCanvas: buildTintedSilhouette(finalImg, '#70e8ff'),
          cols,
          rows,
          frameW,
          frameH,
          baseScale: targetWorldH / refVisibleH,
          avgVisibleH: refVisibleH,
          anchors,
          cells: cells ?? undefined,
        };
      };
      if (sep instanceof HTMLImageElement && sep.complete) {
        storeStrip(sep);
      } else {
        sep.onload = () => storeStrip(sep);
      }
    };
    if (processed instanceof HTMLImageElement && processed.complete) {
      finalize(processed);
    } else {
      processed.onload = () => finalize(processed);
    }
  };
  img.src = SHADOW_SHOGUN_ATTACKS_URL;
}

function separateShadowShogunAirHurtOverlap(srcImg: HTMLImageElement): HTMLImageElement {
  if (typeof document === 'undefined') return srcImg;
  const w = srcImg.naturalWidth || srcImg.width;
  const h = srcImg.naturalHeight || srcImg.height;
  if (w !== 1493 || h <= 0) return srcImg;
  // Frame 3's cyan sword tip (x<=992, y=368..371) overlaps horizontally with frame 4's
  // purple cape (x>=990, y=419..428), with a clean vertical gap at y=372..414.
  const gapShift = 20;
  const c = document.createElement('canvas');
  c.width = w + gapShift;
  c.height = h;
  const ctx = c.getContext('2d');
  if (!ctx) return srcImg;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(srcImg, 0, 0, 994, h, 0, 0, 994, h);
  ctx.clearRect(988, 392, 6, h - 392);
  ctx.drawImage(srcImg, 988, 392, w - 988, h - 392, 988 + gapShift, 392, w - 988, h - 392);
  ctx.drawImage(srcImg, 994, 0, w - 994, 392, 994 + gapShift, 0, w - 994, 392);
  const out = new Image();
  out.src = c.toDataURL('image/png');
  return out;
}

function loadShadowShogunAirHurtStrip(): void {
  if (typeof Image === 'undefined') return;
  const img = new Image();
  img.decoding = 'async';
  img.onload = () => {
    const cols = 6;
    const rows = 1;
    const processed = processTransparency(img, cols, rows);
    const finalize = (cleanImg: HTMLImageElement) => {
      const sep = separateShadowShogunAirHurtOverlap(cleanImg);
      const storeStrip = (finalImg: HTMLImageElement) => {
        const w = finalImg.naturalWidth || finalImg.width;
        const h = finalImg.naturalHeight || finalImg.height;
        if (w <= 0 || h <= 0) return;
        const frameW = w / cols;
        const frameH = h / rows;
        const splitRanges: Array<{ x0: number; x1: number }> | undefined =
          w === 1513
            ? [
                { x0: 34, x1: 224 },
                { x0: 256, x1: 464 },
                { x0: 485, x1: 679 },
                { x0: 700, x1: 993 },
                { x0: 1009, x1: 1213 },
                { x0: 1236, x1: 1482 },
              ]
            : undefined;
        const cells = detectStripFrameCells(finalImg, cols, false, splitRanges);
        const anchors: SpriteCellAnchor[] = cells
          ? cells.map((c) => ({ pivotX: c.pivotX, footY: c.footY }))
          : Array.from({ length: cols }, () => ({ pivotX: frameW * 0.5, footY: frameH * 0.74 }));
        // Measure reference height from non-KO frames (0..4 median) so horizontal KO doesn't inflate scale
        let refVisibleH = frameH * 0.384;
        if (cells && cells.length >= 5) {
          const sorted = cells
            .slice(0, 5)
            .map((c) => c.visibleH)
            .sort((a, b) => a - b);
          refVisibleH = sorted[Math.floor(sorted.length / 2)];
        }
        const targetWorldH =
          (roninIdleWorldH ?? FALLBACK_RONIN_IDLE_WORLD_H) * SHADOW_SHOGUN_HEIGHT_MULT;
        shadowShogunAirHurtStrip = {
          url: SHADOW_SHOGUN_AIR_HURT_URL,
          image: finalImg,
          flashCanvas: buildTintedSilhouette(finalImg, '#ffffff'),
          dashCanvas: buildTintedSilhouette(finalImg, '#70e8ff'),
          cols,
          rows,
          frameW,
          frameH,
          baseScale: targetWorldH / refVisibleH,
          avgVisibleH: refVisibleH,
          anchors,
          cells: cells ?? undefined,
        };
      };
      if (sep instanceof HTMLImageElement && sep.complete) {
        storeStrip(sep);
      } else {
        sep.onload = () => storeStrip(sep);
      }
    };
    if (processed instanceof HTMLImageElement && processed.complete) {
      finalize(processed);
    } else {
      processed.onload = () => finalize(processed);
    }
  };
  img.src = SHADOW_SHOGUN_AIR_HURT_URL;
}

function loadPrimalBladeIdleMetaStrip(): void {
  if (typeof Image === 'undefined') return;
  const img = new Image();
  img.decoding = 'async';
  img.onload = () => {
    const cols = 4;
    const rows = 1;
    const processed = processTransparency(img, cols, rows);
    const storeStrip = (finalImg: HTMLImageElement) => {
      const w = finalImg.naturalWidth || finalImg.width;
      const h = finalImg.naturalHeight || finalImg.height;
      if (w <= 0 || h <= 0) return;
      const frameW = w / cols;
      const frameH = h / rows;
      const cells = detectStripFrameCells(finalImg, cols, true);
      const anchors: SpriteCellAnchor[] = cells
        ? cells.map((c) => ({ pivotX: c.pivotX, footY: c.footY }))
        : Array.from({ length: cols }, () => ({ pivotX: frameW * 0.5, footY: frameH * 0.9 }));
      // Match Ronin's visible height (~54–58 world px) based on idle frames 0 & 1
      const avgVisibleH =
        cells && cells.length >= 2
          ? (cells[0].visibleH + cells[1].visibleH) * 0.5
          : cells && cells.length > 0
            ? cells.reduce((acc, c) => acc + c.visibleH, 0) / cells.length
            : frameH * 0.66;
      const targetWorldH =
        (roninIdleWorldH ?? FALLBACK_RONIN_IDLE_WORLD_H) * PRIMAL_BLADE_HEIGHT_MULT;
      primalBladeIdleMetaStrip = {
        url: PRIMAL_BLADE_IDLE_META_URL,
        image: finalImg,
        flashCanvas: buildTintedSilhouette(finalImg, '#ffffff'),
        dashCanvas: buildTintedSilhouette(finalImg, '#6bffb0'),
        cols,
        rows,
        frameW,
        frameH,
        baseScale: targetWorldH / avgVisibleH,
        avgVisibleH,
        anchors,
        cells: cells ?? undefined,
      };
    };
    if (processed instanceof HTMLImageElement && processed.complete) {
      storeStrip(processed);
    } else {
      processed.onload = () => storeStrip(processed);
    }
  };
  img.src = PRIMAL_BLADE_IDLE_META_URL;
}

function loadPrimalBladeRunStrip(): void {
  if (typeof Image === 'undefined') return;
  const img = new Image();
  img.decoding = 'async';
  img.onload = () => {
    const cols = 6;
    const rows = 1;
    const processed = processTransparency(img, cols, rows);
    const storeStrip = (finalImg: HTMLImageElement) => {
      const w = finalImg.naturalWidth || finalImg.width;
      const h = finalImg.naturalHeight || finalImg.height;
      if (w <= 0 || h <= 0) return;
      const frameW = w / cols;
      const frameH = h / rows;
      const cells = detectStripFrameCells(finalImg, cols, false);
      const anchors: SpriteCellAnchor[] = cells
        ? cells.map((c) => ({ pivotX: c.pivotX, footY: c.footY }))
        : Array.from({ length: cols }, () => ({ pivotX: frameW * 0.5, footY: frameH * 0.72 }));
      const avgVisibleH =
        cells && cells.length > 0
          ? cells.reduce((acc, c) => acc + c.visibleH, 0) / cells.length
          : frameH * 0.345;
      const targetWorldH =
        (roninIdleWorldH ?? FALLBACK_RONIN_IDLE_WORLD_H) * PRIMAL_BLADE_HEIGHT_MULT;
      primalBladeRunStrip = {
        url: PRIMAL_BLADE_RUN_URL,
        image: finalImg,
        flashCanvas: buildTintedSilhouette(finalImg, '#ffffff'),
        dashCanvas: buildTintedSilhouette(finalImg, '#6bffb0'),
        cols,
        rows,
        frameW,
        frameH,
        baseScale: targetWorldH / avgVisibleH,
        avgVisibleH,
        anchors,
        cells: cells ?? undefined,
      };
    };
    if (processed instanceof HTMLImageElement && processed.complete) {
      storeStrip(processed);
    } else {
      processed.onload = () => storeStrip(processed);
    }
  };
  img.src = PRIMAL_BLADE_RUN_URL;
}

function loadPrimalBladeAttacksStrip(): void {
  if (typeof Image === 'undefined') return;
  const img = new Image();
  img.decoding = 'async';
  img.onload = () => {
    const cols = 6;
    const rows = 1;
    const processed = processTransparency(img, cols, rows);
    const storeStrip = (finalImg: HTMLImageElement) => {
      const w = finalImg.naturalWidth || finalImg.width;
      const h = finalImg.naturalHeight || finalImg.height;
      if (w <= 0 || h <= 0) return;
      const frameW = w / cols;
      const frameH = h / rows;
      const splitRanges: Array<{ x0: number; x1: number }> | undefined =
        w === 1493
          ? [
              { x0: 27, x1: 300 },
              { x0: 319, x1: 534 },
              { x0: 554, x1: 738 },
              { x0: 773, x1: 927 },
              { x0: 959, x1: 1191 },
              { x0: 1201, x1: 1466 },
            ]
          : undefined;
      const cells = detectStripFrameCells(finalImg, cols, true, splitRanges);
      if (w === 1493 && cells && cells[4]) {
        // Anchor frame 4 (heavy slam) on boots (rel 0..129 -> midpoint 65) rather than the flame burst
        cells[4].pivotX = 65;
      }
      const anchors: SpriteCellAnchor[] = cells
        ? cells.map((c) => ({ pivotX: c.pivotX, footY: c.footY }))
        : Array.from({ length: cols }, () => ({ pivotX: frameW * 0.5, footY: frameH * 0.72 }));
      // Scale from grounded stance frames (0 & 1) so overhead arcs & dragon spirit don't shrink his body
      const refVisibleH =
        cells && cells.length >= 2
          ? (cells[0].visibleH + cells[1].visibleH) * 0.5
          : frameH * 0.305;
      const targetWorldH =
        (roninIdleWorldH ?? FALLBACK_RONIN_IDLE_WORLD_H) * PRIMAL_BLADE_HEIGHT_MULT;
      primalBladeAttacksStrip = {
        url: PRIMAL_BLADE_ATTACKS_URL,
        image: finalImg,
        flashCanvas: buildTintedSilhouette(finalImg, '#ffffff'),
        dashCanvas: buildTintedSilhouette(finalImg, '#6bffb0'),
        cols,
        rows,
        frameW,
        frameH,
        baseScale: targetWorldH / refVisibleH,
        avgVisibleH: refVisibleH,
        anchors,
        cells: cells ?? undefined,
      };
    };
    if (processed instanceof HTMLImageElement && processed.complete) {
      storeStrip(processed);
    } else {
      processed.onload = () => storeStrip(processed);
    }
  };
  img.src = PRIMAL_BLADE_ATTACKS_URL;
}

function loadPrimalBladeAirHurtStrip(): void {
  if (typeof Image === 'undefined') return;
  const img = new Image();
  img.decoding = 'async';
  img.onload = () => {
    const cols = 6;
    const rows = 1;
    const processed = processTransparency(img, cols, rows);
    const storeStrip = (finalImg: HTMLImageElement) => {
      const w = finalImg.naturalWidth || finalImg.width;
      const h = finalImg.naturalHeight || finalImg.height;
      if (w <= 0 || h <= 0) return;
      const frameW = w / cols;
      const frameH = h / rows;
      const splitRanges: Array<{ x0: number; x1: number }> | undefined =
        w === 1493
          ? [
              { x0: 42, x1: 230 },
              { x0: 263, x1: 475 },
              { x0: 515, x1: 704 },
              { x0: 739, x1: 959 },
              { x0: 1007, x1: 1186 },
              { x0: 1213, x1: 1471 },
            ]
          : undefined;
      const cells = detectStripFrameCells(finalImg, cols, false, splitRanges);
      const anchors: SpriteCellAnchor[] = cells
        ? cells.map((c) => ({ pivotX: c.pivotX, footY: c.footY }))
        : Array.from({ length: cols }, () => ({ pivotX: frameW * 0.5, footY: frameH * 0.74 }));
      // Measure reference height from non-KO frames (0..4 median) so horizontal KO doesn't inflate scale
      let refVisibleH = frameH * 0.378;
      if (cells && cells.length >= 5) {
        const sorted = cells
          .slice(0, 5)
          .map((c) => c.visibleH)
          .sort((a, b) => a - b);
        refVisibleH = sorted[Math.floor(sorted.length / 2)];
      }
      const targetWorldH =
        (roninIdleWorldH ?? FALLBACK_RONIN_IDLE_WORLD_H) * PRIMAL_BLADE_HEIGHT_MULT;
      primalBladeAirHurtStrip = {
        url: PRIMAL_BLADE_AIR_HURT_URL,
        image: finalImg,
        flashCanvas: buildTintedSilhouette(finalImg, '#ffffff'),
        dashCanvas: buildTintedSilhouette(finalImg, '#6bffb0'),
        cols,
        rows,
        frameW,
        frameH,
        baseScale: targetWorldH / refVisibleH,
        avgVisibleH: refVisibleH,
        anchors,
        cells: cells ?? undefined,
      };
    };
    if (processed instanceof HTMLImageElement && processed.complete) {
      storeStrip(processed);
    } else {
      processed.onload = () => storeStrip(processed);
    }
  };
  img.src = PRIMAL_BLADE_AIR_HURT_URL;
}

function loadBloodMoonRexWalkStrip(): void {
  if (typeof Image === 'undefined') return;
  const img = new Image();
  img.decoding = 'async';
  img.onload = () => {
    const cols = 6;
    const rows = 1;
    const processed = processTransparency(img, cols, rows);
    const storeStrip = (finalImg: HTMLImageElement) => {
      const w = finalImg.naturalWidth || finalImg.width;
      const h = finalImg.naturalHeight || finalImg.height;
      if (w <= 0 || h <= 0) return;
      const frameW = w / cols;
      const frameH = h / rows;
      const cells = detectStripFrameCells(finalImg, cols, true);
      const anchors: SpriteCellAnchor[] = cells
        ? cells.map((c) => ({ pivotX: c.pivotX, footY: c.footY }))
        : Array.from({ length: cols }, () => ({ pivotX: frameW * 0.5, footY: frameH * 0.655 }));
      // Scale from standing stride frames so crouched stomp frames keep natural vertical weight
      let refVisibleH = frameH * 0.293;
      if (cells && cells.length > 0) {
        const maxVisH = Math.max(...cells.map((c) => c.visibleH));
        const standing = cells.filter((c) => c.visibleH >= maxVisH * 0.9);
        const pool = standing.length > 0 ? standing : cells;
        refVisibleH = pool.reduce((acc, c) => acc + c.visibleH, 0) / pool.length;
      }
      const targetWorldH =
        (roninIdleWorldH ?? FALLBACK_RONIN_IDLE_WORLD_H) * BLOOD_MOON_REX_WALK_HEIGHT_MULT;
      bloodMoonRexWalkStrip = {
        url: BLOOD_MOON_REX_WALK_URL,
        image: finalImg,
        flashCanvas: buildTintedSilhouette(finalImg, '#ffffff'),
        dashCanvas: buildTintedSilhouette(finalImg, '#ff4d4d'),
        cols,
        rows,
        frameW,
        frameH,
        baseScale: targetWorldH / refVisibleH,
        avgVisibleH: refVisibleH,
        anchors,
        cells: cells ?? undefined,
      };
    };
    if (processed instanceof HTMLImageElement && processed.complete) {
      storeStrip(processed);
    } else {
      processed.onload = () => storeStrip(processed);
    }
  };
  img.src = BLOOD_MOON_REX_WALK_URL;
}

function loadBloodMoonRexAttacksStrip(): void {
  if (typeof Image === 'undefined') return;
  const img = new Image();
  img.decoding = 'async';
  img.onload = () => {
    const cols = 6;
    const rows = 1;
    const processed = processTransparency(img, cols, rows);
    const storeStrip = (finalImg: HTMLImageElement) => {
      const w = finalImg.naturalWidth || finalImg.width;
      const h = finalImg.naturalHeight || finalImg.height;
      if (w <= 0 || h <= 0) return;
      const frameW = w / cols;
      const frameH = h / rows;
      // Clean vertical gap between frame 1's roar burst (x<=510, y<=293) and frame 2's tail tip (x>=511, y>=346)
      const splitRanges: Array<{ x0: number; x1: number }> | undefined =
        w === 1493
          ? [
              { x0: 15, x1: 243 },
              { x0: 259, x1: 510 },
              { x0: 511, x1: 728 },
              { x0: 752, x1: 985 },
              { x0: 1006, x1: 1224 },
              { x0: 1246, x1: 1474 },
            ]
          : undefined;
      const cells = detectStripFrameCells(finalImg, cols, true, splitRanges);
      const anchors: SpriteCellAnchor[] = cells
        ? cells.map((c) => ({ pivotX: c.pivotX, footY: c.footY }))
        : Array.from({ length: cols }, () => ({ pivotX: frameW * 0.5, footY: frameH * 0.69 }));
      // Reference frame 0 (grounded idle stance) so roar starburst / raised leg never shrinks Rex's body scale
      const refVisibleH =
        cells && cells.length > 0 ? cells[0].visibleH : frameH * 0.305;
      const targetWorldH =
        (roninIdleWorldH ?? FALLBACK_RONIN_IDLE_WORLD_H) * BLOOD_MOON_REX_WALK_HEIGHT_MULT;
      bloodMoonRexAttacksStrip = {
        url: BLOOD_MOON_REX_ATTACKS_URL,
        image: finalImg,
        flashCanvas: buildTintedSilhouette(finalImg, '#ffffff'),
        dashCanvas: buildTintedSilhouette(finalImg, '#ff4d4d'),
        cols,
        rows,
        frameW,
        frameH,
        baseScale: targetWorldH / refVisibleH,
        avgVisibleH: refVisibleH,
        anchors,
        cells: cells ?? undefined,
      };
    };
    if (processed instanceof HTMLImageElement && processed.complete) {
      storeStrip(processed);
    } else {
      processed.onload = () => storeStrip(processed);
    }
  };
  img.src = BLOOD_MOON_REX_ATTACKS_URL;
}

function loadBloodMoonRexPhase2Strip(): void {
  if (typeof Image === 'undefined') return;
  const img = new Image();
  img.decoding = 'async';
  img.onload = () => {
    const cols = 6;
    const rows = 1;
    const processed = processTransparency(img, cols, rows);
    const storeStrip = (finalImg: HTMLImageElement) => {
      const w = finalImg.naturalWidth || finalImg.width;
      const h = finalImg.naturalHeight || finalImg.height;
      if (w <= 0 || h <= 0) return;
      const frameW = w / cols;
      const frameH = h / rows;
      // Exact cell ranges so frames 0 & 5 stay unclipped past uniform boundaries 249 & 1244
      const splitRanges: Array<{ x0: number; x1: number }> | undefined =
        w === 1493
          ? [
              { x0: 26, x1: 263 },
              { x0: 283, x1: 492 },
              { x0: 506, x1: 737 },
              { x0: 753, x1: 987 },
              { x0: 1012, x1: 1206 },
              { x0: 1219, x1: 1469 },
            ]
          : undefined;
      // Center pivots horizontally so airborne leapPause (tail tip lowest) & leapSlam stay anchored on body center
      const cells = detectStripFrameCells(finalImg, cols, false, splitRanges);
      const anchors: SpriteCellAnchor[] = cells
        ? cells.map((c) => ({ pivotX: c.pivotX, footY: c.footY }))
        : Array.from({ length: cols }, () => ({ pivotX: frameW * 0.5, footY: frameH * 0.72 }));
      // Scale from upright poses (leapRise 0, leapPause 1, leapSlam 2, hit/stun 4) so hunched recover & horizontal KO keep natural proportions
      let refVisibleH = frameH * 0.326;
      if (cells && cells.length >= 5) {
        const sorted = [cells[0].visibleH, cells[1].visibleH, cells[2].visibleH, cells[4].visibleH].sort(
          (a, b) => a - b,
        );
        refVisibleH = (sorted[1] + sorted[2]) * 0.5;
      }
      const targetWorldH =
        (roninIdleWorldH ?? FALLBACK_RONIN_IDLE_WORLD_H) * BLOOD_MOON_REX_WALK_HEIGHT_MULT;
      bloodMoonRexPhase2Strip = {
        url: BLOOD_MOON_REX_PHASE2_URL,
        image: finalImg,
        flashCanvas: buildTintedSilhouette(finalImg, '#ffffff'),
        dashCanvas: buildTintedSilhouette(finalImg, '#ff4d4d'),
        cols,
        rows,
        frameW,
        frameH,
        baseScale: targetWorldH / refVisibleH,
        avgVisibleH: refVisibleH,
        anchors,
        cells: cells ?? undefined,
      };
    };
    if (processed instanceof HTMLImageElement && processed.complete) {
      storeStrip(processed);
    } else {
      processed.onload = () => storeStrip(processed);
    }
  };
  img.src = BLOOD_MOON_REX_PHASE2_URL;
}

function separateIronBruteAirHurtOverlap(srcImg: HTMLImageElement): HTMLImageElement {
  if (typeof document === 'undefined') return srcImg;
  const w = srcImg.naturalWidth || srcImg.width;
  const h = srcImg.naturalHeight || srcImg.height;
  if (w !== 1493 || h <= 0) return srcImg;
  // Frames 2 (fall, blade ends x=733 y=439..473) & 3 (dash, blade starts x=695 y=292..354)
  // overlap horizontally with 85+ px of empty space vertically; separate them cleanly with a 50px gap.
  const gapShift = 50;
  const outW = w + gapShift;
  const c = document.createElement('canvas');
  c.width = outW;
  c.height = h;
  const ctx = c.getContext('2d');
  if (!ctx) return srcImg;
  ctx.imageSmoothingEnabled = false;
  // Frames 0 & 1 (left of frame 2)
  ctx.drawImage(srcImg, 0, 0, 500, h, 0, 0, 500, h);
  // Frame 2 (x=511..733), masking out frame 3's upper blade tip (x>=695, y<=380)
  ctx.drawImage(srcImg, 511, 0, 223, h, 511, 0, 223, h);
  ctx.clearRect(695, 0, 39, 380);
  // Frame 3 (x=695..967) shifted right by +50px, masking out frame 2's lower blade tip (x<=733, y>=400)
  ctx.drawImage(srcImg, 695, 0, 273, h, 695 + gapShift, 0, 273, h);
  ctx.clearRect(695 + gapShift, 400, 39, h - 400);
  // Frames 4 & 5 shifted right by +50px
  ctx.drawImage(srcImg, 992, 0, w - 992, h, 992 + gapShift, 0, w - 992, h);
  const out = new Image();
  out.src = c.toDataURL('image/png');
  return out;
}

function loadIronBruteAirHurtStrip(): void {
  if (typeof Image === 'undefined') return;
  const img = new Image();
  img.decoding = 'async';
  img.onload = () => {
    const cols = 6;
    const rows = 1;
    const processed = processTransparency(img, cols, rows);
    const finalize = (cleanImg: HTMLImageElement) => {
      const sep = separateIronBruteAirHurtOverlap(cleanImg);
      const storeStrip = (finalImg: HTMLImageElement) => {
        const w = finalImg.naturalWidth || finalImg.width;
        const h = finalImg.naturalHeight || finalImg.height;
        if (w <= 0 || h <= 0) return;
        const frameW = w / cols;
        const frameH = h / rows;
        const splitRanges: Array<{ x0: number; x1: number }> | undefined =
          w === 1543
            ? [
                { x0: 18, x1: 244 },
                { x0: 285, x1: 472 },
                { x0: 511, x1: 733 },
                { x0: 745, x1: 1017 },
                { x0: 1042, x1: 1242 },
                { x0: 1256, x1: 1516 },
              ]
            : undefined;
        const cells = detectStripFrameCells(finalImg, cols, false, splitRanges);
        const anchors: SpriteCellAnchor[] = cells
          ? cells.map((c) => ({ pivotX: c.pivotX, footY: c.footY }))
          : Array.from({ length: cols }, () => ({ pivotX: frameW * 0.5, footY: frameH * 0.76 }));
        // Measure reference height from non-KO frames (0..4 median) so the horizontal KO body doesn't inflate scale
        let refVisibleH = frameH * 0.42;
        if (cells && cells.length >= 5) {
          const sorted = cells
            .slice(0, 5)
            .map((c) => c.visibleH)
            .sort((a, b) => a - b);
          refVisibleH = sorted[Math.floor(sorted.length / 2)];
        }
        const targetWorldH =
          (roninIdleWorldH ?? FALLBACK_RONIN_IDLE_WORLD_H) * IRON_BRUTE_HEIGHT_MULT;
        ironBruteAirHurtStrip = {
          url: IRON_BRUTE_AIR_HURT_URL,
          image: finalImg,
          flashCanvas: buildTintedSilhouette(finalImg, '#ffffff'),
          dashCanvas: buildTintedSilhouette(finalImg, '#ffcb77'),
          cols,
          rows,
          frameW,
          frameH,
          baseScale: targetWorldH / refVisibleH,
          avgVisibleH: refVisibleH,
          anchors,
          cells: cells ?? undefined,
        };
      };
      if (sep instanceof HTMLImageElement && sep.complete) {
        storeStrip(sep);
      } else {
        sep.onload = () => storeStrip(sep);
      }
    };
    if (processed instanceof HTMLImageElement && processed.complete) {
      finalize(processed);
    } else {
      processed.onload = () => finalize(processed);
    }
  };
  img.src = IRON_BRUTE_AIR_HURT_URL;
}

function loadIronBruteAttacksStrip(): void {
  if (typeof Image === 'undefined') return;
  const img = new Image();
  img.decoding = 'async';
  img.onload = () => {
    const cols = 6;
    const rows = 1;
    const processed = processTransparency(img, cols, rows);
    const storeStrip = (finalImg: HTMLImageElement) => {
      const w = finalImg.naturalWidth || finalImg.width;
      const h = finalImg.naturalHeight || finalImg.height;
      if (w <= 0 || h <= 0) return;
      const frameW = w / cols;
      const frameH = h / rows;
      // Split frames 0 & 1 cleanly before frame 1's back boot (x=282)
      const splitRanges: Array<{ x0: number; x1: number }> | undefined =
        w === 1493
          ? [
              { x0: 36, x1: 281 },
              { x0: 282, x1: 532 },
              { x0: 538, x1: 745 },
              { x0: 768, x1: 960 },
              { x0: 971, x1: 1245 },
              { x0: 1254, x1: 1463 },
            ]
          : undefined;
      const cells = detectStripFrameCells(finalImg, cols, true, splitRanges);
      if (w === 1493 && cells && cells[4]) {
        // Anchor frame 4 (heavy slam) on boots ([971..1134]) rather than the sword spark ([1146..1235])
        cells[4].pivotX = 81.5;
      }
      const anchors: SpriteCellAnchor[] = cells
        ? cells.map((c) => ({ pivotX: c.pivotX, footY: c.footY }))
        : Array.from({ length: cols }, () => ({ pivotX: frameW * 0.5, footY: frameH * 0.76 }));
      // Scale from grounded stance frames (0, 1, 4) so raised blades & fire plumes don't shrink his body
      const refVisibleH =
        cells && cells.length >= 5
          ? (cells[0].visibleH + cells[1].visibleH + cells[4].visibleH) / 3
          : frameH * 0.37;
      const targetWorldH = (roninIdleWorldH ?? FALLBACK_RONIN_IDLE_WORLD_H) * IRON_BRUTE_HEIGHT_MULT;
      ironBruteAttacksStrip = {
        url: IRON_BRUTE_ATTACKS_URL,
        image: finalImg,
        flashCanvas: buildTintedSilhouette(finalImg, '#ffffff'),
        dashCanvas: buildTintedSilhouette(finalImg, '#ffcb77'),
        cols,
        rows,
        frameW,
        frameH,
        baseScale: targetWorldH / refVisibleH,
        avgVisibleH: refVisibleH,
        anchors,
        cells: cells ?? undefined,
      };
    };
    if (processed instanceof HTMLImageElement && processed.complete) {
      storeStrip(processed);
    } else {
      processed.onload = () => storeStrip(processed);
    }
  };
  img.src = IRON_BRUTE_ATTACKS_URL;
}

function loadIronBruteRunStrip(): void {
  if (typeof Image === 'undefined') return;
  const img = new Image();
  img.decoding = 'async';
  img.onload = () => {
    const cols = 6;
    const rows = 1;
    const processed = processTransparency(img, cols, rows);
    const storeStrip = (finalImg: HTMLImageElement) => {
      const w = finalImg.naturalWidth || finalImg.width;
      const h = finalImg.naturalHeight || finalImg.height;
      if (w <= 0 || h <= 0) return;
      const frameW = w / cols;
      const frameH = h / rows;
      const cells = detectStripFrameCells(finalImg, cols, false);
      const anchors: SpriteCellAnchor[] = cells
        ? cells.map((c) => ({ pivotX: c.pivotX, footY: c.footY }))
        : Array.from({ length: cols }, () => ({ pivotX: frameW * 0.5, footY: frameH * 0.72 }));
      const avgVisibleH =
        cells && cells.length > 0
          ? cells.reduce((acc, c) => acc + c.visibleH, 0) / cells.length
          : frameH * 0.41;
      const targetWorldH = (roninIdleWorldH ?? FALLBACK_RONIN_IDLE_WORLD_H) * IRON_BRUTE_HEIGHT_MULT;
      ironBruteRunStrip = {
        url: IRON_BRUTE_RUN_URL,
        image: finalImg,
        flashCanvas: buildTintedSilhouette(finalImg, '#ffffff'),
        dashCanvas: buildTintedSilhouette(finalImg, '#ffcb77'),
        cols,
        rows,
        frameW,
        frameH,
        baseScale: targetWorldH / avgVisibleH,
        avgVisibleH,
        anchors,
        cells: cells ?? undefined,
      };
    };
    if (processed instanceof HTMLImageElement && processed.complete) {
      storeStrip(processed);
    } else {
      processed.onload = () => storeStrip(processed);
    }
  };
  img.src = IRON_BRUTE_RUN_URL;
}

function loadIronBruteIdleMetaStrip(): void {
  if (typeof Image === 'undefined') return;
  const img = new Image();
  img.decoding = 'async';
  img.onload = () => {
    const cols = 4;
    const rows = 1;
    const processed = processTransparency(img, cols, rows);
    const storeStrip = (finalImg: HTMLImageElement) => {
      const w = finalImg.naturalWidth || finalImg.width;
      const h = finalImg.naturalHeight || finalImg.height;
      if (w <= 0 || h <= 0) return;
      const frameW = w / cols;
      const frameH = h / rows;
      // Split frames 0 & 1 cleanly between broadsword tip (x=386) and pommel (x=387)
      const splitRanges: Array<{ x0: number; x1: number }> | undefined =
        w === 1493
          ? [
              { x0: 21, x1: 386 },
              { x0: 387, x1: 758 },
              { x0: 779, x1: 1070 },
              { x0: 1122, x1: 1455 },
            ]
          : undefined;
      const cells = detectStripFrameCells(finalImg, cols, true, splitRanges);
      const anchors: SpriteCellAnchor[] = cells
        ? cells.map((c) => ({ pivotX: c.pivotX, footY: c.footY }))
        : Array.from({ length: cols }, () => ({ pivotX: frameW * 0.5, footY: frameH * 0.94 }));
      // Scale slightly stockier than Ronin (~56–60 world px) based on idle frames 0 & 1
      const avgVisibleH =
        cells && cells.length >= 2
          ? (cells[0].visibleH + cells[1].visibleH) * 0.5
          : cells && cells.length > 0
            ? cells.reduce((acc, c) => acc + c.visibleH, 0) / cells.length
            : frameH * 0.77;
      const targetWorldH = (roninIdleWorldH ?? FALLBACK_RONIN_IDLE_WORLD_H) * IRON_BRUTE_HEIGHT_MULT;
      ironBruteIdleMetaStrip = {
        url: IRON_BRUTE_IDLE_META_URL,
        image: finalImg,
        flashCanvas: buildTintedSilhouette(finalImg, '#ffffff'),
        dashCanvas: buildTintedSilhouette(finalImg, '#ffcb77'),
        cols,
        rows,
        frameW,
        frameH,
        baseScale: targetWorldH / avgVisibleH,
        avgVisibleH,
        anchors,
        cells: cells ?? undefined,
      };
    };
    if (processed instanceof HTMLImageElement && processed.complete) {
      storeStrip(processed);
    } else {
      processed.onload = () => storeStrip(processed);
    }
  };
  img.src = IRON_BRUTE_IDLE_META_URL;
}

function loadCrimsonBanditAirHurtStrip(): void {
  if (typeof Image === 'undefined') return;
  const img = new Image();
  img.decoding = 'async';
  img.onload = () => {
    const cols = 6;
    const rows = 1;
    const processed = processTransparency(img, cols, rows);
    const storeStrip = (finalImg: HTMLImageElement) => {
      const w = finalImg.naturalWidth || finalImg.width;
      const h = finalImg.naturalHeight || finalImg.height;
      if (w <= 0 || h <= 0) return;
      const frameW = w / cols;
      const frameH = h / rows;
      const cells = detectStripFrameCells(finalImg, cols, false);
      const anchors: SpriteCellAnchor[] = cells
        ? cells.map((c) => ({ pivotX: c.pivotX, footY: c.footY }))
        : Array.from({ length: cols }, () => ({ pivotX: frameW * 0.5, footY: frameH * 0.76 }));
      // Measure reference height from non-KO frames (0..4 median) so the horizontal KO body doesn't inflate scale
      let refVisibleH = frameH * 0.38;
      if (cells && cells.length >= 5) {
        const sorted = cells
          .slice(0, 5)
          .map((c) => c.visibleH)
          .sort((a, b) => a - b);
        refVisibleH = sorted[Math.floor(sorted.length / 2)];
      }
      const targetWorldH = roninIdleWorldH ?? FALLBACK_RONIN_IDLE_WORLD_H;
      crimsonBanditAirHurtStrip = {
        url: CRIMSON_BANDIT_AIR_HURT_URL,
        image: finalImg,
        flashCanvas: buildTintedSilhouette(finalImg, '#ffffff'),
        dashCanvas: buildTintedSilhouette(finalImg, '#ff8c7a'),
        cols,
        rows,
        frameW,
        frameH,
        baseScale: targetWorldH / refVisibleH,
        avgVisibleH: refVisibleH,
        anchors,
        cells: cells ?? undefined,
      };
    };
    if (processed instanceof HTMLImageElement && processed.complete) {
      storeStrip(processed);
    } else {
      processed.onload = () => storeStrip(processed);
    }
  };
  img.src = CRIMSON_BANDIT_AIR_HURT_URL;
}

function loadCrimsonBanditAttacksStrip(): void {
  if (typeof Image === 'undefined') return;
  const img = new Image();
  img.decoding = 'async';
  img.onload = () => {
    const cols = 6;
    const rows = 1;
    const processed = processTransparency(img, cols, rows);
    const storeStrip = (finalImg: HTMLImageElement) => {
      const w = finalImg.naturalWidth || finalImg.width;
      const h = finalImg.naturalHeight || finalImg.height;
      if (w <= 0 || h <= 0) return;
      const frameW = w / cols;
      const frameH = h / rows;
      // Split frames 1 & 2 cleanly between blade tip (x=534) and back foot/scarf (x=535)
      const splitRanges: Array<{ x0: number; x1: number }> | undefined =
        w === 1493
          ? [
              { x0: 33, x1: 302 },
              { x0: 320, x1: 534 },
              { x0: 535, x1: 733 },
              { x0: 767, x1: 925 },
              { x0: 957, x1: 1195 },
              { x0: 1213, x1: 1463 },
            ]
          : undefined;
      const cells = detectStripFrameCells(finalImg, cols, true, splitRanges);
      const anchors: SpriteCellAnchor[] = cells
        ? cells.map((c) => ({ pivotX: c.pivotX, footY: c.footY }))
        : Array.from({ length: cols }, () => ({ pivotX: frameW * 0.5, footY: frameH * 0.72 }));
      // Scale from crouched stance frames (0, 1, 4) so overhead arcs & fire plumes don't shrink his body
      const refVisibleH =
        cells && cells.length >= 5
          ? (cells[0].visibleH + cells[1].visibleH + cells[4].visibleH) / 3
          : frameH * 0.33;
      const targetWorldH = roninIdleWorldH ?? FALLBACK_RONIN_IDLE_WORLD_H;
      crimsonBanditAttacksStrip = {
        url: CRIMSON_BANDIT_ATTACKS_URL,
        image: finalImg,
        flashCanvas: buildTintedSilhouette(finalImg, '#ffffff'),
        dashCanvas: buildTintedSilhouette(finalImg, '#ff8c7a'),
        cols,
        rows,
        frameW,
        frameH,
        baseScale: targetWorldH / refVisibleH,
        avgVisibleH: refVisibleH,
        anchors,
        cells: cells ?? undefined,
      };
    };
    if (processed instanceof HTMLImageElement && processed.complete) {
      storeStrip(processed);
    } else {
      processed.onload = () => storeStrip(processed);
    }
  };
  img.src = CRIMSON_BANDIT_ATTACKS_URL;
}

function loadCrimsonBanditRunStrip(): void {
  if (typeof Image === 'undefined') return;
  const img = new Image();
  img.decoding = 'async';
  img.onload = () => {
    const cols = 6;
    const rows = 1;
    const processed = processTransparency(img, cols, rows);
    const storeStrip = (finalImg: HTMLImageElement) => {
      const w = finalImg.naturalWidth || finalImg.width;
      const h = finalImg.naturalHeight || finalImg.height;
      if (w <= 0 || h <= 0) return;
      const frameW = w / cols;
      const frameH = h / rows;
      const cells = detectStripFrameCells(finalImg, cols, false);
      const anchors: SpriteCellAnchor[] = cells
        ? cells.map((c) => ({ pivotX: c.pivotX, footY: c.footY }))
        : Array.from({ length: cols }, () => ({ pivotX: frameW * 0.5, footY: frameH * 0.74 }));
      const avgVisibleH =
        cells && cells.length > 0
          ? cells.reduce((acc, c) => acc + c.visibleH, 0) / cells.length
          : frameH * 0.37;
      const targetWorldH = roninIdleWorldH ?? FALLBACK_RONIN_IDLE_WORLD_H;
      crimsonBanditRunStrip = {
        url: CRIMSON_BANDIT_RUN_URL,
        image: finalImg,
        flashCanvas: buildTintedSilhouette(finalImg, '#ffffff'),
        dashCanvas: buildTintedSilhouette(finalImg, '#ff8c7a'),
        cols,
        rows,
        frameW,
        frameH,
        baseScale: targetWorldH / avgVisibleH,
        avgVisibleH,
        anchors,
        cells: cells ?? undefined,
      };
    };
    if (processed instanceof HTMLImageElement && processed.complete) {
      storeStrip(processed);
    } else {
      processed.onload = () => storeStrip(processed);
    }
  };
  img.src = CRIMSON_BANDIT_RUN_URL;
}

function loadCrimsonBanditIdleMetaStrip(): void {
  if (typeof Image === 'undefined') return;
  const img = new Image();
  img.decoding = 'async';
  img.onload = () => {
    const cols = 4;
    const rows = 1;
    const processed = processTransparency(img, cols, rows);
    const storeStrip = (finalImg: HTMLImageElement) => {
      const w = finalImg.naturalWidth || finalImg.width;
      const h = finalImg.naturalHeight || finalImg.height;
      if (w <= 0 || h <= 0) return;
      const frameW = w / cols;
      const frameH = h / rows;
      const cells = detectStripFrameCells(finalImg, cols, true);
      const anchors: SpriteCellAnchor[] = cells
        ? cells.map((c) => ({ pivotX: c.pivotX, footY: c.footY }))
        : Array.from({ length: cols }, () => ({ pivotX: frameW * 0.5, footY: frameH * 0.87 }));
      // Scale from idle frames (0 & 1) to match Ronin's visible height with no 1.8x boss multiplier
      const avgVisibleH =
        cells && cells.length >= 2
          ? (cells[0].visibleH + cells[1].visibleH) * 0.5
          : cells && cells.length > 0
            ? cells.reduce((acc, c) => acc + c.visibleH, 0) / cells.length
            : frameH * 0.63;
      const targetWorldH = roninIdleWorldH ?? FALLBACK_RONIN_IDLE_WORLD_H;
      crimsonBanditIdleMetaStrip = {
        url: CRIMSON_BANDIT_IDLE_META_URL,
        image: finalImg,
        flashCanvas: buildTintedSilhouette(finalImg, '#ffffff'),
        dashCanvas: buildTintedSilhouette(finalImg, '#ff8c7a'),
        cols,
        rows,
        frameW,
        frameH,
        baseScale: targetWorldH / avgVisibleH,
        avgVisibleH,
        anchors,
        cells: cells ?? undefined,
      };
    };
    if (processed instanceof HTMLImageElement && processed.complete) {
      storeStrip(processed);
    } else {
      processed.onload = () => storeStrip(processed);
    }
  };
  img.src = CRIMSON_BANDIT_IDLE_META_URL;
}

function loadRoninAirHurtStrip(): void {
  if (typeof Image === 'undefined') return;
  const img = new Image();
  img.decoding = 'async';
  img.onload = () => {
    const cols = 6;
    const rows = 1;
    const processed = processTransparency(img, cols, rows);
    const storeStrip = (finalImg: HTMLImageElement) => {
      const w = finalImg.naturalWidth || finalImg.width;
      const h = finalImg.naturalHeight || finalImg.height;
      if (w <= 0 || h <= 0) return;
      const frameW = w / cols;
      const frameH = h / rows;
      const cells = detectStripFrameCells(finalImg, cols, false);
      const anchors: SpriteCellAnchor[] = cells
        ? cells.map((c) => ({ pivotX: c.pivotX, footY: c.footY }))
        : Array.from({ length: cols }, () => ({ pivotX: frameW * 0.5, footY: frameH * 0.76 }));
      // Measure reference height from non-KO frames (0..4 median) so the horizontal KO body doesn't inflate scale
      let refVisibleH = frameH * 0.35;
      if (cells && cells.length >= 5) {
        const sorted = cells
          .slice(0, 5)
          .map((c) => c.visibleH)
          .sort((a, b) => a - b);
        refVisibleH = sorted[Math.floor(sorted.length / 2)];
      }
      const targetWorldH = roninIdleWorldH ?? FALLBACK_RONIN_IDLE_WORLD_H;
      roninAirHurtStrip = {
        url: RONIN_AIR_HURT_URL,
        image: finalImg,
        flashCanvas: buildTintedSilhouette(finalImg, '#ffffff'),
        dashCanvas: buildTintedSilhouette(finalImg, '#8ceeff'),
        cols,
        rows,
        frameW,
        frameH,
        baseScale: targetWorldH / refVisibleH,
        avgVisibleH: refVisibleH,
        anchors,
        cells: cells ?? undefined,
      };
    };
    if (processed instanceof HTMLImageElement && processed.complete) {
      storeStrip(processed);
    } else {
      processed.onload = () => storeStrip(processed);
    }
  };
  img.src = RONIN_AIR_HURT_URL;
}

function loadRoninAttacksStrip(): void {
  if (typeof Image === 'undefined') return;
  const img = new Image();
  img.decoding = 'async';
  img.onload = () => {
    const cols = 6;
    const rows = 1;
    const processed = processTransparency(img, cols, rows);
    const storeStrip = (finalImg: HTMLImageElement) => {
      const w = finalImg.naturalWidth || finalImg.width;
      const h = finalImg.naturalHeight || finalImg.height;
      if (w <= 0 || h <= 0) return;
      const frameW = w / cols;
      const frameH = h / rows;
      const cells = detectStripFrameCells(finalImg, cols, true);
      const anchors: SpriteCellAnchor[] = cells
        ? cells.map((c) => ({ pivotX: c.pivotX, footY: c.footY }))
        : Array.from({ length: cols }, () => ({ pivotX: frameW * 0.5, footY: frameH * 0.73 }));
      // Use median visible height so overhead sword arcs (upSlash / windup) never shrink Ronin's body scale
      let refVisibleH = frameH * 0.32;
      if (cells && cells.length > 0) {
        const sorted = cells.map((c) => c.visibleH).sort((a, b) => a - b);
        const mid = Math.floor(sorted.length / 2);
        refVisibleH =
          sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) * 0.5 : sorted[mid];
      }
      const targetWorldH = roninIdleWorldH ?? FALLBACK_RONIN_IDLE_WORLD_H;
      roninAttacksStrip = {
        url: RONIN_ATTACKS_URL,
        image: finalImg,
        flashCanvas: buildTintedSilhouette(finalImg, '#ffffff'),
        dashCanvas: buildTintedSilhouette(finalImg, '#8ceeff'),
        cols,
        rows,
        frameW,
        frameH,
        baseScale: targetWorldH / refVisibleH,
        avgVisibleH: refVisibleH,
        anchors,
        cells: cells ?? undefined,
      };
    };
    if (processed instanceof HTMLImageElement && processed.complete) {
      storeStrip(processed);
    } else {
      processed.onload = () => storeStrip(processed);
    }
  };
  img.src = RONIN_ATTACKS_URL;
}

function loadRoninIdleMetaStrip(): void {
  if (typeof Image === 'undefined') return;
  const img = new Image();
  img.decoding = 'async';
  img.onload = () => {
    const cols = 4;
    const rows = 1;
    const processed = processTransparency(img, cols, rows);
    const storeStrip = (finalImg: HTMLImageElement) => {
      const w = finalImg.naturalWidth || finalImg.width;
      const h = finalImg.naturalHeight || finalImg.height;
      if (w <= 0 || h <= 0) return;
      const frameW = w / cols;
      const frameH = h / rows;
      const cells = detectStripFrameCells(finalImg, cols);
      const anchors: SpriteCellAnchor[] = cells
        ? cells.map((c) => ({ pivotX: c.pivotX, footY: c.footY }))
        : Array.from({ length: cols }, () => ({ pivotX: frameW * 0.5, footY: frameH * 0.87 }));
      const avgVisibleH = cells
        ? cells.reduce((acc, c) => acc + c.visibleH, 0) / cells.length
        : frameH * 0.64;
      const targetWorldH = roninIdleWorldH ?? FALLBACK_RONIN_IDLE_WORLD_H;
      roninIdleMetaStrip = {
        url: RONIN_IDLE_META_URL,
        image: finalImg,
        flashCanvas: buildTintedSilhouette(finalImg, '#ffffff'),
        dashCanvas: buildTintedSilhouette(finalImg, '#8ceeff'),
        cols,
        rows,
        frameW,
        frameH,
        baseScale: targetWorldH / avgVisibleH,
        avgVisibleH,
        anchors,
        cells: cells ?? undefined,
      };
    };
    if (processed instanceof HTMLImageElement && processed.complete) {
      storeStrip(processed);
    } else {
      processed.onload = () => storeStrip(processed);
    }
  };
  img.src = RONIN_IDLE_META_URL;
}

function loadRoninRunStrip(): void {
  if (typeof Image === 'undefined') return;
  const img = new Image();
  img.decoding = 'async';
  img.onload = () => {
    const cols = 6;
    const rows = 1;
    const processed = processTransparency(img, cols, rows);
    const storeStrip = (finalImg: HTMLImageElement) => {
      const w = finalImg.naturalWidth || finalImg.width;
      const h = finalImg.naturalHeight || finalImg.height;
      if (w <= 0 || h <= 0) return;
      const frameW = w / cols;
      const frameH = h / rows;
      const anchors: SpriteCellAnchor[] = [];
      let totalVisH = 0;
      let validCount = 0;
      for (let c = 0; c < cols; c++) {
        const bounds = measureOpaqueCellBounds(finalImg, cols, rows, c, 0);
        if (bounds) {
          anchors.push({ pivotX: bounds.pivotX, footY: bounds.footY });
          totalVisH += bounds.visibleH;
          validCount++;
        } else {
          anchors.push({ pivotX: frameW * 0.5, footY: frameH * 0.72 });
        }
      }
      const avgVisibleH = validCount > 0 ? totalVisH / validCount : frameH * 0.4;
      const targetWorldH = roninIdleWorldH ?? FALLBACK_RONIN_IDLE_WORLD_H;
      roninRunStrip = {
        url: RONIN_RUN_URL,
        image: finalImg,
        flashCanvas: buildTintedSilhouette(finalImg, '#ffffff'),
        dashCanvas: buildTintedSilhouette(finalImg, '#8ceeff'),
        cols,
        rows,
        frameW,
        frameH,
        baseScale: targetWorldH / avgVisibleH,
        avgVisibleH,
        anchors,
      };
    };
    if (processed instanceof HTMLImageElement && processed.complete) {
      storeStrip(processed);
    } else {
      processed.onload = () => storeStrip(processed);
    }
  };
  img.src = RONIN_RUN_URL;
}

function loadSingleSheet(id: SpriteSheetId): void {
  if (typeof Image === 'undefined') return;
  const url = SHEET_URLS[id];
  const img = new Image();
  img.decoding = 'async';
  img.onload = () => {
    const processed = processTransparency(img, 4, 2);
    const checkAndStore = (finalImg: HTMLImageElement) => {
      const w = finalImg.naturalWidth || finalImg.width;
      const h = finalImg.naturalHeight || finalImg.height;
      if (w <= 0 || h <= 0) return;
      const cols = 4;
      const rows = 2;
      const frameW = w / cols;
      const frameH = h / rows;
      loadedSheets.set(id, {
        id,
        url,
        image: finalImg,
        flashCanvas: buildTintedSilhouette(finalImg, '#ffffff'),
        dashCanvas: buildTintedSilhouette(finalImg, id === 'shadow_shogun' ? '#70e8ff' : '#8ceeff'),
        cols,
        rows,
        frameW,
        frameH,
        baseScale: SHEET_BASE_SCALES[id],
        anchors: SHEET_ANCHORS[id] || DEFAULT_ANCHORS,
      });
      if (id === 'default') {
        const idleBounds = measureOpaqueCellBounds(finalImg, cols, rows, 0, 0);
        if (idleBounds) {
          roninIdleWorldH = idleBounds.visibleH * SHEET_BASE_SCALES.default;
          if (roninRunStrip && roninRunStrip.avgVisibleH > 0) {
            roninRunStrip.baseScale = roninIdleWorldH / roninRunStrip.avgVisibleH;
          }
          if (roninIdleMetaStrip && roninIdleMetaStrip.avgVisibleH > 0) {
            roninIdleMetaStrip.baseScale = roninIdleWorldH / roninIdleMetaStrip.avgVisibleH;
          }
          if (roninAttacksStrip && roninAttacksStrip.avgVisibleH > 0) {
            roninAttacksStrip.baseScale = roninIdleWorldH / roninAttacksStrip.avgVisibleH;
          }
          if (roninAirHurtStrip && roninAirHurtStrip.avgVisibleH > 0) {
            roninAirHurtStrip.baseScale = roninIdleWorldH / roninAirHurtStrip.avgVisibleH;
          }
          if (crimsonBanditIdleMetaStrip && crimsonBanditIdleMetaStrip.avgVisibleH > 0) {
            crimsonBanditIdleMetaStrip.baseScale =
              roninIdleWorldH / crimsonBanditIdleMetaStrip.avgVisibleH;
          }
          if (crimsonBanditRunStrip && crimsonBanditRunStrip.avgVisibleH > 0) {
            crimsonBanditRunStrip.baseScale = roninIdleWorldH / crimsonBanditRunStrip.avgVisibleH;
          }
          if (crimsonBanditAttacksStrip && crimsonBanditAttacksStrip.avgVisibleH > 0) {
            crimsonBanditAttacksStrip.baseScale =
              roninIdleWorldH / crimsonBanditAttacksStrip.avgVisibleH;
          }
          if (crimsonBanditAirHurtStrip && crimsonBanditAirHurtStrip.avgVisibleH > 0) {
            crimsonBanditAirHurtStrip.baseScale =
              roninIdleWorldH / crimsonBanditAirHurtStrip.avgVisibleH;
          }
          if (ironBruteIdleMetaStrip && ironBruteIdleMetaStrip.avgVisibleH > 0) {
            ironBruteIdleMetaStrip.baseScale =
              (roninIdleWorldH * IRON_BRUTE_HEIGHT_MULT) / ironBruteIdleMetaStrip.avgVisibleH;
          }
          if (ironBruteRunStrip && ironBruteRunStrip.avgVisibleH > 0) {
            ironBruteRunStrip.baseScale =
              (roninIdleWorldH * IRON_BRUTE_HEIGHT_MULT) / ironBruteRunStrip.avgVisibleH;
          }
          if (ironBruteAttacksStrip && ironBruteAttacksStrip.avgVisibleH > 0) {
            ironBruteAttacksStrip.baseScale =
              (roninIdleWorldH * IRON_BRUTE_HEIGHT_MULT) / ironBruteAttacksStrip.avgVisibleH;
          }
          if (ironBruteAirHurtStrip && ironBruteAirHurtStrip.avgVisibleH > 0) {
            ironBruteAirHurtStrip.baseScale =
              (roninIdleWorldH * IRON_BRUTE_HEIGHT_MULT) / ironBruteAirHurtStrip.avgVisibleH;
          }
          if (crimsonFangIdleMetaStrip && crimsonFangIdleMetaStrip.avgVisibleH > 0) {
            crimsonFangIdleMetaStrip.baseScale =
              (roninIdleWorldH * CRIMSON_FANG_HEIGHT_MULT) / crimsonFangIdleMetaStrip.avgVisibleH;
          }
          if (crimsonFangRunStrip && crimsonFangRunStrip.avgVisibleH > 0) {
            crimsonFangRunStrip.baseScale =
              (roninIdleWorldH * CRIMSON_FANG_HEIGHT_MULT) / crimsonFangRunStrip.avgVisibleH;
          }
          if (crimsonFangAttacksStrip && crimsonFangAttacksStrip.avgVisibleH > 0) {
            crimsonFangAttacksStrip.baseScale =
              (roninIdleWorldH * CRIMSON_FANG_HEIGHT_MULT) / crimsonFangAttacksStrip.avgVisibleH;
          }
          if (crimsonFangAirHurtStrip && crimsonFangAirHurtStrip.avgVisibleH > 0) {
            crimsonFangAirHurtStrip.baseScale =
              (roninIdleWorldH * CRIMSON_FANG_HEIGHT_MULT) / crimsonFangAirHurtStrip.avgVisibleH;
          }
          if (bloodMoonRexWalkStrip && bloodMoonRexWalkStrip.avgVisibleH > 0) {
            bloodMoonRexWalkStrip.baseScale =
              (roninIdleWorldH * BLOOD_MOON_REX_WALK_HEIGHT_MULT) /
              bloodMoonRexWalkStrip.avgVisibleH;
          }
          if (bloodMoonRexAttacksStrip && bloodMoonRexAttacksStrip.avgVisibleH > 0) {
            bloodMoonRexAttacksStrip.baseScale =
              (roninIdleWorldH * BLOOD_MOON_REX_WALK_HEIGHT_MULT) /
              bloodMoonRexAttacksStrip.avgVisibleH;
          }
          if (bloodMoonRexPhase2Strip && bloodMoonRexPhase2Strip.avgVisibleH > 0) {
            bloodMoonRexPhase2Strip.baseScale =
              (roninIdleWorldH * BLOOD_MOON_REX_WALK_HEIGHT_MULT) /
              bloodMoonRexPhase2Strip.avgVisibleH;
          }
        }
      }
    };
    if (processed instanceof HTMLImageElement && processed.complete) {
      checkAndStore(processed);
    } else {
      processed.onload = () => checkAndStore(processed);
    }
  };
  img.src = url;
}

export function preloadFighterSprites(): void {
  if (preloadStarted || typeof window === 'undefined') return;
  preloadStarted = true;
  loadSingleSheet('default');
  loadRoninRunStrip();
  loadRoninIdleMetaStrip();
  loadRoninAttacksStrip();
  loadRoninAirHurtStrip();
  loadCrimsonBanditIdleMetaStrip();
  loadCrimsonBanditRunStrip();
  loadCrimsonBanditAttacksStrip();
  loadCrimsonBanditAirHurtStrip();
  loadIronBruteIdleMetaStrip();
  loadIronBruteRunStrip();
  loadIronBruteAttacksStrip();
  loadIronBruteAirHurtStrip();
  loadCrimsonFangIdleMetaStrip();
  loadCrimsonFangRunStrip();
  loadCrimsonFangAttacksStrip();
  loadCrimsonFangAirHurtStrip();
  loadShadowShogunIdleMetaStrip();
  loadShadowShogunRunStrip();
  loadShadowShogunAttacksStrip();
  loadShadowShogunAirHurtStrip();
  loadPrimalBladeIdleMetaStrip();
  loadPrimalBladeRunStrip();
  loadPrimalBladeAttacksStrip();
  loadPrimalBladeAirHurtStrip();
  loadBloodMoonRexWalkStrip();
  loadBloodMoonRexAttacksStrip();
  loadBloodMoonRexPhase2Strip();
  loadSingleSheet('iron_brute');
  loadSingleSheet('crimson_fang');
  loadSingleSheet('shadow_shogun');
  loadSingleSheet('primal_blade');
  loadSingleSheet('blood_moon_rex');
  loadSingleSheet('crimson_bandit');
}

export function getLoadedSpriteSheet(id: SpriteSheetId): LoadedSpriteSheet | null {
  if (!preloadStarted && typeof window !== 'undefined') {
    preloadFighterSprites();
  }
  return loadedSheets.get(id) ?? null;
}

export function getLoadedRoninRunStrip(): LoadedSpriteStrip | null {
  if (!preloadStarted && typeof window !== 'undefined') {
    preloadFighterSprites();
  }
  return roninRunStrip;
}

export function getLoadedRoninIdleMetaStrip(): LoadedSpriteStrip | null {
  if (!preloadStarted && typeof window !== 'undefined') {
    preloadFighterSprites();
  }
  return roninIdleMetaStrip;
}

export function getLoadedRoninAttacksStrip(): LoadedSpriteStrip | null {
  if (!preloadStarted && typeof window !== 'undefined') {
    preloadFighterSprites();
  }
  return roninAttacksStrip;
}

export function getLoadedRoninAirHurtStrip(): LoadedSpriteStrip | null {
  if (!preloadStarted && typeof window !== 'undefined') {
    preloadFighterSprites();
  }
  return roninAirHurtStrip;
}

export function getLoadedCrimsonBanditIdleMetaStrip(): LoadedSpriteStrip | null {
  if (!preloadStarted && typeof window !== 'undefined') {
    preloadFighterSprites();
  }
  return crimsonBanditIdleMetaStrip;
}

export function getLoadedCrimsonBanditRunStrip(): LoadedSpriteStrip | null {
  if (!preloadStarted && typeof window !== 'undefined') {
    preloadFighterSprites();
  }
  return crimsonBanditRunStrip;
}

export function getLoadedCrimsonBanditAttacksStrip(): LoadedSpriteStrip | null {
  if (!preloadStarted && typeof window !== 'undefined') {
    preloadFighterSprites();
  }
  return crimsonBanditAttacksStrip;
}

export function getLoadedCrimsonBanditAirHurtStrip(): LoadedSpriteStrip | null {
  if (!preloadStarted && typeof window !== 'undefined') {
    preloadFighterSprites();
  }
  return crimsonBanditAirHurtStrip;
}

export function getLoadedIronBruteIdleMetaStrip(): LoadedSpriteStrip | null {
  if (!preloadStarted && typeof window !== 'undefined') {
    preloadFighterSprites();
  }
  return ironBruteIdleMetaStrip;
}

export function getLoadedIronBruteRunStrip(): LoadedSpriteStrip | null {
  if (!preloadStarted && typeof window !== 'undefined') {
    preloadFighterSprites();
  }
  return ironBruteRunStrip;
}

export function getLoadedIronBruteAttacksStrip(): LoadedSpriteStrip | null {
  if (!preloadStarted && typeof window !== 'undefined') {
    preloadFighterSprites();
  }
  return ironBruteAttacksStrip;
}

export function getLoadedIronBruteAirHurtStrip(): LoadedSpriteStrip | null {
  if (!preloadStarted && typeof window !== 'undefined') {
    preloadFighterSprites();
  }
  return ironBruteAirHurtStrip;
}

export function getLoadedCrimsonFangIdleMetaStrip(): LoadedSpriteStrip | null {
  if (!preloadStarted && typeof window !== 'undefined') {
    preloadFighterSprites();
  }
  return crimsonFangIdleMetaStrip;
}

export function getLoadedCrimsonFangRunStrip(): LoadedSpriteStrip | null {
  if (!preloadStarted && typeof window !== 'undefined') {
    preloadFighterSprites();
  }
  return crimsonFangRunStrip;
}

export function getLoadedCrimsonFangAttacksStrip(): LoadedSpriteStrip | null {
  if (!preloadStarted && typeof window !== 'undefined') {
    preloadFighterSprites();
  }
  return crimsonFangAttacksStrip;
}

export function getLoadedCrimsonFangAirHurtStrip(): LoadedSpriteStrip | null {
  if (!preloadStarted && typeof window !== 'undefined') {
    preloadFighterSprites();
  }
  return crimsonFangAirHurtStrip;
}

export function getLoadedShadowShogunIdleMetaStrip(): LoadedSpriteStrip | null {
  if (!preloadStarted && typeof window !== 'undefined') {
    preloadFighterSprites();
  }
  return shadowShogunIdleMetaStrip;
}

export function getLoadedShadowShogunRunStrip(): LoadedSpriteStrip | null {
  if (!preloadStarted && typeof window !== 'undefined') {
    preloadFighterSprites();
  }
  return shadowShogunRunStrip;
}

export function getLoadedShadowShogunAttacksStrip(): LoadedSpriteStrip | null {
  if (!preloadStarted && typeof window !== 'undefined') {
    preloadFighterSprites();
  }
  return shadowShogunAttacksStrip;
}

export function getLoadedShadowShogunAirHurtStrip(): LoadedSpriteStrip | null {
  if (!preloadStarted && typeof window !== 'undefined') {
    preloadFighterSprites();
  }
  return shadowShogunAirHurtStrip;
}

export function getLoadedPrimalBladeIdleMetaStrip(): LoadedSpriteStrip | null {
  if (!preloadStarted && typeof window !== 'undefined') {
    preloadFighterSprites();
  }
  return primalBladeIdleMetaStrip;
}

export function getLoadedPrimalBladeRunStrip(): LoadedSpriteStrip | null {
  if (!preloadStarted && typeof window !== 'undefined') {
    preloadFighterSprites();
  }
  return primalBladeRunStrip;
}

export function getLoadedPrimalBladeAttacksStrip(): LoadedSpriteStrip | null {
  if (!preloadStarted && typeof window !== 'undefined') {
    preloadFighterSprites();
  }
  return primalBladeAttacksStrip;
}

export function getLoadedPrimalBladeAirHurtStrip(): LoadedSpriteStrip | null {
  if (!preloadStarted && typeof window !== 'undefined') {
    preloadFighterSprites();
  }
  return primalBladeAirHurtStrip;
}

export function getLoadedBloodMoonRexWalkStrip(): LoadedSpriteStrip | null {
  if (!preloadStarted && typeof window !== 'undefined') {
    preloadFighterSprites();
  }
  return bloodMoonRexWalkStrip;
}

export function getLoadedBloodMoonRexAttacksStrip(): LoadedSpriteStrip | null {
  if (!preloadStarted && typeof window !== 'undefined') {
    preloadFighterSprites();
  }
  return bloodMoonRexAttacksStrip;
}

export function getLoadedBloodMoonRexPhase2Strip(): LoadedSpriteStrip | null {
  if (!preloadStarted && typeof window !== 'undefined') {
    preloadFighterSprites();
  }
  return bloodMoonRexPhase2Strip;
}

function resolveBaseSpriteId(
  f: FighterState,
  isExtra = false,
): SpriteSheetId {
  if (f.bossId === 'blood_moon_rex' || f.archetype === 'dino') {
    return 'blood_moon_rex';
  }
  if (f.bossId === 'crimson_fang' || f.characterId === 'crimson_fang') {
    return 'crimson_fang';
  }
  if (f.bossId === 'shadow_shogun' || f.characterId === 'shadow_shogun') {
    return 'shadow_shogun';
  }
  if (f.bossId === 'crimson_bandit') {
    return 'crimson_bandit';
  }
  if (f.characterId === 'iron_brute') {
    return 'iron_brute';
  }
  if (f.characterId === 'primal_blade') {
    return 'primal_blade';
  }
  if (f.characterId === 'default') {
    return 'default';
  }
  if (f.archetype === 'shogun') {
    return 'crimson_fang';
  }
  if (f.archetype === 'kage') {
    return 'shadow_shogun';
  }
  if (!isExtra && f.id === 1 && !f.archetype) {
    return 'crimson_fang';
  }
  return 'default';
}

export function resolveFighterSpriteId(
  f: FighterState,
  match: MatchState,
  isExtra = false,
): SpriteSheetId {
  const spriteId = resolveBaseSpriteId(f, isExtra);
  if (match.storyLevel !== undefined) {
    const playerFighter = match.fighters[0];
    const isStoryEnemy = isExtra || (playerFighter ? f.id !== playerFighter.id : f.id !== 0);
    const isSpecificActBoss =
      f.bossId === 'crimson_fang' ||
      f.bossId === 'shadow_shogun' ||
      f.bossId === 'blood_moon_rex';
    if (isStoryEnemy && !isSpecificActBoss) {
      const playerSpriteId = playerFighter ? resolveBaseSpriteId(playerFighter, false) : 'default';
      if (spriteId === playerSpriteId) {
        return playerSpriteId === 'crimson_bandit' ? 'iron_brute' : 'crimson_bandit';
      }
    }
  }
  return spriteId;
}

export function selectStandardFighterFrame(
  f: Pick<FighterState, 'pose' | 'attackKind' | 'attackTimer' | 'dashTimer' | 'grounded' | 'animTime' | 'hurtTimer' | 'stunTimer'>,
  match?: MatchState,
  sheetId: SpriteSheetId = 'default',
): { col: number; row: number } {
  if (sheetId === 'shadow_shogun') {
    return selectShadowShogunFrame(f, match, false);
  }
  if (sheetId === 'crimson_bandit') {
    if (f.hurtTimer > 0 || f.stunTimer > 0 || f.pose === 'hit' || f.pose === 'stun') {
      return { col: 3, row: 1 };
    }
    if ((f.dashTimer ?? 0) > 0 || f.attackKind === 'lunge' || f.attackKind === 'heavy' || f.attackKind === 'rage' || f.attackKind === 'waterArt') {
      return { col: 1, row: 1 };
    }
    if (f.attackKind === 'upSlash') {
      return { col: 1, row: 1 };
    }
    if (f.attackKind === 'slash') {
      return { col: 0, row: 1 };
    }
    if (f.pose === 'guard') {
      return { col: 2, row: 1 };
    }
    if (!f.grounded || f.pose === 'jump' || f.pose === 'doubleJump' || f.pose === 'fall') {
      return { col: 3, row: 0 };
    }
    if (f.pose === 'run') {
      return { col: Math.floor(f.animTime * 11) % 2 === 0 ? 1 : 2, row: 0 };
    }
    return { col: 0, row: 0 };
  }
  if (f.hurtTimer > 0 || f.stunTimer > 0 || f.pose === 'hit' || f.pose === 'stun') {
    return { col: 3, row: 1 };
  }
  if ((f.dashTimer ?? 0) > 0 || f.attackKind === 'lunge') {
    return { col: 3, row: 1 };
  }
  if (f.attackKind === 'upSlash') {
    return { col: 1, row: 1 };
  }
  if (f.attackKind === 'heavy' || f.attackKind === 'rage' || f.attackKind === 'waterArt') {
    return { col: 2, row: 1 };
  }
  if (f.attackKind === 'slash') {
    return { col: 0, row: 1 };
  }
  if (!f.grounded || f.pose === 'jump' || f.pose === 'doubleJump' || f.pose === 'fall') {
    return { col: 3, row: 0 };
  }
  if (f.pose === 'run') {
    return { col: Math.floor(f.animTime * 11) % 2 === 0 ? 1 : 2, row: 0 };
  }
  return { col: 0, row: 0 };
}

export function selectRexFrame(
  f: Pick<FighterState, 'pose' | 'attackKind' | 'animTime' | 'hurtTimer' | 'stunTimer' | 'vx'>,
  match?: MatchState,
): { col: number; row: number } {
  const rb = match?.rexBoss;
  if (
    f.hurtTimer > 0 ||
    f.stunTimer > 0 ||
    rb?.pattern === 'vulnerableRecover' ||
    f.pose === 'hit' ||
    f.pose === 'stun'
  ) {
    return { col: 3, row: 1 }; // (3,1) Stunned / vulnerable recovery pose
  }
  if (rb?.pattern === 'leapRise' || rb?.pattern === 'leapPause' || rb?.pattern === 'leapSlam') {
    return { col: 2, row: 1 }; // (2,1) Enraged Phase 2 leaping slam
  }
  if (rb?.pattern === 'stompWindup' || rb?.pattern === 'stompSlam') {
    return { col: 1, row: 1 }; // (1,1) Ground stomp
  }
  if (rb?.pattern === 'tailWindup' || rb?.pattern === 'tailSweep') {
    return { col: 0, row: 1 }; // (0,1) Low tail sweep attack
  }
  if (rb?.pattern === 'roarPulse' || rb?.pattern === 'enrageTransition') {
    return { col: 3, row: 0 }; // (3,0) Roar pulse attack
  }
  if (f.pose === 'run' || Math.abs(f.vx) > 10) {
    return { col: Math.floor(f.animTime * 6) % 2 === 0 ? 1 : 2, row: 0 }; // (1,0) and (2,0) Heavy stalking walk cycle
  }
  return { col: 0, row: 0 }; // (0,0) Idle stance
}

export function selectShadowShogunFrame(
  f: Pick<
    FighterState,
    'pose' | 'attackKind' | 'attackTimer' | 'dashTimer' | 'grounded' | 'animTime' | 'hurtTimer' | 'stunTimer'
  >,
  match?: MatchState,
  isBoss = false,
): { col: number; row: number } {
  const sb = isBoss ? match?.shadowBoss : undefined;

  if (
    sb?.pattern === 'moonRecover' ||
    f.hurtTimer > 0 ||
    f.stunTimer > 0 ||
    f.pose === 'hit' ||
    f.pose === 'stun'
  ) {
    return { col: 3, row: 1 };
  }
  if (sb?.pattern === 'moonCharge' || sb?.pattern === 'moonTelegraph') {
    return { col: 2, row: 1 };
  }
  if (sb?.pattern === 'counterLunge' || (f.dashTimer ?? 0) > 0 || f.attackKind === 'lunge') {
    return { col: 1, row: 1 };
  }
  if (sb?.pattern === 'moonFire') {
    return { col: 0, row: 1 };
  }
  if (sb?.pattern === 'parryStance') {
    return { col: 0, row: 0 };
  }
  if (f.attackKind === 'upSlash') {
    return { col: 2, row: 1 };
  }
  if (f.attackKind === 'rage' || f.attackKind === 'waterArt' || f.attackKind === 'heavy') {
    return f.attackTimer < 0.16 ? { col: 2, row: 1 } : { col: 0, row: 1 };
  }
  if (f.attackKind === 'slash') {
    return { col: 0, row: 1 };
  }
  if (!f.grounded || f.pose === 'jump' || f.pose === 'doubleJump' || f.pose === 'fall') {
    return { col: 3, row: 0 };
  }
  if (f.pose === 'run') {
    return { col: Math.floor(f.animTime * 11) % 2 === 0 ? 1 : 2, row: 0 };
  }
  return { col: 0, row: 0 };
}

export function selectAfterimageFrame(
  sheetId: SpriteSheetId,
  pose: FighterPose,
  attackKind: AttackKind | null,
  isDash?: boolean,
): { col: number; row: number } {
  const fake = {
    pose,
    attackKind,
    attackTimer: 0.25,
    dashTimer: isDash ? 0.1 : 0,
    grounded: pose !== 'jump' && pose !== 'doubleJump' && pose !== 'fall',
    animTime: 0,
    hurtTimer: 0,
    stunTimer: 0,
  };
  if (sheetId === 'blood_moon_rex') {
    return { col: 3, row: 0 };
  }
  return sheetId === 'shadow_shogun'
    ? selectShadowShogunFrame(fake)
    : selectStandardFighterFrame(fake, undefined, sheetId);
}
