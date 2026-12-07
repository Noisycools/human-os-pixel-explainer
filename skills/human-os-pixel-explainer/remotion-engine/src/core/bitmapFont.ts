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
};

export const GLYPH_W = 5;
export const GLYPH_H = 7;
export const CHAR_ADVANCE = 6;

export function measureText(text: string, scale = 1): number {
  if (!text.length) return 0;
  return (text.length * CHAR_ADVANCE - 1) * Math.max(1, Math.round(scale));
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
  const sc = Math.max(1, Math.round(opt.scale ?? 1));
  const width = measureText(text, sc);
  const height = GLYPH_H * sc;
  let startX = Math.round(x);
  if (opt.align === 'center') startX = Math.round(x - width / 2);
  else if (opt.align === 'right') startX = Math.round(x - width);
  const startY = Math.round(y);

  // Guaranteed readability backing plate / semi-opaque dark scrim pill
  if (opt.plateBg !== undefined) {
    const padX = opt.platePadX ?? (sc > 1 ? 6 : 4);
    const padY = opt.platePadY ?? (sc > 1 ? 4 : 2);
    const px = startX - padX;
    const py = startY - padY;
    const pw = width + padX * 2;
    const ph = height + padY * 2;
    const alpha = opt.plateAlpha ?? 0.86;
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
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const glyph = GLYPHS[ch] ?? GLYPHS[ch.toUpperCase()] ?? GLYPHS[' '];
    if (opt.outlineColor !== undefined) {
      // Full 8-neighbor crisp dark pixel outline for 100% legibility over any background
      plot(cx - sc, startY - sc, glyph, opt.outlineColor);
      plot(cx, startY - sc, glyph, opt.outlineColor);
      plot(cx + sc, startY - sc, glyph, opt.outlineColor);
      plot(cx - sc, startY, glyph, opt.outlineColor);
      plot(cx + sc, startY, glyph, opt.outlineColor);
      plot(cx - sc, startY + sc, glyph, opt.outlineColor);
      plot(cx, startY + sc, glyph, opt.outlineColor);
      plot(cx + sc, startY + sc, glyph, opt.outlineColor);
    } else if (opt.shadowColor !== undefined) {
      plot(cx + sc, startY + sc, glyph, opt.shadowColor);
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
  const words = text.trim().split(/\s+/);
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
