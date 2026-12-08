# Human OS International Short-Form Story Formula (v2.2 — Plain-English Clarity, Single Analogy & Retention)

Designed for global English-speaking viewers on TikTok, Instagram Reels, and YouTube Shorts (15–60s). Every episode translates one relatable psychology, neuroscience, or productivity friction point into **one universal everyday analogy + one 60-second If-Then reset**, engineered for **instant comprehension, completion rate, rewatches, saves, and shares**.

---

## Plain-English & Single-Analogy Clarity Rules (Opsi A)

Retro pixel visuals give the channel its charm—**never let insider jargon block comprehension.**

1. **The Stranger Test (Understand in 1 Listen):**
   - A non-tech, non-gamer viewer scrolling at 1x speed must understand every spoken line and caption on the first watch without pausing.
   - Speak in **full, natural English phrases**, never clipped robot telegraphese (avoid lines like `"60s focus patch loading now"` or `"Tells your brain: parked"`).
2. **One Universal Everyday Analogy per Video:**
   - Anchor the whole video on **one physical, everyday analogy** anyone recognizes immediately (e.g., *an unclosed kitchen burner*, *a wall of emotional bricks blocking a doorway*, *an overstuffed backpack*, *a slot machine*).
   - **Never stack 3–4 competing metaphors** (such as browser tabs + computer RAM + conveyor belts + car parking) inside one 30-second video.
3. **Opsi A Vocabulary (Light Game Feel, Zero Cryptic Jargon):**
   - **Use freely (universally understood):** `FOCUS`, `ENERGY`, `MENTAL BATTERY`, `QUICK FIX`, `RESET`, `TRAP`, `STEP 1 / 2 / 3`, `IF -> THEN`, `LEVEL UP`.
   - **NEVER put in spoken voiceover, captions, or primary UI labels:** `DIFF`, `KERNEL`, `DAEMON`, `.EXE`, `.SYS`, `DEBUFF`, `BUFF` (as nouns), `RAM SPLIT`, `THERMAL THROTTLE`, `AVOIDANCE LOAD`, `BG_THREADS`, `UNPARKED LOOPS`, unexplained `UGLY DRAFT` (say *"a messy 30-second first draft"*), or raw author-year citations like `"Leroy 2009: open tasks leave residue."`.
4. **Story-Justified Biomes Only:**
   - Biome switches (`>= 2`) MUST follow the physical story (e.g., Desk Room -> Inside-the-Mind Analogy Cutaway -> Desk Room). Never teleport BIT onto a subway street or mountain highway unless the story actually happens there.
5. **Logical Continuity & No Orphan Prompts:**
   - Keep **one consistent term** for the core problem and the fix from Beat 1 through the EndCard (never call the fix `"1-LINE NOTE"` in Beat 5, `"resume line"` in Beat 6, and `"parking note"` in the card).
   - Never quiz viewers in `ChoiceGridPredict` on a solution label before explaining what it means, and never ask a numbered comment prompt (`1 / 2 / 3?`) unless those exact 3 numbered options were shown on screen.
6. **Single Source of Truth for Voiceover & Captions:**
   - Each beat's `dialogue.text` is the **single source of truth** for both spoken voiceover (`vo_<slug>.wav`) and on-screen karaoke captions. Use optional `dialogue.spokenText` *only* for symbol pronunciation (`"30s"` -> `"30 seconds"`), never a different sentence.

---

## Core Retention Architecture

1. **Sub-0.5s Headline Hook (`2x` Bitmap Font + Plate + Outline):**
   - The primary hook MUST appear as a large `2x` headline (`scale: 2`, `plateBg`, `outlineColor`) strictly inside the 9:16 safe zone, **<= 12 words**, visible and readable in **under 0.5 seconds** (no slow fade-in or delayed typewriter reveal).
   - **Dialogue boxes explain; headlines hook.** Never bury the opening hook inside a small bottom dialogue box.
   - **Mandatory 3 Hook Variants per Episode:** Every episode authors 3 variants in `hook.variants` and selects one as `primaryId` (for `--hook-variant <id>` A/B testing):
     1. **`paradox`** — Names an ironic contradiction (*"Did nothing all day—why do you feel exhausted?"*).
     2. **`counterintuitive`** — Challenges a common belief (*"Checking one quick message steals 20 minutes of focus."*).
     3. **`shame-reframe`** — Reframes self-blame cleanly (*"You aren't lazy. Your brain still has the last task open."*).
2. **Persistent Progress Device (`QUICK FIX 0% -> 100%`):**
   - Render `PatchLoadingBar` consistently inside the top safe zone (`QUICK FIX` -> `FIX READY`) so viewers see continuous forward progress toward the payoff.
   - **Promise Before 20%, Deliver Before 85%:** Promise the practical reset naturally before `20%` of total runtime (*"Here is a 30-second reset that actually clears it."*), and reveal the full If-Then `PatchDiffCard` before `85%`.
3. **Mid-Video Re-Hook (Open Loop at 40–50%):**
   - Insert a crisp re-hook question, visual twist, or escalated stakes between **40% and 50%** of video duration (*"Wait—closing the message STILL didn't clear your head?"* or *"Here's why resting didn't recharge you..."*).
   - **Act 3 Cap:** Act 3 (Brain OS Mechanism) MUST NOT run longer than **~10 seconds** without a re-hook or visual state pivot.
4. **Micro-Event Cadence (`1.0–1.5s`) + `0.3s` Pre-Reveal Breath:**
   - Schedule at least **1 visual micro-event every 1.0–1.5 seconds** inside every beat: floating stat delta (`-18 FOCUS`), `!` / `?` alert pip, micro camera nudge, prop state toggle, cursor hover, or karaoke keyword highlight.
   - Insert a deliberate **0.3-second beat of audio silence/breath** (9 frames @ 30fps) immediately before the main mechanism twist or Act 4 fix reveal so the payoff hits harder.
5. **Reading Speed Ceiling (`<= 17 chars/sec`):**
   - Newly appearing on-screen caption text MUST stay at or below **~17 characters per second (CPS)** per beat (~2.5–3.0 words/sec). Use natural conversational phrasing within `<= 3` lines (`16` chars/line).
6. **Seamless Audio-Visual Loop:**
   - The final 1.5–2.0 seconds must bridge syntactically and visually back into Frame 1 (matching palette/framing anchor + loop-friendly BGM bar boundary with zero click or abrupt fade-out gap) to drive natural rewatches.

---

## The 4-Act Pacing Blueprint (30–40s Sweet Spot)

### Act 1: Sub-0.5s Headline Hook & Natural Promise (`0.0s – 5.5s` / `0–18%`)
- **Rule of Frame 1:** Open *in media res* with motion already happening—protagonist mid-reaction, focal prop moving, and the `2x` **Headline Hook** (<= 12 words) locked on screen before `0.5s`.
- **Progress Device:** Top progress bar starts climbing (`4%–15%`), while narrator promises a concrete fix naturally before `20%` (*"Here's a 30-second fix that breaks the freeze."*).
- **Audio Cue:** 1-second Human OS sound logo / crisp `debuff_hit` or `ui_click` by `0.2s`, with BGM ducked cleanly under voiceover.

### Act 2: Shame-Free Reframe & Everyday Example (`5.5s – 13.0s` / `18–40%`)
- **Mandatory Shame-Free Reframe:** Explicitly remove self-blame in plain English (*"You aren't lazy—your brain is treating an open task like unfinished business."*).
- **Universal Lived Example:** Anchor the viewer in one concrete, instantly recognizable everyday moment (*"You checked one quick message mid-work, closed it in 8 seconds, then stared blankly for 12 minutes."*), avoiding niche software assumptions where universal everyday examples work better.
- **Visual Staging:** Use contextual relatable poses (`staring_blank_screen`, `opening_new_tab`, `checking_clock`, `doomscrolling_bed_or_couch`), max **2 stats** per beat, with coral drain + downward triangle `▼`.

### Act 3: Inside-the-Mind Cutaway + Mid-Video Re-Hook (`13.0s – 24.0s` / `40–72%`)
- **Signature Transition:** ALWAYS enter the mind cutaway via **`crt_glitch`** (paired with `kernel-cyber-retro` palette or clear cutaway contrast).
- **Mandatory Re-Hook (`40–50%`):** Open Act 3 (or pivot mid-Act 3 before 10s elapse) with a sharp, plain-English question (*"Why does an 8-second glance hijack the next 20 minutes?"*).
- **Plain-English Credibility Hygiene:** Every scientific claim MUST match `references/science-claims-register.md` and be declared in `claims` with its formal citation. On screen, translate it cleanly:
  - Say *"Studies on task switching found..."* instead of *"Leroy 2009: open tasks leave residue."*
  - Label `METAPHOR` visuals explicitly (*"Picture your focus like a desk with half-done papers..."*).
  - Frame `CONTESTED` theories cautiously; never use diagnostic medical language for ADHD, anxiety, or burnout.
- **0.3s Pre-Reveal Breath:** Drop BGM/SFX briefly right before revealing the practical Act 4 takeaway.

### Act 4: 60-Second If-Then Takeaway Card + Logical CTA + Loop (`24.0s – 35.0s` / `72–100%`)
- **Actionable If-Then Fix (Delivered `< 85%`):**
  - Write the fix as one concrete **If-Then step** (`IF [specific cue] -> THEN [concrete action]`) that anyone can try in **<= 60 seconds** today, using the exact same wording introduced earlier.
  - Render it as **`PatchDiffCard`** (coral `-` Old Habit row, mint `+` New Fix row, strictly inside the safe zone) with a clear **Before -> After** meter (`FOCUS 24% -> 86% ▲`).
- **Logical Interactive CTA:**
  - If using **`ChoiceGridPredict`**, quiz viewers only on concepts/options already made clear—never introduce mystery shorthand before explaining it.
  - Optimize `EndCard` for **Saves** (*"Save this tip for your next work block"*) and **Shares** (*"Send to someone stuck in 20 tabs"*). Only use `"1 / 2 / 3?"` in `commentPrompt` if 3 numbered options are clearly listed on screen.
- **Seamless Loop Bridge (Final `1.5–2.0s`):**
  - Return visual framing/palette toward Frame 1's anchor and end on a smooth spoken bridge clause that flows grammatically right back into Frame 1's headline hook.

---

## Beat Timing, Word Budget & Reading Speed Table

Target ceiling: **<= 17 characters/sec (CPS)** for newly appearing caption text per beat (~2.5–3.0 words/sec).

| Target Duration | Total Frames (30fps) | Beat Count | Spoken / Caption Word Budget | Max New Caption Chars | Fix Promise (`<20%`) | Re-Hook (`40–50%`) | Fix Reveal (`<85%`) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **15 seconds** | 450 | 4–5 beats | 32–42 words | ~210–240 chars | <= 3.0s | 6.0–7.5s | <= 12.7s |
| **30 seconds (Standard default)** | **900** | **7–8 beats** | **65–80 words** | **~420–480 chars** | **<= 6.0s** | **12.0–15.0s** | **<= 25.5s** |
| **35–40 seconds (Flagship sweet spot)** | **1050–1200** | **8–10 beats** | **78–100 words** | **~500–620 chars** | **<= 7.0–8.0s** | **14.0–20.0s** | **<= 29.7–34.0s** |
| **45 seconds** | 1350 | 10–12 beats | 95–115 words | ~640–720 chars | <= 9.0s | 18.0–22.5s | <= 38.2s |
| **60 seconds** | 1800 | 13–15 beats | 125–150 words | ~850–960 chars | <= 12.0s | 24.0–30.0s | <= 51.0s |

---

## Copywriting Rules for Broad English Viewers
- **16–18 characters per line** for primary karaoke captions (strictly `<= 3` lines per beat) so each phrase is scannable in one eye fixation.
- **Zero filler intros:** Never open with *"In today's video..."*, *"Hey guys!"*, or *"Let's talk about..."*.
- **Natural second person:** Speak like a calm, relatable friend explaining how your mind works (`"your focus"`, `"this mental trap"`, `"try this 30-second reset"`).
- **Light game-feel vocabulary (Opsi A):** `FOCUS`, `ENERGY`, `BATTERY`, `TRAP`, `RESET`, `QUICK FIX`, `IF -> THEN`, `STEP 1 / 2 / 3`, `LEVEL UP`. Never force sysadmin/code terms (`DIFF`, `KERNEL`, `DAEMON`, `.EXE`, `DEBUFF`, `RAM SPLIT`) into spoken scripts.
- **Clean punctuation:** Use plain ASCII hyphens, colons, arrows (`->`), and short complete clauses—never cryptic shorthand or dense walls of text.
