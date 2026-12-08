import React from 'react';
import { Composition } from 'remotion';
import { z } from 'zod';
import {
  BiomeIdSchema,
  EpisodeSchema,
  EpisodeSpec,
  PaletteIdSchema,
  computeBeatTimings,
} from './schema/episodeSchema';
import { HumanOsVideo } from './components/HumanOsVideo';
import { CoverComposition } from './components/CoverComposition';
import { WallOfAwfulEpisode } from './episodes/wall-of-awful/WallOfAwfulEpisode';
import { WALL_OF_AWFUL_META } from './episodes/wall-of-awful/episode.config';
import sampleEpisode from '../episodes/hidden-stamina-bug.episode.json';

const StandardCompositionPropsSchema = z.object({
  episode: EpisodeSchema,
  hookVariantId: z.string().optional(),
});

const BespokePropsSchema = z.object({
  showSafeGuides: z.boolean().default(false),
  hookVariantId: z.string().optional(),
});

const CoverPropsSchema = z.object({
  title: z.string().default('HUMAN OS PATCH'),
  subtitle: z.string().optional(),
  episodeNo: z.number().int().positive().optional(),
  patchVersion: z.string().optional(),
  biome: BiomeIdSchema.optional(),
  palette: PaletteIdSchema.optional(),
  showSafeGuides: z.boolean().default(false),
});

const DEFAULT_LEGACY_EPISODE: EpisodeSpec = EpisodeSchema.parse(sampleEpisode);

export const RemotionRoot: React.FC = () => {
  const { totalFrames } = computeBeatTimings(DEFAULT_LEGACY_EPISODE);

  return (
    <>
      {/* Flagship Bespoke Episode Architecture */}
      <Composition
        id={WALL_OF_AWFUL_META.compositionId}
        component={WallOfAwfulEpisode}
        schema={BespokePropsSchema}
        durationInFrames={WALL_OF_AWFUL_META.totalFrames}
        fps={WALL_OF_AWFUL_META.fps}
        width={1080}
        height={1920}
        defaultProps={{ showSafeGuides: false }}
      />

      {/* Standard Tier JSON-Driven Composition (v2.1 + Backward Compatible v1) */}
      <Composition
        id="HumanOsEpisode"
        component={HumanOsVideo}
        schema={StandardCompositionPropsSchema}
        durationInFrames={totalFrames}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{ episode: DEFAULT_LEGACY_EPISODE }}
        calculateMetadata={({ props }) => {
          const parsed = EpisodeSchema.parse(props.episode);
          const { totalFrames: computedFrames } = computeBeatTimings(parsed);
          return {
            durationInFrames: computedFrames,
            fps: parsed.meta.fps,
            width: 1080,
            height: 1920,
          };
        }}
      />

      {/* Dedicated 1080x1920 Cover / Thumbnail Composition (--cover flag) */}
      <Composition
        id="HumanOsCover"
        component={CoverComposition}
        schema={CoverPropsSchema}
        durationInFrames={1}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{
          title: 'THE 10-SECOND TAB TAX',
          subtitle: '60-SECOND HUMAN OS PATCH',
          episodeNo: 2,
          patchVersion: 'PATCH v2.2',
          biome: 'cozy_desk_hallway',
          palette: 'cozy-midnight-desk',
          showSafeGuides: false,
        }}
      />
    </>
  );
};
