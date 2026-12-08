# Human OS International Short-Form Story Formula (v2.1 — Retention, Credibility & Rewatch)

Designed for global English-speaking Gen Z & Millennial viewers on TikTok, Instagram Reels, and YouTube Shorts (15–60s). Every episode translates a hyper-specific psychology, neuroscience, or productivity friction point into a shame-free **"Human OS" system quirk + 60-second actionable If-Then patch**, engineered for **completion rate, rewatches, saves, and shares**.

---

## Core Retention Architecture

1. **Sub-0.5s Headline Hook (`2x` Bitmap Font + Plate + Outline):**
   - The primary hook MUST appear as a large `2x` headline (`scale: 2`, `plateBg`, `outlineColor`) strictly inside the 9:16 safe zone, **<= 12 words**, visible and readable in **under 0.5 seconds** (no slow fade-in or delayed typewriter reveal).
   - **Dialogue boxes explain; headlines hook.** Never bury the opening hook inside a small bottom dialogue box.
   - **Mandatory 3 Hook Variants per Episode:** Every episode authors 3 variants in `hook.variants` and selects one as `primaryId` (the others can be batch-rendered for A/B testing via `--hook-variant <id>`):
     1. **`paradox`** — Names an ironic contradiction (*"Did nothing all day—yet your stamina bar hit 12%?"*).
     2. **`counterintuitive`** — Challenges a common belief (*"Switching tasks for 10 seconds costs 20 minutes of focus."*).
     3. **`shame-reframe`** — Reframes self-blame as an OS mechanic (*"You aren't lazy. Your brain still has yesterday's tab open."*).
2. **Persistent Progress Device (`PATCH LOADING 0% -> 100%`):**
   - Render `PatchLoadingBar` consistently inside the top safe zone so viewers see continuous forward progress toward the payoff.
   - **Promise Before 20%, Deliver Before 85%:** Explicitly promise the concrete OS patch before `20%` of total runtime, and reveal the full patch (`PatchDiffCard`) before `85%` of total runtime so viewers stay through the mechanism and get real value before the outro.
3. **Mid-Video Re-Hook (Open Loop at 40–50%):**
   - Insert a crisp re-hook question, visual twist, or escalated stakes between **40% and 50%** of video duration (e.g., *"Wait—finishing the task STILL doesn't clear it?"* or *"Here's the part nobody warns you about..."*).
   - **Act 3 Cap:** Act 3 (Brain OS Mechanism) MUST NOT run longer than **~10 seconds** without a re-hook or visual state pivot.
4. **Micro-Event Cadence (`1.0–1.5s`) + `0.3s` Pre-Reveal Breath:**
   - Schedule at least **1 visual micro-event every 1.0–1.5 seconds** inside every beat: floating stat delta (`-18 FOCUS`), `!` / `?` alert pip, micro camera nudge, prop state toggle, cursor hover, or karaoke keyword flash.
   - Insert a deliberate **0.3-second beat of audio silence/breath** (9 frames @ 30fps) immediately before the main mechanism twist or Act 4 patch reveal so the payoff hits harder.
5. **Reading Speed Ceiling (`<= 17 chars/sec`):**
   - Newly appearing on-screen caption text MUST stay at or below **~17 characters per second (CPS)** per beat (`chars / durationSec <= 17`). Mobile viewers scanning pixel art + HUD + captions simultaneously drop off when text outruns comfortable reading pace.
6. **Seamless Audio-Visual Loop:**
   - The final 1.5–2.0 seconds must bridge syntactically and visually back into Frame 1 (matching palette/framing anchor + loop-friendly BGM bar boundary with zero click or abrupt fade-out gap) to drive natural rewatches.

---

## The 4-Act Pacing Blueprint (30–40s Sweet Spot)

### Act 1: Sub-0.5s Headline Hook & Patch Promise (`0.0s – 5.5s` / `0–18%`)
- **Rule of Frame 1:** Open *in media res* with motion already happening—protagonist mid-reaction, focal prop moving, and the `2x` **Headline Hook** (<= 12 words) locked on screen before `0.5s`.
- **Progress Device:** `PATCH LOADING` starts at `5%–15%` and promises the fix before `20%` duration (*"Patch loading: 60-sec reset incoming."*).
- **Audio Cue:** 1-second Human OS sound logo / crisp `debuff_hit` or `ui_click` by `0.2s`, with BGM seated cleanly underneath.

### Act 2: Shame-Free Reframe & Hyper-Specific Situation (`5.5s – 13.0s` / `18–40%`)
- **Mandatory Shame-Free Reframe:** Explicitly remove self-blame (*"You aren't broken—your OS has a background bug."* / *"It's not laziness. It's unclosed attention state."*).
- **Hyper-Specific Lived Example (No Generic Labels):** Anchor the viewer in one concrete, instantly recognizable micro-moment (e.g., *"You glanced at one Slack ping mid-report, closed it in 8 seconds, and stared at a blank line for 12 minutes."*), NEVER generic abstractions like *"Distractions hurt your productivity."*
- **Visual Staging:** Use contextual relatable poses (`staring_blank_screen`, `opening_new_tab`, `checking_clock`, `doomscrolling_bed_or_couch`), max **2 stats** per beat, with coral debuff + downward triangle `▼`.

### Act 3: Brain OS Cutaway Mechanism + Mid-Video Re-Hook (`13.0s – 24.0s` / `40–72%`)
- **Signature Transition:** ALWAYS enter Brain OS via **`crt_glitch`** (paired with `kernel-cyber-retro` palette or high-contrast cutaway lighting).
- **Mandatory Re-Hook (`40–50%`):** Open Act 3 (or pivot mid-Act 3 before 10s elapse) with a sharp open loop (*"Why does a 5-second glance linger for 20 minutes?"*).
- **Credibility Hygiene:** Every scientific claim MUST match `references/science-claims-register.md` and be declared in the episode's `claims` array with a verified source.
  - Mark `METAPHOR` visuals explicitly as models (e.g., *"Think of working memory like a desktop..."*).
  - Frame `CONTESTED` theories cautiously; never present unreplicated claims as settled fact.
  - Never use diagnostic medical language for ADHD, anxiety, or burnout.
- **0.3s Pre-Reveal Breath:** Drop BGM/SFX to a brief 0.3s quiet pause right before revealing the root cause or transitioning into the Act 4 patch.

### Act 4: 60-Second If-Then PatchDiffCard + Interactive CTA + Loop (`24.0s – 35.0s` / `72–100%`)
- **Actionable If-Then Patch (Delivered `< 85%`):**
  - Write the patch as a concrete **Implementation Intention** (`IF [specific cue] -> THEN [concrete action]`) that the viewer can test in **<= 60 seconds** today.
  - Render it as **`PatchDiffCard`** (terminal diff UI: coral `-` row for the old reflex, mint `+` row for the new If-Then habit, strictly inside the safe zone) so viewers naturally **screenshot and save** it.
  - Show a crisp **Before -> After Stat Comparison** (e.g., `FOCUS 28% -> 84% ▲` in mint with upward triangle).
- **Interactive "Guess First" + Save/Share CTA:**
  - Include a **`ChoiceGridPredict`** beat (`choice-grid-ui` with a ~2.0-second countdown bar before reveal) OR an interactive `EndCard` comment prompt that takes 1 tap to answer (*"Your biggest debuff today: 1 / 2 / 3?"*).
  - Optimize the ending for **Saves** (*"Save this patch for your next task switch"*) and **Shares** (*"Send to someone with 47 tabs open"*), never generic "like and subscribe".
- **Seamless Loop Bridge (Final `1.5–2.0s`):**
  - Return visual framing/palette toward Frame 1's anchor and end on a syntactic loop clause that flows straight back into the Frame 1 headline hook.

---

## Beat Timing, Word Budget & Reading Speed Table

Target ceiling: **<= 17 characters/sec (CPS)** for newly appearing caption text per beat (~2.5–3.0 words/sec).

| Target Duration | Total Frames (30fps) | Beat Count | Spoken / Caption Word Budget | Max New Caption Chars | Patch Promise (`<20%`) | Re-Hook (`40–50%`) | Patch Reveal (`<85%`) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **15 seconds** | 450 | 4–5 beats | 32–42 words | ~210–240 chars | <= 3.0s | 6.0–7.5s | <= 12.7s |
| **30 seconds (Standard default)** | **900** | **7–8 beats** | **65–80 words** | **~420–480 chars** | **<= 6.0s** | **12.0–15.0s** | **<= 25.5s** |
| **35–40 seconds (Flagship sweet spot)** | **1050–1200** | **8–10 beats** | **78–100 words** | **~500–620 chars** | **<= 7.0–8.0s** | **14.0–20.0s** | **<= 29.7–34.0s** |
| **45 seconds** | 1350 | 10–12 beats | 95–115 words | ~640–720 chars | <= 9.0s | 18.0–22.5s | <= 38.2s |
| **60 seconds** | 1800 | 13–15 beats | 125–150 words | ~850–960 chars | <= 12.0s | 24.0–30.0s | <= 51.0s |

---

## Copywriting Rules for International Mobile Viewers
- **16–18 characters per line** for primary karaoke captions (max 2–3 lines per card) so each phrase is scannable in a single eye fixation.
- **Zero filler intros:** Never open with *"In today's video..."*, *"Hey guys!"*, or *"Let's talk about..."*.
- **Shame-free second person:** Speak as a calm, witty co-pilot debugging a shared operating system (`"your OS"`, `"this default bug"`, `"run this patch"`).
- **Semantic RPG vocabulary:** `HP`, `STAMINA`, `FOCUS`, `DEBUFF ▼`, `BUFF ▲`, `PATCH`, `IF -> THEN`, `RAM`, `LOOP`, `XP`.
- **Clean punctuation:** Use hyphens, colons, arrows (`->`), and short clauses—never dense walls of text.
