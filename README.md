# Human OS Pixel Explainer Plugin (v2.2.0 — Plain-English Clarity, Single Analogy, VO-Caption Sync & Craft)

A reusable Antigravity plugin and Remotion pixel-game video engine for producing studio-grade, retention-engineered 9:16 vertical 16-bit/hi-bit pixel-art explainer videos (15–60s) for TikTok, Instagram Reels, and YouTube Shorts.

## What's New in v2.2.0
- **Plain-English Clarity & Single Everyday Analogy (Opsi A):** Keeps retro pixel-game charm (`FOCUS`, `ENERGY`, `QUICK FIX`, `STEP 1/2/3`) while banning cryptic programmer/sysadmin/RPG jargon (`DIFF`, `KERNEL`, `DAEMON`, `.EXE`, `DEBUFF`, `RAM SPLIT`) and raw academic citations (`Leroy 2009:`) from spoken scripts, captions, and primary UI labels. Enforces **one universal everyday analogy** and **story-justified biome switches** per episode.
- **Single-Source Voiceover & Word-Synced Karaoke Captions:** `scripts/generate-voiceover.mjs` now reads beat `dialogue.text` directly from episode JSON, captures `edge-tts` `WordBoundary` timestamps into `public/audio/vo_<slug>.timing.json`, and `render-episode.mjs` + `HumanOsVideo.tsx` drive word-by-word karaoke highlights and smooth BGM ducking (`EpisodeAudio.tsx`) straight from actual spoken timings.
- **22-Check Automated QA Gate (`qa/verify.mjs`):** Adds **Check 21 (Voiceover & Subtitle Sync Gate)** and **Check 22 (Plain-Language Jargon & Caption Integrity Lint)** on top of all 20 retention, pixel-craft, loop-seam, safety, and compression checks.
- **Previous v2.1 Foundations Retained:** Sub-0.5s `2x` headline hooks (3 variants), persistent progress bar, 40–50% re-hooks, `<= 17` CPS reading ceiling, If-Then takeaway card, `ChoiceGridPredict`, `CoverFrame`, `--hq` (CRF 14), `--compress-test` (3.5 Mbps), `science-claims-register.md`, `analytics/episode-log.csv`, and 30-topic `topic-backlog.md`.

## Architecture: Two-Tier Hybrid Engine

1. **Reusable Core Engine (`skills/human-os-pixel-explainer/remotion-engine/src/core/`)**
   - `pixelCore.ts`: Integer `PixelBuf`, 4x4 Bayer dithering, Codixel `rimLight` + `selout`, exact 4x/6x integer block upscaler.
   - `palettes.ts`: 7 hue-shifted palettes (with compression-safe lifted darks) + custom accent override builder (zero `#000000`).
   - `bitmapFont.ts`: Crisp `5x7` HUD font + large bold `7x10` caption font + `drawKaraokeCaption` with semantic keyword highlighting.
   - `camera.ts`, `particles.ts`, `transitions.ts`, `biomes.ts` (8 biomes), `characterRig.ts` (15 contextual poses + `startled_shock` & `relief_exhale` expressions).
   - `uiArchetypes.ts`: 5 UI archetypes + `PatchLoadingBar`, `PatchDiffCard`, `ChoiceGridPredict`, `CoverFrame`, `EndCard`, `SeriesHudFrame`, `PixelCursor`, `KeycapPrompt`.
   - `audioSync.tsx`: Multi-track Remotion `<Audio>` scheduler + voiceover ducking + deterministic audio-reactive envelope.

2. **Standard Tier (JSON Blueprints — `remotion-engine/episodes/*.episode.json`)**
   - Reference v2.1 Standard episode: `episodes/attention-residue.episode.json` (*The 10-Second Tab Tax* — verified Leroy 2009 + Gollwitzer & Sheeran 2006 claims, 3 hook variants, karaoke captions, `PatchLoadingBar`, `PatchDiffCard`, `ChoiceGridPredict`, loop seam).

3. **Flagship Tier (Bespoke Modules — `remotion-engine/src/episodes/<slug>/`)**
   - Reference v2.1 Flagship showcase: `wall-of-awful/` (*Why a 5-Minute Task Feels Like Fighting a Final Boss* — updated with 3 hook variants, `SeriesHudFrame`, `PatchLoadingBar`, `PatchDiffCard`, `COMMUNITY-CONCEPT` claim attribution, and seamless loop).

## Quick Start

```powershell
cd ~/.gemini/config/plugins/human-os-pixel-explainer/skills/human-os-pixel-explainer/remotion-engine
npm install
npm run typecheck
npm run audio

# Flagship episode (HQ + cover + compression resilience test)
node scripts/render-episode.mjs wall-of-awful --hq --cover --compress-test
node ../qa/verify.mjs out/wall-of-awful.mp4

# Standard JSON episode: generate word-synced VO, render HQ + cover, and run 22-check QA
node scripts/generate-voiceover.mjs episodes/attention-residue.episode.json
node scripts/render-episode.mjs episodes/attention-residue.episode.json --hq --cover --compress-test
node ../qa/verify.mjs out/attention-residue.mp4 episodes/attention-residue.episode.json --require-vo
```
