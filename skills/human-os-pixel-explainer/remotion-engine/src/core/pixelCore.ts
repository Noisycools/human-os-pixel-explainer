/**
 * core/pixelCore.ts — Integer-grid pixel buffer engine (adapted from mankidev/codixel).
 * Deterministic, stateless, browser/Remotion-safe TypeScript.
 * Stores packed ABGR Uint32 pixels (little-endian RGBA).
 */

export type RGB = readonly [number, number, number];
export type ColorInput = number | RGB | string;

export const clamp = (v: number, a = 0, b = 1): number =>
  v < a ? a : v > b ? b : v;

export const lerp = (a: number, b: number, u: number): number =>
  a + (b - a) * u;

export function hexToRgb(hex: string): RGB {
  const h = hex.startsWith('#') ? hex.slice(1) : hex;
  return [
    parseInt(h.slice(0, 2), 16),
    parseInt(h.slice(2, 4), 16),
    parseInt(h.slice(4, 6), 16),
  ] as const;
}

export const rgb = (r: number, g: number, b: number, a = 255): number =>
  (((a & 255) << 24) | ((b & 255) << 16) | ((g & 255) << 8) | (r & 255)) >>> 0;

export function col(c: ColorInput): number {
  if (typeof c === 'number') return c >>> 0;
  if (typeof c === 'string') {
    const [r, g, b] = hexToRgb(c);
    return rgb(r, g, b, 255);
  }
  return rgb(c[0] | 0, c[1] | 0, c[2] | 0, 255);
}

export const unpack = (c: number): [number, number, number] => [
  c & 255,
  (c >>> 8) & 255,
  (c >>> 16) & 255,
];

export const mixRgb = (a: RGB, b: RGB, u: number): [number, number, number] => {
  const t = clamp(u);
  return [
    Math.round(a[0] + (b[0] - a[0]) * t),
    Math.round(a[1] + (b[1] - a[1]) * t),
    Math.round(a[2] + (b[2] - a[2]) * t),
  ];
};

export const mixCol = (a: number, b: number, u: number): number =>
  col(mixRgb(unpack(a), unpack(b), u));

/**
 * Darkens and gently desaturates a region (or full frame) toward a hue-shifted void tone
 * so foreground focal metaphors, diff cards, and captions pop with high focal contrast.
 */
export function dimBackdrop(
  buf: PixelBuf,
  voidColor: ColorInput,
  amount = 0.32,
  rect?: { x: number; y: number; w: number; h: number }
): void {
  const vc = unpack(col(voidColor));
  const t = clamp(amount, 0, 0.85);
  const x0 = rect ? Math.max(0, Math.round(rect.x)) : 0;
  const y0 = rect ? Math.max(0, Math.round(rect.y)) : 0;
  const x1 = rect ? Math.min(buf.w, Math.round(rect.x + rect.w)) : buf.w;
  const y1 = rect ? Math.min(buf.h, Math.round(rect.y + rect.h)) : buf.h;
  for (let y = y0; y < y1; y++) {
    const row = y * buf.w;
    for (let x = x0; x < x1; x++) {
      const idx = row + x;
      const [r, g, b] = unpack(buf.px[idx]);
      // Mild desaturation (~25%) + tint toward hue-shifted void (never #000000)
      const gray = Math.round(0.299 * r + 0.587 * g + 0.114 * b);
      const dr = Math.round(r + (gray - r) * 0.25);
      const dg = Math.round(g + (gray - g) * 0.25);
      const db = Math.round(b + (gray - b) * 0.25);
      const nr = Math.round(dr + (vc[0] - dr) * t);
      const ng = Math.round(dg + (vc[1] - dg) * t);
      const nb = Math.round(db + (vc[2] - db) * t);
      buf.px[idx] = rgb(nr, ng, nb, 255);
    }
  }
}

// Ordered 4x4 Bayer matrix
export const BAYER4 = new Float32Array(
  [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(
    (v) => (v + 0.5) / 16
  )
);

export const bayer = (x: number, y: number): number =>
  BAYER4[(((y | 0) & 3) << 2) | ((x | 0) & 3)];

export function band(
  v: number,
  n: number,
  x: number,
  y: number,
  strip = 0.28
): number {
  const f = clamp(v, 0, 0.9999) * (n - 1);
  const k = Math.floor(f);
  const fr = f - k;
  const prob = clamp((fr - 0.5) / Math.max(0.01, strip) + 0.5);
  return Math.min(n - 1, k + (bayer(x, y) < prob ? 1 : 0));
}

export function hash2(a: number, b: number, s = 0): number {
  let h =
    Math.imul(a | 0, 374761393) +
    Math.imul(b | 0, 668265263) +
    Math.imul(s | 0, 2246822519);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

export function noise2(x: number, y: number, s = 0): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy, s);
  const b = hash2(ix + 1, iy, s);
  const c = hash2(ix, iy + 1, s);
  const d = hash2(ix + 1, iy + 1, s);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}

export function fbm(x: number, y: number, oct = 3, s = 0): number {
  let v = 0;
  let amp = 0.5;
  let f = 1;
  let sum = 0;
  for (let i = 0; i < oct; i++) {
    v += noise2(x * f, y * f, s + i * 17) * amp;
    sum += amp;
    amp *= 0.5;
    f *= 2;
  }
  return v / sum;
}

export class PixelBuf {
  readonly w: number;
  readonly h: number;
  readonly px: Uint32Array;

  constructor(w: number, h: number) {
    this.w = w;
    this.h = h;
    this.px = new Uint32Array(w * h);
  }

  clear(c: ColorInput = 0): void {
    this.px.fill(c ? col(c) : 0);
  }

  clone(): PixelBuf {
    const out = new PixelBuf(this.w, this.h);
    out.px.set(this.px);
    return out;
  }

  get(x: number, y: number): number {
    const ix = Math.round(x);
    const iy = Math.round(y);
    if (ix < 0 || iy < 0 || ix >= this.w || iy >= this.h) return 0;
    return this.px[iy * this.w + ix];
  }

  pset(x: number, y: number, c: ColorInput): void {
    const ix = Math.round(x);
    const iy = Math.round(y);
    if (ix < 0 || iy < 0 || ix >= this.w || iy >= this.h) return;
    this.px[iy * this.w + ix] = col(c);
  }

  psetAlpha(x: number, y: number, c: ColorInput, alpha: number): void {
    if (alpha <= 0) return;
    const ix = Math.round(x);
    const iy = Math.round(y);
    if (ix < 0 || iy < 0 || ix >= this.w || iy >= this.h) return;
    const idx = iy * this.w + ix;
    const dst = this.px[idx];
    const src = col(c);
    if (alpha >= 1 || !(dst >>> 24)) {
      this.px[idx] = src;
      return;
    }
    this.px[idx] = mixCol(dst, src, alpha);
  }

  psetDither(x: number, y: number, c: ColorInput, density: number): void {
    const ix = Math.round(x);
    const iy = Math.round(y);
    if (ix < 0 || iy < 0 || ix >= this.w || iy >= this.h) return;
    if (bayer(ix, iy) < density) {
      this.px[iy * this.w + ix] = col(c);
    }
  }

  rect(x: number, y: number, w: number, h: number, c: ColorInput): void {
    const cc = col(c);
    const x0 = Math.max(0, Math.round(x));
    const y0 = Math.max(0, Math.round(y));
    const x1 = Math.min(this.w, Math.round(x + w));
    const y1 = Math.min(this.h, Math.round(y + h));
    for (let yy = y0; yy < y1; yy++) {
      const row = yy * this.w;
      for (let xx = x0; xx < x1; xx++) {
        this.px[row + xx] = cc;
      }
    }
  }

  rectOutline(x: number, y: number, w: number, h: number, c: ColorInput): void {
    const cc = col(c);
    this.rect(x, y, w, 1, cc);
    this.rect(x, y + h - 1, w, 1, cc);
    this.rect(x, y, 1, h, cc);
    this.rect(x + w - 1, y, 1, h, cc);
  }

  rectDither(
    x: number,
    y: number,
    w: number,
    h: number,
    c: ColorInput,
    density: number
  ): void {
    const cc = col(c);
    const x0 = Math.max(0, Math.round(x));
    const y0 = Math.max(0, Math.round(y));
    const x1 = Math.min(this.w, Math.round(x + w));
    const y1 = Math.min(this.h, Math.round(y + h));
    for (let yy = y0; yy < y1; yy++) {
      const row = yy * this.w;
      for (let xx = x0; xx < x1; xx++) {
        if (bayer(xx, yy) < density) this.px[row + xx] = cc;
      }
    }
  }

  rectTintDither(
    x: number,
    y: number,
    w: number,
    h: number,
    c: ColorInput,
    mixAmt: number,
    density = 1
  ): void {
    const cc = col(c);
    const x0 = Math.max(0, Math.round(x));
    const y0 = Math.max(0, Math.round(y));
    const x1 = Math.min(this.w, Math.round(x + w));
    const y1 = Math.min(this.h, Math.round(y + h));
    for (let yy = y0; yy < y1; yy++) {
      const row = yy * this.w;
      for (let xx = x0; xx < x1; xx++) {
        if (density >= 1 || bayer(xx, yy) < density) {
          this.px[row + xx] = mixCol(this.px[row + xx], cc, mixAmt);
        }
      }
    }
  }

  line(x0: number, y0: number, x1: number, y1: number, c: ColorInput): void {
    const cc = col(c);
    let ix0 = Math.round(x0);
    let iy0 = Math.round(y0);
    const ix1 = Math.round(x1);
    const iy1 = Math.round(y1);
    const dx = Math.abs(ix1 - ix0);
    const dy = Math.abs(iy1 - iy0);
    const sx = ix0 < ix1 ? 1 : -1;
    const sy = iy0 < iy1 ? 1 : -1;
    let err = dx - dy;
    while (true) {
      this.pset(ix0, iy0, cc);
      if (ix0 === ix1 && iy0 === iy1) break;
      const e2 = 2 * err;
      if (e2 > -dy) {
        err -= dy;
        ix0 += sx;
      }
      if (e2 < dx) {
        err += dx;
        iy0 += sy;
      }
    }
  }

  poly(pts: readonly (readonly [number, number])[], c: ColorInput): void {
    const cc = col(c);
    let y0 = Infinity;
    let y1 = -Infinity;
    for (const p of pts) {
      if (p[1] < y0) y0 = p[1];
      if (p[1] > y1) y1 = p[1];
    }
    const sy0 = Math.max(0, Math.floor(y0));
    const sy1 = Math.min(this.h - 1, Math.ceil(y1));
    const xs: number[] = [];
    for (let y = sy0; y <= sy1; y++) {
      const fy = y + 0.5;
      xs.length = 0;
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i];
        const b = pts[(i + 1) % pts.length];
        if ((a[1] <= fy && b[1] > fy) || (b[1] <= fy && a[1] > fy)) {
          xs.push(a[0] + ((fy - a[1]) / (b[1] - a[1])) * (b[0] - a[0]));
        }
      }
      xs.sort((p, q) => p - q);
      for (let i = 0; i + 1 < xs.length; i += 2) {
        const rx0 = Math.round(xs[i]);
        const rx1 = Math.round(xs[i + 1]);
        this.rect(rx0, y, Math.max(1, rx1 - rx0 + 1), 1, cc);
      }
    }
  }

  circle(cx: number, cy: number, r: number, c: ColorInput, dens = 1): void {
    if (r <= 0) return;
    const cc = col(c);
    const r2 = r * r;
    const x0 = Math.max(0, Math.floor(cx - r));
    const x1 = Math.min(this.w - 1, Math.ceil(cx + r));
    const y0 = Math.max(0, Math.floor(cy - r));
    const y1 = Math.min(this.h - 1, Math.ceil(cy + r));
    for (let y = y0; y <= y1; y++) {
      const dy = y - cy;
      for (let x = x0; x <= x1; x++) {
        const dx = x - cx;
        if (dx * dx + dy * dy <= r2) {
          if (dens >= 1 || bayer(x, y) < dens) {
            this.px[y * this.w + x] = cc;
          }
        }
      }
    }
  }

  ellipse(
    cx: number,
    cy: number,
    rx: number,
    ry: number,
    c: ColorInput,
    dens = 1
  ): void {
    if (rx <= 0 || ry <= 0) return;
    const cc = col(c);
    const x0 = Math.max(0, Math.floor(cx - rx));
    const x1 = Math.min(this.w - 1, Math.ceil(cx + rx));
    const y0 = Math.max(0, Math.floor(cy - ry));
    const y1 = Math.min(this.h - 1, Math.ceil(cy + ry));
    for (let y = y0; y <= y1; y++) {
      const dy = (y - cy) / ry;
      for (let x = x0; x <= x1; x++) {
        const dx = (x - cx) / rx;
        if (dx * dx + dy * dy <= 1) {
          if (dens >= 1 || bayer(x, y) < dens) {
            this.px[y * this.w + x] = cc;
          }
        }
      }
    }
  }

  lightCone(
    topX: number,
    topY: number,
    topHalfW: number,
    botX: number,
    botY: number,
    botHalfW: number,
    tintColor: ColorInput,
    maxStrength = 0.34
  ): void {
    const tc = col(tintColor);
    const yStart = Math.max(0, Math.round(topY));
    const yEnd = Math.min(this.h - 1, Math.round(botY));
    const spanY = Math.max(1, botY - topY);
    for (let y = yStart; y <= yEnd; y++) {
      const u = (y - topY) / spanY;
      const cx = lerp(topX, botX, u);
      const hw = lerp(topHalfW, botHalfW, u);
      const x0 = Math.max(0, Math.floor(cx - hw));
      const x1 = Math.min(this.w - 1, Math.ceil(cx + hw));
      const row = y * this.w;
      for (let x = x0; x <= x1; x++) {
        const edge = 1 - Math.abs(x - cx) / Math.max(1, hw);
        const falloff = (1 - u * 0.72) * Math.pow(clamp(edge), 0.75);
        if (bayer(x, y) < falloff * 0.95) {
          const idx = row + x;
          this.px[idx] = mixCol(this.px[idx], tc, maxStrength * (0.45 + 0.55 * falloff));
        }
      }
    }
  }

  blit(
    src: PixelBuf,
    dx: number,
    dy: number,
    opt: { flip?: boolean; scale?: number; tintFlash?: ColorInput; tintAmt?: number } = {}
  ): void {
    const ix = Math.round(dx);
    const iy = Math.round(dy);
    const flip = !!opt.flip;
    const sc = Math.max(1, Math.round(opt.scale ?? 1));
    const flashCol = opt.tintFlash !== undefined ? col(opt.tintFlash) : null;
    const flashAmt = opt.tintAmt ?? 0;

    for (let j = 0; j < src.h; j++) {
      for (let i = 0; i < src.w; i++) {
        const sx = flip ? src.w - 1 - i : i;
        let c = src.px[j * src.w + sx];
        if (!(c >>> 24)) continue;
        if (flashCol !== null && flashAmt > 0) {
          c = flashAmt >= 0.99 ? flashCol : mixCol(c, flashCol, flashAmt);
        }
        if (sc === 1) {
          const tx = ix + i;
          const ty = iy + j;
          if (tx >= 0 && ty >= 0 && tx < this.w && ty < this.h) {
            this.px[ty * this.w + tx] = c;
          }
        } else {
          this.rect(ix + i * sc, iy + j * sc, sc, sc, c);
        }
      }
    }
  }

  drawPattern(
    dx: number,
    dy: number,
    rows: readonly string[],
    paletteMap: Record<string, ColorInput>,
    scale = 1
  ): void {
    const ix = Math.round(dx);
    const iy = Math.round(dy);
    const sc = Math.max(1, Math.round(scale));
    for (let r = 0; r < rows.length; r++) {
      const line = rows[r];
      for (let c = 0; c < line.length; c++) {
        const ch = line[c];
        if (ch === '.' || ch === ' ') continue;
        const color = paletteMap[ch];
        if (color === undefined) continue;
        if (sc === 1) this.pset(ix + c, iy + r, color);
        else this.rect(ix + c * sc, iy + r * sc, sc, sc, color);
      }
    }
  }
}

export function applySelout(
  src: PixelBuf,
  litColor: ColorInput,
  shadeColor: ColorInput,
  dir: readonly [number, number] = [-1, -1]
): PixelBuf {
  const [dx, dy] = dir;
  const W = src.w + 2;
  const H = src.h + 2;
  const out = new PixelBuf(W, H);
  for (let y = 0; y < src.h; y++) {
    for (let x = 0; x < src.w; x++) {
      out.px[(y + 1) * W + x + 1] = src.px[y * src.w + x];
    }
  }
  const snap = out.px.slice();
  const solid = (x: number, y: number): boolean =>
    x >= 0 && y >= 0 && x < W && y < H && (snap[y * W + x] >>> 24) > 0;
  const cl = col(litColor);
  const cs = col(shadeColor);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (solid(x, y)) continue;
      const away = (dx !== 0 && solid(x - dx, y)) || (dy !== 0 && solid(x, y - dy));
      const toward = (dx !== 0 && solid(x + dx, y)) || (dy !== 0 && solid(x, y + dy));
      if (away || toward) out.px[y * W + x] = away && !toward ? cl : cs;
    }
  }
  return out;
}

export function applyRimLight(
  src: PixelBuf,
  ramp: readonly ColorInput[],
  dir: readonly [number, number] = [-1, -1]
): PixelBuf {
  const [dx, dy] = dir;
  const cols = ramp.map(col);
  const out = new PixelBuf(src.w, src.h);
  out.px.set(src.px);
  const solid = (x: number, y: number): boolean =>
    x >= 0 && y >= 0 && x < src.w && y < src.h && (src.px[y * src.w + x] >>> 24) > 0;
  for (let y = 0; y < src.h; y++) {
    for (let x = 0; x < src.w; x++) {
      if (!solid(x, y)) continue;
      if ((dx === 0 || solid(x + dx, y)) && (dy === 0 || solid(x, y + dy))) continue;
      const idx = cols.indexOf(src.px[y * src.w + x]);
      if (idx >= 0) out.px[y * src.w + x] = cols[Math.min(cols.length - 1, idx + 1)];
    }
  }
  return out;
}

export function upscaleIntegerInto(
  src: PixelBuf,
  dstPixels: Uint32Array,
  scale: number
): void {
  const sw = src.w;
  const sh = src.h;
  const dw = sw * scale;
  const spx = src.px;
  for (let sy = 0; sy < sh; sy++) {
    const sRow = sy * sw;
    const baseDstY = sy * scale;
    for (let sx = 0; sx < sw; sx++) {
      const c = spx[sRow + sx];
      const baseDstX = sx * scale;
      for (let oy = 0; oy < scale; oy++) {
        const dRow = (baseDstY + oy) * dw + baseDstX;
        for (let ox = 0; ox < scale; ox++) {
          dstPixels[dRow + ox] = c;
        }
      }
    }
  }
}
