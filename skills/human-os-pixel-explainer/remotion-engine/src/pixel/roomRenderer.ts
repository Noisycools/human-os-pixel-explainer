import { PixelPalette } from '../core/palettes';
import {
  WeatherId,
  BrainModuleSpec,
} from '../schema/episodeSchema';
import {
  PixelBuf,
  band,
  bayer,
  clamp,
  hash2,
  mixCol,
  fbm,
} from '../core/pixelCore';

/**
 * Layer 1 + Layer 2: Cozy 16-bit side-view desk room (270x480 logical coordinate system).
 * When pixelMode === 'retro' (180x320), caller scales coordinates cleanly via dedicated helpers
 * or renders at native logical layout. Here we build directly for buf.w x buf.h proportionally!
 */
export function drawDeskRoomBackdrop(
  buf: PixelBuf,
  pal: PixelPalette,
  weather: WeatherId,
  globalFrame: number,
  cameraPanX = 0
): void {
  const W = buf.w;
  const H = buf.h;
  const pan = Math.round(cameraPanX);

  // --- ROOM WALL & WAINSCOTING ---
  const wallSplitY = Math.round(H * 0.56);
  const floorY = Math.round(H * 0.72);

  // Subtle vertical banded wall shading (top darker -> warmer near desk)
  const wallRamp = [pal.wallDark, pal.wallMid, pal.wallLight];
  for (let y = 0; y < wallSplitY; y++) {
    const v = clamp((y / Math.max(1, wallSplitY)) * 0.85 + 0.08);
    for (let x = 0; x < W; x++) {
      const plank = (x + pan) % 24 === 0 ? -0.14 : 0;
      buf.pset(x, y, wallRamp[band(clamp(v + plank), wallRamp.length, x, y, 0.25)]);
    }
  }

  // Lower wall wainscoting
  buf.rect(0, wallSplitY, W, 3, pal.wallTrim);
  buf.rect(0, wallSplitY + 3, W, floorY - wallSplitY - 3, pal.woodDark);
  for (let x = -pan % 16; x < W; x += 16) {
    buf.rect(x, wallSplitY + 4, 1, floorY - wallSplitY - 5, pal.woodMid);
    buf.rect(x + 1, wallSplitY + 4, 1, floorY - wallSplitY - 5, pal.void);
  }
  buf.rect(0, floorY - 2, W, 2, pal.woodMid);

  // Floor & cozy woven rug (below safe zone)
  buf.rect(0, floorY, W, H - floorY, pal.ink);
  for (let y = floorY; y < H; y += 8) {
    buf.rect(0, y, W, 1, pal.void);
  }
  // Rug
  const rugX = Math.round(W * 0.08) - pan;
  const rugW = Math.round(W * 0.84);
  const rugY = floorY + 14;
  const rugH = H - rugY - 8;
  if (rugH > 8) {
    buf.rect(rugX, rugY, rugW, rugH, pal.wallDark);
    buf.rectOutline(rugX, rugY, rugW, rugH, pal.wallTrim);
    buf.rectOutline(rugX + 3, rugY + 3, rugW - 6, rugH - 6, pal.accentDeep);
    // Subtle diamond weave
    for (let y = rugY + 6; y < rugY + rugH - 6; y += 6) {
      for (let x = rugX + 8; x < rugX + rugW - 8; x += 12) {
        buf.pset(x, y, pal.wallMid);
        buf.pset(x + 1, y + 1, pal.wallLight);
      }
    }
  }

  // --- LAYER 1: LARGE PARALLAX WINDOW (top-left/center backdrop) ---
  const winX = Math.round(W * 0.14) - Math.round(pan * 0.4);
  const winY = Math.round(H * 0.09);
  const winW = Math.round(W * 0.44);
  const winH = Math.round(H * 0.34);

  // Outer window casing shadow + wood frame
  buf.rect(winX - 4, winY - 4, winW + 8, winH + 10, pal.void);
  buf.rect(winX - 3, winY - 3, winW + 6, winH + 6, pal.woodMid);
  buf.rect(winX - 2, winY - 2, winW + 4, 1, pal.woodHighlight);

  // Sky gradient inside window using Codixel narrow-strip band dithering
  const skyRamp = [pal.skyTop, pal.skyMid, pal.skyLow, pal.skyGlow];
  for (let y = winY; y < winY + winH; y++) {
    const v = (y - winY) / Math.max(1, winH - 1);
    for (let x = winX; x < winX + winW; x++) {
      buf.pset(x, y, skyRamp[band(v, skyRamp.length, x, y, 0.3)]);
    }
  }

  // Moon or Golden Sun
  const orbX = winX + Math.round(winW * 0.74);
  const orbY = winY + Math.round(winH * 0.24);
  if (weather === 'golden_clouds') {
    buf.circle(orbX, orbY, 13, pal.accentBright, 0.35);
    buf.circle(orbX, orbY, 8, pal.accentCore, 1);
  } else {
    buf.circle(orbX, orbY, 9, pal.skyGlow, 0.35);
    buf.circle(orbX, orbY, 6, pal.accentCore, 1);
    buf.circle(orbX - 2, orbY - 1, 5, pal.skyTop, 1); // crescent cut
  }

  // Twinkling stars (deterministic hash phase)
  if (weather === 'night_stars' || weather === 'rain') {
    for (let i = 0; i < 22; i++) {
      const sx = winX + 3 + Math.floor(hash2(i, 11, 7) * (winW - 6));
      const sy = winY + 3 + Math.floor(hash2(i, 29, 13) * Math.round(winH * 0.55));
      const twinkle = Math.sin(globalFrame * 0.08 + i * 2.1);
      if (twinkle > -0.2) {
        buf.pset(sx, sy, twinkle > 0.6 ? pal.accentCore : pal.textMuted);
      }
    }
  }

  // Slow-drifting pixel clouds
  const cloudDrift = Math.floor(globalFrame * 0.16);
  for (let c = 0; c < 3; c++) {
    const baseCX =
      winX + ((((c * 44 + cloudDrift) % (winW + 30)) + (winW + 30)) % (winW + 30)) - 15;
    const baseCY = winY + 26 + c * 17;
    const colTop = weather === 'golden_clouds' ? pal.accentBright : pal.skyGlow;
    const colBot = weather === 'golden_clouds' ? pal.wallLight : pal.skyLow;
    for (let dy = -5; dy <= 4; dy++) {
      for (let dx = -12; dx <= 12; dx++) {
        const px = baseCX + dx;
        const py = baseCY + dy;
        if (px < winX || px >= winX + winW || py < winY || py >= winY + winH) continue;
        const n = fbm((dx + c * 17) * 0.14, dy * 0.25, 2, c + 3);
        const oval = (dx * dx) / 140 + (dy * dy) / 22;
        if (oval < 0.72 + (n - 0.5) * 0.4) {
          buf.pset(px, py, dy < 0 ? colTop : colBot);
        }
      }
    }
  }

  // Distant pixel cityscape skyline inside bottom of window
  const cityBaseY = winY + winH;
  for (let bx = 0; bx < winW; bx += 9) {
    const bh = 16 + Math.floor(hash2(bx, 5, 99) * 34);
    const bw = 7 + (bx % 3);
    const x0 = winX + bx;
    const y0 = cityBaseY - bh;
    const clipW = Math.min(bw, winX + winW - x0);
    if (clipW <= 0) continue;
    buf.rect(x0, y0, clipW, bh, pal.ink);
    // Tiny warm apartment windows
    for (let wy = y0 + 3; wy < cityBaseY - 3; wy += 5) {
      for (let wx = x0 + 2; wx < x0 + clipW - 2; wx += 3) {
        if (hash2(wx, wy, 42) > 0.62) {
          const blink = hash2(wx, wy, 77) > 0.92 && Math.floor(globalFrame / 45) % 2 === 0;
          buf.pset(wx, wy, blink ? pal.cyanBright : pal.accentMid);
        }
      }
    }
  }

  // Diagonal rain streaks (when weather === 'rain')
  if (weather === 'rain') {
    for (let r = 0; r < 24; r++) {
      const rx =
        winX +
        ((((Math.floor(hash2(r, 3, 5) * winW) - globalFrame * 1) % winW) + winW) % winW);
      const ry =
        winY +
        ((((Math.floor(hash2(r, 9, 5) * winH) + globalFrame * 3) % winH) + winH) % winH);
      for (let k = 0; k < 5; k++) {
        const px = rx - Math.floor(k * 0.5);
        const py = ry + k;
        if (px >= winX && px < winX + winW && py >= winY && py < winY + winH) {
          buf.psetAlpha(px, py, pal.cyanCore, 0.45);
        }
      }
    }
  }

  // Window mullions & sill
  const midWinX = winX + Math.floor(winW / 2);
  const midWinY = winY + Math.floor(winH * 0.55);
  buf.rect(midWinX - 1, winY, 3, winH, pal.woodMid);
  buf.rect(midWinX, winY, 1, winH, pal.woodHighlight);
  buf.rect(winX, midWinY - 1, winW, 3, pal.woodMid);
  buf.rect(winX, midWinY, winW, 1, pal.woodHighlight);
  // Window sill ledge
  buf.rect(winX - 6, winY + winH + 2, winW + 12, 4, pal.woodLight);
  buf.rect(winX - 6, winY + winH + 2, winW + 12, 1, pal.woodHighlight);
  buf.rect(winX - 6, winY + winH + 6, winW + 12, 2, pal.void);

  // Small potted succulent on window sill
  const sillPlantX = winX + 10;
  const sillPlantY = winY + winH - 5;
  buf.rect(sillPlantX, sillPlantY + 3, 7, 4, pal.accentDeep);
  buf.rect(sillPlantX - 1, sillPlantY + 2, 9, 2, pal.woodHighlight);
  buf.pset(sillPlantX + 2, sillPlantY + 1, pal.successMid);
  buf.pset(sillPlantX + 3, sillPlantY, pal.successBright);
  buf.pset(sillPlantX + 4, sillPlantY + 1, pal.successMid);
  buf.pset(sillPlantX + 1, sillPlantY, pal.successBright);
  buf.pset(sillPlantX + 5, sillPlantY, pal.successDark);

  // --- LAYER 2: WALL CLOCK (with live moving pixel hands!) ---
  const clockX = Math.round(W * 0.72) - pan;
  const clockY = Math.round(H * 0.14);
  buf.circle(clockX, clockY, 12, pal.void);
  buf.circle(clockX, clockY, 11, pal.woodHighlight);
  buf.circle(clockX, clockY, 9, pal.textMain);
  // Hour ticks
  buf.pset(clockX, clockY - 7, pal.ink);
  buf.pset(clockX, clockY + 7, pal.ink);
  buf.pset(clockX - 7, clockY, pal.ink);
  buf.pset(clockX + 7, clockY, pal.ink);
  // Animated hands
  const minAngle = (globalFrame / 90) * Math.PI * 2 - Math.PI / 2;
  const hrAngle = (globalFrame / 540) * Math.PI * 2 - Math.PI / 2;
  buf.line(
    clockX,
    clockY,
    clockX + Math.round(Math.cos(hrAngle) * 4),
    clockY + Math.round(Math.sin(hrAngle) * 4),
    pal.ink
  );
  buf.line(
    clockX,
    clockY,
    clockX + Math.round(Math.cos(minAngle) * 6),
    clockY + Math.round(Math.sin(minAngle) * 6),
    pal.dangerMid
  );
  buf.pset(clockX, clockY, pal.void);

  // --- WALL BOOKSHELF (right side) ---
  const shelfX = Math.round(W * 0.64) - pan;
  const shelfY = Math.round(H * 0.25);
  const shelfW = Math.round(W * 0.28);
  for (let row = 0; row < 2; row++) {
    const sy = shelfY + row * 30;
    // Books on shelf
    const bookColors = [
      pal.dangerMid,
      pal.cyanMid,
      pal.accentMid,
      pal.successMid,
      pal.wallTrim,
      pal.outfitMid,
    ];
    let bx = shelfX + 3;
    for (let b = 0; b < 9 && bx < shelfX + shelfW - 7; b++) {
      const bw = 4 + (b % 3);
      const bh = 12 + ((b * 5 + row * 3) % 6);
      const bc = bookColors[(b + row * 2) % bookColors.length];
      buf.rect(bx, sy - bh, bw, bh, bc);
      buf.rect(bx, sy - bh, 1, bh, pal.void);
      buf.rect(bx + 1, sy - bh + 2, bw - 2, 1, pal.textMain);
      bx += bw + 1;
    }
    // Shelf plank
    buf.rect(shelfX, sy, shelfW, 4, pal.woodLight);
    buf.rect(shelfX, sy, shelfW, 1, pal.woodHighlight);
    buf.rect(shelfX, sy + 4, shelfW, 2, pal.void);
  }

  // --- FLOOR POTTED PLANT (left corner beside desk) ---
  const potX = Math.round(W * 0.05) - pan;
  const potY = floorY - 22;
  buf.rect(potX + 3, potY + 12, 14, 12, pal.woodLight);
  buf.rect(potX + 2, potY + 10, 16, 3, pal.woodHighlight);
  buf.rectOutline(potX + 3, potY + 12, 14, 12, pal.void);
  // Swaying pixel leaves
  const sway = Math.round(Math.sin(globalFrame * 0.05) * 1.2);
  buf.ellipse(potX + 6 + sway, potY + 5, 5, 4, pal.successDark);
  buf.ellipse(potX + 6 + sway, potY + 4, 4, 3, pal.successMid);
  buf.ellipse(potX + 14 - sway, potY + 6, 5, 4, pal.successDark);
  buf.ellipse(potX + 14 - sway, potY + 5, 4, 3, pal.successBright);
  buf.ellipse(potX + 10, potY + 1 + sway, 4, 5, pal.successMid);
  buf.pset(potX + 10, potY - 1 + sway, pal.successLight);

  // --- HERO DESK & PROPS (Monitor, Keyboard, Steaming Mug, Desk Lamp) ---
  const deskY = Math.round(H * 0.52);
  const deskX = Math.round(W * 0.08) - pan;
  const deskW = Math.round(W * 0.84);

  // Desk legs & side drawers
  buf.rect(deskX + 4, deskY + 8, 8, floorY - deskY - 2, pal.woodDark);
  buf.rect(deskX + deskW - 34, deskY + 8, 30, floorY - deskY - 2, pal.woodDark);
  buf.rectOutline(deskX + deskW - 34, deskY + 8, 30, floorY - deskY - 2, pal.void);
  // Drawers
  for (let d = 0; d < 2; d++) {
    const dy = deskY + 13 + d * 24;
    buf.rect(deskX + deskW - 31, dy, 24, 18, pal.woodMid);
    buf.rect(deskX + deskW - 22, dy + 8, 6, 2, pal.accentBright);
  }
  // Desk tabletop
  buf.rect(deskX, deskY, deskW, 9, pal.woodLight);
  buf.rect(deskX, deskY, deskW, 2, pal.woodHighlight);
  buf.rect(deskX, deskY + 9, deskW, 2, pal.void);

  // Glowing Desktop Monitor (right-of-center on desk)
  const monX = Math.round(W * 0.56) - pan;
  const monY = deskY - 36;
  const monW = 54;
  const monH = 31;
  // Stand
  buf.rect(monX + 22, deskY - 6, 10, 6, pal.shadow);
  buf.rect(monX + 16, deskY - 2, 22, 2, pal.panelBorder);
  // Bezel
  buf.rect(monX, monY, monW, monH, pal.void);
  buf.rect(monX + 1, monY + 1, monW - 2, monH - 2, pal.shadow);
  // Screen fill
  buf.rect(monX + 3, monY + 3, monW - 6, monH - 7, pal.cyanDeep);
  // Animated screen content (scrolling terminal/code bars + tiny browser tabs)
  buf.rect(monX + 3, monY + 3, monW - 6, 4, pal.cyanMid);
  for (let tab = 0; tab < 5; tab++) {
    buf.rect(monX + 5 + tab * 9, monY + 4, 7, 2, tab === 0 ? pal.cyanCore : pal.cyanBright);
  }
  const scrollLine = Math.floor(globalFrame / 10) % 4;
  for (let ln = 0; ln < 5; ln++) {
    const ly = monY + 9 + ln * 3;
    const lw = 12 + (((ln + scrollLine) * 11) % 28);
    buf.rect(
      monX + 6,
      ly,
      lw,
      1,
      ln === scrollLine ? pal.accentBright : pal.cyanBright
    );
  }
  // Power LED
  buf.pset(monX + monW - 5, monY + monH - 3, pal.successBright);

  // Mechanical keyboard in front of monitor
  const kbX = monX - 4;
  const kbY = deskY + 1;
  buf.rect(kbX, kbY, 34, 4, pal.ink);
  for (let kx = kbX + 2; kx < kbX + 31; kx += 3) {
    buf.pset(kx, kbY + 1, pal.textMuted);
    buf.pset(kx + 1, kbY + 2, pal.cyanBright);
  }

  // Steaming Coffee Mug (left of desk)
  const mugX = Math.round(W * 0.21) - pan;
  const mugY = deskY - 10;
  buf.rect(mugX, mugY, 10, 10, pal.void);
  buf.rect(mugX + 1, mugY + 1, 8, 8, pal.textMain);
  buf.rect(mugX + 6, mugY + 1, 3, 8, pal.textMuted);
  buf.rect(mugX + 2, mugY + 3, 4, 3, pal.dangerBright); // heart emblem on mug
  // Handle
  buf.rect(mugX + 10, mugY + 2, 2, 5, pal.textMuted);
  buf.pset(mugX + 10, mugY + 4, pal.void);

  // Brass Gooseneck Desk Lamp (far left on desk)
  const lampBaseX = Math.round(W * 0.1) - pan;
  const lampBaseY = deskY - 2;
  buf.rect(lampBaseX, lampBaseY, 14, 3, pal.accentDeep);
  buf.rect(lampBaseX + 2, lampBaseY - 1, 10, 1, pal.accentBright);
  buf.line(lampBaseX + 5, lampBaseY - 2, lampBaseX + 5, lampBaseY - 28, pal.accentMid);
  buf.line(lampBaseX + 6, lampBaseY - 2, lampBaseX + 6, lampBaseY - 28, pal.accentDeep);
  buf.line(lampBaseX + 6, lampBaseY - 28, lampBaseX + 18, lampBaseY - 36, pal.accentMid);
  // Lamp shade
  buf.rect(lampBaseX + 14, lampBaseY - 37, 13, 6, pal.accentDeep);
  buf.rect(lampBaseX + 16, lampBaseY - 38, 9, 2, pal.accentMid);
  buf.rect(lampBaseX + 15, lampBaseY - 31, 11, 2, pal.accentCore);
}

/**
 * Layer 4: Atmospheric lighting & particles rendered AFTER the protagonist
 * - Ordered 4x4 Bayer-dithered lamp cone & cyan monitor glow
 * - Rising coffee steam pixels
 * - Floating dust motes
 */
export function drawDeskRoomAtmosphere(
  buf: PixelBuf,
  pal: PixelPalette,
  globalFrame: number,
  cameraPanX = 0
): void {
  const W = buf.w;
  const H = buf.h;
  const pan = Math.round(cameraPanX);
  const deskY = Math.round(H * 0.52);

  // Warm Bayer-dithered lamp cone
  const lampX = Math.round(W * 0.1) - pan + 20;
  const lampY = deskY - 31;
  buf.lightCone(lampX, lampY, 6, lampX + 24, deskY + 26, 46, pal.accentBright, 0.28);

  // Cyan Bayer-dithered monitor glow cast leftward toward protagonist
  const monGlowX = Math.round(W * 0.56) - pan;
  const monGlowY = deskY - 22;
  const flicker = 0.22 + 0.04 * Math.sin(globalFrame * 0.45);
  for (let y = monGlowY - 16; y < monGlowY + 34; y++) {
    for (let x = monGlowX - 58; x < monGlowX + 2; x++) {
      const dx = (monGlowX - x) / 60;
      const dy = (y - monGlowY) / 34;
      const d = Math.hypot(dx, dy);
      if (d > 1) continue;
      const falloff = (1 - d) * 0.72;
      if (bayer(x, y) < falloff) {
        const cur = buf.get(x, y);
        if (cur) buf.pset(x, y, mixCol(cur, pal.cyanBright, flicker * falloff));
      }
    }
  }

  // Steaming mug wisps (smooth 1px particles rising cleanly)
  const mugX = Math.round(W * 0.21) - pan + 4;
  const mugY = deskY - 12;
  for (let s = 0; s < 3; s++) {
    const phase = ((globalFrame * 0.35 + s * 7) % 20);
    const sy = mugY - Math.floor(phase);
    const sx = mugX + Math.round(Math.sin(phase * 0.45 + s) * 2.2);
    if (phase < 16 && bayer(sx, sy) < 1 - phase / 18) {
      buf.psetAlpha(sx, sy, pal.textWhite, 0.65);
    }
  }

  // Floating golden dust motes
  for (let i = 0; i < 16; i++) {
    const baseX = Math.floor(hash2(i, 41, 19) * W);
    const baseY = Math.floor(hash2(i, 73, 19) * Math.round(H * 0.65)) + 30;
    const mx = Math.round(baseX + Math.sin(globalFrame * 0.03 + i * 1.7) * 8);
    const my = Math.round(baseY - ((globalFrame * 0.14 + i * 11) % 36));
    const pulse = Math.sin(globalFrame * 0.09 + i * 2.3);
    if (pulse > 0.1) {
      buf.pset(mx, my, pulse > 0.7 ? pal.accentCore : pal.accentMid);
    }
  }
}

/**
 * Brain OS Cutaway Backdrop (kernel-cyber-retro PCB grid + moving signal packets)
 */
export function drawBrainOsBackdrop(
  buf: PixelBuf,
  pal: PixelPalette,
  globalFrame: number,
  moduleSpec?: BrainModuleSpec
): void {
  const W = buf.w;
  const H = buf.h;

  // Deep cyber substrate with subtle top-to-bottom banding
  const bgRamp = [pal.skyTop, pal.skyMid, pal.skyLow];
  for (let y = 0; y < H; y++) {
    const v = clamp((y / H) * 0.8);
    for (let x = 0; x < W; x++) {
      buf.pset(x, y, bgRamp[band(v, bgRamp.length, x, y, 0.22)]);
    }
  }

  // PCB grid lines (16px pitch)
  for (let x = 0; x < W; x += 16) {
    for (let y = 0; y < H; y += 2) {
      buf.psetAlpha(x, y, pal.wallLight, 0.35);
    }
  }
  for (let y = 0; y < H; y += 16) {
    for (let x = 0; x < W; x += 2) {
      buf.psetAlpha(x, y, pal.wallLight, 0.35);
    }
  }

  // Copper circuit traces + animated phosphor data packets
  const traceCount = 8;
  for (let i = 0; i < traceCount; i++) {
    const tx = 16 + i * 32;
    buf.rect(tx, 0, 1, H, pal.cyanDeep);
    const py = ((globalFrame * (2 + (i % 2)) + i * 57) % (H + 20)) - 10;
    buf.rect(tx, py, 1, 8, pal.cyanBright);
    buf.pset(tx, py + 7, pal.cyanCore);
    // Node via pads
    const padY = 48 + ((i * 73) % (H - 96));
    buf.rect(tx - 2, padY - 2, 5, 5, pal.cyanDeep);
    buf.pset(tx, padY, pal.cyanBright);
  }

  // Subtle horizontal scanlines outside focal frame
  for (let y = 0; y < H; y += 4) {
    buf.rectTintDither(0, y, W, 1, pal.void, 0.22, 0.5);
  }

  // Alert red perimeter pulse when module intensity > 0.75
  if (moduleSpec && moduleSpec.intensity > 0.75) {
    const pulse = 0.5 + 0.5 * Math.sin(globalFrame * 0.22);
    if (pulse > 0.45) {
      buf.rectOutline(2, 2, W - 4, H - 4, pal.dangerMid);
      buf.rectOutline(4, 4, W - 8, H - 8, pal.dangerDark);
    }
  }
}
