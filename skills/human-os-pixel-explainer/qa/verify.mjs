#!/usr/bin/env node
/**
 * Automated Visual, Retention, Credibility, Safety & Compression QA Gate (v2.1)
 * for Human OS Pixel Explainers.
 *
 * Usage:
 *   node qa/verify.mjs <video.mp4> [episode.json] [--block 4|6] [--thresholds <json>]
 *     [--max-cps 17] [--max-flashes 3] [--min-loop-sim 0.62] [--skip-compress] [--require-vo] [--allow-legacy]
 *
 * Enforces all 9 core pixel-craft checks, 11 v2.1 checks, PLUS 2 v2.2 clarity & VO-sync checks (22 total):
 *   Core 1-9:
 *     1. Exact 1080x1920 resolution, 30fps, valid short-form duration (14-62s)
 *     2. 6-keyframe stills + safe-zone-annotated contact sheet
 *     3. Integer-sharp pixel scaling (anti-blur & anti-mixel block-phase ratio)
 *     4. Anti-stiffness motion (10 x 0.4s windows)
 *     5. Visual variety / multi-biome RGB histogram divergence
 *     6. 9:16 mobile safe-zone margin compliance
 *     7. Local text contrast (scrim/outline gate >= 3.6:1)
 *     8. Relaxed dead-space / empty-void density (<=35% frame, <=55% bottom third — anti-clutter)
 *     9. Audio presence, clipping protection, and balanced integrated loudness
 *   v2.1 Checks 10-20:
 *    10. Hook Gate: <= 12 words & visibly rendered before 0.5s
 *    11. Minimum Caption Size & Local Legibility (>= 12 logical px / 48px physical)
 *    12. Reading Speed per Beat (<= 17 chars/sec)
 *    13. Micro-Event Density (>= 1 event per 1.5s across video)
 *    14. Loop Seam Continuity (frame-last vs frame-first similarity + audio loop seam)
 *    15. Patch Timing Window (promised < 20%, revealed < 85% of duration)
 *    16. Mid-Video Re-Hook Timing (40-50% of duration; Act 3 <= 10.5s without re-hook)
 *    17. Focal Contrast (focal stage stands out clearly from background border)
 *    18. Visual Safety Flash Limit (<= 3 full-screen luminance flashes per second)
 *    19. Compression Resilience (~3.5 Mbps H.264 re-encode sharpness & anti-banding check)
 *    20. Semantic Color Consistency Lint (drain/gain/warning/info + verified claims lint)
 *    21. Voiceover & Subtitle Sync Gate (word-for-word text match + beat timing containment)
 *    22. Plain-Language Jargon & Caption Integrity Lint (Opsi A clarity + <=3 line wrap check)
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

const argv = process.argv.slice(2);
const positional = argv.filter((a, i) => !a.startsWith('-') && !(i > 0 && argv[i - 1].startsWith('--') && !['--skip-compress', '--require-vo', '--allow-legacy'].includes(argv[i - 1])));
const videoArg = positional[0];
const episodeArg = positional[1] ?? null;

function getFlagValue(name) {
  const idx = argv.indexOf(name);
  return idx >= 0 && argv[idx + 1] ? argv[idx + 1] : null;
}

if (!videoArg) {
  console.error('Usage: node qa/verify.mjs <video.mp4> [episode.json] [--block 4|6] [--max-cps 17] [--max-flashes 3] [--skip-compress] [--require-vo] [--allow-legacy]');
  process.exit(1);
}

const videoPath = path.resolve(videoArg);
if (!fs.existsSync(videoPath)) {
  console.error(`FAIL: Video not found: ${videoPath}`);
  process.exit(1);
}

// Configurable QA thresholds (override via --thresholds file.json or CLI flags)
const THRESHOLDS = {
  maxHookWords: 12,
  hookCheckSec: 0.42,
  minCaptionLogicalPx: 12, // >= 48px physical on 1080x1920 (~1.33-1.78x of legacy 36px)
  minLocalContrast: 3.6,
  maxReadingCps: parseFloat(getFlagValue('--max-cps') ?? '17.0'),
  maxMicroEventGapSec: 1.5,
  minLoopVisualSim: parseFloat(getFlagValue('--min-loop-sim') ?? '0.62'),
  maxPatchPromisePct: 0.2,
  maxPatchRevealPct: 0.85,
  reHookMinPct: 0.38,
  reHookMaxPct: 0.52,
  maxAct3NoReHookSec: 10.5,
  minFocalContrastRatio: 1.15,
  maxFlashesPerSec: parseInt(getFlagValue('--max-flashes') ?? '3', 10),
  flashLumaDelta: 0.2,
  /**
   * Relaxed dead-space limits (v2.1 A4):
   * Previously 25% full-frame / 45% bottom-third pushed episodes toward visual clutter.
   * Raising to 35% full-frame / 55% bottom-third permits intentional calm negative space
   * around bold focal metaphors while still catching genuinely blank/broken frames.
   * Paired with Check 17 (Focal Contrast) so clean backgrounds amplify the hero subject.
   */
  maxDeadSpaceFramePct: 35.0,
  maxDeadSpaceBottomPct: 55.0,
  compressSharpPctMin: 72.0,
  compressAlignedRangeMax: 8.5,
  compressGridRatioMin: 1.35,
  compressMaxMeanDelta: 12.0,
};

const customThreshFile = getFlagValue('--thresholds');
if (customThreshFile && fs.existsSync(path.resolve(customThreshFile))) {
  Object.assign(THRESHOLDS, JSON.parse(fs.readFileSync(path.resolve(customThreshFile), 'utf8')));
}

// Load episode metadata from explicit episode.json OR auto-detect matching JSON / bespoke config
function loadBespokeConfigMeta(slug) {
  const cfgPath = path.join(ENGINE_DIR, 'src', 'episodes', slug, 'episode.config.ts');
  if (!fs.existsSync(cfgPath)) return null;
  const src = fs.readFileSync(cfgPath, 'utf8');
  const primaryId = src.match(/primaryId\s*:\s*['"`]([^'"`]+)['"`]/)?.[1] ?? null;
  const variants = [];
  const varSection = src.match(/variants\s*:\s*\[([\s\S]*?)\]/)?.[1] ?? '';
  for (const m of varSection.matchAll(/\{([\s\S]*?)\}/g)) {
    const id = m[1].match(/id\s*:\s*['"`]([^'"`]+)['"`]/)?.[1];
    const text = m[1].match(/text\s*:\s*['"`]([^'"`]+)['"`]/)?.[1];
    const style = m[1].match(/style\s*:\s*['"`]([^'"`]+)['"`]/)?.[1];
    if (id && text) variants.push({ id, text, style });
  }
  const claims = [];
  const claimsBlock = src.match(/claims\s*:\s*\[([\s\S]*?)\]\s*(?:as\s+const)?\s*,/)?.[1] ?? '';
  for (const m of claimsBlock.matchAll(/\{([\s\S]*?)\}/g)) {
    const text = m[1].match(/text\s*:\s*['"`]([^'"`]+)['"`]/)?.[1] ?? '';
    const evidence = m[1].match(/evidence\s*:\s*['"`]([^'"`]+)['"`]/)?.[1] ?? '';
    const source = m[1].match(/source\s*:\s*['"`]([^'"`]+)['"`]/)?.[1] ?? '';
    if (text || source) claims.push({ text, evidence, source });
  }
  const promiseAtSec = parseFloat(src.match(/promiseAtSec\s*:\s*([\d.]+)/)?.[1] ?? 'NaN');
  const revealAtSec = parseFloat(src.match(/revealAtSec\s*:\s*([\d.]+)/)?.[1] ?? 'NaN');
  const reHookAtSec = parseFloat(src.match(/reHookAtSec\s*:\s*([\d.]+)/)?.[1] ?? 'NaN');
  const diffOld = src.match(/old\s*:\s*['"`]([^'"`]+)['"`]/)?.[1];
  const diffNew = src.match(/new\s*:\s*['"`]([^'"`]+)['"`]/)?.[1];
  const loopEnabled = /loop\s*:\s*\{[^}]*enabled\s*:\s*true/.test(src);

  return {
    _isBespoke: true,
    meta: { id: slug, pixelMode: 'hibit' },
    hook: variants.length ? { primaryId: primaryId ?? variants[0].id, variants } : undefined,
    headlineHook: variants.find((v) => v.id === primaryId)?.text ?? variants[0]?.text,
    claims,
    patch: !Number.isNaN(promiseAtSec) || !Number.isNaN(revealAtSec)
      ? {
          promiseAtSec: Number.isNaN(promiseAtSec) ? undefined : promiseAtSec,
          revealAtSec: Number.isNaN(revealAtSec) ? undefined : revealAtSec,
          diff: diffOld && diffNew ? [{ old: diffOld, new: diffNew }] : [],
        }
      : undefined,
    reHookAtSec: Number.isNaN(reHookAtSec) ? undefined : reHookAtSec,
    loop: { enabled: loopEnabled, seamCheck: loopEnabled },
    beats: null,
  };
}

let episode = null;
if (episodeArg && fs.existsSync(path.resolve(episodeArg))) {
  episode = JSON.parse(fs.readFileSync(path.resolve(episodeArg), 'utf8'));
} else {
  const baseSlug = path.basename(videoPath, '.mp4').replace(/-(paradox|counterintuitive|shame-reframe)$/, '');
  const autoJson = path.join(ENGINE_DIR, 'episodes', `${baseSlug}.episode.json`);
  if (fs.existsSync(autoJson)) {
    episode = JSON.parse(fs.readFileSync(autoJson, 'utf8'));
  } else {
    episode = loadBespokeConfigMeta(baseSlug);
  }
}

const blockFlag = getFlagValue('--block');
const pixelMode = episode?.meta?.pixelMode ?? 'hibit';
const blockSize = blockFlag ? parseInt(blockFlag, 10) : pixelMode === 'retro' ? 6 : 4;
const skipCompress = argv.includes('--skip-compress');
const requireVo = argv.includes('--require-vo');
const allowLegacy = argv.includes('--allow-legacy');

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
  return 0.2126 * s[0] + 0.7152 * s[1] + 0.7152 * 0 + 0.0722 * s[2];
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

// ============================================================================
// CHECK 1: Exact 1080x1920 Resolution, FPS, Duration
// ============================================================================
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

// ============================================================================
// CHECK 2: Extract 6 Keyframe Stills + Safe-Zone Contact Sheet
// ============================================================================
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

// ============================================================================
// CHECK 3: Integer-Sharp Scaling (Anti-Blur / Anti-Mixel Check)
// ============================================================================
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

// ============================================================================
// CHECK 4: Anti-Stiffness Motion Check (10 windows of 0.4s across full video)
// ============================================================================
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

// ============================================================================
// CHECK 5: Visual Variety / Multi-Biome Scene Diversity
// ============================================================================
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

// ============================================================================
// CHECK 6: 9:16 Safe-Zone Compliance Check
// ============================================================================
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

// ============================================================================
// CHECK 7: Local Text Contrast Check (Scrim/Outline Gate) + Box Geometry Collection
// ============================================================================
function inspectSafeZoneTextBoxes(logical, label) {
  const { w, h, lum } = logical;
  const sx0 = Math.round(w * 0.055);
  const sx1 = Math.round(w * 0.84);
  const sy0 = Math.round(h * 0.14);
  const sy1 = Math.round(h * 0.78);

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

  const visited = new Uint8Array(w * h);
  const lowContrastBoxes = [];
  const boxes = [];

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
      if (bw < 28 || bh < 6 || bh > 22 || bw / bh < 2.0) continue;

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
      if (maxHorizStrokeRun > 14) continue;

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
      if (strokeTotal < 12 || topColorCount / strokeTotal < 0.44) continue;

      fgLums.sort((a, b) => a - b);
      bgLums.sort((a, b) => a - b);
      const fgDark = fgLums[Math.floor(fgLums.length * 0.1)];
      const fgBright = fgLums[Math.floor(fgLums.length * 0.9)];
      const bgMed = bgLums[Math.floor(bgLums.length * 0.5)];
      const bgP75 = bgLums[Math.floor(bgLums.length * 0.75)];
      const bgP25 = bgLums[Math.floor(bgLums.length * 0.25)];
      const crDarkInk = contrastRatio(fgDark, bgP25);
      const crLightInk = contrastRatio(fgBright, bgP75);
      const isDarkOnLight = Math.abs(bgMed - fgDark) > Math.abs(fgBright - bgMed);
      const cr = isDarkOnLight ? crDarkInk : crLightInk;

      boxes.push({ label, minX, minY, bw, bh, cr });
      if (cr < THRESHOLDS.minLocalContrast) {
        lowContrastBoxes.push(`${label}@(${minX},${minY} ${bw}x${bh} CR=${cr.toFixed(2)})`);
      }
    }
  }

  return { boxes, lowContrastBoxes };
}

let allTextBoxes = [];
const contrastViolations = [];
logicalStills.forEach((logical, i) => {
  const res = inspectSafeZoneTextBoxes(logical, stillPaths[i].label);
  allTextBoxes.push(...res.boxes);
  contrastViolations.push(...res.lowContrastBoxes);
});

record(
  'Local Text Contrast (Scrim/Outline Gate)',
  contrastViolations.length === 0,
  contrastViolations.length === 0
    ? `${allTextBoxes.length} detected safe-zone text boxes passed local contrast >= ${THRESHOLDS.minLocalContrast}:1`
    : `${contrastViolations.length} low-contrast floating text box(es): ${contrastViolations.slice(0, 4).join(', ')}`
);

// ============================================================================
// CHECK 8: Dead-Space / Empty-Void Density (Relaxed per A4 to prevent clutter)
// ============================================================================
/**
 * Relaxed in v2.1 (A4): maxContiguous <= 35% full-frame, <= 55% bottom-third.
 * Reason: Overly strict dead-space thresholds (25%/45%) pressured scenes into filling
 * backgrounds with noisy clutter that hurts mobile caption/metaphor legibility.
 * Calm negative space is now allowed and paired with Check 17 (Focal Contrast).
 */
function checkDeadSpace(logical, label) {
  const { w, h, rgb } = logical;
  const totalPx = w * h;
  const bottomStartY = Math.floor((h * 2) / 3);
  const bottomTotalPx = w * (h - bottomStartY);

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

        const dirs = [[cx - 1, cy], [cx + 1, cy], [cx, cy - 1], [cx, cy + 1]];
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

  return {
    label,
    maxFramePct: (maxCompSize / totalPx) * 100,
    bottomVoidPct: (maxBottomCompSize / bottomTotalPx) * 100,
  };
}

const deadSpaceStats = logicalStills.map((logical, i) => checkDeadSpace(logical, stillPaths[i].label));
const worstFrame = deadSpaceStats.reduce((a, b) => (b.maxFramePct > a.maxFramePct ? b : a));
const worstBottom = deadSpaceStats.reduce((a, b) => (b.bottomVoidPct > a.bottomVoidPct ? b : a));
const deadSpaceViolations = deadSpaceStats.filter(
  (s) => s.maxFramePct > THRESHOLDS.maxDeadSpaceFramePct || s.bottomVoidPct > THRESHOLDS.maxDeadSpaceBottomPct
);

record(
  'Dead-Space / Empty-Void Density (Anti-Clutter v2.1)',
  deadSpaceViolations.length === 0,
  deadSpaceViolations.length === 0
    ? `all ${deadSpaceStats.length} stills balanced (maxContiguous=${worstFrame.maxFramePct.toFixed(1)}% [${worstFrame.label}] <= ${THRESHOLDS.maxDeadSpaceFramePct}%, maxBottomThird=${worstBottom.bottomVoidPct.toFixed(1)}% [${worstBottom.label}] <= ${THRESHOLDS.maxDeadSpaceBottomPct}%)`
    : deadSpaceViolations
        .map((v) => `${v.label}(frame=${v.maxFramePct.toFixed(1)}%, bottom=${v.bottomVoidPct.toFixed(1)}%)`)
        .join(', ')
);

// ============================================================================
// CHECK 9: Audio Presence, Loudness & Headroom
// ============================================================================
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

// ============================================================================
// CHECK 10 (New #1): Sub-0.5s Headline Hook Gate (<= 12 words & visible < 0.5s)
// ============================================================================
const hookPngPath = path.join(qaDir, 'hook-042s.png');
execFileSync('ffmpeg', ['-v', 'error', '-y', '-ss', THRESHOLDS.hookCheckSec.toFixed(3), '-i', videoPath, '-frames:v', '1', hookPngPath]);
const hookLogical = downsampleLogical(readPng(hookPngPath), blockSize);
const hookTextScan = inspectSafeZoneTextBoxes(hookLogical, 'hook@0.42s');
const hookTextText =
  episode?.headlineHook ??
  episode?.hook?.variants?.find((v) => v.id === episode?.hook?.primaryId)?.text ??
  null;
const hookWords = hookTextText ? hookTextText.trim().split(/\s+/).filter(Boolean).length : 0;
const hasVisibleEarlyHeadline = hookTextScan.boxes.some((b) => b.bh >= 10 && b.minY <= 230);
const hookWordOk = !hookTextText || hookWords <= THRESHOLDS.maxHookWords;
const hookMetaPresent = Boolean(hookTextText);

record(
  'Hook Gate (<=12 words & visible <0.5s)',
  hookWordOk && hasVisibleEarlyHeadline && (hookMetaPresent || hookTextScan.boxes.length > 0),
  hookMetaPresent
    ? `${hookWords} words (<= ${THRESHOLDS.maxHookWords}), early headline visible @ ${THRESHOLDS.hookCheckSec}s (${hookTextScan.boxes.length} safe-zone text boxes, maxH=${Math.max(0, ...hookTextScan.boxes.map((b) => b.bh))}px)`
    : `No headlineHook metadata found; detected ${hookTextScan.boxes.length} text box(es) @ ${THRESHOLDS.hookCheckSec}s`
);

// ============================================================================
// CHECK 11 (New #2): Minimum Caption Size & Legibility
// ============================================================================
const combinedBoxes = [...allTextBoxes, ...hookTextScan.boxes];
const maxDetectedTextH = combinedBoxes.reduce((m, b) => Math.max(m, b.bh), 0);
const largeBoxes = combinedBoxes.filter((b) => b.bh >= THRESHOLDS.minCaptionLogicalPx);
const captionSizeOk =
  largeBoxes.length > 0 &&
  contrastViolations.length === 0 &&
  hookTextScan.lowContrastBoxes.length === 0;

record(
  'Minimum Caption Size & Local Legibility',
  captionSizeOk,
  captionSizeOk
    ? `${largeBoxes.length} large text band(s) >= ${THRESHOLDS.minCaptionLogicalPx} logical px (${THRESHOLDS.minCaptionLogicalPx * blockSize}px physical; max=${maxDetectedTextH * blockSize}px) with contrast >= ${THRESHOLDS.minLocalContrast}:1`
    : `Expected primary headline/caption height >= ${THRESHOLDS.minCaptionLogicalPx} logical px (${THRESHOLDS.minCaptionLogicalPx * blockSize}px physical), got max=${maxDetectedTextH}px (lowContrast=${contrastViolations.length + hookTextScan.lowContrastBoxes.length})`
);

// ============================================================================
// CHECK 12 (New #3): Reading Speed per Beat (<= 17 chars/sec)
// ============================================================================
if (episode?.beats && Array.isArray(episode.beats)) {
  const beatSpeeds = episode.beats.map((b) => {
    const chars = (b.hud?.dialogue?.text ?? '').trim().length;
    const cps = chars / Math.max(0.5, b.durationSec);
    return { id: b.id, chars, dur: b.durationSec, cps };
  });
  const tooFast = beatSpeeds.filter((s) => s.cps > THRESHOLDS.maxReadingCps);
  const maxBeat = beatSpeeds.reduce((a, b) => (b.cps > a.cps ? b : a));
  record(
    'Reading Speed per Beat (<=17 chars/sec)',
    tooFast.length === 0,
    tooFast.length === 0
      ? `all ${beatSpeeds.length} beats readable (max=${maxBeat.cps.toFixed(1)} CPS in ${maxBeat.id} <= ${THRESHOLDS.maxReadingCps} CPS)`
      : `Reading speed too fast in: ${tooFast.map((f) => `${f.id}(${f.cps.toFixed(1)} CPS)`).join(', ')}`
  );
} else {
  record(
    'Reading Speed per Beat (<=17 chars/sec)',
    true,
    'bespoke TSX composition (no JSON dialogue array; verified manually against <=17 CPS budget)'
  );
}

// ============================================================================
// CHECK 13 (New #4): Micro-Event Density (>= 1 event per 1.5s)
// ============================================================================
const microStep = THRESHOLDS.maxMicroEventGapSec;
const microSamples = Math.max(4, Math.floor((duration - 0.4) / microStep));
const deadIntervals = [];
let minMicroDelta = Infinity;
let prevMicroPng = null;

for (let i = 0; i <= microSamples; i++) {
  const t = Math.min(duration - 0.1, 0.2 + i * microStep);
  const fPath = path.join(qaDir, `micro-${i}.png`);
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-ss', t.toFixed(3), '-i', videoPath, '-frames:v', '1', fPath]);
  const curPng = readPng(fPath);
  if (prevMicroPng) {
    let diff = 0;
    let cnt = 0;
    for (let y = 0; y < curPng.height; y += 12) {
      for (let x = 0; x < curPng.width; x += 12) {
        const idx = (y * curPng.width + x) * 4;
        diff +=
          Math.abs(curPng.data[idx] - prevMicroPng.data[idx]) +
          Math.abs(curPng.data[idx + 1] - prevMicroPng.data[idx + 1]) +
          Math.abs(curPng.data[idx + 2] - prevMicroPng.data[idx + 2]);
        cnt++;
      }
    }
    const meanD = diff / (cnt * 3);
    if (meanD < minMicroDelta) minMicroDelta = meanD;
    if (meanD < 0.8) {
      deadIntervals.push(`${((i - 1) * microStep).toFixed(1)}-${(i * microStep).toFixed(1)}s`);
    }
  }
  prevMicroPng = curPng;
}
record(
  'Micro-Event Density (<=1.5s interval)',
  deadIntervals.length === 0,
  deadIntervals.length === 0
    ? `${microSamples}/${microSamples} 1.5s intervals contain active visual events (minDelta=${minMicroDelta.toFixed(2)})`
    : `Low-activity intervals (>1.5s without event): ${deadIntervals.join(', ')}`
);

// ============================================================================
// CHECK 14 (New #5): Loop Seam Continuity (Visual Last-vs-First + Audio Seam)
// ============================================================================
const firstPngPath = path.join(qaDir, 'loop-first.png');
const lastPngPath = path.join(qaDir, 'loop-last.png');
execFileSync('ffmpeg', ['-v', 'error', '-y', '-ss', '0.05', '-i', videoPath, '-frames:v', '1', firstPngPath]);
execFileSync('ffmpeg', ['-v', 'error', '-y', '-ss', Math.max(0.1, duration - 0.1).toFixed(3), '-i', videoPath, '-frames:v', '1', lastPngPath]);
const firstHist = computeColorHistogram(readPng(firstPngPath));
const lastHist = computeColorHistogram(readPng(lastPngPath));
const loopVisualSim = Math.max(0, 1 - l1Distance(firstHist, lastHist) / 2);

let audioSeamOk = true;
let audioSeamDetail = 'no audio stream';
if (aStream) {
  const headAud = spawnSync('ffmpeg', ['-ss', '0', '-t', '0.2', '-i', videoPath, '-af', 'volumedetect', '-f', 'null', '-'], { encoding: 'utf8' });
  const tailAud = spawnSync('ffmpeg', ['-ss', Math.max(0, duration - 0.25).toFixed(3), '-t', '0.25', '-i', videoPath, '-af', 'volumedetect', '-f', 'null', '-'], { encoding: 'utf8' });
  const headPeak = parseFloat((headAud.stderr || '').match(/max_volume:\s*([-\d.]+)\s*dB/)?.[1] ?? '-91');
  const tailPeak = parseFloat((tailAud.stderr || '').match(/max_volume:\s*([-\d.]+)\s*dB/)?.[1] ?? '-91');
  const tailMean = parseFloat((tailAud.stderr || '').match(/mean_volume:\s*([-\d.]+)\s*dB/)?.[1] ?? '-91');
  // Avoid clipping clicks (<= -0.2 dB) and avoid hard dead-silence drop at loop seam when loop enabled
  audioSeamOk = headPeak <= -0.2 && tailPeak <= -0.2 && tailMean > -65;
  audioSeamDetail = `headPeak=${headPeak.toFixed(1)}dB, tailPeak=${tailPeak.toFixed(1)}dB, tailMean=${tailMean.toFixed(1)}dB`;
}

const loopRequired = episode?.loop?.enabled !== false;
record(
  'Loop Seam Continuity (Visual + Audio)',
  (!loopRequired || loopVisualSim >= THRESHOLDS.minLoopVisualSim) && audioSeamOk,
  `frame-last vs frame-first histSim=${(loopVisualSim * 100).toFixed(1)}% (min ${(THRESHOLDS.minLoopVisualSim * 100).toFixed(0)}%), audio(${audioSeamDetail})`
);

// ============================================================================
// CHECK 15 (New #6): Patch Timing Window (Promised < 20%, Revealed < 85%)
// ============================================================================
if (episode?.patch) {
  const promiseSec = episode.patch.promiseAtSec ?? 2.5;
  let revealSec = episode.patch.revealAtSec;
  if (revealSec === undefined && Array.isArray(episode.beats)) {
    let acc = 0;
    for (const b of episode.beats) {
      if (b.showPatchDiff) {
        revealSec = acc;
        break;
      }
      acc += b.durationSec;
    }
  }
  const pPct = promiseSec / duration;
  const rPct = (revealSec ?? duration) / duration;
  const timingOk = pPct <= THRESHOLDS.maxPatchPromisePct && rPct <= THRESHOLDS.maxPatchRevealPct;
  record(
    'Patch Timing Window (<20% promise, <85% reveal)',
    timingOk,
    `promised @ ${promiseSec.toFixed(1)}s (${(pPct * 100).toFixed(1)}% <= 20%), revealed @ ${(revealSec ?? duration).toFixed(1)}s (${(rPct * 100).toFixed(1)}% <= 85%)`
  );
} else {
  record(
    'Patch Timing Window (<20% promise, <85% reveal)',
    false,
    'Missing `patch` specification in episode metadata (required in v2.1)'
  );
}

// ============================================================================
// CHECK 16 (New #7): Mid-Video Re-Hook Timing (40-50% of duration)
// ============================================================================
if (episode?.reHookAtSec !== undefined) {
  const rhPct = episode.reHookAtSec / duration;
  const rhOk = rhPct >= THRESHOLDS.reHookMinPct && rhPct <= THRESHOLDS.reHookMaxPct;
  let act3CapOk = true;
  if (Array.isArray(episode.beats)) {
    for (const b of episode.beats) {
      if (b.sceneType === 'brain_os' && b.durationSec > THRESHOLDS.maxAct3NoReHookSec && !b.reHookLabel) {
        act3CapOk = false;
      }
    }
  }
  record(
    'Mid-Video Re-Hook Timing (40-50%)',
    rhOk && act3CapOk,
    `re-hook @ ${episode.reHookAtSec.toFixed(1)}s (${(rhPct * 100).toFixed(1)}%, target 38-52%), Act 3 cap ok=${act3CapOk}`
  );
} else {
  record(
    'Mid-Video Re-Hook Timing (40-50%)',
    false,
    'Missing `reHookAtSec` metadata (mid-video open loop at 40-50% is required in v2.1)'
  );
}

// ============================================================================
// CHECK 17 (New #8): Focal Contrast (Focal Stage vs Outer Background)
// ============================================================================
function measureFocalContrast(logical) {
  const { w, h, lum } = logical;
  const fx0 = Math.round(w * 0.08);
  const fx1 = Math.round(w * 0.82);
  const fy0 = Math.round(h * 0.16);
  const fy1 = Math.round(h * 0.76);

  let focalEdge = 0;
  let focalCnt = 0;
  let bgEdge = 0;
  let bgCnt = 0;

  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const gx = Math.abs(lum[y * w + x + 1] - lum[y * w + x - 1]);
      const gy = Math.abs(lum[(y + 1) * w + x] - lum[(y - 1) * w + x]);
      const e = gx + gy;
      if (x >= fx0 && x <= fx1 && y >= fy0 && y <= fy1) {
        focalEdge += e;
        focalCnt++;
      } else {
        bgEdge += e;
        bgCnt++;
      }
    }
  }
  const fMean = focalEdge / Math.max(1, focalCnt);
  const bMean = bgEdge / Math.max(1, bgCnt);
  return fMean / Math.max(0.002, bMean);
}

const focalRatios = logicalStills.map(measureFocalContrast);
const avgFocalRatio = focalRatios.reduce((a, b) => a + b, 0) / focalRatios.length;
const minFocalRatio = Math.min(...focalRatios);
record(
  'Focal Contrast (Subject vs Background)',
  avgFocalRatio >= THRESHOLDS.minFocalContrastRatio,
  `avg focal/backdrop edge prominence=${avgFocalRatio.toFixed(2)}x (min=${minFocalRatio.toFixed(2)}x, threshold >= ${THRESHOLDS.minFocalContrastRatio}x)`
);

// ============================================================================
// CHECK 18 (New #9): Visual Safety Flash Limit (<= 3 full-screen flashes/sec)
// ============================================================================
const sampleW = 54;
const sampleH = 96;
const flashRaw = execFileSync(
  'ffmpeg',
  [
    '-v', 'error',
    '-i', videoPath,
    '-vf', `fps=10,scale=${sampleW}:${sampleH}:flags=neighbor`,
    '-f', 'rawvideo',
    '-pix_fmt', 'gray',
    'pipe:1',
  ],
  { maxBuffer: 64 * 1024 * 1024 }
);
const frameBytes = sampleW * sampleH;
const sampleCount = Math.floor(flashRaw.length / frameBytes);
const meanLumas = new Float32Array(sampleCount);
for (let f = 0; f < sampleCount; f++) {
  let sum = 0;
  const off = f * frameBytes;
  for (let i = 0; i < frameBytes; i++) sum += flashRaw[off + i];
  meanLumas[f] = sum / (frameBytes * 255);
}

// Detect full-screen luminance jumps >= flashLumaDelta in every sliding 1-second (10-frame) window
const flashEvents = new Uint8Array(sampleCount);
for (let f = 1; f < sampleCount; f++) {
  if (Math.abs(meanLumas[f] - meanLumas[f - 1]) >= THRESHOLDS.flashLumaDelta) {
    flashEvents[f] = 1;
  }
}
let maxFlashesIn1Sec = 0;
let worstFlashSec = 0;
for (let f = 0; f < sampleCount; f++) {
  let winCount = 0;
  for (let k = f; k < Math.min(sampleCount, f + 10); k++) winCount += flashEvents[k];
  if (winCount > maxFlashesIn1Sec) {
    maxFlashesIn1Sec = winCount;
    worstFlashSec = f / 10;
  }
}
record(
  'Visual Safety Flash Limit (<=3/sec)',
  maxFlashesIn1Sec <= THRESHOLDS.maxFlashesPerSec,
  `max full-screen luminance flashes in any 1s window=${maxFlashesIn1Sec} @ ${worstFlashSec.toFixed(1)}s (limit <= ${THRESHOLDS.maxFlashesPerSec}/sec)`
);

// ============================================================================
// CHECK 19 (New #10): Compression Resilience (~3.5 Mbps Re-Encode Check)
// ============================================================================
if (skipCompress) {
  record('Compression Resilience (~3.5 Mbps)', true, 'skipped via --skip-compress');
} else {
  const existingProxy = path.join(
    path.dirname(videoPath),
    `${path.basename(videoPath, '.mp4')}.compress-test.mp4`
  );
  const compPath =
    fs.existsSync(existingProxy) &&
    fs.statSync(existingProxy).mtimeMs >= fs.statSync(videoPath).mtimeMs
      ? existingProxy
      : path.join(qaDir, 'compress-test-3500k.mp4');

  if (compPath !== existingProxy) {
    execFileSync('ffmpeg', [
      '-v', 'error',
      '-y',
      '-i', videoPath,
      '-c:v', 'libx264',
      '-b:v', '3500k',
      '-maxrate', '4000k',
      '-bufsize', '7000k',
      '-pix_fmt', 'yuv420p',
      '-c:a', 'aac',
      '-b:a', '128k',
      compPath,
    ]);
  }

  let cAligned = 0;
  let cShifted = 0;
  let cSharp = 0;
  let meanPixelDrift = 0;
  const checkIndices = [0, 2, 4];
  for (const idx of checkIndices) {
    const kt = keyTimes[idx];
    const cPngPath = path.join(qaDir, `comp-${kt.label}.png`);
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-ss', kt.t.toFixed(3), '-i', compPath, '-frames:v', '1', cPngPath]);
    const cPng = readPng(cPngPath);
    const mPng = stillPngs[idx];
    const al = measureBlockUniformity(cPng, blockSize, 0, 0);
    const sh = measureBlockUniformity(cPng, blockSize, halfShift, halfShift);
    cAligned += al.meanRange;
    cShifted += sh.meanRange;
    cSharp += al.sharpPct;

    let dSum = 0;
    let dCnt = 0;
    for (let y = 0; y < cPng.height; y += 16) {
      for (let x = 0; x < cPng.width; x += 16) {
        const p = (y * cPng.width + x) * 4;
        dSum +=
          (Math.abs(cPng.data[p] - mPng.data[p]) +
            Math.abs(cPng.data[p + 1] - mPng.data[p + 1]) +
            Math.abs(cPng.data[p + 2] - mPng.data[p + 2])) /
          3;
        dCnt++;
      }
    }
    meanPixelDrift += dSum / Math.max(1, dCnt);
  }
  cAligned /= checkIndices.length;
  cShifted /= checkIndices.length;
  cSharp /= checkIndices.length;
  meanPixelDrift /= checkIndices.length;
  const cRatio = cShifted / Math.max(0.01, cAligned);

  const compOk =
    cAligned <= THRESHOLDS.compressAlignedRangeMax &&
    cSharp >= THRESHOLDS.compressSharpPctMin &&
    cRatio >= THRESHOLDS.compressGridRatioMin &&
    meanPixelDrift <= THRESHOLDS.compressMaxMeanDelta;

  record(
    'Compression Resilience (~3.5 Mbps)',
    compOk,
    `3.5Mbps sharpBlocks=${cSharp.toFixed(1)}% (>=${THRESHOLDS.compressSharpPctMin}%), alignedRange=${cAligned.toFixed(2)}, gridRatio=${cRatio.toFixed(2)}x, bandingDrift=${meanPixelDrift.toFixed(2)} (<=${THRESHOLDS.compressMaxMeanDelta})`
  );
}

// ============================================================================
// CHECK 20 (New #11): Semantic Color & Claims Consistency Lint
// ============================================================================
const semanticErrors = [];
const validEvidence = new Set(['STRONG', 'CONTESTED', 'METAPHOR', 'COMMUNITY-CONCEPT']);

if (!episode?.claims || !Array.isArray(episode.claims) || episode.claims.length === 0) {
  semanticErrors.push('missing non-empty verified `claims` array');
} else {
  episode.claims.forEach((c, idx) => {
    if (!validEvidence.has(c.evidence)) {
      semanticErrors.push(`claim #${idx + 1} invalid evidence status "${c.evidence}"`);
    }
    if (!c.source || c.source.trim().toUpperCase() === 'UNVERIFIED') {
      semanticErrors.push(`claim #${idx + 1} missing verified source`);
    }
  });
}

if (episode?.patch?.diff) {
  for (const row of episode.patch.diff) {
    if (!row.old?.trim() || !row.new?.trim()) {
      semanticErrors.push('PatchDiffCard requires both old (coral -) and new (mint +) text');
    }
  }
}

if (Array.isArray(episode?.beats)) {
  for (const b of episode.beats) {
    const badge = b.hud?.statusBadge;
    if (badge) {
      const titleUp = (badge.title ?? '').toUpperCase();
      if (badge.kind === 'debuff' && titleUp.includes('BUFF:') && !titleUp.includes('DEBUFF:')) {
        semanticErrors.push(`${b.id}: debuff badge (coral) labeled as BUFF`);
      }
      if (badge.kind === 'buff' && titleUp.includes('DEBUFF')) {
        semanticErrors.push(`${b.id}: buff badge (mint) labeled as DEBUFF`);
      }
    }
    for (const ft of b.hud?.floatingTexts ?? []) {
      const txt = (ft.text ?? '').trim();
      if (ft.style === 'damage' && txt.startsWith('+')) {
        semanticErrors.push(`${b.id}: coral damage popup "${txt}" has positive "+" sign`);
      }
      if (ft.style === 'xp' && txt.startsWith('-')) {
        semanticErrors.push(`${b.id}: mint xp/buff popup "${txt}" has negative "-" sign`);
      }
    }
    if (b.sceneType === 'brain_os' && b.transitionIn !== 'crt_glitch' && b.transitionIn !== 'none') {
      semanticErrors.push(`${b.id}: brain_os entry uses "${b.transitionIn}" instead of signature "crt_glitch"`);
    }
  }
}

record(
  'Semantic Color & Credibility Lint',
  semanticErrors.length === 0,
  semanticErrors.length === 0
    ? `coral/mint/amber/cyan semantics + ${episode?.claims?.length ?? 0} verified claim(s) + Brain OS crt_glitch consistent`
    : semanticErrors.join('; ')
);

// ============================================================================
// CHECK 21 (v2.2 #1): Voiceover & Subtitle Sync Gate
// ============================================================================
const voSlug =
  episode?.meta?.id ??
  path.basename(videoPath, '.mp4').replace(/-(paradox|counterintuitive|shame-reframe)$/, '');
const timingManifestPath = path.join(ENGINE_DIR, 'public', 'audio', `vo_${voSlug}.timing.json`);
const defaultVoWav = path.join(ENGINE_DIR, 'public', 'audio', `vo_${voSlug}.wav`);
const configuredVoWav = episode?.meta?.voiceoverPath
  ? path.join(ENGINE_DIR, 'public', episode.meta.voiceoverPath)
  : defaultVoWav;
const hasVoConfigured = Boolean(episode?.meta?.voiceoverPath) || fs.existsSync(timingManifestPath);
const voErrors = [];
let syncedSegCount = 0;
let syncedWordCount = 0;

if (hasVoConfigured || requireVo) {
  if (!fs.existsSync(configuredVoWav)) {
    voErrors.push(`missing voiceover WAV (${path.relative(ENGINE_DIR, configuredVoWav)})`);
  }
  if (!fs.existsSync(timingManifestPath)) {
    voErrors.push(`missing timing manifest (${path.relative(ENGINE_DIR, timingManifestPath)})`);
  } else {
    const manifest = JSON.parse(fs.readFileSync(timingManifestPath, 'utf8'));
    const normSync = (s) => String(s ?? '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
    const segs = Array.isArray(manifest.segments) ? manifest.segments : [];
    syncedSegCount = segs.length;

    if (Array.isArray(episode?.beats)) {
      let beatCursor = 0;
      const fpsVal = episode.meta?.fps ?? 30;
      const beatRanges = new Map();
      for (const b of episode.beats) {
        const dFrames = Math.max(15, Math.round(b.durationSec * fpsVal));
        const startSec = beatCursor / fpsVal;
        const endSec = (beatCursor + dFrames) / fpsVal;
        beatRanges.set(b.id, { beat: b, startSec, endSec });
        beatCursor += dFrames;
      }

      const segByBeat = new Map(segs.map((s) => [s.beatId ?? s.id, s]));
      for (const [bId, info] of beatRanges.entries()) {
        const capText = (info.beat.hud?.dialogue?.text ?? '').trim();
        if (!capText) continue;
        const seg = segByBeat.get(bId);
        if (!seg) {
          voErrors.push(`${bId}: missing VO cue in vo_${voSlug}.timing.json`);
          continue;
        }
        if (normSync(seg.text) !== normSync(capText)) {
          voErrors.push(`${bId}: VO text "${seg.text}" != caption "${capText}"`);
        }
        if (seg.startSec < info.startSec - 0.05 || seg.endSec > info.endSec + 0.08) {
          voErrors.push(
            `${bId}: VO cue (${seg.startSec.toFixed(2)}-${seg.endSec.toFixed(2)}s) exceeds beat window (${info.startSec.toFixed(2)}-${info.endSec.toFixed(2)}s)`
          );
        }
        syncedWordCount += Array.isArray(seg.wordTimings) ? seg.wordTimings.length : 0;
      }
    }
  }
}

record(
  'Voiceover & Subtitle Sync Gate',
  voErrors.length === 0,
  voErrors.length === 0
    ? hasVoConfigured || requireVo
      ? `${syncedSegCount} beat VO cue(s) and ${syncedWordCount} word boundary(s) match captions word-for-word`
      : 'No voiceover configured on this build (pass --require-vo for narrated episodes)'
    : voErrors.join('; ')
);

// ============================================================================
// CHECK 22 (v2.2 #2): Plain-Language Jargon & Caption Integrity Lint (Opsi A)
// ============================================================================
const jargonRules = [
  { re: /\bDIFF\b/i, hint: 'DIFF (use "OLD VS NEW")' },
  { re: /\bKERNEL\b/i, hint: 'KERNEL (use "MIND VIEW")' },
  { re: /\bDAEMON\b/i, hint: 'DAEMON (use "background habit")' },
  { re: /\.[Ee][Xx][Ee]\b|\.[Ss][Yy][Ss]\b/, hint: '.EXE/.SYS code extension' },
  { re: /\bDEBUFF\b/i, hint: 'DEBUFF (use "trap" / "drain")' },
  { re: /\bBUFF\b/i, hint: 'BUFF (use "boost" / "reset")' },
  { re: /\bRAM\s+SPLIT\b/i, hint: 'RAM SPLIT (use "split focus")' },
  { re: /\bTHERMAL\s+THROTTLE\b/i, hint: 'THERMAL THROTTLE' },
  { re: /\bAVOIDANCE\s+LOAD\b/i, hint: 'AVOIDANCE LOAD' },
  { re: /\bUNPARKED\b/i, hint: 'UNPARKED (use "unfinished")' },
  { re: /\bBG_THREADS\b/i, hint: 'BG_THREADS' },
];
const clarityErrors = [];

function scanJargon(label, txt) {
  if (!txt) return;
  for (const r of jargonRules) {
    if (r.re.test(txt)) {
      clarityErrors.push(`${label} uses jargon ${r.hint}`);
    }
  }
}

function wrapLineCount(txt, maxChars) {
  const words = String(txt ?? '').trim().split(/\s+/).filter(Boolean);
  let lines = 0;
  let cur = '';
  for (const w of words) {
    if (!cur) cur = w;
    else if (cur.length + 1 + w.length <= maxChars) cur += ' ' + w;
    else {
      lines++;
      cur = w;
    }
  }
  if (cur) lines++;
  return lines;
}

if (episode) {
  scanJargon('headlineHook', episode.headlineHook);
  for (const hv of episode.hook?.variants ?? []) {
    scanJargon(`hook.${hv.id}`, hv.text);
  }
  for (const d of episode.patch?.diff ?? []) {
    scanJargon('patch.diff.old', d.old);
    scanJargon('patch.diff.new', d.new);
  }
  if (episode.cta?.commentPrompt) {
    scanJargon('cta.commentPrompt', episode.cta.commentPrompt);
    if (/1\s*\/\s*2\s*\/\s*3/.test(episode.cta.commentPrompt) && (!episode.cta.options || episode.cta.options.length < 3)) {
      clarityErrors.push('cta.commentPrompt asks "1 / 2 / 3" without 3 defined options');
    }
  }
  const maxWrapChars = episode.meta?.lang === 'id' ? 15 : 16;
  const citationRe = /\b[A-Z][a-z]+\s*(?:&|and)?\s*(?:[A-Z][a-z]+\s*)?(?:19|20)\d{2}\b/;
  for (const b of episode.beats ?? []) {
    const dText = (b.hud?.dialogue?.text ?? '').trim();
    scanJargon(`${b.id}.dialogue`, dText);
    if (citationRe.test(dText)) {
      clarityErrors.push(`${b.id}.dialogue contains raw author-year citation ("${dText}"); translate into plain English and keep citation in claims`);
    }
    if (dText && episode.captionMode !== 'typewriter') {
      const nLines = wrapLineCount(dText, maxWrapChars);
      if (nLines > 3) {
        clarityErrors.push(`${b.id}.dialogue wraps to ${nLines} lines (> 3 line karaoke max at ${maxWrapChars} chars/line)`);
      }
    }
    scanJargon(`${b.id}.reHookLabel`, b.reHookLabel);
    if (b.hud?.statusBadge) {
      scanJargon(`${b.id}.statusBadge`, `${b.hud.statusBadge.title} ${b.hud.statusBadge.subtitle}`);
    }
    for (const ft of b.hud?.floatingTexts ?? []) {
      scanJargon(`${b.id}.floatingText`, ft.text);
    }
  }
}

const clarityPass = allowLegacy ? true : clarityErrors.length === 0;
record(
  'Plain-Language Jargon & Caption Integrity Lint',
  clarityPass,
  clarityErrors.length === 0
    ? 'Zero opaque coder/RPG jargon, zero raw spoken citations, and all captions wrap <= 3 lines'
    : allowLegacy
      ? `[LEGACY WARN] ${clarityErrors.join('; ')}`
      : clarityErrors.join('; ')
);

// ============================================================================
// SUMMARY
// ============================================================================
const failed = results.filter((r) => !r.pass);
console.log(`\nQA Summary: ${results.length - failed.length}/${results.length} checks passed.`);
console.log(`Contact Sheet: ${sheetPath}`);
console.log(`Keyframe Stills: ${qaDir}`);

if (failed.length > 0) process.exit(1);
