import { MoodId, PoseId } from '../schema/episodeSchema';
import { PixelPalette } from '../core/palettes';
import {
  PixelBuf,
  applyRimLight,
  applySelout,
  bayer,
  mixCol,
} from '../core/pixelCore';
import { drawBitmapText } from '../core/bitmapFont';

export interface ProtagonistRenderOpts {
  pose: PoseId;
  mood: MoodId;
  globalFrame: number;
  localFrame: number;
  fps: number;
  microLife?: {
    sweat?: boolean;
    zzz?: boolean;
    aura?: boolean;
    monitorGlow?: boolean;
  };
  externalSheet?: {
    buf: PixelBuf;
    frameWidth: number;
    frameHeight: number;
    frameCount: number;
    fps: number;
  };
}

/**
 * Renders the modular Human OS Protagonist onto target buffer at (cx, bottomY).
 * Runs sprite animation at authentic retro stepped cadence (6-10 fps)
 * while micro-life particles evaluate smoothly snapped to integer grid pixels.
 */
export function drawProtagonist(
  dst: PixelBuf,
  cx: number,
  bottomY: number,
  pal: PixelPalette,
  opts: ProtagonistRenderOpts
): void {
  const { pose, mood, globalFrame, fps, microLife, externalSheet } = opts;

  // External PNG sprite-sheet override (loaded via delayRender/continueRender)
  if (externalSheet) {
    const step = Math.max(1, Math.round(fps / externalSheet.fps));
    const idx = Math.floor(globalFrame / step) % externalSheet.frameCount;
    const fx = idx * externalSheet.frameWidth;
    const x0 = Math.round(cx - externalSheet.frameWidth / 2);
    const y0 = Math.round(bottomY - externalSheet.frameHeight);
    for (let j = 0; j < externalSheet.frameHeight; j++) {
      for (let i = 0; i < externalSheet.frameWidth; i++) {
        const c = externalSheet.buf.get(fx + i, j);
        if (c >>> 24) dst.pset(x0 + i, y0 + j, c);
      }
    }
    return;
  }

  // Stepped retro sprite frame cadence (7.5 fps = every 4 frames at 30fps; panic = 10 fps = every 3 frames)
  const stepDiv = pose === 'overwhelmed_panic' || pose === 'typing_flow' ? 3 : 4;
  const spriteTick = Math.floor(globalFrame / stepDiv);

  // Procedural deterministic blink every ~3.8 seconds (114 frames), lasting 4 frames
  const blinkPhase = globalFrame % 114;
  const isBlinking =
    (blinkPhase >= 108 && blinkPhase <= 111) || pose === 'exhausted_slump' || pose === 'sipping_coffee';

  // Breathing bob (subtle 1px chest rise)
  const breathY = Math.floor(globalFrame / 18) % 2 === 0 ? 0 : -1;

  // Pulsing buff aura behind character
  if (microLife?.aura || pose === 'eureka_levelup') {
    const auraR = 26 + Math.round(Math.sin(globalFrame * 0.2) * 3);
    const auraColor = pose === 'eureka_levelup' ? pal.accentBright : pal.successBright;
    for (let dy = -auraR; dy <= auraR; dy++) {
      for (let dx = -auraR; dx <= auraR; dx++) {
        const d = Math.hypot(dx / 0.85, dy / 1.15);
        if (d < auraR && d > auraR - 9) {
          const dens = (1 - (d - (auraR - 9)) / 9) * 0.45;
          if (bayer(cx + dx, bottomY - 26 + dy) < dens) {
            dst.pset(cx + dx, bottomY - 26 + dy, auraColor);
          }
        }
      }
    }
  }

  // Author sprite on a clean 48x52 mini buffer, then apply Codixel rimLight + directional selout!
  const sp = new PixelBuf(48, 52);
  const mx = 24; // sprite center X
  const jitterX =
    pose === 'overwhelmed_panic' ? ((spriteTick % 2) * 2 - 1) : 0;
  const headDropY =
    pose === 'exhausted_slump'
      ? 6
      : pose === 'doomscrolling_phone'
        ? 3
        : pose === 'eureka_levelup'
          ? -2
          : 0;

  // --- CHAIR BACK (visible behind seated desk poses) ---
  if (pose !== 'walking_side') {
    sp.rect(mx - 12, 22, 24, 24, pal.shadow);
    sp.rect(mx - 11, 21, 22, 2, pal.panelBorder);
    sp.rect(mx - 10, 23, 20, 20, pal.ink);
  }

  // --- TORSO / HOODIE ---
  const torsoY = 26 + breathY + (pose === 'exhausted_slump' ? 3 : 0);
  if (pose === 'walking_side') {
    const walkPhase = spriteTick % 4;
    const legSwing = [0, 3, 0, -3][walkPhase];
    const bob = walkPhase % 2 === 1 ? -1 : 0;
    // Backpack
    sp.rect(mx - 12, torsoY + 1 + bob, 6, 12, pal.accentDeep);
    sp.rect(mx - 11, torsoY + 2 + bob, 4, 4, pal.accentMid);
    // Legs
    sp.rect(mx - 3 + legSwing, 41 + bob, 4, 9, pal.ink);
    sp.rect(mx + 1 - legSwing, 41 + bob, 4, 9, pal.shadow);
    // Shoes
    sp.rect(mx - 3 + legSwing, 48 + bob, 6, 3, pal.dangerMid);
    sp.rect(mx + 1 - legSwing, 48 + bob, 6, 3, pal.dangerBright);
    // Side torso
    sp.rect(mx - 6, torsoY + bob, 13, 15, pal.outfitMid);
    sp.rect(mx - 6, torsoY + bob, 4, 15, pal.outfitDark);
    sp.rect(mx + 4, torsoY + bob, 3, 14, pal.outfitLight);
    // Swinging arm
    sp.rect(mx - 1 - legSwing, torsoY + 3 + bob, 4, 9, pal.outfitLight);
    sp.rect(mx - 1 - legSwing, torsoY + 11 + bob, 3, 3, pal.skinMid);
  } else {
    // Cozy oversized hoodie torso (seated)
    sp.rect(mx - 10 + jitterX, torsoY, 20, 20, pal.outfitMid);
    sp.rect(mx - 10 + jitterX, torsoY, 5, 20, pal.outfitDark);
    sp.rect(mx + 5 + jitterX, torsoY, 5, 19, pal.outfitLight);
    // Hoodie collar & drawstrings
    sp.rect(mx - 6 + jitterX, torsoY - 1, 12, 3, pal.outfitLight);
    sp.rect(mx - 3 + jitterX, torsoY + 2, 1, 6, pal.textWhite);
    sp.rect(mx + 2 + jitterX, torsoY + 2, 1, 6, pal.textWhite);
    // Hoodie chest emblem (tiny pixel heart / power icon)
    sp.rect(mx + 4 + jitterX, torsoY + 6, 3, 3, pal.accentBright);
  }

  // --- HEAD & EXPRESSIVE HAIR (Celeste/Eastward chibi proportions) ---
  const headX = mx + jitterX;
  const headY = 14 + headDropY + (pose === 'walking_side' && spriteTick % 2 === 1 ? -1 : 0);

  // Back hair silhouette
  sp.ellipse(headX, headY - 2, 10, 9, pal.hairDark);
  sp.ellipse(headX, headY - 3, 9, 7, pal.hairMid);

  // Face oval (warm hue-shifted skin ramp)
  sp.ellipse(headX, headY + 2, 8, 7, pal.skinMid);
  sp.rect(headX - 6, headY + 5, 12, 3, pal.skinShadow);
  sp.rect(headX - 5, headY - 2, 8, 4, pal.skinLight);

  // Monitor cyan rim glow reflected on right side of face
  if (microLife?.monitorGlow !== false && pose !== 'walking_side') {
    const flick = Math.floor(globalFrame / 6) % 2 === 0 ? 0.38 : 0.24;
    for (let fy = headY - 2; fy <= headY + 6; fy++) {
      for (let fx = headX + 3; fx <= headX + 7; fx++) {
        const c = sp.get(fx, fy);
        if (c) sp.pset(fx, fy, mixCol(c, pal.cyanBright, flick));
      }
    }
  }

  // Rosy pixel cheeks
  sp.rect(headX - 6, headY + 4, 2, 1, pal.dangerLight);
  sp.rect(headX + 4, headY + 4, 2, 1, pal.dangerLight);

  // Hair bangs & signature cozy cowlick tuft
  sp.rect(headX - 8, headY - 7, 16, 4, pal.hairMid);
  sp.rect(headX - 6, headY - 8, 11, 2, pal.hairLight);
  sp.rect(headX - 7, headY - 4, 4, 3, pal.hairDark);
  sp.rect(headX + 4, headY - 4, 4, 3, pal.hairMid);
  sp.pset(headX - 1, headY - 10, pal.hairLight);
  sp.pset(headX, headY - 9, pal.hairLight);
  sp.pset(headX + 1, headY - 10, pal.hairMid);

  // Cozy round headphones (classic Human OS mascot silhouette!)
  sp.rect(headX - 10, headY - 1, 2, 6, pal.accentMid);
  sp.pset(headX - 10, headY, pal.accentCore);
  sp.rect(headX + 8, headY - 1, 2, 6, pal.accentMid);
  sp.pset(headX + 9, headY, pal.accentCore);
  sp.rect(headX - 8, headY - 10, 16, 1, pal.accentDeep);

  // --- EXPRESSIVE EYES & MOUTH ---
  const eyeY = headY + 2;
  if (isBlinking) {
    // Closed cozy / tired eyes
    sp.rect(headX - 5, eyeY + 1, 3, 1, pal.void);
    sp.rect(headX + 2, eyeY + 1, 3, 1, pal.void);
    if (pose === 'exhausted_slump') {
      // Dark under-eye bags
      sp.rect(headX - 5, eyeY + 2, 3, 1, pal.wallLight);
      sp.rect(headX + 2, eyeY + 2, 3, 1, pal.wallLight);
    }
  } else if (mood === 'stressed' || pose === 'overwhelmed_panic') {
    // Wide panicked eyes
    sp.rect(headX - 5, eyeY - 1, 3, 4, pal.textWhite);
    sp.rect(headX + 2, eyeY - 1, 3, 4, pal.textWhite);
    sp.pset(headX - 4, eyeY + 1, pal.void);
    sp.pset(headX + 3, eyeY + 1, pal.void);
  } else if (mood === 'happy' || pose === 'eureka_levelup') {
    // Happy curved ^ ^ eyes
    sp.pset(headX - 5, eyeY + 1, pal.void);
    sp.pset(headX - 4, eyeY, pal.void);
    sp.pset(headX - 3, eyeY + 1, pal.void);
    sp.pset(headX + 2, eyeY + 1, pal.void);
    sp.pset(headX + 3, eyeY, pal.void);
    sp.pset(headX + 4, eyeY + 1, pal.void);
  } else {
    // Crisp 2x3 anime/indie-RPG eyes with bright specular pixel
    sp.rect(headX - 5, eyeY - 1, 2, 3, pal.void);
    sp.pset(headX - 5, eyeY - 1, pal.textWhite);
    sp.rect(headX + 3, eyeY - 1, 2, 3, pal.void);
    sp.pset(headX + 3, eyeY - 1, pal.textWhite);
    if (mood === 'tired') {
      sp.rect(headX - 5, eyeY - 1, 2, 1, pal.skinShadow);
      sp.rect(headX + 3, eyeY - 1, 2, 1, pal.skinShadow);
    }
  }

  // Mouth
  const mouthY = headY + 6;
  if (mood === 'stressed' || pose === 'overwhelmed_panic') {
    sp.rect(headX - 2, mouthY, 4, 2, pal.dangerDark);
    sp.rect(headX - 1, mouthY, 2, 1, pal.textWhite);
  } else if (mood === 'happy' || pose === 'eureka_levelup') {
    sp.rect(headX - 2, mouthY, 4, 1, pal.void);
    sp.pset(headX - 3, mouthY - 1, pal.void);
    sp.pset(headX + 2, mouthY - 1, pal.void);
  } else if (mood === 'tired' || pose === 'exhausted_slump') {
    sp.rect(headX - 1, mouthY + 1, 3, 1, pal.void);
  } else {
    sp.rect(headX - 1, mouthY, 3, 1, pal.void);
  }

  // --- POSE-SPECIFIC ARMS & PROPS ---
  if (pose === 'typing_flow') {
    const alt = spriteTick % 2;
    // Left arm forward typing
    sp.rect(mx - 12, torsoY + 6 + alt, 6, 4, pal.outfitDark);
    sp.rect(mx - 7, torsoY + 9 + alt, 4, 3, pal.skinMid);
    // Right arm reaching toward keyboard
    sp.rect(mx + 6, torsoY + 6 + (1 - alt), 9, 4, pal.outfitLight);
    sp.rect(mx + 14, torsoY + 8 + (1 - alt), 4, 3, pal.skinLight);
  } else if (pose === 'doomscrolling_phone') {
    const thumb = spriteTick % 2;
    // Arms curled in holding glowing phone
    sp.rect(mx - 9, torsoY + 5, 6, 6, pal.outfitDark);
    sp.rect(mx + 4, torsoY + 5, 6, 6, pal.outfitLight);
    // Glowing phone slab
    sp.rect(mx - 2, torsoY + 3, 6, 9, pal.void);
    sp.rect(mx - 1, torsoY + 4, 4, 7, pal.cyanCore);
    sp.rect(mx - 1, torsoY + 5 + thumb * 2, 4, 2, pal.dangerBright);
    // Thumb flicking
    sp.rect(mx + 3, torsoY + 7 - thumb, 3, 2, pal.skinLight);
  } else if (pose === 'overwhelmed_panic') {
    const wave = spriteTick % 2 === 0 ? -1 : 1;
    // Both hands clutching sides of head
    sp.rect(mx - 14 + jitterX, headY + 2 + wave, 4, 10, pal.outfitDark);
    sp.rect(mx - 13 + jitterX, headY - 1 + wave, 3, 4, pal.skinMid);
    sp.rect(mx + 10 + jitterX, headY + 2 - wave, 4, 10, pal.outfitLight);
    sp.rect(mx + 10 + jitterX, headY - 1 - wave, 3, 4, pal.skinLight);
  } else if (pose === 'eureka_levelup') {
    const pump = spriteTick % 2 === 0 ? 0 : -2;
    // Both arms raised triumphantly!
    sp.rect(mx - 14, torsoY - 8 + pump, 4, 13, pal.outfitDark);
    sp.rect(mx - 14, torsoY - 11 + pump, 4, 4, pal.skinMid);
    sp.rect(mx + 10, torsoY - 8 + pump, 4, 13, pal.outfitLight);
    sp.rect(mx + 10, torsoY - 11 + pump, 4, 4, pal.skinLight);
  } else if (pose === 'sipping_coffee') {
    const sip = spriteTick % 4 < 2 ? -2 : 0;
    sp.rect(mx + 6, torsoY + 3 + sip, 6, 7, pal.outfitLight);
    sp.rect(mx + 1, torsoY + 1 + sip, 7, 6, pal.textMain);
    sp.rect(mx + 2, torsoY + 2 + sip, 5, 2, pal.accentMid);
  } else if (pose === 'exhausted_slump') {
    // Limp slumped arms on desk
    sp.rect(mx - 14, torsoY + 9, 10, 4, pal.outfitDark);
    sp.rect(mx + 5, torsoY + 9, 10, 4, pal.outfitMid);
    sp.rect(mx + 14, torsoY + 10, 4, 3, pal.skinMid);
  } else if (pose === 'idle_breathing') {
    sp.rect(mx - 12, torsoY + 5, 4, 10, pal.outfitDark);
    sp.rect(mx + 8, torsoY + 5, 4, 10, pal.outfitLight);
    sp.rect(mx + 8, torsoY + 14, 3, 3, pal.skinMid);
  }

  // Codixel rimLight (before selout!) + 2-tone selective outline
  const rimmed = applyRimLight(
    sp,
    [pal.outfitDark, pal.outfitMid, pal.outfitLight, pal.cyanCore],
    [-1, -1]
  );
  const outlined = applySelout(rimmed, pal.panelBorder, pal.void, [-1, -1]);

  const drawX = Math.round(cx - outlined.w / 2);
  const drawY = Math.round(bottomY - outlined.h);
  dst.blit(outlined, drawX, drawY);

  // --- PROCEDURAL MICRO-LIFE OVERLAYS (30fps integer-snapped) ---
  // 1. Sliding pixel sweat drop
  if (microLife?.sweat || pose === 'overwhelmed_panic') {
    const dropPhase = globalFrame % 28;
    const swX = Math.round(cx + 12);
    const swY = Math.round(bottomY - 40 + Math.floor(dropPhase * 0.45));
    if (dropPhase < 24) {
      dst.pset(swX, swY - 2, pal.cyanBright);
      dst.rect(swX - 1, swY - 1, 3, 2, pal.cyanBright);
      dst.pset(swX, swY - 1, pal.cyanCore);
      dst.pset(swX, swY + 1, pal.cyanMid);
    }
  }

  // 2. Floating Zzz glyphs (when tired/slumped)
  if (microLife?.zzz || pose === 'exhausted_slump') {
    for (let z = 0; z < 3; z++) {
      const zPhase = (globalFrame + z * 22) % 66;
      const zx = Math.round(cx + 10 + z * 5 + Math.sin(zPhase * 0.14) * 2);
      const zy = Math.round(bottomY - 44 - Math.floor(zPhase * 0.4));
      if (zPhase < 56) {
        drawBitmapText(dst, zx, zy, z === 2 ? 'Z' : 'z', pal.textMuted, {
          shadowColor: pal.void,
        });
      }
    }
  }

  // 3. Eureka lightbulb / sparkle stars
  if (pose === 'eureka_levelup') {
    const bulbY = Math.round(bottomY - 58 + Math.sin(globalFrame * 0.25) * 2);
    dst.circle(cx, bulbY, 5, pal.accentBright, 0.5);
    dst.circle(cx, bulbY, 3, pal.accentCore, 1);
    dst.rect(cx - 1, bulbY + 3, 3, 2, pal.panelBorder);
    // Twinkling rays
    if (Math.floor(globalFrame / 5) % 2 === 0) {
      dst.pset(cx - 7, bulbY - 4, pal.accentCore);
      dst.pset(cx + 7, bulbY - 4, pal.accentCore);
      dst.pset(cx, bulbY - 8, pal.accentCore);
    }
  }
}

/**
 * 24x24 Framed RPG Character Portrait for DialogueBox
 */
export function drawProtagonistPortrait(
  dst: PixelBuf,
  x: number,
  y: number,
  pal: PixelPalette,
  mood: MoodId,
  globalFrame: number
): void {
  const ix = Math.round(x);
  const iy = Math.round(y);
  const size = 24;

  // Portrait frame bg
  dst.rect(ix, iy, size, size, pal.void);
  dst.rect(ix + 1, iy + 1, size - 2, size - 2, pal.shadow);
  dst.rectOutline(ix + 1, iy + 1, size - 2, size - 2, pal.panelBorder);

  const cx = ix + 12;
  const cy = iy + 13;
  const blink = globalFrame % 105 >= 101;
  const talkBob = Math.floor(globalFrame / 5) % 2;

  // Shoulders
  dst.rect(cx - 8, iy + 19, 16, 4, pal.outfitMid);
  dst.rect(cx - 8, iy + 19, 4, 4, pal.outfitDark);
  dst.rect(cx + 4, iy + 19, 4, 4, pal.outfitLight);

  // Hair + head
  dst.ellipse(cx, cy - 2, 8, 7, pal.hairMid);
  dst.ellipse(cx, cy + 1, 6, 6, pal.skinMid);
  dst.rect(cx - 4, cy - 2, 6, 3, pal.skinLight);
  dst.rect(cx - 6, cy - 6, 12, 3, pal.hairDark);
  dst.rect(cx - 4, cy - 7, 8, 2, pal.hairLight);
  // Headphones
  dst.rect(cx - 8, cy - 1, 2, 5, pal.accentMid);
  dst.rect(cx + 6, cy - 1, 2, 5, pal.accentMid);

  // Eyes
  if (blink || mood === 'tired') {
    dst.rect(cx - 4, cy + 1, 3, 1, pal.void);
    dst.rect(cx + 1, cy + 1, 3, 1, pal.void);
  } else if (mood === 'stressed') {
    dst.rect(cx - 4, cy - 1, 3, 3, pal.textWhite);
    dst.rect(cx + 1, cy - 1, 3, 3, pal.textWhite);
    dst.pset(cx - 3, cy, pal.void);
    dst.pset(cx + 2, cy, pal.void);
  } else if (mood === 'happy') {
    dst.pset(cx - 4, cy + 1, pal.void);
    dst.pset(cx - 3, cy, pal.void);
    dst.pset(cx - 2, cy + 1, pal.void);
    dst.pset(cx + 1, cy + 1, pal.void);
    dst.pset(cx + 2, cy, pal.void);
    dst.pset(cx + 3, cy + 1, pal.void);
  } else {
    dst.rect(cx - 4, cy - 1, 2, 3, pal.void);
    dst.pset(cx - 4, cy - 1, pal.textWhite);
    dst.rect(cx + 2, cy - 1, 2, 3, pal.void);
    dst.pset(cx + 2, cy - 1, pal.textWhite);
  }

  // Animated talking mouth
  if (mood === 'happy') {
    dst.rect(cx - 2, cy + 4, 4, 1 + talkBob, pal.dangerMid);
  } else if (mood === 'stressed') {
    dst.rect(cx - 2, cy + 4, 4, 2, pal.void);
  } else {
    dst.rect(cx - 1, cy + 4, 3, 1 + (talkBob ? 1 : 0), pal.void);
  }
}
