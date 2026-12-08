#!/usr/bin/env node
/**
 * Free Neural Voiceover Generator (via uvx edge-tts + WordBoundary timestamps + ffmpeg beat-accurate assembly).
 *
 * Single Source of Truth: reads `beat.hud.dialogue.text` directly from an episode JSON blueprint
 * (or bespoke episode script) so spoken narration and on-screen karaoke captions match word-for-word,
 * and captures WordBoundary timestamps into `public/audio/vo_<slug>.timing.json`.
 *
 * Usage:
 *   node scripts/generate-voiceover.mjs episodes/<slug>.episode.json [--voice en-US-AndrewNeural] [--rate +4%] [--sync-episode]
 *   node scripts/generate-voiceover.mjs <slug> [--all]
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ENGINE_DIR = path.resolve(__dirname, '..');
const EPISODES_DIR = path.join(ENGINE_DIR, 'episodes');
const AUDIO_OUT_DIR = path.join(ENGINE_DIR, 'public', 'audio');
const TMP_DIR = path.join(ENGINE_DIR, 'out', '.vo-tmp');
fs.mkdirSync(AUDIO_OUT_DIR, { recursive: true });
fs.mkdirSync(TMP_DIR, { recursive: true });

// Optional bespoke / legacy episode scripts when no <slug>.episode.json exists
const LEGACY_VO_SCRIPTS = {
  'exhausted-doing-nothing': {
    totalSec: 60.0,
    defaultVoice: 'en-US-AndrewNeural',
    defaultRate: '+5%',
    cues: [
      { id: 'act1-hook', atSec: 0.2, maxDurSec: 3.35, text: 'Did nothing all day... so why is your stamina at zero?' },
      { id: 'act1-marathon', atSec: 3.85, maxDurSec: 3.9, text: 'Your body rested. Meanwhile, your brain ran a marathon.' },
      { id: 'act1-taskmgr', atSec: 7.95, maxDurSec: 3.7, text: "Bug detected. Let's open Task Manager and find the leak." },
      { id: 'act2-openloops', atSec: 12.4, maxDurSec: 4.65, text: 'Drain one: Open loops. Unfinished tasks stay active, eating background RAM.' },
      { id: 'act2-zeigarnik', atSec: 17.55, maxDurSec: 3.15, text: 'Zeigarnik Effect: ignoring tasks spawns more anxious loops.' },
      { id: 'act2-pings', atSec: 20.85, maxDurSec: 3.05, text: 'Your brain keeps pinging. Zero rest at ninety nine percent RAM.' },
      { id: 'act3a-guilty', atSec: 24.45, maxDurSec: 4.3, text: 'Drain two: Guilty rest. You sit on the couch, thinking, I should be working.' },
      { id: 'act3a-double', atSec: 29.0, maxDurSec: 4.7, text: 'Not working and not resting burns double fuel, until you give in and scroll.' },
      { id: 'act3b-slot', atSec: 34.3, maxDurSec: 4.65, text: 'Drain three: Fake rest. Doomscrolling feels passive, yet it floods your brain.' },
      { id: 'act3b-crash', atSec: 39.35, maxDurSec: 4.4, text: 'Fast novelty spikes your dopamine, then crashes your baseline energy.' },
      { id: 'act4a-patch', atSec: 44.3, maxDurSec: 3.55, text: 'Here is the three step patch. Offload every open loop onto paper.' },
      { id: 'act4a-cleared', atSec: 48.25, maxDurSec: 3.55, text: 'RAM cleared. Your brain stops pinging, and true recharge begins.' },
      { id: 'act4b-rest', atSec: 52.35, maxDurSec: 3.55, text: 'Real rest has zero guilt, and zero open tabs.' },
      { id: 'act4b-bridge', atSec: 56.25, maxDurSec: 3.45, text: "Close your loops tonight... or tomorrow you'll wake up asking:" },
    ],
  },
};

function parseArgs(argv) {
  const out = { targets: [], voice: null, rate: null, pitch: null, all: false, syncEpisode: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--all') out.all = true;
    else if (a === '--sync-episode') out.syncEpisode = true;
    else if (a === '--voice' && argv[i + 1]) out.voice = argv[++i];
    else if (a === '--rate' && argv[i + 1]) out.rate = argv[++i];
    else if (a === '--pitch' && argv[i + 1]) out.pitch = argv[++i];
    else if (!a.startsWith('-')) out.targets.push(a);
  }
  if (out.all) {
    const jsonFiles = fs.existsSync(EPISODES_DIR)
      ? fs.readdirSync(EPISODES_DIR).filter((f) => f.endsWith('.episode.json')).map((f) => path.join('episodes', f))
      : [];
    out.targets = [...jsonFiles];
  }
  if (!out.targets.length) {
    console.error('Usage: node scripts/generate-voiceover.mjs <episodes/slug.episode.json | slug> [--voice <v>] [--rate +4%] [--sync-episode] [--all]');
    process.exit(1);
  }
  return out;
}

function normalizeForSpeech(text) {
  return text
    .replace(/\s*->\s*/g, ', ')
    .replace(/[—–]/g, ', ')
    .replace(/…/g, '...')
    .trim();
}

function loadEpisodeSpec(target) {
  const candidatePath = path.resolve(ENGINE_DIR, target);
  const slugPath = path.join(EPISODES_DIR, `${target}.episode.json`);
  const jsonPath = fs.existsSync(candidatePath) && candidatePath.endsWith('.json')
    ? candidatePath
    : fs.existsSync(slugPath)
      ? slugPath
      : null;

  if (jsonPath) {
    const ep = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
    const fps = ep.meta?.fps ?? 30;
    const lang = ep.meta?.lang ?? 'en';
    const defaultVoice =
      ep.meta?.voiceoverVoice ??
      (lang === 'id' ? 'id-ID-ArdiNeural' : 'en-US-AndrewNeural');
    const defaultRate = ep.meta?.voiceoverRate ?? '+4%';

    let cursorFrame = 0;
    const cues = [];
    for (const beat of ep.beats ?? []) {
      const durationFrames = Math.max(15, Math.round(beat.durationSec * fps));
      const beatStartSec = cursorFrame / fps;
      const beatEndSec = (cursorFrame + durationFrames) / fps;
      cursorFrame += durationFrames;

      const dial = beat.hud?.dialogue;
      const captionText = (dial?.text ?? '').trim();
      if (!captionText) continue;

      const startOffset = Math.min(Math.max(0, dial?.startAtSec ?? 0.1), Math.max(0, beat.durationSec - 0.5));
      const atSec = beatStartSec + startOffset;
      const maxDurSec = Math.max(0.4, beatEndSec - atSec - 0.12);
      const spokenText = (dial?.spokenText?.trim() || normalizeForSpeech(captionText));

      cues.push({
        id: beat.id,
        beatId: beat.id,
        beatStartSec,
        beatEndSec,
        atSec,
        maxDurSec,
        text: captionText,
        spokenText,
      });
    }

    return {
      slug: ep.meta?.id ?? path.basename(jsonPath, '.episode.json'),
      lang,
      jsonPath,
      episode: ep,
      totalSec: cursorFrame / fps,
      defaultVoice,
      defaultRate,
      cues,
    };
  }

  if (LEGACY_VO_SCRIPTS[target]) {
    const spec = LEGACY_VO_SCRIPTS[target];
    return {
      slug: target,
      lang: 'en',
      jsonPath: null,
      episode: null,
      totalSec: spec.totalSec,
      defaultVoice: spec.defaultVoice,
      defaultRate: spec.defaultRate,
      cues: spec.cues.map((c) => ({ ...c, spokenText: c.text })),
    };
  }

  throw new Error(`No episode JSON or script found for "${target}". Pass e.g. episodes/<slug>.episode.json`);
}

function probeDuration(filePath) {
  const raw = execFileSync(
    'ffprobe',
    ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=noprint_wrappers=1:nokey=1', filePath],
    { encoding: 'utf8' }
  ).trim();
  return parseFloat(raw);
}

const PY_BATCH_SCRIPT = `
import asyncio, json, os, sys
import edge_tts

async def synth_one(item, voices, rate, pitch):
    last_err = None
    for v in voices:
        for _ in range(2):
            try:
                kwargs = {"rate": rate, "boundary": "WordBoundary"}
                if pitch:
                    kwargs["pitch"] = pitch
                comm = edge_tts.Communicate(item["spokenText"], v, **kwargs)
                words = []
                audio = bytearray()
                async for chunk in comm.stream():
                    ctype = chunk.get("type")
                    if ctype == "audio":
                        audio.extend(chunk["data"])
                    elif ctype == "WordBoundary":
                        start_s = chunk["offset"] / 10_000_000.0
                        end_s = (chunk["offset"] + chunk["duration"]) / 10_000_000.0
                        words.append({"word": chunk["text"], "startSec": start_s, "endSec": end_s})
                if len(audio) > 200:
                    with open(item["rawMp3"], "wb") as f:
                        f.write(audio)
                    with open(item["rawWordsJson"], "w", encoding="utf-8") as f:
                        json.dump({"voice": v, "words": words}, f, ensure_ascii=False, indent=2)
                    return
            except Exception as e:
                last_err = e
    raise RuntimeError(f"edge_tts failed for cue {item['id']}: {last_err}")

async def main():
    with open(sys.argv[1], "r", encoding="utf-8") as f:
        cfg = json.load(f)
    for item in cfg["cues"]:
        await synth_one(item, cfg["voices"], cfg["rate"], cfg.get("pitch"))

asyncio.run(main())
`;

function synthBatch(cues, epTmp, voices, rate, pitch) {
  const pyPath = path.join(TMP_DIR, '_edge_tts_batch.py');
  const cfgPath = path.join(epTmp, '_tts_batch.json');
  fs.writeFileSync(pyPath, PY_BATCH_SCRIPT.trimStart(), 'utf8');

  const items = cues.map((c) => ({
    id: c.id,
    spokenText: c.spokenText,
    rawMp3: path.join(epTmp, `${c.id}.raw.mp3`),
    rawWordsJson: path.join(epTmp, `${c.id}.words.json`),
  }));

  fs.writeFileSync(cfgPath, JSON.stringify({ voices, rate, pitch, cues: items }, null, 2), 'utf8');
  const res = spawnSync('uvx', ['--from', 'edge-tts', 'python', pyPath, cfgPath], { stdio: 'inherit' });
  if (res.status !== 0) {
    throw new Error(`uvx edge-tts batch synthesis failed with exit code ${res.status}`);
  }
}

function normWord(s) {
  return s.toLowerCase().replace(/[^a-z0-9]/g, '');
}

/**
 * Align raw WordBoundary timestamps onto the exact caption word list (`cue.text.split(/\s+/)`)
 * so every visible word in drawKaraokeCaption receives a monotonic [startSec, endSec].
 */
function alignWordTimings(captionText, rawWords, frontTrimSec, tempo, cueAtSec, cueDurSec) {
  const displayWords = captionText.trim().split(/\s+/).filter(Boolean);
  if (!displayWords.length) return [];

  const shifted = (rawWords ?? []).map((w) => ({
    word: w.word,
    norm: normWord(w.word),
    startSec: cueAtSec + Math.max(0, (w.startSec - frontTrimSec) / tempo),
    endSec: cueAtSec + Math.max(0.03, (w.endSec - frontTrimSec) / tempo),
  }));

  if (shifted.length === 0) {
    const step = cueDurSec / displayWords.length;
    return displayWords.map((w, i) => ({
      word: w,
      startSec: Number((cueAtSec + i * step).toFixed(3)),
      endSec: Number((cueAtSec + (i + 1) * step).toFixed(3)),
    }));
  }

  // Proportional fallback by normalized character progress when spokenText differs or tokens don't align cleanly
  const totalNormChars = Math.max(1, displayWords.reduce((a, w) => a + Math.max(1, normWord(w).length), 0));
  const speechStart = shifted[0].startSec;
  const speechEnd = Math.max(cueAtSec + cueDurSec, shifted[shifted.length - 1].endSec);

  const aligned = [];
  let cursor = 0;
  let cumChars = 0;

  for (let i = 0; i < displayWords.length; i++) {
    const dw = displayWords[i];
    const dn = normWord(dw);
    const prevChars = cumChars;
    cumChars += Math.max(1, dn.length);

    let matchedStart = null;
    let matchedEnd = null;

    if (dn && cursor < shifted.length) {
      let combined = '';
      for (let k = cursor; k < Math.min(shifted.length, cursor + 4); k++) {
        combined += shifted[k].norm;
        if (combined === dn) {
          matchedStart = shifted[cursor].startSec;
          matchedEnd = shifted[k].endSec;
          cursor = k + 1;
          break;
        }
        if (combined.length > dn.length + 2) break;
      }
      if (matchedStart === null && shifted[cursor].norm && (dn.startsWith(shifted[cursor].norm) || shifted[cursor].norm.startsWith(dn))) {
        matchedStart = shifted[cursor].startSec;
        matchedEnd = shifted[cursor].endSec;
        cursor += 1;
      }
    }

    if (matchedStart === null) {
      const f0 = prevChars / totalNormChars;
      const f1 = cumChars / totalNormChars;
      matchedStart = speechStart + f0 * (speechEnd - speechStart);
      matchedEnd = speechStart + f1 * (speechEnd - speechStart);
    }

    const prevEnd = aligned.length ? aligned[aligned.length - 1].startSec : cueAtSec;
    const s = Math.max(prevEnd, matchedStart);
    const e = Math.max(s + 0.04, matchedEnd);
    aligned.push({
      word: dw,
      startSec: Number(s.toFixed(3)),
      endSec: Number(e.toFixed(3)),
    });
  }
  return aligned;
}

function generateEpisodeVoiceover(target, overrides) {
  const spec = loadEpisodeSpec(target);
  if (!spec.cues.length) {
    throw new Error(`No dialogue cues found in "${target}".`);
  }

  const voice = overrides.voice ?? spec.defaultVoice;
  const rate = overrides.rate ?? spec.defaultRate;
  const pitch = overrides.pitch ?? null;
  const fallbackPool =
    spec.lang === 'id'
      ? [voice, 'id-ID-ArdiNeural', 'id-ID-GadisNeural']
      : [voice, 'en-US-BrianNeural', 'en-US-GuyNeural'];
  const voices = fallbackPool.filter((v, i, a) => Boolean(v) && a.indexOf(v) === i);

  const epTmp = path.join(TMP_DIR, spec.slug);
  fs.mkdirSync(epTmp, { recursive: true });

  console.log(`\n=== Generating Word-Synced Neural TTS Voiceover: ${spec.slug} (${voice}, rate=${rate}) ===`);
  synthBatch(spec.cues, epTmp, voices, rate, pitch);

  const preparedClips = [];
  for (const cue of spec.cues) {
    const rawMp3 = path.join(epTmp, `${cue.id}.raw.mp3`);
    const rawWordsJson = path.join(epTmp, `${cue.id}.words.json`);
    const rawWav = path.join(epTmp, `${cue.id}.raw.wav`);
    const frontWav = path.join(epTmp, `${cue.id}.front.wav`);
    const trimWav = path.join(epTmp, `${cue.id}.trim.wav`);
    const fitWav = path.join(epTmp, `${cue.id}.fit.wav`);

    execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', rawMp3, '-ar', '44100', '-ac', '1', rawWav]);
    const rawDur = probeDuration(rawWav);

    // Trim leading silence separately so we know the exact frontTrimSec offset for WordBoundary alignment
    execFileSync('ffmpeg', [
      '-v', 'error', '-y', '-i', rawWav,
      '-af', 'silenceremove=start_periods=1:start_duration=0.02:start_threshold=-42dB',
      frontWav,
    ]);
    const frontDur = probeDuration(frontWav);
    const frontTrimSec = Math.max(0, rawDur - frontDur);

    execFileSync('ffmpeg', [
      '-v', 'error', '-y', '-i', frontWav,
      '-af', 'areverse,silenceremove=start_periods=1:start_duration=0.02:start_threshold=-42dB,areverse',
      trimWav,
    ]);

    let dur = probeDuration(trimWav);
    let tempo = 1.0;
    if (dur > cue.maxDurSec) {
      tempo = Math.min(1.42, dur / cue.maxDurSec + 0.03);
      execFileSync('ffmpeg', [
        '-v', 'error', '-y', '-i', trimWav,
        '-af', `atempo=${tempo.toFixed(3)},afade=t=in:st=0:d=0.015,afade=t=out:st=${Math.max(0, (dur / tempo) - 0.03).toFixed(3)}:d=0.03`,
        fitWav,
      ]);
      dur = probeDuration(fitWav);
    } else {
      execFileSync('ffmpeg', [
        '-v', 'error', '-y', '-i', trimWav,
        '-af', `afade=t=in:st=0:d=0.015,afade=t=out:st=${Math.max(0, dur - 0.03).toFixed(3)}:d=0.03`,
        fitWav,
      ]);
    }

    const wordsMeta = fs.existsSync(rawWordsJson) ? JSON.parse(fs.readFileSync(rawWordsJson, 'utf8')) : { words: [] };
    const wordTimings = alignWordTimings(cue.text, wordsMeta.words, frontTrimSec, tempo, cue.atSec, dur);
    const endSec = cue.atSec + dur;
    const overrunNote = endSec > (cue.beatEndSec ?? spec.totalSec) ? ' [WARN: exceeds beat window!]' : '';

    console.log(
      `  [${cue.id}] @ ${cue.atSec.toFixed(2)}s -> ${endSec.toFixed(2)}s (dur=${dur.toFixed(2)}s / max=${cue.maxDurSec.toFixed(2)}s${tempo > 1 ? `, tempo=${tempo.toFixed(2)}x` : ''}, words=${wordTimings.length})${overrunNote}`
    );
    preparedClips.push({ ...cue, wavPath: fitWav, durSec: dur, endSec, wordTimings });
  }

  const outWav = path.join(AUDIO_OUT_DIR, `vo_${spec.slug}.wav`);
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

  filters.push(
    `${mixLabels.join('')}amix=inputs=${preparedClips.length + 1}:normalize=0:duration=first,` +
    `highpass=f=85,equalizer=f=3100:t=q:w=1.2:g=2.5,` +
    `acompressor=threshold=-18dB:ratio=3:attack=8:release=120,` +
    `loudnorm=I=-16:TP=-1.5:LRA=8[out]`
  );

  execFileSync('ffmpeg', [
    '-v', 'error', '-y', ...inputs,
    '-filter_complex', filters.join(';'),
    '-map', '[out]',
    '-c:a', 'pcm_s16le', '-ar', '44100', '-ac', '1',
    outWav,
  ]);

  const manifestPath = path.join(AUDIO_OUT_DIR, `vo_${spec.slug}.timing.json`);
  const manifest = {
    slug: spec.slug,
    lang: spec.lang,
    voice,
    totalSec: Number(spec.totalSec.toFixed(3)),
    audioFile: `audio/vo_${spec.slug}.wav`,
    segments: preparedClips.map((c) => ({
      id: c.id,
      beatId: c.beatId ?? c.id,
      beatStartSec: c.beatStartSec !== undefined ? Number(c.beatStartSec.toFixed(3)) : undefined,
      beatEndSec: c.beatEndSec !== undefined ? Number(c.beatEndSec.toFixed(3)) : undefined,
      startSec: Number(c.atSec.toFixed(3)),
      endSec: Number(c.endSec.toFixed(3)),
      text: c.text,
      spokenText: c.spokenText,
      wordTimings: c.wordTimings,
    })),
  };
  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
  console.log(`Wrote: ${outWav} (${probeDuration(outWav).toFixed(2)}s)`);
  console.log(`Timing manifest: ${manifestPath}`);

  if (overrides.syncEpisode && spec.jsonPath && spec.episode) {
    spec.episode.meta.voiceoverPath = `audio/vo_${spec.slug}.wav`;
    fs.writeFileSync(spec.jsonPath, JSON.stringify(spec.episode, null, 2) + '\n', 'utf8');
    console.log(`Updated meta.voiceoverPath in ${path.relative(ENGINE_DIR, spec.jsonPath)}`);
  }
}

const args = parseArgs(process.argv.slice(2));
for (const target of args.targets) {
  generateEpisodeVoiceover(target, args);
}
