# Human OS Science Claims Register

Every psychological, neuroscientific, or behavioral claim used in a Human OS episode MUST be grounded in verifiable sources and classified by evidence status. **Never write scientific claims from memory alone.** If a claim has not been checked against a primary source, mark it `UNVERIFIED` during drafting; the renderer (`scripts/render-episode.mjs`) blocks final delivery of episodes with missing or unsourced claims.

---

## Evidence Status Taxonomy

| Status | Meaning | On-Screen Framing Requirement |
| :--- | :--- | :--- |
| **`STRONG`** | Replicated empirical findings, well-established cognitive/neuroscience mechanisms, or robust meta-analytic support. | State clearly and accurately without over-claiming effect size or medical cures. |
| **`CONTESTED`** | Mixed replication record, failed multi-lab replications, or significant methodological critiques of headline studies. | **Must frame cautiously.** Never present as settled biological law; focus on subjective experience or the narrower mechanism that *does* hold up. |
| **`METAPHOR`** | Pedagogical mental model or analogy inspired by real mechanisms, not a literal biological structure or measurement. | **Must label as a model/metaphor** (e.g., *"Think of it like..."*, *"Mental model:"*). Never claim viewers literally "run out of dopamine" or have "RAM slots." |
| **`COMMUNITY-CONCEPT`** | Coined by coaches, clinicians in popular media, or lived-experience communities rather than a formal peer-reviewed clinical construct. | **Must attribute honestly** (e.g., *"ADHD coach Brendan Mahan calls this..."* or *"A community shorthand..."*). NEVER say *"Psychologists proved..."* or use diagnostic phrasing. |

---

## Mandatory Editorial Safety & Plain-English Translation Rules
1. **No Diagnostic or Medical Language:** On topics touching ADHD, anxiety, depression, or burnout, NEVER diagnose the viewer (*"If you do this, you have ADHD"*) or promise clinical treatment (*"This fixes anxiety"*). Frame as everyday human cognitive friction and practical behavioral tools.
2. **Distinguish Mechanism from Metaphor:** Visual metaphors (overstuffed desks, battery leaks, brick walls, slot machines) illustrate *processes*; scripts must never blur the game metaphor into fake neuroscience.
3. **Source Discipline vs. Spoken Plain English:** Every episode JSON or config MUST declare a `claims` array (`text`, `evidence`, `source`, optional `url`)—claims lacking a verified source fail the build. **However, NEVER dump raw academic citations or jargon into spoken voiceover or captions** (e.g. NEVER say *"Leroy 2009: open tasks leave residue"* or *"Zeigarnik Effect causes RAM overload"*). Put formal citations in `claims`, and translate them into conversational everyday English on screen:
   - *Bad (jargon / raw citation):* `"Leroy 2009: open tasks leave residue."`
   - *Good (plain English):* `"Studies show part of your mind stays stuck on unfinished tasks."`
   - *Bad (misattribution):* `"Psychologists call this the Wall of Awful."`
   - *Good (accurate + clear):* `"ADHD coach Brendan Mahan calls this emotional wall the 'Wall of Awful.'"`

---

## Verified Claims Register

### 1. Ego Depletion & Decision Fatigue
- **Concept:** Ego depletion (the idea that self-control consumes a finite internal willpower/glucose resource) and the "hungry judge" decision-fatigue narrative.
- **Evidence Status:** `CONTESTED`
- **Sources:**
  - Hagger, M. S., Chatzisarantis, N. L. D., et al. (2016). *A Multilab Preregistered Replication of the Ego-Depletion Effect.* **Perspectives on Psychological Science**, 11(4), 546–573. (23 labs, N = 2,141; meta-analytic effect size `d = 0.04`, 95% CI `[-0.07, 0.15]`, crossing zero—no statistically significant ego-depletion effect.)
  - Danziger, S., Levav, J., & Avnaim-Pesso, L. (2011). *Extraneous factors in judicial decisions.* **PNAS**, 108(17), 6889–6892 — critiqued by Weinshall-Margel, K., & Shapard, J. (2011), **PNAS** (non-random case ordering) and Glöckner, A. (2016), *The irrational hungry judge effect revisited: Simulations reveal that the magnitude of the effect is overestimated*, **Judgment and Decision Making**, 11(6), 601–610.
- **How to Frame in Video:** Do **NOT** claim *"science proved willpower is a finite glucose tank"* or cite the parole-judge chart as proof of biological depletion. Instead, frame around **subjective mental strain, motivation shifts, and choice overload**—and highlight that simplifying repeated choices reduces friction without claiming a literal depleted battery.
- **Verification Date:** `2026-12-08`

### 2. Zeigarnik Effect vs. Plan-Making Cognitive Closure
- **Concept:** The classic claim that interrupted tasks are remembered better than finished tasks (Zeigarnik effect) vs. the finding that unfinished goals generate intrusive thoughts that subside once a concrete plan is made.
- **Evidence Status:**
  - Classic memory-recall advantage (Zeigarnik, 1927): `CONTESTED`
  - Unfulfilled-goal cognitive interference relieved by specific plan-making (Masicampo & Baumeister, 2011): `STRONG`
- **Sources:**
  - Van Bergen, A. (1968). *Task Interruption.* Amsterdam: North-Holland. (Extensive critical review & replications showing the classic Zeigarnik recall advantage is fragile and often fails to replicate without specific motivational conditions; modern reviews distinguish the fragile memory advantage from the more reliable Ovsiankina resumption tendency.)
  - Masicampo, E. J., & Baumeister, R. F. (2011). *Consider It Done! Plan Making Can Eliminate the Cognitive Effects of Unfulfilled Goals.* **Journal of Personality and Social Psychology**, 101(4), 667–683. (Demonstrated that unfulfilled goals cause intrusive thoughts and cognitive interference on unrelated tasks, and forming a specific, earnest plan eliminates that interference.)
- **How to Frame in Video:** Avoid exaggerating *"you remember unfinished tasks 2x better."* Anchor episodes on the more robust **Masicampo & Baumeister (2011)** mechanism: unfulfilled goals keep pinging working attention, and writing down a **specific, earnest plan** tells your brain *"consider it parked"* so intrusive thoughts drop.
- **Verification Date:** `2026-12-08`

### 3. Attention Residue (Task-Switching Cost)
- **Concept:** When switching from Task A to Task B—especially when Task A is left unfinished or lacks cognitive closure—part of your attention remains stuck on Task A, degrading performance on Task B.
- **Evidence Status:** `STRONG`
- **Sources:**
  - Leroy, S. (2009). *Why is it so hard to do my work? The challenge of attention residue when switching between work tasks.* **Organizational Behavior and Human Decision Processes**, 109(2), 168–181.
- **How to Frame in Video:** Strong, clean foundation for task-switching and notification episodes. Highlight **both** parts of Leroy's finding: (1) switching away from unfinished work leaves sticky cognitive residue, and (2) even finishing a task without clear closure can leave residue—creating a clean 30-second "shutdown/closure ritual" helps clear the mental workspace before switching.
- **Verification Date:** `2026-12-08`

### 4. Implementation Intentions ("If-Then" Planning)
- **Concept:** Linking a specific situational cue to a concrete action (`IF [cue], THEN [behavior]`) automates initiation and bridges the intention-behavior gap.
- **Evidence Status:** `STRONG`
- **Sources:**
  - Gollwitzer, P. M., & Sheeran, P. (2006). *Implementation intentions and goal achievement: A meta-analysis of effects and processes.* **Advances in Experimental Social Psychology**, 38, 69–119. DOI: `10.1016/S0065-2601(06)38002-1`. (Meta-analysis across 94 independent tests showing medium-to-large positive effect `d ≈ 0.65` on goal attainment and `d ≈ 0.61` on getting started.)
- **How to Frame in Video:** Use as the empirical backbone for Human OS Act 4 `PatchDiffCard` patches. Explain why vague intentions (*"I'll focus more"*) fail while a concrete `IF -> THEN` trigger delegates action initiation to the environment.
- **Verification Date:** `2026-12-08`

### 5. Tonic vs. Phasic Dopamine & "Dopamine Slot Machine"
- **Concept:** Neurobiological distinction between background tonic dopamine levels and fast phasic burst firing encoding Reward Prediction Error (RPE), vs. the popular "dopamine slot machine" model of social feeds.
- **Evidence Status:**
  - Tonic vs. phasic signaling & Reward Prediction Error: `STRONG`
  - "Dopamine Slot Machine" / "dopamine baseline crash" visual model: `METAPHOR`
- **Sources:**
  - Grace, A. A. (1991 / tonic-phasic framework). Tonic extracellular dopamine sets background tone while phasic bursts fire rapidly to salient events.
  - Schultz, W., Dayan, P., & Montague, P. R. (1997). Midbrain dopamine neurons encode Reward Prediction Error (`RPE = Reward Received - Reward Expected`).
  - Fiorillo, C. D., Tobler, P. N., & Schultz, W. (2003). *Discrete coding of reward probability and uncertainty by dopamine neurons.* **Science** (sustained anticipatory signaling under reward uncertainty).
- **How to Frame in Video:** Explicitly label the **"Dopamine Slot Machine"** as a **metaphor** for variable-ratio reward loops and prediction-error chasing. Never claim *"scrolling drains your dopamine reservoir to zero"* or recommend fake *"dopamine detox"* cures; frame accurately around **unpredictable novelty cues hijacking attention/anticipation** and making lower-stimulation tasks feel flat by contrast.
- **Verification Date:** `2026-12-08`

### 6. "Wall of Awful"
- **Concept:** Accumulated negative emotional experiences (embarrassment, fear of judgment, past failures) form an emotional barrier ("bricks") around a simple task, causing avoidance or freeze.
- **Evidence Status:** `COMMUNITY-CONCEPT`
- **Sources:**
  - Mahan, B. (*ADHD Essentials* podcast & coaching framework) — creator of the "Wall of Awful" metaphor; popularized widely with McCabe, J. (*How to ADHD*).
- **How to Frame in Video:** **NEVER** say *"Psychologists call this the Wall of Awful"* or present it as a clinical diagnosis. Attribute accurately (*"ADHD coach Brendan Mahan calls this the 'Wall of Awful'"* or *"A widely shared community concept: the 'Wall of Awful'"*) and pair it with evidence-grounded emotional regulation / low-friction starting steps (like lowering the bar via a tiny "ugly draft" or an If-Then start trigger).
- **Verification Date:** `2026-12-08`
