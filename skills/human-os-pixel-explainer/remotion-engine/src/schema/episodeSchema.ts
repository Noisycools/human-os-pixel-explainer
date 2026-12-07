import { z } from 'zod';

export const PaletteIdSchema = z.enum([
  'cozy-midnight-desk',
  'golden-hour-study',
  'kernel-cyber-retro',
]);

export const PoseSchema = z.enum([
  'idle_breathing',
  'typing_flow',
  'exhausted_slump',
  'doomscrolling_phone',
  'overwhelmed_panic',
  'eureka_levelup',
  'sipping_coffee',
  'walking_side',
]);

export const MoodSchema = z.enum(['neutral', 'tired', 'stressed', 'happy', 'focus']);

export const WeatherSchema = z.enum([
  'night_stars',
  'rain',
  'golden_clouds',
  'cyber_grid',
]);

export const SfxCueSchema = z.enum([
  'typewriter_blip',
  'stat_drain',
  'debuff_hit',
  'buff_chime',
  'xp_coin',
  'level_up_arpeggio',
  'quest_complete',
  'ui_click',
]);

export const StatColorSchema = z.enum(['hp', 'stamina', 'focus', 'dopamine']);

export const StatBarSpecSchema = z.object({
  key: z.string(),
  label: z.string(),
  from: z.number().min(0).max(100),
  to: z.number().min(0).max(100),
  color: StatColorSchema,
  hitAtSec: z.number().min(0).optional(),
  regen: z.boolean().optional(),
});

export const StatusBadgeSpecSchema = z.object({
  kind: z.enum(['debuff', 'buff']),
  title: z.string(),
  subtitle: z.string(),
  appearAtSec: z.number().min(0).default(0.3),
});

export const QuestCardSpecSchema = z.object({
  title: z.string(),
  items: z
    .array(
      z.object({
        text: z.string(),
        checkAtSec: z.number().min(0).optional(),
      })
    )
    .min(1)
    .max(3),
});

export const SkillTreeSpecSchema = z.object({
  title: z.string(),
  nodes: z
    .array(
      z.object({
        id: z.string(),
        label: z.string(),
        unlockedAtSec: z.number().min(0).optional(),
      })
    )
    .min(2)
    .max(4),
});

export const FloatingTextSpecSchema = z.object({
  text: z.string(),
  x: z.number(),
  y: z.number(),
  atSec: z.number().min(0),
  style: z.enum(['damage', 'xp', 'alert', 'levelup']).default('damage'),
});

export const SpriteSheetOverrideSchema = z.object({
  src: z.string(),
  frameWidth: z.number().int().positive(),
  frameHeight: z.number().int().positive(),
  frameCount: z.number().int().positive(),
  fps: z.number().positive().default(8),
});

export const BrainModuleSpecSchema = z.object({
  type: z.enum([
    'ram_overload',
    'dopamine_slot_machine',
    'battery_leak',
    'task_conveyor',
  ]),
  intensity: z.number().min(0).max(1).default(0.8),
  label: z.string(),
  sublabel: z.string().optional(),
});

export const BeatSchema = z.object({
  id: z.string(),
  durationSec: z.number().min(1).max(15),
  sceneType: z.enum(['desk_room', 'brain_os']).default('desk_room'),
  palette: PaletteIdSchema.default('cozy-midnight-desk'),
  weather: WeatherSchema.default('night_stars'),
  transitionIn: z.enum(['none', 'bayer_wipe', 'flash_cut']).default('none'),
  headerTag: z.string().optional(),
  cameraPanX: z.number().default(0),
  cameraZoomPulse: z.boolean().default(false),
  protagonist: z.object({
    pose: PoseSchema.default('idle_breathing'),
    mood: MoodSchema.default('neutral'),
    microLife: z
      .object({
        sweat: z.boolean().optional(),
        zzz: z.boolean().optional(),
        aura: z.boolean().optional(),
        monitorGlow: z.boolean().optional(),
      })
      .optional(),
    spriteSheetOverride: SpriteSheetOverrideSchema.optional(),
  }),
  brainModule: BrainModuleSpecSchema.optional(),
  hud: z.object({
    stats: z.array(StatBarSpecSchema).max(2).default([]),
    statusBadge: StatusBadgeSpecSchema.optional(),
    questCard: QuestCardSpecSchema.optional(),
    skillTree: SkillTreeSpecSchema.optional(),
    floatingTexts: z.array(FloatingTextSpecSchema).default([]),
    dialogue: z.object({
      speaker: z.string().default('HUMAN OS'),
      text: z.string(),
      portraitMood: MoodSchema.default('neutral'),
      startAtSec: z.number().min(0).default(0.1),
      charsPerSec: z.number().positive().default(34),
    }),
  }),
  hitStopAtSec: z.array(z.number().min(0)).default([]),
  sfx: z
    .array(
      z.object({
        cue: SfxCueSchema,
        atSec: z.number().min(0),
        volume: z.number().min(0).max(1.5).optional(),
      })
    )
    .default([]),
});

export const EpisodeSchema = z.object({
  meta: z.object({
    id: z.string(),
    title: z.string(),
    fps: z.literal(30).default(30),
    pixelMode: z.enum(['hibit', 'retro']).default('hibit'),
    bgmPath: z.string().optional(),
    bgmVolume: z.number().min(0).max(1).default(0.28),
    voiceoverPath: z.string().optional(),
    showSafeGuides: z.boolean().default(false),
  }),
  beats: z.array(BeatSchema).min(1),
});

export type PaletteId = z.infer<typeof PaletteIdSchema>;
export type PoseId = z.infer<typeof PoseSchema>;
export type MoodId = z.infer<typeof MoodSchema>;
export type WeatherId = z.infer<typeof WeatherSchema>;
export type SfxCue = z.infer<typeof SfxCueSchema>;
export type StatBarSpec = z.infer<typeof StatBarSpecSchema>;
export type StatusBadgeSpec = z.infer<typeof StatusBadgeSpecSchema>;
export type QuestCardSpec = z.infer<typeof QuestCardSpecSchema>;
export type SkillTreeSpec = z.infer<typeof SkillTreeSpecSchema>;
export type FloatingTextSpec = z.infer<typeof FloatingTextSpecSchema>;
export type BrainModuleSpec = z.infer<typeof BrainModuleSpecSchema>;
export type BeatSpec = z.infer<typeof BeatSchema>;
export type EpisodeSpec = z.infer<typeof EpisodeSchema>;

export interface BeatTiming {
  beat: BeatSpec;
  index: number;
  startFrame: number;
  durationFrames: number;
}

export function computeBeatTimings(episode: EpisodeSpec): {
  timings: BeatTiming[];
  totalFrames: number;
} {
  const fps = episode.meta.fps;
  let cursor = 0;
  const timings: BeatTiming[] = episode.beats.map((beat, index) => {
    const durationFrames = Math.max(15, Math.round(beat.durationSec * fps));
    const item: BeatTiming = {
      beat,
      index,
      startFrame: cursor,
      durationFrames,
    };
    cursor += durationFrames;
    return item;
  });
  return { timings, totalFrames: cursor };
}
