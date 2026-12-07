# Phase 0: Reference Repository Audit & Selective Extraction Notes

This document records the direct audit of three reference repositories conducted before authoring `human-os-pixel-explainer`, detailing what was extracted, how it was adapted for 9:16 pixel-art video production, and what was intentionally skipped.

---

## 1. `artemnovitckii/claude-animation-skills`

**Inspected files:** `README.md`, `.claude-plugin/plugin.json`, `kit/anim.py`, `skills/stick-figure/SKILL.md`, `skills/stick-figure/engine/template/web/lib.js`, `skills/stick-figure/engine/template/audio.py`, `skills/low-poly/SKILL.md`.

### Extracted & Adapted
- **Skill Packaging & Progressive Disclosure:** Clean YAML frontmatter (`name`, `description`), concise top-level `SKILL.md` acting as a strict numbered workflow checklist, ASCII layout diagram for instant spatial orientation, and specialized detail moved into `references/`.
- **Single-Spec-to-Video CLI Pattern:** Inspired by `kit/anim.py`'s `build.py <spec.json>` workflow, our Remotion engine compiles a single validated `episode.json` into a `1080x1920 @ 30fps` MP4 plus a QA contact sheet.
- **Safe-Area Contact Sheet QA Gate:** `kit/anim.py` draws an Instagram safe-area bounding box (`drawbox`) onto a multi-frame contact sheet (`tile=Nx1`). We adopt this concept and tighten the margins to universal TikTok / Reels / Shorts safe zones (top >= 14%, bottom >= 22%, right >= 15%, left >= 5%) inside `qa/verify.mjs`.
- **Short-Form Motion & Narrative Choreography:** Extracted beat pacing ("start the hook in action on frame 1", 2–4s setups, longer mechanism shot, payoff answering the hook), impact choreography ("burst + shake + flash"), overshoot (`backOut` / spring), and audio mixing discipline (SFX crisp under VO, music ducked and warm rather than loud at frame 0).
- **Procedural Code-Synthesized Audio:** Inspired by `skills/stick-figure/engine/template/audio.py` (which synthesizes all SFX and underscore directly in code without stock packs), we built a zero-dependency Node WAV chiptune synthesizer (`scripts/generate-audio.mjs`) tailored to 8-bit/16-bit square, triangle, pulse, and LFSR-noise cues.
- **Pixel-Art Translation of Motion Principles:**
  - Smooth GSAP / canvas `backOut` curves -> **Pixel-snapped Remotion springs** (`Math.round()` on logical `270x480` coordinates).
  - Continuous 30fps vector tweening -> **Dual-rate cadence** (6–10 fps stepped sprite frames via `Math.floor(frame / step)`, 30fps integer-snapped UI/particles/camera).
  - Whip-pan motion blur (`main.js`) -> **2–4 frame hit-stops, pixel smear streaks, and crisp Bayer-dithered wipe transitions** (zero motion blur).

### Intentionally Skipped
- **HyperFrames + Playwright + GSAP + Three.js runtime:** Replaced entirely by Remotion (`1080x1920 @ 30fps`) for deterministic React/TypeScript composition, Zod prop validation, and native multi-track `<Audio>` sync.
- **Sub-pixel vector strokes, smooth canvas shadows, anti-aliased Poppins TTF text, and radial vignette blur (`web/lib.js`):** Incompatible with anti-mixel hi-bit pixel craft.
- **1 GB local Kokoro/Parakeet Python model downloads (`setup.sh --voice`):** Kept optional; the engine supports optional external VO WAV files out of the box without forcing a 1 GB Python venv download.

---

## 2. `mankidev/codixel`

**Inspected files:** `SKILL.md`, `core/pixel.js` (full 2,021-line pixel engine).

### Extracted & Adapted
- **Integer-Buffer Architecture (`P.Buf`):** Adopted the `Uint32Array` packed ABGR logical pixel buffer (`pset`, `get`, `rect`, `line`, `poly`, `blob`, `sprite`, `dither`, `scaled`) as the foundation of `src/pixel/pixelCore.ts`, ensuring every pixel operation lands on an exact integer logical grid before blitting to HTML5 Canvas.
- **4x4 Ordered Bayer Matrix & Narrow-Strip Band Dithering (`P.BT`, `P.bt`, `P.band`, `P.ditherIndex`):** Directly adapted Codixel's 4x4 Bayer threshold matrix (`[0,8,2,10, 12,4,14,6, 3,11,1,9, 15,7,13,5]`) and thin-strip band transition dithering (`band(v, n, x, y, strip)`), avoiding muddy full-area checkerboard grain.
- **Hue-Shifted Ramp Generation (`P.hueRamp`, `P.hsl`):** Adopted Codixel's rule that dark ramp steps shift cool (toward indigo/blue ~240°) and light steps shift warm (toward yellow/amber ~60°) with saturation peaking in midtones—never flat value-only ramps and never pure `#000000`.
- **Selective Outlining & Rim Lighting (`P.selout`, `P.rimLight`):** Extracted the exact directional 2-tone `selout` (lit outline on light-facing edges, deep hue-shifted shade on shadow edges) and pre-outline `rimLight` pass so the protagonist and key props pop cleanly against cozy rooms.
- **Anti-Mixel & Silhouette Hygiene (`P.smoothEdge`, `P.pixelPerfect`, `P.edgeCheck`, `P.pack`):** Adopted pixel-perfect L-corner cleanup for 1px diagonals, single-pixel nub/hole cleanup, deterministic hash/value `fbm` & seamless `loopNoise` for clouds/steam/glow, and PNG sprite-sheet unpacking/blitting.
- **Single-Sheet Visual Review Discipline:** Codixel insists on verifying sprites on numbered preview sheets rather than guessing blind; we bake this into `qa/verify.mjs` contact sheet generation.

### Intentionally Skipped
- **Interactive photo-to-pixel human-in-the-loop prompt flow (`P.removeBg`, `P.quantize`, `P.Rig` polygon bone-painting):** Unneeded for automated batch video rendering; instead we ship a curated, modular 8-pose protagonist sprite rig plus clean external PNG sprite-sheet + JSON metadata override hooks.
- **Raytraced 3D Gems (`P.Gem`), Doom-fire cellular automata (`P.HellFire`, `P.Breath`), and built-in GIF LZW encoder (`P.gif`):** Remotion + ffmpeg handles MP4 encoding natively; heavy per-frame cellular state machines break Remotion's stateless random-access `useCurrentFrame()` determinism.
- **Node `fs`/`zlib` coupled helpers inside browser code:** Cleanly separated pure browser/Remotion-safe TypeScript `pixelCore.ts` from Node-only CLI/QA scripts.

---

## 3. `remotion-dev/remotion` (Official Best Practices)

**Inspected:** Remotion 4 architecture, official composition/animation/audio/async patterns.

### Extracted & Adopted
- **Deterministic Video Engine (`1080x1920`, 30fps):** Every visual frame is a pure function of `useCurrentFrame()` + `useVideoConfig()` + validated `episode.json` props. Zero `Math.random()`, zero `Date.now()`, zero CSS animations or transitions.
- **Inline `<Composition>` + Zod Schema (`schema/episodeSchema.ts`) + `calculateMetadata`:** Episode duration is computed dynamically from the beat list inside `calculateMetadata` so 15s, 30s, 45s, and 60s episodes work automatically without editing React code.
- **Beat-Level Staging with `<Series>` / `<Sequence>`:** Each narrative beat mounts inside `<Sequence from={...} durationInFrames={...}>` for clean local beat timing (`useCurrentFrame()` starts at 0 per beat) while receiving `globalFrame` for unbroken background loops (stars, rain, steam, blinking).
- **Pixel-Snapped Motion (`spring()` / `interpolate()` + `Math.round()`):** All UI slide-ins, badge pops, stat bar damage-lag trails, camera pans, and screen shakes compute continuous Remotion physics and snap immediately to integer logical pixels before drawing to `<PixelCanvas>`.
- **Guaranteed Async Asset Loading (`delayRender()` / `continueRender()` / `cancelRender()`):** External PNG sprite-sheet overrides and JSON manifests load through a single memoized `useState(() => delayRender(...))` handle, preventing blank or half-loaded frames in headless Chromium.
- **Multi-Track `<Audio>` Scheduling (`EpisodeAudio.tsx`):** Procedural WAV SFX cues and optional lo-fi chiptune BGM + external VO track are scheduled declaratively using Remotion `<Sequence>` + `<Audio src={staticFile(...)} volume={...} loop={...} />`, guaranteeing sample-accurate sync across parallel Chromium render workers.

### Intentionally Skipped
- **DOM-based HTML/CSS text & box layouts over pixel art:** Rendering standard CSS flexbox cards or web fonts directly at 1080p creates jarring mixels next to 270x480 pixel sprites. Instead, ALL 5 layers—including 9-slice RPG windows and bitmap typography—render into the unified integer `<PixelCanvas>` and upscale cleanly by exact `4x` (or `6x`).
- **Remotion Lambda / Cloud Render scaffolding:** Kept lean and local-first (`npx remotion render` via `scripts/render-episode.mjs`), while remaining 100% compatible with Remotion Lambda if deployed later.
