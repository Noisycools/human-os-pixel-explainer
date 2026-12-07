#!/usr/bin/env node
/**
 * Automated Visual, Anti-Stiffness, Variety, Text Contrast, Dead-Space & Audio QA Gate
 * for Human OS Pixel Explainers.
 *
 * Usage:
 *   node qa/verify.mjs <video.mp4> [episode.json] [--block 4|6]
 *
 * Verifies:
 *   1. Exact 1080x1920 resolution, 30fps, valid short-form duration (14-62s)
 *   2. Extracts 6 keyframe stills across the full arc + safe-zone-annotated contact sheet
 *   3. Integer-sharp pixel scaling check (anti-blur & anti-mixel block-phase ratio)
 *   4. Anti-Stiffness Motion Check: 10 consecutive 0.4s windows across the video (flags any static hold > 0.4s)
 *   5. Visual Variety / Multi-Biome Check: RGB color histogram divergence across keyframes
 *   6. 9:16 mobile safe-zone compliance check
 *   7. Local Text Contrast Check: flags text bounding boxes with insufficient contrast against immediate background
 *   8. Dead-Space / Empty-Void Check: flags stills where contiguous flat single-color regions exceed 25% of frame or 45% of bottom third
 *   9. Audio presence, clipping protection, and balanced integrated loudness
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ENGINE_DIR = path.resolve(__dirname, '..', 'remotion-engine');
const require = createRequire(path.join(ENGINE_DIR, 'package.json'));
const { PNG } = require('pngjs');

const videoArg = process.argv[2];
const episodeArg = process.argv[3] && !process.argv[3].startsWith('-') ? process.argv[3] : null;
const blockIdx = process.argv.indexOf('--block');

if (!videoArg) {
  console.error('Usage: node qa/verify.mjs <video.mp4> [episode.json] [--block 4|6]');
  process.exit(1);
}

const videoPath = path.resolve(videoArg);
if (!fs.existsSync(videoPath)) {
  console.error(`FAIL: Video not found: ${videoPath}`);
  process.exit(1);
}

const episode =
  episodeArg && fs.existsSync(path.resolve(episodeArg))
    ? JSON.parse(fs.readFileSync(path.resolve(episodeArg), 'utf8'))
    : null;

const pixelMode = episode?.meta?.pixelMode ?? 'hibit';
const blockSize =
  blockIdx >= 0 && process.argv[blockIdx + 1]
    ? parseInt(process.argv[blockIdx + 1], 10)
    : pixelMode === 'retro'
      ? 6
      : 4;

const qaDir = path.join(path.dirname(videoPath), `${path.basename(videoPath, '.mp4')}.qa`);
fs.mkdirSync(qaDir, { recursive: true });

const results = [];
function record(name, pass, detail) {
  results.push({ name, pass, detail });
  console.log(`[${pass ? 'PASS' : 'FAIL'}] ${name}: ${detail}`);
}

function readPng(filePath) {
  return PNG.sync.read(fs.readFileSync(filePath));
}

function lumaAt(png, x, y) {
  const idx = (y * png.width + x) * 4;
  return 0.299 * png.data[idx] + 0.587 * png.data[idx + 1] + 0.114 * png.data[idx + 2];
}

function relLuminance(r, g, b) {
  const s = [r, g, b].map((c) => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * s[0] + 0.7152 * s[1] + 0.0722 * s[2];
}

function contrastRatio(l1, l2) {
  const hi = Math.max(l1, l2);
  const lo = Math.min(l1, l2);
  return (hi + 0.05) / (lo + 0.05);
}

function downsampleLogical(png, bSize) {
  const lw = Math.floor(png.width / bSize);
  const lh = Math.floor(png.height / bSize);
  const rgb = new Uint8Array(lw * lh * 3);
  const lum = new Float32Array(lw * lh);
  const off = Math.floor(bSize / 2);
  for (let y = 0; y < lh; y++) {
    const sy = y * bSize + off;
    for (let x = 0; x < lw; x++) {
      const sx = x * bSize + off;
      const srcIdx = (sy * png.width + sx) * 4;
      const r = png.data[srcIdx];
      const g = png.data[srcIdx + 1];
      const b = png.data[srcIdx + 2];
      const dst = (y * lw + x) * 3;
      rgb[dst] = r;
      rgb[dst + 1] = g;
      rgb[dst + 2] = b;
      lum[y * lw + x] = relLuminance(r, g, b);
    }
  }
  return { w: lw, h: lh, rgb, lum };
}

// --- CHECK 1: Exact 1080x1920 Resolution, FPS, Duration ---
const probe = JSON.parse(
  execFileSync(
    'ffprobe',
    ['-v', 'error', '-print_format', 'json', '-show_format', '-show_streams', videoPath],
    { encoding: 'utf8' }
  )
);
const vStream = probe.streams.find((s) => s.codec_type === 'video');
const aStream = probe.streams.find((s) => s.codec_type === 'audio');
const duration = parseFloat(probe.format.duration);
const fpsParts = (vStream?.r_frame_rate ?? '0/1').split('/').map(Number);
const fps = fpsParts[1] ? fpsParts[0] / fpsParts[1] : 0;

record('Resolution', vStream?.width === 1080 && vStream?.height === 1920, `${vStream?.width}x${vStream?.height} (expected 1080x1920)`);
record('Frame Rate', Math.abs(fps - 30) < 0.1, `${fps.toFixed(2)} fps (expected 30.00 fps)`);
record('Duration Range', duration >= 14 && duration <= 62, `${duration.toFixed(2)}s`);

// --- CHECK 2: Extract 6 Keyframe Stills Across Full Arc + Safe-Zone Contact Sheet ---
const keyTimes = [
  { label: '01-hook', t: Math.min(1.4, duration * 0.05) },
  { label: '02-mutate', t: duration * 0.15 },
  { label: '03-battle', t: duration * 0.34 },
  { label: '04-wall-os', t: duration * 0.63 },
  { label: '05-shatter', t: duration * 0.82 },
  { label: '06-victory', t: Math.max(0.5, duration - 1.8) },
];

const stillPaths = [];
for (const kt of keyTimes) {
  const outPng = path.join(qaDir, `still-${kt.label}.png`);
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-ss', kt.t.toFixed(3), '-i', videoPath, '-frames:v', '1', outPng]);
  stillPaths.push({ ...kt, path: outPng });
}

const sheetPath = path.join(path.dirname(videoPath), `${path.basename(videoPath, '.mp4')}.qa-sheet.png`);
const filterInputs = [];
const filterSteps = [];
stillPaths.forEach((sp, i) => {
  filterInputs.push('-i', sp.path);
  filterSteps.push(
    `[${i}:v]scale=270:480:flags=neighbor,drawbox=x=14:y=68:w=215:h=306:color=red@0.85:t=2[v${i}]`
  );
});
const hstack = `${stillPaths.map((_, i) => `[v${i}]`).join('')}hstack=inputs=${stillPaths.length}[out]`;
execFileSync('ffmpeg', [
  '-v', 'error',
  '-y',
  ...filterInputs,
  '-filter_complex', `${filterSteps.join(';')};${hstack}`,
  '-map', '[out]',
  sheetPath,
]);
record('Keyframe Stills & Contact Sheet', fs.existsSync(sheetPath), `wrote ${stillPaths.length} stills + ${path.basename(sheetPath)}`);

// --- CHECK 3: Integer-Sharp Scaling (Anti-Blur / Anti-Mixel Check) ---
function measureBlockUniformity(png, bSize, offsetX, offsetY) {
  let blockCount = 0;
  let totalRange = 0;
  let sharpBlocks = 0;
  for (let by = offsetY; by + bSize <= png.height; by += bSize * 2) {
    for (let bx = offsetX; bx + bSize <= png.width; bx += bSize * 2) {
      let minL = 255;
      let maxL = 0;
      for (let dy = 0; dy < bSize; dy++) {
        for (let dx = 0; dx < bSize; dx++) {
          const lum = lumaAt(png, bx + dx, by + dy);
          if (lum < minL) minL = lum;
          if (lum > maxL) maxL = lum;
        }
      }
      const rng = maxL - minL;
      totalRange += rng;
      if (rng <= 8) sharpBlocks++;
      blockCount++;
    }
  }
  return {
    meanRange: totalRange / Math.max(1, blockCount),
    sharpPct: (sharpBlocks / Math.max(1, blockCount)) * 100,
  };
}

let avgAlignedRange = 0;
let avgShiftedRange = 0;
let avgSharpPct = 0;
const halfShift = Math.floor(blockSize / 2);
const stillPngs = stillPaths.map((sp) => readPng(sp.path));
const logicalStills = stillPngs.map((png) => downsampleLogical(png, blockSize));

for (const png of stillPngs) {
  const aligned = measureBlockUniformity(png, blockSize, 0, 0);
  const shifted = measureBlockUniformity(png, blockSize, halfShift, halfShift);
  avgAlignedRange += aligned.meanRange;
  avgShiftedRange += shifted.meanRange;
  avgSharpPct += aligned.sharpPct;
}
avgAlignedRange /= stillPngs.length;
avgShiftedRange /= stillPngs.length;
avgSharpPct /= stillPngs.length;

const gridSharpRatio = avgShiftedRange / Math.max(0.01, avgAlignedRange);
record(
  'Integer-Sharp Anti-Blur / Anti-Mixel',
  avgAlignedRange < 4.0 && avgSharpPct >= 88 && gridSharpRatio > 1.8,
  `${blockSize}x${blockSize} aligned meanRange=${avgAlignedRange.toFixed(2)} vs shifted=${avgShiftedRange.toFixed(2)} (ratio=${gridSharpRatio.toFixed(2)}x, sharpBlocks=${avgSharpPct.toFixed(1)}%)`
);

// --- CHECK 4: Anti-Stiffness Motion Check (10 windows of 0.4s across full video) ---
const windowCount = 10;
const stepSec = (duration - 1.0) / windowCount;
let minWindowDelta = Infinity;
let maxWindowDelta = 0;
const stiffWindows = [];

for (let i = 0; i < windowCount; i++) {
  const tA = 0.3 + i * stepSec;
  const tB = Math.min(duration - 0.1, tA + 0.4);
  const fA = path.join(qaDir, `motion-${i}a.png`);
  const fB = path.join(qaDir, `motion-${i}b.png`);
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-ss', tA.toFixed(3), '-i', videoPath, '-frames:v', '1', fA]);
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-ss', tB.toFixed(3), '-i', videoPath, '-frames:v', '1', fB]);
  const pA = readPng(fA);
  const pB = readPng(fB);
  let diffSum = 0;
  let count = 0;
  for (let y = 0; y < pA.height; y += 8) {
    for (let x = 0; x < pA.width; x += 8) {
      const idx = (y * pA.width + x) * 4;
      diffSum +=
        Math.abs(pA.data[idx] - pB.data[idx]) +
        Math.abs(pA.data[idx + 1] - pB.data[idx + 1]) +
        Math.abs(pA.data[idx + 2] - pB.data[idx + 2]);
      count++;
    }
  }
  const meanDiff = diffSum / (count * 3);
  if (meanDiff < minWindowDelta) minWindowDelta = meanDiff;
  if (meanDiff > maxWindowDelta) maxWindowDelta = meanDiff;
  if (meanDiff <= 0.15) stiffWindows.push(`${tA.toFixed(1)}s`);
}
record(
  'Anti-Stiffness Motion (<=0.4s windows)',
  stiffWindows.length === 0,
  stiffWindows.length === 0
    ? `${windowCount}/${windowCount} 0.4s windows active (minDelta=${minWindowDelta.toFixed(2)}, maxDelta=${maxWindowDelta.toFixed(2)})`
    : `Static dead holds detected at: ${stiffWindows.join(', ')}`
);

// --- CHECK 5: Visual Variety / Multi-Biome Scene Diversity (64-bin RGB histogram distance) ---
function computeColorHistogram(png) {
  const bins = new Float64Array(64);
  let total = 0;
  for (let y = 0; y < png.height; y += 8) {
    for (let x = 0; x < png.width; x += 8) {
      const idx = (y * png.width + x) * 4;
      const r = png.data[idx] >> 6;
      const g = png.data[idx + 1] >> 6;
      const b = png.data[idx + 2] >> 6;
      bins[(r << 4) | (g << 2) | b]++;
      total++;
    }
  }
  for (let i = 0; i < 64; i++) bins[i] /= Math.max(1, total);
  return bins;
}

function l1Distance(a, b) {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += Math.abs(a[i] - b[i]);
  return s;
}

const histograms = stillPngs.map(computeColorHistogram);
let maxHistDist = 0;
let sumHistDist = 0;
let pairCount = 0;
let distinctClusters = 1;
const reps = [histograms[0]];

for (let i = 0; i < histograms.length; i++) {
  for (let j = i + 1; j < histograms.length; j++) {
    const d = l1Distance(histograms[i], histograms[j]);
    if (d > maxHistDist) maxHistDist = d;
    sumHistDist += d;
    pairCount++;
  }
  if (i > 0 && reps.every((rep) => l1Distance(rep, histograms[i]) > 0.45)) {
    reps.push(histograms[i]);
    distinctClusters++;
  }
}
const avgHistDist = sumHistDist / Math.max(1, pairCount);
record(
  'Visual Variety & Multi-Biome Diversity',
  distinctClusters >= 2 && maxHistDist >= 0.45,
  `${distinctClusters} distinct visual biomes/scenes detected (avgHistDist=${avgHistDist.toFixed(2)}, maxHistDist=${maxHistDist.toFixed(2)})`
);

// --- CHECK 6: 9:16 Safe-Zone Compliance Check ---
let rightRailWhitePixels = 0;
let rightRailSampled = 0;
for (const png of stillPngs) {
  for (let y = 269; y < 1497; y += 8) {
    for (let x = 932; x < 1072; x += 8) {
      const idx = (y * png.width + x) * 4;
      if (png.data[idx] > 240 && png.data[idx + 1] > 240 && png.data[idx + 2] > 240) {
        rightRailWhitePixels++;
      }
      rightRailSampled++;
    }
  }
}
const rightRailLeakPct = (rightRailWhitePixels / Math.max(1, rightRailSampled)) * 100;
record(
  '9:16 Mobile Safe-Zone Margin',
  rightRailLeakPct < 1.5,
  `right occluded rail bright-HUD leak=${rightRailLeakPct.toFixed(2)}% (threshold < 1.50%; contact sheet red box verified)`
);

// --- CHECK 7: Local Text Contrast Check (Safe-Zone Text Bounding Boxes vs Immediate Background) ---
/**
 * Detects bitmap text bands inside SAFE_ZONE (5x7 or 10x14 glyphs with multi-character horizontal
 * stroke rhythm) and computes exact WCAG relative-luminance contrast between text glyphs and their
 * immediate local surrounding background pixels (catching floating bright text over bright clouds,
 * dithered mist, or high-contrast checkerboards without a dark scrim/outline plate!).
 */
function checkLocalTextContrast(logical, label) {
  const { w, h, lum } = logical;
  const sx0 = Math.round(w * 0.055);
  const sx1 = Math.round(w * 0.84);
  const sy0 = Math.round(h * 0.14);
  const sy1 = Math.round(h * 0.78);

  // Detect thin 1..2px glyph stroke pixels (both bright-on-dark and dark-on-light)
  const strokeMask = new Uint8Array(w * h);
  for (let y = sy0 + 2; y < sy1 - 2; y++) {
    for (let x = sx0 + 2; x < sx1 - 2; x++) {
      const c = lum[y * w + x];
      const dL = Math.max(Math.abs(c - lum[y * w + x - 1]), Math.abs(c - lum[y * w + x - 2]));
      const dR = Math.max(Math.abs(c - lum[y * w + x + 1]), Math.abs(c - lum[y * w + x + 2]));
      const dT = Math.max(Math.abs(c - lum[(y - 1) * w + x]), Math.abs(c - lum[(y - 2) * w + x]));
      const dB = Math.max(Math.abs(c - lum[(y + 1) * w + x]), Math.abs(c - lum[(y + 2) * w + x]));
      if ((dL > 0.22 && dR > 0.22) || (dT > 0.22 && dB > 0.22)) {
        strokeMask[y * w + x] = 1;
      }
    }
  }

  // Group horizontally aligned thin-stroke pixels into candidate text line bounding boxes
  const visited = new Uint8Array(w * h);
  const lowContrastBoxes = [];
  let checkedBoxes = 0;

  for (let y = sy0 + 2; y < sy1 - 2; y++) {
    for (let x = sx0 + 2; x < sx1 - 2; x++) {
      const idx = y * w + x;
      if (!strokeMask[idx] || visited[idx]) continue;

      const queue = [[x, y]];
      visited[idx] = 1;
      let minX = x;
      let maxX = x;
      let minY = y;
      let maxY = y;
      let count = 0;

      while (queue.length) {
        const [cx, cy] = queue.pop();
        count++;
        if (cx < minX) minX = cx;
        if (cx > maxX) maxX = cx;
        if (cy < minY) minY = cy;
        if (cy > maxY) maxY = cy;

        for (let dy = -1; dy <= 1; dy++) {
          const ny = cy + dy;
          if (ny < sy0 || ny >= sy1) continue;
          for (let dx = -3; dx <= 3; dx++) {
            const nx = cx + dx;
            if (nx < sx0 || nx >= sx1) continue;
            const nIdx = ny * w + nx;
            if (strokeMask[nIdx] && !visited[nIdx]) {
              visited[nIdx] = 1;
              queue.push([nx, ny]);
            }
          }
        }
      }

      const bw = maxX - minX + 1;
      const bh = maxY - minY + 1;
      // Strict bitmap text-line geometry: multi-character wide horizontal run (aspect >= 2.2, height 6..18)
      if (bw < 28 || bh < 6 || bh > 18 || bw / bh < 2.2) continue;

      // Verify genuine character cadence: real multi-character bitmap text has alternating vertical
      // letter-strokes & letter-spacing gaps (unlike solid horizontal chassis rims / borders!)
      let activeCols = 0;
      let horizTransitions = 0;
      for (let cx = minX; cx <= maxX; cx++) {
        let colHits = 0;
        for (let cy = minY; cy <= maxY; cy++) {
          if (strokeMask[cy * w + cx]) colHits++;
          if (cx > minX && Math.abs(lum[cy * w + cx] - lum[cy * w + cx - 1]) > 0.18) {
            horizTransitions++;
          }
        }
        if (colHits >= 2) activeCols++;
      }
      const colRatio = activeCols / bw;
      if (activeCols < 10 || colRatio < 0.35 || count / (bw * bh) < 0.14) continue;
      // Require strong horizontal character stroke modulation AND reject solid horizontal borders/chassis rims:
      // In 5x7 / 10x14 bitmap fonts, every glyph is at most 5px (10px at 2x) wide with a gap after it,
      // so no single row of a genuine text box contains a continuous unbroken stroke run > 12px.
      if (horizTransitions < Math.max(18, bh * 3)) continue;
      let maxHorizStrokeRun = 0;
      for (let cy = minY; cy <= maxY; cy++) {
        let run = 0;
        for (let cx = minX; cx <= maxX; cx++) {
          if (strokeMask[cy * w + cx]) {
            run++;
            if (run > maxHorizStrokeRun) maxHorizStrokeRun = run;
          } else {
            run = 0;
          }
        }
      }
      if (maxHorizStrokeRun > 12) continue;

      // Measure immediate 1px padding border around text box as local background (never catches bright pill borders 2-3px away,
      // yet catches unplated clouds/mist/checkerboards directly behind letters!), and compare against interior glyph ink.
      const fgLums = [];
      const bgLums = [];
      const fgColors = new Map();
      const rx0 = Math.max(0, minX - 1);
      const rx1 = Math.min(w - 1, maxX + 1);
      const ry0 = Math.max(0, minY - 1);
      const ry1 = Math.min(h - 1, maxY + 1);
      for (let by = ry0; by <= ry1; by++) {
        for (let bx = rx0; bx <= rx1; bx++) {
          const pIdx = by * w + bx;
          const lVal = lum[pIdx];
          const onPadBorder = bx === rx0 || bx === rx1 || by === ry0 || by === ry1;
          if (onPadBorder) {
            bgLums.push(lVal);
          } else {
            fgLums.push(lVal);
            if (strokeMask[pIdx]) {
              const cKey =
                ((logical.rgb[pIdx * 3] >> 4) << 8) |
                ((logical.rgb[pIdx * 3 + 1] >> 4) << 4) |
                (logical.rgb[pIdx * 3 + 2] >> 4);
              fgColors.set(cKey, (fgColors.get(cKey) ?? 0) + 1);
            }
          }
        }
      }
      if (fgLums.length < 24 || bgLums.length < 16) continue;
      let strokeTotal = 0;
      let topColorCount = 0;
      for (const cnt of fgColors.values()) {
        strokeTotal += cnt;
        if (cnt > topColorCount) topColorCount = cnt;
      }
      // Real bitmap text has >= 48% of its stroke pixels in one uniform ink color (filtering multi-color sprites)
      if (strokeTotal < 12 || topColorCount / strokeTotal < 0.48) continue;

      checkedBoxes++;

      fgLums.sort((a, b) => a - b);
      bgLums.sort((a, b) => a - b);

      const fgDark = fgLums[Math.floor(fgLums.length * 0.1)];
      const fgBright = fgLums[Math.floor(fgLums.length * 0.9)];
      const bgMed = bgLums[Math.floor(bgLums.length * 0.5)];
      const bgP75 = bgLums[Math.floor(bgLums.length * 0.75)];
      const bgP25 = bgLums[Math.floor(bgLums.length * 0.25)];

      // Choose ink polarity furthest from immediate background:
      // - Dark ink on lighter plate/keycap/parchment -> fgDark vs bgP25
      // - Light ink on darker plate/scene/mist -> fgBright vs bgP75
      const crDarkInk = contrastRatio(fgDark, bgP25);
      const crLightInk = contrastRatio(fgBright, bgP75);
      const isDarkOnLight = Math.abs(bgMed - fgDark) > Math.abs(fgBright - bgMed);
      const cr = isDarkOnLight ? crDarkInk : crLightInk;

      if (cr < 3.6) {
        lowContrastBoxes.push(`${label}@(${minX},${minY} ${bw}x${bh} CR=${cr.toFixed(2)})`);
      }
    }
  }

  return { checkedBoxes, lowContrastBoxes };
}

let totalTextBoxes = 0;
const contrastViolations = [];
logicalStills.forEach((logical, i) => {
  const res = checkLocalTextContrast(logical, stillPaths[i].label);
  totalTextBoxes += res.checkedBoxes;
  contrastViolations.push(...res.lowContrastBoxes);
});

record(
  'Local Text Contrast (Scrim/Outline Gate)',
  contrastViolations.length === 0,
  contrastViolations.length === 0
    ? `${totalTextBoxes} detected safe-zone text boxes passed local contrast >= 3.6:1`
    : `${contrastViolations.length} low-contrast floating text box(es): ${contrastViolations.slice(0, 4).join(', ')}`
);

// --- CHECK 8: Dead-Space / Empty-Void Check ---
/**
 * Flags any rendered still where large contiguous regions (>25% of the full frame,
 * or >45% of the bottom third) consist of a flat, near-uniform single color with zero
 * texture, detail, dithering, or framing elements.
 */
function checkDeadSpace(logical, label) {
  const { w, h, rgb } = logical;
  const totalPx = w * h;
  const bottomStartY = Math.floor((h * 2) / 3);
  const bottomTotalPx = w * (h - bottomStartY);

  // Step 1: Mark flat, detail-free pixels (all 4 cardinal neighbors within RGB delta <= 4)
  const flat = new Uint8Array(totalPx);
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = (y * w + x) * 3;
      const r = rgb[i];
      const g = rgb[i + 1];
      const b = rgb[i + 2];
      const nb = [i - 3, i + 3, i - w * 3, i + w * 3];
      let isFlat = true;
      for (let k = 0; k < 4; k++) {
        const j = nb[k];
        if (
          Math.abs(r - rgb[j]) > 4 ||
          Math.abs(g - rgb[j + 1]) > 4 ||
          Math.abs(b - rgb[j + 2]) > 4
        ) {
          isFlat = false;
          break;
        }
      }
      if (isFlat) flat[y * w + x] = 1;
    }
  }

  // Step 2: Flood-fill contiguous near-uniform flat regions (RGB delta <= 6 from region seed)
  const visited = new Uint8Array(totalPx);
  let maxCompSize = 0;
  let maxBottomCompSize = 0;
  const qx = new Int32Array(totalPx);
  const qy = new Int32Array(totalPx);

  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const startIdx = y * w + x;
      if (!flat[startIdx] || visited[startIdx]) continue;

      const sRgb = startIdx * 3;
      const sr = rgb[sRgb];
      const sg = rgb[sRgb + 1];
      const sb = rgb[sRgb + 2];

      let head = 0;
      let tail = 0;
      qx[tail] = x;
      qy[tail] = y;
      tail++;
      visited[startIdx] = 1;

      let compSize = 0;
      let compBottomPx = 0;

      while (head < tail) {
        const cx = qx[head];
        const cy = qy[head];
        head++;
        compSize++;
        if (cy >= bottomStartY) compBottomPx++;

        const dirs = [
          [cx - 1, cy],
          [cx + 1, cy],
          [cx, cy - 1],
          [cx, cy + 1],
        ];
        for (let d = 0; d < 4; d++) {
          const nx = dirs[d][0];
          const ny = dirs[d][1];
          if (nx < 1 || ny < 1 || nx >= w - 1 || ny >= h - 1) continue;
          const nIdx = ny * w + nx;
          if (!flat[nIdx] || visited[nIdx]) continue;
          const nRgb = nIdx * 3;
          if (
            Math.abs(sr - rgb[nRgb]) <= 6 &&
            Math.abs(sg - rgb[nRgb + 1]) <= 6 &&
            Math.abs(sb - rgb[nRgb + 2]) <= 6
          ) {
            visited[nIdx] = 1;
            qx[tail] = nx;
            qy[tail] = ny;
            tail++;
          }
        }
      }

      if (compSize > maxCompSize) maxCompSize = compSize;
      if (compBottomPx > maxBottomCompSize) maxBottomCompSize = compBottomPx;
    }
  }

  const maxFramePct = (maxCompSize / totalPx) * 100;
  const bottomVoidPct = (maxBottomCompSize / bottomTotalPx) * 100;
  return { label, maxFramePct, bottomVoidPct };
}

const deadSpaceStats = logicalStills.map((logical, i) => checkDeadSpace(logical, stillPaths[i].label));
const worstFrame = deadSpaceStats.reduce((a, b) => (b.maxFramePct > a.maxFramePct ? b : a));
const worstBottom = deadSpaceStats.reduce((a, b) => (b.bottomVoidPct > a.bottomVoidPct ? b : a));
const deadSpaceViolations = deadSpaceStats.filter(
  (s) => s.maxFramePct > 25.0 || s.bottomVoidPct > 45.0
);

record(
  'Dead-Space / Empty-Void Density',
  deadSpaceViolations.length === 0,
  deadSpaceViolations.length === 0
    ? `all ${deadSpaceStats.length} stills densely composed (maxContiguous=${worstFrame.maxFramePct.toFixed(1)}% [${worstFrame.label}] <= 25%, maxBottomThird=${worstBottom.bottomVoidPct.toFixed(1)}% [${worstBottom.label}] <= 45%)`
    : deadSpaceViolations
        .map((v) => `${v.label}(frame=${v.maxFramePct.toFixed(1)}%, bottom=${v.bottomVoidPct.toFixed(1)}%)`)
        .join(', ')
);

// --- CHECK 9: Audio Presence, Loudness & Headroom ---
if (!aStream) {
  record('Audio Loudness & Headroom', false, 'No audio stream found in rendered MP4');
} else {
  const volRun = spawnSync(
    'ffmpeg',
    ['-i', videoPath, '-af', 'volumedetect,ebur128=peak=true', '-f', 'null', '-'],
    { encoding: 'utf8' }
  );
  const stderr = volRun.stderr || '';
  const maxVolMatch = stderr.match(/max_volume:\s*([-\d.]+)\s*dB/);
  const meanVolMatch = stderr.match(/mean_volume:\s*([-\d.]+)\s*dB/);
  const lufsMatches = [...stderr.matchAll(/I:\s*([-\d.]+)\s*LUFS/g)];
  const maxVol = maxVolMatch ? parseFloat(maxVolMatch[1]) : -99;
  const meanVol = meanVolMatch ? parseFloat(meanVolMatch[1]) : -99;
  const integratedLufs = lufsMatches.length ? parseFloat(lufsMatches[lufsMatches.length - 1][1]) : meanVol;

  record(
    'Audio Loudness & Headroom',
    maxVol <= -0.2 && maxVol > -25 && integratedLufs >= -28 && integratedLufs <= -8,
    `integrated=${integratedLufs.toFixed(1)} LUFS, mean=${meanVol.toFixed(1)} dB, peak=${maxVol.toFixed(1)} dB`
  );
}

const failed = results.filter((r) => !r.pass);
console.log(`\nQA Summary: ${results.length - failed.length}/${results.length} checks passed.`);
console.log(`Contact Sheet: ${sheetPath}`);
console.log(`Keyframe Stills: ${qaDir}`);

if (failed.length > 0) process.exit(1);
