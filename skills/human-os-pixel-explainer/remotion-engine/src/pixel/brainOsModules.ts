import { BrainModuleSpec } from '../schema/episodeSchema';
import { PixelPalette } from '../core/palettes';
import { PixelBuf, clamp, hash2 } from '../core/pixelCore';
import { drawNineSliceBox, drawPixelIcon } from '../core/nineSlice';
import { drawBitmapText } from '../core/bitmapFont';

/**
 * Brain OS Cutaway Modules rendered cleanly inside Safe Zone B:
 * Default bounding box on 270x480: x = 18..224 (w=206), y = 132..276 (h=144)
 */
export function drawBrainOsModule(
  buf: PixelBuf,
  pal: PixelPalette,
  spec: BrainModuleSpec,
  localFrame: number,
  globalFrame: number,
  fps: number,
  box: { x: number; y: number; w: number; h: number }
): void {
  const { x, y, w, h } = box;
  const isCritical = spec.intensity >= 0.7;

  // Outer Kernel Diagnostic Chassis
  drawNineSliceBox(buf, x, y, w, h, pal, {
    bg: pal.panelBg,
    border: isCritical ? pal.dangerBright : pal.cyanBright,
    highlight: isCritical ? pal.dangerLight : pal.cyanCore,
    accentTopBar: isCritical ? pal.dangerDark : pal.cyanDeep,
  });

  // Top Header Strip inside chassis
  const ledBlink = Math.floor(globalFrame / 8) % 2 === 0;
  buf.rect(x + 6, y + 7, 4, 4, ledBlink ? (isCritical ? pal.dangerBright : pal.successBright) : pal.accentMid);
  drawBitmapText(buf, x + 14, y + 6, spec.label.toUpperCase(), pal.textWhite, {
    shadowColor: pal.void,
  });
  if (spec.sublabel) {
    drawBitmapText(buf, x + w - 8, y + 6, spec.sublabel, isCritical ? pal.dangerLight : pal.cyanBright, {
      align: 'right',
      shadowColor: pal.void,
    });
  }
  buf.rect(x + 5, y + 16, w - 10, 1, pal.wallTrim);

  const innerX = x + 8;
  const innerY = y + 20;
  const innerW = w - 16;
  const innerH = h - 28;

  if (spec.type === 'ram_overload') {
    drawRamOverload(buf, pal, innerX, innerY, innerW, innerH, localFrame, globalFrame, fps, spec.intensity);
  } else if (spec.type === 'battery_leak') {
    drawBatteryLeak(buf, pal, innerX, innerY, innerW, innerH, localFrame, globalFrame, fps, spec.intensity);
  } else if (spec.type === 'dopamine_slot_machine') {
    drawDopamineSlotMachine(buf, pal, innerX, innerY, innerW, innerH, localFrame, globalFrame);
  } else {
    drawTaskConveyor(buf, pal, innerX, innerY, innerW, innerH, localFrame, globalFrame, spec.intensity);
  }
}

/**
 * 1. RAM Overload Meter + Multiplying Browser-Tab Slimes
 */
function drawRamOverload(
  buf: PixelBuf,
  pal: PixelPalette,
  x: number,
  y: number,
  w: number,
  h: number,
  localFrame: number,
  globalFrame: number,
  fps: number,
  intensity: number
): void {
  const t = localFrame / fps;
  // Tank background
  const tankW = w - 34;
  const tankH = h - 6;
  buf.rect(x, y + 2, tankW, tankH, pal.void);
  buf.rectOutline(x, y + 2, tankW, tankH, pal.wallTrim);

  // Subtle grid inside tank
  for (let gx = x + 12; gx < x + tankW; gx += 12) {
    buf.rect(gx, y + 3, 1, tankH - 2, pal.ink);
  }

  // Multiplying Browser-Tab Slimes (from 3 up to 11 over 3 seconds)
  const slimeLabels = ['MSG', 'TODO', 'BILL', 'CHAT', 'MAIL', 'IDEA', 'CALL', 'PLAN', 'REEL', 'TASK', 'PING'];
  const maxSlimes = Math.max(4, Math.round(11 * intensity));
  const visibleSlimes = Math.min(maxSlimes, 3 + Math.floor(t * 3.2));

  for (let i = 0; i < visibleSlimes; i++) {
    const colIdx = i % 3;
    const rowIdx = Math.floor(i / 3);
    const bounce = Math.round(Math.abs(Math.sin(globalFrame * 0.22 + i * 1.3)) * 5);
    const sx = x + 6 + colIdx * 48 + Math.round(Math.sin(globalFrame * 0.08 + i) * 3);
    const sy = y + tankH - 18 - rowIdx * 21 - bounce;
    const sw = 42;
    const sh = 17;

    if (sy < y + 4) continue;
    const isRed = i % 3 === 0;
    const bodyCol = isRed ? pal.dangerMid : i % 3 === 1 ? pal.accentMid : pal.outfitLight;
    const hiCol = isRed ? pal.dangerLight : i % 3 === 1 ? pal.accentCore : pal.cyanCore;

    // Slime rounded browser-tab body
    buf.rect(sx + 1, sy, sw - 2, sh, pal.void);
    buf.rect(sx, sy + 1, sw, sh - 2, pal.void);
    buf.rect(sx + 1, sy + 1, sw - 2, sh - 2, bodyCol);
    // Tab top bar
    buf.rect(sx + 2, sy + 2, sw - 4, 3, hiCol);
    // Tiny close X dot
    buf.pset(sx + sw - 5, sy + 3, pal.void);
    // Cute chaotic pixel eyes
    buf.rect(sx + 5, sy + 7, 2, 2, pal.void);
    buf.rect(sx + 11, sy + 7, 2, 2, pal.void);
    buf.pset(sx + 5, sy + 7, pal.textWhite);
    buf.pset(sx + 11, sy + 7, pal.textWhite);
    // Label
    drawBitmapText(buf, sx + 16, sy + 7, slimeLabels[i % slimeLabels.length], pal.textWhite, {
      shadowColor: pal.void,
    });
  }

  // Vertical RAM Overload Meter on right
  const mX = x + tankW + 6;
  const mY = y + 2;
  const mW = 24;
  const mH = tankH;
  buf.rect(mX, mY, mW, mH, pal.void);
  buf.rectOutline(mX, mY, mW, mH, pal.panelBorder);

  const ramPct = clamp(0.45 + (visibleSlimes / 11) * 0.54, 0, 0.99);
  const fillH = Math.round((mH - 4) * ramPct);
  const segCount = 12;
  const segH = Math.floor((mH - 6) / segCount);
  for (let s = 0; s < segCount; s++) {
    const segBottom = mY + mH - 3 - s * segH;
    const filled = s * segH < fillH;
    if (!filled) continue;
    const sc = s >= 9 ? pal.dangerBright : s >= 6 ? pal.accentBright : pal.cyanBright;
    buf.rect(mX + 3, segBottom - segH + 2, mW - 6, segH - 2, sc);
  }
  drawBitmapText(buf, mX + mW / 2, mY + mH - 12, `${Math.round(ramPct * 100)}%`, pal.textWhite, {
    align: 'center',
    outlineColor: pal.void,
  });
}

/**
 * 2. Invisible Battery Leak Cable siphoning Stamina into Background Daemons
 */
function drawBatteryLeak(
  buf: PixelBuf,
  pal: PixelPalette,
  x: number,
  y: number,
  w: number,
  h: number,
  localFrame: number,
  globalFrame: number,
  fps: number,
  intensity: number
): void {
  const t = localFrame / fps;
  const charge = clamp(0.76 - t * 0.16 * intensity, 0.14, 0.9);

  // Left: Large Pixel Battery Core
  const batX = x + 6;
  const batY = y + 14;
  const batW = 46;
  const batH = h - 26;
  // Terminal cap
  buf.rect(batX + 14, batY - 5, 18, 5, pal.panelHighlight);
  buf.rectOutline(batX + 14, batY - 5, 18, 5, pal.void);
  // Outer casing
  buf.rect(batX, batY, batW, batH, pal.void);
  buf.rectOutline(batX + 1, batY + 1, batW - 2, batH - 2, pal.panelBorder);
  buf.rect(batX + 3, batY + 3, batW - 6, batH - 6, pal.ink);
  // Charge bars
  const innerH = batH - 10;
  const fillH = Math.round(innerH * charge);
  const chargeCol = charge < 0.3 ? pal.dangerBright : charge < 0.55 ? pal.accentBright : pal.successBright;
  buf.rect(batX + 5, batY + batH - 5 - fillH, batW - 10, fillH, chargeCol);
  buf.rect(batX + 7, batY + batH - 5 - fillH, 4, fillH, pal.textWhite);
  drawBitmapText(buf, batX + batW / 2, batY + Math.floor(batH / 2) - 4, `${Math.round(charge * 100)}%`, pal.textWhite, {
    align: 'center',
    outlineColor: pal.void,
  });

  // Middle: Cracked Glowing Leak Cable with flowing energy pulses
  const cableY = batY + Math.floor(batH * 0.55);
  const cableStart = batX + batW;
  const cableEnd = x + w - 82;
  buf.rect(cableStart, cableY - 2, cableEnd - cableStart, 5, pal.void);
  buf.rect(cableStart, cableY - 1, cableEnd - cableStart, 3, pal.shadow);

  // Animated energy packets siphoning left -> right
  for (let p = 0; p < 5; p++) {
    const px =
      cableStart +
      ((((globalFrame * 2 + p * 16) % Math.max(12, cableEnd - cableStart)) + (cableEnd - cableStart)) %
        Math.max(12, cableEnd - cableStart));
    buf.rect(px, cableY - 1, 6, 3, pal.dangerBright);
    buf.rect(px + 2, cableY, 3, 1, pal.accentCore);
  }
  // Dripping spark leak at cable crack
  const crackX = Math.round((cableStart + cableEnd) / 2);
  for (let d = 0; d < 3; d++) {
    const dropPhase = (globalFrame * 2 + d * 12) % 34;
    const dy = cableY + 3 + dropPhase;
    if (dy < y + h - 4) {
      buf.rect(crackX + (d - 1) * 3, dy, 2, 3, pal.accentBright);
      buf.pset(crackX + (d - 1) * 3, dy, pal.accentCore);
    }
  }
  drawBitmapText(buf, crackX, cableY - 14, 'LEAK!', pal.dangerLight, {
    align: 'center',
    outlineColor: pal.void,
  });

  // Right: 3 Background Daemon Process Boxes drinking the energy
  const daemons = [
    { name: 'OPEN LOOP', drain: '-8/s' },
    { name: 'WORRY.EXE', drain: '-6/s' },
    { name: 'DECISIONS', drain: '-5/s' },
  ];
  for (let i = 0; i < daemons.length; i++) {
    const dx = cableEnd + 2;
    const dy = y + 8 + i * 32;
    const dw = x + w - dx - 2;
    const pulse = (Math.floor(globalFrame / 6) + i) % 3 === 0;
    buf.rect(dx, dy, dw, 26, pal.void);
    buf.rect(dx + 1, dy + 1, dw - 2, 24, pulse ? pal.dangerDark : pal.shadow);
    buf.rectOutline(dx + 1, dy + 1, dw - 2, 24, pulse ? pal.dangerBright : pal.dangerMid);
    // Branching wire from cable
    buf.line(cableEnd, cableY, dx, dy + 13, pal.dangerMid);
    drawPixelIcon(buf, dx + 5, dy + 5, 'bug', pal.dangerBright, pal.accentCore);
    drawBitmapText(buf, dx + 15, dy + 5, daemons[i].name, pal.textWhite);
    drawBitmapText(buf, dx + 15, dy + 15, daemons[i].drain, pal.accentBright);
  }
}

/**
 * 3. Dopamine Slot Machine (3 spinning pixel reels + baseline crash curve)
 */
function drawDopamineSlotMachine(
  buf: PixelBuf,
  pal: PixelPalette,
  x: number,
  y: number,
  w: number,
  h: number,
  localFrame: number,
  globalFrame: number
): void {
  const slotW = w - 26;
  const slotH = 58;
  const sx = x + 6;
  const sy = y + 8;

  // Machine body
  drawNineSliceBox(buf, sx, sy, slotW, slotH, pal, {
    bg: pal.shadow,
    border: pal.accentMid,
    highlight: pal.accentCore,
  });

  // 3 Spinning Reels
  const icons = ['hp', 'dopamine', 'debuff', 'spark'] as const;
  for (let r = 0; r < 3; r++) {
    const rx = sx + 12 + r * 48;
    const ry = sy + 12;
    buf.rect(rx, ry, 38, 34, pal.void);
    buf.rect(rx + 2, ry + 2, 34, 30, pal.panelBg);
    const spinSpeed = r === 0 ? 4 : r === 1 ? 3 : 2;
    const stopped = localFrame > 32 + r * 14;
    const iconIdx = stopped ? (r === 2 ? 2 : 1) : Math.floor(globalFrame / spinSpeed + r) % icons.length;
    const iconId = icons[iconIdx];
    const icCol =
      iconId === 'debuff'
        ? pal.dangerBright
        : iconId === 'hp'
          ? pal.dangerLight
          : pal.accentBright;
    drawPixelIcon(buf, rx + 12, ry + 10, iconId, icCol, pal.textWhite, pal.void, 2);
  }

  // Pull lever on right
  const leverPull = Math.sin(globalFrame * 0.25) > 0.3 ? 14 : 0;
  buf.rect(sx + slotW + 2, sy + 24, 6, 4, pal.panelBorder);
  buf.line(sx + slotW + 6, sy + 26, sx + slotW + 12, sy + 10 + leverPull, pal.panelHighlight);
  buf.circle(sx + slotW + 12, sy + 10 + leverPull, 4, pal.dangerBright);
  buf.pset(sx + slotW + 11, sy + 9 + leverPull, pal.textWhite);

  // Bottom Dopamine Spike -> Crash Graph
  const gx = x + 6;
  const gy = sy + slotH + 8;
  const gw = w - 12;
  const gh = h - slotH - 18;
  buf.rect(gx, gy, gw, gh, pal.void);
  buf.rectOutline(gx, gy, gw, gh, pal.wallTrim);
  const baseLineY = gy + Math.round(gh * 0.48);
  for (let bx = gx + 3; bx < gx + gw - 3; bx += 4) {
    buf.rect(bx, baseLineY, 2, 1, pal.textMuted);
  }
  const progress = clamp(localFrame / 65, 0.15, 1);
  const drawW = Math.round((gw - 8) * progress);
  let prevX = gx + 4;
  let prevY = baseLineY;
  for (let px = 0; px < drawW; px += 2) {
    const u = px / Math.max(1, gw - 8);
    // Sharp spike then deep below-baseline crash
    const spike = Math.exp(-Math.pow((u - 0.3) / 0.11, 2)) * (gh * 0.42);
    const crash = u > 0.42 ? Math.min(1, (u - 0.42) * 2.4) * (gh * 0.36) : 0;
    const cy = Math.round(baseLineY - spike + crash);
    const lineCol = cy < baseLineY - 2 ? pal.accentBright : pal.dangerBright;
    buf.line(prevX, prevY, gx + 4 + px, cy, lineCol);
    prevX = gx + 4 + px;
    prevY = cy;
  }
  drawBitmapText(buf, gx + 6, gy + 4, 'BASELINE CRASH', pal.dangerLight);
}

/**
 * 4. Task Conveyor Belt (context-switching crates piling up)
 */
function drawTaskConveyor(
  buf: PixelBuf,
  pal: PixelPalette,
  x: number,
  y: number,
  w: number,
  h: number,
  localFrame: number,
  globalFrame: number,
  intensity: number
): void {
  const beltY = y + h - 28;
  const beltH = 14;
  buf.rect(x + 2, beltY, w - 4, beltH, pal.void);
  buf.rect(x + 4, beltY + 2, w - 8, beltH - 4, pal.shadow);
  // Moving belt cleats
  const offset = Math.floor(globalFrame * (1.5 + intensity * 1.5)) % 12;
  for (let bx = x + 6 + offset; bx < x + w - 8; bx += 12) {
    buf.rect(bx, beltY + 2, 3, beltH - 4, pal.panelBorder);
  }
  // Rollers
  for (let rx = x + 12; rx < x + w - 12; rx += 28) {
    buf.circle(rx, beltY + 7, 4, pal.panelHighlight);
    buf.pset(rx, beltY + 7, pal.void);
  }

  // Incoming task crates piling up on right
  const tasks = ['EMAIL', 'SLACK', 'DECK', 'DOCS', 'CALL'];
  for (let i = 0; i < 5; i++) {
    const travel = ((localFrame * 2 + i * 38) % (w - 42));
    const cx = x + 4 + Math.min(travel, w - 48 - (i % 2) * 20);
    const cy = beltY - 22 - (travel > w - 65 ? (i % 3) * 18 : 0);
    const cw = 38;
    const ch = 20;
    const colBg = i % 2 === 0 ? pal.woodLight : pal.outfitMid;
    buf.rect(cx, cy, cw, ch, pal.void);
    buf.rect(cx + 1, cy + 1, cw - 2, ch - 2, colBg);
    buf.rect(cx + 2, cy + 2, cw - 4, 2, pal.accentBright);
    drawBitmapText(buf, cx + cw / 2, cy + 7, tasks[i], pal.textWhite, {
      align: 'center',
      shadowColor: pal.void,
    });
  }
  // Context switch spark
  if (hash2(globalFrame, 5, 1) > 0.5) {
    drawPixelIcon(buf, x + w - 26, beltY - 46, 'spark', pal.accentCore, pal.dangerBright);
  }
}
