import { EpisodeAudioPlan } from '../../core/audioSync';

export const WALL_OF_AWFUL_META = {
  id: 'wall-of-awful',
  compositionId: 'WallOfAwful',
  title: 'Why a 5-Minute Task Feels Like Fighting a Final Boss (The Wall of Awful)',
  fps: 30,
  durationSec: 35,
  totalFrames: 1050,
  pixelMode: 'hibit' as const,
  series: {
    episodeNo: 1,
    patchVersion: 'PATCH v2.1',
    bestiary: ['WALL_OF_AWFUL'],
  },
  hook: {
    primaryId: 'paradox',
    variants: [
      {
        id: 'paradox',
        style: 'paradox' as const,
        text: 'WHY A 5-MIN EMAIL FEELS LIKE A FINAL BOSS',
      },
      {
        id: 'counterintuitive',
        style: 'counterintuitive' as const,
        text: 'THE HARDEST PART OF A 5-MIN TASK IS NOT THE TASK',
      },
      {
        id: 'shame-reframe',
        style: 'shame-reframe' as const,
        text: 'NOT LAZY: YOU ARE STARING AT AN EMOTIONAL WALL',
      },
    ],
  },
  claims: [
    {
      text: 'The "Wall of Awful" is a community coaching metaphor describing accumulated emotional friction around starting tasks.',
      evidence: 'COMMUNITY-CONCEPT' as const,
      source: 'Mahan, B. (ADHD Essentials podcast & coaching framework); popularized with McCabe, J. (How to ADHD).',
    },
    {
      text: 'Concrete If-Then implementation intentions significantly improve task initiation (meta-analytic d ~ 0.61 for getting started).',
      evidence: 'STRONG' as const,
      source: 'Gollwitzer, P. M., & Sheeran, P. (2006). Implementation intentions and goal achievement. Advances in Experimental Social Psychology, 38, 69-119.',
    },
  ],
  patch: {
    if: 'a 5-min task triggers dread',
    then: 'write 1 ugly 30s draft',
    durationSec: 30,
    promiseAtSec: 3.5,
    revealAtSec: 26.2,
    diff: [
      {
        old: 'Stare at blank reply until panic hits',
        new: 'IF dread hits -> type 1 ugly sentence',
      },
    ],
    statBefore: { label: 'FRICTION', value: 92 },
    statAfter: { label: 'MOMENTUM', value: 88 },
  },
  reHookAtSec: 17.0,
  loop: { enabled: true, seamCheck: true },
  diversityContract: {
    environments: [
      'cozy_desk_hallway (golden-hour-study)',
      'jrpg_battle_arena (obsidian-boss-arena)',
      'retro_os_desktop (kernel-cyber-retro)',
      'misty_mountain_path (misty-mountain-dawn)',
    ],
    bespokeProps: [
      'MutatingEmailBoss (16x16 envelope -> 76x76 fire-breathing armored boss)',
      'EmotionalWall (labeled stacking masonry bricks -> 48-chunk physics shatter)',
      'FrictionShield (crackling hexagonal barrier rejecting pixel cursor)',
      'UglyDraftScroll (smear-streaked parchment projectile)',
      'SentEnvelopeTrophy (shrunken 16x16 sealed envelope with SENT ribbon)',
    ],
    uiArchetypes: [
      'diegetic-world-ui (Act 1 speech bubbles + ! alert pip)',
      'jrpg-battle-ui + PixelCursor (Act 2 turn menu + live rejected click)',
      'retro-os-ui (Act 3 spawning OS error windows + avoidance monitor)',
      'KeycapPrompt + platformer-hud (Act 4 [SPACE] press + hearts/minimap clear)',
    ],
    transitions: [
      'battle_encounter_flash',
      'pixel_dissolve',
      'horizontal_wipe',
      'iris_wipe',
    ],
  },
} as const;

// Beat timing boundaries (exact 1050 frames = 35.0s @ 30fps)
export const BEATS = {
  act1Start: 0,      // 0.0s - 8.0s  (240f): Hallway -> Email mutates into Final Boss + punch-in zoom
  act2Start: 240,    // 8.0s - 17.0s (270f): Battle Flash -> JRPG Arena + PixelCursor rejected click
  act3Start: 510,    // 17.0s - 26.0s(270f): Pixel Dissolve -> Retro OS + Wall of Awful bricks stacking
  act4Start: 780,    // 26.0s - 35.0s(270f): Horizontal Wipe -> [SPACE] Ugly Draft -> Shatter -> Victory Dawn
  totalFrames: 1050,
} as const;

export const WALL_OF_AWFUL_AUDIO: EpisodeAudioPlan = {
  bgmPath: 'audio/bgm_boss_chiptune.wav',
  bgmVolume: 0.44,
  cues: [
    // Act 1: Walk up -> email ping -> boss mutation roar!
    { cue: 'ui_click', atSec: 0.35, volume: 0.42 },
    { cue: 'typewriter_blip', atSec: 0.65, volume: 0.25 },
    { cue: 'debuff_hit', atSec: 2.35, volume: 0.52 },
    { cue: 'boss_roar', atSec: 3.1, volume: 0.66 },
    { cue: 'debuff_hit', atSec: 5.0, volume: 0.48 },

    // Act 2: Battle Encounter Flash -> Cursor navigates -> REJECTED SLAM!
    { cue: 'battle_flash', atSec: 8.0, volume: 0.62 },
    { cue: 'cursor_move', atSec: 9.8, volume: 0.44 },
    { cue: 'cursor_reject', atSec: 11.15, volume: 0.68 },
    { cue: 'cursor_move', atSec: 13.4, volume: 0.42 },
    { cue: 'cursor_move', atSec: 14.5, volume: 0.42 },
    { cue: 'stat_drain', atSec: 15.2, volume: 0.45 },

    // Act 3: Pixel Dissolve -> Retro OS windows & emotional bricks slamming down
    { cue: 'ui_click', atSec: 17.3, volume: 0.48 },
    { cue: 'brick_slam', atSec: 18.6, volume: 0.56 },
    { cue: 'brick_slam', atSec: 19.7, volume: 0.56 },
    { cue: 'brick_slam', atSec: 20.8, volume: 0.58 },
    { cue: 'brick_slam', atSec: 21.9, volume: 0.6 },
    { cue: 'debuff_hit', atSec: 23.0, volume: 0.55 },

    // Act 4: [SPACE] Press -> Throw -> WALL SHATTER -> Victory Fanfare!
    { cue: 'ui_click', atSec: 26.4, volume: 0.45 },
    { cue: 'keycap_press', atSec: 27.6, volume: 0.65 },
    { cue: 'wall_shatter', atSec: 28.2, volume: 0.72 },
    { cue: 'xp_coin', atSec: 29.8, volume: 0.52 },
    { cue: 'level_up_arpeggio', atSec: 30.6, volume: 0.65 },
    { cue: 'buff_chime', atSec: 32.8, volume: 0.46 },
  ],
};
