import React from 'react';
import { Audio, Sequence, staticFile } from 'remotion';

export type CoreSfxCue =
  | 'typewriter_blip'
  | 'stat_drain'
  | 'debuff_hit'
  | 'buff_chime'
  | 'xp_coin'
  | 'level_up_arpeggio'
  | 'quest_complete'
  | 'ui_click'
  | 'boss_roar'
  | 'battle_flash'
  | 'cursor_move'
  | 'cursor_reject'
  | 'brick_slam'
  | 'wall_shatter'
  | 'keycap_press'
  | 'human_os_logo';

export interface ScheduledSfx {
  cue: CoreSfxCue;
  atSec: number;
  volume?: number;
}

export interface VoiceoverSegment {
  startSec: number;
  endSec: number;
}

export interface EpisodeAudioPlan {
  bgmPath?: string;
  bgmVolume?: number;
  voiceoverPath?: string;
  voiceoverVolume?: number;
  /** Optional spoken segment windows used to smoothly duck BGM & boost speech-reactive energy */
  voiceoverSegments?: readonly VoiceoverSegment[];
  /** Keep BGM energy steady through loop boundary (tiny 4f ramp instead of 24f silence fade) */
  loopSeam?: boolean;
  cues: readonly ScheduledSfx[];
}

/**
 * Deterministic audio-reactive energy envelope (0..1) evaluated directly from scheduled
 * speech/SFX events + rhythmic beat pulse so visual waveforms and speech bubbles bounce
 * cleanly in sync without non-deterministic runtime audio analyzers.
 */
export function getAudioReactiveEnergy(
  frame: number,
  fps: number,
  cues: readonly ScheduledSfx[],
  isSpeaking: boolean
): number {
  const t = frame / fps;
  let energy = isSpeaking
    ? 0.32 + 0.36 * Math.abs(Math.sin(t * 14.5) * Math.cos(t * 6.3))
    : 0.08 + 0.08 * Math.abs(Math.sin(t * 4.2));

  for (const c of cues) {
    const dt = t - c.atSec;
    if (dt >= 0 && dt < 0.35) {
      const boost = (1 - dt / 0.35) * 0.65;
      if (boost > energy) energy = boost;
    }
  }
  return Math.min(1, energy);
}

/** Computes smooth BGM ducking multiplier (0.42..1.0) during active voiceover segments */
export function computeVoiceDuckMultiplier(tSec: number, segments?: readonly VoiceoverSegment[]): number {
  if (!segments || segments.length === 0) return 1;
  const attack = 0.14;
  const release = 0.22;
  const duckFloor = 0.42;
  let minGain = 1;
  for (const seg of segments) {
    if (tSec >= seg.startSec - attack && tSec <= seg.endSec + release) {
      if (tSec < seg.startSec) {
        const u = (tSec - (seg.startSec - attack)) / attack;
        minGain = Math.min(minGain, 1 - (1 - duckFloor) * u);
      } else if (tSec > seg.endSec) {
        const u = (tSec - seg.endSec) / release;
        minGain = Math.min(minGain, duckFloor + (1 - duckFloor) * u);
      } else {
        minGain = Math.min(minGain, duckFloor);
      }
    }
  }
  return minGain;
}

export const CoreAudioTrack: React.FC<{
  plan: EpisodeAudioPlan;
  totalFrames: number;
  fps: number;
}> = ({ plan, totalFrames, fps }) => {
  const bgmVol = plan.bgmVolume ?? (plan.voiceoverPath ? 0.32 : 0.42);
  const voVol = plan.voiceoverVolume ?? 1.0;

  return (
    <>
      {plan.bgmPath && bgmVol > 0 && (
        <Audio
          src={staticFile(plan.bgmPath)}
          loop
          volume={(f) => {
            const fadeIn = plan.loopSeam ? Math.min(1, (f + 1) / 4) : Math.min(1, f / 15);
            const fadeOut = plan.loopSeam
              ? Math.min(1, Math.max(0.28, (totalFrames - f) / 6))
              : Math.min(1, Math.max(0, (totalFrames - f) / 24));
            const duck = plan.voiceoverSegments
              ? computeVoiceDuckMultiplier(f / fps, plan.voiceoverSegments)
              : plan.voiceoverPath
                ? 0.65
                : 1;
            return bgmVol * fadeIn * fadeOut * duck;
          }}
        />
      )}

      {plan.voiceoverPath && (
        <Audio src={staticFile(plan.voiceoverPath)} volume={voVol} />
      )}

      {plan.cues.map((c, idx) => {
        const from = Math.max(0, Math.round(c.atSec * fps));
        if (from >= totalFrames - 2) return null;
        return (
          <Sequence
            key={`core-sfx-${idx}-${c.cue}`}
            from={from}
            durationInFrames={Math.max(10, Math.min(90, totalFrames - from))}
          >
            <Audio src={staticFile(`audio/${c.cue}.wav`)} volume={c.volume ?? 0.55} />
          </Sequence>
        );
      })}
    </>
  );
};
