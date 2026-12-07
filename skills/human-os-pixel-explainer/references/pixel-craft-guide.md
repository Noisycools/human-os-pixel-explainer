# Human OS Pixel Craft & Visual Quality Guide

Studio-grade indie hi-bit pixel art standard (*Eastward*, *Celeste*, *Stardew Valley* aesthetic) engineered for crisp 9:16 mobile playback.

---

## 1. Integer Canvas Resolutions & Anti-Mixel Law

| Mode | Logical `<PixelCanvas>` | Upscale Factor | Output Resolution | Best For |
| :--- | :--- | :--- | :--- | :--- |
| **`hibit` (default)** | `270 x 480` | `4x` integer | `1080 x 1920` | Cozy detailed rooms, crisp RPG HUD, legible subtitles |
| **`retro` (optional)** | `180 x 320` | `6x` integer | `1080 x 1920` | Chunky GBA/SNES nostalgia, oversized icons, ultra-punchy hooks |

### Non-Negotiable Anti-Mixel Rules
1. **Single Unified Grid:** All 5 depth layers (sky, room/Brain OS props, protagonist, dithered glow/particles, 9-slice RPG HUD + bitmap text) render into ONE logical `Uint32Array` buffer (`270x480` or `180x320`).
2. **Exact Integer Upscaling:** Every logical pixel writes an exact `4x4` (or `6x6`) solid block into the `1080x1920` canvas `ImageData` (plus `ctx.imageSmoothingEnabled = false` and CSS `image-rendering: pixelated`).
3. **Zero Fractional Coordinates:** Wrap every `spring()` and `interpolate()` position in `Math.round()`. Never rotate sprites by arbitrary smooth angles; use pre-authored stepped poses or cardinal pixel shifts.
4. **Zero Pure Black (`#000000`):** Deepest outlines and shadows use hue-shifted dark plum, midnight indigo, or deep slate (`#141122`, `#23171d`, `#0d1522`).

---

## 2. Curated Hue-Shifted Color Palettes (24–28 Colors Each)

All ramps shift **cooler toward indigo/teal in shadows** and **warmer toward amber/cream in highlights**, with peak chroma in midtones.

### Palette A: `cozy-midnight-desk` (Default — Late-Night Psychology & Focus)
| Role | Hex Swatches (Dark -> Light) |
| :--- | :--- |
| Void / Outline / Deep Indigo | `#141122`, `#1d1832`, `#282245`, `#362f5c` |
| Muted Lavender Walls | `#463d6e`, `#5c5288`, `#766ca3`, `#978ec2` |
| Warm Wood & Desk | `#2d1e2b`, `#4a2d36`, `#734241`, `#9e5d4b`, `#c9825c` |
| Warm Amber Lamp Glow | `#d97c38`, `#f2a649`, `#ffd275`, `#fff0bd` |
| Cyan Monitor & Brain Glow | `#18425e`, `#236e8c`, `#38a8bd`, `#72e0e8`, `#c4fbff` |
| Coral Debuff Red | `#6e2236`, `#b8374a`, `#f05b63`, `#ff9c94` |
| Mint Buff Green | `#1b4f4a`, `#2a8775`, `#4ec9a3`, `#a3f5d2` |
| UI Cream / Parchment Ink | `#d4ced9`, `#f4efe6` |

### Palette B: `golden-hour-study` (Morning Routines, Habits & Clarity)
| Role | Hex Swatches (Dark -> Light) |
| :--- | :--- |
| Deep Espresso / Teal Shadow | `#23171d`, `#362229`, `#1f3b4d`, `#2d586b` |
| Warm Terracotta & Wall | `#5c2e31`, `#8c443c`, `#bd6348`, `#e08a58` |
| Honey Sunlight Beams | `#e69c3a`, `#f5be58`, `#ffe082`, `#fff6cc` |
| Sage Plant & Buff | `#284d45`, `#3f7a66`, `#6bb38a`, `#b2e6be` |
| Warm Wood & Books | `#472826`, `#6e3c31`, `#9c5941`, `#c7825a` |
| Crimson Debuff Alert | `#6b1f2e`, `#ad3242`, `#e65555`, `#ffa094` |
| Cream Parchment UI | `#634b42`, `#c9b49a`, `#e8dac5`, `#faf3e6` |

### Palette C: `kernel-cyber-retro` (Brain OS Cutaways & System Diagnostics)
| Role | Hex Swatches (Dark -> Light) |
| :--- | :--- |
| Kernel Void & Chassis | `#0d1522`, `#152236`, `#1f324d`, `#2c4669` |
| Circuit Slate & Grid | `#3b5d85`, `#527ca6`, `#76a3c9`, `#a8cde8` |
| Phosphor Teal (Nominal) | `#12474a`, `#1c7a78`, `#2eb8a8`, `#6ef0d8`, `#c2fff2` |
| Amber Warning LEDs | `#663914`, `#b3651d`, `#f09a29`, `#ffd257`, `#fff2b3` |
| Critical Bug Coral | `#5c182c`, `#a32944`, `#eb4960`, `#ff8f99` |
| Memory Violet (Processes) | `#382359`, `#5e3a8f`, `#8f5ec7`, `#c79ef2` |
| Crisp Terminal White | `#cfdce8`, `#f2f7fc` |

---

## 3. 5-Layer Atmospheric Depth Stack

Render strictly back-to-front every frame:
1. **Layer 1 — Parallax Sky / Window Backdrop:** Banded night/sunset sky with Bayer-dithered horizon transitions, slowly drifting pixel clouds, diagonal rain streaks or twinkling stars (deterministic hash phase), and distant cityscape silhouettes.
2. **Layer 2 — Room / Brain OS Environment Props:** Detailed desk, glowing dual-tone monitor with animated code/tabs, steaming ceramic mug, multi-colored bookshelf, wall clock with moving pixel hands, potted monstera plant, warm desk lamp, or Brain OS PCB circuit grid & copper traces.
3. **Layer 3 — Protagonist Sprite & Brain OS Actors:** Expressive mascot shaded with hue-shifted ramps + directional `rimLight` + 2-tone `selout` outline (`lit` top-left, `shade` bottom-right). Never flat silhouettes.
4. **Layer 4 — Pixel-Snapped Atmosphere:** Ordered 4x4 Bayer-dithered volumetric light cones from the desk lamp and monitor, slow-drifting dust motes, rising coffee steam pixels, and hit-flash overlays.
5. **Layer 5 — Diegetic 9-Slice RPG HUD & Bitmap Typography:** Crisp beveled 9-slice RPG windows, `StatBar`, `StatusBadge`, `QuestCard`, `SkillTreeNode`, `DialogueBox`, and `FloatingStatText`, strictly inside the 9:16 safe zone.

---

## 4. Ordered 4x4 Bayer Dithering Rules

Use the normalized 4x4 Bayer threshold matrix:
```text
 0  8  2 10
12  4 14  6
 3 11  1  9
15  7 13  5
```
- **Light Cones & Glows:** Map falloff density `0.0..0.55` against `bayer4x4(x, y)` to tint underlying pixels smoothly toward the warm lamp or cyan monitor color without breaking the pixel grid.
- **Shading Transitions:** Use `band(v, n, x, y, 0.28)` so each color forms a clean flat shape and dithering occurs ONLY in a narrow strip along the boundary.

---

## 5. 9:16 Safe-Zone Coordinate Map

TikTok, Instagram Reels, and YouTube Shorts occlude the top (status bar / tabs), bottom (captions / handle / audio bar), and right edge (like / comment / share buttons).

| Boundary | Percentage | `1080 x 1920` px | `270 x 480` logical px | `180 x 320` logical px |
| :--- | :--- | :--- | :--- | :--- |
| Top Safe Start | `>= 14%` | `y >= 269` | `y >= 68` | `y >= 45` |
| Bottom Safe End | `<= 78%` (22% bottom) | `y <= 1497` | `y <= 374` | `y <= 249` |
| Left Safe Start | `>= 5%` | `x >= 54` | `x >= 14` | `x >= 9` |
| Right Safe End | `<= 85%` (15% right) | `x <= 918` | `x <= 229` | `x <= 153` |
| **Usable Safe Box** | `80% W x 64% H` | `864 x 1228` | **`215 x 306`** | **`144 x 204`** |

**Vertical Safe-Box Layout Zones (`270x480`):**
- **Zone A — Top RPG HUD (`y: 68..126`):** Episode badge + `StatBar` cluster (HP / Stamina / Focus / Dopamine) + `StatusBadge` pop-ins.
- **Zone B — Hero Focal Stage (`y: 128..278`):** Protagonist at desk, Brain OS cutaway modules, Quest Card / Skill Tree overlays, floating stat popups.
- **Zone C — RPG Dialogue & Subtitle Box (`y: 284..372`):** 9-slice `DialogueBox` with 24x24 expressive character portrait, typewriter caption text, and bouncing pixel caret.
- **Outside Safe Box (`y < 68`, `y > 374`, `x > 229`):** Pure atmospheric room bleed (window top, bookshelf edges, lower desk legs, floor rug, ambient lighting)—ZERO critical text, ZERO HUD meters, ZERO character faces.

---

## 6. Bitmap Typography Standards

- **Primary Readable Font:** Custom crisp `6x8` bitmap pixel glyphs rendered with a 1px dark hue-shifted drop shadow (effective height **9 logical px** on `270x480` = **36 physical px** on `1080x1920`), easily readable on 6-inch mobile screens.
- **Headline / Floating Impact Font:** Bold `2x` integer pixel scale (`12x16` logical px = `48x64` physical px) with full 8-neighbor 1px dark outline AND subtle dark pixel backing pill/plate (`plateBg` + `plateBorder`) for hook banners (`-25 FOCUS`, `LEVEL UP!`, `BUG DETECTED!`).
- **Max Line Length:** Keep dialogue lines to **22–28 characters per line** (max 3 lines per beat) so viewers absorb every line in under 1.8 seconds.

---

## 7. Mandatory Pre-Render Visual Craft, Staging & Composition Checks

Every bespoke episode MUST pass all 6 visual craft checks before rendering final `.mp4` output:

### Check 1 — True Contextual Character Poses & Physical Grounding
- **Ban Copy-Paste Standing Sprites:** Never place an upright standing character on top of couch cushions, beds, or stools. Match the anatomical pose rig in `src/core/characterRig.ts` to the physical action:
  - `sitting_slumped`: Seated deeply inside a couch/chair with bent thighs & shins hanging over the front cushion edge onto the floor, reclined torso, relaxed arms, and contextual floor boot shadow.
  - `doomscrolling_bed_or_couch`: Seated/hunched forward holding a glowing pixel smartphone with 4-frame animated thumb-flick motion and cyan screen light cast onto the face & upper chest.
  - `running_or_walking` (and `walk_cycle`): Articulated 4-frame stride cycle with distinct leg separation, bent knee passing frame, heel lift, and counter-swinging arms.
- **Physically Contextual Secondary Motion:** Use `scarfMode: 'auto'` (or explicit `'draped'` / `'trailing'`). Indoors and at rest, the red scarf MUST drape naturally downward over the chest/collar. It may only trail horizontally during active movement (`walk_cycle`, `running_or_walking`, `run_dash`, `jump_arc`, `recoil_hit`, `celebrate_victory`) or outdoor wind (`wind > 0.15`).

### Check 2 — Spatial Grounding, Collision-Free Layout & Perspective Consistency
- **No Arbitrary Mid-Air Floating Props:** Every physical world prop (slot machine, CPU reactor, battery core, furniture) MUST either:
  1. Rest solidly on a physical stand, desk, wooden workbench, arcade cabinet base, charging dock, or stone shrine pedestal with a grounded dark contact shadow, OR
  2. Be explicitly styled inside a framed holographic/UI diagnostic panel (`mount: 'holo_frame'`).
- **Collision-Free Layout Pass (`SAFE_SLOTS_270` / `LayoutGuard`):** Enforce non-overlapping bounding boxes so:
  - Top hook banners (`y: 68..88`) NEVER cut across window frames (`winY >= 100`).
  - Floating/docked HUD widgets (e.g. `StaminaBatteryCore`) NEVER overlap background hero props (e.g. lamps, clocks).
  - Enemy/folder/slime sprites maintain `>= 20px` clearance from the protagonist's face/head.
- **Single-Perspective Lock Per Scene:** Never mix a flat top-down/wall-to-wall checkerboard grid with side-view characters and floating sky clouds in the same layer. Every interior must separate ceiling, wall, and perspective-correct floor cleanly.

### Check 3 — Guaranteed Text Readability & Scrim/Outline Rules
- **Mandatory Outline + Dark Pixel Pill (`drawScrimmedLabel` / `plateBg`):** Every floating label (`CPU: 22% COOL`, `100% FULL`, `STAMINA: 0%`, `BUG DETECTED!`, `WORRY`, `TASKS`, `GUILT`, `-15 STAMINA`) MUST render with a full 8-neighbor 1px dark outline (`pal.void`) AND a semi-opaque/solid dark pixel plate/pill (`plateBg`, `plateBorder`) so light/white text achieves `>= 4.5:1` local contrast even over clouds, dithered mist, or city lights.
- **Muted Background Contrast Behind Active UI:** Keep wall tiles, checkerboards, and fog/mist bands low-contrast behind text and HUD zones.

### Check 4 — Speech Bubble Semantics (`drawSpeechBubble`)
- **Character Speech (`speaker: 'character'`):** Point the speech bubble tail directly toward the speaking character (`tailDir: 'up'` with `targetX: heroX` when the bubble sits below the character; `tailDir: 'down'` only when the bubble sits above the character's head). NEVER point a bottom speech bubble's tail downward into empty floor!
- **Narrator / Explainer Captions (`speaker: 'narrator'`):** Remove the speech tail completely (`tailDir: 'none'`) and render a clean 9-slice RPG caption frame with corner accent pips.

### Check 5 — Indie Pixel Craft Over Raw Geometric Primitives
- Never ship raw monochrome triangle trees, flat blank rectangle rugs, or untextured boxes.
- Upgrade all background props to layered indie pixel silhouettes matching the craft level of hero sprites:
  - Trees (`drawIndiePixelPine`): 4 overlapping stepped foliage tiers, serrated pixel bough edges, 3 hue-shifted shading clusters, sunlit rim highlights, and shaded trunks.
  - Interior props: fringed woven rugs with muted geometric patterns, stacked books with spines, trailing potted ivy, tufted cushions with throw blankets, and steaming mugs.

### Check 6 — 9:16 Vertical Composition Density & 3-Band Anti-Dead-Space Rule
- **Eliminate Large Flat Voids:** Never leave large contiguous empty single-color slabs (`> 25%` of the frame or `> 45%` of the bottom third).
- **Proportional Hero Framing:** Size the protagonist (~54px tall on `270x480`) and primary visual metaphors boldly so hero subjects read clearly on 6-inch mobile screens.
- **Dress All 3 Vertical Bands (while keeping interactive UI/text strictly inside `SAFE_ZONE_270`):**
  1. **Upper Band (`0–18%`, `y: 0..86`):** Atmospheric framing — crown molding, hanging pendant lamps, upper bookshelves, trailing vines, ceiling girders + cable conduits, starry dawn clouds, or retro OS top menu chrome.
  2. **Midground Hero Band (`18–72%`, `y: 86..345`):** Cohesive environmental storytelling props in lower-contrast supporting tones (framed wall art, frosted spa windows, towel shelves, server blade racks, mountain ridges) so focal action pops.
  3. **Lower Foreground Band (`72–100%`, `y: 345..480`):** Layered foreground depth — patterned fringed rugs + slippers + foreground coffee table, perspective gridded catwalk + operator console edge, teak floor slats + bath mat + hinoki bucket, grassy meadow hillocks + mossy foreground boulders + swaying grass reeds, or retro OS kernel monitor + taskbar dock.
