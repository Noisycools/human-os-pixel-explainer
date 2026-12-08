#!/usr/bin/env node
/**
 * Free Neural Voiceover Generator (via uvx edge-tts + ffmpeg beat-accurate assembly).
 *
 * Generates beat-timed narrator WAV tracks in public/audio/vo_<slug>.wav
 * with automatic silence trimming, safe tempo-fitting inside each beat window,
 * and normalized broadcast loudness (-16 LUFS / -1.5 dBTP).
 *
 * Usage:
 *   node scripts/generate-voiceover.mjs [episode-slug] [--voice en-US-AndrewMultilingualNeural] [--rate +4%]
 *   node scripts/generate-voiceover.mjs --all
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ENGINE_DIR = path.resolve(__dirname, '..');
const AUDIO_OUT_DIR = path.join(ENGINE_DIR, 'public', 'audio');
const TMP_DIR = path.join(ENGINE_DIR, 'out', '.vo-tmp');
fs.mkdirSync(AUDIO_OUT_DIR, { recursive: true });
fs.mkdirSync(TMP_DIR, { recursive: true });

// Curated beat-synced narrator scripts matching on-screen captions & scene cuts
const EPISODE_VO_SCRIPTS = {
  'exhausted-doing-nothing': {
    totalSec: 60.0,
    defaultVoice: 'en-US-AndrewNeural',
    defaultRate: '+5%',
    cues: [
      {
        id: 'act1-hook',
        atSec: 0.2,
        maxDurSec: 3.35,
        text: 'Did nothing all day... so why is your stamina at zero?',
      },
      {
        id: 'act1-marathon',
        atSec: 3.85,
        maxDurSec: 3.9,
        text: 'Your body rested. Meanwhile, your brain ran a marathon.',
      },
      {
        id: 'act1-taskmgr',
        atSec: 7.95,
        maxDurSec: 3.7,
        text: "Bug detected. Let's open Task Manager and find the leak.",
      },
      {
        id: 'act2-openloops',
        atSec: 12.4,
        maxDurSec: 4.65,
        text: 'Drain one: Open loops. Unfinished tasks stay active, eating background RAM.',
      },
      {
        id: 'act2-zeigarnik',
        atSec: 17.55,
        maxDurSec: 3.15,
        text: 'Zeigarnik Effect: ignoring tasks spawns more anxious loops.',
      },
      {
        id: 'act2-pings',
        atSec: 20.85,
        maxDurSec: 3.05,
        text: 'Your brain keeps pinging. Zero rest at ninety nine percent RAM.',
      },
      {
        id: 'act3a-guilty',
        atSec: 24.45,
        maxDurSec: 4.3,
        text: 'Drain two: Guilty rest. You sit on the couch, thinking, I should be working.',
      },
      {
        id: 'act3a-double',
        atSec: 29.0,
        maxDurSec: 4.7,
        text: 'Not working and not resting burns double fuel, until you give in and scroll.',
      },
      {
        id: 'act3b-slot',
        atSec: 34.3,
        maxDurSec: 4.65,
        text: 'Drain three: Fake rest. Doomscrolling feels passive, yet it floods your brain.',
      },
      {
        id: 'act3b-crash',
        atSec: 39.35,
        maxDurSec: 4.4,
        text: 'Fast novelty spikes your dopamine, then crashes your baseline energy.',
      },
      {
        id: 'act4a-patch',
        atSec: 44.3,
        maxDurSec: 3.55,
        text: 'Here is the three step patch. Offload every open loop onto paper.',
      },
      {
        id: 'act4a-cleared',
        atSec: 48.25,
        maxDurSec: 3.55,
        text: 'RAM cleared. Your brain stops pinging, and true recharge begins.',
      },
      {
        id: 'act4b-rest',
        atSec: 52.35,
        maxDurSec: 3.55,
        text: 'Real rest has zero guilt, and zero open tabs.',
      },
      {
        id: 'act4b-bridge',
        atSec: 56.25,
        maxDurSec: 3.45,
        text: "Close your loops tonight... or tomorrow you'll wake up asking:",
      },
    ],
  },
  'wall-of-awful': {
    totalSec: 35.0,
    defaultVoice: 'en-US-AndrewNeural',
    defaultRate: '+6%',
    cues: [
      {
        id: 'act1-easy',
        atSec: 0.2,
        maxDurSec: 2.35,
        text: 'Just one five minute email... easy, right?',
      },
      {
        id: 'act1-boss',
        atSec: 2.75,
        maxDurSec: 4.9,
        text: 'So why does a five minute task feel like fighting a final boss?',
      },
      {
        id: 'act2-reject',
        atSec: 11.4,
        maxDurSec: 5.2,
        text: "Friction blocked. It's not laziness. Your brain detects emotional danger.",
      },
      {
        id: 'act3-wall',
        atSec: 17.35,
        maxDurSec: 4.05,
        text: 'Psychologists call this the Wall of Awful. Emotions block action.',
      },
      {
        id: 'act3-bricks',
        atSec: 21.65,
        maxDurSec: 4.05,
        text: 'Every past awkward moment adds one more heavy brick.',
      },
      {
        id: 'act4-shatter',
        atSec: 26.35,
        maxDurSec: 3.7,
        text: 'Throw one ugly draft, and watch the whole wall shatter.',
      },
      {
        id: 'act4-victory',
        atSec: 30.55,
        maxDurSec: 4.15,
        text: "Lower the bar to start... or next time you'll say:",
      },
    ],
  },
};

function parseArgs(argv) {
  const out = { slugs: [], voice: null, rate: null, pitch: null, all: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--all') out.all = true;
    else if (a === '--voice' && argv[i + 1]) out.voice = argv[++i];
    else if (a === '--rate' && argv[i + 1]) out.rate = argv[++i];
    else if (a === '--pitch' && argv[i + 1]) out.pitch = argv[++i];
    else if (!a.startsWith('-')) out.slugs.push(a);
  }
  if (out.all) out.slugs = Object.keys(EPISODE_VO_SCRIPTS);
  if (!out.slugs.length) out.slugs = ['exhausted-doing-nothing'];
  return out;
}

function probeDuration(filePath) {
  const raw = execFileSync(
    'ffprobe',
    ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=noprint_wrappers=1:nokey=1', filePath],
    { encoding: 'utf8' }
  ).trim();
  return parseFloat(raw);
}

function synthLine(text, outMp3, voice, rate, pitch) {
  const candidates = [voice, 'en-US-BrianNeural', 'en-US-GuyNeural'].filter(
    (v, i, a) => Boolean(v) && a.indexOf(v) === i
  );
  for (const v of candidates) {
    for (let attempt = 1; attempt <= 2; attempt++) {
      const args = ['edge-tts', '--voice', v, '--rate', rate, '--text', text, '--write-media', outMp3];
      if (pitch) args.splice(5, 0, '--pitch', pitch);
      const res = spawnSync('uvx', args, { stdio: 'inherit' });
      if (res.status === 0 && fs.existsSync(outMp3) && fs.statSync(outMp3).size > 200) {
        return;
      }
    }
  }
  throw new Error(`uvx edge-tts failed for cue: "${text}"`);
}

function generateEpisodeVoiceover(slug, overrides) {
  const spec = EPISODE_VO_SCRIPTS[slug];
  if (!spec) {
    throw new Error(`No voiceover script found for "${slug}". Available: ${Object.keys(EPISODE_VO_SCRIPTS).join(', ')}`);
  }

  const voice = overrides.voice ?? spec.defaultVoice;
  const rate = overrides.rate ?? spec.defaultRate;
  const pitch = overrides.pitch ?? spec.defaultPitch ?? null;
  const epTmp = path.join(TMP_DIR, slug);
  fs.mkdirSync(epTmp, { recursive: true });

  console.log(`\n=== Generating Neural TTS Voiceover: ${slug} (${voice}, rate=${rate}${pitch ? `, pitch=${pitch}` : ''}) ===`);

  const preparedClips = [];
  for (const cue of spec.cues) {
    const rawMp3 = path.join(epTmp, `${cue.id}.raw.mp3`);
    const trimWav = path.join(epTmp, `${cue.id}.trim.wav`);
    const fitWav = path.join(epTmp, `${cue.id}.fit.wav`);

    synthLine(cue.text, rawMp3, voice, rate, pitch);

    // Strip leading/trailing silence and convert to 44.1 kHz mono WAV
    execFileSync('ffmpeg', [
      '-v', 'error', '-y',
      '-i', rawMp3,
      '-af', 'silenceremove=start_periods=1:start_duration=0.02:start_threshold=-42dB,areverse,silenceremove=start_periods=1:start_duration=0.02:start_threshold=-42dB,areverse,aresample=44100',
      '-ac', '1',
      trimWav,
    ]);

    let dur = probeDuration(trimWav);
    let tempo = 1.0;
    if (dur > cue.maxDurSec) {
      // Gentle pitch-preserving tempo fit so cue never runs past its scene cut
      tempo = Math.min(1.38, dur / cue.maxDurSec + 0.03);
      execFileSync('ffmpeg', [
        '-v', 'error', '-y',
        '-i', trimWav,
        '-af', `atempo=${tempo.toFixed(3)},afade=t=in:st=0:d=0.015,afade=t=out:st=${Math.max(0, (dur / tempo) - 0.03).toFixed(3)}:d=0.03`,
        fitWav,
      ]);
      dur = probeDuration(fitWav);
    } else {
      execFileSync('ffmpeg', [
        '-v', 'error', '-y',
        '-i', trimWav,
        '-af', `afade=t=in:st=0:d=0.015,afade=t=out:st=${Math.max(0, dur - 0.03).toFixed(3)}:d=0.03`,
        fitWav,
      ]);
    }

    const endSec = cue.atSec + dur;
    console.log(
      `  [${cue.id}] @ ${cue.atSec.toFixed(2)}s -> ${endSec.toFixed(2)}s (dur=${dur.toFixed(2)}s / max=${cue.maxDurSec.toFixed(2)}s${tempo > 1 ? `, tempo=${tempo.toFixed(2)}x` : ''})`
    );
    preparedClips.push({ ...cue, wavPath: fitWav, durSec: dur, endSec });
  }

  // Mix all beat-timed clips onto a silent canvas of exact episode duration + crisp voice presence EQ & loudnorm
  const outWav = path.join(AUDIO_OUT_DIR, `vo_${slug}.wav`);
  const inputs = ['-f', 'lavfi', '-t', spec.totalSec.toFixed(3), '-i', 'anullsrc=r=44100:cl=mono'];
  const filters = [];
  const mixLabels = ['[0:a]'];

  preparedClips.forEach((clip, idx) => {
    inputs.push('-i', clip.wavPath);
    const delayMs = Math.round(clip.atSec * 1000);
    const lbl = `[c${idx}]`;
    filters.push(`[${idx + 1}:a]adelay=${delayMs}|${delayMs}${lbl}`);
    mixLabels.push(lbl);
  });

  // High-pass @ 85Hz + gentle 3kHz presence + loudnorm (-16 LUFS, -1.5 dBTP)
  filters.push(
    `${mixLabels.join('')}amix=inputs=${preparedClips.length + 1}:normalize=0:duration=first,` +
    `highpass=f=85,equalizer=f=3100:t=q:w=1.2:g=2.5,` +
    `acompressor=threshold=-18dB:ratio=3:attack=8:release=120,` +
    `loudnorm=I=-16:TP=-1.5:LRA=8[out]`
  );

  execFileSync('ffmpeg', [
    '-v', 'error', '-y',
    ...inputs,
    '-filter_complex', filters.join(';'),
    '-map', '[out]',
    '-c:a', 'pcm_s16le',
    '-ar', '44100',
    '-ac', '1',
    outWav,
  ]);

  // Write speech ducking & subtitle timing manifest
  const manifestPath = path.join(AUDIO_OUT_DIR, `vo_${slug}.timing.json`);
  const manifest = {
    slug,
    voice,
    totalSec: spec.totalSec,
    audioFile: `audio/vo_${slug}.wav`,
    segments: preparedClips.map((c) => ({
      id: c.id,
      startSec: Number(c.atSec.toFixed(3)),
      endSec: Number(c.endSec.toFixed(3)),
      text: c.text,
    })),
  };
  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
  console.log(`Wrote: ${outWav} (${probeDuration(outWav).toFixed(2)}s)`);
  console.log(`Timing manifest: ${manifestPath}`);
}

const args = parseArgs(process.argv.slice(2));
for (const slug of args.slugs) {
  generateEpisodeVoiceover(slug, args);
}
