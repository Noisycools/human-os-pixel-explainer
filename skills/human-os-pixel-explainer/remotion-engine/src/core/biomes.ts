import { PixelPalette } from './palettes';
import { PixelBuf, band, bayer, clamp, fbm, hash2, mixCol } from './pixelCore';
import { drawBitmapText } from './bitmapFont';
import { emitFirePlume } from './particles';

export type BiomeId =
  | 'cozy_desk_hallway'
  | 'jrpg_battle_arena'
  | 'retro_os_desktop'
  | 'misty_mountain_path'
  | 'topdown_floorplan'
  | 'steamy_bathroom'
  | 'subway_rain_street'
  | 'brain_control_room';

/**
 * Multi-biome dynamic environment stage builder (Indie Hi-Bit Craft + 3-Band Vertical Density).
 * Every biome dresses all 3 vertical zones (0-18% upper framing, 18-72% midground storytelling,
 * 72-100% foreground depth) with coherent single-perspective staging and continuous subtle motion.
 */
export function drawBiome(
  buf: PixelBuf,
  biome: BiomeId,
  pal: PixelPalette,
  frame: number,
  opt: { scrollX?: number; intensity?: number } = {}
): void {
  const scroll = Math.round(opt.scrollX ?? 0);
  const intensity = opt.intensity ?? 0.6;

  switch (biome) {
    case 'cozy_desk_hallway':
      drawCozyDeskHallway(buf, pal, frame, scroll);
      break;
    case 'jrpg_battle_arena':
      drawJrpgBattleArena(buf, pal, frame, intensity);
      break;
    case 'retro_os_desktop':
      drawRetroOsDesktop(buf, pal, frame);
      break;
    case 'misty_mountain_path':
      drawMistyMountainPath(buf, pal, frame, scroll);
      break;
    case 'topdown_floorplan':
      drawTopdownFloorplan(buf, pal, frame);
      break;
    case 'steamy_bathroom':
      drawSteamyBathroom(buf, pal, frame);
      break;
    case 'subway_rain_street':
      drawSubwayRainStreet(buf, pal, frame, scroll);
      break;
    case 'brain_control_room':
      drawBrainControlRoom(buf, pal, frame, intensity);
      break;
  }
}

/**
 * Reusable Indie Pixel Craft helper: Layered multi-tier pine/cedar tree
 * with stepped serrated bough clusters, 3 hue-shifted shading clusters, sunlit rim, and trunk.
 */
export function drawIndiePixelPine(
  buf: PixelBuf,
  cx: number,
  baseY: number,
  height: number,
  pal: PixelPalette,
  sunDir: -1 | 1 = 1
): void {
  const ix = Math.round(cx);
  const iy = Math.round(baseY);
  const h = Math.max(22, Math.round(height));
  const trunkH = Math.max(5, Math.round(h * 0.22));
  const darkLeaf = mixCol(pal.void, pal.successDark, 0.72);
  const midLeaf = pal.successDark;
  const hiLeaf = pal.successMid;
  const rimLeaf = mixCol(pal.successBright, pal.accentMid, 0.35);

  // Shaded trunk with root flare
  buf.rect(ix - 2, iy - trunkH, 5, trunkH, pal.woodDark);
  buf.rect(ix + (sunDir > 0 ? 1 : -2), iy - trunkH, 2, trunkH, pal.woodMid);
  buf.rect(ix - 3, iy - 1, 7, 1, pal.void);

  // 4 overlapping stepped foliage tiers (bottom-to-top, organic jagged silhouette)
  const tiers = 4;
  const canopyBottom = iy - trunkH + 2;
  const canopyH = h - trunkH + 2;

  for (let t = 0; t < tiers; t++) {
    const u = t / tiers; // 0 = bottom wide tier, 1 = top spire
    const tierTop = Math.round(canopyBottom - canopyH * ((t + 1.25) / (tiers + 0.25)));
    const tierBot = Math.round(canopyBottom - canopyH * (u * 0.82));
    const tierH = Math.max(5, tierBot - tierTop);
    const maxHalfW = Math.max(4, Math.round((1 - u * 0.62) * (h * 0.42)));

    for (let dy = 0; dy < tierH; dy++) {
      const p = dy / Math.max(1, tierH - 1);
      // Stepped bough serration instead of flat geometric triangle edge
      const stepJag = (dy % 2 === 1 && p > 0.35) ? 1 : 0;
      const hw = Math.max(1, Math.round(1 + p * (maxHalfW - 1)) + stepJag);
      const y = tierTop + dy;
      // Base deep canopy silhouette
      buf.rect(ix - hw, y, hw * 2 + 1, 1, darkLeaf);
      // Mid foliage cluster shifted slightly toward sun
      if (hw >= 3) {
        const midStart = sunDir > 0 ? ix - Math.floor(hw * 0.55) : ix - hw + 1;
        const midW = Math.max(2, Math.round(hw * 1.25));
        buf.rect(midStart, y, midW, 1, midLeaf);
      }
      // Highlight cluster on upper-sunward bough edge
      if (hw >= 3 && dy < tierH - 1) {
        const hiX = sunDir > 0 ? ix + Math.floor(hw * 0.15) : ix - Math.floor(hw * 0.85);
        const hiW = Math.max(2, Math.floor(hw * 0.65));
        buf.rect(hiX, y, hiW, 1, hiLeaf);
        // 1px warm sunlit rim on sunward outer tip
        buf.pset(sunDir > 0 ? ix + hw - 1 : ix - hw + 1, y, rimLeaf);
      }
    }
    // Deep scalloped shadow notch under each tier's bough tips
    if (t > 0) {
      for (let sx = -maxHalfW + 1; sx <= maxHalfW - 1; sx += 3) {
        buf.pset(ix + sx, tierBot, pal.void);
      }
    }
  }
  // Crisp tree spire tip
  buf.pset(ix, canopyBottom - canopyH - 1, hiLeaf);
  buf.pset(ix + sunDir, canopyBottom - canopyH, rimLeaf);
}

/**
 * Reusable Indie Pixel Craft helper: Hanging trailing ivy/vine cluster for Upper Band framing.
 */
function drawHangingVine(
  buf: PixelBuf,
  x: number,
  topY: number,
  length: number,
  pal: PixelPalette,
  frame: number,
  seed: number
): void {
  const sway = Math.round(Math.sin(frame * 0.05 + seed) * 1);
  for (let i = 0; i < length; i++) {
    const vx = Math.round(x + Math.sin(i * 0.28 + seed) * 1.5 + (i > length * 0.5 ? sway : 0));
    const vy = topY + i;
    buf.pset(vx, vy, pal.successDark);
    if (i % 4 === 1) {
      const side = (i + seed) % 2 === 0 ? 1 : -1;
      buf.rect(vx + side, vy, 3, 2, pal.successMid);
      buf.pset(vx + side * 2, vy, pal.successBright);
    }
  }
}

/**
 * 1. Minimal Diegetic Desk & Hallway (3-band dressed interior)
 */
function drawCozyDeskHallway(
  buf: PixelBuf,
  pal: PixelPalette,
  frame: number,
  scroll: number
): void {
  const W = buf.w;
  const H = buf.h;
  const floorY = 278;

  // Soft banded hallway wall
  const wallRamp = [pal.wallDark, pal.wallMid, pal.wallLight];
  for (let y = 0; y < floorY; y++) {
    const v = clamp((y / floorY) * 0.9);
    for (let x = 0; x < W; x++) {
      const seam = (x + scroll) % 36 === 0 ? -0.1 : 0;
      buf.pset(x, y, wallRamp[band(clamp(v + seam), wallRamp.length, x, y, 0.28)]);
    }
  }

  // UPPER BAND (0-18%): Crown molding, ceiling beam, and warm hanging hallway pendant lamp
  buf.rect(0, 0, W, 16, pal.woodDark);
  buf.rect(0, 16, W, 3, pal.woodMid);
  buf.rect(0, 19, W, 1, pal.woodHighlight);
  const pendX = 118 - Math.round(scroll * 0.4);
  buf.rect(pendX, 16, 2, 22, pal.void);
  buf.rect(pendX - 8, 38, 18, 6, pal.accentDeep);
  buf.rect(pendX - 10, 44, 22, 3, pal.accentMid);
  buf.rect(pendX - 6, 47, 14, 2, pal.accentCore);
  buf.lightCone(pendX + 1, 49, 10, pendX + 1, 130, 46, pal.accentBright, 0.16);

  // Arched hallway doorway on left
  const doorX = 24 - Math.round(scroll * 0.5);
  buf.rect(doorX, 118, 52, floorY - 118, pal.void);
  buf.rectOutline(doorX - 3, 115, 58, floorY - 115, pal.woodMid);
  buf.rect(doorX + 3, 121, 46, floorY - 121, pal.ink);
  buf.lightCone(doorX + 26, 130, 14, doorX + 38, floorY + 26, 44, pal.accentBright, 0.22);

  // Tall window on right with drifting clouds
  const winX = 166 - Math.round(scroll * 0.5);
  const winY = 92;
  const winW = 72;
  const winH = 96;
  buf.rect(winX - 3, winY - 3, winW + 6, winH + 6, pal.woodDark);
  const skyRamp = [pal.skyTop, pal.skyMid, pal.skyLow, pal.skyGlow];
  for (let y = winY; y < winY + winH; y++) {
    const v = (y - winY) / winH;
    for (let x = winX; x < winX + winW; x++) {
      buf.pset(x, y, skyRamp[band(v, skyRamp.length, x, y, 0.3)]);
    }
  }
  const cloudX = winX + ((Math.floor(frame * 0.3) % (winW + 24)) - 12);
  buf.ellipse(cloudX, winY + 34, 16, 6, pal.skyGlow, 0.85);
  buf.ellipse(cloudX + 8, winY + 31, 11, 5, pal.accentBright, 0.65);
  buf.rect(winX + Math.floor(winW / 2), winY, 2, winH, pal.woodMid);
  buf.rect(winX, winY + 52, winW, 2, pal.woodMid);

  // Baseboard & warm hardwood floor planks with woven hallway runner rug
  buf.rect(0, floorY - 5, W, 5, pal.woodMid);
  buf.rect(0, floorY - 6, W, 1, pal.woodHighlight);
  buf.rect(0, floorY, W, H - floorY, pal.woodDark);
  for (let y = floorY + 12; y < H; y += 14) {
    buf.rect(0, y, W, 1, pal.ink);
    buf.rect(0, y + 1, W, 1, mixCol(pal.woodDark, pal.woodMid, 0.25));
    for (let x = ((y * 7 - scroll) % 48); x < W; x += 48) {
      buf.rect(x, y, 1, 14, pal.ink);
    }
  }
  // Patterned foreground hallway rug (eliminates dead floor band)
  buf.rect(18 - scroll, floorY + 26, 210, 88, pal.shadow);
  buf.rectOutline(21 - scroll, floorY + 29, 204, 82, pal.accentDeep);
  for (let rx = 32; rx < 214; rx += 18) {
    buf.rectOutline(rx - scroll, floorY + 42, 10, 10, pal.woodLight);
    buf.rectOutline(rx - scroll, floorY + 76, 10, 10, pal.woodLight);
  }
  // Side desk table on right
  const deskX = 148 - scroll;
  const deskY = floorY - 26;
  buf.rect(deskX, deskY, 82, 6, pal.woodLight);
  buf.rect(deskX, deskY, 82, 2, pal.woodHighlight);
  buf.rect(deskX + 4, deskY + 6, 6, 30, pal.woodDark);
  buf.rect(deskX + 72, deskY + 6, 6, 30, pal.woodDark);
  buf.rect(deskX + 26, deskY - 16, 26, 16, pal.shadow);
  buf.rect(deskX + 28, deskY - 14, 22, 12, pal.cyanMid);
  buf.rect(deskX + 24, deskY - 2, 30, 2, pal.panelHighlight);

  // Floating dust motes
  for (let i = 0; i < 12; i++) {
    const mx = Math.round(hash2(i, 3, 9) * W + Math.sin(frame * 0.04 + i) * 6);
    const my = Math.round(80 + hash2(i, 7, 9) * 190 - ((frame * 0.2 + i * 9) % 24));
    if (Math.sin(frame * 0.1 + i) > 0.2) buf.pset(mx, my, pal.accentCore);
  }
}

/**
 * 2. Retro 16-Bit JRPG Battle Arena (volcanic horizon, perspective tiled battle floor, embers)
 */
function drawJrpgBattleArena(
  buf: PixelBuf,
  pal: PixelPalette,
  frame: number,
  intensity: number
): void {
  const W = buf.w;
  const H = buf.h;
  const horizonY = 196;

  // Dramatic volcanic / boss sky with pulsing glow bands
  const skyRamp = [pal.skyTop, pal.skyMid, pal.skyLow, pal.skyGlow];
  for (let y = 0; y < horizonY; y++) {
    const v = clamp(y / horizonY + Math.sin(frame * 0.06) * 0.04);
    for (let x = 0; x < W; x++) {
      buf.pset(x, y, skyRamp[band(v, skyRamp.length, x, y, 0.3)]);
    }
  }

  // UPPER BAND: Dramatic citadel archways / volcanic ash clouds
  for (let c = 0; c < 4; c++) {
    const cx = ((c * 74 + Math.round(frame * 0.25)) % (W + 60)) - 30;
    const cy = 22 + (c % 2) * 18;
    buf.ellipse(cx, cy, 28, 7, pal.ink, 0.65);
    buf.ellipse(cx + 8, cy - 2, 18, 5, pal.wallDark, 0.55);
  }

  // Jagged distant obsidian cliffs & boss citadel pillars
  for (let x = 0; x < W; x += 2) {
    const ridge = Math.round(
      26 + Math.sin(x * 0.045) * 14 + Math.cos(x * 0.11 + 1) * 9
    );
    buf.rect(x, horizonY - ridge, 2, ridge, pal.ink);
    if (x % 38 === 0) {
      buf.rect(x, horizonY - ridge - 24, 10, ridge + 24, pal.shadow);
      buf.rect(x + 4, horizonY - ridge - 18, 2, 12, pal.dangerBright);
    }
  }

  // Perspective checkered JRPG arena stone floor (muted contrast so HUD/hero stay crisp)
  const floorH = H - horizonY;
  const tileA = mixCol(pal.wallDark, pal.wallMid, 0.45);
  const tileB = pal.wallDark;
  for (let y = horizonY; y < H; y++) {
    const u = (y - horizonY) / floorH;
    const depth = Math.pow(u, 0.72);
    const tileRow = Math.floor(depth * 10);
    const rowDark = y % 2 === 0 && u < 0.06;
    for (let x = 0; x < W; x++) {
      const perspX = (x - W / 2) / (0.28 + depth * 1.15);
      const tileCol = Math.floor(perspX / 22);
      const checker = (tileRow + tileCol) & 1;
      let c = checker ? tileA : tileB;
      if (rowDark) c = pal.void;
      else if (Math.abs(perspX % 22) < 1) c = pal.ink;
      buf.pset(x, y, c);
    }
  }
  buf.rect(0, horizonY - 1, W, 2, pal.dangerBright);
  buf.rectDither(0, horizonY + 1, W, 8, pal.dangerDark, 0.55);

  // Arena spotlight cones under boss and hero
  buf.ellipse(152, 246, 56, 13, pal.dangerDark, 0.65);
  buf.ellipse(152, 246, 38, 8, pal.dangerMid, 0.45);
  buf.ellipse(64, 274, 26, 7, pal.cyanDeep, 0.7);

  // Rising volcanic ember sparks across the arena
  const emberCount = Math.round(18 + intensity * 18);
  for (let i = 0; i < emberCount; i++) {
    const ex = Math.round(
      (((hash2(i, 5, 11) * W + Math.sin(frame * 0.08 + i * 2) * 10) % W) + W) % W
    );
    const ey = Math.round(
      H - ((frame * (1.2 + hash2(i, 9, 11) * 1.4) + hash2(i, 2, 11) * H) % H)
    );
    buf.pset(ex, ey, i % 3 === 0 ? pal.accentCore : pal.accentMid);
    if (i % 5 === 0) buf.pset(ex, ey + 1, pal.dangerBright);
  }

  emitFirePlume(buf, 22, 198, frame, [pal.dangerDark, pal.dangerMid, pal.accentBright, pal.accentCore], {
    count: 10,
    width: 8,
    height: 18,
    seed: 12,
  });
  emitFirePlume(buf, W - 22, 198, frame + 7, [pal.dangerDark, pal.dangerMid, pal.accentBright, pal.accentCore], {
    count: 10,
    width: 8,
    height: 18,
    seed: 24,
  });
}

/**
 * 3. Retro 90s/Y2K Pixel Desktop OS & Memory Cutaway (3-Band Chrome + Rich Taskbar/Dock)
 */
function drawRetroOsDesktop(buf: PixelBuf, pal: PixelPalette, frame: number): void {
  const W = buf.w;
  const H = buf.h;

  // Classic low-contrast teal/navy dithered desktop wallpaper with PCB micro-grid
  const gridCol = mixCol(pal.skyTop, pal.wallDark, 0.65);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const grid = x % 16 === 0 || y % 16 === 0;
      const base = bayer(x, y) < 0.25 ? pal.skyMid : pal.skyTop;
      buf.pset(x, y, grid ? gridCol : base);
    }
  }

  // Animated memory bus traces + traveling data packets
  for (let i = 0; i < 6; i++) {
    const lx = 26 + i * 44;
    buf.rect(lx, 18, 1, H - 72, pal.cyanDeep);
    // Horizontal circuit tap node
    const nodeY = 48 + ((i * 53) % 280);
    buf.rect(lx - 2, nodeY, 5, 3, pal.cyanDeep);
    buf.pset(lx, nodeY + 1, pal.cyanMid);
    const pulseY = 18 + (((frame * 3 + i * 67) % (H - 92)) + (H - 92)) % (H - 92);
    buf.rect(lx, pulseY, 1, 10, pal.cyanBright);
  }

  // UPPER BAND (0-18%, y: 0..64): Retro OS Top Menu Bar + Desktop Shortcuts Chrome
  buf.rect(0, 0, W, 16, pal.shadow);
  buf.rect(0, 16, W, 1, pal.cyanMid);
  buf.rect(0, 17, W, 1, pal.void);
  // OS logo pip + menu title + live blinking status clock
  buf.rect(6, 4, 8, 8, pal.cyanBright);
  buf.rect(8, 6, 4, 4, pal.void);
  drawBitmapText(buf, 18, 5, 'HUMAN_OS v2.4', pal.textMain, { shadowColor: pal.void });
  const blinkColon = Math.floor(frame / 15) % 2 === 0 ? ':' : ' ';
  drawBitmapText(buf, W - 8, 5, `02${blinkColon}14`, pal.accentBright, {
    align: 'right',
    shadowColor: pal.void,
  });

  // Top desktop shortcut row (neatly tucked in y=22..56 above SAFE_ZONE_270.y0=68)
  const shortcuts = [
    { x: 16, label: 'MEM', accent: pal.dangerBright },
    { x: 60, label: 'TABS', accent: pal.accentBright },
    { x: 104, label: 'LOG', accent: pal.cyanBright },
    { x: 148, label: 'SLEEP', accent: pal.outfitLight },
  ];
  shortcuts.forEach((sc, idx) => {
    const sy = 24;
    buf.rect(sc.x, sy, 16, 13, pal.panelBg);
    buf.rectOutline(sc.x, sy, 16, 13, pal.cyanMid);
    buf.rect(sc.x + 2, sy + 2, 12, 3, sc.accent);
    buf.rect(sc.x + 3, sy + 7, 8, 1, pal.textMuted);
    buf.rect(sc.x + 3, sy + 9, 6, 1, pal.textMuted);
    drawBitmapText(buf, sc.x + 8, sy + 16, sc.label, pal.textMuted, {
      align: 'center',
      shadowColor: pal.void,
    });
    if (idx === 0 && Math.floor(frame / 12) % 2 === 0) {
      buf.rect(sc.x + 12, sy - 2, 5, 5, pal.dangerBright);
    }
  });

  // LOWER FOREGROUND BAND (y: 382..480): Ambient Kernel Activity Monitor + Retro OS Dock/Taskbar
  const dockY = 386;
  buf.rect(14, dockY, 214, 52, pal.panelBg);
  buf.rectOutline(14, dockY, 214, 52, pal.cyanDeep);
  buf.rect(15, dockY + 1, 212, 10, pal.ink);
  drawBitmapText(buf, 20, dockY + 3, 'KERNEL_BUS // BG_THREADS: 47', pal.cyanMid);
  // Animated mini bar-graph of background threads filling lower band cleanly
  for (let b = 0; b < 24; b++) {
    const bh = 6 + Math.round(Math.abs(Math.sin(frame * 0.08 + b * 0.7)) * 22);
    const bx = 20 + b * 8;
    const colBar = bh > 22 ? pal.dangerMid : bh > 14 ? pal.accentMid : pal.cyanMid;
    buf.rect(bx, dockY + 46 - bh, 5, bh, colBar);
    buf.rect(bx, dockY + 46 - bh, 5, 2, pal.textMain);
  }

  // Bottom OS taskbar (y: H - 28..H)
  buf.rect(0, H - 28, W, 28, pal.shadow);
  buf.rect(0, H - 28, W, 2, pal.panelHighlight);
  // 3D beveled START button
  buf.rect(6, H - 22, 44, 16, pal.cyanDeep);
  buf.rectOutline(6, H - 22, 44, 16, pal.cyanBright);
  drawBitmapText(buf, 28, H - 17, 'START', pal.textWhite, { align: 'center', shadowColor: pal.void });
  // Docked window tabs
  buf.rect(56, H - 22, 58, 16, pal.panelBg);
  buf.rectOutline(56, H - 22, 58, 16, pal.dangerMid);
  drawBitmapText(buf, 62, H - 17, 'RAM 99%', pal.dangerLight);
  buf.rect(118, H - 22, 62, 16, pal.panelBg);
  buf.rectOutline(118, H - 22, 62, 16, pal.cyanMid);
  drawBitmapText(buf, 124, H - 17, 'LOOPS.SYS', pal.textMuted);
  // System tray LED cluster
  buf.rect(W - 44, H - 22, 38, 16, pal.ink);
  buf.rectOutline(W - 44, H - 22, 38, 16, pal.wallTrim);
  buf.rect(W - 38, H - 17, 5, 5, Math.floor(frame / 8) % 2 === 0 ? pal.dangerBright : pal.dangerDark);
  buf.rect(W - 29, H - 17, 5, 5, pal.cyanBright);
  buf.rect(W - 20, H - 17, 5, 5, pal.successBright);
}

/**
 * 4. Misty Side-Scrolling Mountain Path (Indie Pixel Pines + 3-Band Sky/Ridge/Meadow Depth)
 */
function drawMistyMountainPath(
  buf: PixelBuf,
  pal: PixelPalette,
  frame: number,
  scroll: number
): void {
  const W = buf.w;
  const H = buf.h;
  const groundY = 276;

  // Dawn gradient sky
  const skyRamp = [pal.skyTop, pal.skyMid, pal.skyLow, pal.skyGlow];
  for (let y = 0; y < groundY; y++) {
    const v = clamp(y / groundY);
    for (let x = 0; x < W; x++) {
      buf.pset(x, y, skyRamp[band(v, skyRamp.length, x, y, 0.32)]);
    }
  }

  // UPPER BAND (0-18%): Fading morning stars + warm-rimmed drifting dawn clouds + distant birds
  for (let s = 0; s < 18; s++) {
    const sx = Math.floor(hash2(s, 1, 77) * W);
    const sy = 4 + Math.floor(hash2(s, 3, 77) * 54);
    const twinkle = Math.sin(frame * 0.1 + s * 1.7) > -0.1;
    if (twinkle) buf.pset(sx, sy, s % 3 === 0 ? pal.accentCore : pal.textMain);
  }
  const cloudMid = mixCol(pal.skyMid, pal.skyGlow, 0.45);
  for (let c = 0; c < 4; c++) {
    const cx = (((c * 84 + Math.round(frame * 0.18 + scroll * 0.08)) % (W + 70)) + (W + 70)) % (W + 70) - 35;
    const cy = 22 + (c % 3) * 16;
    buf.ellipse(cx, cy, 24, 6, cloudMid, 0.9);
    buf.ellipse(cx + 12, cy - 3, 15, 5, pal.skyGlow, 0.85);
    buf.rect(cx - 16, cy + 4, 34, 2, pal.skyMid);
  }
  // Tiny animated V-birds drifting in dawn sky
  for (let b = 0; b < 3; b++) {
    const bx = (((b * 42 + Math.round(frame * 0.45)) % (W + 20)) + (W + 20)) % (W + 20) - 10;
    const by = 46 + b * 7 + Math.round(Math.sin(frame * 0.15 + b) * 2);
    const flap = Math.floor((frame + b * 4) / 6) % 2 === 0 ? -1 : 1;
    buf.pset(bx - 2, by + flap, pal.ink);
    buf.pset(bx - 1, by, pal.ink);
    buf.pset(bx, by + 1, pal.ink);
    buf.pset(bx + 1, by, pal.ink);
    buf.pset(bx + 2, by + flap, pal.ink);
  }

  // Rising warm dawn sun (placed cleanly below top HUD bar)
  buf.circle(135, 166, 36, pal.accentBright, 0.3);
  buf.circle(135, 166, 21, pal.accentCore, 1);
  buf.circle(135, 166, 15, pal.textWhite, 0.55);

  // Far parallax mountain range (0.2x scroll) with sunlit warm rim slopes
  const p1 = Math.round(frame * 0.12 + scroll * 0.2);
  const farShade = pal.wallLight;
  const farRim = mixCol(pal.wallLight, pal.accentBright, 0.45);
  for (let x = 0; x < W; x++) {
    const mh = Math.round(52 + Math.sin((x + p1) * 0.032) * 26 + Math.cos((x + p1) * 0.07) * 12);
    const nextMh = Math.round(52 + Math.sin((x + 1 + p1) * 0.032) * 26 + Math.cos((x + 1 + p1) * 0.07) * 12);
    const topY = groundY - mh - 34;
    buf.rect(x, topY, 1, mh + 34, farShade);
    if (nextMh < mh) {
      buf.rect(x, topY, 1, 3, farRim);
    }
  }

  // Mid parallax forested ridge (0.45x scroll)
  const p2 = Math.round(frame * 0.25 + scroll * 0.45);
  for (let x = 0; x < W; x++) {
    const mh = Math.round(30 + Math.sin((x + p2) * 0.055 + 2) * 15);
    buf.rect(x, groundY - mh - 10, 1, mh + 10, pal.wallMid);
  }

  // Layered Indie Pixel Pine Trees (NO primitive raw triangles!)
  const treeDefs = [
    { off: 12, h: 36, yOff: 4 },
    { off: 44, h: 28, yOff: 8 },
    { off: 82, h: 42, yOff: 2 },
    { off: 124, h: 30, yOff: 7 },
    { off: 162, h: 38, yOff: 3 },
    { off: 204, h: 32, yOff: 6 },
    { off: 244, h: 40, yOff: 2 },
    { off: 282, h: 30, yOff: 8 },
  ];
  const spanT = W + 64;
  for (const td of treeDefs) {
    const tx = (((td.off - Math.round(frame * 0.35 + scroll * 0.55)) % spanT) + spanT) % spanT - 32;
    drawIndiePixelPine(buf, tx, groundY - td.yOff, td.h, pal, tx < 135 ? 1 : -1);
  }

  // Soft muted warm-tinted mist veil (low contrast so foreground props & labels stay crisp!)
  const mistCol = mixCol(pal.skyLow, pal.accentBright, 0.35);
  for (let y = groundY - 26; y < groundY; y++) {
    const mistDens = clamp(((y - (groundY - 26)) / 26) * 0.26);
    for (let x = 0; x < W; x++) {
      const n = fbm((x + frame * 0.4) * 0.04, y * 0.08, 2, 5);
      if (bayer(x, y) < mistDens * n * 1.2) buf.pset(x, y, mistCol);
    }
  }

  // Sunlit mountain trail (y: 276..304)
  buf.rect(0, groundY - 2, W, 3, pal.successMid);
  buf.rect(0, groundY + 1, W, 5, pal.woodHighlight);
  buf.rect(0, groundY + 6, W, 16, pal.woodLight);
  buf.rect(0, groundY + 22, W, 4, pal.woodMid);
  // Stepped trail stones & pebbles
  for (let s = 0; s < 12; s++) {
    const sx = (((s * 28 - Math.round(frame * 0.8 + scroll)) % (W + 24)) + (W + 24)) % (W + 24) - 12;
    buf.rect(sx, groundY + 9 + (s % 2) * 4, 9, 3, pal.panelHighlight);
    buf.rect(sx + 1, groundY + 12 + (s % 2) * 4, 7, 1, pal.woodMid);
  }
  // Wooden trail signpost on far right edge
  const postX = (((236 - Math.round(frame * 0.8 + scroll)) % (W + 60)) + (W + 60)) % (W + 60) - 20;
  buf.rect(postX, groundY - 22, 4, 24, pal.woodDark);
  buf.rect(postX + 1, groundY - 22, 2, 24, pal.woodMid);
  buf.rect(postX - 8, groundY - 19, 20, 6, pal.woodHighlight);
  buf.rectOutline(postX - 8, groundY - 19, 20, 6, pal.void);

  // LOWER FOREGROUND BAND (y: 302..480): Layered grassy meadow embankment, wildflowers, rocks & silhouetted reeds!
  const meadowRamp = [pal.successDark, pal.woodMid, pal.woodDark, pal.ink, pal.void];
  for (let y = groundY + 26; y < H; y++) {
    const u = (y - (groundY + 26)) / (H - (groundY + 26));
    const idx = band(clamp(u), meadowRamp.length, 0, y, 0.35);
    for (let x = 0; x < W; x++) {
      const wave = Math.sin((x + scroll * 1.1) * 0.045) * 0.08;
      const cIdx = band(clamp(u + wave), meadowRamp.length, x, y, 0.34);
      buf.pset(x, y, meadowRamp[cIdx]);
    }
    void idx;
  }

  // Rolling grassy hillock ridges & wildflowers in mid-lower band (y: 304..390)
  for (let i = 0; i < 24; i++) {
    const fx = (((Math.floor(hash2(i, 2, 31) * (W + 40)) - Math.round(frame * 0.9 + scroll * 1.1)) % (W + 40)) + (W + 40)) % (W + 40) - 20;
    const fy = groundY + 32 + Math.floor(hash2(i, 7, 31) * 78);
    // Tiny grass tuft
    buf.line(fx, fy, fx - 2, fy - 4, pal.successMid);
    buf.line(fx, fy, fx + 2, fy - 3, pal.successBright);
    if (i % 3 === 0) {
      buf.rect(fx - 1, fy - 5, 2, 2, i % 6 === 0 ? pal.accentCore : pal.accentBright);
    }
  }

  // Silhouetted Foreground Boulders & Tall Swaying Grass Blades (y: 392..480 — rich depth!)
  const fgScroll = Math.round(frame * 1.2 + scroll * 1.4);
  // Left & right foreground mossy boulders
  const drawBoulder = (bx: number, by: number, rx: number, ry: number) => {
    buf.ellipse(bx, by, rx, ry, pal.void, 1);
    buf.ellipse(bx - 2, by - 2, rx - 3, ry - 3, pal.ink, 1);
    buf.ellipse(bx - 4, by - Math.round(ry * 0.45), Math.round(rx * 0.65), Math.max(3, Math.round(ry * 0.35)), pal.successDark, 1);
    buf.rect(bx - Math.round(rx * 0.5), by - Math.round(ry * 0.7), Math.round(rx * 0.6), 2, pal.successMid);
  };
  drawBoulder(26, 444, 34, 24);
  drawBoulder(244, 438, 38, 28);
  drawBoulder(136, 466, 44, 20);

  // Foreground tall parallax grass blades & fern fronds across bottom edge
  for (let g = 0; g < 44; g++) {
    const gx = (((g * 8 - (fgScroll % 8) + W) % W));
    const sway = Math.round(Math.sin(frame * 0.08 + g * 0.7) * 2);
    const gh = 18 + Math.floor(hash2(g, 5, 88) * 32);
    const baseY2 = H - 1;
    const colBlade = g % 3 === 0 ? pal.ink : g % 2 === 0 ? pal.void : pal.successDark;
    buf.line(gx, baseY2, gx + sway, baseY2 - gh, colBlade);
    buf.line(gx + 1, baseY2, gx + 1 + sway, baseY2 - Math.round(gh * 0.8), colBlade);
  }
}

/**
 * 5. Top-Down Multi-Room Floorplan
 */
function drawTopdownFloorplan(buf: PixelBuf, pal: PixelPalette, frame: number): void {
  const W = buf.w;
  const H = buf.h;
  buf.clear(pal.void);
  const drawRoom = (x: number, y: number, w: number, h: number, rugCol: number) => {
    buf.rect(x, y, w, h, pal.woodDark);
    for (let ty = y; ty < y + h; ty += 12) {
      for (let tx = x; tx < x + w; tx += 12) {
        if (((tx + ty) / 12) % 2 === 0) buf.rect(tx, ty, 12, 12, pal.woodMid);
      }
    }
    buf.rectOutline(x - 3, y - 3, w + 6, h + 6, pal.wallTrim);
    buf.rect(x + 18, y + 18, w - 36, h - 36, rugCol);
    buf.rectOutline(x + 20, y + 20, w - 40, h - 40, pal.accentMid);
  };
  drawRoom(22, 74, 200, 120, pal.wallDark);
  drawRoom(22, 212, 200, 146, pal.shadow);
  buf.rect(104, 192, 36, 24, pal.woodLight);
  const pulse = Math.floor(frame / 12) % 2 === 0;
  buf.rect(106, 202, 32, 2, pulse ? pal.accentBright : pal.accentMid);
  void W;
  void H;
}

/**
 * 6. Side-View Zen Steamy Spa Sanctuary (Coherent Side-View Perspective — ZERO Flat Checkerboard!)
 * Upper Band: Cedar beams + skylight + hanging vines
 * Midground: Muted low-contrast glazed sage tiles + frosted spa window + wooden towel shelf & candle
 * Lower Foreground: Perspective teak floor slats + woven bath mat + wooden hinoki bucket & bench
 */
function drawSteamyBathroom(buf: PixelBuf, pal: PixelPalette, frame: number): void {
  const W = buf.w;
  const H = buf.h;
  const ceilingH = 44;
  const floorY = 288;

  // MIDGROUND WALL: Soft, muted low-contrast glazed ceramic tiles (prevents visual noise behind UI!)
  const tileBase = pal.wallDark;
  const tileAlt = mixCol(pal.wallDark, pal.wallMid, 0.35);
  const groutCol = mixCol(pal.shadow, pal.wallDark, 0.55);
  for (let y = ceilingH; y < floorY; y++) {
    for (let x = 0; x < W; x++) {
      // Brick-offset subway spa tiles (wider 20x10 horizontal tiles, very subtle contrast)
      const row = Math.floor((y - ceilingH) / 10);
      const xOff = (row & 1) * 10;
      const isGrout = (y - ceilingH) % 10 === 0 || (x + xOff) % 20 === 0;
      const shade = ((row + Math.floor((x + xOff) / 20)) & 1) === 0 ? tileBase : tileAlt;
      buf.pset(x, y, isGrout ? groutCol : shade);
    }
  }

  // Horizontal cedar wainscot paneling along lower wall (y: 236..floorY)
  buf.rect(0, 234, W, 4, pal.woodHighlight);
  buf.rect(0, 238, W, floorY - 238, pal.woodMid);
  for (let x = 0; x < W; x += 14) {
    buf.rect(x, 238, 1, floorY - 238, pal.woodDark);
  }
  buf.rect(0, floorY - 4, W, 4, pal.woodDark);

  // Frosted Arched Spa Window (left-center wall, muted glow so notebook & text pop cleanly)
  const wx = 18;
  const wy = 96;
  const ww = 66;
  const wh = 104;
  buf.rect(wx - 3, wy - 3, ww + 6, wh + 6, pal.woodDark);
  buf.rectOutline(wx - 3, wy - 3, ww + 6, wh + 6, pal.woodMid);
  for (let y = wy; y < wy + wh; y++) {
    const v = (y - wy) / wh;
    const c = v < 0.4 ? pal.skyMid : v < 0.8 ? pal.wallLight : pal.wallMid;
    buf.rect(wx, y, ww, 1, c);
  }
  // Soft bamboo silhouette behind frosted glass
  buf.rect(wx + 16, wy + 12, 3, wh - 12, pal.wallDark);
  buf.rect(wx + 42, wy + 24, 3, wh - 24, pal.wallDark);
  buf.rect(wx + 19, wy + 34, 8, 2, pal.wallDark);
  buf.rect(wx + 34, wy + 48, 8, 2, pal.wallDark);
  // Wooden shoji mullions
  buf.rect(wx + 22, wy, 2, wh, pal.woodMid);
  buf.rect(wx + 44, wy, 2, wh, pal.woodMid);
  buf.rect(wx, wy + 34, ww, 2, pal.woodMid);
  buf.rect(wx, wy + 68, ww, 2, pal.woodMid);

  // Wall shelf with rolled spa towels & warm flickering candle (right wall)
  const sx = 186;
  const sy = 152;
  buf.rect(sx, sy, 62, 5, pal.woodLight);
  buf.rect(sx, sy + 5, 62, 2, pal.woodDark);
  // Rolled cream towels
  buf.rect(sx + 6, sy - 10, 16, 10, pal.textMuted);
  buf.rect(sx + 8, sy - 9, 12, 8, pal.textMain);
  buf.rect(sx + 24, sy - 8, 14, 8, pal.cyanMid);
  buf.rect(sx + 26, sy - 7, 10, 6, pal.cyanBright);
  // Warm pixel aromatherapy candle
  buf.rect(sx + 44, sy - 11, 8, 11, pal.accentDeep);
  buf.rect(sx + 45, sy - 10, 6, 9, pal.textWhite);
  const flicker = (Math.floor(frame / 4) % 2) === 0 ? 0 : 1;
  buf.rect(sx + 47, sy - 15 - flicker, 2, 4, pal.accentBright);
  buf.pset(sx + 48, sy - 14 - flicker, pal.accentCore);
  buf.circle(sx + 48, sy - 14, 14, pal.accentBright, 0.16);

  // UPPER BAND (0-18%, y: 0..44): Cedar wood ceiling beams, skylight light shafts & hanging ivy!
  buf.rect(0, 0, W, ceilingH, pal.woodDark);
  for (let bx = 0; bx < W; bx += 38) {
    buf.rect(bx, 0, 10, ceilingH, pal.ink);
    buf.rect(bx + 10, 0, 2, ceilingH, pal.woodMid);
  }
  buf.rect(0, ceilingH - 4, W, 4, pal.woodMid);
  buf.rect(0, ceilingH - 1, W, 1, pal.woodHighlight);
  // Recessed warm spa skylight strips in ceiling
  buf.rect(48, 10, 56, 14, pal.skyLow);
  buf.rect(144, 10, 56, 14, pal.skyLow);
  buf.lightCone(76, 24, 24, 96, 160, 54, pal.skyGlow, 0.1);
  buf.lightCone(172, 24, 24, 154, 160, 54, pal.skyGlow, 0.1);
  // Hanging eucalyptus/ivy vines draping gracefully from ceiling beams
  drawHangingVine(buf, 14, 38, 42, pal, frame, 1);
  drawHangingVine(buf, 28, 40, 28, pal, frame, 2);
  drawHangingVine(buf, 236, 38, 48, pal, frame, 3);
  drawHangingVine(buf, 252, 40, 34, pal, frame, 4);

  // LOWER FOREGROUND BAND (y: 288..480): Coherent Side-View Teak Slatted Floorboards + Woven Bath Mat + Hinoki Bucket!
  for (let y = floorY; y < H; y++) {
    const u = (y - floorY) / (H - floorY);
    const colFloor = u < 0.35 ? pal.woodMid : u < 0.72 ? pal.woodDark : pal.ink;
    buf.rect(0, y, W, 1, colFloor);
  }
  // Perspective-spaced teak plank seams
  const plankYs = [296, 306, 318, 332, 348, 366, 386, 408, 434, 462];
  plankYs.forEach((py, idx) => {
    buf.rect(0, py, W, 1, pal.void);
    buf.rect(0, py + 1, W, 1, mixCol(pal.woodMid, pal.woodHighlight, 0.25));
    const offset = (idx * 37) % 64;
    for (let px = offset; px < W; px += 64) {
      buf.rect(px, py, 1, 16, pal.void);
    }
  });

  // Woven ribbed spa bath mat in midground floor (y: 300..356)
  buf.rect(24, 302, 196, 48, pal.shadow);
  buf.rectOutline(24, 302, 196, 48, pal.void);
  buf.rect(28, 306, 188, 40, pal.wallDark);
  for (let mx = 34; mx < 210; mx += 8) {
    buf.rect(mx, 308, 4, 36, pal.wallMid);
  }
  // Tassel fringe along left/right edges of mat
  for (let my = 304; my < 348; my += 4) {
    buf.rect(20, my, 4, 2, pal.textMuted);
    buf.rect(220, my, 4, 2, pal.textMuted);
  }

  // Foreground wooden hinoki spa bucket & bamboo stool in lower bleed (y: 392..468)
  buf.ellipse(46, 446, 22, 6, pal.void, 0.6);
  buf.rect(28, 412, 36, 32, pal.woodLight);
  buf.rect(28, 412, 8, 32, pal.woodMid);
  buf.rect(56, 412, 8, 32, pal.woodHighlight);
  buf.rectOutline(28, 412, 36, 32, pal.void);
  buf.rect(27, 420, 38, 3, pal.accentDeep); // brass hoop 1
  buf.rect(27, 434, 38, 3, pal.accentDeep); // brass hoop 2
  buf.ellipse(46, 412, 18, 4, pal.cyanMid, 1);

  // Foreground right potted Zen bamboo & dark rim framing
  buf.ellipse(226, 452, 24, 7, pal.void, 0.6);
  buf.rect(208, 418, 36, 34, pal.panelBg);
  buf.rectOutline(208, 418, 36, 34, pal.void);
  buf.rect(210, 420, 32, 4, pal.wallTrim);
  buf.rect(218, 388, 4, 30, pal.successMid);
  buf.rect(228, 396, 4, 22, pal.successDark);
  buf.rect(212, 392, 6, 3, pal.successBright);
  buf.rect(232, 400, 7, 3, pal.successMid);

  // Subtle translucent rising steam wisps (gentle low-density so text & CPU label stay 100% legible!)
  const steamCol = mixCol(pal.wallLight, pal.textMain, 0.45);
  for (let i = 0; i < 16; i++) {
    const sx2 = Math.round(hash2(i, 4, 19) * W + Math.sin(frame * 0.04 + i) * 6);
    const sy2 = Math.round(H - ((frame * 0.9 + hash2(i, 8, 19) * H) % (H - 50)));
    buf.ellipse(sx2, sy2, 10, 4, steamCol, 0.22);
  }
}

/**
 * 7. Subway / Neon Rain City Street
 */
function drawSubwayRainStreet(buf: PixelBuf, pal: PixelPalette, frame: number, scroll: number): void {
  const W = buf.w;
  const H = buf.h;
  const streetY = 286;
  buf.rect(0, 0, W, streetY, pal.skyTop);
  for (let b = 0; b < 7; b++) {
    const bx = (((b * 46 - Math.round(scroll * 0.4)) % (W + 46)) + (W + 46)) % (W + 46) - 24;
    const bh = 110 + (b % 3) * 34;
    buf.rect(bx, streetY - bh, 40, bh, pal.wallDark);
    const signCol = b % 2 === 0 ? pal.accentBright : pal.cyanBright;
    buf.rect(bx + 6, streetY - 64, 28, 12, signCol);
    buf.rectOutline(bx + 6, streetY - 64, 28, 12, pal.void);
  }
  buf.rect(0, streetY, W, H - streetY, pal.ink);
  for (let y = streetY + 14; y < H; y += 18) {
    buf.rect(0, y, W, 1, pal.shadow);
  }
  for (let i = 0; i < 40; i++) {
    const rx = (Math.floor(hash2(i, 1, 5) * W) - frame * 1 + W * 10) % W;
    const ry = (Math.floor(hash2(i, 4, 5) * H) + frame * 5) % H;
    buf.line(rx, ry, rx - 2, ry + 6, pal.cyanCore);
  }
}

/**
 * 8. Brain Control Room (3-Band Industrial Neural Server Room: Overhead Conduits + Racks + Perspective Catwalk Floor)
 */
function drawBrainControlRoom(
  buf: PixelBuf,
  pal: PixelPalette,
  frame: number,
  intensity: number
): void {
  const W = buf.w;
  const H = buf.h;
  const floorY = 240;

  // Deep atmospheric backdrop gradient
  for (let y = 0; y < floorY; y++) {
    const c = y < 56 ? pal.void : y < 140 ? pal.skyTop : pal.ink;
    buf.rect(0, y, W, 1, c);
  }

  // UPPER BAND (0-18%, y: 0..56): Ceiling steel girder truss + overhead bundled cable conduits + status vents
  buf.rect(0, 0, W, 20, pal.ink);
  buf.rect(0, 20, W, 3, pal.wallMid);
  buf.rect(0, 23, W, 1, pal.void);
  // Diagonal girder truss struts
  for (let gx = 0; gx < W; gx += 24) {
    buf.line(gx, 2, gx + 12, 18, pal.shadow);
    buf.line(gx + 12, 18, gx + 24, 2, pal.shadow);
    buf.rect(gx + 10, 6, 4, 3, gx % 48 === 0 ? pal.cyanMid : pal.accentDeep);
  }
  // Sweeping hanging server cable bundles from ceiling down into racks
  for (let c = 0; c < 4; c++) {
    const x0 = 24 + c * 68;
    const x1 = x0 + 56;
    for (let s = 0; s <= 16; s++) {
      const u = s / 16;
      const cx = Math.round(x0 + (x1 - x0) * u);
      const cy = Math.round(23 + Math.sin(u * Math.PI) * (16 + (c % 2) * 8));
      buf.rect(cx, cy, 2, 2, pal.shadow);
      if (s % 4 === 0) buf.pset(cx, cy, c % 2 === 0 ? pal.cyanDeep : pal.dangerDark);
    }
  }
  // Subtle pulsing ceiling conduit pipes
  buf.rect(0, 38, W, 3, pal.wallDark);
  buf.rect(0, 44, W, 2, pal.shadow);
  const pulseX = (frame * 4) % W;
  buf.rect(pulseX, 39, 14, 1, pal.cyanBright);

  // MIDGROUND (y: 50..floorY): Detailed Neural Server Wall Racks (muted border contrast so focal props pop!)
  for (let rx = 10; rx < W - 10; rx += 52) {
    buf.rect(rx, 50, 46, floorY - 50, pal.wallDark);
    buf.rectOutline(rx, 50, 46, floorY - 50, pal.shadow);
    buf.rect(rx + 2, 52, 42, 6, pal.ink);
    // Vent louvers at top of rack
    for (let vx = rx + 6; vx < rx + 38; vx += 6) {
      buf.rect(vx, 54, 4, 2, pal.wallMid);
    }
    for (let ly = 64; ly < floorY - 12; ly += 13) {
      // Recessed server blade slot
      buf.rect(rx + 4, ly - 1, 38, 9, pal.ink);
      const lit = hash2(rx, ly, Math.floor(frame / 8)) < 0.32 + intensity * 0.35;
      buf.rect(rx + 7, ly + 2, 5, 3, lit ? pal.cyanBright : pal.shadow);
      buf.rect(rx + 15, ly + 2, 5, 3, lit && intensity > 0.7 ? pal.dangerBright : pal.accentDeep);
      // Tiny horizontal drive bay bars
      buf.rect(rx + 24, ly + 2, 14, 1, pal.wallMid);
      buf.rect(rx + 24, ly + 5, 10, 1, pal.shadow);
    }
  }

  // LOWER FOREGROUND BAND (y: 240..480): Perspective Gridded Control-Room Floor + Power Conduits + Foreground Console Edge!
  const floorH = H - floorY;
  const tileDark = pal.ink;
  const tileMid = pal.shadow;
  for (let y = floorY; y < H; y++) {
    const u = (y - floorY) / floorH;
    const depth = Math.pow(u, 0.78);
    const row = Math.floor(depth * 9);
    const isRowSeam = Math.abs((depth * 9) - row) < 0.08;
    for (let x = 0; x < W; x++) {
      const px = (x - W / 2) / (0.36 + depth * 1.1);
      const colIdx = Math.floor(px / 28);
      const isColSeam = Math.abs(((px % 28) + 28) % 28) < 1.3;
      const checker = (row + colIdx) & 1;
      let c = checker ? tileMid : tileDark;
      if (isRowSeam || isColSeam) c = pal.void;
      buf.pset(x, y, c);
    }
  }

  // Glowing floor power strip at server base + dual floor energy conduits running to foreground
  buf.rect(0, floorY, W, 3, pal.cyanBright);
  buf.rectDither(0, floorY + 3, W, 7, pal.cyanDeep, 0.55);
  // Perspective floor cables radiating forward from server racks
  buf.line(82, floorY + 3, 28, H - 54, pal.void);
  buf.line(83, floorY + 3, 29, H - 54, pal.cyanMid);
  buf.line(188, floorY + 3, 242, H - 54, pal.void);
  buf.line(187, floorY + 3, 241, H - 54, pal.dangerMid);
  // Animated pulse packet traveling down floor cables
  const cableU = (frame % 36) / 36;
  buf.rect(Math.round(83 + (29 - 83) * cableU), Math.round(floorY + 3 + (H - 54 - floorY) * cableU), 3, 3, pal.cyanCore);
  buf.rect(Math.round(187 + (241 - 187) * cableU), Math.round(floorY + 3 + (H - 54 - floorY) * cableU), 3, 3, pal.accentCore);

  // Foreground silhouetted neural operator console & coiled cables (y: 416..480, bottom safe bleed)
  buf.rect(0, 424, W, H - 424, pal.void);
  buf.rect(0, 422, W, 3, pal.wallMid);
  buf.rect(0, 425, W, 14, pal.ink);
  // Console angled control panels & dim blinking LEDs
  for (let kx = 12; kx < W - 12; kx += 44) {
    buf.rect(kx, 434, 36, 26, pal.shadow);
    buf.rectOutline(kx, 434, 36, 26, pal.wallDark);
    for (let bx = 0; bx < 4; bx++) {
      const lit = ((Math.floor(frame / 10) + kx + bx) % 5) === 0;
      buf.rect(kx + 4 + bx * 7, 440, 5, 4, lit ? pal.cyanBright : pal.wallDark);
      buf.rect(kx + 4 + bx * 7, 448, 5, 4, lit ? pal.dangerBright : pal.ink);
    }
  }
  // Bottom trim bezel
  buf.rect(0, H - 12, W, 12, pal.void);
  buf.rect(18, H - 8, 234, 2, pal.wallDark);
}
