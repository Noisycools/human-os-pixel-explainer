import React, { useCallback } from 'react';
import {
  AbsoluteFill,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { CorePixelCanvas } from '../../core/PixelCanvas';
import { CoreAudioTrack, getAudioReactiveEnergy } from '../../core/audioSync';
import { getCorePalette } from '../../core/palettes';
import { drawBiome } from '../../core/biomes';
import { drawLayeredCharacter } from '../../core/characterRig';
import {
  DEFAULT_CAMERA,
  applyCameraToScreen,
  computeShake,
  evaluateHitStop,
} from '../../core/camera';
import { applyPixelTransition } from '../../core/transitions';
import {
  SAFE_ZONE_270,
  drawAlertPip,
  drawBossHpBar,
  drawJrpgBattleMenu,
  drawKeycapPrompt,
  drawPixelCursor,
  drawPlatformerHud,
  drawRetroOsWindow,
  drawSpeechBubble,
} from '../../core/uiArchetypes';
import { drawBitmapText } from '../../core/bitmapFont';
import { emitConfetti, emitSpeedLines, emitSparks } from '../../core/particles';
import { PixelBuf, clamp, lerp } from '../../core/pixelCore';
import {
  BEATS,
  WALL_OF_AWFUL_AUDIO,
  WALL_OF_AWFUL_META,
} from './episode.config';
import {
  EmotionalBrick,
  drawEmotionalWall,
  drawFrictionShield,
  drawMutatingEmailBoss,
  drawSentEnvelopeTrophy,
  drawUglyDraftScroll,
} from './props';

const EMOTIONAL_BRICKS: readonly EmotionalBrick[] = [
  { label: 'FEAR OF JUDGING', dropFrame: 42, colorRole: 'danger' },
  { label: 'PAST MISTAKES', dropFrame: 76, colorRole: 'amber' },
  { label: 'OVERTHINKING', dropFrame: 110, colorRole: 'violet' },
  { label: 'PERFECTIONISM', dropFrame: 144, colorRole: 'danger' },
];

export interface WallOfAwfulProps {
  showSafeGuides?: boolean;
  hookVariantId?: string;
}

export const WallOfAwfulEpisode: React.FC<WallOfAwfulProps> = ({
  showSafeGuides = false,
  hookVariantId: _hookVariantId,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const renderFrame = useCallback(
    (screenBuf: PixelBuf, worldBuf: PixelBuf) => {
      const audioEnergy = getAudioReactiveEnergy(
        frame,
        fps,
        WALL_OF_AWFUL_AUDIO.cues,
        true
      );

      /* ======================================================================
       * ACT 1 (0.0s - 8.0s | frames 0..239)
       * Minimal Diegetic Hallway -> Tiny Email mutates into Final Boss + Zoom
       * Biome: cozy_desk_hallway | Palette: golden-hour-study | UI: diegetic-world-ui
       * ==================================================================== */
      if (frame < BEATS.act2Start) {
        const lf = frame;
        const pal = getCorePalette('golden-hour-study');
        const hs = evaluateHitStop(lf, [72, 94], 3);
        const ef = hs.effectiveFrame;

        // Smooth camera pan across hallway, then dramatic punch-in zoom on mutation!
        const panX = Math.round(interpolate(ef, [0, 65, 130, 239], [-12, 0, 8, 2], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        }));
        const punchZoom = interpolate(ef, [60, 86, 138, 175], [1, 1.55, 1.55, 1], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        });
        const shake1 = computeShake(lf, 72, 14, 4);
        const shake2 = computeShake(lf, 94, 20, 6);

        // Draw world into worldBuf so camera punch-in & shake apply cleanly to the whole stage!
        drawBiome(worldBuf, 'cozy_desk_hallway', pal, ef, { scrollX: panX });

        // Hero walks in from left -> recoils in shock when boss erupts!
        const heroX = Math.round(interpolate(ef, [0, 52, 92, 130], [34, 72, 72, 54], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        }));
        const heroAction =
          ef < 48 ? 'walk_cycle' : ef < 76 ? 'idle_hero' : ef < 140 ? 'recoil_hit' : 'idle_hero';
        const heroMood = ef < 72 ? 'neutral' : 'shock';

        drawLayeredCharacter(worldBuf, heroX, 278, pal, {
          action: heroAction,
          mood: heroMood,
          frame: ef,
          facing: 'right',
          audioEnergy,
          hitFlash: hs.inHitStop && hs.hitStopDelta === 0,
        });

        // Prop 1: Harmless 16x16 email -> mutates into towering armored EMAIL BOSS!
        const morph = clamp((ef - 68) / 28, 0, 1);
        const bossX = Math.round(lerp(174, 154, morph));
        const bossY = Math.round(lerp(222, 186, morph));
        if (ef >= 88 && ef < 145) {
          emitSpeedLines(worldBuf, bossX, bossY, ef, pal.accentBright, 14, 42);
        }
        drawMutatingEmailBoss(worldBuf, bossX, bossY, pal, ef, {
          morph,
          breathingFire: ef >= 96,
          hitFlash: hs.inHitStop && hs.hitStopDelta === 0,
        });

        // World-space ! alert pip right as envelope cracks
        if (ef >= 54 && ef < 92) {
          drawAlertPip(worldBuf, pal, heroX + 12, 210, '!', ef);
        }

        // Apply pixel-exact camera pan, shake, and punch-in zoom -> screenBuf!
        applyCameraToScreen(worldBuf, screenBuf, {
          ...DEFAULT_CAMERA,
          panX: 0,
          panY: 0,
          shakeX: shake1.shakeX + shake2.shakeX,
          shakeY: shake1.shakeY + shake2.shakeY,
          zoom: punchZoom,
          focusX: 146,
          focusY: 200,
        });

        // Diegetic World-Space UI (leaves ~80% of canvas completely unobstructed!)
        if (ef < 78) {
          const text1 = 'Just one 5-minute email... easy, right?';
          drawSpeechBubble(screenBuf, pal, {
            cx: 118,
            bottomY: 162,
            text: text1,
            visibleChars: Math.floor(ef * 1.1) + 4,
            tailSide: 'left',
            audioEnergy,
          });
        } else {
          const text2 = 'Why does a 5-min task feel like a FINAL BOSS?!';
          drawSpeechBubble(screenBuf, pal, {
            cx: 122,
            bottomY: 362,
            text: text2,
            visibleChars: Math.floor((ef - 78) * 1.15) + 4,
            tailSide: 'left',
            audioEnergy,
            accentColor: pal.dangerBright,
          });
        }

        if (ef >= 96 && ef < 170) {
          const popScale = ef < 104 ? 2 : 2;
          const popY = 82 + Math.round(Math.sin(ef * 0.3) * 2);
          drawBitmapText(screenBuf, 121, popY, 'BOSS APPEARED!', pal.accentCore, {
            scale: popScale,
            align: 'center',
            outlineColor: pal.void,
          });
        }
        return;
      }

      /* ======================================================================
       * ACT 2 (8.0s - 17.0s | frames 240..509)
       * Battle Encounter Flash -> JRPG Battle Arena + Live Rejected PixelCursor
       * Biome: jrpg_battle_arena | Palette: obsidian-boss-arena | UI: jrpg-battle-ui
       * ==================================================================== */
      if (frame < BEATS.act3Start) {
        const lf = frame - BEATS.act2Start;
        const pal = getCorePalette('obsidian-boss-arena');
        const rejectFrame = 95; // 11.15s: cursor clicks REPLY EMAIL -> SLAMMED BACK!
        const hs = evaluateHitStop(lf, [rejectFrame], 4);
        const ef = hs.effectiveFrame;
        const shake = computeShake(lf, rejectFrame, 18, 6);

        drawBiome(worldBuf, 'jrpg_battle_arena', pal, ef, { intensity: 0.9 });

        // Hero in bottom-left combat stance (recoils when click is rejected!)
        const heroRec = lf >= rejectFrame && lf < rejectFrame + 24;
        drawLayeredCharacter(worldBuf, 58, 272, pal, {
          action: heroRec ? 'recoil_hit' : 'idle_hero',
          mood: heroRec ? 'shock' : 'determined',
          frame: ef,
          facing: 'right',
          audioEnergy,
          hitFlash: hs.inHitStop && hs.hitStopDelta === 0,
        });

        // Towering Boss looming upper-right of battle arena
        drawMutatingEmailBoss(worldBuf, 158, 178, pal, ef, {
          morph: 1,
          breathingFire: lf >= rejectFrame - 6,
          hitFlash: false,
        });

        applyCameraToScreen(worldBuf, screenBuf, {
          ...DEFAULT_CAMERA,
          shakeX: shake.shakeX,
          shakeY: shake.shakeY,
        });

        // JRPG Battle UI Archetype: Boss HP Bar at top of safe zone
        drawBossHpBar(screenBuf, pal, {
          level: 'LV99',
          name: 'REPLY EMAIL',
          hpPct: 1,
          lagPct: 1,
          hpText: '9999/9999',
          shakeX: shake.shakeX,
        });

        // Determine active menu selection & simulated <PixelCursor> choreography
        const selectedIdx = lf < 160 ? 0 : lf < 200 ? 1 : 2;
        const isRejected = lf >= rejectFrame && lf < rejectFrame + 36;
        const { itemCenters } = drawJrpgBattleMenu(screenBuf, pal, {
          y: 288,
          title: 'CHOOSE YOUR ACTION:',
          items: [
            { label: 'REPLY EMAIL', icon: 'mail', subtag: '5 MIN' },
            { label: 'CLEAN ROOM', icon: 'broom', subtag: 'EASY' },
            { label: 'SCROLL PHONE', icon: 'phone', subtag: 'SAFE' },
          ],
          selectedIndex: selectedIdx,
          rejectedIndex: isRejected ? 0 : undefined,
          rejectShakeX: isRejected ? shake.shakeX : 0,
          frame: ef,
        });

        // Simulated <PixelCursor> glides in -> clicks REPLY EMAIL -> SLAMMED BACK by FrictionShield!
        let curX = itemCenters[0].x + 28;
        let curY = itemCenters[0].y + 24;
        if (lf < 55) {
          curX = lerp(218, itemCenters[0].x + 24, clamp(lf / 50));
          curY = lerp(356, itemCenters[0].y + 12, clamp(lf / 50));
        } else if (lf < rejectFrame) {
          const u = clamp((lf - 55) / (rejectFrame - 55));
          curX = lerp(itemCenters[0].x + 24, itemCenters[0].x, u);
          curY = lerp(itemCenters[0].y + 12, itemCenters[0].y, u);
        } else if (lf < 150) {
          // Slammed violently backward to the right with overshoot bounce!
          const bounce = spring({
            frame: lf - rejectFrame,
            fps,
            config: { damping: 9, stiffness: 240, mass: 0.7 },
          });
          curX = itemCenters[0].x + Math.round(bounce * 56);
          curY = itemCenters[0].y - Math.round(Math.sin(clamp((lf - rejectFrame) / 14) * Math.PI) * 14);
        } else if (lf < 195) {
          const u = clamp((lf - 150) / 18);
          curX = lerp(itemCenters[0].x + 56, itemCenters[1].x, u);
          curY = lerp(itemCenters[0].y, itemCenters[1].y, u);
        } else {
          const u = clamp((lf - 195) / 18);
          curX = lerp(itemCenters[1].x, itemCenters[2].x, u);
          curY = lerp(itemCenters[1].y, itemCenters[2].y, u);
        }

        // Crackling FrictionShield flares right on the rejected click!
        if (lf >= rejectFrame) {
          drawFrictionShield(
            screenBuf,
            itemCenters[0].x,
            itemCenters[0].y,
            pal,
            ef,
            lf - rejectFrame
          );
        }

        drawPixelCursor(screenBuf, pal, {
          x: curX,
          y: curY,
          clicking: lf >= rejectFrame - 4 && lf <= rejectFrame + 2,
          rejected: isRejected,
          clickAge: lf >= rejectFrame ? lf - rejectFrame : undefined,
        });

        // Floating Impact Banner on block
        if (lf >= rejectFrame && lf < rejectFrame + 66) {
          const yPop = 250 - Math.round(clamp((lf - rejectFrame) / 10) * 12);
          drawBitmapText(screenBuf, 121, yPop, 'FRICTION BLOCKED!', pal.dangerBright, {
            align: 'center',
            outlineColor: pal.void,
          });
          drawBitmapText(screenBuf, 121, yPop + 11, 'EMOTIONAL RESISTANCE', pal.accentCore, {
            align: 'center',
            outlineColor: pal.void,
          });
        }

        // Brief diegetic narration bubble after rejection
        if (lf >= 160) {
          drawSpeechBubble(screenBuf, pal, {
            cx: 118,
            bottomY: 280,
            text: "It's not laziness. Your brain sees danger.",
            visibleChars: Math.floor((lf - 160) * 1.2) + 4,
            tailSide: 'left',
            audioEnergy,
            accentColor: pal.dangerBright,
          });
        }

        // Classic JRPG Battle Encounter Flash transition at start of Act 2!
        if (lf < 22) {
          applyPixelTransition(screenBuf, 'battle_encounter_flash', lf / 22, {
            voidColor: pal.void,
            flashColor: pal.textWhite,
            accentColor: pal.dangerBright,
            frame: lf,
          });
        }
        return;
      }

      /* ======================================================================
       * ACT 3 (17.0s - 26.0s | frames 510..779)
       * Pixel Dissolve -> Retro OS / Memory Cutaway + Stacking Wall of Awful
       * Biome: retro_os_desktop | Palette: kernel-cyber-retro | UI: retro-os-ui
       * ==================================================================== */
      if (frame < BEATS.act4Start) {
        const lf = frame - BEATS.act3Start;
        const pal = getCorePalette('kernel-cyber-retro');

        // Micro-shake on every brick slam landing!
        const slamLandFrames = EMOTIONAL_BRICKS.map((b) => b.dropFrame + 9);
        let sx = 0;
        let sy = 0;
        for (const sf of slamLandFrames) {
          const sh = computeShake(lf, sf, 8, 3);
          sx += sh.shakeX;
          sy += sh.shakeY;
        }

        drawBiome(worldBuf, 'retro_os_desktop', pal, lf);

        // Retro OS Window #1: Spawning Task Manager Avoidance Monitor (top of safe zone)
        const avoidPct = clamp(0.32 + (lf / 180) * 0.66, 0.32, 0.98);
        drawRetroOsWindow(worldBuf, pal, {
          x: SAFE_ZONE_270.x0,
          y: SAFE_ZONE_270.y0,
          w: SAFE_ZONE_270.w,
          h: 54,
          title: 'MEMORY_CACHE.EXE',
          accent: avoidPct > 0.75 ? 'danger' : 'cyan',
          lines: ['BRAIN STATUS: BUILDING WALL'],
          progressBar: {
            label: 'AVOIDANCE LOAD',
            pct: avoidPct,
            danger: avoidPct > 0.72,
          },
          spinnerFrame: lf,
        });

        // Main OS Cutaway Viewport where the literal pixel Wall of Awful builds!
        const viewY = 128;
        const viewH = 160;
        drawRetroOsWindow(worldBuf, pal, {
          x: SAFE_ZONE_270.x0,
          y: viewY,
          w: SAFE_ZONE_270.w,
          h: viewH,
          title: 'WALL_OF_AWFUL.SYS',
          accent: 'amber',
        });

        // Floor inside Memory Cutaway viewport
        const floorY = viewY + viewH - 14;
        worldBuf.rect(SAFE_ZONE_270.x0 + 4, floorY, SAFE_ZONE_270.w - 8, 10, pal.ink);
        worldBuf.rect(SAFE_ZONE_270.x0 + 4, floorY, SAFE_ZONE_270.w - 8, 2, pal.cyanMid);

        // Tiny hero standing on left facing the rising Wall of Awful!
        drawLayeredCharacter(worldBuf, 48, floorY, pal, {
          action: lf > 155 ? 'slump_melt' : 'idle_hero',
          mood: lf > 110 ? 'shock' : 'tired',
          frame: lf,
          facing: 'right',
          audioEnergy,
        });

        // BESPOKE PROP 2: Labeled Emotional Bricks dropping & stacking into a massive wall!
        drawEmotionalWall(
          worldBuf,
          78,
          floorY,
          144,
          pal,
          lf,
          EMOTIONAL_BRICKS
        );

        applyCameraToScreen(worldBuf, screenBuf, {
          ...DEFAULT_CAMERA,
          shakeX: sx,
          shakeY: sy,
        });

        // Retro OS Terminal Log Window at bottom of safe zone explaining the psychology!
        const lineA =
          lf < 135
            ? 'Psychologists call this'
            : 'Every past awkward moment';
        const lineB =
          lf < 135
            ? 'the "Wall of Awful."'
            : 'adds one more heavy brick.';
        const lineC =
          lf < 135
            ? '> Emotions block action.'
            : '> You cannot stare past it.';
        drawRetroOsWindow(screenBuf, pal, {
          x: SAFE_ZONE_270.x0,
          y: 294,
          w: SAFE_ZONE_270.w,
          h: 76,
          title: 'DIAGNOSTIC_LOG.TXT',
          accent: 'cyan',
          lines: [lineA, lineB, lineC],
          spinnerFrame: lf,
        });

        // Pixel Dissolve transition entering Act 3!
        if (lf < 12) {
          applyPixelTransition(screenBuf, 'pixel_dissolve', lf / 12, {
            voidColor: pal.void,
            flashColor: pal.textWhite,
            accentColor: pal.cyanBright,
          });
        }
        return;
      }

      /* ======================================================================
       * ACT 4 (26.0s - 35.0s | frames 780..1049)
       * Horizontal Wipe -> [SPACE] DO 1 UGLY DRAFT -> Wall Shatters -> Dawn Victory!
       * Biomes: jrpg_battle_arena -> misty_mountain_path | UI: KeycapPrompt + platformer-hud
       * ==================================================================== */
      const lf = frame - BEATS.act4Start;
      const pressFrame = 48;    // 27.6s: [SPACE] depressed!
      const impactFrame = 66;   // 28.2s: Ugly Draft slams & SHATTERS Wall of Awful!
      const victoryFrame = 128; // 30.26s: Iris wipe into misty_mountain_dawn victory!

      if (lf < victoryFrame) {
        const pal = getCorePalette('obsidian-boss-arena');
        const hs = evaluateHitStop(lf, [impactFrame], 4);
        const ef = hs.effectiveFrame;
        const shake = computeShake(lf, impactFrame, 24, 7);

        drawBiome(worldBuf, 'jrpg_battle_arena', pal, ef, {
          intensity: lf >= impactFrame ? 0.25 : 0.85,
        });

        // Hero performs anticipation -> slam/throw -> triumphant victory hop!
        const heroAction =
          lf < pressFrame
            ? 'idle_hero'
            : lf < impactFrame
              ? 'slam_desk'
              : 'celebrate_victory';
        drawLayeredCharacter(worldBuf, 46, 272, pal, {
          action: heroAction,
          mood: lf >= pressFrame ? 'determined' : 'focus',
          frame: ef,
          facing: 'right',
          audioEnergy,
        });

        // Boss behind wall -> shrinks rapidly back into tiny 16x16 envelope on impact!
        const shrink = clamp((ef - impactFrame) / 26, 0, 1);
        drawMutatingEmailBoss(worldBuf, 194, 186, pal, ef, {
          morph: 1,
          breathingFire: lf < impactFrame,
          hitFlash: lf >= impactFrame && lf < impactFrame + 8 && lf % 2 === 0,
          shrinkToTiny: shrink,
        });

        // The Wall of Awful -> SHATTERS into 48 spinning physics brick chunks at impactFrame!
        drawEmotionalWall(
          worldBuf,
          82,
          274,
          112,
          pal,
          ef,
          EMOTIONAL_BRICKS.map((b) => ({ ...b, dropFrame: -50 })),
          { shatterFrame: impactFrame }
        );

        // BESPOKE PROP 4: Ugly Draft Paper Projectile zipping with 1-frame smear!
        if (lf >= pressFrame + 4 && lf <= impactFrame + 2) {
          const u = clamp((lf - (pressFrame + 4)) / (impactFrame - (pressFrame + 4)));
          const px = lerp(56, 138, u);
          const py = 236 - Math.sin(u * Math.PI) * 18;
          drawUglyDraftScroll(worldBuf, px, py, pal, ef, 30);
        }

        // Explosive hit impact speed lines + sparks
        if (lf >= impactFrame && lf < impactFrame + 26) {
          emitSpeedLines(worldBuf, 138, 224, ef, pal.accentCore, 16, 36);
          emitSparks(worldBuf, 138, 224, lf, impactFrame, pal.successBright, pal.textWhite, {
            count: 20,
            speed: 5.2,
            life: 20,
          });
        }

        applyCameraToScreen(worldBuf, screenBuf, {
          ...DEFAULT_CAMERA,
          shakeX: shake.shakeX,
          shakeY: shake.shakeY,
        });

        // Shrinking Boss HP bar crashing down to 0!
        const bossHp = clamp(1 - (ef - impactFrame) / 16, 0, 1);
        const bossLag = clamp(1 - (ef - impactFrame - 8) / 22, 0, 1);
        drawBossHpBar(screenBuf, pal, {
          level: 'LV99',
          name: 'REPLY EMAIL',
          hpPct: bossHp,
          lagPct: bossLag,
          hpText: bossHp <= 0.01 ? '0/9999' : '9999/9999',
          shakeX: shake.shakeX,
        });

        // Interactive <KeycapPrompt> flashing [SPACE] DO 1 UGLY DRAFT!
        drawKeycapPrompt(screenBuf, pal, {
          cx: 121,
          y: 300,
          keyLabel: 'SPACE',
          actionLabel: 'DO 1 UGLY DRAFT',
          pressed: lf >= pressFrame,
          frame: ef,
          pressAge: lf >= pressFrame ? lf - pressFrame : undefined,
        });

        if (lf >= impactFrame) {
          drawBitmapText(screenBuf, 121, 138, 'WALL SHATTERED!', pal.successLight, {
            scale: 2,
            align: 'center',
            outlineColor: pal.void,
          });
        }

        // Crisp Horizontal Wipe entering Act 4!
        if (lf < 12) {
          applyPixelTransition(screenBuf, 'horizontal_wipe', lf / 12, {
            voidColor: pal.void,
            flashColor: pal.textWhite,
            accentColor: pal.accentBright,
          });
        }
        return;
      }

      /* ======================================================================
       * ACT 4B: DAWN VICTORY & SEAMLESS LOOP BRIDGE (30.26s - 35.0s)
       * Biome: misty_mountain_path | Palette: misty-mountain-dawn | UI: platformer-hud
       * ==================================================================== */
      const vf = lf - victoryFrame;
      const pal = getCorePalette('misty-mountain-dawn');

      drawBiome(worldBuf, 'misty_mountain_path', pal, vf, { scrollX: Math.round(vf * 0.7) });

      // Joyful celebrating hero + tiny defeated SentEnvelopeTrophy!
      drawLayeredCharacter(worldBuf, 82, 276, pal, {
        action: vf < 72 ? 'celebrate_victory' : 'walk_cycle',
        mood: 'happy',
        frame: vf,
        facing: 'right',
        audioEnergy,
      });
      drawSentEnvelopeTrophy(worldBuf, 168, 224, pal, vf);

      // Celebratory pixel confetti raining across the mountain dawn!
      emitConfetti(
        worldBuf,
        121,
        106,
        vf,
        0,
        [pal.accentBright, pal.successBright, pal.cyanBright, pal.dangerLight, pal.textWhite],
        { count: 36, width: 196, seed: 303 }
      );

      applyCameraToScreen(worldBuf, screenBuf, DEFAULT_CAMERA);

      // Minimal Platformer HUD Archetype (top corners + progress minimap)
      drawPlatformerHud(screenBuf, pal, {
        hearts: 3,
        maxHearts: 3,
        xpText: '+500 XP',
        progress: clamp(0.75 + (vf / 140) * 0.25, 0, 1),
        stageLabel: 'STAGE CLEAR // WALL BROKEN',
      });

      // Diegetic world-space speech bubble delivering the actionable takeaway + seamless loop bridge!
      const bridgeText =
        vf < 74
          ? 'One messy draft shatters the Wall of Awful!'
          : "Lower the bar to start... or next time you'll say:";
      drawSpeechBubble(screenBuf, pal, {
        cx: 121,
        bottomY: 364,
        text: bridgeText,
        visibleChars: Math.floor((vf < 74 ? vf : vf - 74) * 1.25) + 4,
        tailSide: 'left',
        audioEnergy,
        accentColor: pal.successMid,
      });

      // Classic SNES Iris Wipe opening into the peaceful dawn!
      if (vf < 14) {
        applyPixelTransition(screenBuf, 'iris_wipe', vf / 14, {
          voidColor: pal.void,
          flashColor: pal.textWhite,
          accentColor: pal.accentBright,
          focalX: 121,
          focalY: 220,
        });
      }
    },
    [frame, fps]
  );

  return (
    <AbsoluteFill style={{ backgroundColor: '#180e1c' }}>
      <CoreAudioTrack
        plan={WALL_OF_AWFUL_AUDIO}
        totalFrames={WALL_OF_AWFUL_META.totalFrames}
        fps={WALL_OF_AWFUL_META.fps}
      />
      <CorePixelCanvas
        pixelMode={WALL_OF_AWFUL_META.pixelMode}
        frameKey={frame}
        renderFrame={renderFrame}
        showSafeGuides={showSafeGuides}
      />
    </AbsoluteFill>
  );
};
