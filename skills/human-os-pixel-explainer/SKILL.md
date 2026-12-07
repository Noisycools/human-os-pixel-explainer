---
name: human-os-pixel-explainer
description: Produce studio-grade, non-repetitive 9:16 vertical 16-bit/hi-bit pixel-art explainer videos (15-60s) for TikTok, Instagram Reels, and YouTube Shorts using a Hybrid Core Pixel Engine + Bespoke Per-Episode Code architecture, multi-biome stages, custom animated props, adaptive UI archetypes, simulated player input, and Remotion. Use whenever the user asks to create, script, animate, render, or verify a Human OS pixel-art explainer video or RPG psychology/productivity reel.
---

# Human OS Pixel Explainer (v2 — Hybrid Core + Bespoke Episode Architecture)

```text
┌──────────────────────────────────────────────────────────┐
│  LAYER 1: Reusable Core Engine (remotion-engine/src/core)│
│  pixelCore · 7 palettes · camera (pan/shake/zoom/hitstop)│
│  particles · 5 game transitions · 8 biomes · layered rig │
│  5 UI archetypes + PixelCursor & KeycapPrompt · audioSync│
└───────────────────────────┬──────────────────────────────┘
                            ▼
┌──────────────────────────────────────────────────────────┐
│  LAYER 2: Bespoke Per-Episode Module (src/episodes/<id>/)│
│  episode.config.ts (Visual Diversity Contract + Audio)   │
│  props.ts (3-6 custom animated topic-specific props)     │
│  <EpisodeName>Episode.tsx (bespoke multi-biome scenes)   │
└──────────────────────────────────────────────────────────┘
```

**Core Principle:** Never force every topic through a static bedroom desk or identical StatBar+DialogueBox layout. Every episode MUST compose its own custom scenes, topic-specific animated props, multi-biome environments, adaptive UI archetypes, and live simulated player input using the shared `src/core/` pixel game engine.

## Progressive Disclosure References
- `references/repo-extraction-notes.md` — Phase 0 audit of `claude-animation-skills`, `codixel`, and `remotion`.
- `references/pixel-craft-guide.md` — Hue-shifted palette discipline, 4x4 Bayer dithering, 9:16 safe-zone coordinates, bitmap typography.
- `references/human-os-story-formula.md` — International 4-act short-form pacing blueprint.

## Engine Paths (`<SKILL_DIR>` = this skill's directory)
- Core Engine: `<SKILL_DIR>/remotion-engine/src/core/`
- Bespoke Episodes: `<SKILL_DIR>/remotion-engine/src/episodes/<slug>/` (reference example: `wall-of-awful/`)
- Audio Synthesizer: `<SKILL_DIR>/remotion-engine/scripts/generate-audio.mjs`
- Unified Render CLI: `<SKILL_DIR>/remotion-engine/scripts/render-episode.mjs`
- Automated QA Gate: `<SKILL_DIR>/qa/verify.mjs`

---

## Strict 6-Step Production Workflow

### Step 1: Creative Direction & Mandatory Visual Diversity Contract
Before writing a single line of episode code, read `references/human-os-story-formula.md` and output an explicit **Visual Diversity Contract**:
1. **Chosen Environments (min 2 distinct biomes, banning single-room reuse):** Pick from `src/core/biomes.ts` (`cozy_desk_hallway`, `jrpg_battle_arena`, `retro_os_desktop`, `misty_mountain_path`, `topdown_floorplan`, `steamy_bathroom`, `subway_rain_street`, `brain_control_room`) or author a custom biome. Pair with distinct palettes from `src/core/palettes.ts` (`cozy-midnight-desk`, `golden-hour-study`, `kernel-cyber-retro`, `obsidian-boss-arena`, `misty-mountain-dawn`, `subway-neon-rain`, `steamy-tile-spa` + optional accent overrides).
2. **Bespoke Props to Build (min 3–6 topic-specific animated props):** Author in `src/episodes/<slug>/props.ts` with idle/active animations and physical interaction with the protagonist or UI (e.g., mutating email boss, stacking emotional bricks, crackling friction shield, ugly draft scroll, dopamine slot machine, falling dominoes).
3. **Chosen UI Archetype(s) + Simulated Input Moment:** Mix and match from `src/core/uiArchetypes.ts`—never repeat the exact same UI stack across consecutive episodes:
   - `jrpg-battle-ui` (Boss HP bar, turn-based menu, cursor recoil)
   - `retro-os-ui` (spawning OS windows, fake `[X]`, Task Manager load bars, terminal logs)
   - `platformer-hud` (minimal corner hearts/coins, progress minimap & checkpoint flag)
   - `diegetic-world-ui` (world-space speech bubbles with audio-reactive wobble/waveform, floating `!`/`?` pips—leaving ~80% canvas unobstructed)
   - `choice-grid-ui` (inventory/choice cards + countdown bar)
   - **Mandatory Simulated Interactivity:** Include at least ONE live `<PixelCursor>` (hover, click, misclick/rejected recoil) or `<KeycapPrompt>` (`[SPACE]`/`[E]` tactile press triggering a chain reaction).
4. **Camera & Transition Plan (min 2 camera moves + 2 distinct game transitions):**
   - Camera moves via `src/core/camera.ts`: smooth pan, dramatic integer punch-in zoom, follow-target, micro-shake.
   - Transitions via `src/core/transitions.ts`: `iris_wipe`, `pixel_dissolve`, `crt_glitch`, `battle_encounter_flash`, `horizontal_wipe`.
5. **Animation Juice Highlights:** Specify where anticipation squash (1–2f), smear frames (1f dash/throw), hit-stops (2–4f impact freeze), multi-frame rig cycles (`walk_cycle`, `run_dash`, `slump_melt`, `frantic_typing`, `jump_arc`, `recoil_hit`, `slam_desk`, `celebrate_victory`), secondary scarf/hair follow-through lag, and audio-reactive bounce land.

### Step 2: Author Bespoke Episode Module (`src/episodes/<slug>/`)
Create three clean files inside `remotion-engine/src/episodes/<slug>/`:
1. `episode.config.ts` — Episode metadata (`id`, `compositionId`, `fps: 30`, `durationSec`, `totalFrames`), `diversityContract`, beat boundaries, and `EpisodeAudioPlan`.
2. `props.ts` — 3–6 custom pixel props shaded with hue-shifted ramps + Codixel `applyRimLight` & `applySelout`.
3. `<EpisodeName>Episode.tsx` — Bespoke Remotion composition using `CorePixelCanvas`, `CoreAudioTrack`, `applyCameraToScreen`, `evaluateHitStop`, `drawBiome`, `drawLayeredCharacter`, `uiArchetypes`, and `applyPixelTransition`.
4. Register the new composition in `src/Root.tsx`, `src/episodes/registry.ts`, and `scripts/render-episode.mjs` (`BESPOKE_MAP`).

### Step 3: Typecheck & Pixel Craft Check
Verify clean compilation and strict adherence to `rules/AGENTS.md` (zero `#000000`, zero mixels, all HUD & text strictly inside `SAFE_ZONE_270`: `x 14..228, y 68..374`):
```powershell
cd "<SKILL_DIR>/remotion-engine"
npm run typecheck
```

### Step 4: Procedural Chiptune SFX & BGM Generation
Generate/refresh all 17 deterministic 8-bit/16-bit WAV SFX cues and BGM loops (`public/audio/`):
```powershell
cd "<SKILL_DIR>/remotion-engine"
npm run audio
```
Add any new topic-specific procedural SFX directly in `scripts/generate-audio.mjs` and schedule them in `episode.config.ts`.

### Step 5: Render `1080x1920 @ 30fps` MP4 via Remotion
```powershell
cd "<SKILL_DIR>/remotion-engine"
node scripts/render-episode.mjs <slug>
```
Optional flags: `--out <path.mp4>`, `--safe-guides` (red 9:16 safe-zone box), `--stills-only` (fast preview stills).

### Step 6: Mandatory Automated Visual, Anti-Stiffness, Contrast, Density & Variety QA Gate
Run `qa/verify.mjs` on the rendered `.mp4`:
```powershell
node "<SKILL_DIR>/qa/verify.mjs" "<SKILL_DIR>/remotion-engine/out/<slug>.mp4"
```
`verify.mjs` enforces all 11 automated checks and exits non-zero on failure:
1. **Exact Resolution, FPS & Duration:** `1080x1920`, `30.00 fps`, `14–62s` duration.
2. **6-Keyframe Contact Sheet (`out/<slug>.qa-sheet.png`):** Nearest-neighbor tiled with red 9:16 mobile safe-zone overlays.
3. **Integer-Sharp Anti-Blur / Anti-Mixel:** Verifies `4x4` (or `6x6`) macro-pixel phase uniformity (`sharpBlocks >= 88%`, `ratio > 1.8x`).
4. **Anti-Stiffness Motion Check (`<= 0.4s` windows):** Tests 10 consecutive `0.4s` windows across the entire video and fails on any static hold.
5. **Visual Variety & Multi-Biome Diversity:** Computes 64-bin RGB histograms across keyframes and fails if fewer than 2 visually distinct biomes/scenes are present.
6. **9:16 Safe-Zone Margin Check:** Verifies zero bright HUD leakage into the occluded right rail (`x > 930`).
7. **Local Text Contrast Check (Scrim/Outline Gate):** Detects safe-zone floating text bounding boxes and fails if local contrast against immediate background pixels falls below `3.6:1` (enforcing dark pixel pills/outlines over clouds, mist, or bright tiles).
8. **Dead-Space / Empty-Void Check:** Flood-fills contiguous flat single-color regions on each keyframe and fails if any flat void exceeds `25%` of the frame or `45%` of the bottom third (enforcing 3-band vertical density).
9. **Audio Loudness & Headroom:** Verifies audio presence, zero clipping (`peak <= -0.2 dB`), and balanced integrated LUFS.

**Pre-Render & Final Eye Check:** Before finalizing, verify all 6 mandatory visual craft checks in `references/pixel-craft-guide.md` (contextual poses & scarf physics, grounded props & collision-free layout, scrimmed text legibility, speech bubble tail semantics, indie pixel silhouettes, and 3-band vertical density) by opening `out/<slug>.qa-sheet.png` and individual stills (`still-01`..`still-06`) with `read_file`.
