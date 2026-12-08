---
name: human-os-pixel-explainer
description: Produce studio-grade, non-repetitive 9:16 vertical 16-bit/hi-bit pixel-art explainer videos (15-60s) for TikTok, Instagram Reels, and YouTube Shorts using a Two-Tier Hybrid Core Pixel Engine (Standard JSON + Flagship Bespoke TSX), verified science claims, retention pacing, karaoke captions, and Remotion. Use whenever the user asks to create, script, animate, render, verify, or run post-mortems on a Human OS pixel-art explainer video.
---

# Human OS Pixel Explainer (v2.1 — Retention, Credibility, Series & Visual Craft)

```text
┌──────────────────────────────────────────────────────────────┐
│  LAYER 1: Reusable Core Engine (remotion-engine/src/core)    │
│  pixelCore · 7 palettes · large 7x10 karaoke font · 8 biomes │
│  15-pose characterRig · camera · particles · 5 transitions   │
│  SeriesHudFrame · PatchLoadingBar · PatchDiffCard · EndCard  │
│  ChoiceGridPredict · CoverFrame · PixelCursor · KeycapPrompt │
└─────────────────────────────┬────────────────────────────────┘
                              ▼
┌─────────────────────────────┴────────────────────────────────┐
│  LAYER 2A: Standard Tier (JSON Blueprint — Weekly Cadence)   │
│  episodes/<slug>.episode.json -> HumanOsVideo (src/core)     │
│                                                              │
│  LAYER 2B: Flagship Tier (Bespoke TSX — 1 per 4-5 Episodes)  │
│  src/episodes/<slug>/: episode.config.ts + props.ts + TSX    │
└──────────────────────────────────────────────────────────────┘
```

**Core Principle:** Maintain a recognizable **Human OS Series Frame** (`SeriesHudFrame`, signature red scarf, `PatchLoadingBar`, `crt_glitch` Brain OS entry, coral/mint/amber/cyan semantics, `PatchDiffCard`) while varying biomes, metaphors, and UI archetypes every episode.

## Progressive Disclosure References
- `references/human-os-story-formula.md` — v2.1 retention formula (0.5s headline hooks, 3 hook variants, progress bar, 40–50% re-hook, 17 CPS reading cap, 60s If-Then PatchDiffCard, ChoiceGridPredict CTA, seamless loop).
- `references/science-claims-register.md` — Verified evidence statuses (`STRONG`, `CONTESTED`, `METAPHOR`, `COMMUNITY-CONCEPT`), primary sources, and safe non-diagnostic framing.
- `references/series-bible.md` — Protagonist (`PROTAGONIST_NAME` + red scarf), Patch Notes numbering, recurring bestiary, 1s sound logo, and Standard vs. Flagship tier cadence.
- `references/pixel-craft-guide.md` — Integer grid purity, large karaoke typography (`16–18` chars/line), focal contrast, compression resilience (`--hq`, `--compress-test`, draft upload test), and `<= 3` flashes/sec visual safety.
- `references/postmortem.md` — How to read retention graphs, log runs in `analytics/episode-log.csv`, and iterate the story formula on completion & rewatch rate.
- `references/topic-backlog.md` — 30 psychology/productivity topics with 3 hook variants, evidence status, and Brain OS metaphors.
- `references/repo-extraction-notes.md` — Phase 0 reference audit notes.

## Engine Paths (`<SKILL_DIR>` = this skill's directory)
- Core Engine: `<SKILL_DIR>/remotion-engine/src/core/`
- Standard Episodes (JSON): `<SKILL_DIR>/remotion-engine/episodes/<slug>.episode.json`
- Flagship Episodes (Bespoke): `<SKILL_DIR>/remotion-engine/src/episodes/<slug>/`
- Audio Synthesizer: `<SKILL_DIR>/remotion-engine/scripts/generate-audio.mjs`
- Unified Render CLI: `<SKILL_DIR>/remotion-engine/scripts/render-episode.mjs`
- Automated QA Gate: `<SKILL_DIR>/qa/verify.mjs`
- Analytics Log: `<SKILL_DIR>/../../analytics/episode-log.csv`

---

## Strict 7-Step Production Workflow

### Step 1: Topic Selection, Science Verification & Visual Diversity Contract
Before authoring code or JSON, read `references/human-os-story-formula.md`, `references/science-claims-register.md`, and `references/series-bible.md`, then output:
1. **Production Tier & Series Metadata:** Standard (JSON) or Flagship (bespoke TSX), `episodeNo`, `patchVersion`, and optional bestiary cameo.
2. **Verified Science Claims (`claims` array):** Every claim tagged `STRONG`, `CONTESTED`, `METAPHOR`, or `COMMUNITY-CONCEPT` with a verified primary source. Never invent citations from memory; never use diagnostic language for ADHD/anxiety.
3. **3 Hook Variants (`<= 12` words each):** `paradox`, `counterintuitive`, and `shame-reframe` + chosen `primaryId` (rendered as a `2x` headline `< 0.5s`).
4. **Retention Blueprint:** Patch promise `< 20%`, concrete lived example + shame-free reframe in Act 2, mid-video re-hook at `40–50%` (Act 3 max `~10s` without re-hook), `0.3s` pre-reveal silence, 60-second If-Then `PatchDiffCard` `< 85%`, `ChoiceGridPredict` or comment CTA, seamless loop bridge.
5. **Visual Diversity Contract:** Min 2 distinct biomes (`src/core/biomes.ts`), palette pairing (`src/core/palettes.ts`), `crt_glitch` for Brain OS entry, UI archetype(s), min 2 camera moves, and (for Flagship) 3–6 custom props in `props.ts`.

### Step 2: Author Episode (Standard JSON OR Flagship TSX)
- **Standard Tier:** Author `remotion-engine/episodes/<slug>.episode.json` conforming to `EpisodeSchema` (`hook`, `headlineHook`, `claims`, `patch`, `series`, `captionMode: 'karaoke'`, `progressDevice`, `reHookAtSec`, `cta`, `loop`, multi-biome beats).
- **Flagship Tier:** Create `remotion-engine/src/episodes/<slug>/` (`episode.config.ts` with `claims` & `hook`, `props.ts`, `<EpisodeName>Episode.tsx`), and register it in `src/Root.tsx`, `src/episodes/registry.ts`, and `scripts/render-episode.mjs` (`BESPOKE_MAP`).

### Step 3: Typecheck & Claim/Craft Preflight
```powershell
cd "<SKILL_DIR>/remotion-engine"
npm run typecheck
```
Confirm zero TypeScript errors, zero `#000000`, zero unsourced claims, `<= 2` stats per beat, `16–18` chars/line karaoke captions, and strict `SAFE_ZONE_270` compliance (`x 14..228, y 68..374`).

### Step 4: Procedural Chiptune SFX, Sound Logo & BGM Generation
```powershell
cd "<SKILL_DIR>/remotion-engine"
npm run audio
```
Generates deterministic 16-bit WAV assets in `public/audio/` including the 1-second `human_os_logo.wav` sound logo and seamlessly loopable BGM tracks.

### Step 5: Render Master MP4, Cover Frame & Compression Stress Proxy
```powershell
cd "<SKILL_DIR>/remotion-engine"
node scripts/render-episode.mjs <slug-or-json> --hq --cover --compress-test
```
Supported flags:
- `--hook-variant <id>` — Render with one of the 3 authored hook variants for A/B testing.
- `--cover` — Export a dedicated `out/<slug>.cover.png` (`1080x1920`) CoverFrame (bold title + protagonist face).
- `--hq` — Encode master at H.264 CRF 14 (compression-resilient master).
- `--compress-test` — Produce a `~3.5 Mbps` re-encoded proxy (`out/<slug>.compress-test.mp4`) simulating TikTok/Reels compression.
- `--out <path.mp4>`, `--safe-guides`, `--stills-only`.
- **Claim Gate:** Render exits non-zero if `claims` is empty or any claim lacks a `source` (unless legacy `--allow-legacy` is explicitly passed for v1 backwards-compat testing).

### Step 6: Mandatory Automated 20-Check QA Gate & Visual Eye-Check
```powershell
node "<SKILL_DIR>/qa/verify.mjs" "<SKILL_DIR>/remotion-engine/out/<slug>.mp4" [episode.json]
```
`verify.mjs` enforces all 9 core craft checks (resolution/fps/duration, contact sheet, integer-sharp anti-blur/mixel, 0.4s anti-stiffness, multi-biome variety, 9:16 safe zone, local text contrast, relaxed anti-clutter dead-space `<=35%/55%`, audio loudness/headroom) PLUS 11 v2.1 checks:
1. **Hook Gate:** `<= 12` words and visible `< 0.5s`.
2. **Minimum Caption Size & Local Legibility:** Verifies caption height & `>= 3.6:1` local contrast.
3. **Reading Speed Ceiling:** `<= 17` chars/sec per beat.
4. **Micro-Event Density:** At least 1 visual/audio event per `1.5s`.
5. **Loop Seam Continuity:** Frame-last vs. frame-first similarity + audio loop boundary check.
6. **Patch Timing Window:** Promised `< 20%` and revealed `< 85%` of duration.
7. **Mid-Video Re-Hook Timing:** Present within `40–50%` of duration.
8. **Focal Contrast Gate:** Center focal stage luminance/edge contrast exceeds background border.
9. **Visual Safety Flash Limit:** `<= 3` full-screen luminance flashes per second.
10. **Compression Resilience Check:** Re-encodes at `~3.5 Mbps` and re-verifies macro-pixel block sharpness & anti-banding.
11. **Semantic Color Consistency Lint:** Verifies coral/mint/amber/cyan token alignment across metadata/UI.

Always open `out/<slug>.qa-sheet.png` (and `out/<slug>.cover.png` when generated) with `read_file` for a final human-eye craft check.

### Step 7: Post-Mortem & Data-Driven Formula Iteration
After publishing (and running the Draft Upload Test on a 6-inch phone), log real platform metrics in `analytics/episode-log.csv` and run the diagnostic playbook in `references/postmortem.md`:
- Primary KPIs: **Completion Rate**, **Average % Viewed (>100% = rewatch)**, **Saves/View**, and **Shares/View** (NOT vanity views).
- Diagnose exact second-level drop-offs (0–2s hook, 40–50% mid-video dip, 75%+ payoff exit) and feed winning hook styles (`paradox` vs. `counterintuitive` vs. `shame-reframe`) back into `references/human-os-story-formula.md` and `references/topic-backlog.md`.
