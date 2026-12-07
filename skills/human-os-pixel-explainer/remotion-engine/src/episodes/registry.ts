import { WALL_OF_AWFUL_META } from './wall-of-awful/episode.config';

export interface RegisteredBespokeEpisode {
  id: string;
  compositionId: string;
  title: string;
  fps: number;
  durationSec: number;
  totalFrames: number;
  pixelMode: 'hibit' | 'retro';
}

export const BESPOKE_EPISODES: Record<string, RegisteredBespokeEpisode> = {
  [WALL_OF_AWFUL_META.id]: WALL_OF_AWFUL_META,
};
