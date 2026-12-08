# Human OS Pixel Craft & Visual Quality Guide (v2.1)

Studio-grade indie hi-bit pixel art standard (*Eastward*, *Celeste*, *Stardew Valley* aesthetic) engineered for crisp, compression-resilient 9:16 mobile playback on TikTok, Reels, and Shorts.

---

## 1. Integer Canvas Resolutions & Anti-Mixel Law

| Mode | Logical `<CorePixelCanvas>` | Upscale Factor | Output Resolution | Best For |
| :--- | :--- | :--- | :--- | :--- |
| **`hibit` (default)** | `270 x 480` | `4x` integer | `1080 x 1920` | Cozy detailed rooms, crisp RPG HUD, legible large karaoke captions |
| **`retro` (optional)** | `180 x 320` | `6x` integer | `1080 x 1920` | Chunky GBA/SNES nostalgia, oversized icons, ultra-punchy hooks |

### Non-Negotiable Anti-Mixel Rules
1. **Single Unified Grid:** All depth layers (biome backdrop, focal dimming veil, props, protagonist, particles, HUD, karaoke captions, and transitions) render into ONE logical `Uint32Array` buffer (`270x480` or `180x320`).
2. **Exact Integer Upscaling:** Every logical pixel writes an exact `4x4` (or `6x6`) solid block into the `1080x1920` canvas `ImageData` (`ctx.imageSmoothingEnabled = false`, CSS `image-rendering: pixelated`).
3. **Zero Fractional Coordinates:** Wrap every `spring()` and `interpolate()` coordinate in `Math.round()`. Never rotate sprites smoothly; use stepped pixel poses or cardinal pixel shifts.
4. **Zero Pure Black (`#000000`):** Deepest outlines and shadows use hue-shifted dark plum, midnight indigo, or deep slate (`#1a152b`, `#23171d`, `#0d1522`).

---

## 2. Fixed Cross-Episode Color Semantics & Shape Redundancy

Never make viewers re-learn UI colors between episodes, and **never rely on color alone** (color-blind and low-brightness mobile viewers must read meaning from shape/icon too):

| Semantic Role | Fixed Color Token | Paired Shape / Icon (Mandatory) | Example Usage |
| :--- | :--- | :--- | :--- |
| **Debuff / Drain / Old Habit** | **Coral** (`pal.dangerBright`, `pal.dangerLight`) | Downward triangle `▼` / skull / `-` diff prefix | `▼ -22 FOCUS`, `- Switch immediately`, `DEBUFF` |
| **Buff / Gain / New Patch** | **Mint** (`pal.successBright`, `pal.successLight`) | Upward triangle `▲` / check / `+` diff prefix | `▲ +45 FOCUS`, `+ Write 1-line parking note`, `PATCH APPLIED` |
| **Warning / Re-Hook / Caution** | **Amber** (`pal.accentBright`, `pal.accentCore`) | `!` alert pip / warning diamond | `! RE-HOOK`, `CAUTION: RESIDUE ACTIVE` |
| **Info / System / Kernel** | **Cyan** (`pal.cyanBright`, `pal.cyanCore`) | `>` chevron / `i` info pip | `> BRAIN OS`, `HUMAN OS v2.1`, `PATCH LOADING` |

---

## 3. Curated Hue-Shifted Palettes (7 Core Palettes)

All ramps shift **cooler toward indigo/teal in shadows** and **warmer toward amber/cream in highlights**, with peak chroma in midtones.

1. `cozy-midnight-desk` — Late-night psychology & focus *(v2.1 compression-safe lifted darks: `void #1a152b`, `ink #251f3e`, `shadow #322b54`, `wallDark #373059`, `wallMid #494073` to prevent TikTok/Reels macro-blocking crush).*
2. `golden-hour-study` — Morning routines, clarity, and warm resolution.
3. `kernel-cyber-retro` — Brain OS cutaways & system diagnostics (paired with **`crt_glitch`** transition).
4. `obsidian-boss-arena` — High-stakes JRPG boss encounters & friction shields.
5. `misty-mountain-dawn` — Calm outdoor breakthrough & victory payoffs.
6. `subway-neon-rain` — Urban overstimulation, commute loops, and late-night scrolling.
7. `steamy-tile-spa` — Decompression, shower thoughts, and diffuse-mode rest.

---

## 4. Compression Resilience (TikTok / Reels / Shorts Recompression)

Social platforms re-encode uploaded 1080x1920 video down to **~3–4 Mbps H.264/HEVC**. Fine pixel textures that look crisp locally can smear or band after platform compression:

- **Master Render Quality:** Render masters with H.264 **CRF 12–16** (`--hq` flag uses CRF `14` in `scripts/render-episode.mjs`).
- **Avoid Large-Area Fine Dithering:** Reserve 4x4 Bayer dithering strictly for **narrow band strips (`<= 10–14px`), small light cones, and brief transitions**. NEVER fill >30% of the screen with 1px checkerboard dithering—H.264 motion estimation turns wide fine dithering into pulsing mud.
- **Lifted Shadow Floor (`cozy-midnight-desk`):** Keep room walls and shadows above ~12% luma (`#1a152b` void, `#373059` wallDark) so dark scenes survive aggressive chroma subsampling (`yuv420p`) without blocky banding.
- **Local Stress Test (`--compress-test`):** Run `node scripts/render-episode.mjs <target> --compress-test` (or `qa/verify.mjs` check #19) to re-encode a 3.5 Mbps H.264 proxy and re-verify macro-pixel sharpness and anti-banding.
- **Platform Draft Upload Test Procedure:**
  1. Upload the final `.mp4` as a **Private / Draft** video on TikTok and Instagram Reels.
  2. Play back on a physical 6-inch smartphone at **50% screen brightness** (not desktop fullscreen).
  3. Inspect: (a) 0.5s headline legibility, (b) dark wall shadow blocking, (c) karaoke caption crispness, (d) audio loop seam click, and (e) platform UI icon occlusion on right/bottom edges.

---

## 5. 9:16 Safe-Zone Coordinate Map & Focal Hierarchy

| Boundary | Percentage | `1080 x 1920` px | `270 x 480` logical px | `180 x 320` logical px |
| :--- | :--- | :--- | :--- | :--- |
| Top Safe Start | `>= 14%` | `y >= 269` | `y >= 68` | `y >= 45` |
| Bottom Safe End | `<= 78%` (22% bottom) | `y <= 1497` | `y <= 374` | `y <= 249` |
| Left Safe Start | `>= 5%` | `x >= 54` | `x >= 14` | `x >= 9` |
| Right Safe End | `<= 85%` (15% right) | `x <= 918` | `x <= 228` | `x <= 153` |
| **Usable Safe Box** | `80% W x 64% H` | `864 x 1228` | **`214 x 306`** | **`144 x 204`** |

### Focal Contrast & Anti-Clutter Discipline
- **Max 2 Stats Per Beat:** Never stack 3+ stat bars on screen simultaneously.
- **Enlarge the Primary Metaphor:** Give the hero visual metaphor (wall, residue ghost, diff card, slot machine) bold center-stage scale so viewers grasp the concept at a glance.
- **Dim & Desaturate Background Behind Focal Objects:** Apply a subtle dark-tinted focal scrim (`dimBackdrop` / `rectTintDither` or lower-contrast background wall values) behind the active hero object, `PatchDiffCard`, or caption band so the **focal contrast** between subject and backdrop stays unmistakable.
- **Clean Negative Space Beats Clutter:** Dress all 3 vertical bands (`0–18%` upper, `18–72%` midground, `72–100%` foreground) with calm environmental framing, NOT noisy micro-clutter. The automated dead-space QA threshold is calibrated to **`<= 35%` full-frame contiguous flat region** and **`<= 55%` bottom-third flat region** so intentional clean negative space around bold focal subjects is rewarded rather than punished.

---

## 6. Bitmap Typography & Karaoke Captions (Mobile Legibility Upgrade)

Legacy 1x `5x7` captions (`36px` physical on 1080p) are too small for effortless thumb-scroll reading on 6-inch phones.

- **Primary Caption Font (v2.1 Standard — `1.5x–2x` Effective Scale):**
  - Use our native **bold `7x10` / `8x11` large caption font** (`drawLargeCaptionText` = `10–11` logical px + 2px outline = **44–52 physical px**, `~1.5x` legacy size) OR **`2x` `5x7` bitmap font** (`14` logical px + outline = **64 physical px**, `~1.8x` legacy size) for punchy 2-line captions.
  - **Line Length:** Strictly **16–18 characters per line** (max 2–3 lines) so every phrase fits comfortably inside `SAFE_ZONE_270.w` (`214px`) at large scale.
  - **Default Mode — `karaoke` (Word-by-Word Highlight):** Full clause is visible in soft cream (`textMain`) inside a crisp outlined dark plate, while the currently spoken word pops in high-contrast **semantic color** (amber/white default, coral for debuff keywords, mint for buff/patch keywords, cyan for system/science terms).
  - **Optional Mode — `typewriter`:** Available per episode (`captionMode: 'typewriter'`) for terminal/diagnostic beats.
- **Headline Hook Font (`2x` Mandatory):**
  - `scale: 2` (`10x14` glyphs = `56–64` physical px) with full 8-neighbor dark outline (`outlineColor: pal.void`) + dark pixel backing plate (`plateBg`, `plateBorder`). Max 12 words, visible `< 0.5s`.
- **Small `5x7` (`1x`) Font Reserved For:** Compact HUD badges (`EP 02`, `PATCH LOADING 42%`), stat labels (`FOCUS 84%`), and terminal metadata—NEVER primary storytelling captions.

---

## 7. Brain OS Transition & Visual Safety

- **Canonical Brain OS Entry Transition:** Always use **`crt_glitch`** when cutting into Brain OS / kernel cutaway scenes so viewers immediately recognize the "zoom into the brain" cue across the entire series.
- **Photosensitivity & Comfort Safety (WCAG 2.3.1):**
  - Full-screen bright flashes and high-amplitude screen shakes MUST NOT exceed **3 per second** in any 1-second sliding window.
  - Keep `battle_encounter_flash` strobes strictly `<= 2` flashes inside the transition window.

---

## 8. Relatable Character Poses & Micro-Expressions (`src/core/characterRig.ts`)

Alongside core action poses (`idle_hero`, `walk_cycle`, `running_or_walking`, `run_dash`, `sitting_slumped`, `doomscrolling_bed_or_couch`, `slump_melt`, `frantic_typing`, `jump_arc`, `recoil_hit`, `slam_desk`, `celebrate_victory`), v2.1 adds hyper-relatable everyday poses & animated 2–3 frame micro-expressions:

- **New Poses:**
  - `staring_blank_screen`: Seated facing glowing blank white/cyan monitor with slow blink & frozen hovering hands over keyboard.
  - `opening_new_tab`: Rapid lean-in mouse-click twitch with multiplying miniature tab reflections in eyes/monitor glow.
  - `checking_clock`: Head turned sideways/upward squinting toward a wall clock or wrist watch with tense brow.
- **New 2–3 Frame Micro-Expressions (Moods):**
  - `startled_shock`: 3-frame snappy pop (wide sclera -> 1px jump-back overshoot -> tense settle) for sudden interrupts/re-hooks.
  - `relief_exhale`: 3-frame warm exhale (closed curved eyes -> shoulders drop 1px -> tiny visible exhale puff + soft smile) for Act 4 patch payoff.

---

## 9. Mandatory Pre-Render & Eye-Check Craft Gate

Before marking any episode complete, inspect `out/<slug>.qa-sheet.png` and stills via `read_file` to verify:
1. **Contextual Poses & Scarf Physics:** Grounded seating, no standing sprites on furniture, scarf draped indoors/at rest.
2. **Spatial Grounding & Zero Overlap:** Props grounded on surfaces/frames; no HUD colliding with hero face or window frames.
3. **Large Legible Captions & Semantic Icons:** `16–18` chars/line karaoke captions with outline + plate, color + shape icons (`▼`/`▲`/`!`/`>`).
4. **Focal Contrast & Calm Backdrops:** Hero metaphor pops over dimmed/muted background; no messy noise clutter.
5. **Speech Bubble Semantics:** Character tails point toward speaker; narrator frames have zero tails.
6. **Compression & Safety:** Clean under `--compress-test` (3–4 Mbps), `<= 3` full-screen flashes/sec, smooth loop seam.

---

## 10. Indonesian Localization Design (`meta.lang: "id"`)

Indonesian words are on average ~15–22% longer than English equivalents due to agglutinative affixes (`me-...-kan`, `per-...-an`, reduplication like `menunda-nunda`). To keep mobile legibility crisp without text clipping:

- **Schema Field:** Set `meta.lang: "id"` in `EpisodeSchema` (defaults to `"en"` when omitted).
- **Adjusted Line-Length Cap:** `HumanOsVideo` automatically tightens `drawKaraokeCaption`'s `maxCharsPerLine` from **`16`** (`en`) to **`15`** (`id`) at `scale: 2` (`56–64px` physical), preventing awkward 4th-line truncation inside `SAFE_ZONE_270.w` (`214px`).
- **Beat Copy Budget (`id`):** Keep Indonesian beat dialogue `<= 38` characters per 2.5–3.5s beat (`<= 16 CPS`) and prefer crisp conversational verbs (`tunda`, `pindah`, `catat`, `jeda`) over formal academic nominalizations.
- **Semantic Karaoke Keywords:** `src/core/bitmapFont.ts` includes Indonesian keyword sets across all 4 semantic roles (`lelah`/`tunda`/`macet` -> coral; `fokus`/`rencana`/`selesai` -> mint; `tunggu`/`bukan`/`waspada` -> amber; `otak`/`jika`/`maka`/`detik` -> cyan).
- **Localized HUD & Patch Diffs:** Keep compact RPG terms (`HP`, `RAM`, `FOCUS`, `PATCH`, `DEBUFF`, `BUFF`) universal, while localizing `PatchDiffCard` clauses (`JIKA ... -> MAKA ...`) and `EndCard` comment prompts (`DEBUFF KAMU HARI INI: 1/2/3?`).

