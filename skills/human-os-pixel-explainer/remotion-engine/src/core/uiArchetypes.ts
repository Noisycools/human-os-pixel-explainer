import { PixelPalette } from './palettes';
import { ColorInput, PixelBuf, clamp, lerp } from './pixelCore';
import { CoreIconId, drawCoreIcon, drawNineSliceBox } from './nineSlice';
import { drawBitmapText, measureText, wrapBitmapText } from './bitmapFont';

export const SAFE_ZONE_270 = {
  x0: 14,
  x1: 228,
  w: 214,
  y0: 68,
  y1: 374,
  h: 306,
} as const;

/**
 * Collision-Free Safe Grid Slots & Bounding-Box Layout Guard (270x480 logical grid).
 * Prevents floating HUD widgets, titles, props, and character faces from overlapping.
 */
export interface LayoutRect {
  x: number;
  y: number;
  w: number;
  h: number;
  tag?: string;
}

export const SAFE_SLOTS_270 = {
  /** Top banner / HUD title slot (strictly above windows & midground hero props) */
  topBanner: { x: 14, y: 68, w: 214, h: 24 },
  /** Midground left hero slot (protagonist) */
  heroLeft: { x: 16, y: 170, w: 84, h: 112 },
  /** Midground right focal prop slot (battery, slot machine, reactor, etc.) */
  propRight: { x: 122, y: 158, w: 104, h: 124 },
  /** Lower-safe caption / dialogue box slot */
  dialogueBottom: { x: 14, y: 316, w: 214, h: 56 },
} as const;

export function rectsOverlap(a: LayoutRect, b: LayoutRect, margin = 2): boolean {
  return (
    a.x < b.x + b.w + margin &&
    a.x + a.w + margin > b.x &&
    a.y < b.y + b.h + margin &&
    a.y + a.h + margin > b.y
  );
}

export class LayoutGuard {
  private readonly boxes: LayoutRect[] = [];

  register(rect: LayoutRect): LayoutRect {
    this.boxes.push(rect);
    return rect;
  }

  /** Shifts a candidate rect vertically (or horizontally) until clear of all registered boxes */
  placeClear(candidate: LayoutRect, margin = 4, stepY = -6): LayoutRect {
    const cur: LayoutRect = { ...candidate };
    for (let tries = 0; tries < 24; tries++) {
      if (!this.boxes.some((b) => rectsOverlap(cur, b, margin))) {
        this.boxes.push(cur);
        return cur;
      }
      cur.y = clamp(
        cur.y + stepY,
        SAFE_ZONE_270.y0,
        SAFE_ZONE_270.y1 - cur.h
      );
    }
    this.boxes.push(cur);
    return cur;
  }
}

/* ============================================================================
 * 1. JRPG-BATTLE-UI ARCHETYPE
 * ========================================================================== */

export function drawBossHpBar(
  buf: PixelBuf,
  pal: PixelPalette,
  opt: {
    name: string;
    level: string;
    hpPct: number; // 0..1
    lagPct: number; // 0..1
    hpText: string;
    shakeX?: number;
    y?: number;
  }
): void {
  const x = SAFE_ZONE_270.x0 + Math.round(opt.shakeX ?? 0);
  const y = opt.y ?? SAFE_ZONE_270.y0;
  const w = SAFE_ZONE_270.w;
  const h = 28;

  drawNineSliceBox(buf, x, y, w, h, pal, {
    bg: pal.panelBg,
    border: pal.dangerBright,
    highlight: pal.dangerLight,
    accentTopBar: pal.dangerDark,
  });

  drawCoreIcon(buf, x + 6, y + 6, 'skull', pal.dangerBright, pal.accentCore, pal.void);
  drawBitmapText(buf, x + 16, y + 6, `${opt.level} ${opt.name}`, pal.textWhite, {
    shadowColor: pal.void,
  });
  drawBitmapText(buf, x + w - 6, y + 6, opt.hpText, pal.accentBright, {
    align: 'right',
    shadowColor: pal.void,
  });

  const tx = x + 6;
  const ty = y + 17;
  const tw = w - 12;
  buf.rect(tx, ty, tw, 6, pal.void);

  const lagW = Math.round((tw - 2) * clamp(opt.lagPct, 0, 1));
  if (lagW > 0) buf.rect(tx + 1, ty + 1, lagW, 4, pal.textWhite);

  const fillW = Math.round((tw - 2) * clamp(opt.hpPct, 0, 1));
  if (fillW > 0) {
    buf.rect(tx + 1, ty + 1, fillW, 4, pal.dangerBright);
    buf.rect(tx + 1, ty + 1, fillW, 1, pal.accentCore);
  }
}

export interface BattleMenuItem {
  label: string;
  icon: CoreIconId;
  subtag?: string;
}

export function drawJrpgBattleMenu(
  buf: PixelBuf,
  pal: PixelPalette,
  opt: {
    x?: number;
    y?: number;
    w?: number;
    title: string;
    items: readonly BattleMenuItem[];
    selectedIndex: number;
    rejectedIndex?: number;
    rejectShakeX?: number;
    frame: number;
  }
): { itemCenters: Array<{ x: number; y: number }> } {
  const x = opt.x ?? SAFE_ZONE_270.x0;
  const y = opt.y ?? 292;
  const w = opt.w ?? SAFE_ZONE_270.w;
  const rowH = 19;
  const h = 22 + opt.items.length * rowH;

  drawNineSliceBox(buf, x, y, w, h, pal, {
    bg: pal.panelBg,
    border: pal.panelBorder,
    highlight: pal.panelHighlight,
    accentTopBar: pal.shadow,
  });

  drawBitmapText(buf, x + 8, y + 6, opt.title.toUpperCase(), pal.accentBright, {
    shadowColor: pal.void,
  });
  buf.rect(x + 5, y + 15, w - 10, 1, pal.wallTrim);

  const itemCenters: Array<{ x: number; y: number }> = [];
  opt.items.forEach((item, i) => {
    const isSel = i === opt.selectedIndex;
    const isRej = i === opt.rejectedIndex;
    const rx = x + 6 + (isRej ? Math.round(opt.rejectShakeX ?? 0) : 0);
    const ry = y + 19 + i * rowH;
    const rw = w - 12;

    if (isRej) {
      buf.rect(rx, ry, rw, 16, pal.dangerDark);
      buf.rectOutline(rx, ry, rw, 16, pal.dangerBright);
    } else if (isSel) {
      buf.rect(rx, ry, rw, 16, pal.shadow);
      buf.rectOutline(rx, ry, rw, 16, pal.accentBright);
    }

    // Animated selector arrow
    if (isSel) {
      const bob = Math.floor(opt.frame / 6) % 2;
      drawCoreIcon(
        buf,
        rx + 4 + bob,
        ry + 5,
        'arrow_right',
        isRej ? pal.dangerBright : pal.accentCore,
        pal.textWhite,
        pal.void
      );
    }

    drawCoreIcon(
      buf,
      rx + 15,
      ry + 5,
      item.icon,
      isRej ? pal.dangerLight : isSel ? pal.accentBright : pal.textMuted,
      pal.textWhite
    );

    drawBitmapText(
      buf,
      rx + 26,
      ry + 5,
      item.label,
      isRej ? pal.dangerLight : isSel ? pal.textWhite : pal.textMuted,
      { shadowColor: pal.void }
    );

    if (item.subtag) {
      drawBitmapText(
        buf,
        rx + rw - 5,
        ry + 5,
        item.subtag,
        isRej ? pal.dangerBright : pal.cyanBright,
        { align: 'right', shadowColor: pal.void }
      );
    }

    itemCenters.push({ x: rx + Math.round(rw * 0.56), y: ry + 8 });
  });

  return { itemCenters };
}

/* ============================================================================
 * 2. RETRO-OS-UI ARCHETYPE
 * ========================================================================== */

export function drawRetroOsWindow(
  buf: PixelBuf,
  pal: PixelPalette,
  opt: {
    x: number;
    y: number;
    w: number;
    h: number;
    title: string;
    accent?: 'danger' | 'cyan' | 'amber';
    lines?: readonly string[];
    progressBar?: { label: string; pct: number; danger?: boolean };
    spinnerFrame?: number;
  }
): void {
  const { x, y, w, h, title, accent = 'cyan', lines, progressBar, spinnerFrame } = opt;
  const barCol =
    accent === 'danger' ? pal.dangerMid : accent === 'amber' ? pal.accentDeep : pal.cyanDeep;
  const borderCol =
    accent === 'danger' ? pal.dangerBright : accent === 'amber' ? pal.accentBright : pal.cyanBright;

  // Classic chunky drop shadow + crisp OS frame
  buf.rectDither(x + 3, y + 3, w, h, pal.void, 0.65);
  buf.rect(x, y, w, h, pal.panelBg);
  buf.rectOutline(x, y, w, h, pal.void);
  buf.rectOutline(x + 1, y + 1, w - 2, h - 2, borderCol);

  // Title bar
  buf.rect(x + 2, y + 2, w - 4, 13, barCol);
  drawBitmapText(buf, x + 6, y + 5, title, pal.textWhite, { shadowColor: pal.void });
  // Fake [X] close button
  buf.rect(x + w - 13, y + 4, 9, 9, pal.dangerDark);
  buf.rectOutline(x + w - 13, y + 4, 9, 9, pal.textMain);
  drawBitmapText(buf, x + w - 11, y + 5, 'X', pal.textWhite);

  let cy = y + 20;
  if (lines) {
    for (const ln of lines) {
      drawBitmapText(buf, x + 7, cy, ln, pal.textMain, { shadowColor: pal.void });
      cy += 11;
    }
  }

  if (progressBar) {
    drawBitmapText(buf, x + 7, cy, progressBar.label, pal.textMuted);
    drawBitmapText(buf, x + w - 7, cy, `${Math.round(progressBar.pct * 100)}%`, pal.accentCore, {
      align: 'right',
    });
    cy += 10;
    const bw = w - 14;
    buf.rect(x + 7, cy, bw, 7, pal.void);
    const fw = Math.round((bw - 2) * clamp(progressBar.pct, 0, 1));
    buf.rect(x + 8, cy + 1, fw, 5, progressBar.danger ? pal.dangerBright : pal.cyanBright);
  }

  if (spinnerFrame !== undefined) {
    const spinChars = ['|', '/', '-', '\\'];
    const ch = spinChars[Math.floor(spinnerFrame / 4) % 4];
    drawBitmapText(buf, x + w - 14, y + h - 12, ch, pal.accentBright);
  }
}

/* ============================================================================
 * 3. PLATFORMER-HUD ARCHETYPE (Minimal, leaves ~85% of world open)
 * ========================================================================== */

export function drawPlatformerHud(
  buf: PixelBuf,
  pal: PixelPalette,
  opt: {
    hearts: number;
    maxHearts: number;
    xpText: string;
    progress: number; // 0..1
    stageLabel: string;
  }
): void {
  const x = SAFE_ZONE_270.x0;
  const y = SAFE_ZONE_270.y0;
  const w = SAFE_ZONE_270.w;

  // Subtle dark scrim bar behind Platformer HUD so icons & stage label stay 100% legible over bright skies
  buf.rectTintDither(x - 2, y - 2, w + 4, 34, pal.void, 0.52, 1);
  buf.rect(x - 2, y + 31, w + 4, 1, pal.panelBorder);

  // Minimal floating hearts on top-left
  for (let i = 0; i < opt.maxHearts; i++) {
    const filled = i < opt.hearts;
    drawCoreIcon(
      buf,
      x + i * 11,
      y + 1,
      'heart',
      filled ? pal.dangerBright : pal.shadow,
      filled ? pal.accentCore : pal.wallMid,
      pal.void
    );
  }

  // Coin/XP pill on top-right of safe zone
  drawCoreIcon(buf, x + w - measureText(opt.xpText) - 12, y + 1, 'coin', pal.accentBright, pal.accentCore, pal.void);
  drawBitmapText(buf, x + w, y + 1, opt.xpText, pal.accentCore, {
    align: 'right',
    outlineColor: pal.void,
  });

  // Compact minimap progress rail below
  const my = y + 13;
  buf.rect(x, my + 2, w, 3, pal.void);
  buf.rect(x + 1, my + 3, Math.round((w - 2) * clamp(opt.progress, 0, 1)), 1, pal.successBright);
  const dotX = x + Math.round((w - 6) * clamp(opt.progress, 0, 1));
  buf.rect(dotX, my, 5, 5, pal.accentCore);
  buf.rectOutline(dotX, my, 5, 5, pal.void);
  drawCoreIcon(buf, x + w - 7, my - 2, 'flag', pal.successBright, pal.textWhite, pal.void);
  drawBitmapText(buf, x + 2, my + 9, opt.stageLabel, pal.textWhite, {
    outlineColor: pal.void,
  });
}

/* ============================================================================
 * 4. DIEGETIC-WORLD-UI ARCHETYPE (World-space speech bubbles, alerts)
 * ========================================================================== */

export function drawSpeechBubble(
  buf: PixelBuf,
  pal: PixelPalette,
  opt: {
    cx: number;
    bottomY: number;
    text: string;
    visibleChars?: number;
    tailSide?: 'left' | 'center' | 'right';
    /**
     * Speech bubble semantics:
     * - 'character' (default): speech bubble with tail pointing toward speaker (`tailDir: 'up'` when below character, `'down'` when above)
     * - 'narrator': clean RPG caption frame with NO speech tail (never points into empty floor!)
     */
    speaker?: 'character' | 'narrator';
    /** Explicit tail direction override; defaults to 'none' for narrator, 'up' if box is in lower half, 'down' if in upper half */
    tailDir?: 'up' | 'down' | 'none';
    /** Exact X coordinate of speaking character so the tail points directly at them */
    targetX?: number;
    audioEnergy?: number;
    accentColor?: ColorInput;
    maxCharsPerLine?: number;
  }
): void {
  const maxChars = opt.maxCharsPerLine ?? 24;
  const wrapped = wrapBitmapText(opt.text, maxChars);
  const longest = Math.max(...wrapped.map((l) => measureText(l)), 42);
  const padX = 10;
  const padY = 6;
  const bw = Math.min(SAFE_ZONE_270.w, longest + padX * 2 + 12);
  const bh = wrapped.length * 10 + padY * 2;

  const isNarrator = opt.speaker === 'narrator' || opt.tailDir === 'none';
  const tailDir: 'up' | 'down' | 'none' = isNarrator
    ? 'none'
    : (opt.tailDir ?? (opt.bottomY >= 240 ? 'up' : 'down'));

  // Audio-reactive micro wobble (snapped strictly to 1px!)
  const wobbleY = (opt.audioEnergy ?? 0) > 0.45 ? -1 : 0;

  const bx = Math.max(
    SAFE_ZONE_270.x0,
    Math.min(SAFE_ZONE_270.x1 - bw, Math.round(opt.cx - bw / 2))
  );
  const by = Math.max(
    SAFE_ZONE_270.y0 + (tailDir === 'up' ? 6 : 0),
    Math.min(
      SAFE_ZONE_270.y1 - bh - (tailDir === 'down' ? 6 : 2),
      Math.round(opt.bottomY - bh) + wobbleY
    )
  );

  const accentCol = opt.accentColor ?? pal.cyanMid;

  if (isNarrator) {
    // Clean RPG narrator caption frame (zero speech tail!)
    drawNineSliceBox(buf, bx, by, bw, bh, pal, {
      bg: pal.panelBg,
      border: accentCol,
      highlight: pal.panelHighlight,
      dropShadow: true,
    });
    // Corner accent pips for crisp RPG caption framing
    buf.pset(bx + 3, by + 3, accentCol);
    buf.pset(bx + bw - 4, by + 3, accentCol);
    buf.pset(bx + 3, by + bh - 4, accentCol);
    buf.pset(bx + bw - 4, by + bh - 4, accentCol);
  } else {
    // Crisp light parchment character speech bubble with dark outline
    buf.rectDither(bx + 2, by + 2, bw, bh, pal.void, 0.45);
    buf.rect(bx + 1, by, bw - 2, bh, pal.void);
    buf.rect(bx, by + 1, bw, bh - 2, pal.void);
    buf.rect(bx + 1, by + 1, bw - 2, bh - 2, pal.textWhite);
    buf.rect(bx + 2, by + bh - 2, bw - 4, 1, pal.textMuted);

    // Semantic tail pointer aimed directly at the character!
    const rawTailX =
      opt.targetX !== undefined
        ? Math.round(opt.targetX)
        : opt.tailSide === 'left'
          ? bx + 20
          : opt.tailSide === 'right'
            ? bx + bw - 22
            : Math.round(bx + bw / 2);
    const tailX = Math.max(bx + 12, Math.min(bx + bw - 14, rawTailX));

    if (tailDir === 'up') {
      // Tail pointing UPWARD from top edge toward character above
      buf.rect(tailX - 2, by - 2, 5, 3, pal.textWhite);
      buf.rect(tailX - 1, by - 4, 3, 2, pal.textWhite);
      buf.pset(tailX - 3, by - 1, pal.void);
      buf.pset(tailX + 3, by - 1, pal.void);
      buf.pset(tailX - 2, by - 3, pal.void);
      buf.pset(tailX + 2, by - 3, pal.void);
      buf.rect(tailX - 1, by - 5, 3, 1, pal.void);
    } else if (tailDir === 'down') {
      // Tail pointing DOWNWARD from bottom edge toward character below
      buf.rect(tailX - 2, by + bh - 1, 5, 3, pal.textWhite);
      buf.rect(tailX - 1, by + bh + 2, 3, 2, pal.textWhite);
      buf.pset(tailX - 3, by + bh, pal.void);
      buf.pset(tailX + 3, by + bh, pal.void);
      buf.pset(tailX - 2, by + bh + 2, pal.void);
      buf.pset(tailX + 2, by + bh + 2, pal.void);
      buf.rect(tailX - 1, by + bh + 4, 3, 1, pal.void);
    }
  }

  // Audio-reactive mini waveform bars in top-right of bubble
  const energy = clamp(opt.audioEnergy ?? 0.25, 0, 1);
  for (let i = 0; i < 3; i++) {
    const h = 2 + Math.round(energy * (i === 1 ? 5 : 3));
    buf.rect(bx + bw - 9 + i * 2, by + 5 + (5 - h), 1, h, accentCol);
  }

  // Typewriter text reveal
  const textCol = isNarrator ? pal.textWhite : pal.void;
  const textShadow = isNarrator ? pal.void : undefined;
  let rem = opt.visibleChars ?? opt.text.length;
  for (let i = 0; i < wrapped.length; i++) {
    if (rem <= 0) break;
    const slice = wrapped[i].slice(0, rem);
    rem -= wrapped[i].length + 1;
    drawBitmapText(buf, bx + padX, by + padY + i * 10, slice, textCol, {
      shadowColor: textShadow,
    });
  }
}

export function drawAlertPip(
  buf: PixelBuf,
  pal: PixelPalette,
  x: number,
  y: number,
  symbol: '!' | '?',
  frame: number
): void {
  const bob = Math.round(Math.sin(frame * 0.35) * 2);
  const ix = Math.round(x);
  const iy = Math.round(y) + bob;
  buf.rect(ix - 6, iy - 6, 12, 13, pal.void);
  buf.rect(ix - 5, iy - 5, 10, 11, symbol === '!' ? pal.dangerBright : pal.accentBright);
  drawBitmapText(buf, ix, iy - 3, symbol, pal.textWhite, { align: 'center', shadowColor: pal.void });
}

/* ============================================================================
 * 5. CHOICE-GRID-UI ARCHETYPE
 * ========================================================================== */

export function drawChoiceGrid(
  buf: PixelBuf,
  pal: PixelPalette,
  opt: {
    y: number;
    choices: readonly { label: string; icon: CoreIconId; active?: boolean }[];
    timerPct: number;
  }
): void {
  const x = SAFE_ZONE_270.x0;
  const w = SAFE_ZONE_270.w;
  const cols = opt.choices.length;
  const gap = 4;
  const cardW = Math.floor((w - gap * (cols - 1)) / cols);
  opt.choices.forEach((c, i) => {
    const cx = x + i * (cardW + gap);
    drawNineSliceBox(buf, cx, opt.y, cardW, 38, pal, {
      bg: c.active ? pal.shadow : pal.panelBg,
      border: c.active ? pal.accentBright : pal.panelBorder,
      highlight: c.active ? pal.accentCore : pal.panelHighlight,
    });
    drawCoreIcon(buf, cx + Math.round(cardW / 2) - 3, opt.y + 8, c.icon, c.active ? pal.accentBright : pal.textMuted, pal.textWhite, pal.void);
    drawBitmapText(buf, cx + Math.round(cardW / 2), opt.y + 22, c.label, c.active ? pal.textWhite : pal.textMuted, {
      align: 'center',
    });
  });
  // Countdown bar
  buf.rect(x, opt.y + 41, w, 4, pal.void);
  buf.rect(x + 1, opt.y + 42, Math.round((w - 2) * clamp(opt.timerPct, 0, 1)), 2, pal.dangerBright);
}

/* ============================================================================
 * SIMULATED INTERACTIVITY CONTROLLERS: <PixelCursor> & <KeycapPrompt>
 * ========================================================================== */

const CURSOR_ARROW = [
  'O.........',
  'O#........',
  'O##.......',
  'O###......',
  'O####.....',
  'O#####....',
  'O######...',
  'O###OOO...',
  'O##O##O...',
  'O#O.##O...',
  'OO..##O...',
  '.....OO...',
];

export function drawPixelCursor(
  buf: PixelBuf,
  pal: PixelPalette,
  opt: {
    x: number;
    y: number;
    clicking?: boolean;
    rejected?: boolean;
    clickAge?: number;
  }
): void {
  const ix = Math.round(opt.x);
  const iy = Math.round(opt.y) + (opt.clicking ? 1 : 0);

  // Expanding click ripple ring
  if (opt.clickAge !== undefined && opt.clickAge >= 0 && opt.clickAge < 10) {
    const r = 3 + opt.clickAge * 2;
    const colRing = opt.rejected ? pal.dangerBright : pal.accentCore;
    buf.circle(ix, iy, r, colRing, 0.35);
  }

  buf.drawPattern(ix, iy, CURSOR_ARROW, {
    O: pal.void,
    '#': opt.rejected ? pal.dangerLight : pal.textWhite,
  });
}

export function drawKeycapPrompt(
  buf: PixelBuf,
  pal: PixelPalette,
  opt: {
    cx: number;
    y: number;
    keyLabel: string;
    actionLabel: string;
    pressed: boolean;
    frame: number;
    pressAge?: number;
  }
): void {
  const keyW = Math.max(46, measureText(opt.keyLabel) + 16);
  const actW = measureText(opt.actionLabel) + 14;
  const totalW = Math.min(SAFE_ZONE_270.w, keyW + actW + 10);
  const bx = Math.max(
    SAFE_ZONE_270.x0,
    Math.min(SAFE_ZONE_270.x1 - totalW, Math.round(opt.cx - totalW / 2))
  );
  const by = Math.round(opt.y);
  const pulse = Math.floor(opt.frame / 8) % 2 === 0;

  // Outer glowing banner backing
  drawNineSliceBox(buf, bx, by, totalW, 28, pal, {
    bg: opt.pressed ? pal.successDark : pal.panelBg,
    border: opt.pressed ? pal.successBright : pulse ? pal.accentCore : pal.accentMid,
    highlight: pal.textWhite,
  });

  // Tactile 3D pixel keycap
  const kx = bx + 6;
  const ky = by + 5 + (opt.pressed ? 2 : 0);
  const kh = opt.pressed ? 14 : 16;
  if (!opt.pressed) {
    buf.rect(kx, ky + 3, keyW, 14, pal.void);
    buf.rect(kx + 1, ky + 13, keyW - 2, 3, pal.shadow);
  }
  buf.rect(kx, ky, keyW, kh - 2, opt.pressed ? pal.successBright : pal.textWhite);
  buf.rectOutline(kx, ky, keyW, kh - 2, pal.void);
  drawBitmapText(
    buf,
    kx + Math.round(keyW / 2),
    ky + 3,
    opt.keyLabel,
    opt.pressed ? pal.void : pal.ink,
    { align: 'center' }
  );

  // Action text beside keycap
  drawBitmapText(
    buf,
    kx + keyW + 7,
    by + 10,
    opt.actionLabel,
    opt.pressed ? pal.successLight : pal.accentCore,
    { shadowColor: pal.void }
  );

  // Press shockwave flash
  if (opt.pressAge !== undefined && opt.pressAge >= 0 && opt.pressAge < 8) {
    const pad = Math.round(lerp(1, 7, opt.pressAge / 8));
    buf.rectOutline(bx - pad, by - pad, totalW + pad * 2, 28 + pad * 2, pal.accentCore);
  }
}

/* ============================================================================
 * 6. V2.1 RETENTION, SERIES & CREDIBILITY CORE COMPONENTS
 *    - SeriesHudFrame, PatchLoadingBar, HeadlineHook, PatchDiffCard,
 *      ChoiceGridPredict, CoverFrame, EndCard
 *    All rendered strictly on the unified logical pixel grid inside SAFE_ZONE_270.
 * ========================================================================== */

/**
 * Consistent Series Identity Top Rail (`HUMAN OS v2.1` + `EP 02 // PATCH v2.2`).
 * Occupies only 11 logical px at the top of SAFE_ZONE_270 (`y: 68..79`).
 */
export function drawSeriesHudFrame(
  buf: PixelBuf,
  pal: PixelPalette,
  opt: {
    episodeNo?: number;
    patchVersion?: string;
    osVersion?: string;
    y?: number;
  } = {}
): number {
  const x = SAFE_ZONE_270.x0;
  const y = opt.y ?? SAFE_ZONE_270.y0;
  const w = SAFE_ZONE_270.w;
  const h = 11;

  buf.rect(x, y, w, h, pal.panelBg);
  buf.rectOutline(x, y, w, h, pal.void);
  buf.rect(x + 1, y + 1, w - 2, 1, pal.cyanDeep);

  // Cyan info chevron icon + OS version tag
  drawCoreIcon(buf, x + 3, y + 2, 'arrow_right', pal.cyanBright, pal.cyanCore);
  const leftTag = opt.osVersion ?? 'HUMAN OS v2.1';
  drawBitmapText(buf, x + 12, y + 2, leftTag, pal.cyanCore, { shadowColor: pal.void });

  const epStr = opt.episodeNo !== undefined ? `EP${String(opt.episodeNo).padStart(2, '0')}` : '';
  const pvStr = opt.patchVersion ? `${opt.patchVersion}` : '';
  const rightTag = [epStr, pvStr].filter(Boolean).join(' ');
  if (rightTag) {
    drawBitmapText(buf, x + w - 4, y + 2, rightTag, pal.accentBright, {
      align: 'right',
      shadowColor: pal.void,
    });
  }
  return y + h + 2;
}

/**
 * Persistent Progress Device (`PATCH LOADING 0% -> 100%`) climbing throughout the video.
 * Transitions Cyan (loading) -> Amber (mechanism/re-hook) -> Mint (patch ready 100%) with icons.
 */
export function drawPatchLoadingBar(
  buf: PixelBuf,
  pal: PixelPalette,
  opt: {
    progress: number; // 0..1
    label?: string;
    y?: number;
    frame?: number;
  }
): number {
  const x = SAFE_ZONE_270.x0;
  const y = opt.y ?? SAFE_ZONE_270.y0 + 13;
  const w = SAFE_ZONE_270.w;
  const h = 12;
  const p = clamp(opt.progress, 0, 1);
  const pct = Math.round(p * 100);
  const ready = p >= 0.85;
  const mid = p >= 0.4 && p < 0.85;

  const accent = ready ? pal.successBright : mid ? pal.accentBright : pal.cyanBright;
  const light = ready ? pal.successLight : mid ? pal.accentCore : pal.cyanCore;
  const icon: CoreIconId = ready ? 'tri_up' : mid ? 'warning' : 'arrow_right';

  buf.rect(x, y, w, h, pal.void);
  buf.rect(x + 1, y + 1, w - 2, h - 2, pal.panelBg);
  buf.rectOutline(x + 1, y + 1, w - 2, h - 2, accent);

  const label = opt.label ?? (ready ? 'PATCH READY' : 'PATCH LOADING');
  drawCoreIcon(buf, x + 4, y + 3, icon, accent, light);
  drawBitmapText(buf, x + 13, y + 3, label, pal.textWhite, { shadowColor: pal.void });

  // Segmented progress track on right side of bar
  const trackX = x + 104;
  const trackW = 76;
  const trackY = y + 3;
  buf.rect(trackX, trackY, trackW, 6, pal.void);
  const fillW = Math.round((trackW - 2) * p);
  if (fillW > 0) {
    buf.rect(trackX + 1, trackY + 1, fillW, 4, accent);
    buf.rect(trackX + 1, trackY + 1, fillW, 1, light);
  }
  drawBitmapText(buf, x + w - 4, y + 3, `${pct}%`, light, {
    align: 'right',
    shadowColor: pal.void,
  });

  return y + h + 2;
}

/**
 * Mandatory Sub-0.5s 2x Headline Hook (max 12 words, bold 2x bitmap font + outline + dark plate).
 * Rendered cleanly inside SAFE_ZONE_270 so mobile viewers absorb it in < 0.5 seconds.
 */
export function drawHeadlineHook(
  buf: PixelBuf,
  pal: PixelPalette,
  opt: {
    text: string;
    y?: number;
    accentColor?: ColorInput;
    frame?: number;
  }
): { yEnd: number } {
  const lines = wrapBitmapText(opt.text.toUpperCase(), 15).slice(0, 3);
  const sc = 2;
  const lineH = 19;
  const padX = 7;
  const padY = 6;
  const longestW = Math.max(...lines.map((l) => measureText(l, sc)), 96);
  const boxW = Math.min(SAFE_ZONE_270.w, longestW + padX * 2);
  const boxH = lines.length * lineH - 4 + padY * 2;
  const bx = Math.round(SAFE_ZONE_270.x0 + (SAFE_ZONE_270.w - boxW) / 2);
  const by = Math.max(SAFE_ZONE_270.y0, Math.round(opt.y ?? SAFE_ZONE_270.y0 + 28));
  const borderCol = opt.accentColor ?? pal.accentBright;

  drawNineSliceBox(buf, bx, by, boxW, boxH, pal, {
    bg: pal.panelBg,
    border: borderCol,
    highlight: pal.textWhite,
    accentTopBar: pal.dangerDark,
  });

  lines.forEach((ln, idx) => {
    const colText = idx === lines.length - 1 ? pal.accentCore : pal.textWhite;
    drawBitmapText(buf, Math.round(bx + boxW / 2), by + padY + idx * lineH, ln, colText, {
      scale: sc,
      align: 'center',
      outlineColor: pal.void,
      outlineThickness: 1,
    });
  });

  return { yEnd: by + boxH };
}

/**
 * Terminal-Style Actionable If-Then PatchDiffCard (Act 4 screenshot/save magnet).
 * - Coral `-` row(s) for old habit (with downward icon)
 * - Mint `+` row(s) for new 60-second If-Then patch (with upward icon)
 * - Optional Before -> After Stat comparison footer
 */
export function drawPatchDiffCard(
  buf: PixelBuf,
  pal: PixelPalette,
  opt: {
    title?: string;
    durationSec?: number;
    diff: readonly { old: string; new: string }[];
    ifClause?: string;
    thenClause?: string;
    statBefore?: { label: string; value: number };
    statAfter?: { label: string; value: number };
    y?: number;
    revealProgress?: number; // 0..1
  }
): { yEnd: number } {
  const x = SAFE_ZONE_270.x0;
  const w = SAFE_ZONE_270.w;
  const p = clamp(opt.revealProgress ?? 1, 0, 1);

  const oldLines = opt.diff.length > 0
    ? wrapBitmapText(`- ${opt.diff[0].old}`, 28).slice(0, 2)
    : ['- Auto-pilot reflex'];
  const newText =
    opt.ifClause && opt.thenClause
      ? `+ IF ${opt.ifClause} -> ${opt.thenClause}`
      : opt.diff.length > 0
        ? `+ ${opt.diff[0].new}`
        : '+ Run 60s OS patch';
  const newLines = wrapBitmapText(newText, 28).slice(0, 3);

  const hasStats = Boolean(opt.statBefore && opt.statAfter);
  const headerH = 18;
  const oldBlockH = oldLines.length * 10 + 8;
  const newBlockH = newLines.length * 10 + 8;
  const statsH = hasStats ? 22 : 0;
  const totalH = headerH + oldBlockH + newBlockH + statsH + 10;

  const y = clamp(
    Math.round(opt.y ?? 144),
    SAFE_ZONE_270.y0,
    SAFE_ZONE_270.y1 - totalH
  );

  drawNineSliceBox(buf, x, y, w, totalH, pal, {
    bg: pal.panelBg,
    border: pal.successBright,
    highlight: pal.successLight,
    accentTopBar: pal.successDark,
  });

  // Terminal header
  drawCoreIcon(buf, x + 6, y + 6, 'check', pal.successBright, pal.textWhite, pal.void);
  const header = opt.title ?? `OS PATCH // ${opt.durationSec ?? 60}S DIFF`;
  drawBitmapText(buf, x + 16, y + 6, header.toUpperCase(), pal.successLight, {
    shadowColor: pal.void,
  });
  buf.rect(x + 5, y + 16, w - 10, 1, pal.wallTrim);

  // Red/Coral OLD habit diff block (always visible immediately)
  let cy = y + headerH + 2;
  buf.rect(x + 6, cy, w - 12, oldBlockH, pal.dangerDark);
  buf.rect(x + 6, cy, 3, oldBlockH, pal.dangerBright);
  drawCoreIcon(buf, x + 11, cy + 4, 'tri_down', pal.dangerBright, pal.dangerLight);
  oldLines.forEach((ln, idx) => {
    drawBitmapText(buf, x + 21, cy + 4 + idx * 10, ln, pal.dangerLight, {
      shadowColor: pal.void,
    });
  });
  cy += oldBlockH + 3;

  // Green/Mint NEW If-Then patch diff block (reveals crisply)
  if (p >= 0.25) {
    buf.rect(x + 6, cy, w - 12, newBlockH, pal.successDark);
    buf.rect(x + 6, cy, 3, newBlockH, pal.successBright);
    drawCoreIcon(buf, x + 11, cy + 4, 'tri_up', pal.successBright, pal.successLight);
    newLines.forEach((ln, idx) => {
      drawBitmapText(buf, x + 21, cy + 4 + idx * 10, ln, pal.textWhite, {
        shadowColor: pal.void,
      });
    });
  }
  cy += newBlockH + 3;

  // Before -> After Stat Comparison Strip
  if (hasStats && opt.statBefore && opt.statAfter && p >= 0.5) {
    buf.rect(x + 6, cy, w - 12, 18, pal.ink);
    buf.rectOutline(x + 6, cy, w - 12, 18, pal.panelBorder);
    drawBitmapText(
      buf,
      x + 11,
      cy + 5,
      `${opt.statBefore.label}: ${opt.statBefore.value}%`,
      pal.dangerLight,
      { shadowColor: pal.void }
    );
    drawCoreIcon(buf, x + 98, cy + 6, 'arrow_right', pal.accentBright, pal.accentCore);
    drawCoreIcon(buf, x + w - 18, cy + 7, 'tri_up', pal.successBright, pal.successLight);
    drawBitmapText(
      buf,
      x + w - 22,
      cy + 5,
      `${opt.statAfter.value}%`,
      pal.successLight,
      { align: 'right', shadowColor: pal.void }
    );
  }

  return { yEnd: y + totalH };
}

/**
 * Interactive "Guess First" Prediction Card (`ChoiceGridPredict`) with ~2s countdown bar.
 * Reveals highlighted answer cleanly when `timerPct <= 0`.
 */
export function drawChoiceGridPredict(
  buf: PixelBuf,
  pal: PixelPalette,
  opt: {
    prompt: string;
    options: readonly string[];
    timerPct: number; // 1 -> 0 across countdownSec (~2s)
    correctIndex?: number;
    y?: number;
    frame?: number;
  }
): { yEnd: number } {
  const x = SAFE_ZONE_270.x0;
  const w = SAFE_ZONE_270.w;
  const opts = opt.options.slice(0, 3);
  const revealed = opt.timerPct <= 0.02 && opt.correctIndex !== undefined;
  const cardH = 56;
  const totalH = cardH + 22;
  const y = clamp(Math.round(opt.y ?? 214), SAFE_ZONE_270.y0, SAFE_ZONE_270.y1 - totalH);

  // Question header pill
  buf.rect(x, y, w, 15, pal.panelBg);
  buf.rectOutline(x, y, w, 15, pal.accentBright);
  drawCoreIcon(buf, x + 5, y + 4, 'warning', pal.accentBright, pal.accentCore);
  drawBitmapText(buf, x + 15, y + 4, opt.prompt.slice(0, 30).toUpperCase(), pal.accentCore, {
    shadowColor: pal.void,
  });

  // 2-3 Choice cards
  const gap = 4;
  const cols = Math.max(1, opts.length);
  const colW = Math.floor((w - gap * (cols - 1)) / cols);
  const gridY = y + 18;
  const pulseIdx = Math.floor((opt.frame ?? 0) / 8) % cols;

  opts.forEach((label, i) => {
    const cx = x + i * (colW + gap);
    const isCorrect = revealed && i === opt.correctIndex;
    const isHover = !revealed && i === pulseIdx;
    const borderCol = isCorrect
      ? pal.successBright
      : isHover
        ? pal.accentBright
        : pal.panelBorder;
    const bgCol = isCorrect ? pal.successDark : isHover ? pal.shadow : pal.panelBg;

    drawNineSliceBox(buf, cx, gridY, colW, 44, pal, {
      bg: bgCol,
      border: borderCol,
      highlight: isCorrect ? pal.successLight : pal.panelHighlight,
    });
    // Number badge (1 / 2 / 3) for 1-tap comment participation
    buf.rect(cx + 5, gridY + 5, 11, 11, isCorrect ? pal.successBright : pal.cyanDeep);
    drawBitmapText(buf, cx + 10, gridY + 7, String(i + 1), isCorrect ? pal.void : pal.textWhite, {
      align: 'center',
    });
    if (isCorrect) {
      drawCoreIcon(buf, cx + colW - 13, gridY + 6, 'check', pal.successLight, pal.textWhite);
    }
    const wrapped = wrapBitmapText(label.toUpperCase(), Math.max(7, Math.floor((colW - 10) / 6))).slice(0, 2);
    wrapped.forEach((ln, li) => {
      drawBitmapText(
        buf,
        cx + Math.round(colW / 2),
        gridY + 20 + li * 10,
        ln,
        isCorrect ? pal.textWhite : isHover ? pal.accentCore : pal.textMain,
        { align: 'center', shadowColor: pal.void }
      );
    });
  });

  // Countdown bar below cards
  const barY = gridY + 47;
  buf.rect(x, barY, w, 6, pal.void);
  const fillW = Math.round((w - 2) * clamp(opt.timerPct, 0, 1));
  const barCol = revealed ? pal.successBright : opt.timerPct < 0.35 ? pal.dangerBright : pal.accentBright;
  if (fillW > 0) buf.rect(x + 1, barY + 1, fillW, 4, barCol);

  return { yEnd: barY + 6 };
}

/**
 * Consistent Series End Card (`EndCard`): Patch installed badge + save/share & 1-tap comment CTA.
 */
export function drawEndCard(
  buf: PixelBuf,
  pal: PixelPalette,
  opt: {
    patchVersion?: string;
    commentPrompt: string;
    saveCue?: string;
    y?: number;
  }
): { yEnd: number } {
  const x = SAFE_ZONE_270.x0;
  const w = SAFE_ZONE_270.w;
  const h = 58;
  const y = clamp(Math.round(opt.y ?? 232), SAFE_ZONE_270.y0, SAFE_ZONE_270.y1 - h);

  drawNineSliceBox(buf, x, y, w, h, pal, {
    bg: pal.panelBg,
    border: pal.cyanBright,
    highlight: pal.cyanCore,
    accentTopBar: pal.cyanDeep,
  });

  drawCoreIcon(buf, x + 7, y + 7, 'tri_up', pal.successBright, pal.successLight);
  drawBitmapText(
    buf,
    x + 17,
    y + 6,
    `${(opt.patchVersion ?? 'PATCH v2.1').toUpperCase()} INSTALLED`,
    pal.successLight,
    { shadowColor: pal.void }
  );

  const saveText = opt.saveCue ?? 'SAVE THIS PATCH FOR LATER';
  drawBitmapText(buf, x + Math.round(w / 2), y + 20, saveText.toUpperCase(), pal.accentCore, {
    align: 'center',
    shadowColor: pal.void,
  });

  // Comment CTA bar
  buf.rect(x + 7, y + 33, w - 14, 18, pal.shadow);
  buf.rectOutline(x + 7, y + 33, w - 14, 18, pal.cyanMid);
  drawBitmapText(
    buf,
    x + Math.round(w / 2),
    y + 39,
    opt.commentPrompt.slice(0, 31).toUpperCase(),
    pal.textWhite,
    { align: 'center', shadowColor: pal.void }
  );

  return { yEnd: y + h };
}

/**
 * Dedicated Cover / Thumbnail Frame (`CoverFrame`) rendered on the unified 270x480 grid:
 * - Series tag at top of safe zone
 * - Giant 2x headline title with plate & outline
 * - Centered protagonist portrait / close-up with signature red scarf
 * - Patch badge footer
 */
export function drawCoverFrame(
  buf: PixelBuf,
  pal: PixelPalette,
  opt: {
    title: string;
    subtitle?: string;
    episodeNo?: number;
    patchVersion?: string;
    drawHero: (buf: PixelBuf, cx: number, footY: number) => void;
  }
): void {
  drawSeriesHudFrame(buf, pal, {
    episodeNo: opt.episodeNo,
    patchVersion: opt.patchVersion,
  });

  // Bold 2x Cover Title inside top-mid safe zone
  const titleRes = drawHeadlineHook(buf, pal, {
    text: opt.title,
    y: SAFE_ZONE_270.y0 + 18,
    accentColor: pal.accentBright,
  });

  // Framed Hero Portrait Pedestal in center-lower safe zone
  const cardX = SAFE_ZONE_270.x0 + 32;
  const cardW = SAFE_ZONE_270.w - 64;
  const cardY = Math.max(titleRes.yEnd + 10, 178);
  const cardH = 128;
  drawNineSliceBox(buf, cardX, cardY, cardW, cardH, pal, {
    bg: pal.shadow,
    border: pal.panelHighlight,
    highlight: pal.accentCore,
    accentTopBar: pal.dangerMid,
  });

  // Subtle spotlight circle behind protagonist inside cover card
  buf.circle(cardX + Math.round(cardW / 2), cardY + 62, 42, pal.cyanDeep, 0.55);
  buf.circle(cardX + Math.round(cardW / 2), cardY + 62, 28, pal.accentDeep, 0.35);

  opt.drawHero(buf, cardX + Math.round(cardW / 2), cardY + cardH - 14);

  // Bottom patch/series callout pill
  const sub = opt.subtitle ?? '60-SECOND HUMAN OS PATCH';
  drawNineSliceBox(buf, SAFE_ZONE_270.x0 + 8, cardY + cardH + 10, SAFE_ZONE_270.w - 16, 22, pal, {
    bg: pal.successDark,
    border: pal.successBright,
    highlight: pal.successLight,
  });
  drawBitmapText(buf, SAFE_ZONE_270.x0 + Math.round(SAFE_ZONE_270.w / 2), cardY + cardH + 17, sub.toUpperCase(), pal.textWhite, {
    align: 'center',
    outlineColor: pal.void,
  });
}
