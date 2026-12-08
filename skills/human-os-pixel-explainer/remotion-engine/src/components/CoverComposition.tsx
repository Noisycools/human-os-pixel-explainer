import React, { useCallback } from 'react';
import { AbsoluteFill } from 'remotion';
import { CorePixelCanvas } from '../core/PixelCanvas';
import { CorePaletteId, getCorePalette } from '../core/palettes';
import { BiomeId, drawBiome } from '../core/biomes';
import { RigAction, RigMood, drawLayeredCharacter } from '../core/characterRig';
import { drawCoverFrame } from '../core/uiArchetypes';
import { PixelBuf, dimBackdrop } from '../core/pixelCore';

export interface CoverCompositionProps {
  title?: string;
  subtitle?: string;
  episodeNo?: number;
  patchVersion?: string;
  biome?: BiomeId;
  palette?: CorePaletteId;
  action?: RigAction;
  mood?: RigMood;
  showSafeGuides?: boolean;
}

export const CoverComposition: React.FC<CoverCompositionProps> = ({
  title = 'HUMAN OS PATCH',
  subtitle = '60-SECOND HUMAN OS PATCH',
  episodeNo = 1,
  patchVersion = 'PATCH v2.1',
  biome = 'cozy_desk_hallway',
  palette = 'cozy-midnight-desk',
  action = 'idle_hero',
  mood = 'startled_shock',
  showSafeGuides = false,
}) => {
  const renderFrame = useCallback(
    (screenBuf: PixelBuf) => {
      const pal = getCorePalette(palette);
      drawBiome(screenBuf, biome, pal, 24);
      dimBackdrop(screenBuf, pal.void, 0.32);

      drawCoverFrame(screenBuf, pal, {
        title,
        subtitle,
        episodeNo,
        patchVersion,
        drawHero: (buf, cx, footY) => {
          drawLayeredCharacter(buf, cx, footY, pal, {
            action,
            mood,
            frame: 12,
            facing: 'right',
            scarfMode: 'draped',
          });
        },
      });
    },
    [action, biome, episodeNo, mood, palette, patchVersion, subtitle, title]
  );

  return (
    <AbsoluteFill style={{ backgroundColor: '#1a152b' }}>
      <CorePixelCanvas
        pixelMode="hibit"
        frameKey={0}
        renderFrame={renderFrame}
        showSafeGuides={showSafeGuides}
      />
    </AbsoluteFill>
  );
};
