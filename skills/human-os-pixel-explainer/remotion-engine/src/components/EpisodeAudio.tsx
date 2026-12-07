import React from 'react';
import { Audio, Sequence, staticFile } from 'remotion';
import { BeatTiming, EpisodeSpec } from '../schema/episodeSchema';

interface EpisodeAudioProps {
  episode: EpisodeSpec;
  timings: BeatTiming[];
  totalFrames: number;
}

const SFX_DEFAULT_VOLUMES: Record<string, number> = {
  typewriter_blip: 0.22,
  stat_drain: 0.45,
  debuff_hit: 0.52,
  buff_chime: 0.5,
  xp_coin: 0.44,
  level_up_arpeggio: 0.55,
  quest_complete: 0.52,
  ui_click: 0.35,
};

export const EpisodeAudio: React.FC<EpisodeAudioProps> = ({
  episode,
  timings,
  totalFrames,
}) => {
  const fps = episode.meta.fps;
  const bgmFile = episode.meta.bgmPath ?? 'audio/bgm_lofi_chip.wav';
  const hasVo = Boolean(episode.meta.voiceoverPath);
  const bgmBaseVol = hasVo
    ? episode.meta.bgmVolume * 0.58
    : episode.meta.bgmVolume;

  return (
    <>
      {/* Cozy lo-fi chiptune BGM loop with smooth intro fade-in and loopable fade-out */}
      {bgmBaseVol > 0 && (
        <Audio
          src={staticFile(bgmFile)}
          loop
          volume={(f) => {
            const fadeIn = Math.min(1, f / 18);
            const fadeOut = Math.min(1, Math.max(0, (totalFrames - f) / 24));
            return bgmBaseVol * fadeIn * fadeOut;
          }}
        />
      )}

      {/* Optional external Voiceover track */}
      {episode.meta.voiceoverPath && (
        <Audio src={staticFile(episode.meta.voiceoverPath)} volume={0.95} />
      )}

      {/* Auto-scheduled Beat SFX cues from episode.json */}
      {timings.map(({ beat, startFrame, durationFrames }) => {
        const explicitCues = beat.sfx.map((cue, idx) => {
          const from = startFrame + Math.round(cue.atSec * fps);
          const vol = cue.volume ?? SFX_DEFAULT_VOLUMES[cue.cue] ?? 0.45;
          return (
            <Sequence
              key={`${beat.id}-sfx-${idx}`}
              from={Math.max(0, from)}
              durationInFrames={Math.max(10, Math.min(90, totalFrames - from))}
            >
              <Audio
                src={staticFile(`audio/${cue.cue}.wav`)}
                volume={vol}
              />
            </Sequence>
          );
        });

        // Subtle rhythmic typewriter blips for dialogue cadence (3 crisp blips per beat)
        const dialStart = startFrame + Math.round(beat.hud.dialogue.startAtSec * fps);
        const blipOffsets = [0, 7, 14].filter(
          (off) => off + 4 < durationFrames && dialStart + off < totalFrames - 4
        );
        const blipNodes = blipOffsets.map((off, bIdx) => (
          <Sequence
            key={`${beat.id}-blip-${bIdx}`}
            from={Math.max(0, dialStart + off)}
            durationInFrames={8}
          >
            <Audio src={staticFile('audio/typewriter_blip.wav')} volume={0.18} />
          </Sequence>
        ));

        return (
          <React.Fragment key={`${beat.id}-audio`}>
            {explicitCues}
            {blipNodes}
          </React.Fragment>
        );
      })}
    </>
  );
};
