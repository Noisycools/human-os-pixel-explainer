# Human OS Pixel Explainer — Non-Negotiable Craft, Retention & Clarity Rules (v2.2)

These rules are active whenever the `human-os-pixel-explainer` plugin is enabled.

## 1. Two-Tier Hybrid Architecture & Story-Justified Visuals
- Never clone the exact same static desk room + identical HUD stack across consecutive episodes.
- Choose the appropriate production tier inside the consistent **Human OS Series Frame** (`references/series-bible.md`):
  - **Standard Tier** (`episodes/<slug>.episode.json` -> `HumanOsVideo`): JSON-driven multi-biome episodes using `src/core/` biomes, `characterRig`, `SeriesHudFrame`, `PatchLoadingBar`, `PatchDiffCard`, `ChoiceGridPredict`, and karaoke captions.
  - **Flagship Tier** (`remotion-engine/src/episodes/<slug>/`): Bespoke TSX module with 3–6 custom animated props in `props.ts` and custom multi-biome choreography (recommended cadence: 1 Flagship per 4–5 Standard episodes).
- Every episode MUST include:
  - At least **2 distinct visual biomes/environments** from `src/core/biomes.ts` (or custom-built) that are **logically justified by the story** (e.g. desk room -> inside-the-mind metaphor cutaway -> back to desk room). Never teleport to an unrelated biome (such as a subway street or mountain trail) unless the narration happens there.
  - Deliberately chosen **UI Archetype(s)** + at least one **simulated interactivity or prediction moment** (`<PixelCursor>`, `<KeycapPrompt>`, or `ChoiceGridPredict`).
  - At least **2 camera moves** and **2 distinct pixel transitions**—using **`crt_glitch`** as the canonical signature transition into **Brain OS** cutaways.

## 2. Plain-English Clarity, Single Analogy & Exact VO-Caption Sync (Opsi A)
- **Primary Language (`en` Default):** Author all scripts, captions, UI labels, and voiceovers in natural everyday **English** (`meta.lang: "en"`).
- **One Everyday Analogy Rule:** Anchor the entire episode on **ONE universal, physical everyday analogy** (e.g. an open tab left running, a stacked brick wall blocking a door, a heavy backpack, a slot machine). Never stack 3–4 competing metaphors inside one 30-second short.
- **Anti-Jargon / Lightweight Game Feel (Opsi A):** Keep the retro pixel-game aesthetic and universally understood light terms (`focus`, `energy`, `mental battery`, `quick reset`, `trap`, `step 1/2/3`, `level up`), while **BANNING** insider programmer, sysadmin, hardcore-gamer, or raw academic jargon from spoken narration, captions, and primary UI labels:
  - **Never put in VO, captions, or primary UI labels:** `DIFF`, `KERNEL`, `DAEMON`, `.EXE`, `.SYS`, `DEBUFF`, `BUFF` (as nouns), `RAM SPLIT`, `THERMAL THROTTLE`, `AVOIDANCE LOAD`, `BG_THREADS`, `UNPARKED LOOPS`, unexplained `UGLY DRAFT` (explain as *"messy 30-second first draft"*), or raw author-year citations like `"Leroy 2009: open tasks leave residue."`.
  - **Plain-English Science Translation:** Put formal citations in the `claims` metadata array, and translate the mechanism into warm, conversational English on screen (*"Research on task switching shows part of your focus stays stuck behind."*).
- **Logical Continuity & No Orphan Prompts:** Keep terminology consistent from Beat 1 to the end card. Never quiz viewers in `ChoiceGridPredict` on an unfamiliar term before explaining it, and never show a numbered comment prompt (`1 / 2 / 3?`) unless those exact 1/2/3 choices were clearly shown.
- **Single-Source Voiceover & Exact Subtitle Sync:** Always generate voiceover audio (`vo_<slug>.wav`) and word/segment timings (`vo_<slug>.timing.json`) directly from the episode's `dialogue` / caption script via `scripts/generate-voiceover.mjs`. On-screen captions MUST match the spoken narrator **word-for-word** (using optional `spokenText` only for symbol pronunciation like `30s` -> `30 seconds`), and karaoke word highlights MUST follow the voiceover timing manifest.

## 3. Retention, Hook & Scientific Credibility Mandate
- **Sub-0.5s Headline Hook:** Beat 1 MUST render a `2x` bitmap headline (`<= 12` words, `plateBg` + `outlineColor`) visible before `0.5s`. Author **3 hook variants** (`paradox`, `counterintuitive`, `shame-reframe`) per episode.
- **Progress Device & Pacing:** Show persistent `PatchLoadingBar` (`0% -> 100%`, using plain labels like `QUICK FIX`), promise the practical fix naturally in spoken copy before `20%` duration, include a mid-video **re-hook at 40–50%** (Act 3 max `~10s` without a re-hook), deliver a concrete **If-Then `PatchDiffCard`** before `85%`, keep micro-events `<= 1.5s` apart, and keep caption reading speed `<= 17` chars/sec.
- **Verified Claims Only:** Every new episode MUST declare a non-empty `claims` array referencing `references/science-claims-register.md` with verified sources (never from memory). Label `METAPHOR` visuals explicitly, hedge `CONTESTED` claims, attribute `COMMUNITY-CONCEPT` terms honestly, and NEVER use diagnostic/medical language for ADHD or anxiety.

## 4. Integer Pixel-Grid Purity & Compression Resilience
- Render all visuals—including camera pan/zoom, particles, transitions, UI, and bitmap text—onto a unified logical `<CorePixelCanvas>` (`270x480` 4x -> `1080x1920`, or `180x320` 6x -> `1080x1920`).
- Enforce nearest-neighbor scaling everywhere (`imageSmoothingEnabled = false`, CSS `image-rendering: pixelated`, exact integer block upscaling). Zero mixels, zero CSS blur, zero sub-pixel transforms (`Math.round()` everything).
- **Compression Hygiene:** Render masters at CRF `12–16` (`--hq` = CRF 14), avoid wide-area fine 1px dithering that smears under TikTok/Reels 3–4 Mbps recompression, keep shadow luminance lifted on dark palettes (`cozy-midnight-desk`), and validate with `--compress-test`.

## 5. Hue-Shifted Palette & Fixed Color Semantics
- Never use raw `#000000` black or flat greyscale value ramps. Use the 7 curated palettes in `src/core/palettes.ts`.
- Enforce **fixed cross-episode color semantics** ALWAYS paired with redundant shape/icon indicators:
  - **Coral** = Old Habit / Drain (paired with `▼` or `-`)
  - **Mint** = New Fix / Gain (paired with `▲` or `+`)
  - **Amber** = Warning / Caution (paired with `!`)
  - **Cyan** = Info / Mind View (paired with `>`)

## 6. 9:16 Mobile Safe-Zone, Large Captions & Visual Safety
- Keep all hero focal points, HUD frames, `PatchDiffCard`, captions, and interactive prompts strictly inside the 9:16 mobile safe zone:
  - Top >= 14% (`y >= 68`), Bottom >= 22% (`y <= 374`), Right >= 15% (`x <= 228`), Left >= 5% (`x >= 14`) on `270x480`.
- **Large Karaoke Captions:** Default primary captions to `karaoke` (word-by-word highlight synced to voiceover) at `1.5x–2x` effective scale (`44–64px` physical), max `16–18` chars/line (<= 3 lines), with outline + dark plate.
- **Photosensitivity Safety:** Full-screen flashes and aggressive screen shakes MUST NOT exceed **3 per second**.

## 7. Focal Contrast, Contextual Poses & Calm 3-Band Composition (Anti-Clutter)
- Use `drawLayeredCharacter` with contextual anatomical pose rigs (including `staring_blank_screen`, `opening_new_tab`, `checking_clock` and `startled_shock` / `relief_exhale` micro-expressions). Keep the signature red scarf draped naturally at rest indoors.
- Limit HUD to **max 2 stats per beat**, enlarge the primary visual metaphor, and **dim/desaturate the background behind focal objects** so focal contrast stays high.
- Dress all 3 vertical bands calmly without creating visual clutter—intentional clean negative space around bold focal subjects is encouraged (dead-space gate calibrated to `<= 35%` full-frame / `<= 55%` bottom-third, paired with mandatory **Focal Contrast** verification).
- No `0.4s` window anywhere in the episode may have near-zero visual motion.

## 8. Mandatory Automated QA Gate & Post-Mortem Loop
- Always run `qa/verify.mjs` on the rendered `.mp4` (covering all retention, craft, loop-seam, focal-contrast, flash-safety, compression-resilience, **VO-caption sync**, and **plain-language jargon lint** checks) and visually inspect `out/<slug>.qa-sheet.png` before delivery.
- Log published episode performance in `analytics/episode-log.csv` and follow `references/postmortem.md` (Step 7) to optimize completion rate and rewatches.
