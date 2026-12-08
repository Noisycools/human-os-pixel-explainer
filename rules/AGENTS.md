# Human OS Pixel Explainer — Non-Negotiable Craft, Retention & Credibility Rules (v2.1)

These rules are active whenever the `human-os-pixel-explainer` plugin is enabled.

## 1. Two-Tier Hybrid Architecture & Anti-Repetition Mandate
- Never clone the exact same static desk room + identical HUD stack across consecutive episodes.
- Choose the appropriate production tier inside the consistent **Human OS Series Frame** (`references/series-bible.md`):
  - **Standard Tier** (`episodes/<slug>.episode.json` -> `HumanOsVideo`): JSON-driven multi-biome episodes using `src/core/` biomes, `characterRig`, `SeriesHudFrame`, `PatchLoadingBar`, `PatchDiffCard`, `ChoiceGridPredict`, and karaoke captions.
  - **Flagship Tier** (`remotion-engine/src/episodes/<slug>/`): Bespoke TSX module with 3–6 custom animated props in `props.ts` and custom multi-biome choreography (recommended cadence: 1 Flagship per 4–5 Standard episodes).
- Every episode MUST include:
  - At least **2 distinct visual biomes/environments** from `src/core/biomes.ts` (or custom-built).
  - Deliberately chosen **UI Archetype(s)** + at least one **simulated interactivity or prediction moment** (`<PixelCursor>`, `<KeycapPrompt>`, or `ChoiceGridPredict`).
  - At least **2 camera moves** and **2 distinct pixel transitions**—using **`crt_glitch`** as the canonical signature transition into **Brain OS** cutaways.

## 2. Retention, Hook & Scientific Credibility Mandate
- **Sub-0.5s Headline Hook:** Beat 1 MUST render a `2x` bitmap headline (`<= 12` words, `plateBg` + `outlineColor`) visible before `0.5s`. Author **3 hook variants** (`paradox`, `counterintuitive`, `shame-reframe`) per episode.
- **Progress Device & Pacing:** Show persistent `PatchLoadingBar` (`0% -> 100%`), promise the patch before `20%` duration, include a mid-video **re-hook at 40–50%** (Act 3 max `~10s` without a re-hook), deliver a concrete **If-Then `PatchDiffCard`** before `85%`, keep micro-events `<= 1.5s` apart, and keep caption reading speed `<= 17` chars/sec.
- **Verified Claims Only:** Every new episode MUST declare a non-empty `claims` array referencing `references/science-claims-register.md` with verified sources (never from memory). Label `METAPHOR` visuals explicitly, hedge `CONTESTED` claims, attribute `COMMUNITY-CONCEPT` terms honestly, and NEVER use diagnostic/medical language for ADHD or anxiety.

## 3. Integer Pixel-Grid Purity & Compression Resilience
- Render all visuals—including camera pan/zoom, particles, transitions, UI, and bitmap text—onto a unified logical `<CorePixelCanvas>` (`270x480` 4x -> `1080x1920`, or `180x320` 6x -> `1080x1920`).
- Enforce nearest-neighbor scaling everywhere (`imageSmoothingEnabled = false`, CSS `image-rendering: pixelated`, exact integer block upscaling). Zero mixels, zero CSS blur, zero sub-pixel transforms (`Math.round()` everything).
- **Compression Hygiene:** Render masters at CRF `12–16` (`--hq` = CRF 14), avoid wide-area fine 1px dithering that smears under TikTok/Reels 3–4 Mbps recompression, keep shadow luminance lifted on dark palettes (`cozy-midnight-desk`), and validate with `--compress-test`.

## 4. Hue-Shifted Palette & Fixed Color Semantics
- Never use raw `#000000` black or flat greyscale value ramps. Use the 7 curated palettes in `src/core/palettes.ts`.
- Enforce **fixed cross-episode color semantics** ALWAYS paired with redundant shape/icon indicators:
  - **Coral** = Debuff / Old Habit (paired with `▼` or `-`)
  - **Mint** = Buff / New Patch (paired with `▲` or `+`)
  - **Amber** = Warning / Caution (paired with `!`)
  - **Cyan** = Info / System / Brain OS (paired with `>`)

## 5. 9:16 Mobile Safe-Zone, Large Captions & Visual Safety
- Keep all hero focal points, HUD frames, `PatchDiffCard`, captions, and interactive prompts strictly inside the 9:16 mobile safe zone:
  - Top >= 14% (`y >= 68`), Bottom >= 22% (`y <= 374`), Right >= 15% (`x <= 228`), Left >= 5% (`x >= 14`) on `270x480`.
- **Large Karaoke Captions:** Default primary captions to `karaoke` (word-by-word semantic highlight) at `1.5x–2x` effective scale (`44–64px` physical), max `16–18` chars/line, with outline + dark plate.
- **Photosensitivity Safety:** Full-screen flashes and aggressive screen shakes MUST NOT exceed **3 per second**.

## 6. Focal Contrast, Contextual Poses & Calm 3-Band Composition (Anti-Clutter)
- Use `drawLayeredCharacter` with contextual anatomical pose rigs (including `staring_blank_screen`, `opening_new_tab`, `checking_clock` and `startled_shock` / `relief_exhale` micro-expressions). Keep the signature red scarf draped naturally at rest indoors.
- Limit HUD to **max 2 stats per beat**, enlarge the primary visual metaphor, and **dim/desaturate the background behind focal objects** so focal contrast stays high.
- Dress all 3 vertical bands calmly without creating visual clutter—intentional clean negative space around bold focal subjects is encouraged (dead-space gate calibrated to `<= 35%` full-frame / `<= 55%` bottom-third, paired with mandatory **Focal Contrast** verification).
- No `0.4s` window anywhere in the episode may have near-zero visual motion.

## 7. Mandatory Automated QA Gate & Post-Mortem Loop
- Always run `qa/verify.mjs` on the rendered `.mp4` (covering all 20 retention, craft, loop-seam, focal-contrast, flash-safety, and compression-resilience checks) and visually inspect `out/<slug>.qa-sheet.png` before delivery.
- Log published episode performance in `analytics/episode-log.csv` and follow `references/postmortem.md` (Step 7) to optimize completion rate and rewatches.
