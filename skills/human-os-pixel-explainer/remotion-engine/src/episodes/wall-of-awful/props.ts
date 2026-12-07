import { PixelPalette } from '../../core/palettes';
import {
  PixelBuf,
  applyRimLight,
  applySelout,
  clamp,
  lerp,
} from '../../core/pixelCore';
import { drawBitmapText } from '../../core/bitmapFont';
import { emitDebrisBurst, emitFirePlume, emitSparks } from '../../core/particles';

/**
 * BESPOKE PROP 1: Mutating Email Boss
 * morph = 0 -> tiny harmless 16x16 floating pixel email envelope
 * morph = 0..1 -> violent squash/crack mutation
 * morph = 1 -> towering 76x76 armored fire-breathing EMAIL BOSS!
 */
export function drawMutatingEmailBoss(
  dst: PixelBuf,
  cx: number,
  cy: number,
  pal: PixelPalette,
  frame: number,
  opt: {
    morph: number; // 0 = tiny envelope, 1 = full armored boss
    breathingFire?: boolean;
    hitFlash?: boolean;
    shrinkToTiny?: number; // 0 = full, 1 = shrunk back to envelope
  }
): void {
  const effectiveMorph = clamp(opt.morph * (1 - (opt.shrinkToTiny ?? 0)), 0, 1);
  const floatY = Math.round(Math.sin(frame * 0.14) * 3);

  // Stage A: Harmless tiny 16x16 pixel email envelope (with blinking red notification pip)
  if (effectiveMorph < 0.15) {
    const ix = Math.round(cx);
    const iy = Math.round(cy) + floatY;
    // Tremble anticipation right before mutation
    const tremble = effectiveMorph > 0.03 ? (frame % 2 === 0 ? -1 : 1) : 0;
    const ex = ix - 9 + tremble;
    const ey = iy - 7;
    dst.ellipse(ix, iy + 13, 8, 2, pal.void, 0.45);
    dst.rect(ex - 1, ey - 1, 20, 15, pal.void);
    dst.rect(ex, ey, 18, 13, pal.textWhite);
    dst.rect(ex, ey + 10, 18, 3, pal.textMuted);
    // Envelope V flap
    dst.line(ex + 1, ey + 1, ex + 9, ey + 7, pal.panelBorder);
    dst.line(ex + 16, ey + 1, ex + 9, ey + 7, pal.panelBorder);
    // Blinking unread notification dot
    const blink = Math.floor(frame / 8) % 2 === 0;
    dst.circle(ex + 17, ey, 3, pal.void);
    dst.circle(ex + 17, ey, 2, blink ? pal.dangerBright : pal.accentBright);
    return;
  }

  // Stage B: Towering Armored EMAIL BOSS (76x76 local buffer -> Codixel rimLight + selout)
  const sp = new PixelBuf(76, 76);
  const mx = 38;
  const my = 40;
  const wingFlap = Math.round(Math.sin(frame * 0.25) * 6);
  const jawOpen = opt.breathingFire ? (Math.floor(frame / 4) % 2 === 0 ? 4 : 2) : 1;

  // Flaming Armored Envelope Wings (left & right)
  sp.poly(
    [
      [mx - 14, my - 6],
      [4, my - 22 + wingFlap],
      [8, my + 4 + Math.round(wingFlap * 0.5)],
      [mx - 14, my + 8],
    ],
    pal.wallDark
  );
  sp.poly(
    [
      [mx - 14, my - 4],
      [9, my - 16 + wingFlap],
      [12, my + 1 + Math.round(wingFlap * 0.5)],
      [mx - 14, my + 4],
    ],
    pal.dangerDark
  );
  sp.poly(
    [
      [mx + 14, my - 6],
      [71, my - 22 + wingFlap],
      [67, my + 4 + Math.round(wingFlap * 0.5)],
      [mx + 14, my + 8],
    ],
    pal.wallDark
  );
  sp.poly(
    [
      [mx + 14, my - 4],
      [66, my - 16 + wingFlap],
      [63, my + 1 + Math.round(wingFlap * 0.5)],
      [mx + 14, my + 4],
    ],
    pal.dangerDark
  );

  // Armored Envelope Torso Chassis
  const bw = Math.round(lerp(20, 42, effectiveMorph));
  const bh = Math.round(lerp(14, 34, effectiveMorph));
  const bx = mx - Math.round(bw / 2);
  const by = my - Math.round(bh / 2);
  sp.rect(bx, by, bw, bh, pal.wallMid);
  sp.rect(bx + 2, by + 2, bw - 4, bh - 4, pal.shadow);
  // Metallic bevel highlight
  sp.rect(bx + 2, by + 2, bw - 4, 3, pal.panelHighlight);
  sp.rect(bx + 2, by + bh - 4, bw - 4, 2, pal.ink);

  // Horned Crown Envelope Flap
  sp.poly(
    [
      [bx - 2, by + 2],
      [bx - 8, by - 14],
      [bx + 8, by - 2],
    ],
    pal.accentMid
  );
  sp.poly(
    [
      [bx + bw + 2, by + 2],
      [bx + bw + 8, by - 14],
      [bx + bw - 8, by - 2],
    ],
    pal.accentMid
  );
  // Armored V-flap across forehead
  sp.line(bx + 2, by + 3, mx, by + 15, pal.dangerBright);
  sp.line(bx + bw - 3, by + 3, mx, by + 15, pal.dangerBright);
  // Glowing Crimson Wax Seal Crest on forehead
  sp.circle(mx, by + 14, 5, pal.dangerMid);
  sp.circle(mx, by + 14, 3, pal.dangerBright);
  sp.pset(mx - 1, by + 13, pal.accentCore);

  // Molten Glowing Boss Eyes (angled fiercely inward)
  sp.rect(mx - 12, by + 12, 8, 5, pal.void);
  sp.rect(mx + 4, by + 12, 8, 5, pal.void);
  sp.rect(mx - 10, by + 13, 5, 3, pal.accentBright);
  sp.rect(mx + 5, by + 13, 5, 3, pal.accentBright);
  sp.pset(mx - 8, by + 14, pal.accentCore);
  sp.pset(mx + 7, by + 14, pal.accentCore);

  // Jagged Furnace Mouth (opens wider when breathing fire)
  sp.rect(mx - 11, by + 22, 22, 5 + jawOpen, pal.void);
  sp.rect(mx - 9, by + 23, 18, 3 + jawOpen, pal.dangerMid);
  for (let tooth = -8; tooth <= 6; tooth += 4) {
    sp.rect(mx + tooth, by + 22, 2, 2, pal.accentCore);
  }

  // Hovering Armored Gauntlet Claws
  const clawBob = Math.round(Math.cos(frame * 0.2) * 3);
  sp.rect(bx - 11, my + 8 + clawBob, 8, 10, pal.wallLight);
  sp.rect(bx - 10, my + 16 + clawBob, 2, 4, pal.accentBright);
  sp.rect(bx - 6, my + 16 + clawBob, 2, 4, pal.accentBright);
  sp.rect(bx + bw + 3, my + 8 - clawBob, 8, 10, pal.wallLight);
  sp.rect(bx + bw + 4, my + 16 - clawBob, 2, 4, pal.accentBright);
  sp.rect(bx + bw + 8, my + 16 - clawBob, 2, 4, pal.accentBright);

  const rimmed = applyRimLight(
    sp,
    [pal.wallDark, pal.wallMid, pal.wallLight, pal.panelHighlight],
    [-1, -1]
  );
  const outlined = applySelout(rimmed, pal.accentBright, pal.void, [-1, -1]);

  // Fire aura behind boss
  if (effectiveMorph > 0.6) {
    emitFirePlume(
      dst,
      cx,
      cy - 10 + floatY,
      frame,
      [pal.dangerDark, pal.dangerMid, pal.accentBright, pal.accentCore],
      { count: 22, width: 46, height: 42, seed: 41 }
    );
  }

  dst.blit(outlined, Math.round(cx - outlined.w / 2), Math.round(cy - outlined.h / 2) + floatY, {
    tintFlash: opt.hitFlash ? pal.textWhite : undefined,
    tintAmt: opt.hitFlash ? 0.9 : 0,
  });

  // Active fire breath stream spraying from furnace jaw
  if (opt.breathingFire && effectiveMorph > 0.7) {
    emitFirePlume(
      dst,
      cx - 10,
      cy + 14 + floatY,
      frame * 2,
      [pal.dangerDark, pal.dangerBright, pal.accentBright, pal.accentCore],
      { count: 18, width: 16, height: 22, seed: 88 }
    );
  }
}

/**
 * BESPOKE PROP 2: The Wall of Awful (stacking labeled emotional bricks -> explosive shatter!)
 */
export interface EmotionalBrick {
  label: string;
  dropFrame: number;
  colorRole: 'danger' | 'amber' | 'violet';
}

export function drawEmotionalWall(
  dst: PixelBuf,
  x: number,
  baseY: number,
  w: number,
  pal: PixelPalette,
  frame: number,
  bricks: readonly EmotionalBrick[],
  opt: { shatterFrame?: number } = {}
): void {
  const shatterAt = opt.shatterFrame ?? 999999;

  // If shattered, render physics debris burst instead of intact wall!
  if (frame >= shatterAt) {
    emitDebrisBurst(
      dst,
      x + Math.round(w / 2),
      baseY - 46,
      frame,
      shatterAt,
      [pal.dangerMid, pal.woodLight, pal.accentMid, pal.wallLight, pal.void],
      { count: 48, spreadX: w, power: 5.6, gravity: 0.24, seed: 77 }
    );
    emitSparks(
      dst,
      x + Math.round(w / 2),
      baseY - 46,
      frame,
      shatterAt,
      pal.accentBright,
      pal.textWhite,
      { count: 18, speed: 5.2, life: 16, seed: 19 }
    );
    return;
  }

  const brickH = 19;
  bricks.forEach((b, idx) => {
    const age = frame - b.dropFrame;
    if (age < 0) return;

    const targetY = baseY - (idx + 1) * brickH;
    // Fast gravity slam with 2-frame impact squash!
    const fallFrames = 9;
    let curY = targetY;
    let squashH = 0;
    if (age < fallFrames) {
      const u = age / fallFrames;
      curY = Math.round(lerp(targetY - 78, targetY, u * u));
    } else if (age < fallFrames + 3) {
      squashH = 2;
      curY = targetY + 2;
      // Dust puff at brick edges on landing!
      emitSparks(dst, x + 6, targetY + brickH, frame, b.dropFrame + fallFrames, pal.textMuted, pal.textWhite, {
        count: 6,
        speed: 1.8,
        life: 8,
        seed: idx + 5,
      });
    }

    const fillCol =
      b.colorRole === 'danger'
        ? pal.dangerDark
        : b.colorRole === 'amber'
          ? pal.woodMid
          : pal.shadow;
    const hiCol =
      b.colorRole === 'danger'
        ? pal.dangerBright
        : b.colorRole === 'amber'
          ? pal.accentBright
          : pal.panelHighlight;

    const staggerX = (idx % 2) * 3;
    const bx = Math.round(x + staggerX);
    const bh = brickH - 1 - squashH;

    dst.rect(bx, curY, w - 6, bh, pal.void);
    dst.rect(bx + 1, curY + 1, w - 8, bh - 2, fillCol);
    dst.rect(bx + 1, curY + 1, w - 8, 2, hiCol);
    // Masonry mortar cracks
    dst.rect(bx + 18, curY + 2, 1, bh - 4, pal.void);
    dst.rect(bx + w - 26, curY + 2, 1, bh - 4, pal.void);
    drawBitmapText(dst, bx + Math.round((w - 6) / 2), curY + 6, b.label, pal.textWhite, {
      align: 'center',
      shadowColor: pal.void,
    });
  });
}

/**
 * BESPOKE PROP 3: Crackling Emotional Friction Forcefield Shield
 */
export function drawFrictionShield(
  dst: PixelBuf,
  cx: number,
  cy: number,
  pal: PixelPalette,
  frame: number,
  activeAge: number
): void {
  if (activeAge < 0 || activeAge > 26) return;
  const r = 18 + Math.min(8, activeAge * 2);
  const pulse = activeAge % 2 === 0;
  dst.circle(cx, cy, r, pal.dangerMid, 0.35);
  // Jagged hexagonal lightning arcs
  for (let i = 0; i < 6; i++) {
    const a0 = (i / 6) * Math.PI * 2 + frame * 0.08;
    const a1 = ((i + 1) / 6) * Math.PI * 2 + frame * 0.08;
    dst.line(
      cx + Math.cos(a0) * r,
      cy + Math.sin(a0) * r,
      cx + Math.cos(a1) * r,
      cy + Math.sin(a1) * r,
      pulse ? pal.accentCore : pal.dangerBright
    );
  }
  emitSparks(dst, cx, cy, activeAge, 0, pal.dangerBright, pal.accentCore, {
    count: 14,
    speed: 3.4,
    life: 16,
    seed: 91,
  });
}

/**
 * BESPOKE PROP 4: Messy "Ugly Draft" Paper Projectile with 1-frame pixel smear trail
 */
export function drawUglyDraftScroll(
  dst: PixelBuf,
  x: number,
  y: number,
  pal: PixelPalette,
  frame: number,
  smearLength = 26
): void {
  const ix = Math.round(x);
  const iy = Math.round(y);
  // Motion smear streak trailing left
  dst.rect(ix - smearLength, iy - 3, smearLength, 2, pal.accentCore);
  dst.rect(ix - Math.round(smearLength * 0.75), iy, Math.round(smearLength * 0.75), 3, pal.successBright);
  dst.rect(ix - Math.round(smearLength * 0.5), iy + 3, Math.round(smearLength * 0.5), 2, pal.textWhite);

  // Tumbling messy parchment page
  const spin = Math.floor(frame / 2) % 2;
  const pw = spin ? 14 : 12;
  const ph = spin ? 12 : 14;
  dst.rect(ix - Math.round(pw / 2) - 1, iy - Math.round(ph / 2) - 1, pw + 2, ph + 2, pal.void);
  dst.rect(ix - Math.round(pw / 2), iy - Math.round(ph / 2), pw, ph, pal.textWhite);
  // Messy scribble lines inside draft
  dst.rect(ix - 4, iy - 3, 8, 1, pal.cyanMid);
  dst.rect(ix - 4, iy, 6, 1, pal.dangerMid);
  dst.rect(ix - 4, iy + 3, 7, 1, pal.ink);
}

/**
 * BESPOKE PROP 5: Tiny Defeated 16x16 Envelope Trophy with fluttering green [SENT] ribbon
 */
export function drawSentEnvelopeTrophy(
  dst: PixelBuf,
  cx: number,
  cy: number,
  pal: PixelPalette,
  frame: number
): void {
  const bob = Math.round(Math.sin(frame * 0.16) * 3);
  const ix = Math.round(cx);
  const iy = Math.round(cy) + bob;

  // Victory glow aura
  dst.circle(ix, iy, 16, pal.successBright, 0.25);
  dst.circle(ix, iy, 11, pal.accentCore, 0.3);

  // Cute tiny 18x13 sealed envelope
  const ex = ix - 9;
  const ey = iy - 6;
  dst.rect(ex - 1, ey - 1, 20, 15, pal.void);
  dst.rect(ex, ey, 18, 13, pal.textWhite);
  dst.line(ex + 1, ey + 1, ex + 9, ey + 7, pal.successMid);
  dst.line(ex + 16, ey + 1, ex + 9, ey + 7, pal.successMid);
  // Green checkmark seal
  dst.circle(ex + 9, ey + 7, 3, pal.successBright);
  dst.pset(ex + 9, ey + 7, pal.textWhite);

  // Fluttering [SENT] badge below
  const badgeW = 36;
  dst.rect(ix - 18, iy + 10, badgeW, 11, pal.void);
  dst.rect(ix - 17, iy + 11, badgeW - 2, 9, pal.successDark);
  dst.rectOutline(ix - 17, iy + 11, badgeW - 2, 9, pal.successBright);
  drawBitmapText(dst, ix, iy + 12, 'SENT!', pal.successLight, { align: 'center' });
}
