#!/usr/bin/env node
/**
 * Unified CLI renderer for Human OS Pixel Explainer (v2.1):
 * - Flagship bespoke episode slug:
 *     node scripts/render-episode.mjs wall-of-awful [--hq] [--cover] [--compress-test] [--hook-variant <id>]
 * - Standard JSON episode blueprint:
 *     node scripts/render-episode.mjs episodes/attention-residue.episode.json [--hq] [--cover] [--compress-test] [--hook-variant <id>]
 *
 * Enforces Science Claims Gate: fails if `claims` is empty or any claim lacks a verified `source`
 * (pass `--allow-legacy` only when testing v1 legacy blueprints without claims).
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ENGINE_DIR = path.resolve(__dirname, '..');

// Map bespoke Flagship episode slugs -> Remotion Composition IDs & metadata paths
const BESPOKE_MAP = {
  'wall-of-awful': {
    compositionId: 'WallOfAwful',
    totalFrames: 1050,
    configFile: path.join(ENGINE_DIR, 'src', 'episodes', 'wall-of-awful', 'episode.config.ts'),
    cover: {
      title: 'WHY A 5-MIN TASK FEELS LIKE A FINAL BOSS',
      subtitle: 'THE WALL OF AWFUL // 60S PATCH',
      episodeNo: 1,
      patchVersion: 'PATCH v2.1',
      biome: 'jrpg_battle_arena',
      palette: 'obsidian-boss-arena',
    },
  },
};

function parseArgs(argv) {
  const args = {
    target: null,
    outPath: null,
    safeGuides: false,
    stillsOnly: false,
    hookVariant: null,
    cover: false,
    hq: false,
    compressTest: false,
    allowLegacy: false,
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--out' && argv[i + 1]) args.outPath = argv[++i];
    else if (a === '--hook-variant' && argv[i + 1]) args.hookVariant = argv[++i];
    else if (a === '--safe-guides') args.safeGuides = true;
    else if (a === '--stills-only') args.stillsOnly = true;
    else if (a === '--cover') args.cover = true;
    else if (a === '--hq') args.hq = true;
    else if (a === '--compress-test') args.compressTest = true;
    else if (a === '--allow-legacy') args.allowLegacy = true;
    else if (!a.startsWith('-')) args.target = a;
  }
  return args;
}

function validateClaims(claims, label, allowLegacy) {
  if (!Array.isArray(claims) || claims.length === 0) {
    if (allowLegacy) {
      console.warn(`[WARN] Legacy mode: skipping empty claims check for ${label}`);
      return;
    }
    console.error(
      `FAIL [Claims Gate]: "${label}" has no scientific claims declared. Add at least one verified claim with a primary source (see references/science-claims-register.md).`
    );
    process.exit(1);
  }
  for (let i = 0; i < claims.length; i++) {
    const c = claims[i];
    const src = typeof c?.source === 'string' ? c.source.trim() : '';
    if (!src || src.toUpperCase() === 'UNVERIFIED') {
      console.error(
        `FAIL [Claims Gate]: Claim #${i + 1} ("${c?.text ?? 'unnamed'}") in "${label}" is missing a verified source.`
      );
      process.exit(1);
    }
  }
  console.log(`[Claims Gate] PASS: ${claims.length} verified claim(s) validated for "${label}".`);
}

function extractBespokeClaimsFromConfig(configFile) {
  if (!configFile || !fs.existsSync(configFile)) return [];
  const src = fs.readFileSync(configFile, 'utf8');
  const claimsBlock = src.match(/claims\s*:\s*\[([\s\S]*?)\]\s*(?:as\s+const)?\s*,/);
  if (!claimsBlock) return [];
  const entries = [];
  const objMatches = claimsBlock[1].matchAll(/\{([\s\S]*?)\}/g);
  for (const m of objMatches) {
    const body = m[1];
    const textM = body.match(/text\s*:\s*['"`]([^'"`]+)['"`]/);
    const sourceM = body.match(/source\s*:\s*['"`]([^'"`]+)['"`]/);
    const evidenceM = body.match(/evidence\s*:\s*['"`]([^'"`]+)['"`]/);
    entries.push({
      text: textM?.[1] ?? '',
      source: sourceM?.[1] ?? '',
      evidence: evidenceM?.[1] ?? '',
    });
  }
  return entries;
}

const args = parseArgs(process.argv.slice(2));
if (!args.target) {
  console.error(
    'Usage: node scripts/render-episode.mjs <episode-slug | episode.json> [--out <path.mp4>] [--hook-variant <id>] [--cover] [--hq] [--compress-test] [--safe-guides] [--stills-only]'
  );
  process.exit(1);
}

// Ensure procedural chiptune audio assets (including 1s sound logo) are up to date
const audioMarker = path.join(ENGINE_DIR, 'public', 'audio', 'human_os_logo.wav');
if (!fs.existsSync(audioMarker)) {
  console.log('Synthesizing procedural chiptune SFX, Sound Logo & BGM WAV files...');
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
let slugName = args.target;
let coverProps = null;

if (BESPOKE_MAP[args.target]) {
  const cfg = BESPOKE_MAP[args.target];
  const bespokeClaims = extractBespokeClaimsFromConfig(cfg.configFile);
  validateClaims(bespokeClaims, args.target, args.allowLegacy);

  compositionId = cfg.compositionId;
  totalFrames = cfg.totalFrames;
  slugName = args.target;
  propsFile = path.join(outDir, `.props-${args.target}.json`);
  fs.writeFileSync(
    propsFile,
    JSON.stringify(
      {
        showSafeGuides: args.safeGuides,
        ...(args.hookVariant ? { hookVariantId: args.hookVariant } : {}),
      },
      null,
      2
    )
  );
  outMp4 = args.outPath
    ? path.resolve(ENGINE_DIR, args.outPath)
    : path.join(outDir, `${args.target}${args.hookVariant ? `-${args.hookVariant}` : ''}.mp4`);
  coverProps = { ...cfg.cover, showSafeGuides: args.safeGuides };
} else {
  const episodeAbs = path.resolve(ENGINE_DIR, args.target);
  if (!fs.existsSync(episodeAbs)) {
    console.error(`Unknown episode slug or missing file: ${args.target}`);
    process.exit(1);
  }
  const episode = JSON.parse(fs.readFileSync(episodeAbs, 'utf8'));
  validateClaims(episode.claims, episode.meta?.id ?? args.target, args.allowLegacy);

  // Hydrate & validate word-synced Voiceover timing manifest when present
  const voSlug = episode.meta?.id ?? path.basename(episodeAbs, '.episode.json');
  const timingJsonPath = path.join(ENGINE_DIR, 'public', 'audio', `vo_${voSlug}.timing.json`);
  const voWavPath = path.join(ENGINE_DIR, 'public', 'audio', `vo_${voSlug}.wav`);
  if (fs.existsSync(timingJsonPath)) {
    const manifest = JSON.parse(fs.readFileSync(timingJsonPath, 'utf8'));
    const normSync = (s) => String(s ?? '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
    const beatMap = new Map((episode.beats ?? []).map((b) => [b.id, b]));
    for (const seg of manifest.segments ?? []) {
      const b = beatMap.get(seg.beatId ?? seg.id);
      if (b && normSync(b.hud?.dialogue?.text) !== normSync(seg.text)) {
        console.error(
          `FAIL [VO Sync Gate]: Beat "${b.id}" caption text ("${b.hud?.dialogue?.text}") does not match voiceover timing manifest ("${seg.text}"). Re-run: node scripts/generate-voiceover.mjs ${args.target}`
        );
        process.exit(1);
      }
    }
    if (!episode.meta.voiceoverPath && fs.existsSync(voWavPath)) {
      episode.meta.voiceoverPath = manifest.audioFile ?? `audio/vo_${voSlug}.wav`;
    }
    episode.voiceoverSegments = manifest.segments;
    console.log(`[VO Sync Gate] PASS: Hydrated ${(manifest.segments ?? []).length} word-synced cue(s) from ${path.basename(timingJsonPath)}.`);
  } else if (episode.meta?.voiceoverPath && !args.allowLegacy) {
    console.error(
      `FAIL [VO Sync Gate]: meta.voiceoverPath is set ("${episode.meta.voiceoverPath}") but missing timing manifest ${timingJsonPath}. Run: node scripts/generate-voiceover.mjs ${args.target}`
    );
    process.exit(1);
  }

  if (args.safeGuides) episode.meta.showSafeGuides = true;
  if (args.hookVariant && episode.hook?.variants) {
    const match = episode.hook.variants.find((v) => v.id === args.hookVariant);
    if (!match) {
      const avail = episode.hook.variants.map((v) => v.id).join(', ');
      console.error(`FAIL: Unknown --hook-variant "${args.hookVariant}". Available: ${avail}`);
      process.exit(1);
    }
    episode.headlineHook = match.text;
    console.log(`[Hook Variant] Selected "${match.id}" (${match.style}): "${match.text}"`);
  }

  compositionId = 'HumanOsEpisode';
  slugName = episode.meta.id;
  totalFrames = Math.round(
    episode.beats.reduce((acc, b) => acc + b.durationSec, 0) * (episode.meta.fps ?? 30)
  );
  propsFile = path.join(outDir, `.props-${episode.meta.id}.json`);
  fs.writeFileSync(
    propsFile,
    JSON.stringify(
      {
        episode,
        ...(args.hookVariant ? { hookVariantId: args.hookVariant } : {}),
      },
      null,
      2
    )
  );
  outMp4 = args.outPath
    ? path.resolve(ENGINE_DIR, args.outPath)
    : path.join(outDir, `${episode.meta.id}${args.hookVariant ? `-${args.hookVariant}` : ''}.mp4`);

  const primaryHook =
    episode.headlineHook ??
    episode.hook?.variants?.find((v) => v.id === episode.hook?.primaryId)?.text ??
    episode.meta.title;
  coverProps = {
    title: primaryHook,
    subtitle: episode.patch
      ? `${episode.patch.durationSec}S BRAIN RESET`
      : '60S BRAIN RESET',
    episodeNo: episode.series?.episodeNo ?? 1,
    patchVersion: episode.series?.patchVersion ?? 'FIX v2.2',
    biome: episode.beats[0]?.biome ?? 'cozy_desk_hallway',
    palette: episode.beats[0]?.palette ?? 'cozy-midnight-desk',
    showSafeGuides: args.safeGuides,
  };
}

// Optional --cover render (dedicated 1080x1920 CoverFrame PNG)
if (args.cover && coverProps) {
  const coverPropsFile = path.join(outDir, `.cover-${slugName}.json`);
  const coverPng = path.join(
    path.dirname(outMp4),
    `${path.basename(outMp4, '.mp4')}.cover.png`
  );
  fs.writeFileSync(coverPropsFile, JSON.stringify(coverProps, null, 2));
  console.log(`Rendering CoverFrame -> ${coverPng}`);
  runRemotion([
    'still',
    'src/index.ts',
    'HumanOsCover',
    coverPng,
    '--frame=0',
    `--props=${coverPropsFile}`,
  ]);
}

if (args.stillsOnly) {
  const frames = [
    0,
    90,
    Math.round(totalFrames * 0.35),
    Math.round(totalFrames * 0.65),
    Math.max(0, totalFrames - 30),
  ];
  const stillDir = path.join(outDir, `${path.basename(outMp4, '.mp4')}-stills`);
  fs.mkdirSync(stillDir, { recursive: true });
  for (const f of frames) {
    const target = path.join(stillDir, `frame-${String(f).padStart(4, '0')}.png`);
    runRemotion(['still', 'src/index.ts', compositionId, target, `--frame=${f}`, `--props=${propsFile}`]);
  }
  console.log(`Stills written to: ${stillDir}`);
} else {
  const crf = args.hq ? '14' : '18';
  console.log(`Rendering [${compositionId}] (CRF ${crf}${args.hq ? ' HQ' : ''}) -> ${outMp4}`);
  runRemotion([
    'render',
    'src/index.ts',
    compositionId,
    outMp4,
    `--props=${propsFile}`,
    `--crf=${crf}`,
    '--concurrency=4',
  ]);
  console.log(`\nRender complete: ${outMp4}`);

  // Optional --compress-test: simulate TikTok/Reels ~3.5 Mbps recompression
  if (args.compressTest) {
    const compMp4 = path.join(
      path.dirname(outMp4),
      `${path.basename(outMp4, '.mp4')}.compress-test.mp4`
    );
    console.log(`Running platform compression stress re-encode (~3.5 Mbps) -> ${compMp4}`);
    execFileSync(
      'ffmpeg',
      [
        '-v',
        'error',
        '-y',
        '-i',
        outMp4,
        '-c:v',
        'libx264',
        '-b:v',
        '3500k',
        '-maxrate',
        '4000k',
        '-bufsize',
        '7000k',
        '-pix_fmt',
        'yuv420p',
        '-c:a',
        'aac',
        '-b:a',
        '128k',
        compMp4,
      ],
      { stdio: 'inherit' }
    );
    console.log(`Compression test proxy written: ${compMp4}`);
  }
}
