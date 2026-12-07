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
  computeBeatTimings,
} from '../schema/episodeSchema';
import { getPalette } from '../pixel/palettes';
import { PixelBuf, bayer, clamp } from '../pixel/pixelCore';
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
import { drawBitmapText } from '../pixel/bitmapFont';
import { drawNineSliceBox } from '../pixel/nineSlice';
import { PixelCanvas, useSpriteSheetOverride } from './PixelCanvas';
import { EpisodeAudio } from './EpisodeAudio';

interface BeatSceneProps {
  beat: BeatSpec;
  beatStartFrame: number;
  beatDurationFrames: number;
  pixelMode: 'hibit' | 'retro';
  showSafeGuides: boolean;
}

const BeatScene: React.FC<BeatSceneProps> = ({
  beat,
  beatStartFrame,
  beatDurationFrames,
  pixelMode,
  showSafeGuides,
}) => {
  const localFrame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const globalFrame = beatStartFrame + localFrame;
  const pal = getPalette(beat.palette);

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

  const renderFrame = useCallback(
    (buf: PixelBuf) => {
      const W = buf.w;
      const H = buf.h;
      const isRetro = W === 180;

      // Safe zone rectangle (top >= 14%, bottom <= 78%, left >= 5%, right <= 85%)
      const safeX = isRetro ? 10 : 14;
      const safeW = isRetro ? 142 : 214; // ends at 152 (retro) or 228 (hibit)
      const safeTop = isRetro ? 46 : 68;
      const safeBottom = isRetro ? 248 : 374;

      const hitShakeX =
        activeHitStopDelta >= 0 ? (activeHitStopDelta % 2 === 0 ? -3 : 3) : 0;

      // --- LAYER 1 & 2: BACKDROP / ROOM OR BRAIN OS PCB ---
      if (beat.sceneType === 'brain_os') {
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

      // --- LAYER 3: HERO FOCAL SUBJECT (Protagonist OR Brain OS Module) ---
      if (beat.sceneType === 'brain_os' && beat.brainModule) {
        const modY = isRetro ? 98 : 138;
        const modH = isRetro ? 96 : 136;
        drawBrainOsModule(
          buf,
          pal,
          beat.brainModule,
          effectiveLocalFrame,
          effectiveGlobalFrame,
          fps,
          { x: safeX + hitShakeX, y: modY, w: safeW, h: modH }
        );
      } else {
        // Seated / standing protagonist placed cleanly in Zone B focal spot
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

        // --- LAYER 4: PIXEL-SNAPPED ATMOSPHERE (Bayer glow cones, steam, dust motes) ---
        drawDeskRoomAtmosphere(buf, pal, effectiveGlobalFrame, camPanX + hitShakeX);
      }

      // --- LAYER 5: DIEGETIC 9-SLICE RPG HUD (STRICTLY INSIDE 9:16 SAFE ZONE) ---
      let cursorY = safeTop;

      // Optional compact top Human OS header pill
      if (beat.headerTag) {
        drawNineSliceBox(buf, safeX, cursorY, safeW, 16, pal, {
          bg: pal.shadow,
          border: pal.panelBorder,
          highlight: pal.panelHighlight,
          dropShadow: false,
        });
        const dotCol =
          beat.sceneType === 'brain_os' ? pal.cyanBright : pal.lampBright;
        buf.rect(safeX + 5, cursorY + 6, 4, 4, dotCol);
        drawBitmapText(buf, safeX + 13, cursorY + 5, beat.headerTag, pal.textWhite, {
          shadowColor: pal.void,
        });
        cursorY += 19;
      }

      // Stat Bars (side-by-side if 2, full width if 1)
      const stats = beat.hud.stats;
      if (stats.length === 1) {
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
      } else if (stats.length === 2) {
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
      if (beat.hud.statusBadge) {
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

      // Optional QuestCard or SkillTree overlay inside lower Zone B (above DialogueBox)
      const dialogueH = isRetro ? 54 : 68;
      const dialogueY = safeBottom - dialogueH;

      if (beat.hud.questCard) {
        const qH = 24 + beat.hud.questCard.items.length * 19;
        const qY = Math.max(cursorY + 2, dialogueY - qH - 16);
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
        const stY = Math.max(cursorY + 2, dialogueY - 80);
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

      // Zone C: 9-Slice RPG DialogueBox (strictly ending <= safeBottom)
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

      // Hit-stop impact flash (1st frame of 3-frame hit-stop: crisp Bayer tint, never blurred)
      if (activeHitStopDelta === 0) {
        buf.rectTintDither(0, 0, W, H, pal.debuffBright, 0.28, 0.5);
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
        buf.rectDither(0, 0, W, H, pal.textWhite, localFrame === 0 ? 0.85 : 0.4);
      }
    },
    [
      activeHitStopDelta,
      badgeSpring,
      beat,
      beatDurationFrames,
      camPanX,
      effectiveGlobalFrame,
      effectiveLocalFrame,
      fps,
      localFrame,
      overrideSheet,
      pal,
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

export const HumanOsVideo: React.FC<{ episode: EpisodeSpec }> = ({ episode }) => {
  const { timings, totalFrames } = computeBeatTimings(episode);

  return (
    <AbsoluteFill style={{ backgroundColor: '#141122' }}>
      <EpisodeAudio
        episode={episode}
        timings={timings}
        totalFrames={totalFrames}
      />
      {timings.map(({ beat, startFrame, durationFrames }) => (
        <Sequence
          key={beat.id}
          from={startFrame}
          durationInFrames={durationFrames}
        >
          <BeatScene
            beat={beat}
            beatStartFrame={startFrame}
            beatDurationFrames={durationFrames}
            pixelMode={episode.meta.pixelMode}
            showSafeGuides={episode.meta.showSafeGuides}
          />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
