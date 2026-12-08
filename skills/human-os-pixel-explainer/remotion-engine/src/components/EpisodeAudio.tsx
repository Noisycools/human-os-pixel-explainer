import React from 'react';
import { Audio, Sequence, staticFile } from 'remotion';
import { computeVoiceDuckMultiplier } from '../core/audioSync';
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
  boss_roar: 0.62,
  battle_flash: 0.58,
  cursor_move: 0.4,
  cursor_reject: 0.62,
  brick_slam: 0.55,
  wall_shatter: 0.66,
  keycap_press: 0.58,
  human_os_logo: 0.45,
};

export const EpisodeAudio: React.FC<EpisodeAudioProps> = ({
  episode,
  timings,
  totalFrames,
}) => {
  const fps = episode.meta.fps;
  const bgmFile = episode.meta.bgmPath ?? 'audio/bgm_lofi_chip.wav';
  const hasVo = Boolean(episode.meta.voiceoverPath);
  const voSegments = episode.voiceoverSegments;
  const bgmBaseVol = hasVo
    ? episode.meta.bgmVolume * 0.72
    : episode.meta.bgmVolume;
  const loopEnabled = Boolean(episode.loop?.enabled);

  // Collect optional 0.3s pre-reveal silent pause windows across beats
  const silentWindows = timings
    .filter((t) => (t.beat.silentPauseBeforeSec ?? 0) > 0)
    .map((t) => {
      const pauseFrames = Math.round((t.beat.silentPauseBeforeSec ?? 0) * fps);
      return {
        start: Math.max(0, t.startFrame - pauseFrames),
        end: t.startFrame,
      };
    });

  return (
    <>
      {/* Chiptune BGM loop with seamless loop seam, VO-segment ducking & pre-reveal breath ducking */}
      {bgmBaseVol > 0 && (
        <Audio
          src={staticFile(bgmFile)}
          loop
          volume={(f) => {
            // Loop-friendly micro-ramp (4f instead of long fade-out) prevents audible drop at seam
            const fadeIn = loopEnabled ? Math.min(1, (f + 1) / 4) : Math.min(1, f / 18);
            const fadeOut = loopEnabled
              ? Math.min(1, Math.max(0.25, (totalFrames - f) / 6))
              : Math.min(1, Math.max(0, (totalFrames - f) / 24));
            const inSilentBreath = silentWindows.some((w) => f >= w.start && f < w.end);
            const breathMult = inSilentBreath ? 0.08 : 1;
            const voDuck =
              voSegments && voSegments.length > 0
                ? computeVoiceDuckMultiplier(f / fps, voSegments)
                : hasVo
                  ? 0.75
                  : 1;
            return bgmBaseVol * fadeIn * fadeOut * breathMult * voDuck;
          }}
        />
      )}

      {/* Optional external Voiceover track */}
      {episode.meta.voiceoverPath && (
        <Audio src={staticFile(episode.meta.voiceoverPath)} volume={1.0} />
      )}

      {/* Auto-scheduled Beat SFX cues from episode.json */}
      {timings.map(({ beat, startFrame, durationFrames }) => {
        const explicitCues = beat.sfx.map((cue, idx) => {
          const from = startFrame + Math.round(cue.atSec * fps);
          const vol = cue.volume ?? SFX_DEFAULT_VOLUMES[cue.cue] ?? 0.45;
          if (from >= totalFrames - 2) return null;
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

        // Subtle rhythmic typewriter blips ONLY when no human voiceover is active
        const dialStart = startFrame + Math.round(beat.hud.dialogue.startAtSec * fps);
        const blipOffsets = hasVo
          ? []
          : [0, 7, 14].filter(
              (off) => off + 4 < durationFrames && dialStart + off < totalFrames - 4
            );
        const blipNodes = blipOffsets.map((off, bIdx) => (
          <Sequence
            key={`${beat.id}-blip-${bIdx}`}
            from={Math.max(0, dialStart + off)}
            durationInFrames={8}
          >
            <Audio src={staticFile('audio/typewriter_blip.wav')} volume={0.16} />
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
