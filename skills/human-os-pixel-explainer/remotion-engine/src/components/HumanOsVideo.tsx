import React, { useCallback } from 'react';
import {
  AbsoluteFill,
  Sequence,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import {
  BeatSpec,
  EpisodeSpec,
  MoodId,
  PoseId,
  computeBeatTimings,
  resolveHeadlineHook,
} from '../schema/episodeSchema';
import { getCorePalette } from '../core/palettes';
import { PixelBuf, bayer, clamp, dimBackdrop } from '../core/pixelCore';
import { drawBiome } from '../core/biomes';
import { RigAction, RigMood, drawLayeredCharacter } from '../core/characterRig';
import { applyPixelTransition } from '../core/transitions';
import { drawBitmapText, drawKaraokeCaption } from '../core/bitmapFont';
import { drawNineSliceBox } from '../core/nineSlice';
import {
  SAFE_ZONE_270,
  drawAlertPip,
  drawChoiceGridPredict,
  drawEndCard,
  drawHeadlineHook,
  drawPatchDiffCard,
  drawPatchLoadingBar,
  drawSeriesHudFrame,
} from '../core/uiArchetypes';
import {
  drawBrainOsBackdrop,
  drawDeskRoomAtmosphere,
  drawDeskRoomBackdrop,
} from '../pixel/roomRenderer';
import { drawProtagonist } from '../pixel/protagonist';
import { drawBrainOsModule } from '../pixel/brainOsModules';
import {
  drawDialogueBox,
  drawFloatingStatText,
  drawQuestCard,
  drawSkillTree,
  drawStatBar,
  drawStatusBadge,
} from '../pixel/hudPrimitives';
import { PixelCanvas, useSpriteSheetOverride } from './PixelCanvas';
import { EpisodeAudio } from './EpisodeAudio';

const CORE_RIG_ACTIONS = new Set<string>([
  'idle_hero',
  'walk_cycle',
  'running_or_walking',
  'run_dash',
  'sitting_slumped',
  'doomscrolling_bed_or_couch',
  'staring_blank_screen',
  'opening_new_tab',
  'checking_clock',
  'slump_melt',
  'frantic_typing',
  'jump_arc',
  'recoil_hit',
  'slam_desk',
  'celebrate_victory',
]);

function mapPoseToRigAction(pose: PoseId): RigAction {
  if (CORE_RIG_ACTIONS.has(pose)) return pose as RigAction;
  switch (pose) {
    case 'exhausted_slump':
      return 'sitting_slumped';
    case 'doomscrolling_phone':
      return 'doomscrolling_bed_or_couch';
    case 'typing_flow':
      return 'frantic_typing';
    case 'overwhelmed_panic':
      return 'recoil_hit';
    case 'eureka_levelup':
      return 'celebrate_victory';
    case 'walking_side':
      return 'walk_cycle';
    default:
      return 'idle_hero';
  }
}

function mapMoodToRigMood(mood: MoodId): RigMood {
  if (mood === 'stressed') return 'shock';
  return mood as RigMood;
}

interface BeatSceneProps {
  episode: EpisodeSpec;
  beat: BeatSpec;
  beatIndex: number;
  beatStartFrame: number;
  beatDurationFrames: number;
  totalFrames: number;
  headlineText?: string;
  pixelMode: 'hibit' | 'retro';
  showSafeGuides: boolean;
}

const BeatScene: React.FC<BeatSceneProps> = ({
  episode,
  beat,
  beatIndex,
  beatStartFrame,
  beatDurationFrames,
  totalFrames,
  headlineText,
  pixelMode,
  showSafeGuides,
}) => {
  const localFrame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const globalFrame = beatStartFrame + localFrame;
  const pal = getCorePalette(beat.palette);

  const overrideSheet = useSpriteSheetOverride(
    beat.protagonist.spriteSheetOverride?.src
  );

  // Check 3-frame hit-stop freeze + crisp screen shake
  let activeHitStopDelta = -1;
  for (const hsSec of beat.hitStopAtSec) {
    const hsFrame = Math.round(hsSec * fps);
    if (localFrame >= hsFrame && localFrame < hsFrame + 3) {
      activeHitStopDelta = localFrame - hsFrame;
      break;
    }
  }
  const effectiveLocalFrame =
    activeHitStopDelta >= 0 ? localFrame - activeHitStopDelta : localFrame;
  const effectiveGlobalFrame =
    activeHitStopDelta >= 0 ? globalFrame - activeHitStopDelta : globalFrame;

  // Remotion spring for StatusBadge pop-in (snapped to integer grid inside renderer)
  const badgeStart = beat.hud.statusBadge
    ? Math.round(beat.hud.statusBadge.appearAtSec * fps)
    : 0;
  const badgeSpring = beat.hud.statusBadge
    ? spring({
        frame: Math.max(0, effectiveLocalFrame - badgeStart),
        fps,
        config: { damping: 10, stiffness: 220, mass: 0.7 },
      })
    : 0;

  // Pixel-snapped gentle camera pan across beat
  const camPanX = Math.round(
    interpolate(
      effectiveLocalFrame,
      [0, Math.max(1, beatDurationFrames - 1)],
      [0, beat.cameraPanX],
      { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }
    )
  );

  const isV2Standard = Boolean(
    episode.series ||
      episode.progressDevice?.enabled ||
      episode.patch ||
      episode.hook ||
      episode.captionMode === 'karaoke'
  );

  const renderFrame = useCallback(
    (buf: PixelBuf) => {
      const W = buf.w;
      const H = buf.h;
      const isRetro = W === 180;

      // Safe zone rectangle (top >= 14%, bottom <= 78%, left >= 5%, right <= 85%)
      const safeX = isRetro ? 10 : SAFE_ZONE_270.x0;
      const safeW = isRetro ? 142 : SAFE_ZONE_270.w;
      const safeTop = isRetro ? 46 : SAFE_ZONE_270.y0;
      const safeBottom = isRetro ? 248 : SAFE_ZONE_270.y1;

      const hitShakeX =
        activeHitStopDelta >= 0 ? (activeHitStopDelta % 2 === 0 ? -3 : 3) : 0;

      // --- LAYER 1 & 2: BACKDROP (8 Core Biomes OR Legacy Desk Room / Brain OS) ---
      if (beat.biome) {
        drawBiome(buf, beat.biome, pal, effectiveGlobalFrame, {
          scrollX: camPanX + hitShakeX,
          intensity: beat.brainModule?.intensity ?? 0.7,
        });
      } else if (beat.sceneType === 'brain_os') {
        drawBrainOsBackdrop(buf, pal, effectiveGlobalFrame, beat.brainModule);
      } else {
        drawDeskRoomBackdrop(
          buf,
          pal,
          beat.weather,
          effectiveGlobalFrame,
          camPanX + hitShakeX
        );
      }

      // Optional backdrop dimming behind focal subject/cards for mobile focal contrast
      const dimAmt =
        beat.dimBackdrop ??
        (beat.showPatchDiff || beat.showChoiceGrid || beat.showEndCard ? 0.34 : 0);
      if (dimAmt > 0) {
        dimBackdrop(buf, pal.void, dimAmt);
      }

      // --- LAYER 3: HERO FOCAL SUBJECT (Brain OS Module OR Protagonist Rig) ---
      const hideHeroForFullCard = Boolean(beat.showPatchDiff || beat.showChoiceGrid);

      if (beat.sceneType === 'brain_os' && beat.brainModule) {
        const modY = isRetro ? 98 : 138;
        const modH = isRetro ? 96 : 132;
        drawBrainOsModule(
          buf,
          pal,
          beat.brainModule,
          effectiveLocalFrame,
          effectiveGlobalFrame,
          fps,
          { x: safeX + hitShakeX, y: modY, w: safeW, h: modH }
        );
      } else if (!hideHeroForFullCard) {
        const useCoreRig =
          beat.useLayeredRig ||
          Boolean(beat.biome) ||
          CORE_RIG_ACTIONS.has(beat.protagonist.pose);

        if (useCoreRig) {
          const heroX = Math.round(W * 0.44) - Math.round(camPanX * 0.5) + hitShakeX;
          const heroFootY = beat.biome === 'brain_control_room' ? 246 : 276;
          drawLayeredCharacter(buf, heroX, heroFootY, pal, {
            action: mapPoseToRigAction(beat.protagonist.pose),
            mood: mapMoodToRigMood(beat.protagonist.mood),
            frame: effectiveGlobalFrame,
            facing: beat.protagonist.facing ?? 'right',
            hitFlash: activeHitStopDelta === 0,
          });
          if (beat.reHookLabel) {
            drawAlertPip(buf, pal, heroX + 26, heroFootY - 56, '!', effectiveGlobalFrame);
          }
        } else {
          // Legacy seated / standing protagonist
          const deskY = Math.round(H * 0.52);
          const heroX = Math.round(W * 0.41) - Math.round(camPanX * 0.7) + hitShakeX;
          const heroBottomY =
            beat.protagonist.pose === 'walking_side' ? Math.round(H * 0.62) : deskY + 24;

          drawProtagonist(buf, heroX, heroBottomY, pal, {
            pose: beat.protagonist.pose,
            mood: beat.protagonist.mood,
            globalFrame: effectiveGlobalFrame,
            localFrame: effectiveLocalFrame,
            fps,
            microLife: beat.protagonist.microLife,
            externalSheet:
              overrideSheet && beat.protagonist.spriteSheetOverride
                ? {
                    buf: overrideSheet.buf,
                    frameWidth: beat.protagonist.spriteSheetOverride.frameWidth,
                    frameHeight: beat.protagonist.spriteSheetOverride.frameHeight,
                    frameCount: beat.protagonist.spriteSheetOverride.frameCount,
                    fps: beat.protagonist.spriteSheetOverride.fps,
                  }
                : undefined,
          });
          drawDeskRoomAtmosphere(buf, pal, effectiveGlobalFrame, camPanX + hitShakeX);
        }
      }

      // --- LAYER 5: DIEGETIC RPG HUD & V2.1 SERIES/RETENTION OVERLAYS (STRICT SAFE ZONE) ---
      let cursorY = safeTop;

      // Series HUD Frame (`HUMAN OS v2.1` + `EP02 PATCH v2.2`)
      if (episode.series && !isRetro) {
        cursorY = drawSeriesHudFrame(buf, pal, {
          episodeNo: episode.series.episodeNo,
          patchVersion: episode.series.patchVersion,
          y: cursorY,
        });
      }

      // Persistent Progress Device (`PATCH LOADING 0% -> 100%`)
      if (episode.progressDevice?.enabled && !isRetro) {
        const overallProgress = clamp(globalFrame / Math.max(1, totalFrames - 1), 0.04, 1);
        cursorY = drawPatchLoadingBar(buf, pal, {
          progress: overallProgress,
          label: episode.progressDevice.label,
          y: cursorY,
          frame: effectiveGlobalFrame,
        });
      }

      // Optional compact top Human OS header pill (legacy or custom per-beat tag)
      if (beat.headerTag && !episode.series) {
        drawNineSliceBox(buf, safeX, cursorY, safeW, 16, pal, {
          bg: pal.shadow,
          border: pal.panelBorder,
          highlight: pal.panelHighlight,
          dropShadow: false,
        });
        const dotCol =
          beat.sceneType === 'brain_os' ? pal.cyanBright : pal.accentBright;
        buf.rect(safeX + 5, cursorY + 6, 4, 4, dotCol);
        drawBitmapText(buf, safeX + 13, cursorY + 5, beat.headerTag, pal.textWhite, {
          shadowColor: pal.void,
        });
        cursorY += 19;
      }

      // Mandatory Sub-0.5s 2x Headline Hook on Beat 1 (or any beat flagged `showHeadlineHook`)
      const showHookHere =
        !isRetro &&
        Boolean(headlineText) &&
        (beat.showHeadlineHook ?? (beatIndex === 0 && isV2Standard));
      if (showHookHere && headlineText) {
        const hookRes = drawHeadlineHook(buf, pal, {
          text: headlineText,
          y: cursorY + 2,
          accentColor: pal.accentBright,
          frame: effectiveLocalFrame,
        });
        cursorY = hookRes.yEnd + 4;
      }

      // Mid-video Re-Hook Alert Pill (40-50%)
      if (beat.reHookLabel && !isRetro) {
        drawNineSliceBox(buf, safeX, cursorY, safeW, 16, pal, {
          bg: pal.accentDeep,
          border: pal.accentBright,
          highlight: pal.accentCore,
          dropShadow: false,
        });
        drawBitmapText(
          buf,
          safeX + Math.round(safeW / 2),
          cursorY + 5,
          `! ${beat.reHookLabel.toUpperCase()}`,
          pal.textWhite,
          { align: 'center', shadowColor: pal.void }
        );
        cursorY += 19;
      }

      // Stat Bars (strictly max 2 per beat)
      const stats = beat.hud.stats.slice(0, 2);
      if (stats.length === 1 && !showHookHere) {
        drawStatBar(
          buf,
          pal,
          stats[0],
          safeX,
          cursorY,
          safeW,
          effectiveLocalFrame,
          beatDurationFrames,
          fps
        );
        cursorY += 25;
      } else if (stats.length === 2 && !showHookHere) {
        const halfW = Math.floor((safeW - 4) / 2);
        drawStatBar(
          buf,
          pal,
          stats[0],
          safeX,
          cursorY,
          halfW,
          effectiveLocalFrame,
          beatDurationFrames,
          fps
        );
        drawStatBar(
          buf,
          pal,
          stats[1],
          safeX + halfW + 4,
          cursorY,
          safeW - halfW - 4,
          effectiveLocalFrame,
          beatDurationFrames,
          fps
        );
        cursorY += 25;
      }

      // Pop-in StatusBadge
      if (beat.hud.statusBadge && !showHookHere) {
        drawStatusBadge(
          buf,
          pal,
          beat.hud.statusBadge,
          safeX,
          cursorY,
          safeW,
          effectiveLocalFrame,
          fps,
          badgeSpring
        );
        cursorY += 31;
      }

      // Act 4 PatchDiffCard (terminal diff + before/after stat comparison)
      if (beat.showPatchDiff && episode.patch && !isRetro) {
        const revealP = clamp(effectiveLocalFrame / Math.max(1, fps * 0.9), 0, 1);
        drawPatchDiffCard(buf, pal, {
          durationSec: episode.patch.durationSec,
          diff: episode.patch.diff,
          ifClause: episode.patch.if,
          thenClause: episode.patch.then,
          statBefore: episode.patch.statBefore,
          statAfter: episode.patch.statAfter,
          y: Math.max(cursorY + 2, 134),
          revealProgress: revealP,
        });
      }

      // Interactive "Guess First" ChoiceGridPredict with ~2s countdown
      if (beat.showChoiceGrid && episode.cta && !isRetro) {
        const cdFrames = Math.max(15, Math.round((episode.cta.countdownSec ?? 2.0) * fps));
        const timerPct = clamp(1 - effectiveLocalFrame / cdFrames, 0, 1);
        drawChoiceGridPredict(buf, pal, {
          prompt: episode.cta.prompt ?? 'GUESS FIRST (2S):',
          options: episode.cta.options,
          timerPct,
          correctIndex: episode.cta.correctIndex,
          y: Math.max(cursorY + 4, 186),
          frame: effectiveGlobalFrame,
        });
      }

      // Consistent Series EndCard (Save + 1-tap comment CTA) placed cleanly above hero head
      if (beat.showEndCard && !isRetro) {
        drawEndCard(buf, pal, {
          patchVersion: episode.series?.patchVersion,
          commentPrompt:
            episode.cta?.commentPrompt ?? 'WHICH TRAP HITS YOU MOST?',
          y: Math.max(cursorY + 2, 134),
        });
      }

      // Optional QuestCard or SkillTree overlay inside lower Zone B (above DialogueBox)
      const useKaraoke =
        !isRetro &&
        (episode.captionMode === 'karaoke' || (isV2Standard && episode.captionMode !== 'typewriter'));
      const dialogueH = isRetro ? 54 : useKaraoke ? 64 : 68;
      const dialogueY = safeBottom - dialogueH;

      if (beat.hud.questCard) {
        const qH = 24 + beat.hud.questCard.items.length * 19;
        const qY = Math.max(cursorY + 2, dialogueY - qH - 12);
        drawQuestCard(
          buf,
          pal,
          beat.hud.questCard,
          safeX,
          qY,
          safeW,
          effectiveLocalFrame,
          fps
        );
      } else if (beat.hud.skillTree) {
        const stY = Math.max(cursorY + 2, dialogueY - 76);
        drawSkillTree(
          buf,
          pal,
          beat.hud.skillTree,
          safeX,
          stY,
          safeW,
          effectiveLocalFrame,
          fps
        );
      }

      // Floating Stat Numbers (-15 STAMINA, BUG DETECTED!, LEVEL UP!)
      for (const ft of beat.hud.floatingTexts) {
        drawFloatingStatText(buf, pal, ft, effectiveLocalFrame, fps);
      }

      // Zone C: Large Mobile-First Karaoke Caption (v2.2 VO-synced default) OR Legacy DialogueBox
      if (useKaraoke) {
        const dial = beat.hud.dialogue;
        if (dial.text.trim().length > 0) {
          const globalSec = effectiveGlobalFrame / fps;
          const beatStartSec = beatStartFrame / fps;
          const matchedVo = episode.voiceoverSegments?.find(
            (s) =>
              s.beatId === beat.id ||
              s.id === beat.id ||
              (s.startSec >= beatStartSec - 0.15 &&
                s.startSec < beatStartSec + beat.durationSec)
          );

          let activeWordIdx: number | undefined;
          let progress = 0;
          if (matchedVo) {
            const segDur = Math.max(0.25, matchedVo.endSec - matchedVo.startSec);
            progress = clamp((globalSec - matchedVo.startSec) / segDur, 0, 1);
            if (matchedVo.wordTimings && matchedVo.wordTimings.length > 0) {
              const wt = matchedVo.wordTimings;
              if (globalSec <= wt[0].startSec) {
                activeWordIdx = 0;
              } else if (globalSec >= wt[wt.length - 1].startSec) {
                activeWordIdx = wt.length - 1;
              } else {
                const foundIdx = wt.findIndex(
                  (w, i) =>
                    globalSec >= w.startSec &&
                    (i === wt.length - 1 || globalSec < wt[i + 1].startSec)
                );
                activeWordIdx = foundIdx >= 0 ? foundIdx : 0;
              }
            }
          } else {
            const elapsed = Math.max(0, effectiveLocalFrame / fps - dial.startAtSec);
            const speakDur = Math.max(0.8, beat.durationSec - dial.startAtSec - 0.25);
            progress = clamp(elapsed / speakDur, 0, 1);
          }

          drawKaraokeCaption(buf, dial.text, progress, {
            cx: Math.round(safeX + safeW / 2),
            bottomY: safeBottom,
            maxWidth: safeW,
            maxCharsPerLine: episode.meta.lang === 'id' ? 15 : 16,
            scale: 2,
            mode: 'karaoke',
            activeWordIdx,
            colors: {
              base: pal.textMain,
              active: pal.textWhite,
              debuff: pal.dangerBright,
              buff: pal.successBright,
              warning: pal.accentBright,
              info: pal.cyanBright,
              outline: pal.void,
              plateBg: pal.panelBg,
              plateBorder: pal.panelBorder,
            },
          });
        }
      } else {
        drawDialogueBox(
          buf,
          pal,
          beat.hud.dialogue,
          safeX,
          dialogueY,
          safeW,
          dialogueH,
          effectiveLocalFrame,
          effectiveGlobalFrame,
          fps
        );
      }

      // Hit-stop impact flash (1st frame of 3-frame hit-stop: crisp Bayer tint, never blurred)
      if (activeHitStopDelta === 0) {
        buf.rectTintDither(0, 0, W, H, pal.dangerBright, 0.26, 0.5);
      }

      // Crisp Pixel Transitions (zero opacity blur!)
      if (beat.transitionIn === 'bayer_wipe' && localFrame < 6) {
        const wipeDens = clamp(1 - localFrame / 6, 0, 1);
        for (let y = 0; y < H; y++) {
          for (let x = 0; x < W; x++) {
            if (bayer(x, y) < wipeDens) {
              buf.pset(x, y, pal.void);
            }
          }
        }
      } else if (beat.transitionIn === 'flash_cut' && localFrame < 3) {
        buf.rectDither(0, 0, W, H, pal.textWhite, localFrame === 0 ? 0.72 : 0.35);
      } else if (
        beat.transitionIn !== 'none' &&
        beat.transitionIn !== 'bayer_wipe' &&
        beat.transitionIn !== 'flash_cut'
      ) {
        const transFrames = beat.transitionIn === 'crt_glitch' ? 10 : 12;
        if (localFrame < transFrames) {
          applyPixelTransition(buf, beat.transitionIn, localFrame / transFrames, {
            voidColor: pal.void,
            flashColor: pal.textWhite,
            accentColor:
              beat.transitionIn === 'crt_glitch' ? pal.cyanBright : pal.accentBright,
            frame: localFrame,
          });
        }
      }
    },
    [
      activeHitStopDelta,
      badgeSpring,
      beat,
      beatDurationFrames,
      beatIndex,
      camPanX,
      effectiveGlobalFrame,
      effectiveLocalFrame,
      episode,
      fps,
      globalFrame,
      headlineText,
      isV2Standard,
      localFrame,
      overrideSheet,
      pal,
      totalFrames,
    ]
  );

  return (
    <PixelCanvas
      pixelMode={pixelMode}
      renderFrame={renderFrame}
      frameKey={globalFrame}
      showSafeGuides={showSafeGuides}
    />
  );
};

export const HumanOsVideo: React.FC<{
  episode: EpisodeSpec;
  hookVariantId?: string;
}> = ({ episode, hookVariantId }) => {
  const { timings, totalFrames } = computeBeatTimings(episode);
  const headlineText = resolveHeadlineHook(episode, hookVariantId);

  return (
    <AbsoluteFill style={{ backgroundColor: '#1a152b' }}>
      <EpisodeAudio
        episode={episode}
        timings={timings}
        totalFrames={totalFrames}
      />
      {timings.map(({ beat, index, startFrame, durationFrames }) => (
        <Sequence
          key={beat.id}
          from={startFrame}
          durationInFrames={durationFrames}
        >
          <BeatScene
            episode={episode}
            beat={beat}
            beatIndex={index}
            beatStartFrame={startFrame}
            beatDurationFrames={durationFrames}
            totalFrames={totalFrames}
            headlineText={headlineText}
            pixelMode={episode.meta.pixelMode}
            showSafeGuides={episode.meta.showSafeGuides}
          />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
