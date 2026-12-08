import { PixelPalette } from './palettes';
import { PixelBuf, applyRimLight, applySelout, bayer, mixCol } from './pixelCore';

export type RigAction =
  | 'idle_hero'
  | 'walk_cycle'
  | 'running_or_walking'
  | 'run_dash'
  | 'sitting_slumped'
  | 'doomscrolling_bed_or_couch'
  | 'staring_blank_screen'
  | 'opening_new_tab'
  | 'checking_clock'
  | 'slump_melt'
  | 'frantic_typing'
  | 'jump_arc'
  | 'recoil_hit'
  | 'slam_desk'
  | 'celebrate_victory';

export type RigMood =
  | 'neutral'
  | 'focus'
  | 'shock'
  | 'determined'
  | 'happy'
  | 'tired'
  | 'startled_shock'
  | 'relief_exhale';

export interface RigDrawOpts {
  action: RigAction;
  mood: RigMood;
  frame: number;
  facing?: 'right' | 'left';
  /** 0..1 audio-reactive pulse for subtle bounce/talk motion */
  audioEnergy?: number;
  /** Optional 1-frame hit flash tint */
  hitFlash?: boolean;
  /**
   * Contextual scarf physics:
   * - 'auto' (default): drapes naturally downward at rest/indoors, trails horizontally only during movement/wind
   * - 'draped': forced hanging down vertically over chest/shoulder
   * - 'trailing': forced flowing horizontally behind shoulder
   */
  scarfMode?: 'auto' | 'draped' | 'trailing';
  /** Optional outdoor wind strength (0..1); > 0.15 activates trailing scarf in 'auto' mode */
  wind?: number;
  /** Suppress default floor contact oval (e.g., when custom furniture shadow is drawn) */
  hideGroundShadow?: boolean;
  /** Custom episode micro-pose offsets */
  customOffset?: {
    headDx?: number;
    headDy?: number;
    armRaise?: number;
    squashY?: number;
  };
}

/**
 * Layered Procedural Character Rig ("Indie Pixel Craft & Contextual Grounding"):
 * - Independent pixel-snapped layers: articulated legs, torso, arms, head, eyes/brows, hair, contextual scarf
 * - True anatomical pose rigs:
 *   - `sitting_slumped`: seated deeply inside couch/chair with bent thighs/shins over front edge
 *   - `doomscrolling_bed_or_couch`: hunched forward clutching glowing phone with thumb-flick + cyan face glow
 *   - `running_or_walking` & `walk_cycle`: true 4-frame articulated stride cycle with knee bend & heel lift
 * - Physically contextual scarf: drapes vertically indoors/at rest; trails with 2-frame lag during motion/wind.
 */
export function drawLayeredCharacter(
  dst: PixelBuf,
  cx: number,
  footY: number,
  pal: PixelPalette,
  opts: RigDrawOpts
): void {
  const {
    action,
    mood,
    frame,
    facing = 'right',
    audioEnergy = 0,
    hitFlash = false,
    scarfMode = 'auto',
    wind = 0,
    hideGroundShadow = false,
    customOffset,
  } = opts;

  const isSeated =
    action === 'sitting_slumped' ||
    action === 'doomscrolling_bed_or_couch' ||
    action === 'staring_blank_screen' ||
    action === 'opening_new_tab';

  const isMovingAction =
    action === 'walk_cycle' ||
    action === 'running_or_walking' ||
    action === 'run_dash' ||
    action === 'jump_arc' ||
    action === 'recoil_hit' ||
    action === 'celebrate_victory';

  const trailingScarf =
    scarfMode === 'trailing' ||
    (scarfMode === 'auto' && (isMovingAction || wind > 0.15));

  // Stepped retro cycle timing (7.5 - 10 fps)
  const stepDiv =
    action === 'run_dash' || action === 'frantic_typing'
      ? 3
      : action === 'running_or_walking'
        ? 4
        : action === 'sitting_slumped' || action === 'doomscrolling_bed_or_couch'
          ? 6
          : 4;
  const tick = Math.floor(frame / stepDiv);
  const lagTick = Math.floor(Math.max(0, frame - 2) / stepDiv);

  // Per-action layered animation keyframes
  let bodyBob = 0;
  let torsoLean = 0;
  let headDx = customOffset?.headDx ?? 0;
  let headDy = customOffset?.headDy ?? 0;
  let legL = 0;
  let legR = 0;
  let liftL = 0;
  let liftR = 0;
  let armL = 0;
  let armR = 0;
  let armSwingL = 0;
  let armSwingR = 0;
  let jumpLift = 0;
  let squash = customOffset?.squashY ?? 0;
  let smearMode: 'none' | 'dash' | 'throw' = 'none';

  if (action === 'idle_hero') {
    const cycle = [0, 0, -1, 0];
    bodyBob = cycle[tick % 4];
    headDy += cycle[(tick + 3) % 4];
  } else if (action === 'walk_cycle' || action === 'running_or_walking') {
    // True 4-frame articulated stride cycle (contact -> passing -> opp contact -> push-off)
    const isRun = action === 'running_or_walking';
    const p = tick % 4;
    const stride = isRun
      ? [
          { l: -6, r: 6, ll: 2, lr: 0, bob: 0, swL: 5, swR: -4 },
          { l: -1, r: 1, ll: 0, lr: 3, bob: 1, swL: 1, swR: -1 },
          { l: 6, r: -6, ll: 0, lr: 2, bob: -1, swL: -4, swR: 5 },
          { l: 1, r: -1, ll: 3, lr: 0, bob: -2, swL: -1, swR: 1 },
        ]
      : [
          { l: -5, r: 5, ll: 1, lr: 0, bob: 0, swL: 3, swR: -3 },
          { l: -1, r: 1, ll: 0, lr: 2, bob: 1, swL: 1, swR: -1 },
          { l: 5, r: -5, ll: 0, lr: 1, bob: 0, swL: -3, swR: 3 },
          { l: 1, r: -1, ll: 2, lr: 0, bob: -1, swL: -1, swR: 1 },
        ];
    const kf = stride[p];
    legL = kf.l;
    legR = kf.r;
    liftL = kf.ll;
    liftR = kf.lr;
    bodyBob = kf.bob;
    armSwingL = kf.swL;
    armSwingR = kf.swR;
    torsoLean = isRun ? 2 : 1;
  } else if (action === 'run_dash') {
    const p = tick % 4;
    const stride = [
      { l: -7, r: 6, ll: 3, lr: 0, bob: -1, swL: 6, swR: -5 },
      { l: -2, r: 2, ll: 1, lr: 4, bob: 1, swL: 2, swR: -2 },
      { l: 6, r: -7, ll: 0, lr: 3, bob: -2, swL: -5, swR: 6 },
      { l: 2, r: -2, ll: 4, lr: 1, bob: 0, swL: -2, swR: 2 },
    ];
    const kf = stride[p];
    legL = kf.l;
    legR = kf.r;
    liftL = kf.ll;
    liftR = kf.lr;
    bodyBob = kf.bob;
    armSwingL = kf.swL;
    armSwingR = kf.swR;
    torsoLean = 3;
    if (p === 0 || p === 2) smearMode = 'dash';
  } else if (action === 'sitting_slumped') {
    const sigh = [0, 0, 1, 1, 0, -1][tick % 6];
    bodyBob = sigh;
    torsoLean = -2;
    headDx -= 1;
    headDy += 1 + (sigh > 0 ? 1 : 0);
  } else if (action === 'doomscrolling_bed_or_couch') {
    const breath = [0, 0, 1, 0][tick % 4];
    bodyBob = breath;
    torsoLean = 3;
    headDx += 3;
    headDy += 3 + breath;
  } else if (action === 'staring_blank_screen') {
    // Frozen stare at blank screen: subtle slow breath, slight forward lean, hovering hands
    const breath = [0, 0, 0, 1][tick % 4];
    bodyBob = breath;
    torsoLean = 2;
    headDx += 2;
    headDy += 1;
  } else if (action === 'opening_new_tab') {
    // Rapid micro-click twitch leaning into bright multi-tab glare
    const clickTwitch = tick % 3 === 0 ? 1 : 0;
    bodyBob = clickTwitch;
    torsoLean = 3;
    headDx += 2 + clickTwitch;
    headDy += 1;
  } else if (action === 'checking_clock') {
    // Glancing up/sideways at ticking clock or wrist watch with nervous micro-shift
    const glance = [0, 1, 1, 0][tick % 4];
    bodyBob = 0;
    torsoLean = -1;
    headDx += 1 + glance;
    headDy -= 1;
  } else if (action === 'slump_melt') {
    const p = Math.min(5, tick % 6);
    squash = Math.min(3, Math.floor(p / 2));
    headDy += 2 + squash;
    torsoLean = 1;
    armL = 3;
    armR = 3;
  } else if (action === 'frantic_typing') {
    const p = tick % 4;
    bodyBob = p % 2 === 0 ? 0 : -1;
    armL = p % 2 === 0 ? -2 : 2;
    armR = p % 2 === 0 ? 2 : -2;
    torsoLean = 1;
  } else if (action === 'jump_arc') {
    const p = tick % 8;
    const lifts = [0, 0, 8, 14, 16, 12, 4, 0];
    const sqs = [2, 2, -1, 0, 0, 0, 1, 2];
    jumpLift = lifts[p];
    squash = sqs[p];
    armL = p >= 2 && p <= 5 ? -7 : 1;
    armR = p >= 2 && p <= 5 ? -7 : 1;
    if (p === 2) smearMode = 'throw';
  } else if (action === 'recoil_hit') {
    const p = tick % 4;
    torsoLean = -3;
    headDx -= 2;
    bodyBob = p % 2 === 0 ? -1 : 1;
    armL = -5;
    armR = -4;
    legL = 2;
    legR = -2;
  } else if (action === 'slam_desk') {
    const p = tick % 6;
    if (p < 2) {
      armL = -8;
      armR = -8;
      bodyBob = -2;
    } else if (p === 2) {
      smearMode = 'throw';
      armL = 4;
      armR = 4;
    } else {
      squash = 2;
      armL = 5;
      armR = 5;
    }
  } else if (action === 'celebrate_victory') {
    const p = tick % 6;
    const hops = [0, 2, -8, -10, -4, 0];
    jumpLift = Math.max(0, -hops[p]);
    squash = hops[p] > 0 ? 2 : 0;
    armL = -9 + (p % 2);
    armR = -9 - (p % 2);
  }

  // 2-3 frame micro-expression reactive offsets (`startled_shock` & `relief_exhale`)
  const microFrame3 = Math.floor(frame / 2) % 3;
  if (mood === 'startled_shock') {
    // 3-frame snappy startle pop: keep neck connected while brows/torso react
    const popY = microFrame3 === 0 ? -1 : 0;
    headDy += popY;
    torsoLean -= microFrame3 === 0 ? 2 : 1;
  } else if (mood === 'relief_exhale') {
    // 3-frame warm exhale drop: shoulders soften & lower gently
    bodyBob += microFrame3 === 0 ? 0 : 1;
    headDy += microFrame3 >= 1 ? 1 : 0;
  }

  // Audio-reactive subtle talk/bounce micro-offset
  const audioBounce = audioEnergy > 0.48 && !isSeated ? -1 : 0;
  const totalYShift = bodyBob - jumpLift + squash + audioBounce;

  // Generous 72x72 local sprite buffer for bold indie pixel proportions (~54px standing height)
  const sp = new PixelBuf(72, 72);
  const mx = 36;
  const baseFoot = 66;

  // 1-frame motion smear streaks behind character on dashes/throws
  if (smearMode === 'dash') {
    sp.rect(mx - 26, 26 + totalYShift, 15, 3, pal.cyanCore);
    sp.rect(mx - 22, 38 + totalYShift, 13, 2, pal.outfitLight);
    sp.rect(mx - 24, 50 + totalYShift, 11, 2, pal.accentBright);
  } else if (smearMode === 'throw') {
    sp.rect(mx + 8, 20 + totalYShift, 14, 4, pal.accentCore);
    sp.rect(mx + 12, 26 + totalYShift, 10, 2, pal.textWhite);
  }

  // Seated poses sit lower into couch/chair so hips align with cushion (~16px above floor)
  const seatDrop = isSeated ? 8 : 0;
  const torsoY = 31 + totalYShift + seatDrop;
  const torsoH = isSeated ? 16 : Math.max(13, 19 - squash);

  // --- LAYER 1A: TRAILING SCARF (ONLY when moving or outdoors in wind!) ---
  if (trailingScarf) {
    const scarfLagWave = Math.round(Math.sin(lagTick * 0.95) * 2.5);
    const scarfY = torsoY + (jumpLift > 0 ? 3 : 0);
    sp.rect(mx - 12 + torsoLean, scarfY, 8, 4, pal.dangerMid);
    sp.rect(mx - 18 + torsoLean, scarfY + 1 + scarfLagWave, 8, 3, pal.dangerBright);
    sp.rect(mx - 22 + torsoLean, scarfY + 2 + scarfLagWave, 5, 2, pal.dangerLight);
  }

  // --- LAYER 2: LEGS & BOOTS (SEATED BENT LEGS vs ARTICULATED STRIDE) ---
  if (isSeated) {
    const hipY = torsoY + torsoH - 3;
    const isSlump = action === 'sitting_slumped';
    // Back bent thigh resting along cushion + dangling calf
    sp.rect(mx - 1, hipY, 12, 5, pal.ink);
    sp.rect(mx + 8, hipY + 3, 5, baseFoot - (hipY + 3) - 2, pal.ink);
    sp.rect(mx + 8, baseFoot - 3, 7, 3, pal.woodMid);
    // Front bent thigh + shin hanging over couch front edge
    const kneeX = isSlump ? mx + 12 : mx + 10;
    sp.rect(mx - 4, hipY + 1, kneeX - (mx - 4) + 2, 5, pal.shadow);
    sp.rect(mx - 2, hipY + 1, kneeX - (mx - 2), 2, pal.outfitDark);
    sp.rect(kneeX - 2, hipY + 4, 5, baseFoot - (hipY + 4) - 2, pal.shadow);
    // Front boot resting on floor in front of couch
    sp.rect(kneeX - 2, baseFoot - 3, 8, 3, pal.dangerMid);
    sp.rect(kneeX, baseFoot - 3, 4, 1, pal.dangerLight);
    sp.pset(kneeX + 4, baseFoot - 2, pal.textWhite);
  } else {
    const hipY = baseFoot - 15 + Math.round(squash * 0.5) - jumpLift;
    const legH = Math.max(8, 14 - squash);
    const isStriding = Math.abs(legL) > 1 || Math.abs(legR) > 1;
    // Center hip attachment during striding so BOTH left-forward and right-forward strides open wide!
    const backHipX = isStriding ? mx - 2 : mx - 5;
    const frontHipX = isStriding ? mx - 1 : mx + 1;
    const backMidX = backHipX + Math.round(legL * 0.55);
    const backFootX = backHipX + legL;
    const backFootY = hipY + legH - liftL;

    // Back leg (2-segment articulated thigh -> shin -> boot)
    sp.rect(backHipX + Math.round(legL * 0.25), hipY, 5, Math.ceil(legH * 0.52), pal.ink);
    sp.rect(backMidX, hipY + Math.floor(legH * 0.45), 5, Math.max(4, backFootY - (hipY + Math.floor(legH * 0.45))), pal.ink);
    sp.rect(backFootX, backFootY - 3, 7, 3, pal.woodMid);
    sp.pset(backFootX + 5, backFootY - 2, pal.woodHighlight);

    // Front leg (2-segment articulated thigh -> shin -> sneaker with highlight)
    const frontMidX = frontHipX + Math.round(legR * 0.55);
    const frontFootX = frontHipX + legR;
    const frontFootY = hipY + legH - liftR;
    sp.rect(frontHipX + Math.round(legR * 0.25), hipY, 5, Math.ceil(legH * 0.52), pal.shadow);
    sp.rect(frontMidX, hipY + Math.floor(legH * 0.45), 5, Math.max(4, frontFootY - (hipY + Math.floor(legH * 0.45))), pal.shadow);
    sp.rect(frontFootX, frontFootY - 3, 7, 3, pal.dangerMid);
    sp.rect(frontFootX + 1, frontFootY - 3, 4, 1, pal.dangerLight);
    sp.pset(frontFootX + 5, frontFootY - 2, pal.textWhite);
  }

  // --- LAYER 3: TORSO / HOODIE ---
  const tx = mx - 8 + torsoLean;
  sp.rect(tx, torsoY, 17, torsoH, pal.outfitMid);
  sp.rect(tx, torsoY, 4, torsoH, pal.outfitDark);
  sp.rect(tx + 12, torsoY, 5, torsoH - 1, pal.outfitLight);
  // Subtle hoodie pocket seam
  sp.rect(tx + 4, torsoY + torsoH - 5, 9, 1, pal.outfitDark);
  // Scarf collar wrap
  sp.rect(tx, torsoY - 1, 17, 4, pal.dangerMid);
  sp.rect(tx + 3, torsoY - 1, 11, 2, pal.dangerBright);
  // Chest emblem
  sp.rect(tx + 9, torsoY + 6, 3, 3, pal.accentBright);

  // --- LAYER 1B: DRAPED SCARF (natural vertical hang indoors / at rest!) ---
  if (!trailingScarf) {
    const sway = Math.round(Math.sin(lagTick * 0.45) * 0.6);
    const drapeX = tx + 2;
    const drapeY = torsoY + 3;
    // Scarf tail hangs naturally downward over front-left of hoodie
    sp.rect(drapeX, drapeY, 4, 9, pal.dangerMid);
    sp.rect(drapeX + 1, drapeY, 2, 8, pal.dangerBright);
    sp.rect(drapeX + sway, drapeY + 8, 4, 4, pal.dangerDark);
    sp.pset(drapeX + 1 + sway, drapeY + 11, pal.dangerLight);
  }

  // --- LAYER 4: BACK & FRONT ARMS (+ DOOMSCROLLING PHONE RIG!) ---
  const armRaise = customOffset?.armRaise ?? 0;
  if (action === 'doomscrolling_bed_or_couch') {
    const phoneX = tx + 19;
    const phoneY = torsoY + 4;
    // Back arm reaching forward to cradle phone
    sp.rect(tx + 13, torsoY + 5, 8, 4, pal.outfitDark);
    sp.rect(phoneX - 2, phoneY + 4, 3, 3, pal.skinShadow);
    // Front arm bent forward holding phone
    sp.rect(tx + 9, torsoY + 5, 5, 7, pal.outfitLight);
    sp.rect(tx + 12, torsoY + 8, 9, 4, pal.outfitLight);
    sp.rect(phoneX - 1, phoneY + 5, 4, 4, pal.skinLight);

    // Animated thumb flicking upward on screen (4-frame scroll swipe)
    const thumbDy = [2, 0, -2, 1][tick % 4];
    sp.rect(phoneX + 1, phoneY + 5 + thumbDy, 2, 2, pal.skinMid);

    // Glowing smartphone device tilted slightly toward face
    sp.rect(phoneX + 2, phoneY - 2, 6, 11, pal.void);
    sp.rect(phoneX + 3, phoneY - 1, 4, 9, pal.cyanBright);
    sp.rect(phoneX + 3, phoneY, 3, 3, pal.cyanCore);
    // Tiny scrolling content bars inside phone screen
    const feedShift = (frame % 12) >> 1;
    sp.rect(phoneX + 4, phoneY + 1 + (feedShift % 4), 2, 1, pal.textWhite);
    sp.rect(phoneX + 4, phoneY + 4 + (feedShift % 3), 2, 1, pal.accentCore);
  } else if (action === 'staring_blank_screen') {
    // Hands hovering frozen above invisible keyboard + glowing blank screen card in front
    sp.rect(tx + 12, torsoY + 6, 9, 4, pal.outfitLight);
    sp.rect(tx + 20, torsoY + 7, 4, 3, pal.skinLight);
    // Miniature blank bright screen glow slab in front of face
    sp.rect(tx + 23, torsoY - 4, 5, 13, pal.void);
    sp.rect(tx + 24, torsoY - 3, 3, 11, pal.textWhite);
    if (Math.floor(frame / 12) % 2 === 0) {
      sp.rect(tx + 25, torsoY - 1, 1, 3, pal.cyanMid); // blinking empty text cursor!
    }
  } else if (action === 'opening_new_tab') {
    // Rapid clicking arm twitch + mini tab popups
    const click = tick % 2;
    sp.rect(tx + 10, torsoY + 5, 9, 4, pal.outfitLight);
    sp.rect(tx + 18, torsoY + 6 + click, 4, 3, pal.skinLight);
    sp.rect(tx + 22, torsoY + 7, 4, 2, pal.panelHighlight); // pixel mouse
    // Tiny multiplying tab spark icons hovering right of face
    sp.rect(tx + 22, torsoY - 6 - click, 6, 4, pal.cyanBright);
    sp.rect(tx + 24, torsoY - 11 + click, 6, 4, pal.accentBright);
  } else if (action === 'checking_clock') {
    // Left arm lifted checking wrist watch, right arm tense at side
    sp.rect(tx - 3, torsoY + 3, 4, 10, pal.outfitDark);
    sp.rect(tx + 12, torsoY + 2, 7, 4, pal.outfitLight);
    sp.rect(tx + 17, torsoY + 1, 4, 4, pal.skinLight);
    sp.rect(tx + 18, torsoY, 3, 3, pal.accentBright); // glowing watch dial
  } else if (action === 'sitting_slumped') {
    // Relaxed slumped arms resting on lap & armrest
    sp.rect(tx - 3, torsoY + 4, 4, 9, pal.outfitDark);
    sp.rect(tx - 3, torsoY + 12, 4, 3, pal.skinShadow);
    sp.rect(tx + 13, torsoY + 4, 5, 8, pal.outfitLight);
    sp.rect(tx + 14, torsoY + 11, 5, 3, pal.skinLight);
  } else {
    // Standing/walking/action arms with horizontal swing during strides
    sp.rect(tx - 3 + armSwingL, torsoY + 3 + armL + armRaise, 4, 10, pal.outfitDark);
    sp.rect(tx - 3 + armSwingL, torsoY + 12 + armL + armRaise, 3, 3, pal.skinShadow);

    sp.rect(tx + 16 + armSwingR, torsoY + 3 + armR + armRaise, 4, 10, pal.outfitLight);
    sp.rect(tx + 16 + armSwingR, torsoY + 12 + armR + armRaise, 3, 3, pal.skinLight);
  }

  // --- LAYER 5: HEAD, HAIR & HEADPHONES ---
  const hx = mx + torsoLean + headDx;
  const hy = 20 + totalYShift + seatDrop + headDy;
  // Neck bridge connecting chin cleanly into scarf collar
  sp.rect(hx - 2, hy + 6, 6, Math.max(4, torsoY - (hy + 6) + 1), pal.skinShadow);
  sp.rect(hx - 1, hy + 6, 4, Math.max(4, torsoY - (hy + 6) + 1), pal.skinMid);
  // Hair volume
  sp.ellipse(hx, hy - 2, 11, 9, pal.hairDark);
  sp.ellipse(hx + 1, hy - 3, 10, 7, pal.hairMid);
  // Face
  sp.ellipse(hx + 1, hy + 2, 9, 7, pal.skinMid);
  sp.rect(hx - 6, hy + 5, 13, 3, pal.skinShadow);
  sp.rect(hx - 4, hy - 2, 9, 4, pal.skinLight);
  // Bangs + bouncy cowlick
  sp.rect(hx - 8, hy - 7, 17, 4, pal.hairMid);
  sp.rect(hx - 5, hy - 8, 11, 2, pal.hairLight);
  const tuftLag = trailingScarf ? Math.round(Math.sin(lagTick * 0.8) * 1) : 0;
  sp.rect(hx - 1 + tuftLag, hy - 11, 3, 3, pal.hairLight);
  // Signature headphones
  sp.rect(hx - 10, hy - 1, 3, 6, pal.accentMid);
  sp.pset(hx - 9, hy, pal.accentCore);
  sp.rect(hx - 8, hy - 10, 16, 1, pal.accentDeep);

  // Cyan screen glow cast onto face & upper hoodie during doomscrolling / blank screen / tabbing!
  if (
    action === 'doomscrolling_bed_or_couch' ||
    action === 'staring_blank_screen' ||
    action === 'opening_new_tab'
  ) {
    const glowCol = action === 'staring_blank_screen' ? pal.textWhite : pal.cyanCore;
    for (let gy = hy - 3; gy <= hy + 9; gy++) {
      for (let gx = hx + 2; gx <= hx + 10; gx++) {
        const cur = sp.get(gx, gy);
        if ((cur >>> 24) > 0 && bayer(gx, gy) < 0.56) {
          sp.pset(gx, gy, mixCol(cur, glowCol, 0.38));
        }
      }
    }
    for (let gy = torsoY; gy <= torsoY + 10; gy++) {
      for (let gx = tx + 11; gx <= tx + 18; gx++) {
        const cur = sp.get(gx, gy);
        if ((cur >>> 24) > 0 && bayer(gx, gy) < 0.4) {
          sp.pset(gx, gy, mixCol(cur, pal.cyanBright, 0.3));
        }
      }
    }
  }

  // --- LAYER 6: EXPRESSIVE EYES, BROWS & MOUTH ---
  const blink = frame % 108 >= 104;
  const eyeY = hy + 2 + (action === 'doomscrolling_bed_or_couch' ? 1 : 0);
  if (action === 'doomscrolling_bed_or_couch') {
    // Half-lidded glazed screen-lit eyes looking down at phone
    sp.rect(hx - 2, eyeY, 3, 2, pal.void);
    sp.pset(hx, eyeY + 1, pal.cyanCore);
    sp.rect(hx + 4, eyeY, 3, 2, pal.void);
    sp.pset(hx + 6, eyeY + 1, pal.cyanCore);
    // Tired under-eye shadow
    sp.rect(hx - 2, eyeY + 2, 3, 1, pal.skinShadow);
    sp.rect(hx + 4, eyeY + 2, 3, 1, pal.skinShadow);
  } else if (blink || mood === 'tired') {
    sp.rect(hx - 2, eyeY + 1, 3, 1, pal.void);
    sp.rect(hx + 4, eyeY + 1, 3, 1, pal.void);
    if (mood === 'tired') {
      sp.rect(hx - 2, eyeY + 2, 3, 1, pal.skinShadow);
      sp.rect(hx + 4, eyeY + 2, 3, 1, pal.skinShadow);
    }
  } else if (mood === 'shock' || mood === 'startled_shock') {
    sp.rect(hx - 2, eyeY - 1, 3, 4, pal.textWhite);
    sp.rect(hx + 4, eyeY - 1, 3, 4, pal.textWhite);
    sp.pset(hx - 1, eyeY + 1, pal.void);
    sp.pset(hx + 5, eyeY + 1, pal.void);
    sp.rect(hx - 2, eyeY - 3 - (mood === 'startled_shock' && microFrame3 === 0 ? 1 : 0), 3, 1, pal.hairDark);
    sp.rect(hx + 4, eyeY - 3 - (mood === 'startled_shock' && microFrame3 === 0 ? 1 : 0), 3, 1, pal.hairDark);
  } else if (mood === 'relief_exhale') {
    // Warm soft closed curved eyes
    sp.pset(hx - 2, eyeY + 1, pal.void);
    sp.pset(hx - 1, eyeY + 2, pal.void);
    sp.pset(hx, eyeY + 1, pal.void);
    sp.pset(hx + 4, eyeY + 1, pal.void);
    sp.pset(hx + 5, eyeY + 2, pal.void);
    sp.pset(hx + 6, eyeY + 1, pal.void);
    // Tiny animated pixel exhale puff floating from mouth over 3 frames
    const puffX = hx + 9 + microFrame3 * 2;
    const puffY = hy + 6 - microFrame3;
    sp.rect(puffX, puffY, 3, 2, pal.textWhite);
    if (microFrame3 > 0) sp.pset(puffX + 3, puffY - 1, pal.cyanCore);
  } else if (mood === 'determined') {
    sp.rect(hx - 2, eyeY, 2, 2, pal.void);
    sp.pset(hx - 2, eyeY, pal.textWhite);
    sp.rect(hx + 4, eyeY, 2, 2, pal.void);
    sp.pset(hx + 4, eyeY, pal.textWhite);
    sp.line(hx - 3, eyeY - 2, hx, eyeY - 1, pal.void);
    sp.line(hx + 7, eyeY - 2, hx + 4, eyeY - 1, pal.void);
  } else if (mood === 'happy') {
    sp.pset(hx - 2, eyeY + 1, pal.void);
    sp.pset(hx - 1, eyeY, pal.void);
    sp.pset(hx, eyeY + 1, pal.void);
    sp.pset(hx + 4, eyeY + 1, pal.void);
    sp.pset(hx + 5, eyeY, pal.void);
    sp.pset(hx + 6, eyeY + 1, pal.void);
  } else {
    sp.rect(hx - 2, eyeY - 1, 2, 3, pal.void);
    sp.pset(hx - 2, eyeY - 1, pal.textWhite);
    sp.rect(hx + 4, eyeY - 1, 2, 3, pal.void);
    sp.pset(hx + 4, eyeY - 1, pal.textWhite);
  }

  // Mouth
  const my = hy + 6;
  if (mood === 'shock' || mood === 'startled_shock') {
    sp.rect(hx + 1, my, 4, 3, pal.dangerDark);
    sp.rect(hx + 2, my, 2, 1, pal.textWhite);
  } else if (mood === 'happy' || mood === 'relief_exhale') {
    sp.rect(hx, my, 5, 2, pal.dangerMid);
    sp.rect(hx + 1, my, 3, 1, pal.textWhite);
  } else if (mood === 'determined') {
    sp.rect(hx + 1, my + 1, 4, 1, pal.void);
  } else {
    sp.rect(hx + 1, my, 3, 1, pal.void);
  }

  // Ground contact shadow (contextual: under dangling boots on floor for seated, centered oval for standing)
  if (!hideGroundShadow) {
    if (isSeated) {
      const bootShadowX = facing === 'left' ? cx - 10 : cx + 10;
      dst.ellipse(bootShadowX, footY + 1, 10, 2, pal.void, 0.5);
    } else {
      const shadowRx = Math.max(5, 13 - Math.round(jumpLift * 0.35));
      dst.ellipse(cx, footY + 1, shadowRx, 3, pal.void, 0.55);
    }
  }

  // Codixel rimLight + selective outline
  const rimmed = applyRimLight(
    sp,
    [pal.outfitDark, pal.outfitMid, pal.outfitLight, pal.accentCore],
    [-1, -1]
  );
  const outlined = applySelout(rimmed, pal.panelHighlight, pal.void, [-1, -1]);

  // Ambient cyan phone light pool cast in world space when doomscrolling
  if (action === 'doomscrolling_bed_or_couch') {
    const dir = facing === 'left' ? -1 : 1;
    dst.circle(cx + dir * 16, footY - 22, 16, pal.cyanBright, 0.22);
    dst.circle(cx + dir * 12, footY - 26, 10, pal.cyanCore, 0.16);
  }

  dst.blit(outlined, Math.round(cx - outlined.w / 2), Math.round(footY - baseFoot - 1), {
    flip: facing === 'left',
    tintFlash: hitFlash ? pal.textWhite : undefined,
    tintAmt: hitFlash ? 0.85 : 0,
  });
}
