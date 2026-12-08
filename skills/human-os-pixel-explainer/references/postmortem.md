# Human OS Post-Mortem & Retention Iteration Playbook (Step 7)

This guide closes the production loop. Views are a **lagging vanity metric** controlled by platform distribution variance; your real levers are **Completion Rate**, **Average % Viewed (Rewatch)**, **Saves per View**, and **Shares per View**.

---

## 1. Primary KPI Hierarchy (Optimize In This Order)

| Priority | Metric (`analytics/episode-log.csv`) | Target Benchmark (30–40s Short) | What It Actually Measures |
| :--- | :--- | :--- | :--- |
| **1 (North Star)** | **`completion_rate`** | `>= 38%` (good) / `>= 50%` (breakout) | Did the pacing, re-hook, and progress bar carry viewers to the payoff? |
| **2 (Rewatch)** | **`avg_percent_viewed`** | `>= 90%` (good) / `>= 105%` (loop working) | Did viewers rewatch the `PatchDiffCard` or loop seamlessly back to Frame 1? |
| **3 (Utility)** | **`saves` / views** | `>= 2.5%` | Was the 60-second If-Then `PatchDiffCard` concrete & screenshot-worthy? |
| **4 (Resonance)** | **`shares` / views** | `>= 1.5%` | Did the Act 2 lived example feel painfully relatable enough to DM a friend? |
| **5 (Engagement)** | **`comments` / views** | `>= 0.8%` | Did the 1-tap `1 / 2 / 3` comment prompt lower friction to reply? |

---

## 2. How to Read a Short-Form Retention Graph

Log the exact second of the steepest negative slope in `dropoff_sec` after the episode has been live for **48 hours** (and again at **7 days**). Match the drop-off zone to its root cause:

### Zone A: `0.0s – 1.5s` Cliff (Swipe-Away > 35%)
- **Diagnosis:** The hook failed to register visually or emotionally before the viewer's thumb swiped.
- **Check:**
  - Was the `2x` `HeadlineHook` visible at `< 0.5s` and `<= 12` words?
  - Did the visual frame start *in media res* with clear motion, or look like a static text slide?
  - Was the hook angle too abstract?
- **Action:** Re-render the exact same episode with one of the other two pre-authored hook variants (`--hook-variant paradox | counterintuitive | shame-reframe`) and test on the next upload slot.

### Zone B: `1.5s – 6.0s` Early Drift (Slope Steepens After Hook)
- **Diagnosis:** Viewers understood the hook, but didn't see *why staying matters* or felt blamed/lectured.
- **Check:**
  - Was the patch promised before `20%` duration?
  - Did `PatchLoadingBar` visibly climb from `4% -> 15%`?
  - Did Act 2 include a **shame-free reframe** + a **concrete lived example** (not generic productivity advice)?
- **Action:** Tighten Act 1 -> Act 2 handoff; replace abstract wording with a hyper-specific micro-moment (*"one 8-second Slack ping"*).

### Zone C: `40% – 55%` Mid-Video Valley (Act 3 Explanation Dip)
- **Diagnosis:** The mechanism explanation dragged, used unfamiliar jargon or stacked metaphors ("What does this mean?"), jumped to an unrelated biome, or lacked a mid-video open loop.
- **Check:**
  - Did a clear **re-hook** land between `40%` and `50%`?
  - Did Act 3 exceed `~10` seconds without a visual state pivot or `crt_glitch` cutaway?
  - Did every beat stay on **one everyday analogy** in plain English (zero unexplained `DIFF`, `KERNEL`, `DEBUFF`, `RAM SPLIT`, or raw `Author 2009` citations)?
  - Did voiceover match the captions word-for-word without audio/text drift?
  - Were there micro-events at least every `1.5s`?
- **Action:** Replace abstract or technical terms with everyday physical imagery, split long Act 3 beats into 2 clear visual states, trim caption copy to `<= 14–16 CPS`, and ensure `ChoiceGridPredict` never quizzes an unexplained concept.

### Zone D: `75% – 90%` Premature Exit (Right Before Outro)
- **Diagnosis:** Viewers felt the video was "wrapping up" (slow outro music fade, generic "follow for more", or patch revealed too early with filler afterward).
- **Check:**
  - Was the `PatchDiffCard` delivered before `85%` and followed immediately by the concise `EndCard` + seamless loop bridge (`<= 3s` total)?
  - Did the BGM fade to silence before the final frame?
- **Action:** Cut outro fluff, keep `loopSeam: true` active so audio never signals "ending", and lead directly from `PatchDiffCard` into the syntactic loop bridge.

### Zone E: `95% – 100%+` Flat Tail (No Rewatch Lift)
- **Diagnosis:** Viewers finished once, but didn't replay.
- **Action:** Strengthen the loop bridge sentence so it completes directly into the Frame 1 headline, ensure Frame-Last matches Frame-First's visual anchor (`histSim >= 85%`), and make the `PatchDiffCard` dense enough with practical value that viewers pause or replay to absorb it.

---

## 3. Monthly Formula Update Cadence (Data -> Repo Rules)

After logging **5–10 episodes** in `analytics/episode-log.csv`:
1. **Compare Hook Styles:** Group rows by `hook_variant` (`paradox` vs. `counterintuitive` vs. `shame-reframe`). Promote the style with the highest median `completion_rate` and lowest `0–2s` drop-off to default `primaryId` in `references/human-os-story-formula.md`.
2. **Audit Drop-Off Clusters:** If >= 3 episodes share a drop-off cluster (e.g., `14–18s`), update the pacing table or Act 3 cap in `references/human-os-story-formula.md` and tighten the corresponding threshold in `qa/verify.mjs`.
3. **Promote Winning Topics to Flagship:** Any Standard-tier episode achieving `completion_rate >= 45%` OR `saves/view >= 3.5%` earns a **Flagship bespoke sequel** or recurring **Bestiary** boss entry in `references/series-bible.md`.
4. **Log Formula Changes:** Commit every formula adjustment with the supporting CSV snapshot noted in the commit message so changes stay evidence-driven rather than guesswork.
