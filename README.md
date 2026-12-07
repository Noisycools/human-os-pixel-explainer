# Human OS Pixel Explainer Plugin (v2 — Hybrid Core + Bespoke Episodes)

A reusable Antigravity plugin and Remotion pixel-game video engine for producing studio-grade, visually diverse 9:16 vertical 16-bit/hi-bit pixel-art explainer videos (15–60s) for TikTok, Instagram Reels, and YouTube Shorts.

## Architecture: Two-Layer Hybrid Engine

1. **Reusable Core Engine (`skills/human-os-pixel-explainer/remotion-engine/src/core/`)**
   - `pixelCore.ts`: Integer `PixelBuf`, 4x4 Bayer dithering, Codixel `rimLight` + `selout`, exact 4x/6x integer block upscaler.
   - `palettes.ts`: 7 distinct hue-shifted palettes + custom accent override builder (zero `#000000`).
   - `camera.ts`: Pixel-snapped pan, micro/impact shake, integer punch-in zoom, hit-stop freezer.
   - `particles.ts`: Stateless deterministic fire plumes, shattering brick debris, impact sparks, confetti, speed lines.
   - `transitions.ts`: 5 retro game transitions (`iris_wipe`, `pixel_dissolve`, `crt_glitch`, `battle_encounter_flash`, `horizontal_wipe`).
   - `biomes.ts`: 8 composable environments (`cozy_desk_hallway`, `jrpg_battle_arena`, `retro_os_desktop`, `misty_mountain_path`, `topdown_floorplan`, `steamy_bathroom`, `subway_rain_street`, `brain_control_room`).
   - `characterRig.ts`: Layered procedural rig with 1–2 frame scarf/hair follow-through lag, 4–8 frame cycles, anticipation squash, and 1-frame smear trails.
   - `uiArchetypes.ts`: 5 modular UI archetypes (`jrpg-battle-ui`, `retro-os-ui`, `platformer-hud`, `diegetic-world-ui`, `choice-grid-ui`) + `<PixelCursor>` and `<KeycapPrompt>` simulated player input controllers.
   - `audioSync.ts`: Multi-track Remotion `<Audio>` scheduler + deterministic audio-reactive energy envelope.

2. **Bespoke Per-Episode Modules (`skills/human-os-pixel-explainer/remotion-engine/src/episodes/<slug>/`)**
   - Reference v2 showcase: `wall-of-awful/` — *"Why a 5-Minute Task Feels Like Fighting a Final Boss (The Wall of Awful)"* (35s, 4 biomes, 5 bespoke animated props, live rejected cursor + `[SPACE]` wall-shatter payoff).

## Quick Start

```powershell
cd ~/.gemini/config/plugins/human-os-pixel-explainer/skills/human-os-pixel-explainer/remotion-engine
npm install
npm run audio
npm run render:boss
npm run qa:boss
```
