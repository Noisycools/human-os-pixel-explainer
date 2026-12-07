import type { PaletteId } from '../schema/episodeSchema';
import { col } from './pixelCore';

export interface HumanOsPalette {
  id: PaletteId;
  // Deepest outlines & shadows (NEVER #000000)
  void: number;
  ink: number;
  shadow: number;
  panelBg: number;
  panelBorder: number;
  panelHighlight: number;
  // Room / Environment ramps
  skyTop: number;
  skyMid: number;
  skyLow: number;
  skyGlow: number;
  wallDark: number;
  wallMid: number;
  wallLight: number;
  wallTrim: number;
  woodDark: number;
  woodMid: number;
  woodLight: number;
  woodHighlight: number;
  // Accents & lighting
  lampDeep: number;
  lampMid: number;
  lampBright: number;
  lampCore: number;
  cyanDeep: number;
  cyanMid: number;
  cyanBright: number;
  cyanCore: number;
  // RPG Semantic Colors
  debuffDark: number;
  debuffMid: number;
  debuffBright: number;
  debuffLight: number;
  buffDark: number;
  buffMid: number;
  buffBright: number;
  buffLight: number;
  // Character skin / hair / hoodie ramps
  skinShadow: number;
  skinMid: number;
  skinLight: number;
  hoodieDark: number;
  hoodieMid: number;
  hoodieLight: number;
  hairDark: number;
  hairMid: number;
  hairLight: number;
  // UI Ink
  textMuted: number;
  textMain: number;
  textWhite: number;
}

const P_COZY_MIDNIGHT: HumanOsPalette = {
  id: 'cozy-midnight-desk',
  void: col('#141122'),
  ink: col('#1d1832'),
  shadow: col('#282245'),
  panelBg: col('#1c1730'),
  panelBorder: col('#5c5288'),
  panelHighlight: col('#978ec2'),
  skyTop: col('#141122'),
  skyMid: col('#1f1c3b'),
  skyLow: col('#332b59'),
  skyGlow: col('#52457a'),
  wallDark: col('#2b2547'),
  wallMid: col('#3c345e'),
  wallLight: col('#51487a'),
  wallTrim: col('#6c6299'),
  woodDark: col('#2d1e2b'),
  woodMid: col('#4a2d36'),
  woodLight: col('#734241'),
  woodHighlight: col('#a8634d'),
  lampDeep: col('#b8602c'),
  lampMid: col('#e69138'),
  lampBright: col('#ffd275'),
  lampCore: col('#fff0bd'),
  cyanDeep: col('#18425e'),
  cyanMid: col('#267a99'),
  cyanBright: col('#56cde0'),
  cyanCore: col('#c4fbff'),
  debuffDark: col('#6e2236'),
  debuffMid: col('#b8374a'),
  debuffBright: col('#f05b63'),
  debuffLight: col('#ffa399'),
  buffDark: col('#1b4f4a'),
  buffMid: col('#2a8775'),
  buffBright: col('#4ec9a3'),
  buffLight: col('#a3f5d2'),
  skinShadow: col('#b87565'),
  skinMid: col('#e3a78d'),
  skinLight: col('#ffd2b5'),
  hoodieDark: col('#2d4a6e'),
  hoodieMid: col('#43709c'),
  hoodieLight: col('#6ea3cc'),
  hairDark: col('#231b36'),
  hairMid: col('#3e2d54'),
  hairLight: col('#63497d'),
  textMuted: col('#a69ec7'),
  textMain: col('#e8e2f0'),
  textWhite: col('#faf6ed'),
};

const P_GOLDEN_HOUR: HumanOsPalette = {
  id: 'golden-hour-study',
  void: col('#23171d'),
  ink: col('#332127'),
  shadow: col('#452c32'),
  panelBg: col('#2c1d24'),
  panelBorder: col('#bd7855'),
  panelHighlight: col('#f2c794'),
  skyTop: col('#2b4f63'),
  skyMid: col('#527c85'),
  skyLow: col('#d98c57'),
  skyGlow: col('#ffe082'),
  wallDark: col('#5c3336'),
  wallMid: col('#804741'),
  wallLight: col('#ad644c'),
  wallTrim: col('#d48e63'),
  woodDark: col('#3d2224'),
  woodMid: col('#63362e'),
  woodLight: col('#8f503c'),
  woodHighlight: col('#c27a55'),
  lampDeep: col('#cc7b2b'),
  lampMid: col('#f0ad42'),
  lampBright: col('#ffe082'),
  lampCore: col('#fff6cc'),
  cyanDeep: col('#1f3b4d'),
  cyanMid: col('#2d6478'),
  cyanBright: col('#55a8b0'),
  cyanCore: col('#b8f2ec'),
  debuffDark: col('#6b1f2e'),
  debuffMid: col('#ad3242'),
  debuffBright: col('#e65555'),
  debuffLight: col('#ffa094'),
  buffDark: col('#244a42'),
  buffMid: col('#3b7a64'),
  buffBright: col('#66b88b'),
  buffLight: col('#b5ebbf'),
  skinShadow: col('#b8745e'),
  skinMid: col('#e6a988'),
  skinLight: col('#ffd6b3'),
  hoodieDark: col('#284d48'),
  hoodieMid: col('#3e786b'),
  hoodieLight: col('#68ab96'),
  hairDark: col('#2b1c21'),
  hairMid: col('#4f3132'),
  hairLight: col('#784c45'),
  textMuted: col('#cfb69f'),
  textMain: col('#f2e4d0'),
  textWhite: col('#fff9ed'),
};

const P_KERNEL_CYBER: HumanOsPalette = {
  id: 'kernel-cyber-retro',
  void: col('#0d1522'),
  ink: col('#152236'),
  shadow: col('#1f324d'),
  panelBg: col('#111d2e'),
  panelBorder: col('#2eb8a8'),
  panelHighlight: col('#8cf5e4'),
  skyTop: col('#0d1522'),
  skyMid: col('#132136'),
  skyLow: col('#1b2f4a'),
  skyGlow: col('#27476b'),
  wallDark: col('#152236'),
  wallMid: col('#1e314d'),
  wallLight: col('#2c476b'),
  wallTrim: col('#466c96'),
  woodDark: col('#18283d'),
  woodMid: col('#253d5c'),
  woodLight: col('#365880'),
  woodHighlight: col('#5581b0'),
  lampDeep: col('#8f4f15'),
  lampMid: col('#e08a24'),
  lampBright: col('#ffd257'),
  lampCore: col('#fff2b3'),
  cyanDeep: col('#12474a'),
  cyanMid: col('#1d827e'),
  cyanBright: col('#3ad4bf'),
  cyanCore: col('#c2fff2'),
  debuffDark: col('#5c182c'),
  debuffMid: col('#a32944'),
  debuffBright: col('#eb4960'),
  debuffLight: col('#ff96a1'),
  buffDark: col('#134a45'),
  buffMid: col('#228a79'),
  buffBright: col('#45d9b2'),
  buffLight: col('#b3ffe6'),
  skinShadow: col('#9e6c6e'),
  skinMid: col('#cf9c93'),
  skinLight: col('#f5cbbd'),
  hoodieDark: col('#382359'),
  hoodieMid: col('#5e3a8f'),
  hoodieLight: col('#8f5ec7'),
  hairDark: col('#16182e'),
  hairMid: col('#2c3054'),
  hairLight: col('#4a5080'),
  textMuted: col('#8cb0cc'),
  textMain: col('#dcebf7'),
  textWhite: col('#f5fbff'),
};

export const PALETTES: Record<PaletteId, HumanOsPalette> = {
  'cozy-midnight-desk': P_COZY_MIDNIGHT,
  'golden-hour-study': P_GOLDEN_HOUR,
  'kernel-cyber-retro': P_KERNEL_CYBER,
};

export function getPalette(id: PaletteId): HumanOsPalette {
  return PALETTES[id];
}
