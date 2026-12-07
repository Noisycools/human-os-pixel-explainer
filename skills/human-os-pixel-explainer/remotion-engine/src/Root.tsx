import React from 'react';
import { Composition } from 'remotion';
import { z } from 'zod';
import {
  EpisodeSchema,
  EpisodeSpec,
  computeBeatTimings,
} from './schema/episodeSchema';
import { HumanOsVideo } from './components/HumanOsVideo';
import { WallOfAwfulEpisode } from './episodes/wall-of-awful/WallOfAwfulEpisode';
import { WALL_OF_AWFUL_META } from './episodes/wall-of-awful/episode.config';
import sampleEpisode from '../episodes/hidden-stamina-bug.episode.json';

const LegacyCompositionPropsSchema = z.object({
  episode: EpisodeSchema,
});

const BespokePropsSchema = z.object({
  showSafeGuides: z.boolean().default(false),
});

const DEFAULT_LEGACY_EPISODE: EpisodeSpec = EpisodeSchema.parse(sampleEpisode);

export const RemotionRoot: React.FC = () => {
  const { totalFrames } = computeBeatTimings(DEFAULT_LEGACY_EPISODE);

  return (
    <>
      {/* Bespoke Episode Architecture (Primary) */}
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

      {/* Legacy JSON-Driven Composition (Backward Compatible) */}
      <Composition
        id="HumanOsEpisode"
        component={HumanOsVideo}
        schema={LegacyCompositionPropsSchema}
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
    </>
  );
};
