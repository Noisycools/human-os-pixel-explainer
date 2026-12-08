# Human OS Pixel Explainer Plugin (v2.1.0 — Retention, Credibility, Series & Visual Craft)

A reusable Antigravity plugin and Remotion pixel-game video engine for producing studio-grade, retention-engineered 9:16 vertical 16-bit/hi-bit pixel-art explainer videos (15–60s) for TikTok, Instagram Reels, and YouTube Shorts.

## What's New in v2.1.0
- **Retention Story Architecture:** Sub-0.5s `2x` headline hooks (3 variants per episode: `paradox`, `counterintuitive`, `shame-reframe`), persistent `PatchLoadingBar` (`0% -> 100%`), mandatory 40–50% re-hooks, `<= 17` chars/sec reading speed, `1.0–1.5s` micro-event cadence, 60-second If-Then `PatchDiffCard`, interactive `ChoiceGridPredict` countdowns, and seamless loop seams.
- **Verified Science Credibility:** `references/science-claims-register.md` with `STRONG | CONTESTED | METAPHOR | COMMUNITY-CONCEPT` taxonomy and build-time claim/source validation in `render-episode.mjs`.
- **Series Identity & Two-Tier Production:** `references/series-bible.md` defining Standard (JSON-driven) vs. Flagship (bespoke TSX) tiers, `SeriesHudFrame`, `CoverFrame`, `EndCard`, recurring bestiary, and a 1-second chiptune sound logo.
- **Mobile Legibility & Compression Resilience:** Large `1.5x–2x` karaoke word-highlight captions (`16–18` chars/line), fixed coral/mint/amber/cyan color semantics + shape icons (`▼`/`▲`/`!`/`>`), `crt_glitch` Brain OS entry signature, lifted `cozy-midnight-desk` darks, `--hq` (CRF 14), `--compress-test` (3.5 Mbps stress check), and WCAG `<= 3` flashes/sec safety gate.
- **Analytics & Backlog Loop:** `analytics/episode-log.csv`, `references/postmortem.md` (Step 7), and `references/topic-backlog.md` (30 verified/tagged topics with 3 hook variants each).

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

# Standard JSON episode (with hook A/B variant selection)
node scripts/render-episode.mjs episodes/attention-residue.episode.json --hq --cover --hook-variant paradox
node ../qa/verify.mjs out/attention-residue.mp4 episodes/attention-residue.episode.json
```
