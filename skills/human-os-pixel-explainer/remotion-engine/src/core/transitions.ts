import { ColorInput, PixelBuf, bayer, clamp, hash2 } from './pixelCore';

export type TransitionType =
  | 'none'
  | 'iris_wipe'
  | 'pixel_dissolve'
  | 'crt_glitch'
  | 'battle_encounter_flash'
  | 'horizontal_wipe';

/**
 * Applies crisp, 100% pixel-snapped retro game transitions directly onto the logical PixelBuf.
 * `progress` runs 0 -> 1 across the transition window (0 = fully covered/entering, 1 = fully revealed).
 */
export function applyPixelTransition(
  buf: PixelBuf,
  type: TransitionType,
  progress: number,
  opt: {
    voidColor: ColorInput;
    flashColor: ColorInput;
    accentColor: ColorInput;
    focalX?: number;
    focalY?: number;
    frame?: number;
  }
): void {
  const p = clamp(progress, 0, 1);
  if (type === 'none' || p >= 1) return;

  const W = buf.w;
  const H = buf.h;

  if (type === 'pixel_dissolve') {
    const dens = 1 - p;
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        if (bayer(x, y) < dens) buf.pset(x, y, opt.voidColor);
      }
    }
    return;
  }

  if (type === 'iris_wipe') {
    const cx = opt.focalX ?? Math.round(W * 0.5);
    const cy = opt.focalY ?? Math.round(H * 0.46);
    const maxR = Math.hypot(W, H) * 0.68;
    const radius = maxR * p;
    const r2 = radius * radius;
    const ringOuter = (radius + 4) * (radius + 4);
    for (let y = 0; y < H; y++) {
      const dy = y - cy;
      for (let x = 0; x < W; x++) {
        const dx = x - cx;
        const d2 = dx * dx + dy * dy;
        if (d2 > ringOuter) buf.pset(x, y, opt.voidColor);
        else if (d2 > r2) buf.pset(x, y, opt.accentColor);
      }
    }
    return;
  }

  if (type === 'horizontal_wipe') {
    // Stepped RPG diagonal bar curtain opening left-to-right
    const bands = 10;
    const bandH = Math.ceil(H / bands);
    for (let b = 0; b < bands; b++) {
      const stagger = b * 0.04;
      const localP = clamp((p - stagger) / (1 - bands * 0.04), 0, 1);
      const cutX = Math.round(W * localP);
      const y0 = b * bandH;
      if (cutX < W) {
        buf.rect(cutX, y0, W - cutX, bandH, opt.voidColor);
        buf.rect(cutX, y0, 3, bandH, opt.accentColor);
      }
    }
    return;
  }

  if (type === 'battle_encounter_flash') {
    // Classic 16-bit JRPG encounter: WCAG-safe single crisp accent flash -> horizontal shutter blinds open (<= 2 flashes/sec!)
    if (p < 0.34) {
      const flash = p < 0.16;
      buf.rectDither(0, 0, W, H, flash ? opt.accentColor : opt.voidColor, 0.78);
      return;
    }
    const blindP = clamp((p - 0.38) / 0.62, 0, 1);
    const stripeH = 16;
    const closedH = Math.round((1 - blindP) * stripeH);
    for (let y = 0; y < H; y += stripeH) {
      if (closedH > 0) {
        buf.rect(0, y, W, closedH, opt.voidColor);
        buf.rect(0, y + closedH - 1, W, 1, opt.accentColor);
      }
    }
    return;
  }

  if (type === 'crt_glitch') {
    const snap = buf.clone();
    const intensity = 1 - p;
    const seed = opt.frame ?? Math.round(p * 100);
    for (let y = 0; y < H; y += 6) {
      const h = Math.min(6, H - y);
      const n = hash2(y, seed, 19);
      const shift = Math.round((n - 0.5) * 44 * intensity);
      for (let yy = y; yy < y + h; yy++) {
        for (let x = 0; x < W; x++) {
          const sx = (((x + shift) % W) + W) % W;
          buf.px[yy * W + x] = snap.px[yy * W + sx];
        }
      }
      if (n > 0.78) {
        buf.rectDither(0, y, W, 2, opt.accentColor, 0.7);
      }
    }
  }
}
