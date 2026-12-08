import { z } from 'zod';

/** All 7 curated hue-shifted core palettes (zero #000000) */
export const PaletteIdSchema = z.enum([
  'cozy-midnight-desk',
  'golden-hour-study',
  'kernel-cyber-retro',
  'obsidian-boss-arena',
  'misty-mountain-dawn',
  'subway-neon-rain',
  'steamy-tile-spa',
]);

/** All 8 composable v2 core biomes */
export const BiomeIdSchema = z.enum([
  'cozy_desk_hallway',
  'jrpg_battle_arena',
  'retro_os_desktop',
  'misty_mountain_path',
  'topdown_floorplan',
  'steamy_bathroom',
  'subway_rain_street',
  'brain_control_room',
]);

/** Scene types supporting both legacy (desk_room / brain_os) and v2 multi-biome stages */
export const SceneTypeSchema = z.enum([
  'desk_room',
  'brain_os',
  'biome',
]);

/** Legacy poses + all v2.1 layered characterRig actions */
export const PoseSchema = z.enum([
  'idle_breathing',
  'typing_flow',
  'exhausted_slump',
  'doomscrolling_phone',
  'overwhelmed_panic',
  'eureka_levelup',
  'sipping_coffee',
  'walking_side',
  // v2.0 / v2.1 core characterRig actions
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

export const MoodSchema = z.enum([
  'neutral',
  'tired',
  'stressed',
  'happy',
  'focus',
  'shock',
  'determined',
  'startled_shock',
  'relief_exhale',
]);

export const WeatherSchema = z.enum([
  'night_stars',
  'rain',
  'golden_clouds',
  'cyber_grid',
]);

export const TransitionInSchema = z.enum([
  'none',
  'bayer_wipe',
  'flash_cut',
  'iris_wipe',
  'pixel_dissolve',
  'crt_glitch',
  'battle_encounter_flash',
  'horizontal_wipe',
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
  'boss_roar',
  'battle_flash',
  'cursor_move',
  'cursor_reject',
  'brick_slam',
  'wall_shatter',
  'keycap_press',
  'human_os_logo',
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

/* --- v2.1 Retention, Science Credibility, Series & Localization Schemas --- */

export const HookVariantSchema = z.object({
  id: z.string(),
  text: z.string(),
  style: z.enum(['paradox', 'counterintuitive', 'shame-reframe']),
});

export const HookConfigSchema = z.object({
  variants: z.array(HookVariantSchema).min(1),
  primaryId: z.string(),
});

export const EvidenceStatusSchema = z.enum([
  'STRONG',
  'CONTESTED',
  'METAPHOR',
  'COMMUNITY-CONCEPT',
]);

export const ScienceClaimSchema = z.object({
  text: z.string().min(1),
  evidence: EvidenceStatusSchema,
  source: z.string().min(1),
  url: z.string().url().optional(),
});

export const PatchSpecSchema = z.object({
  if: z.string().min(1),
  then: z.string().min(1),
  durationSec: z.number().positive().max(120),
  diff: z
    .array(
      z.object({
        old: z.string().min(1),
        new: z.string().min(1),
      })
    )
    .min(1),
  promiseAtSec: z.number().min(0).optional(),
  revealAtSec: z.number().min(0).optional(),
  statBefore: z.object({ label: z.string(), value: z.number().min(0).max(100) }).optional(),
  statAfter: z.object({ label: z.string(), value: z.number().min(0).max(100) }).optional(),
});

export const SeriesSpecSchema = z.object({
  episodeNo: z.number().int().positive(),
  patchVersion: z.string().min(1),
  bestiary: z.array(z.string()).optional(),
});

export const ProgressDeviceSpecSchema = z.object({
  enabled: z.boolean().default(true),
  label: z.string().default('QUICK FIX'),
});

export const VoiceoverWordTimingSchema = z.object({
  word: z.string(),
  startSec: z.number().min(0),
  endSec: z.number().min(0),
});

export const VoiceoverSegmentTimingSchema = z.object({
  id: z.string(),
  beatId: z.string().optional(),
  startSec: z.number().min(0),
  endSec: z.number().min(0),
  text: z.string(),
  spokenText: z.string().optional(),
  wordTimings: z.array(VoiceoverWordTimingSchema).optional(),
});

export const CtaSpecSchema = z.object({
  type: z.enum(['choice-grid', 'comment-prompt']),
  prompt: z.string().optional(),
  options: z.array(z.string()).min(1).max(3),
  countdownSec: z.number().positive().default(2.0),
  correctIndex: z.number().int().min(0).max(2).optional(),
  commentPrompt: z.string().optional(),
});

export const LoopSpecSchema = z.object({
  enabled: z.boolean().default(true),
  seamCheck: z.boolean().default(true),
});

export const BeatSchema = z.object({
  id: z.string(),
  durationSec: z.number().min(1).max(15),
  sceneType: SceneTypeSchema.default('desk_room'),
  biome: BiomeIdSchema.optional(),
  palette: PaletteIdSchema.default('cozy-midnight-desk'),
  weather: WeatherSchema.default('night_stars'),
  transitionIn: TransitionInSchema.default('none'),
  headerTag: z.string().optional(),
  cameraPanX: z.number().default(0),
  cameraZoomPulse: z.boolean().default(false),
  /** Optional 0..0.65 backdrop dimming veil behind focal subject for mobile focal contrast */
  dimBackdrop: z.number().min(0).max(0.65).optional(),
  /** Standard-tier v2.1 beat directives */
  showHeadlineHook: z.boolean().optional(),
  showPatchDiff: z.boolean().optional(),
  showChoiceGrid: z.boolean().optional(),
  showEndCard: z.boolean().optional(),
  reHookLabel: z.string().optional(),
  useLayeredRig: z.boolean().optional(),
  /** Optional 0.3s dramatic pre-reveal audio pause window */
  silentPauseBeforeSec: z.number().min(0).max(1.5).optional(),
  protagonist: z.object({
    pose: PoseSchema.default('idle_breathing'),
    mood: MoodSchema.default('neutral'),
    facing: z.enum(['left', 'right']).optional(),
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
      /** Optional pronunciation-only spelling for TTS (e.g. "30s" -> "30 seconds"); never a different sentence */
      spokenText: z.string().optional(),
      portraitMood: MoodSchema.default('neutral'),
      startAtSec: z.number().min(0).default(0.1),
      charsPerSec: z.number().positive().default(16),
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
    voiceoverVoice: z.string().optional(),
    voiceoverRate: z.string().optional(),
    showSafeGuides: z.boolean().default(false),
    /** Language code (defaults to 'en') */
    lang: z.enum(['en', 'id']).optional(),
  }),
  // v2.1 / v2.2 retention, credibility, VO-sync & series fields (all optional for v1 backward compatibility;
  // render-episode.mjs enforces non-empty verified `claims` on v2.1+ builds)
  hook: HookConfigSchema.optional(),
  headlineHook: z.string().optional(),
  claims: z.array(ScienceClaimSchema).optional(),
  patch: PatchSpecSchema.optional(),
  series: SeriesSpecSchema.optional(),
  captionMode: z.enum(['karaoke', 'typewriter']).optional(),
  progressDevice: ProgressDeviceSpecSchema.optional(),
  reHookAtSec: z.number().min(0).optional(),
  cta: CtaSpecSchema.optional(),
  loop: LoopSpecSchema.optional(),
  /** Auto-hydrated by render-episode.mjs from vo_<slug>.timing.json for exact VO-caption sync & BGM ducking */
  voiceoverSegments: z.array(VoiceoverSegmentTimingSchema).optional(),
  beats: z.array(BeatSchema).min(1),
});

export type PaletteId = z.infer<typeof PaletteIdSchema>;
export type BiomeId = z.infer<typeof BiomeIdSchema>;
export type PoseId = z.infer<typeof PoseSchema>;
export type MoodId = z.infer<typeof MoodSchema>;
export type WeatherId = z.infer<typeof WeatherSchema>;
export type TransitionInId = z.infer<typeof TransitionInSchema>;
export type SfxCue = z.infer<typeof SfxCueSchema>;
export type StatBarSpec = z.infer<typeof StatBarSpecSchema>;
export type StatusBadgeSpec = z.infer<typeof StatusBadgeSpecSchema>;
export type QuestCardSpec = z.infer<typeof QuestCardSpecSchema>;
export type SkillTreeSpec = z.infer<typeof SkillTreeSpecSchema>;
export type FloatingTextSpec = z.infer<typeof FloatingTextSpecSchema>;
export type BrainModuleSpec = z.infer<typeof BrainModuleSpecSchema>;
export type HookConfig = z.infer<typeof HookConfigSchema>;
export type ScienceClaim = z.infer<typeof ScienceClaimSchema>;
export type PatchSpec = z.infer<typeof PatchSpecSchema>;
export type SeriesSpec = z.infer<typeof SeriesSpecSchema>;
export type CtaSpec = z.infer<typeof CtaSpecSchema>;
export type VoiceoverWordTiming = z.infer<typeof VoiceoverWordTimingSchema>;
export type VoiceoverSegmentTiming = z.infer<typeof VoiceoverSegmentTimingSchema>;
export type BeatSpec = z.infer<typeof BeatSchema>;
export type EpisodeSpec = z.infer<typeof EpisodeSchema>;

export interface BeatTiming {
  beat: BeatSpec;
  index: number;
  startFrame: number;
  durationFrames: number;
}

export function resolveHeadlineHook(episode: EpisodeSpec, variantId?: string): string | undefined {
  if (variantId && episode.hook) {
    const match = episode.hook.variants.find((v) => v.id === variantId);
    if (match) return match.text;
  }
  if (episode.headlineHook) return episode.headlineHook;
  if (episode.hook) {
    const primary = episode.hook.variants.find((v) => v.id === episode.hook!.primaryId);
    return primary?.text ?? episode.hook.variants[0]?.text;
  }
  return undefined;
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
