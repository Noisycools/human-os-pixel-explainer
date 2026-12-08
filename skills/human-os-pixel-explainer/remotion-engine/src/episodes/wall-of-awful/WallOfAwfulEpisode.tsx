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
  drawHeadlineHook,
  drawJrpgBattleMenu,
  drawKeycapPrompt,
  drawPatchDiffCard,
  drawPatchLoadingBar,
  drawPixelCursor,
  drawPlatformerHud,
  drawRetroOsWindow,
  drawSeriesHudFrame,
  drawSpeechBubble,
} from '../../core/uiArchetypes';
import { drawBitmapText } from '../../core/bitmapFont';
import { emitConfetti, emitSpeedLines, emitSparks } from '../../core/particles';
import { PixelBuf, clamp, dimBackdrop, lerp } from '../../core/pixelCore';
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
  hookVariantId,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const resolvedHook =
    WALL_OF_AWFUL_META.hook.variants.find((v) => v.id === (hookVariantId ?? WALL_OF_AWFUL_META.hook.primaryId))
      ?.text ?? WALL_OF_AWFUL_META.hook.variants[0].text;

  const renderFrame = useCallback(
    (screenBuf: PixelBuf, worldBuf: PixelBuf) => {
      const audioEnergy = getAudioReactiveEnergy(
        frame,
        fps,
        WALL_OF_AWFUL_AUDIO.cues,
        true
      );
      const overallProgress = clamp(frame / Math.max(1, WALL_OF_AWFUL_META.totalFrames - 1), 0.04, 1);

      const drawSeriesTopChrome = (pal: ReturnType<typeof getCorePalette>) => {
        const afterSeries = drawSeriesHudFrame(screenBuf, pal, {
          episodeNo: WALL_OF_AWFUL_META.series.episodeNo,
          patchVersion: WALL_OF_AWFUL_META.series.patchVersion,
        });
        return drawPatchLoadingBar(screenBuf, pal, {
          progress: overallProgress,
          label: overallProgress >= 0.84 ? 'PATCH READY' : 'PATCH LOADING',
          y: afterSeries,
          frame,
        });
      };

      /* ======================================================================
       * ACT 1 (0.0s - 8.0s | frames 0..239)
       * Sub-0.5s 2x Headline Hook -> Tiny Email mutates into Final Boss + Zoom
       * Biome: cozy_desk_hallway | Palette: golden-hour-study | UI: diegetic-world-ui
       * ==================================================================== */
      if (frame < BEATS.act2Start) {
        const lf = frame;
        const pal = getCorePalette('golden-hour-study');
        const hs = evaluateHitStop(lf, [72, 94], 3);
        const ef = hs.effectiveFrame;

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

        drawBiome(worldBuf, 'cozy_desk_hallway', pal, ef, { scrollX: panX });

        const heroX = Math.round(interpolate(ef, [0, 52, 92, 130], [34, 72, 72, 54], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        }));
        const heroAction =
          ef < 48 ? 'walk_cycle' : ef < 76 ? 'idle_hero' : ef < 140 ? 'recoil_hit' : 'idle_hero';
        const heroMood = ef < 72 ? 'neutral' : 'startled_shock';

        drawLayeredCharacter(worldBuf, heroX, 278, pal, {
          action: heroAction,
          mood: heroMood,
          frame: ef,
          facing: 'right',
          audioEnergy,
          hitFlash: hs.inHitStop && hs.hitStopDelta === 0,
        });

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

        if (ef >= 54 && ef < 92) {
          drawAlertPip(worldBuf, pal, heroX + 12, 210, '!', ef);
        }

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

        // Persistent Series Frame + Patch Loading Bar (y: 68..93)
        const hudY = drawSeriesTopChrome(pal);

        // Mandatory Sub-0.5s 2x Headline Hook (visible immediately from Frame 0!)
        if (ef < 78) {
          drawHeadlineHook(screenBuf, pal, {
            text: resolvedHook,
            y: hudY + 2,
            accentColor: pal.accentBright,
            frame: ef,
          });
          drawSpeechBubble(screenBuf, pal, {
            cx: 121,
            bottomY: 366,
            text: 'Just 1 five-min email... 30s patch loading.',
            visibleChars: Math.floor(ef * 1.1) + 6,
            speaker: 'narrator',
            audioEnergy,
            accentColor: pal.cyanBright,
          });
        } else {
          const text2 = 'Not laziness. Your brain sees a threat!';
          drawSpeechBubble(screenBuf, pal, {
            cx: 122,
            bottomY: 366,
            text: text2,
            visibleChars: Math.floor((ef - 78) * 1.15) + 4,
            tailSide: 'left',
            targetX: heroX,
            audioEnergy,
            accentColor: pal.dangerBright,
          });
        }

        if (ef >= 96 && ef < 175) {
          const popY = hudY + 8 + Math.round(Math.sin(ef * 0.3) * 2);
          drawBitmapText(screenBuf, 121, popY, 'BOSS APPEARED!', pal.accentCore, {
            scale: 2,
            align: 'center',
            outlineColor: pal.void,
            outlineThickness: 1,
            plateBg: pal.void,
            plateBorder: pal.dangerBright,
            plateAlpha: 1,
            platePadX: 7,
            platePadY: 4,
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
        const rejectFrame = 95;
        const hs = evaluateHitStop(lf, [rejectFrame], 4);
        const ef = hs.effectiveFrame;
        const shake = computeShake(lf, rejectFrame, 18, 6);

        drawBiome(worldBuf, 'jrpg_battle_arena', pal, ef, { intensity: 0.9 });

        const heroRec = lf >= rejectFrame && lf < rejectFrame + 24;
        drawLayeredCharacter(worldBuf, 58, 272, pal, {
          action: heroRec ? 'recoil_hit' : 'idle_hero',
          mood: heroRec ? 'startled_shock' : 'determined',
          frame: ef,
          facing: 'right',
          audioEnergy,
          hitFlash: hs.inHitStop && hs.hitStopDelta === 0,
        });

        drawMutatingEmailBoss(worldBuf, 158, 184, pal, ef, {
          morph: 1,
          breathingFire: lf >= rejectFrame - 6,
          hitFlash: false,
        });

        applyCameraToScreen(worldBuf, screenBuf, {
          ...DEFAULT_CAMERA,
          shakeX: shake.shakeX,
          shakeY: shake.shakeY,
        });

        const hudY = drawSeriesTopChrome(pal);

        drawBossHpBar(screenBuf, pal, {
          level: 'LV99',
          name: 'REPLY EMAIL',
          hpPct: 1,
          lagPct: 1,
          hpText: '9999/9999',
          shakeX: shake.shakeX,
          y: hudY + 1,
        });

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

        if (lf >= rejectFrame && lf < rejectFrame + 66) {
          const yPop = 248 - Math.round(clamp((lf - rejectFrame) / 10) * 12);
          drawBitmapText(screenBuf, 121, yPop, 'FRICTION BLOCKED!', pal.dangerBright, {
            align: 'center',
            outlineColor: pal.void,
            plateBg: pal.panelBg,
            plateBorder: pal.dangerBright,
          });
          drawBitmapText(screenBuf, 121, yPop + 14, 'EMOTIONAL RESISTANCE', pal.accentCore, {
            align: 'center',
            outlineColor: pal.void,
            plateBg: pal.panelBg,
            plateBorder: pal.accentMid,
          });
        }

        if (lf >= 160) {
          drawSpeechBubble(screenBuf, pal, {
            cx: 118,
            bottomY: 280,
            text: "Not broken: your OS flags past stress.",
            visibleChars: Math.floor((lf - 160) * 1.2) + 4,
            tailSide: 'left',
            targetX: 58,
            audioEnergy,
            accentColor: pal.dangerBright,
          });
        }

        if (lf < 20) {
          applyPixelTransition(screenBuf, 'battle_encounter_flash', lf / 20, {
            voidColor: pal.void,
            flashColor: pal.textWhite,
            accentColor: pal.dangerBright,
            frame: lf,
          });
        }
        return;
      }

      /* ======================================================================
       * ACT 3 (17.0s - 26.0s | frames 510..779 | Re-hook @ 17.0s = 48.6%)
       * Signature crt_glitch -> Retro OS + Stacking Wall of Awful (COMMUNITY-CONCEPT)
       * Biome: retro_os_desktop | Palette: kernel-cyber-retro | UI: retro-os-ui
       * ==================================================================== */
      if (frame < BEATS.act4Start) {
        const lf = frame - BEATS.act3Start;
        const pal = getCorePalette('kernel-cyber-retro');

        const slamLandFrames = EMOTIONAL_BRICKS.map((b) => b.dropFrame + 9);
        let sx = 0;
        let sy = 0;
        for (const sf of slamLandFrames) {
          const sh = computeShake(lf, sf, 8, 3);
          sx += sh.shakeX;
          sy += sh.shakeY;
        }

        drawBiome(worldBuf, 'retro_os_desktop', pal, lf);

        const avoidPct = clamp(0.32 + (lf / 180) * 0.66, 0.32, 0.98);
        drawRetroOsWindow(worldBuf, pal, {
          x: SAFE_ZONE_270.x0,
          y: 96,
          w: SAFE_ZONE_270.w,
          h: 48,
          title: 'MEMORY_CACHE.EXE',
          accent: avoidPct > 0.75 ? 'danger' : 'cyan',
          progressBar: {
            label: 'AVOIDANCE LOAD',
            pct: avoidPct,
            danger: avoidPct > 0.72,
          },
          spinnerFrame: lf,
        });

        const viewY = 148;
        const viewH = 146;
        drawRetroOsWindow(worldBuf, pal, {
          x: SAFE_ZONE_270.x0,
          y: viewY,
          w: SAFE_ZONE_270.w,
          h: viewH,
          title: 'WALL_OF_AWFUL.SYS',
          accent: 'amber',
        });

        const floorY = viewY + viewH - 12;
        worldBuf.rect(SAFE_ZONE_270.x0 + 4, floorY, SAFE_ZONE_270.w - 8, 8, pal.ink);
        worldBuf.rect(SAFE_ZONE_270.x0 + 4, floorY, SAFE_ZONE_270.w - 8, 2, pal.cyanMid);

        drawLayeredCharacter(worldBuf, 48, floorY, pal, {
          action: lf > 155 ? 'slump_melt' : 'idle_hero',
          mood: lf > 110 ? 'shock' : 'tired',
          frame: lf,
          facing: 'right',
          audioEnergy,
        });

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

        drawSeriesTopChrome(pal);

        // Accurate COMMUNITY-CONCEPT attribution (Brendan Mahan / ADHD community — never clinical diagnosis!)
        const lineA =
          lf < 135
            ? 'Coach Brendan Mahan calls'
            : 'Every past awkward moment';
        const lineB =
          lf < 135
            ? 'this the "Wall of Awful."'
            : 'adds one more heavy brick.';
        const lineC =
          lf < 135
            ? '> COMMUNITY CONCEPT'
            : '> Emotions block starting.';
        drawRetroOsWindow(screenBuf, pal, {
          x: SAFE_ZONE_270.x0,
          y: 298,
          w: SAFE_ZONE_270.w,
          h: 72,
          title: 'DIAGNOSTIC_LOG.TXT',
          accent: 'cyan',
          lines: [lineA, lineB, lineC],
          spinnerFrame: lf,
        });

        // Signature crt_glitch entry into Brain OS cutaway!
        if (lf < 12) {
          applyPixelTransition(screenBuf, 'crt_glitch', lf / 12, {
            voidColor: pal.void,
            flashColor: pal.textWhite,
            accentColor: pal.cyanBright,
            frame: lf,
          });
        }
        return;
      }

      /* ======================================================================
       * ACT 4 (26.0s - 35.0s | frames 780..1049)
       * Horizontal Wipe -> [SPACE] DO 1 UGLY DRAFT -> Wall Shatters -> PatchDiffCard -> Loop Seam!
       * ==================================================================== */
      const lf = frame - BEATS.act4Start;
      const pressFrame = 48;     // 27.6s: [SPACE] depressed!
      const impactFrame = 66;    // 28.2s: Ugly Draft slams & SHATTERS Wall of Awful!
      const victoryFrame = 104;  // 29.47s (84.2% < 85%): Iris wipe -> PatchDiffCard + Dawn Victory!
      const loopBridgeStart = 232; // 33.73s - 35.0s: Seamless return to hallway anchor!

      if (lf < victoryFrame) {
        const pal = getCorePalette('obsidian-boss-arena');
        const hs = evaluateHitStop(lf, [impactFrame], 4);
        const ef = hs.effectiveFrame;
        const shake = computeShake(lf, impactFrame, 24, 7);

        drawBiome(worldBuf, 'jrpg_battle_arena', pal, ef, {
          intensity: lf >= impactFrame ? 0.25 : 0.85,
        });

        const heroAction =
          lf < pressFrame
            ? 'idle_hero'
            : lf < impactFrame
              ? 'slam_desk'
              : 'celebrate_victory';
        drawLayeredCharacter(worldBuf, 46, 272, pal, {
          action: heroAction,
          mood: lf >= impactFrame ? 'relief_exhale' : lf >= pressFrame ? 'determined' : 'focus',
          frame: ef,
          facing: 'right',
          audioEnergy,
        });

        const shrink = clamp((ef - impactFrame) / 22, 0, 1);
        drawMutatingEmailBoss(worldBuf, 194, 188, pal, ef, {
          morph: 1,
          breathingFire: lf < impactFrame,
          hitFlash: lf >= impactFrame && lf < impactFrame + 6 && lf % 2 === 0,
          shrinkToTiny: shrink,
        });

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

        if (lf >= pressFrame + 4 && lf <= impactFrame + 2) {
          const u = clamp((lf - (pressFrame + 4)) / (impactFrame - (pressFrame + 4)));
          const px = lerp(56, 138, u);
          const py = 236 - Math.sin(u * Math.PI) * 18;
          drawUglyDraftScroll(worldBuf, px, py, pal, ef, 30);
        }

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

        const hudY = drawSeriesTopChrome(pal);

        const bossHp = clamp(1 - (ef - impactFrame) / 16, 0, 1);
        const bossLag = clamp(1 - (ef - impactFrame - 8) / 22, 0, 1);
        drawBossHpBar(screenBuf, pal, {
          level: 'LV99',
          name: 'REPLY EMAIL',
          hpPct: bossHp,
          lagPct: bossLag,
          hpText: bossHp <= 0.01 ? '0/9999' : '9999/9999',
          shakeX: shake.shakeX,
          y: hudY + 1,
        });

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
          drawBitmapText(screenBuf, 121, 146, 'WALL SHATTERED!', pal.successLight, {
            scale: 2,
            align: 'center',
            outlineColor: pal.void,
            outlineThickness: 1,
            plateBg: pal.panelBg,
            plateBorder: pal.successBright,
          });
        }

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
       * ACT 4B: DAWN VICTORY + SCREENSHOT-WORTHY PatchDiffCard (29.47s - 33.73s)
       * ==================================================================== */
      if (lf < loopBridgeStart) {
        const vf = lf - victoryFrame;
        const pal = getCorePalette('misty-mountain-dawn');

        drawBiome(worldBuf, 'misty_mountain_path', pal, vf, { scrollX: Math.round(vf * 0.7) });
        dimBackdrop(worldBuf, pal.void, 0.28);

        drawLayeredCharacter(worldBuf, 64, 276, pal, {
          action: vf < 60 ? 'celebrate_victory' : 'walk_cycle',
          mood: 'relief_exhale',
          frame: vf,
          facing: 'right',
          audioEnergy,
        });
        drawSentEnvelopeTrophy(worldBuf, 184, 246, pal, vf);

        emitConfetti(
          worldBuf,
          121,
          106,
          vf,
          0,
          [pal.accentBright, pal.successBright, pal.cyanBright, pal.dangerLight, pal.textWhite],
          { count: 32, width: 196, seed: 303 }
        );

        applyCameraToScreen(worldBuf, screenBuf, DEFAULT_CAMERA);

        const hudY = drawSeriesTopChrome(pal);

        // Screenshot-worthy If-Then PatchDiffCard inside safe zone!
        drawPatchDiffCard(screenBuf, pal, {
          title: 'PATCH v2.1 // 30S DIFF',
          durationSec: WALL_OF_AWFUL_META.patch.durationSec,
          diff: WALL_OF_AWFUL_META.patch.diff,
          ifClause: WALL_OF_AWFUL_META.patch.if,
          thenClause: WALL_OF_AWFUL_META.patch.then,
          statBefore: WALL_OF_AWFUL_META.patch.statBefore,
          statAfter: WALL_OF_AWFUL_META.patch.statAfter,
          y: hudY + 2,
          revealProgress: clamp(vf / 18, 0.35, 1),
        });

        drawSpeechBubble(screenBuf, pal, {
          cx: 121,
          bottomY: 368,
          text: 'Save this patch! Comment your boss task.',
          visibleChars: Math.floor(vf * 1.3) + 6,
          speaker: 'narrator',
          audioEnergy,
          accentColor: pal.successBright,
        });

        if (vf < 12) {
          applyPixelTransition(screenBuf, 'iris_wipe', vf / 12, {
            voidColor: pal.void,
            flashColor: pal.textWhite,
            accentColor: pal.accentBright,
            focalX: 121,
            focalY: 220,
          });
        }
        return;
      }

      /* ======================================================================
       * ACT 4C: SEAMLESS LOOP BRIDGE BACK TO FRAME 0 (33.73s - 35.0s)
       * Matches Frame 0 hallway biome, palette, hero & floating envelope!
       * ==================================================================== */
      const bf = lf - loopBridgeStart;
      const pal = getCorePalette('golden-hour-study');

      drawBiome(worldBuf, 'cozy_desk_hallway', pal, bf, { scrollX: -12 });
      drawLayeredCharacter(worldBuf, 34, 278, pal, {
        action: 'walk_cycle',
        mood: 'happy',
        frame: bf,
        facing: 'right',
        audioEnergy,
      });
      drawMutatingEmailBoss(worldBuf, 174, 222, pal, bf, { morph: 0 });

      applyCameraToScreen(worldBuf, screenBuf, DEFAULT_CAMERA);

      const hudY = drawSeriesTopChrome(pal);
      drawBitmapText(screenBuf, 121, hudY + 6, 'STAGE CLEAR // +500 XP', pal.successLight, {
        align: 'center',
        outlineColor: pal.void,
        plateBg: pal.panelBg,
        plateBorder: pal.successBright,
      });

      drawSpeechBubble(screenBuf, pal, {
        cx: 121,
        bottomY: 366,
        text: "Lower the bar first... or ask again:",
        visibleChars: Math.floor(bf * 1.5) + 8,
        speaker: 'narrator',
        audioEnergy,
        accentColor: pal.successBright,
      });

      if (bf < 8) {
        applyPixelTransition(screenBuf, 'pixel_dissolve', bf / 8, {
          voidColor: pal.void,
          flashColor: pal.textWhite,
          accentColor: pal.accentBright,
        });
      }
    },
    [frame, fps, resolvedHook]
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
