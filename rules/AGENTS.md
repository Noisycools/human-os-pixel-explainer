# Human OS Pixel Explainer — Non-Negotiable Craft & Anti-Repetition Rules

These rules are active whenever the `human-os-pixel-explainer` plugin is enabled.

## 1. Hybrid Core + Bespoke Episode Mandate (Ban Template Cloning)
- Never reuse the same static bedroom desk room or identical StatBar+DialogueBox stack across consecutive episodes.
- Every new episode MUST live in its own bespoke module (`remotion-engine/src/episodes/<slug>/`) with:
  - At least **2 distinct visual biomes/environments** from `src/core/biomes.ts` (or custom-built).
  - At least **3–6 custom topic-specific animated props** in `props.ts`.
  - Deliberately chosen **UI Archetype(s)** (`jrpg-battle-ui`, `retro-os-ui`, `platformer-hud`, `diegetic-world-ui`, `choice-grid-ui`) + at least one **simulated player input moment** (`<PixelCursor>` or `<KeycapPrompt>`).
  - At least **2 camera moves** (pan, shake, integer punch-in zoom) and **2 distinct pixel transitions** (`iris_wipe`, `pixel_dissolve`, `crt_glitch`, `battle_encounter_flash`, `horizontal_wipe`).

## 2. Integer Pixel-Grid Purity (Anti-Mixel & Anti-Blur)
- Render all visuals—including camera pan/zoom, particles, transitions, UI, and bitmap text—onto a unified logical `<CorePixelCanvas>` (`270x480` 4x -> `1080x1920`, or `180x320` 6x -> `1080x1920`).
- Enforce nearest-neighbor scaling everywhere (`imageSmoothingEnabled = false`, CSS `image-rendering: pixelated`, exact integer block upscaling).
- Never mix pixel densities (zero mixels), never apply CSS blur or sub-pixel transforms. Snap all coordinates with `Math.round()`.

## 3. Hue-Shifted Palette Discipline
- Never use raw `#000000` black or flat greyscale value ramps. Use the 7 curated palettes in `src/core/palettes.ts` (with optional accent overrides), shifting shadows cooler and highlights warmer.
- Use ordered 4x4 Bayer dithering strictly at narrow band transitions, light cones, and pixel dissolves.

## 4. 9:16 Mobile Safe-Zone Enforcement
- All hero focal points, UI archetypes, speech bubbles, interactive prompts, and cursors MUST remain strictly inside the 9:16 mobile safe zone:
  - Top >= 14% (`y >= 68` on `270x480`, `y >= 269` on `1080x1920`)
  - Bottom >= 22% (`y <= 374` on `270x480`, `y <= 1497` on `1080x1920`)
  - Right >= 15% (`x <= 228` on `270x480`, `x <= 918` on `1080x1920`)
  - Left >= 5% (`x >= 14` on `270x480`, `x >= 54` on `1080x1920`)

## 5. Fluid Game Feel, Contextual Poses & 3-Band Composition Density
- Use `drawLayeredCharacter` with contextual anatomical pose rigs (`sitting_slumped`, `doomscrolling_bed_or_couch`, `running_or_walking`, `walk_cycle`, etc.)—never place standing sprites on top of couches/chairs, and keep the red scarf draped naturally at rest indoors (trailing only during movement/wind).
- Physically ground all world props on stands/desks/pedestals with contact shadows (or explicit framed holographic panels), maintain collision-free safe grid spacing, enforce scrimmed/outlined text readability (`drawScrimmedLabel` / `plateBg`), point character speech tails upward toward the speaker (or omit tails on narrator captions), and dress all 3 vertical bands (`0–18%` upper, `18–72%` midground, `72–100%` foreground) with zero empty flat voids.
- No `0.4s` window anywhere in the episode may have near-zero visual motion.

## 6. Mandatory Automated QA Gate Before Delivery
- Always run `qa/verify.mjs` on the rendered `.mp4` (including Local Text Contrast & Dead-Space / Empty-Void checks) and visually inspect `out/<slug>.qa-sheet.png` before declaring an episode complete.
