import { ColorInput, PixelBuf, bayer, hash2 } from './pixelCore';

/**
 * Stateless, 100% deterministic physics & pixel particle emitters.
 * Every particle computes its exact position from (age = frame - spawnFrame, seed).
 */

export function emitFirePlume(
  buf: PixelBuf,
  originX: number,
  originY: number,
  frame: number,
  colors: readonly [ColorInput, ColorInput, ColorInput, ColorInput], // dark -> mid -> bright -> core
  opt: { count?: number; width?: number; height?: number; seed?: number } = {}
): void {
  const count = opt.count ?? 26;
  const width = opt.width ?? 22;
  const height = opt.height ?? 36;
  const seed = opt.seed ?? 7;

  for (let i = 0; i < count; i++) {
    const cycle = 22 + Math.floor(hash2(i, 3, seed) * 16);
    const phase = ((frame + Math.floor(hash2(i, 9, seed) * cycle)) % cycle) / cycle;
    const sway = Math.sin(frame * 0.25 + i * 1.9) * (2 + phase * 6);
    const spread = (hash2(i, 17, seed) - 0.5) * width * (1 - phase * 0.55);
    const px = Math.round(originX + spread + sway);
    const py = Math.round(originY - phase * height);
    const r = Math.max(1, Math.round((1 - phase) * 4));
    const c =
      phase < 0.22
        ? colors[3]
        : phase < 0.5
          ? colors[2]
          : phase < 0.78
            ? colors[1]
            : colors[0];
    if (r <= 1) buf.pset(px, py, c);
    else buf.circle(px, py, r, c, phase > 0.7 ? 0.65 : 1);
  }
}

export function emitDebrisBurst(
  buf: PixelBuf,
  cx: number,
  cy: number,
  frame: number,
  spawnFrame: number,
  colors: readonly ColorInput[],
  opt: { count?: number; spreadX?: number; power?: number; gravity?: number; seed?: number } = {}
): void {
  const age = frame - spawnFrame;
  if (age < 0 || age > 75) return;
  const count = opt.count ?? 42;
  const spreadX = opt.spreadX ?? 50;
  const power = opt.power ?? 4.8;
  const gravity = opt.gravity ?? 0.24;
  const seed = opt.seed ?? 101;

  for (let i = 0; i < count; i++) {
    const ox = (hash2(i, 1, seed) - 0.5) * spreadX;
    const oy = (hash2(i, 2, seed) - 0.5) * 32;
    const angle = hash2(i, 5, seed) * Math.PI * 2;
    const spd = (0.45 + hash2(i, 7, seed) * 0.95) * power;
    const vx = Math.cos(angle) * spd * 1.15;
    const vy = Math.sin(angle) * spd - 2.4;

    const px = Math.round(cx + ox + vx * age);
    const py = Math.round(cy + oy + vy * age + 0.5 * gravity * age * age);
    const size = 2 + Math.floor(hash2(i, 11, seed) * 4);
    const c = colors[i % colors.length];
    const shade = colors[(i + 1) % colors.length];

    if (age > 60 && bayer(px, py) > (75 - age) / 15) continue;
    buf.rect(px, py, size, Math.max(2, size - (age % 2)), c);
    if (size >= 4) buf.pset(px, py, shade);
  }
}

export function emitSparks(
  buf: PixelBuf,
  cx: number,
  cy: number,
  frame: number,
  spawnFrame: number,
  primaryColor: ColorInput,
  coreColor: ColorInput,
  opt: { count?: number; speed?: number; life?: number; seed?: number } = {}
): void {
  const age = frame - spawnFrame;
  const life = opt.life ?? 18;
  if (age < 0 || age >= life) return;
  const count = opt.count ?? 14;
  const speed = opt.speed ?? 3.6;
  const seed = opt.seed ?? 33;

  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + (hash2(i, 2, seed) - 0.5) * 0.4;
    const spd = speed * (0.6 + hash2(i, 4, seed) * 0.8);
    const dist = age * spd * (1 - (age / life) * 0.35);
    const px = Math.round(cx + Math.cos(a) * dist);
    const py = Math.round(cy + Math.sin(a) * dist);
    const tailX = Math.round(cx + Math.cos(a) * Math.max(0, dist - 4));
    const tailY = Math.round(cy + Math.sin(a) * Math.max(0, dist - 4));
    buf.line(tailX, tailY, px, py, age < 6 ? coreColor : primaryColor);
    buf.pset(px, py, coreColor);
  }
}

export function emitConfetti(
  buf: PixelBuf,
  cx: number,
  cy: number,
  frame: number,
  spawnFrame: number,
  colors: readonly ColorInput[],
  opt: { count?: number; width?: number; seed?: number } = {}
): void {
  const age = frame - spawnFrame;
  if (age < 0 || age > 90) return;
  const count = opt.count ?? 32;
  const width = opt.width ?? 160;
  const seed = opt.seed ?? 55;

  for (let i = 0; i < count; i++) {
    const sx = cx + (hash2(i, 1, seed) - 0.5) * width;
    const vx = Math.sin(age * 0.16 + i * 1.7) * 6;
    const vy = (0.7 + hash2(i, 3, seed) * 1.1) * age - 18 * Math.exp(-age * 0.12);
    const px = Math.round(sx + vx);
    const py = Math.round(cy + vy);
    const flip = Math.floor((age + i * 3) / 4) % 2 === 0;
    const c = colors[i % colors.length];
    buf.rect(px, py, flip ? 3 : 2, flip ? 2 : 3, c);
  }
}

export function emitSpeedLines(
  buf: PixelBuf,
  cx: number,
  cy: number,
  frame: number,
  color: ColorInput,
  count = 16,
  innerRadius = 46
): void {
  const tick = Math.floor(frame / 2);
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 + hash2(i, tick, 9) * 0.18;
    const r0 = innerRadius + hash2(i, tick, 13) * 28;
    const r1 = r0 + 60 + hash2(i, tick, 21) * 60;
    buf.line(
      cx + Math.cos(angle) * r0,
      cy + Math.sin(angle) * r0,
      cx + Math.cos(angle) * r1,
      cy + Math.sin(angle) * r1,
      color
    );
  }
}
