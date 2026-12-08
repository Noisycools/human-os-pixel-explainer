---
name: human-os-pixel-explainer
description: Produce studio-grade, non-repetitive 9:16 vertical 16-bit/hi-bit pixel-art explainer videos (15-60s) for TikTok, Instagram Reels, and YouTube Shorts using a Two-Tier Hybrid Core Pixel Engine (Standard JSON + Flagship Bespoke TSX), verified science claims, retention pacing, karaoke captions, and Remotion. Use whenever the user asks to create, script, animate, render, verify, or run post-mortems on a Human OS pixel-art explainer video.
---

# Human OS Pixel Explainer (v2.2 — Plain-English Clarity, Single Analogy, VO-Caption Sync & Craft)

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
│  (Single source of truth for dialogue, captions & TTS VO)    │
│                                                              │
│  LAYER 2B: Flagship Tier (Bespoke TSX — 1 per 4-5 Episodes)  │
│  src/episodes/<slug>/: episode.config.ts + props.ts + TSX    │
└──────────────────────────────────────────────────────────────┘
```

**Core Principle:** Maintain a recognizable **Human OS Series Frame** (`SeriesHudFrame`, signature red scarf, `PatchLoadingBar`, `crt_glitch` Brain OS entry, coral/mint/amber/cyan semantics, `PatchDiffCard`) with **retro pixel-game charm and plain everyday English**—using **one relatable everyday analogy per video**, zero cryptic tech/RPG/academic jargon in narration, and **100% word-for-word sync** between narrator voiceover and on-screen captions.

## Progressive Disclosure References
- `references/human-os-story-formula.md` — v2.2 clarity & retention formula (Stranger Test, 1 everyday analogy, natural spoken copy, 0.5s headline hooks, 40–50% re-hook, 17 CPS cap, If-Then takeaway card, logical CTAs, seamless loop).
- `references/science-claims-register.md` — Verified evidence statuses (`STRONG`, `CONTESTED`, `METAPHOR`, `COMMUNITY-CONCEPT`), primary sources, plain-English screen translations, and safe non-diagnostic framing.
- `references/series-bible.md` — Protagonist (`BIT` + red scarf), Patch Notes numbering, recurring visual metaphors, 1s sound logo, and Standard vs. Flagship tier cadence.
- `references/pixel-craft-guide.md` — Integer grid purity, large karaoke typography (`16–18` chars/line), focal contrast, compression resilience (`--hq`, `--compress-test`, draft upload test), and `<= 3` flashes/sec visual safety.
- `references/postmortem.md` — How to read retention graphs (including jargon/comprehension drop-offs), log runs in `analytics/episode-log.csv`, and iterate the story formula.
- `references/topic-backlog.md` — 30 psychology/productivity topics with plain-English hooks, evidence status, and single everyday visual analogies.
- `references/repo-extraction-notes.md` — Phase 0 reference audit notes.

## Engine Paths (`<SKILL_DIR>` = this skill's directory)
- Core Engine: `<SKILL_DIR>/remotion-engine/src/core/`
- Standard Episodes (JSON): `<SKILL_DIR>/remotion-engine/episodes/<slug>.episode.json`
- Flagship Episodes (Bespoke): `<SKILL_DIR>/remotion-engine/src/episodes/<slug>/`
- Audio Synthesizer (SFX/BGM): `<SKILL_DIR>/remotion-engine/scripts/generate-audio.mjs`
- Voiceover & Word-Timing Synthesizer: `<SKILL_DIR>/remotion-engine/scripts/generate-voiceover.mjs`
- Unified Render CLI: `<SKILL_DIR>/remotion-engine/scripts/render-episode.mjs`
- Automated QA Gate: `<SKILL_DIR>/qa/verify.mjs`
- Analytics Log: `<SKILL_DIR>/../../analytics/episode-log.csv`

---

## Strict 7-Step Production Workflow

### Step 1: Topic Selection, Plain-English Analogy & Science Verification
Before authoring code or JSON, read `references/human-os-story-formula.md`, `references/science-claims-register.md`, and `references/series-bible.md`, then output:
1. **Production Tier & Series Metadata:** Standard (JSON) or Flagship (bespoke TSX), `episodeNo`, `patchVersion`, and optional recurring metaphor cameo (`en` primary language).
2. **Verified Science Claims (`claims` array) + Plain-English Translation:** Every claim tagged `STRONG`, `CONTESTED`, `METAPHOR`, or `COMMUNITY-CONCEPT` with a verified primary source in `claims`. Translate academic findings into everyday English for captions/VO (*"Studies show..."*), NEVER raw citations like `"Leroy 2009:"` or `"Psychologists proved..."`.
3. **One Universal Everyday Analogy + Story-Justified Biomes:** Pick **1 physical/everyday analogy** a non-tech, non-gamer viewer understands in 1 second (e.g. an unclosed stove burner, a sticky note on your screen, bricks blocking a door). Choose `>= 2` biomes from `src/core/biomes.ts` that make literal narrative sense (e.g., desk room -> mind visualization -> desk room; no random scenery teleports).
4. **3 Hook Variants (`<= 12` words each):** `paradox`, `counterintuitive`, and `shame-reframe` + chosen `primaryId` (rendered as a `2x` headline `< 0.5s`), written in plain natural English.
5. **Logical Continuity & Retention Blueprint:**
   - Natural spoken promise `< 20%`, concrete lived example + shame-free reframe in Act 2, mid-video re-hook at `40–50%` (Act 3 max `~10s` without re-hook), `0.3s` pre-reveal pause, concrete If-Then `PatchDiffCard` `< 85%`, logical CTA (`ChoiceGridPredict` / `EndCard` never quizzing terms before explaining them), and seamless loop bridge.
   - **Zero Cryptic Jargon (Opsi A):** Keep light game-feel terms (`focus`, `mental battery`, `quick fix`, `step 1/2/3`, `level up`) and ban coder/hardcore-gamer jargon (`DIFF`, `KERNEL`, `DAEMON`, `.EXE`, `.SYS`, `DEBUFF`, `RAM SPLIT`, `THERMAL THROTTLE`) from narration, captions, and primary UI labels. Use **one consistent term** for the solution from Beat 1 through the EndCard.

### Step 2: Author Episode (Single Source of Truth for VO & Captions)
- **Standard Tier:** Author `remotion-engine/episodes/<slug>.episode.json` conforming to `EpisodeSchema` (`meta.lang: "en"`, `hook`, `headlineHook`, `claims`, `patch`, `series`, `captionMode: 'karaoke'`, `progressDevice`, `reHookAtSec`, `cta`, `loop`, story-matched beats).
  - Write each beat's `hud.dialogue.text` in crisp, natural spoken English (`<= 16–17` CPS, wrapping cleanly into `<= 3` lines at `16` chars/line). This exact string drives **both** the voiceover and the karaoke captions. Use optional `dialogue.spokenText` *only* to spell out symbols/abbreviations for TTS pronunciation (e.g. `"30s"` -> `"30 seconds"`), never a different sentence.
- **Flagship Tier:** Create `remotion-engine/src/episodes/<slug>/` (`episode.config.ts` exporting shared `VO_CUES` / `claims` / `hook`, `props.ts`, `<EpisodeName>Episode.tsx`), and register it in `src/Root.tsx`, `src/episodes/registry.ts`, and `scripts/render-episode.mjs` (`BESPOKE_MAP`). Keep on-screen captions and VO reading from the exact same cue constants.

### Step 3: Typecheck & Clarity Preflight
```powershell
cd "<SKILL_DIR>/remotion-engine"
npm run typecheck
```
Confirm zero TypeScript errors, zero `#000000`, zero unsourced claims, `<= 2` stats per beat, `<= 3` lines per karaoke caption (`16` chars/line), zero unexplained jargon, and strict `SAFE_ZONE_270` compliance (`x 14..228, y 68..374`).

### Step 4: Procedural Chiptune Audio + Beat-Synced Voiceover Generation
```powershell
cd "<SKILL_DIR>/remotion-engine"
npm run audio
node scripts/generate-voiceover.mjs <episodes/slug.episode.json | slug>
```
- `npm run audio` generates deterministic 16-bit WAV SFX, `human_os_logo.wav`, and loopable BGM tracks in `public/audio/`.
- `generate-voiceover.mjs` reads the episode's `dialogue.text` directly, synthesizes `public/audio/vo_<slug>.wav`, captures TTS word/segment timestamps into `public/audio/vo_<slug>.timing.json`, and verifies every cue fits inside its beat window so subtitles and narrator voice stay 100% word-for-word synced. (Set `meta.voiceoverPath: "audio/vo_<slug>.wav"` in the episode JSON, or let `render-episode.mjs` auto-hydrate `vo_<slug>.wav` and `vo_<slug>.timing.json`.)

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
- **Gates:** Render fails if `claims` is empty/unsourced (unless `--allow-legacy`), or if `vo_<slug>.timing.json` is out of sync with beat `dialogue.text`.

### Step 6: Mandatory Automated 22-Check QA Gate & Visual Eye-Check
```powershell
node "<SKILL_DIR>/qa/verify.mjs" "<SKILL_DIR>/remotion-engine/out/<slug>.mp4" [episode.json] --require-vo
```
`verify.mjs` enforces all 9 core craft checks, 11 v2.1 retention/safety/compression checks, **PLUS 2 v2.2 clarity & sync checks (22 total)**:
1–9. Core pixel craft (1080x1920 @ 30fps, 6-keyframe sheet, integer-sharp scaling, 0.4s motion, multi-biome RGB variety, 9:16 safe zone, local text contrast, relaxed dead-space `<=35%/55%`, audio loudness/headroom).
10–20. Retention & safety (sub-0.5s hook `<=12` words, caption height `>=48px` physical, `<=17` CPS reading speed, `<=1.5s` micro-events, loop seam continuity, `<20%` promise / `<85%` reveal, `40–50%` re-hook, focal contrast, `<=3` flashes/sec, `~3.5 Mbps` compression test, semantic color & verified claims lint).
21. **Voiceover & Subtitle Sync Gate:** Verifies `vo_<slug>.wav` + `vo_<slug>.timing.json` presence, 100% text match between VO segments and on-screen beat dialogue/captions, and beat timing containment.
22. **Plain-Language Jargon & Caption Integrity Lint:** Flags banned coder/RPG/raw-citation jargon in spoken captions and primary UI labels, orphan `1/2/3` prompts, and karaoke line overflow (`> 3` lines). *(Pass `--allow-legacy` only for pre-v2.2 archived samples.)*

Always open `out/<slug>.qa-sheet.png` (and `out/<slug>.cover.png` when generated) with `read_file` for a final human-eye craft check.

### Step 7: Post-Mortem & Data-Driven Formula Iteration
After publishing (and running the Draft Upload Test on a 6-inch phone), log real platform metrics in `analytics/episode-log.csv` and run the diagnostic playbook in `references/postmortem.md` to optimize completion rate, rewatches, and comprehension.
