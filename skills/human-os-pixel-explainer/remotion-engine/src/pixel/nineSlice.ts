import { HumanOsPalette } from './palettes';
import { ColorInput, PixelBuf } from './pixelCore';

/**
 * Crisp 9-slice RPG window box (Celeste / Stardew Valley inspired)
 * Strictly integer coordinates, beveled highlights, corner rivets, drop shadow.
 */
export function drawNineSliceBox(
  buf: PixelBuf,
  x: number,
  y: number,
  w: number,
  h: number,
  pal: HumanOsPalette,
  opt: {
    bg?: ColorInput;
    border?: ColorInput;
    highlight?: ColorInput;
    shadow?: ColorInput;
    accentTopBar?: ColorInput;
    dropShadow?: boolean;
  } = {}
): void {
  const ix = Math.round(x);
  const iy = Math.round(y);
  const iw = Math.round(w);
  const ih = Math.round(h);
  const bg = opt.bg ?? pal.panelBg;
  const border = opt.border ?? pal.panelBorder;
  const hi = opt.highlight ?? pal.panelHighlight;
  const sh = opt.shadow ?? pal.void;

  if (opt.dropShadow !== false) {
    buf.rectDither(ix + 2, iy + 2, iw, ih, pal.void, 0.55);
  }

  // Rounded 1px-notched outer void outline
  buf.rect(ix + 1, iy, iw - 2, 1, sh);
  buf.rect(ix + 1, iy + ih - 1, iw - 2, 1, sh);
  buf.rect(ix, iy + 1, 1, ih - 2, sh);
  buf.rect(ix + iw - 1, iy + 1, 1, ih - 2, sh);

  // Main fill
  buf.rect(ix + 1, iy + 1, iw - 2, ih - 2, bg);

  // Outer frame border (1px inside outline)
  buf.rect(ix + 2, iy + 1, iw - 4, 1, border);
  buf.rect(ix + 2, iy + ih - 2, iw - 4, 1, border);
  buf.rect(ix + 1, iy + 2, 1, ih - 4, border);
  buf.rect(ix + iw - 2, iy + 2, 1, ih - 4, border);

  // Top & left subtle bevel highlight
  buf.rect(ix + 3, iy + 2, iw - 6, 1, hi);
  buf.rect(ix + 2, iy + 3, 1, ih - 6, border);

  // Corner pixel rivets (classic 16-bit RPG trim)
  buf.pset(ix + 2, iy + 2, hi);
  buf.pset(ix + iw - 3, iy + 2, hi);
  buf.pset(ix + 2, iy + ih - 3, hi);
  buf.pset(ix + iw - 3, iy + ih - 3, hi);

  // Inner dark shadow along bottom/right edge
  buf.rect(ix + 3, iy + ih - 3, iw - 6, 1, pal.ink);
  buf.rect(ix + iw - 3, iy + 3, 1, ih - 6, pal.ink);

  if (opt.accentTopBar !== undefined) {
    buf.rect(ix + 3, iy + 3, iw - 6, 2, opt.accentTopBar);
  }
}

export type PixelIconId =
  | 'hp'
  | 'stamina'
  | 'focus'
  | 'dopamine'
  | 'debuff'
  | 'buff'
  | 'check'
  | 'bug'
  | 'caret'
  | 'lock'
  | 'spark';

const ICON_PATTERNS: Record<PixelIconId, readonly string[]> = {
  hp: [
    '.##.##.',
    '#######',
    '#L#####',
    '#######',
    '.#####.',
    '..###..',
    '...#...',
  ],
  stamina: [
    '...##..',
    '..###..',
    '.##L#..',
    '######.',
    '..###..',
    '.###...',
    '.##....',
  ],
  focus: [
    '..###..',
    '.#...#.',
    '#..L..#',
    '#.###.#',
    '#..#..#',
    '.#...#.',
    '..###..',
  ],
  dopamine: [
    '...#...',
    '..#L#..',
    '.#####.',
    '###L###',
    '.#####.',
    '..###..',
    '...#...',
  ],
  debuff: [
    '..###..',
    '.#####.',
    '#.#.#.#',
    '#######',
    '.#####.',
    '..#.#..',
    '..###..',
  ],
  buff: [
    '...#...',
    '..###..',
    '.##L##.',
    '#######',
    '..###..',
    '..###..',
    '..###..',
  ],
  check: [
    '......#',
    '.....##',
    '....##.',
    '#..##..',
    '####...',
    '.##....',
    '.......',
  ],
  bug: [
    '.#...#.',
    '..###..',
    '#######',
    '.#L#L#.',
    '#######',
    '#..#..#',
    '.......',
  ],
  caret: [
    '#######',
    '.#####.',
    '..###..',
    '...#...',
  ],
  lock: [
    '..###..',
    '.#...#.',
    '.#...#.',
    '#######',
    '###L###',
    '#######',
    '#######',
  ],
  spark: [
    '..#..',
    '..#..',
    '##L##',
    '..#..',
    '..#..',
  ],
};

export function drawPixelIcon(
  buf: PixelBuf,
  x: number,
  y: number,
  icon: PixelIconId,
  mainColor: ColorInput,
  lightColor: ColorInput,
  outlineColor?: ColorInput,
  scale = 1
): void {
  const rows = ICON_PATTERNS[icon];
  const ix = Math.round(x);
  const iy = Math.round(y);
  const sc = Math.max(1, Math.round(scale));

  if (outlineColor !== undefined) {
    const offsets = [
      [-sc, 0],
      [sc, 0],
      [0, -sc],
      [0, sc],
    ];
    for (const [ox, oy] of offsets) {
      buf.drawPattern(ix + ox, iy + oy, rows, { '#': outlineColor, L: outlineColor }, sc);
    }
  }
  buf.drawPattern(ix, iy, rows, { '#': mainColor, L: lightColor }, sc);
}
