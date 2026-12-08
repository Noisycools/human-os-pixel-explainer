#!/usr/bin/env node
/**
 * Deterministic 8-bit/16-bit Chiptune SFX & BGM Synthesizer (zero external deps).
 * Generates 44.1 kHz 16-bit PCM WAV files inside public/audio/.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_DIR = path.resolve(__dirname, '..', 'public', 'audio');
fs.mkdirSync(OUT_DIR, { recursive: true });

const SR = 44100;

function midiToHz(m) {
  return 440 * Math.pow(2, (m - 69) / 12);
}
function pulseWave(phase, duty = 0.25) {
  const p = ((phase % 1) + 1) % 1;
  return p < duty ? 1 : -1;
}
function triangleWave(phase) {
  const p = ((phase % 1) + 1) % 1;
  return p < 0.5 ? 4 * p - 1 : 3 - 4 * p;
}
function createLfsr(seed = 0xace1) {
  let state = seed & 0xffff || 1;
  return () => {
    const bit = ((state >> 0) ^ (state >> 2) ^ (state >> 3) ^ (state >> 5)) & 1;
    state = (state >> 1) | (bit << 15);
    return state & 1 ? 1 : -1;
  };
}
function lowPass(samples, cutoffHz) {
  const rc = 1 / (2 * Math.PI * cutoffHz);
  const dt = 1 / SR;
  const alpha = dt / (rc + dt);
  const out = new Float32Array(samples.length);
  let y = 0;
  for (let i = 0; i < samples.length; i++) {
    y = y + alpha * (samples[i] - y);
    out[i] = y;
  }
  return out;
}
function normalize(samples, peak = 0.85) {
  let max = 1e-6;
  for (let i = 0; i < samples.length; i++) {
    const a = Math.abs(samples[i]);
    if (a > max) max = a;
  }
  const g = peak / max;
  const out = new Float32Array(samples.length);
  for (let i = 0; i < samples.length; i++) out[i] = samples[i] * g;
  return out;
}
function writeWav(filename, samples) {
  const n = samples.length;
  const buf = Buffer.alloc(44 + n * 2);
  buf.write('RIFF', 0);
  buf.writeUInt32LE(36 + n * 2, 4);
  buf.write('WAVE', 8);
  buf.write('fmt ', 12);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(SR, 24);
  buf.writeUInt32LE(SR * 2, 28);
  buf.writeUInt16LE(2, 32);
  buf.writeUInt16LE(16, 34);
  buf.write('data', 36);
  buf.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) {
    const v = Math.max(-1, Math.min(1, samples[i]));
    buf.writeInt16LE(Math.round(v * 32767), 44 + i * 2);
  }
  fs.writeFileSync(path.join(OUT_DIR, filename), buf);
}

// --- Core Classic RPG Cues ---
function makeTypewriterBlip() {
  const n = Math.floor(0.055 * SR);
  const out = new Float32Array(n);
  let ph = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    ph += (660 + 220 * Math.exp(-t * 60)) / SR;
    const env = Math.min(1, t / 0.003) * Math.exp(-t * 55);
    out[i] = (pulseWave(ph, 0.25) * 0.6 + triangleWave(ph * 0.5) * 0.4) * env;
  }
  return normalize(lowPass(out, 3600), 0.72);
}

function makeStatDrain() {
  const n = Math.floor(0.38 * SR);
  const out = new Float32Array(n);
  let ph = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    ph += (520 * Math.pow(0.91, Math.floor(t * 28))) / SR;
    const env = Math.min(1, t / 0.008) * Math.exp(-t * 6.5);
    out[i] = (pulseWave(ph, 0.5) * 0.55 + triangleWave(ph * 0.5) * 0.45) * env;
  }
  return normalize(lowPass(out, 3200), 0.8);
}

function makeDebuffHit() {
  const n = Math.floor(0.34 * SR);
  const out = new Float32Array(n);
  const noise = createLfsr(0x4b1d);
  let ph = 0;
  let hold = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    ph += (190 * Math.exp(-t * 14) + 55) / SR;
    if (i % 14 === 0) hold = noise();
    out[i] =
      triangleWave(ph) * Math.exp(-t * 11) * 0.85 +
      hold * Math.exp(-t * 24) * 0.55 +
      pulseWave(t * (t < 0.09 ? 310 : 215), 0.25) * Math.exp(-t * 12) * 0.45;
  }
  return normalize(lowPass(out, 4200), 0.86);
}

function makeBuffChime() {
  const notes = [69, 73, 76, 81];
  const n = Math.floor(0.58 * SR);
  const out = new Float32Array(n);
  notes.forEach((m, idx) => {
    const start = Math.floor(idx * 0.075 * SR);
    const freq = midiToHz(m);
    for (let i = start; i < n; i++) {
      const t = (i - start) / SR;
      const env = Math.min(1, t / 0.004) * Math.exp(-t * 8.5);
      out[i] +=
        (pulseWave(t * freq, 0.25) * 0.4 +
          Math.sin(2 * Math.PI * freq * t) * 0.5 +
          Math.sin(4 * Math.PI * freq * t) * 0.15) *
        env;
    }
  });
  return normalize(lowPass(out, 5500), 0.82);
}

function makeXpCoin() {
  const n = Math.floor(0.28 * SR);
  const out = new Float32Array(n);
  let ph = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    ph += (t < 0.065 ? midiToHz(83) : midiToHz(88)) / SR;
    const env = Math.min(1, t / 0.003) * Math.exp(-Math.max(0, t - 0.05) * 14);
    out[i] = (pulseWave(ph, 0.25) * 0.55 + Math.sin(2 * Math.PI * ph) * 0.45) * env;
  }
  return normalize(lowPass(out, 5200), 0.8);
}

function makeLevelUpArpeggio() {
  const notes = [65, 69, 72, 77, 81, 84];
  const n = Math.floor(0.95 * SR);
  const out = new Float32Array(n);
  notes.forEach((m, idx) => {
    const start = Math.floor(idx * 0.072 * SR);
    const freq = midiToHz(m);
    const isLast = idx === notes.length - 1;
    for (let i = start; i < n; i++) {
      const t = (i - start) / SR;
      const env = Math.min(1, t / 0.005) * Math.exp(-t * (isLast ? 3.8 : 9.5));
      const vib = isLast ? 1 + 0.006 * Math.sin(2 * Math.PI * 6 * t) : 1;
      out[i] +=
        (pulseWave(t * freq * vib, 0.25) * 0.45 +
          triangleWave(t * freq * 0.5) * 0.35 +
          Math.sin(2 * Math.PI * freq * t) * 0.3) *
        env;
    }
  });
  return normalize(lowPass(out, 5800), 0.86);
}

function makeQuestComplete() {
  const n = Math.floor(0.42 * SR);
  const out = new Float32Array(n);
  const noise = createLfsr(0x9123);
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    const f1 = midiToHz(72);
    const f2 = midiToHz(79);
    out[i] =
      noise() * Math.exp(-t * 90) * 0.4 +
      Math.sin(2 * Math.PI * f1 * t) * Math.exp(-t * 14) * 0.55 +
      (t > 0.07
        ? (pulseWave((t - 0.07) * f2, 0.25) * 0.35 +
            Math.sin(2 * Math.PI * f2 * (t - 0.07)) * 0.55) *
          Math.exp(-(t - 0.07) * 9)
        : 0);
  }
  return normalize(lowPass(out, 5200), 0.82);
}

function makeUiClick() {
  const n = Math.floor(0.05 * SR);
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    out[i] = (pulseWave(t * 1180, 0.5) * 0.5 + Math.sin(2 * Math.PI * 1760 * t) * 0.5) * Math.exp(-t * 95);
  }
  return normalize(lowPass(out, 4500), 0.72);
}

// --- New Bespoke Boss / Battle / Interactivity SFX Cues ---
function makeBossRoar() {
  const n = Math.floor(0.95 * SR);
  const out = new Float32Array(n);
  const noise = createLfsr(0x7711);
  let ph = 0;
  let hold = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    const growl = 135 * Math.exp(-t * 1.6) + 52 + 16 * Math.sin(2 * Math.PI * 22 * t);
    ph += growl / SR;
    if (i % 18 === 0) hold = noise();
    const env = Math.min(1, t / 0.04) * Math.exp(-t * 2.4);
    out[i] = (pulseWave(ph, 0.35) * 0.55 + triangleWave(ph * 0.5) * 0.45 + hold * 0.45) * env;
  }
  return normalize(lowPass(out, 2400), 0.88);
}

function makeBattleFlash() {
  const n = Math.floor(0.75 * SR);
  const out = new Float32Array(n);
  const notes = [62, 65, 69, 74, 77, 81, 86, 89];
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    const idx = Math.floor(t * 26) % notes.length;
    const freq = midiToHz(notes[idx]) * (1 + t * 0.35);
    const env = Math.min(1, t / 0.01) * Math.exp(-t * 2.8);
    out[i] = (pulseWave(t * freq, 0.25) * 0.65 + pulseWave(t * freq * 0.5, 0.5) * 0.35) * env;
  }
  return normalize(lowPass(out, 5200), 0.86);
}

function makeCursorMove() {
  const n = Math.floor(0.06 * SR);
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    out[i] = pulseWave(t * 920, 0.25) * Math.exp(-t * 75);
  }
  return normalize(lowPass(out, 4000), 0.72);
}

function makeCursorReject() {
  const n = Math.floor(0.45 * SR);
  const out = new Float32Array(n);
  const noise = createLfsr(0x3141);
  let hold = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    if (i % 10 === 0) hold = noise();
    const buzzF = t < 0.14 ? 165 : 122;
    const buzz = (pulseWave(t * buzzF, 0.5) + pulseWave(t * (buzzF * 1.07), 0.25)) * 0.5;
    const clang = Math.sin(2 * Math.PI * 640 * t) * Math.exp(-t * 16) * 0.5;
    const env = Math.min(1, t / 0.005) * Math.exp(-t * 5.8);
    out[i] = (buzz * 0.6 + hold * Math.exp(-t * 24) * 0.5 + clang) * env;
  }
  return normalize(lowPass(out, 3800), 0.88);
}

function makeBrickSlam() {
  const n = Math.floor(0.26 * SR);
  const out = new Float32Array(n);
  const noise = createLfsr(0x6283);
  let ph = 0;
  let hold = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    ph += (140 * Math.exp(-t * 28) + 46) / SR;
    if (i % 16 === 0) hold = noise();
    out[i] = triangleWave(ph) * Math.exp(-t * 16) * 0.9 + hold * Math.exp(-t * 32) * 0.5;
  }
  return normalize(lowPass(out, 2200), 0.88);
}

function makeWallShatter() {
  const n = Math.floor(0.85 * SR);
  const out = new Float32Array(n);
  const noise = createLfsr(0x9999);
  let ph = 0;
  let hold = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    ph += (180 * Math.exp(-t * 12) + 38) / SR;
    if (i % 7 === 0) hold = noise();
    const boom = triangleWave(ph) * Math.exp(-t * 7.5) * 0.8;
    const crumble = hold * Math.exp(-t * 4.5) * (0.55 + 0.35 * Math.sin(t * 48));
    const sparkle =
      t > 0.14
        ? Math.sin(2 * Math.PI * midiToHz(81) * t) * Math.exp(-(t - 0.14) * 7) * 0.35
        : 0;
    out[i] = boom + crumble + sparkle;
  }
  return normalize(lowPass(out, 4600), 0.9);
}

function makeKeycapPress() {
  const n = Math.floor(0.24 * SR);
  const out = new Float32Array(n);
  const noise = createLfsr(0x1337);
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    const click = noise() * Math.exp(-t * 140) * 0.65;
    const charge = pulseWave(t * (520 + t * 2400), 0.25) * Math.exp(-t * 12) * 0.55;
    out[i] = click + charge;
  }
  return normalize(lowPass(out, 5000), 0.85);
}

// --- 1-Second Human OS Series Sound Logo (4-note ascending boot chime + soft pixel click) ---
function makeHumanOsSoundLogo() {
  const n = Math.floor(1.0 * SR);
  const out = new Float32Array(n);
  const noise = createLfsr(0x2100);
  // Crisp opening pixel click (0.00 - 0.03s)
  for (let i = 0; i < Math.floor(0.03 * SR); i++) {
    const t = i / SR;
    out[i] += noise() * Math.exp(-t * 150) * 0.35;
  }
  // 4-note warm ascending chiptune motif: C5 (72) -> E5 (76) -> G5 (79) -> B5 (83)
  const notes = [
    { m: 72, start: 0.05 },
    { m: 76, start: 0.17 },
    { m: 79, start: 0.29 },
    { m: 83, start: 0.42 },
  ];
  notes.forEach(({ m, start }, idx) => {
    const s0 = Math.floor(start * SR);
    const freq = midiToHz(m);
    const isLast = idx === notes.length - 1;
    for (let i = s0; i < n; i++) {
      const t = (i - s0) / SR;
      const env = Math.min(1, t / 0.006) * Math.exp(-t * (isLast ? 3.8 : 9.0));
      const tone =
        pulseWave(t * freq, 0.25) * 0.35 +
        triangleWave(t * freq * 0.5) * 0.25 +
        Math.sin(2 * Math.PI * freq * t) * 0.4;
      out[i] += tone * env * 0.55;
    }
  });
  // Clean tail fade to 0 at 1.00s
  const fadeStart = Math.floor(0.88 * SR);
  for (let i = fadeStart; i < n; i++) {
    out[i] *= (n - i) / (n - fadeStart);
  }
  return normalize(lowPass(out, 4800), 0.72);
}

// --- Lo-Fi Chiptune BGM (for cozy episodes) ---
function makeLoFiChiptuneLoop() {
  const beatSec = 60 / 100;
  const bars = 8;
  const n = Math.floor(bars * 4 * beatSec * SR);
  const out = new Float32Array(n);
  const noise = createLfsr(0xbeef);
  const prog = [
    { bass: 41, chord: [60, 64, 67, 69], arp: [72, 76, 79, 81] },
    { bass: 40, chord: [59, 62, 67, 71], arp: [71, 74, 79, 83] },
    { bass: 38, chord: [57, 60, 64, 69], arp: [69, 72, 76, 81] },
    { bass: 36, chord: [55, 59, 64, 67], arp: [67, 71, 76, 79] },
  ];
  const addTone = (startSec, durSec, freq, amp, mode) => {
    const s0 = Math.floor(startSec * SR);
    const len = Math.floor(durSec * SR);
    for (let i = 0; i < len; i++) {
      const idx = (s0 + i) % n;
      const t = i / SR;
      const env = Math.min(1, t / 0.012) * Math.min(1, Math.max(0, (durSec - t) / 0.06)) * Math.exp(-t * (mode === 'bell' ? 4.2 : 1.8));
      const s =
        mode === 'bass'
          ? triangleWave(t * freq) * 0.85 + Math.sin(2 * Math.PI * freq * t) * 0.25
          : pulseWave(t * freq, 0.25) * 0.28 + Math.sin(2 * Math.PI * freq * t) * 0.72;
      out[idx] += s * amp * env;
    }
  };
  for (let bar = 0; bar < bars; bar++) {
    const ch = prog[bar % prog.length];
    const barStart = bar * 4 * beatSec;
    addTone(barStart, beatSec * 1.9, midiToHz(ch.bass), 0.36, 'bass');
    addTone(barStart + beatSec * 2.5, beatSec * 1.3, midiToHz(ch.bass + 7), 0.28, 'bass');
    for (const m of ch.chord) addTone(barStart, beatSec * 1.8, midiToHz(m), 0.08, 'pad');
    for (let e = 0; e < 8; e++) {
      if (e === 3 || e === 7) continue;
      addTone(barStart + e * beatSec * 0.5, beatSec * 0.55, midiToHz(ch.arp[(e + bar) % 4]), 0.09, 'bell');
    }
    const ks = Math.floor(barStart * SR);
    for (let k = 0; k < Math.floor(0.1 * SR); k++) {
      const t = k / SR;
      out[(ks + k) % n] += Math.sin(2 * Math.PI * (110 * Math.exp(-t * 28) + 42) * t) * Math.exp(-t * 22) * 0.2;
    }
    const hs = Math.floor((barStart + beatSec) * SR);
    for (let h = 0; h < Math.floor(0.03 * SR); h++) out[(hs + h) % n] += noise() * Math.exp(-(h / SR) * 110) * 0.05;
  }
  return normalize(lowPass(out, 2800), 0.78);
}

// --- Energetic 16-bit JRPG Adventure/Boss Chiptune Loop (128 BPM, D minor -> F major) ---
function makeBossChiptuneLoop() {
  const beatSec = 60 / 128; // 0.46875s
  const bars = 8;
  const n = Math.floor(bars * 4 * beatSec * SR);
  const out = new Float32Array(n);
  const noise = createLfsr(0xdead);

  // Driving SNES RPG progression: Dm -> Bb -> C -> A7 -> Dm -> Bb -> C -> F
  const prog = [
    { bass: 38, arp: [62, 65, 69, 74] },
    { bass: 34, arp: [58, 62, 65, 70] },
    { bass: 36, arp: [60, 64, 67, 72] },
    { bass: 33, arp: [57, 61, 64, 69] },
    { bass: 38, arp: [62, 65, 69, 74] },
    { bass: 34, arp: [58, 62, 65, 70] },
    { bass: 36, arp: [60, 64, 67, 72] },
    { bass: 41, arp: [65, 69, 72, 77] },
  ];
  const lead = [74, 0, 77, 76, 74, 72, 70, 72, 74, 0, 79, 77, 76, 74, 73, 76];

  const addNote = (startSec, durSec, freq, amp, duty) => {
    const s0 = Math.floor(startSec * SR);
    const len = Math.floor(durSec * SR);
    for (let i = 0; i < len; i++) {
      const idx = (s0 + i) % n;
      const t = i / SR;
      const env = Math.min(1, t / 0.006) * Math.exp(-t * 3.8);
      const s = duty === 'tri' ? triangleWave(t * freq) : pulseWave(t * freq, duty);
      out[idx] += s * amp * env;
    }
  };

  for (let bar = 0; bar < bars; bar++) {
    const ch = prog[bar % prog.length];
    const barStart = bar * 4 * beatSec;

    // Driving eighth-note triangle bass
    for (let e = 0; e < 8; e++) {
      const bNote = e % 2 === 0 ? ch.bass : ch.bass + 12;
      addNote(barStart + e * beatSec * 0.5, beatSec * 0.45, midiToHz(bNote), 0.34, 'tri');
      // 16-bit rapid chord arp
      addNote(barStart + e * beatSec * 0.5, beatSec * 0.35, midiToHz(ch.arp[e % 4]), 0.13, 0.25);
    }

    // Punchy heroic melody
    for (let q = 0; q < 4; q++) {
      const m = lead[(bar * 4 + q) % lead.length];
      if (m > 0) addNote(barStart + q * beatSec, beatSec * 0.85, midiToHz(m), 0.19, 0.125);
    }

    // Retro drums (kick on 1 & 3, snare on 2 & 4)
    for (const kb of [0, 2]) {
      const ks = Math.floor((barStart + kb * beatSec) * SR);
      for (let k = 0; k < Math.floor(0.09 * SR); k++) {
        const t = k / SR;
        out[(ks + k) % n] += Math.sin(2 * Math.PI * (150 * Math.exp(-t * 34) + 46) * t) * Math.exp(-t * 24) * 0.28;
      }
    }
    for (const sb of [1, 3]) {
      const ss = Math.floor((barStart + sb * beatSec) * SR);
      for (let s = 0; s < Math.floor(0.07 * SR); s++) {
        const t = s / SR;
        out[(ss + s) % n] += noise() * Math.exp(-t * 55) * 0.16;
      }
    }
  }
  return normalize(lowPass(out, 3600), 0.8);
}

const files = [
  ['typewriter_blip.wav', makeTypewriterBlip()],
  ['stat_drain.wav', makeStatDrain()],
  ['debuff_hit.wav', makeDebuffHit()],
  ['buff_chime.wav', makeBuffChime()],
  ['xp_coin.wav', makeXpCoin()],
  ['level_up_arpeggio.wav', makeLevelUpArpeggio()],
  ['quest_complete.wav', makeQuestComplete()],
  ['ui_click.wav', makeUiClick()],
  ['boss_roar.wav', makeBossRoar()],
  ['battle_flash.wav', makeBattleFlash()],
  ['cursor_move.wav', makeCursorMove()],
  ['cursor_reject.wav', makeCursorReject()],
  ['brick_slam.wav', makeBrickSlam()],
  ['wall_shatter.wav', makeWallShatter()],
  ['keycap_press.wav', makeKeycapPress()],
  ['human_os_logo.wav', makeHumanOsSoundLogo()],
  ['bgm_lofi_chip.wav', makeLoFiChiptuneLoop()],
  ['bgm_boss_chiptune.wav', makeBossChiptuneLoop()],
];

for (const [name, data] of files) {
  writeWav(name, data);
  console.log(`Generated audio/${name} (${(data.length / SR).toFixed(2)}s)`);
}
