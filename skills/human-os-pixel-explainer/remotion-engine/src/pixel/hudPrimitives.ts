import {
  FloatingTextSpec,
  MoodId,
  QuestCardSpec,
  SkillTreeSpec,
  StatBarSpec,
  StatusBadgeSpec,
} from '../schema/episodeSchema';
import { PixelPalette } from '../core/palettes';
import { PixelBuf, clamp, hash2, lerp } from '../core/pixelCore';
import { drawNineSliceBox, drawPixelIcon, PixelIconId } from '../core/nineSlice';
import { drawBitmapText, measureText, wrapBitmapText } from '../core/bitmapFont';
import { drawProtagonistPortrait } from './protagonist';

/**
 * 1. RPG StatBar with delayed white "damage lag" drain, horizontal hit shake, and regen shimmer
 */
export function drawStatBar(
  buf: PixelBuf,
  pal: PixelPalette,
  spec: StatBarSpec,
  x: number,
  y: number,
  w: number,
  localFrame: number,
  beatDurationFrames: number,
  fps: number
): void {
  const hitFrame = spec.hitAtSec !== undefined ? Math.round(spec.hitAtSec * fps) : 4;
  const hitDelta = localFrame - hitFrame;

  // Horizontal pixel shake for 10 frames on impact
  const shakeX =
    spec.to < spec.from && hitDelta >= 0 && hitDelta < 10
      ? Math.round(Math.sin(hitDelta * 2.4) * (1 - hitDelta / 10) * 3)
      : 0;

  const ix = Math.round(x) + shakeX;
  const iy = Math.round(y);
  const iw = Math.round(w);
  const ih = 22;

  // Actual stat transition
  const animFrames = Math.min(24, Math.max(10, Math.round(beatDurationFrames * 0.35)));
  const p = clamp(hitDelta / animFrames, 0, 1);
  const eased = 1 - Math.pow(1 - p, 3);
  const currentVal = lerp(spec.from, spec.to, eased);

  // Delayed white "damage lag" trail (waits 8 frames, then catches up smoothly)
  const lagP = clamp((hitDelta - 8) / (animFrames + 12), 0, 1);
  const lagVal = spec.to < spec.from ? lerp(spec.from, spec.to, lagP) : currentVal;

  // Container bar plate
  drawNineSliceBox(buf, ix, iy, iw, ih, pal, {
    bg: pal.panelBg,
    border: pal.panelBorder,
    highlight: pal.panelHighlight,
    dropShadow: true,
  });

  // Icon + Label + Numeric Readout
  const colorMap: Record<StatBarSpec['color'], { main: number; light: number; icon: PixelIconId }> = {
    hp: { main: pal.dangerBright, light: pal.dangerLight, icon: 'hp' },
    stamina: { main: pal.accentMid, light: pal.accentCore, icon: 'stamina' },
    focus: { main: pal.cyanBright, light: pal.cyanCore, icon: 'focus' },
    dopamine: { main: pal.successBright, light: pal.successLight, icon: 'dopamine' },
  };
  const cfg = colorMap[spec.color];

  drawPixelIcon(buf, ix + 5, iy + 4, cfg.icon, cfg.main, cfg.light, pal.void);
  drawBitmapText(buf, ix + 15, iy + 4, spec.label.toUpperCase(), pal.textWhite, {
    shadowColor: pal.void,
  });
  const pctStr = `${Math.round(currentVal)}%`;
  drawBitmapText(buf, ix + iw - 6, iy + 4, pctStr, currentVal <= 25 ? pal.dangerLight : cfg.light, {
    align: 'right',
    shadowColor: pal.void,
  });

  // Inner meter track
  const trackX = ix + 5;
  const trackY = iy + 13;
  const trackW = iw - 10;
  const trackH = 5;
  buf.rect(trackX, trackY, trackW, trackH, pal.void);

  // White damage-lag bar
  const lagW = Math.round(((trackW - 2) * clamp(lagVal, 0, 100)) / 100);
  if (lagW > 0) {
    buf.rect(trackX + 1, trackY + 1, lagW, trackH - 2, pal.textWhite);
  }

  // Current value fill
  const fillW = Math.round(((trackW - 2) * clamp(currentVal, 0, 100)) / 100);
  const fillCol = currentVal <= 22 && spec.to < spec.from ? pal.dangerBright : cfg.main;
  if (fillW > 0) {
    buf.rect(trackX + 1, trackY + 1, fillW, trackH - 2, fillCol);
    buf.rect(trackX + 1, trackY + 1, fillW, 1, cfg.light);
    // Subtle 10px segment ticks
    for (let sx = trackX + 12; sx < trackX + 1 + fillW; sx += 12) {
      buf.rect(sx, trackY + 1, 1, trackH - 2, pal.void);
    }
  }

  // Animated diagonal regen shimmer when healing / buffing
  if (spec.regen || spec.to > spec.from) {
    const shimmerPos = ((localFrame * 3) % (trackW + 18)) - 9;
    for (let dy = 0; dy < trackH - 2; dy++) {
      const sx = trackX + 1 + shimmerPos - dy;
      if (sx >= trackX + 1 && sx < trackX + 1 + fillW - 2) {
        buf.rect(sx, trackY + 1 + dy, 3, 1, pal.textWhite);
      }
    }
  }
}

/**
 * 2. Pop-in RPG StatusBadge (DEBUFF coral / BUFF mint) with integer-snapped overshoot
 */
export function drawStatusBadge(
  buf: PixelBuf,
  pal: PixelPalette,
  spec: StatusBadgeSpec,
  x: number,
  y: number,
  w: number,
  localFrame: number,
  fps: number,
  springVal: number
): void {
  const startFrame = Math.round(spec.appearAtSec * fps);
  if (localFrame < startFrame) return;

  const isDebuff = spec.kind === 'debuff';
  // Pixel-snapped slide-in with overshoot from springVal (0 -> ~1.06 -> 1)
  const slideOffsetY = Math.round((1 - springVal) * -14);
  const ix = Math.round(x);
  const iy = Math.round(y) + slideOffsetY;
  const iw = Math.round(w);
  const ih = 28;

  drawNineSliceBox(buf, ix, iy, iw, ih, pal, {
    bg: isDebuff ? pal.dangerDark : pal.successDark,
    border: isDebuff ? pal.dangerBright : pal.successBright,
    highlight: isDebuff ? pal.dangerLight : pal.successLight,
  });

  // Pulsing status icon (redundant shape: tri_down for debuff, tri_up for buff)
  const iconBob = Math.floor(localFrame / 10) % 2;
  drawPixelIcon(
    buf,
    ix + 7,
    iy + 7 + iconBob,
    isDebuff ? 'tri_down' : 'tri_up',
    isDebuff ? pal.dangerBright : pal.successBright,
    pal.textWhite,
    pal.void,
    2
  );

  // Title + Subtitle
  drawBitmapText(buf, ix + 25, iy + 6, spec.title.toUpperCase(), pal.textWhite, {
    shadowColor: pal.void,
  });
  drawBitmapText(
    buf,
    ix + 25,
    iy + 16,
    spec.subtitle,
    isDebuff ? pal.dangerLight : pal.successLight,
    { shadowColor: pal.void }
  );
}

/**
 * 3. RPG QuestCard with checkboxes + pixel confetti stamp bursts!
 */
export function drawQuestCard(
  buf: PixelBuf,
  pal: PixelPalette,
  spec: QuestCardSpec,
  x: number,
  y: number,
  w: number,
  localFrame: number,
  fps: number
): void {
  const ix = Math.round(x);
  const iy = Math.round(y);
  const iw = Math.round(w);
  const ih = 24 + spec.items.length * 19;

  drawNineSliceBox(buf, ix, iy, iw, ih, pal, {
    bg: pal.panelBg,
    border: pal.accentMid,
    highlight: pal.accentCore,
    accentTopBar: pal.accentDeep,
  });

  drawPixelIcon(buf, ix + 6, iy + 7, 'spark', pal.accentBright, pal.accentCore);
  drawBitmapText(buf, ix + 15, iy + 7, spec.title.toUpperCase(), pal.accentCore, {
    shadowColor: pal.void,
  });
  buf.rect(ix + 5, iy + 16, iw - 10, 1, pal.wallTrim);

  spec.items.forEach((item, idx) => {
    const rowY = iy + 21 + idx * 19;
    const checkFrame =
      item.checkAtSec !== undefined ? Math.round(item.checkAtSec * fps) : 99999;
    const checked = localFrame >= checkFrame;
    const delta = localFrame - checkFrame;

    // Checkbox
    buf.rect(ix + 7, rowY, 11, 11, pal.void);
    buf.rect(ix + 8, rowY + 1, 9, 9, checked ? pal.successDark : pal.ink);
    buf.rectOutline(ix + 8, rowY + 1, 9, 9, checked ? pal.successBright : pal.panelBorder);

    if (checked) {
      drawPixelIcon(buf, ix + 9, rowY + 2, 'check', pal.successLight, pal.textWhite);
    }

    drawBitmapText(
      buf,
      ix + 22,
      rowY + 2,
      item.text,
      checked ? pal.successLight : pal.textMain,
      { shadowColor: pal.void }
    );

    // Pixel confetti burst for 16 frames after checkbox stamp!
    if (checked && delta >= 0 && delta < 16) {
      const confettiCols = [pal.accentBright, pal.successBright, pal.cyanBright, pal.dangerLight];
      for (let p = 0; p < 10; p++) {
        const angle = (p / 10) * Math.PI * 2 + hash2(p, idx, 3);
        const speed = 1.4 + hash2(p, idx, 9) * 1.8;
        const px = Math.round(ix + 12 + Math.cos(angle) * delta * speed);
        const py = Math.round(rowY + 5 + Math.sin(angle) * delta * speed + delta * delta * 0.08);
        buf.rect(px, py, 2, 2, confettiCols[p % confettiCols.length]);
      }
    }
  });
}

/**
 * 4. Branching Glowing SkillTreeNode Panel
 */
export function drawSkillTree(
  buf: PixelBuf,
  pal: PixelPalette,
  spec: SkillTreeSpec,
  x: number,
  y: number,
  w: number,
  localFrame: number,
  fps: number
): void {
  const ix = Math.round(x);
  const iy = Math.round(y);
  const iw = Math.round(w);
  const ih = 64;

  drawNineSliceBox(buf, ix, iy, iw, ih, pal, {
    bg: pal.panelBg,
    border: pal.cyanBright,
    highlight: pal.cyanCore,
    accentTopBar: pal.cyanDeep,
  });

  drawBitmapText(buf, ix + 8, iy + 7, spec.title.toUpperCase(), pal.cyanCore, {
    shadowColor: pal.void,
  });
  buf.rect(ix + 5, iy + 16, iw - 10, 1, pal.wallTrim);

  const count = spec.nodes.length;
  const padX = 28;
  const spacing = Math.floor((iw - padX * 2) / Math.max(1, count - 1));
  const nodeY = iy + 32;

  // Connecting branches first
  for (let i = 0; i < count - 1; i++) {
    const x0 = ix + padX + i * spacing;
    const x1 = ix + padX + (i + 1) * spacing;
    const nextUnlocked =
      spec.nodes[i + 1].unlockedAtSec !== undefined &&
      localFrame >= Math.round(spec.nodes[i + 1].unlockedAtSec! * fps);
    buf.rect(x0, nodeY - 1, x1 - x0, 3, nextUnlocked ? pal.successBright : pal.shadow);
    if (nextUnlocked) {
      buf.rect(x0, nodeY, x1 - x0, 1, pal.successLight);
    }
  }

  // Nodes
  spec.nodes.forEach((node, i) => {
    const nx = ix + padX + i * spacing;
    const unlockFrame =
      node.unlockedAtSec !== undefined ? Math.round(node.unlockedAtSec * fps) : 99999;
    const unlocked = localFrame >= unlockFrame;
    const justUnlocked = unlocked && localFrame - unlockFrame < 12;

    if (justUnlocked) {
      buf.circle(nx, nodeY, 12, pal.successBright, 0.45);
    }
    buf.rect(nx - 8, nodeY - 8, 16, 16, pal.void);
    buf.rect(nx - 7, nodeY - 7, 14, 14, unlocked ? pal.successMid : pal.ink);
    buf.rectOutline(nx - 7, nodeY - 7, 14, 14, unlocked ? pal.successLight : pal.panelBorder);
    drawPixelIcon(
      buf,
      nx - 3,
      nodeY - 3,
      unlocked ? 'buff' : 'lock',
      unlocked ? pal.accentCore : pal.textMuted,
      pal.textWhite
    );

    drawBitmapText(buf, nx, nodeY + 12, node.label, unlocked ? pal.textWhite : pal.textMuted, {
      align: 'center',
      shadowColor: pal.void,
    });
  });
}

/**
 * 5. RPG DialogueBox (Zone C: strictly inside safe zone y=288..372 on 270x480)
 * 9-slice frame, 24x24 portrait, speaker nameplate, typewriter reveal, bouncing pixel caret.
 */
export function drawDialogueBox(
  buf: PixelBuf,
  pal: PixelPalette,
  dialogue: {
    speaker: string;
    text: string;
    portraitMood: MoodId;
    startAtSec: number;
    charsPerSec: number;
  },
  x: number,
  y: number,
  w: number,
  h: number,
  localFrame: number,
  globalFrame: number,
  fps: number
): void {
  const ix = Math.round(x);
  const iy = Math.round(y);
  const iw = Math.round(w);
  const ih = Math.round(h);

  // Main 9-slice box
  drawNineSliceBox(buf, ix, iy, iw, ih, pal, {
    bg: pal.panelBg,
    border: pal.panelBorder,
    highlight: pal.panelHighlight,
  });

  // Speaker Nameplate Tab perched at top-left
  const speakerLabel = dialogue.speaker.toUpperCase();
  const tagW = measureText(speakerLabel, 1) + 12;
  drawNineSliceBox(buf, ix + 6, iy - 11, tagW, 14, pal, {
    bg: pal.shadow,
    border: pal.accentMid,
    highlight: pal.accentCore,
    dropShadow: false,
  });
  drawBitmapText(buf, ix + 12, iy - 8, speakerLabel, pal.accentCore, {
    shadowColor: pal.void,
  });

  // 24x24 Character Portrait
  drawProtagonistPortrait(buf, ix + 7, iy + 9, pal, dialogue.portraitMood, globalFrame);

  // Typewriter reveal calculation
  const elapsedSec = Math.max(0, localFrame / fps - dialogue.startAtSec);
  const visibleCount = Math.min(
    dialogue.text.length,
    Math.floor(elapsedSec * dialogue.charsPerSec) + 2
  );
  const wrappedAll = wrapBitmapText(dialogue.text, 26);

  // Reveal characters across wrapped lines cleanly without word-jumping!
  let remaining = visibleCount;
  const textX = ix + 36;
  const textY = iy + 10;
  for (let l = 0; l < Math.min(4, wrappedAll.length); l++) {
    if (remaining <= 0) break;
    const line = wrappedAll[l];
    const slice = line.slice(0, remaining);
    remaining -= line.length + 1;
    drawBitmapText(buf, textX, textY + l * 11, slice, pal.textWhite, {
      shadowColor: pal.void,
    });
  }

  // Bouncing pixel caret in bottom-right corner
  const caretBob = Math.floor(globalFrame / 8) % 2;
  drawPixelIcon(
    buf,
    ix + iw - 14,
    iy + ih - 10 + caretBob,
    'caret',
    pal.accentBright,
    pal.accentCore,
    pal.void
  );
}

/**
 * 6. FloatingStatText: Arcing RPG combat/XP popups (-15 STAMINA, BUG DETECTED!, LEVEL UP!)
 */
export function drawFloatingStatText(
  buf: PixelBuf,
  pal: PixelPalette,
  spec: FloatingTextSpec,
  localFrame: number,
  fps: number
): void {
  const startFrame = Math.round(spec.atSec * fps);
  const age = localFrame - startFrame;
  const life = 44;
  if (age < 0 || age > life) return;

  // Quick upward arc with snap
  const u = age / life;
  const arcY = Math.round(-Math.sin(Math.min(1, u * 1.4) * Math.PI * 0.5) * 20 - u * 8);
  const shakeX = age < 6 && spec.style === 'damage' ? (age % 2 === 0 ? -2 : 2) : 0;

  // Fade out on final 8 frames using blink-dither
  if (age > life - 8 && age % 2 === 1) return;

  const isBig = spec.style === 'levelup' || spec.style === 'alert';
  const color =
    spec.style === 'damage'
      ? pal.dangerBright
      : spec.style === 'xp'
        ? pal.successLight
        : spec.style === 'levelup'
          ? pal.accentCore
          : pal.accentBright;

  // Clamp X inside safe zone so floating popups never clip outside mobile margins!
  const scale = isBig ? 2 : 1;
  const tw = measureText(spec.text, scale);
  const safeMinX = Math.round(18 + tw / 2);
  const safeMaxX = Math.round(buf.w - 44 - tw / 2);
  const clampedX = Math.max(safeMinX, Math.min(safeMaxX, Math.round(spec.x) + shakeX));
  const clampedY = Math.max(74, Math.min(282, Math.round(spec.y) + arcY));

  drawBitmapText(buf, clampedX, clampedY, spec.text, color, {
    scale,
    align: 'center',
    outlineColor: pal.void,
  });
}
