import { PixelPalette } from './palettes';
import { ColorInput, PixelBuf } from './pixelCore';

export function drawNineSliceBox(
  buf: PixelBuf,
  x: number,
  y: number,
  w: number,
  h: number,
  pal: PixelPalette,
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
  buf.rect(ix + 1, iy, iw - 2, 1, sh);
  buf.rect(ix + 1, iy + ih - 1, iw - 2, 1, sh);
  buf.rect(ix, iy + 1, 1, ih - 2, sh);
  buf.rect(ix + iw - 1, iy + 1, 1, ih - 2, sh);
  buf.rect(ix + 1, iy + 1, iw - 2, ih - 2, bg);
  buf.rect(ix + 2, iy + 1, iw - 4, 1, border);
  buf.rect(ix + 2, iy + ih - 2, iw - 4, 1, border);
  buf.rect(ix + 1, iy + 2, 1, ih - 4, border);
  buf.rect(ix + iw - 2, iy + 2, 1, ih - 4, border);
  buf.rect(ix + 3, iy + 2, iw - 6, 1, hi);
  buf.pset(ix + 2, iy + 2, hi);
  buf.pset(ix + iw - 3, iy + 2, hi);
  buf.pset(ix + 2, iy + ih - 3, hi);
  buf.pset(ix + iw - 3, iy + ih - 3, hi);
  buf.rect(ix + 3, iy + ih - 3, iw - 6, 1, pal.ink);
  buf.rect(ix + iw - 3, iy + 3, 1, ih - 6, pal.ink);
  if (opt.accentTopBar !== undefined) {
    buf.rect(ix + 3, iy + 3, iw - 6, 2, opt.accentTopBar);
  }
}

export type CoreIconId =
  | 'heart'
  | 'hp'
  | 'stamina'
  | 'focus'
  | 'dopamine'
  | 'debuff'
  | 'buff'
  | 'bug'
  | 'caret'
  | 'lock'
  | 'sword'
  | 'shield'
  | 'broom'
  | 'phone'
  | 'mail'
  | 'skull'
  | 'fire'
  | 'coin'
  | 'flag'
  | 'arrow_right'
  | 'check'
  | 'warning'
  | 'spark'
  | 'speaker'
  | 'tri_down'
  | 'tri_up'
  | 'info'
  | 'clock';

export type PixelIconId = CoreIconId;

const ICONS: Record<CoreIconId, readonly string[]> = {
  heart: ['.#####.', '##L####', '#######', '.#####.', '..###..', '...#...'],
  hp: ['.##.##.', '#######', '#L#####', '#######', '.#####.', '..###..', '...#...'],
  stamina: ['...##..', '..###..', '.##L#..', '######.', '..###..', '.###...', '.##....'],
  focus: ['..###..', '.#...#.', '#..L..#', '#.###.#', '#..#..#', '.#...#.', '..###..'],
  dopamine: ['...#...', '..#L#..', '.#####.', '###L###', '.#####.', '..###..', '...#...'],
  debuff: ['..###..', '.#####.', '#.#.#.#', '#######', '.#####.', '..#.#..', '..###..'],
  buff: ['...#...', '..###..', '.##L##.', '#######', '..###..', '..###..', '..###..'],
  bug: ['.#...#.', '..###..', '#######', '.#L#L#.', '#######', '#..#..#', '.......'],
  caret: ['#######', '.#####.', '..###..', '...#...'],
  lock: ['..###..', '.#...#.', '.#...#.', '#######', '###L###', '#######', '#######'],
  sword: ['.....##', '....#L#', '...#L#.', '..###..', '.##....', '#..#...'],
  shield: ['.#####.', '#LL####', '#######', '#######', '.#####.', '..###..'],
  broom: ['....#..', '...#...', '..###..', '.#####.', '#L#L#L#', '#######'],
  phone: ['.#####.', '#LLLLL#', '#L###L#', '#LLLLL#', '#..#..#', '.#####.'],
  mail: ['#######', '#L...L#', '##L.L##', '#.#L#.#', '#.....#', '#######'],
  skull: ['.#####.', '#######', '#.#.#.#', '#######', '.#.#.#.', '..###..'],
  fire: ['...#...', '..###..', '.##L##.', '##LLL##', '###L###', '.#####.'],
  coin: ['..###..', '.#LL##.', '#L###L#', '#L###L#', '.#####.', '..###..'],
  flag: ['#......', '######.', '#L####.', '#####..', '#......', '#......'],
  arrow_right: ['#......', '###....', '####L..', '######.', '####...', '###....'],
  check: ['......#', '.....##', '....##.', '#..##..', '####...', '.##....'],
  warning: ['...#...', '..###..', '..#L#..', '.##L##.', '.#####.', '###L###'],
  spark: ['..#..', '..#..', '##L##', '..#..', '..#..'],
  speaker: ['...##..', '..###..', '####L..', '####L..', '..###..', '...##..'],
  tri_down: ['#######', '.#LLL#.', '..###..', '...#...'],
  tri_up: ['...#...', '..#L#..', '.#LLL#.', '#######'],
  info: ['..###..', '..#L#..', '.......', '..###..', '..#L#..', '..###..'],
  clock: ['.#####.', '#..L..#', '#..L..#', '#..###.', '#.....#', '.#####.'],
};

export function drawCoreIcon(
  buf: PixelBuf,
  x: number,
  y: number,
  icon: CoreIconId,
  mainCol: ColorInput,
  lightCol: ColorInput,
  outlineCol?: ColorInput,
  scale = 1
): void {
  const rows = ICONS[icon];
  const ix = Math.round(x);
  const iy = Math.round(y);
  const sc = Math.max(1, Math.round(scale));
  if (outlineCol !== undefined) {
    for (const [ox, oy] of [[-sc, 0], [sc, 0], [0, -sc], [0, sc]]) {
      buf.drawPattern(ix + ox, iy + oy, rows, { '#': outlineCol, L: outlineCol }, sc);
    }
  }
  buf.drawPattern(ix, iy, rows, { '#': mainCol, L: lightCol }, sc);
}

/** Compatibility alias for migrated legacy HUD primitives */
export const drawPixelIcon = drawCoreIcon;
