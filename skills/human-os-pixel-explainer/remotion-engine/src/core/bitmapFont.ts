import { ColorInput, PixelBuf } from './pixelCore';

const GLYPHS: Record<string, readonly string[]> = {
  A: ['.###.', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  B: ['####.', '#...#', '#...#', '####.', '#...#', '#...#', '####.'],
  C: ['.####', '#....', '#....', '#....', '#....', '#....', '.####'],
  D: ['####.', '#...#', '#...#', '#...#', '#...#', '#...#', '####.'],
  E: ['#####', '#....', '#....', '####.', '#....', '#....', '#####'],
  F: ['#####', '#....', '#....', '####.', '#....', '#....', '#....'],
  G: ['.####', '#....', '#....', '#..##', '#...#', '#...#', '.####'],
  H: ['#...#', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  I: ['.###.', '..#..', '..#..', '..#..', '..#..', '..#..', '.###.'],
  J: ['..###', '...#.', '...#.', '...#.', '#..#.', '#..#.', '.##..'],
  K: ['#...#', '#..#.', '#.#..', '##...', '#.#..', '#..#.', '#...#'],
  L: ['#....', '#....', '#....', '#....', '#....', '#....', '#####'],
  M: ['#...#', '##.##', '#.#.#', '#...#', '#...#', '#...#', '#...#'],
  N: ['#...#', '##..#', '#.#.#', '#..##', '#...#', '#...#', '#...#'],
  O: ['.###.', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
  P: ['####.', '#...#', '#...#', '####.', '#....', '#....', '#....'],
  Q: ['.###.', '#...#', '#...#', '#...#', '#.#.#', '#..#.', '.##.#'],
  R: ['####.', '#...#', '#...#', '####.', '#.#..', '#..#.', '#...#'],
  S: ['.####', '#....', '#....', '.###.', '....#', '....#', '####.'],
  T: ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '..#..'],
  U: ['#...#', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
  V: ['#...#', '#...#', '#...#', '#...#', '#...#', '.#.#.', '..#..'],
  W: ['#...#', '#...#', '#...#', '#...#', '#.#.#', '##.##', '#...#'],
  X: ['#...#', '#...#', '.#.#.', '..#..', '.#.#.', '#...#', '#...#'],
  Y: ['#...#', '#...#', '.#.#.', '..#..', '..#..', '..#..', '..#..'],
  Z: ['#####', '....#', '...#.', '..#..', '.#...', '#....', '#####'],
  a: ['.....', '.....', '.###.', '....#', '.####', '#...#', '.####'],
  b: ['#....', '#....', '####.', '#...#', '#...#', '#...#', '####.'],
  c: ['.....', '.....', '.####', '#....', '#....', '#....', '.####'],
  d: ['....#', '....#', '.####', '#...#', '#...#', '#...#', '.####'],
  e: ['.....', '.....', '.###.', '#...#', '#####', '#....', '.####'],
  f: ['..###', '.#...', '####.', '.#...', '.#...', '.#...', '.#...'],
  g: ['.....', '.....', '.####', '#...#', '.####', '....#', '.###.'],
  h: ['#....', '#....', '####.', '#...#', '#...#', '#...#', '#...#'],
  i: ['..#..', '.....', '.##..', '..#..', '..#..', '..#..', '.###.'],
  j: ['...#.', '.....', '..##.', '...#.', '...#.', '#..#.', '.##..'],
  k: ['#....', '#....', '#..#.', '#.#..', '##...', '#.#..', '#..#.'],
  l: ['.##..', '..#..', '..#..', '..#..', '..#..', '..#..', '.###.'],
  m: ['.....', '.....', '##.#.', '#.#.#', '#.#.#', '#...#', '#...#'],
  n: ['.....', '.....', '####.', '#...#', '#...#', '#...#', '#...#'],
  o: ['.....', '.....', '.###.', '#...#', '#...#', '#...#', '.###.'],
  p: ['.....', '.....', '####.', '#...#', '####.', '#....', '#....'],
  q: ['.....', '.....', '.####', '#...#', '.####', '....#', '....#'],
  r: ['.....', '.....', '#.##.', '##..#', '#....', '#....', '#....'],
  s: ['.....', '.....', '.####', '#....', '.###.', '....#', '####.'],
  t: ['.#...', '.#...', '####.', '.#...', '.#...', '.#..#', '..##.'],
  u: ['.....', '.....', '#...#', '#...#', '#...#', '#...#', '.####'],
  v: ['.....', '.....', '#...#', '#...#', '#...#', '.#.#.', '..#..'],
  w: ['.....', '.....', '#...#', '#...#', '#.#.#', '#.#.#', '.#.#.'],
  x: ['.....', '.....', '#...#', '.#.#.', '..#..', '.#.#.', '#...#'],
  y: ['.....', '.....', '#...#', '#...#', '.####', '....#', '.###.'],
  z: ['.....', '.....', '#####', '...#.', '..#..', '.#...', '#####'],
  '0': ['.###.', '#..##', '#.#.#', '#.#.#', '##..#', '#...#', '.###.'],
  '1': ['..#..', '.##..', '..#..', '..#..', '..#..', '..#..', '.###.'],
  '2': ['.###.', '#...#', '....#', '..##.', '.#...', '#....', '#####'],
  '3': ['####.', '....#', '....#', '.###.', '....#', '....#', '####.'],
  '4': ['#..#.', '#..#.', '#..#.', '#####', '...#.', '...#.', '...#.'],
  '5': ['#####', '#....', '####.', '....#', '....#', '#...#', '.###.'],
  '6': ['.###.', '#....', '####.', '#...#', '#...#', '#...#', '.###.'],
  '7': ['#####', '....#', '...#.', '..#..', '.#...', '.#...', '.#...'],
  '8': ['.###.', '#...#', '#...#', '.###.', '#...#', '#...#', '.###.'],
  '9': ['.###.', '#...#', '#...#', '.####', '....#', '...#.', '.##..'],
  ' ': ['.....', '.....', '.....', '.....', '.....', '.....', '.....'],
  '.': ['.....', '.....', '.....', '.....', '.....', '.##..', '.##..'],
  ',': ['.....', '.....', '.....', '.....', '..##.', '..#..', '.#...'],
  '!': ['..#..', '..#..', '..#..', '..#..', '..#..', '.....', '..#..'],
  '?': ['.###.', '#...#', '....#', '..##.', '..#..', '.....', '..#..'],
  ':': ['.....', '..#..', '..#..', '.....', '..#..', '..#..', '.....'],
  ';': ['.....', '..#..', '..#..', '.....', '..#..', '..#..', '.#...'],
  '-': ['.....', '.....', '.....', '####.', '.....', '.....', '.....'],
  '+': ['.....', '..#..', '..#..', '#####', '..#..', '..#..', '.....'],
  '=': ['.....', '.....', '#####', '.....', '#####', '.....', '.....'],
  '%': ['##..#', '##.#.', '..#..', '.#...', '#.##.', '.##..', '.....'],
  '/': ['....#', '...#.', '...#.', '..#..', '.#...', '.#...', '#....'],
  '(': ['...#.', '..#..', '.#...', '.#...', '.#...', '..#..', '...#.'],
  ')': ['.#...', '..#..', '...#.', '...#.', '...#.', '..#..', '.#...'],
  '[': ['.###.', '.#...', '.#...', '.#...', '.#...', '.#...', '.###.'],
  ']': ['.###.', '...#.', '...#.', '...#.', '...#.', '...#.', '.###.'],
  "'": ['..#..', '..#..', '.#...', '.....', '.....', '.....', '.....'],
  '"': ['.#.#.', '.#.#.', '.....', '.....', '.....', '.....', '.....'],
  '#': ['.#.#.', '#####', '.#.#.', '.#.#.', '#####', '.#.#.', '.....'],
  '_': ['.....', '.....', '.....', '.....', '.....', '.....', '#####'],
  '>': ['.#...', '..#..', '...#.', '....#', '...#.', '..#..', '.#...'],
  '<': ['...#.', '..#..', '.#...', '#....', '.#...', '..#..', '...#.'],
  '*': ['.....', '#.#.#', '.###.', '#####', '.###.', '#.#.#', '.....'],
  '&': ['.##..', '#..#.', '.##..', '#.#.#', '#..#.', '#..#.', '.##.#'],
  '$': ['..#..', '.####', '#.#..', '.###.', '..#.#', '####.', '..#..'],
  '|': ['..#..', '..#..', '..#..', '..#..', '..#..', '..#..', '..#..'],
};

export const GLYPH_W = 5;
export const GLYPH_H = 7;
export const CHAR_ADVANCE = 6;

/** Normalize smart typography & Unicode symbols into supported 5x7 ASCII glyphs so no character turns blank */
export function normalizeBitmapText(text: string): string {
  return text
    .replace(/—/g, '--')
    .replace(/–/g, '-')
    .replace(/[’‘]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/…/g, '...')
    .replace(/→/g, '->')
    .replace(/▼/g, 'v')
    .replace(/▲/g, '^')
    .replace(/•/g, '*');
}

export function measureText(text: string, scale = 1): number {
  const norm = normalizeBitmapText(text);
  if (!norm.length) return 0;
  return (norm.length * CHAR_ADVANCE - 1) * Math.max(1, Math.round(scale));
}

export function drawBitmapText(
  buf: PixelBuf,
  x: number,
  y: number,
  text: string,
  color: ColorInput,
  opt: {
    scale?: number;
    shadowColor?: ColorInput;
    outlineColor?: ColorInput;
    /** Logical pixel thickness of outline (defaults to 1 for crisp hi-bit legibility even at scale=2) */
    outlineThickness?: number;
    align?: 'left' | 'center' | 'right';
    /** Optional dark pixel backing pill/scrim behind floating text for guaranteed legibility */
    plateBg?: ColorInput;
    /** Optional 1px border around the backing pill */
    plateBorder?: ColorInput;
    /** Opacity/mix (0..1) of the backing plate; 1 = solid dark plate, 0.78 = subtle semi-opaque scrim */
    plateAlpha?: number;
    platePadX?: number;
    platePadY?: number;
  } = {}
): number {
  const cleanText = normalizeBitmapText(text);
  const sc = Math.max(1, Math.round(opt.scale ?? 1));
  const outTh = Math.max(1, Math.round(opt.outlineThickness ?? (sc > 1 ? 1 : sc)));
  const width = measureText(cleanText, sc);
  const height = GLYPH_H * sc;
  let startX = Math.round(x);
  if (opt.align === 'center') startX = Math.round(x - width / 2);
  else if (opt.align === 'right') startX = Math.round(x - width);
  const startY = Math.round(y);

  // Guaranteed readability backing plate / semi-opaque dark scrim pill
  if (opt.plateBg !== undefined) {
    const padX = opt.platePadX ?? (sc > 1 ? 5 : 4);
    const padY = opt.platePadY ?? (sc > 1 ? 3 : 2);
    const px = startX - padX;
    const py = startY - padY;
    const pw = width + padX * 2;
    const ph = height + padY * 2;
    const alpha = opt.plateAlpha ?? 0.88;
    if (alpha >= 0.98) {
      buf.rect(px + 1, py, pw - 2, ph, opt.plateBg);
      buf.rect(px, py + 1, pw, ph - 2, opt.plateBg);
    } else {
      buf.rectTintDither(px + 1, py, pw - 2, ph, opt.plateBg, alpha, 1);
      buf.rectTintDither(px, py + 1, 1, ph - 2, opt.plateBg, alpha, 1);
      buf.rectTintDither(px + pw - 1, py + 1, 1, ph - 2, opt.plateBg, alpha, 1);
    }
    if (opt.plateBorder !== undefined) {
      buf.rect(px + 1, py, pw - 2, 1, opt.plateBorder);
      buf.rect(px + 1, py + ph - 1, pw - 2, 1, opt.plateBorder);
      buf.rect(px, py + 1, 1, ph - 2, opt.plateBorder);
      buf.rect(px + pw - 1, py + 1, 1, ph - 2, opt.plateBorder);
    }
  }

  const plot = (gx: number, gy: number, rows: readonly string[], c: ColorInput) => {
    for (let r = 0; r < GLYPH_H; r++) {
      const row = rows[r];
      for (let i = 0; i < GLYPH_W; i++) {
        if (row[i] === '#') {
          if (sc === 1) buf.pset(gx + i, gy + r, c);
          else buf.rect(gx + i * sc, gy + r * sc, sc, sc, c);
        }
      }
    }
  };

  let cx = startX;
  for (let i = 0; i < cleanText.length; i++) {
    const ch = cleanText[i];
    const glyph = GLYPHS[ch] ?? GLYPHS[ch.toUpperCase()] ?? GLYPHS[' '];
    if (opt.outlineColor !== undefined) {
      // Full 8-neighbor crisp dark pixel outline for 100% legibility over any background
      plot(cx - outTh, startY - outTh, glyph, opt.outlineColor);
      plot(cx, startY - outTh, glyph, opt.outlineColor);
      plot(cx + outTh, startY - outTh, glyph, opt.outlineColor);
      plot(cx - outTh, startY, glyph, opt.outlineColor);
      plot(cx + outTh, startY, glyph, opt.outlineColor);
      plot(cx - outTh, startY + outTh, glyph, opt.outlineColor);
      plot(cx, startY + outTh, glyph, opt.outlineColor);
      plot(cx + outTh, startY + outTh, glyph, opt.outlineColor);
    } else if (opt.shadowColor !== undefined) {
      plot(cx + outTh, startY + outTh, glyph, opt.shadowColor);
    }
    plot(cx, startY, glyph, color);
    cx += CHAR_ADVANCE * sc;
  }
  return width;
}

/**
 * Convenience helper for floating world/HUD labels that MUST stay legible over
 * bright clouds, mist, tiles, or neon lights (dark pixel pill + 1px outline).
 */
export function drawScrimmedLabel(
  buf: PixelBuf,
  x: number,
  y: number,
  text: string,
  color: ColorInput,
  bg: ColorInput,
  border: ColorInput,
  opt: {
    scale?: number;
    align?: 'left' | 'center' | 'right';
    alpha?: number;
  } = {}
): number {
  return drawBitmapText(buf, x, y, text, color, {
    scale: opt.scale ?? 1,
    align: opt.align ?? 'center',
    outlineColor: bg,
    plateBg: bg,
    plateBorder: border,
    plateAlpha: opt.alpha ?? 0.88,
  });
}

export function wrapBitmapText(text: string, maxCharsPerLine: number): string[] {
  const words = normalizeBitmapText(text).trim().split(/\s+/);
  const lines: string[] = [];
  let current = '';
  for (const w of words) {
    if (!current) current = w;
    else if (current.length + 1 + w.length <= maxCharsPerLine) current += ' ' + w;
    else {
      lines.push(current);
      current = w;
    }
  }
  if (current) lines.push(current);
  return lines;
}

const DEBUFF_WORDS = new Set([
  'bug', 'bugs', 'drain', 'drains', 'draining', 'residue', 'awful', 'wall', 'fear',
  'shame', 'guilt', 'crash', 'tax', 'trap', 'debuff', 'leak', 'frozen', 'stuck',
  'overload', 'friction', 'panic', 'lazy', 'broken', 'costs', 'steals', 'loss', 'block',
  'dread', 'exhausted', 'stalled', 'scroll', 'scrolling', 'worry', 'overwhelm',
  // Indonesian (`lang: 'id'`) debuff keywords
  'lelah', 'tunda', 'menunda', 'jebakan', 'beban', 'macet', 'bocor', 'malas', 'panik', 'rusak', 'residu',
]);
const BUFF_WORDS = new Set([
  'patch', 'flow', 'clear', 'clears', 'reset', 'plan', 'buff', 'start', 'win',
  'shatter', 'shatters', 'done', 'park', 'parked', 'save', 'focus', 'clarity', 'free', 'fix',
  'step', 'calm', 'quiet', 'breathe', 'tip', 'ready', 'simple',
  // Indonesian (`lang: 'id'`) buff keywords
  'fokus', 'rencana', 'jeda', 'selesai', 'tenang', 'mulai', 'simpan', 'lega', 'beres', 'solusi',
]);
const WARN_WORDS = new Set([
  'wait', 'warning', 'loop', 'loops', 'alert', 'still', 'secret', 'catch', 'twist', 'boss', 'not',
  'why', 'never', 'actually',
  // Indonesian (`lang: 'id'`) warning keywords
  'tunggu', 'waspada', 'bukan', 'masih', 'rahasia', 'jebak', 'bos',
]);
const INFO_WORDS = new Set([
  'brain', 'os', 'ram', 'if', 'then', 'switch', 'tab', 'tabs', 'study', 'studies', 'research', 'science',
  'seconds', 'sec', 'minutes', 'min', '60s', '30s', 'note', 'draft',
  // Indonesian (`lang: 'id'`) system/info keywords
  'otak', 'jika', 'maka', 'detik', 'menit', 'riset', 'studi', 'pindah', 'layar',
]);

export function classifyKeywordSemantic(word: string): 'debuff' | 'buff' | 'warning' | 'info' | 'neutral' {
  const clean = word.toLowerCase().replace(/[^a-z0-9]/g, '');
  if (!clean) return 'neutral';
  if (DEBUFF_WORDS.has(clean)) return 'debuff';
  if (BUFF_WORDS.has(clean)) return 'buff';
  if (WARN_WORDS.has(clean)) return 'warning';
  if (INFO_WORDS.has(clean)) return 'info';
  return 'neutral';
}

/**
 * Mobile-first large Karaoke Caption Renderer (v2.1):
 * - Renders at scale=2 (14 logical px = 56px physical + outline = 64px, ~1.8x legacy 36px!)
 * - Wraps cleanly to 16-18 characters per line inside SAFE_ZONE_270 (w <= 214px)
 * - Highlights the currently spoken word (word-by-word karaoke) AND applies fixed semantic
 *   keyword colors (coral=debuff, mint=buff, amber=warning, cyan=info) on a high-contrast dark plate.
 */
export function drawKaraokeCaption(
  buf: PixelBuf,
  text: string,
  progress: number, // 0..1 across beat speech duration
  opt: {
    cx: number;
    bottomY: number;
    maxWidth?: number;
    maxCharsPerLine?: number;
    scale?: number;
    mode?: 'karaoke' | 'typewriter';
    /** Optional exact VO-synced word index from vo_<slug>.timing.json */
    activeWordIdx?: number;
    colors: {
      base: ColorInput;
      active: ColorInput;
      debuff: ColorInput;
      buff: ColorInput;
      warning: ColorInput;
      info: ColorInput;
      outline: ColorInput;
      plateBg: ColorInput;
      plateBorder: ColorInput;
    };
  }
): { x: number; y: number; w: number; h: number } {
  const cleanCaption = normalizeBitmapText(text);
  const sc = Math.max(1, Math.round(opt.scale ?? 2));
  // At scale=2 (12px/char), 16 chars = 190px + 12px padding = 202px (comfortably inside 214px safe zone!)
  const maxChars = opt.maxCharsPerLine ?? (sc >= 2 ? 16 : 24);
  const mode = opt.mode ?? 'karaoke';
  const wrappedLines = wrapBitmapText(cleanCaption, maxChars);
  if (wrappedLines.length > 3) {
    console.warn(`[bitmapFont] Caption wrapped to ${wrappedLines.length} lines (>3) and was clipped: "${cleanCaption}"`);
  }
  const lines = wrappedLines.slice(0, 3);
  if (lines.length === 0) return { x: opt.cx, y: opt.bottomY, w: 0, h: 0 };

  const allWords = lines.flatMap((ln) => ln.split(' ').filter(Boolean));
  const totalWords = Math.max(1, allWords.length);
  const clampedP = Math.max(0, Math.min(1, progress));
  const activeWordIdx =
    opt.activeWordIdx !== undefined
      ? Math.max(0, Math.min(totalWords - 1, opt.activeWordIdx))
      : Math.min(totalWords - 1, Math.floor(clampedP * totalWords));
  const visibleCharsTotal = Math.max(2, Math.floor(clampedP * cleanCaption.length));

  const lineH = GLYPH_H * sc + (sc >= 2 ? 5 : 4);
  const longestW = Math.max(...lines.map((l) => measureText(l, sc)), 48);
  const padX = 6;
  const padY = 5;
  const maxW = opt.maxWidth ?? 214;
  const boxW = Math.min(maxW, longestW + padX * 2);
  const boxH = lines.length * lineH - (sc >= 2 ? 3 : 2) + padY * 2;

  const bx = Math.max(14, Math.min(228 - boxW, Math.round(opt.cx - boxW / 2)));
  const by = Math.max(68, Math.min(374 - boxH, Math.round(opt.bottomY - boxH)));

  // High-contrast dark pixel plate + crisp border
  buf.rect(bx + 1, by, boxW - 2, boxH, opt.colors.plateBg);
  buf.rect(bx, by + 1, boxW, boxH - 2, opt.colors.plateBg);
  buf.rect(bx + 1, by, boxW - 2, 1, opt.colors.plateBorder);
  buf.rect(bx + 1, by + boxH - 1, boxW - 2, 1, opt.colors.plateBorder);
  buf.rect(bx, by + 1, 1, boxH - 2, opt.colors.plateBorder);
  buf.rect(bx + boxW - 1, by + 1, 1, boxH - 2, opt.colors.plateBorder);

  const spaceW = CHAR_ADVANCE * sc;
  let globalWordIdx = 0;
  let charBudget = visibleCharsTotal;

  lines.forEach((line, lIdx) => {
    const lineW = measureText(line, sc);
    let drawX = Math.round(bx + (boxW - lineW) / 2);
    const drawY = by + padY + lIdx * lineH;

    if (mode === 'typewriter') {
      if (charBudget <= 0) return;
      const slice = line.slice(0, charBudget);
      charBudget -= line.length + 1;
      drawBitmapText(buf, drawX, drawY, slice, opt.colors.base, {
        scale: sc,
        outlineColor: opt.colors.outline,
        outlineThickness: 1,
      });
      return;
    }

    const words = line.split(' ').filter(Boolean);
    for (let wIdx = 0; wIdx < words.length; wIdx++) {
      const word = words[wIdx];
      const isActive = globalWordIdx === activeWordIdx;
      const isPast = globalWordIdx < activeWordIdx;
      const sem = classifyKeywordSemantic(word);
      const semCol =
        sem === 'debuff'
          ? opt.colors.debuff
          : sem === 'buff'
            ? opt.colors.buff
            : sem === 'warning'
              ? opt.colors.warning
              : sem === 'info'
                ? opt.colors.info
                : null;

      let wordCol = opt.colors.base;
      if (isActive) {
        wordCol = semCol ?? opt.colors.active;
      } else if (semCol && isPast) {
        wordCol = semCol;
      } else if (semCol) {
        wordCol = semCol;
      }

      // Subtle active word highlight bar underneath active spoken word
      const ww = measureText(word, sc);
      if (isActive) {
        buf.rect(drawX - 1, drawY + GLYPH_H * sc + 1, ww + 2, 2, wordCol);
      }
      drawBitmapText(buf, drawX, drawY - (isActive ? 1 : 0), word, wordCol, {
        scale: sc,
        outlineColor: opt.colors.outline,
        outlineThickness: 1,
      });
      drawX += ww + spaceW;
      globalWordIdx++;
    }
  });

  return { x: bx, y: by, w: boxW, h: boxH };
}
