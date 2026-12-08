import { col, ColorInput } from './pixelCore';

export type CorePaletteId =
  | 'cozy-midnight-desk'
  | 'golden-hour-study'
  | 'kernel-cyber-retro'
  | 'obsidian-boss-arena'
  | 'misty-mountain-dawn'
  | 'subway-neon-rain'
  | 'steamy-tile-spa';

export interface PixelPalette {
  id: CorePaletteId;
  void: number;
  ink: number;
  shadow: number;
  panelBg: number;
  panelBorder: number;
  panelHighlight: number;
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
  accentDeep: number;
  accentMid: number;
  accentBright: number;
  accentCore: number;
  cyanDeep: number;
  cyanMid: number;
  cyanBright: number;
  cyanCore: number;
  dangerDark: number;
  dangerMid: number;
  dangerBright: number;
  dangerLight: number;
  successDark: number;
  successMid: number;
  successBright: number;
  successLight: number;
  skinShadow: number;
  skinMid: number;
  skinLight: number;
  outfitDark: number;
  outfitMid: number;
  outfitLight: number;
  hairDark: number;
  hairMid: number;
  hairLight: number;
  textMuted: number;
  textMain: number;
  textWhite: number;
}

const RAW_PALETTES: Record<CorePaletteId, PixelPalette> = {
  'cozy-midnight-desk': {
    id: 'cozy-midnight-desk',
    // v2.1: Lifted dark shadow floor (+4-7% luma) to resist TikTok/Reels H.264 macro-blocking
    void: col('#1a152b'),
    ink: col('#251f3e'),
    shadow: col('#322b54'),
    panelBg: col('#231d3a'),
    panelBorder: col('#685e96'),
    panelHighlight: col('#a49bd1'),
    skyTop: col('#1a152b'),
    skyMid: col('#262247'),
    skyLow: col('#3a3166'),
    skyGlow: col('#5b4d87'),
    wallDark: col('#373059'),
    wallMid: col('#494073'),
    wallLight: col('#5f558c'),
    wallTrim: col('#7a70ab'),
    woodDark: col('#2d1e2b'),
    woodMid: col('#4a2d36'),
    woodLight: col('#734241'),
    woodHighlight: col('#a8634d'),
    accentDeep: col('#b8602c'),
    accentMid: col('#e69138'),
    accentBright: col('#ffd275'),
    accentCore: col('#fff0bd'),
    cyanDeep: col('#18425e'),
    cyanMid: col('#267a99'),
    cyanBright: col('#56cde0'),
    cyanCore: col('#c4fbff'),
    dangerDark: col('#6e2236'),
    dangerMid: col('#b8374a'),
    dangerBright: col('#f05b63'),
    dangerLight: col('#ffa399'),
    successDark: col('#1b4f4a'),
    successMid: col('#2a8775'),
    successBright: col('#4ec9a3'),
    successLight: col('#a3f5d2'),
    skinShadow: col('#b87565'),
    skinMid: col('#e3a78d'),
    skinLight: col('#ffd2b5'),
    outfitDark: col('#2d4a6e'),
    outfitMid: col('#43709c'),
    outfitLight: col('#6ea3cc'),
    hairDark: col('#231b36'),
    hairMid: col('#3e2d54'),
    hairLight: col('#63497d'),
    textMuted: col('#a69ec7'),
    textMain: col('#e8e2f0'),
    textWhite: col('#faf6ed'),
  },
  'golden-hour-study': {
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
    accentDeep: col('#cc7b2b'),
    accentMid: col('#f0ad42'),
    accentBright: col('#ffe082'),
    accentCore: col('#fff6cc'),
    cyanDeep: col('#1f3b4d'),
    cyanMid: col('#2d6478'),
    cyanBright: col('#55a8b0'),
    cyanCore: col('#b8f2ec'),
    dangerDark: col('#6b1f2e'),
    dangerMid: col('#ad3242'),
    dangerBright: col('#e65555'),
    dangerLight: col('#ffa094'),
    successDark: col('#244a42'),
    successMid: col('#3b7a64'),
    successBright: col('#66b88b'),
    successLight: col('#b5ebbf'),
    skinShadow: col('#b8745e'),
    skinMid: col('#e6a988'),
    skinLight: col('#ffd6b3'),
    outfitDark: col('#284d48'),
    outfitMid: col('#3e786b'),
    outfitLight: col('#68ab96'),
    hairDark: col('#2b1c21'),
    hairMid: col('#4f3132'),
    hairLight: col('#784c45'),
    textMuted: col('#cfb69f'),
    textMain: col('#f2e4d0'),
    textWhite: col('#fff9ed'),
  },
  'kernel-cyber-retro': {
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
    accentDeep: col('#8f4f15'),
    accentMid: col('#e08a24'),
    accentBright: col('#ffd257'),
    accentCore: col('#fff2b3'),
    cyanDeep: col('#12474a'),
    cyanMid: col('#1d827e'),
    cyanBright: col('#3ad4bf'),
    cyanCore: col('#c2fff2'),
    dangerDark: col('#5c182c'),
    dangerMid: col('#a32944'),
    dangerBright: col('#eb4960'),
    dangerLight: col('#ff96a1'),
    successDark: col('#134a45'),
    successMid: col('#228a79'),
    successBright: col('#45d9b2'),
    successLight: col('#b3ffe6'),
    skinShadow: col('#9e6c6e'),
    skinMid: col('#cf9c93'),
    skinLight: col('#f5cbbd'),
    outfitDark: col('#382359'),
    outfitMid: col('#5e3a8f'),
    outfitLight: col('#8f5ec7'),
    hairDark: col('#16182e'),
    hairMid: col('#2c3054'),
    hairLight: col('#4a5080'),
    textMuted: col('#8cb0cc'),
    textMain: col('#dcebf7'),
    textWhite: col('#f5fbff'),
  },
  'obsidian-boss-arena': {
    id: 'obsidian-boss-arena',
    void: col('#180e1c'),
    ink: col('#26152b'),
    shadow: col('#381e3b'),
    panelBg: col('#1e1226'),
    panelBorder: col('#944359'),
    panelHighlight: col('#f08a7a'),
    skyTop: col('#180e1c'),
    skyMid: col('#2c152e'),
    skyLow: col('#522036'),
    skyGlow: col('#8f343c'),
    wallDark: col('#2b1930'),
    wallMid: col('#422745'),
    wallLight: col('#5c3859'),
    wallTrim: col('#7d4f73'),
    woodDark: col('#331c24'),
    woodMid: col('#54292e'),
    woodLight: col('#7d3b38'),
    woodHighlight: col('#b05946'),
    accentDeep: col('#a83a19'),
    accentMid: col('#e66b22'),
    accentBright: col('#ffb43b'),
    accentCore: col('#fff0a8'),
    cyanDeep: col('#24385c'),
    cyanMid: col('#3c6294'),
    cyanBright: col('#6ea8d6'),
    cyanCore: col('#c7ebff'),
    dangerDark: col('#691527'),
    dangerMid: col('#b82339'),
    dangerBright: col('#ff4757'),
    dangerLight: col('#ff999e'),
    successDark: col('#1d4d42'),
    successMid: col('#2f856d'),
    successBright: col('#57cf9e'),
    successLight: col('#b5fce0'),
    skinShadow: col('#b07064'),
    skinMid: col('#dea18c'),
    skinLight: col('#ffcfb5'),
    outfitDark: col('#254266'),
    outfitMid: col('#3d6c99'),
    outfitLight: col('#6aa4d4'),
    hairDark: col('#1f152b'),
    hairMid: col('#3a254d'),
    hairLight: col('#5d3e75'),
    textMuted: col('#bfa0b5'),
    textMain: col('#f0dfe6'),
    textWhite: col('#fff7f2'),
  },
  'misty-mountain-dawn': {
    id: 'misty-mountain-dawn',
    void: col('#182130'),
    ink: col('#243347'),
    shadow: col('#344a61'),
    panelBg: col('#1e2c3d'),
    panelBorder: col('#7ba3b8'),
    panelHighlight: col('#d6eef5'),
    skyTop: col('#2e496e'),
    skyMid: col('#597ba1'),
    skyLow: col('#c78d99'),
    skyGlow: col('#ffdba6'),
    wallDark: col('#2d4354'),
    wallMid: col('#466778'),
    wallLight: col('#6d919e'),
    wallTrim: col('#9ebdc4'),
    woodDark: col('#33403c'),
    woodMid: col('#496357'),
    woodLight: col('#698c74'),
    woodHighlight: col('#98bd9b'),
    accentDeep: col('#c27a3e'),
    accentMid: col('#ebaa54'),
    accentBright: col('#ffe085'),
    accentCore: col('#fff8d6'),
    cyanDeep: col('#245263'),
    cyanMid: col('#3d8499'),
    cyanBright: col('#73c4d4'),
    cyanCore: col('#d4fbff'),
    dangerDark: col('#6b283a'),
    dangerMid: col('#b04254'),
    dangerBright: col('#e86d75'),
    dangerLight: col('#ffb0b3'),
    successDark: col('#214f44'),
    successMid: col('#38856d'),
    successBright: col('#62c49b'),
    successLight: col('#bcf7da'),
    skinShadow: col('#b87868'),
    skinMid: col('#e6ab91'),
    skinLight: col('#ffd8bd'),
    outfitDark: col('#7d3544'),
    outfitMid: col('#b34b59'),
    outfitLight: col('#e0797e'),
    hairDark: col('#222638'),
    hairMid: col('#3c415e'),
    hairLight: col('#5e648a'),
    textMuted: col('#a5bec9'),
    textMain: col('#e8f2f5'),
    textWhite: col('#ffffff'),
  },
  'subway-neon-rain': {
    id: 'subway-neon-rain',
    void: col('#101121'),
    ink: col('#191c33'),
    shadow: col('#262b4a'),
    panelBg: col('#15182e'),
    panelBorder: col('#cf4892'),
    panelHighlight: col('#ff9ed4'),
    skyTop: col('#101121'),
    skyMid: col('#1b1f3b'),
    skyLow: col('#2e2b57'),
    skyGlow: col('#59336e'),
    wallDark: col('#20243d'),
    wallMid: col('#323859'),
    wallLight: col('#485078'),
    wallTrim: col('#68739e'),
    woodDark: col('#292038'),
    woodMid: col('#403052'),
    woodLight: col('#5e4573'),
    woodHighlight: col('#87659e'),
    accentDeep: col('#99296b'),
    accentMid: col('#e04899'),
    accentBright: col('#ff85c4'),
    accentCore: col('#ffd1eb'),
    cyanDeep: col('#134659'),
    cyanMid: col('#1f829c'),
    cyanBright: col('#42d4e8'),
    cyanCore: col('#c2fcff'),
    dangerDark: col('#661a30'),
    dangerMid: col('#b52b4b'),
    dangerBright: col('#f55169'),
    dangerLight: col('#ff9ca6'),
    successDark: col('#144a43'),
    successMid: col('#248c78'),
    successBright: col('#4be3b5'),
    successLight: col('#b8ffe6'),
    skinShadow: col('#a86c6d'),
    skinMid: col('#d99d96'),
    skinLight: col('#ffcfc2'),
    outfitDark: col('#274759'),
    outfitMid: col('#3a738a'),
    outfitLight: col('#64abc2'),
    hairDark: col('#19172e'),
    hairMid: col('#302b52'),
    hairLight: col('#4e467d'),
    textMuted: col('#9aa2cc'),
    textMain: col('#e3e7fa'),
    textWhite: col('#f7faff'),
  },
  'steamy-tile-spa': {
    id: 'steamy-tile-spa',
    void: col('#1d2b30'),
    ink: col('#2b3f45'),
    shadow: col('#3d585e'),
    panelBg: col('#24363b'),
    panelBorder: col('#7ab3b0'),
    panelHighlight: col('#d2f0eb'),
    skyTop: col('#3b6269'),
    skyMid: col('#5c8b91'),
    skyLow: col('#93bfbd'),
    skyGlow: col('#d9ede8'),
    wallDark: col('#4a7578'),
    wallMid: col('#6b9c9c'),
    wallLight: col('#94c2bd'),
    wallTrim: col('#bfe0da'),
    woodDark: col('#54342d'),
    woodMid: col('#7d4d40'),
    woodLight: col('#ad6f5a'),
    woodHighlight: col('#db9b7f'),
    accentDeep: col('#b85d46'),
    accentMid: col('#e68565'),
    accentBright: col('#ffbe8f'),
    accentCore: col('#fff0d6'),
    cyanDeep: col('#245963'),
    cyanMid: col('#3b8c96'),
    cyanBright: col('#70c9cc'),
    cyanCore: col('#cff7f5'),
    dangerDark: col('#6e2532'),
    dangerMid: col('#b53f4d'),
    dangerBright: col('#ed6b72'),
    dangerLight: col('#ffb0b3'),
    successDark: col('#255244'),
    successMid: col('#3c856b'),
    successBright: col('#68c49c'),
    successLight: col('#bdf5d9'),
    skinShadow: col('#b87867'),
    skinMid: col('#e6ac91'),
    skinLight: col('#ffd9bd'),
    outfitDark: col('#9c5646'),
    outfitMid: col('#cf7a61'),
    outfitLight: col('#f5aa89'),
    hairDark: col('#2b2329'),
    hairMid: col('#4a3a42'),
    hairLight: col('#705963'),
    textMuted: col('#a8c9c7'),
    textMain: col('#e8f5f2'),
    textWhite: col('#ffffff'),
  },
};

export function getCorePalette(
  id: CorePaletteId,
  overrides?: Partial<Record<keyof Omit<PixelPalette, 'id'>, ColorInput>>
): PixelPalette {
  const base = RAW_PALETTES[id];
  if (!overrides) return base;
  const patched: PixelPalette = { ...base };
  for (const [k, v] of Object.entries(overrides)) {
    if (v !== undefined && k !== 'id') {
      (patched as unknown as Record<string, number>)[k] = col(v);
    }
  }
  return patched;
}

/** Semantic color roles fixed across all episodes (always paired with redundant icons/shapes) */
export type SemanticRole = 'debuff' | 'buff' | 'warning' | 'info';

export function getSemanticColors(pal: PixelPalette, role: SemanticRole): {
  main: number;
  light: number;
  dark: number;
  symbol: string;
} {
  switch (role) {
    case 'debuff':
      return { main: pal.dangerBright, light: pal.dangerLight, dark: pal.dangerDark, symbol: 'v' };
    case 'buff':
      return { main: pal.successBright, light: pal.successLight, dark: pal.successDark, symbol: '^' };
    case 'warning':
      return { main: pal.accentBright, light: pal.accentCore, dark: pal.accentDeep, symbol: '!' };
    case 'info':
      return { main: pal.cyanBright, light: pal.cyanCore, dark: pal.cyanDeep, symbol: '>' };
  }
}

/** Compatibility alias so legacy modules share the single unified 7-palette core */
export type HumanOsPalette = PixelPalette;
export const getPalette = getCorePalette;
