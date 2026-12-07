#!/usr/bin/env node
/**
 * Unified CLI renderer for Human OS Pixel Explainer:
 * - Bespoke episode slug (recommended):
 *     node scripts/render-episode.mjs wall-of-awful [--out out/video.mp4] [--safe-guides] [--stills-only]
 * - Legacy JSON episode blueprint:
 *     node scripts/render-episode.mjs episodes/hidden-stamina-bug.episode.json
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ENGINE_DIR = path.resolve(__dirname, '..');

// Map bespoke episode slugs -> Remotion Composition IDs
const BESPOKE_MAP = {
  'wall-of-awful': { compositionId: 'WallOfAwful', totalFrames: 1050 },
};

function parseArgs(argv) {
  const args = { target: null, outPath: null, safeGuides: false, stillsOnly: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--out' && argv[i + 1]) args.outPath = argv[++i];
    else if (a === '--safe-guides') args.safeGuides = true;
    else if (a === '--stills-only') args.stillsOnly = true;
    else if (!a.startsWith('-')) args.target = a;
  }
  return args;
}

const args = parseArgs(process.argv.slice(2));
if (!args.target) {
  console.error('Usage: node scripts/render-episode.mjs <episode-slug | episode.json> [--out <path.mp4>] [--safe-guides] [--stills-only]');
  process.exit(1);
}

// Ensure procedural chiptune audio assets are up to date
const audioMarker = path.join(ENGINE_DIR, 'public', 'audio', 'bgm_boss_chiptune.wav');
if (!fs.existsSync(audioMarker)) {
  console.log('Synthesizing procedural chiptune SFX & BGM WAV files...');
  execFileSync(process.execPath, [path.join(ENGINE_DIR, 'scripts', 'generate-audio.mjs')], {
    cwd: ENGINE_DIR,
    stdio: 'inherit',
  });
}

const outDir = path.join(ENGINE_DIR, 'out');
fs.mkdirSync(outDir, { recursive: true });

const remotionBin =
  process.platform === 'win32'
    ? path.join(ENGINE_DIR, 'node_modules', '.bin', 'remotion.cmd')
    : path.join(ENGINE_DIR, 'node_modules', '.bin', 'remotion');

function runRemotion(remotionArgs) {
  const res =
    process.platform === 'win32'
      ? spawnSync('cmd.exe', ['/c', remotionBin, ...remotionArgs], {
          cwd: ENGINE_DIR,
          stdio: 'inherit',
        })
      : spawnSync(remotionBin, remotionArgs, {
          cwd: ENGINE_DIR,
          stdio: 'inherit',
        });
  if (res.status !== 0) process.exit(res.status ?? 1);
}

let compositionId;
let propsFile;
let outMp4;
let totalFrames = 900;

if (BESPOKE_MAP[args.target]) {
  const cfg = BESPOKE_MAP[args.target];
  compositionId = cfg.compositionId;
  totalFrames = cfg.totalFrames;
  propsFile = path.join(outDir, `.props-${args.target}.json`);
  fs.writeFileSync(propsFile, JSON.stringify({ showSafeGuides: args.safeGuides }, null, 2));
  outMp4 = args.outPath
    ? path.resolve(ENGINE_DIR, args.outPath)
    : path.join(outDir, `${args.target}.mp4`);
} else {
  const episodeAbs = path.resolve(ENGINE_DIR, args.target);
  if (!fs.existsSync(episodeAbs)) {
    console.error(`Unknown episode slug or missing file: ${args.target}`);
    process.exit(1);
  }
  const episode = JSON.parse(fs.readFileSync(episodeAbs, 'utf8'));
  if (args.safeGuides) episode.meta.showSafeGuides = true;
  compositionId = 'HumanOsEpisode';
  totalFrames = Math.round(
    episode.beats.reduce((acc, b) => acc + b.durationSec, 0) * (episode.meta.fps ?? 30)
  );
  propsFile = path.join(outDir, `.props-${episode.meta.id}.json`);
  fs.writeFileSync(propsFile, JSON.stringify({ episode }, null, 2));
  outMp4 = args.outPath
    ? path.resolve(ENGINE_DIR, args.outPath)
    : path.join(outDir, `${episode.meta.id}.mp4`);
}

if (args.stillsOnly) {
  const frames = [0, 90, Math.round(totalFrames * 0.35), Math.round(totalFrames * 0.65), Math.max(0, totalFrames - 30)];
  const stillDir = path.join(outDir, `${path.basename(outMp4, '.mp4')}-stills`);
  fs.mkdirSync(stillDir, { recursive: true });
  for (const f of frames) {
    const target = path.join(stillDir, `frame-${String(f).padStart(4, '0')}.png`);
    runRemotion(['still', 'src/index.ts', compositionId, target, `--frame=${f}`, `--props=${propsFile}`]);
  }
  console.log(`Stills written to: ${stillDir}`);
} else {
  console.log(`Rendering [${compositionId}] -> ${outMp4}`);
  runRemotion([
    'render',
    'src/index.ts',
    compositionId,
    outMp4,
    `--props=${propsFile}`,
    '--concurrency=4',
  ]);
  console.log(`\nRender complete: ${outMp4}`);
}
