/**
 * Full visual theme packs — a new look every 100 stages.
 * After the list, themes cycle endlessly.
 */
export const THEMES = [
  {
    id: 'void',
    name: 'Void Crystals',
    bg: 'bg-arena',
    accent: 0xe040fb,
    accentCss: '#e040fb',
    particle: 0xb388ff,
    hp: 0xe040fb,
    vignette: 0x07040f,
    vignetteAlpha: 0.28,
    glow: 0xe040fb,
    monsterTint: null,
  },
  {
    id: 'frost',
    name: 'Frozen Wastes',
    bg: 'bg-frost',
    accent: 0x4fc3f7,
    accentCss: '#4fc3f7',
    particle: 0xb3e5fc,
    hp: 0x29b6f6,
    vignette: 0x061018,
    vignetteAlpha: 0.32,
    glow: 0x4fc3f7,
    monsterTint: null,
  },
  {
    id: 'infernal',
    name: 'Burning Abyss',
    bg: 'bg-infernal',
    accent: 0xff6e40,
    accentCss: '#ff6e40',
    particle: 0xffab40,
    hp: 0xff3d00,
    vignette: 0x1a0804,
    vignetteAlpha: 0.30,
    glow: 0xff6e40,
    monsterTint: null,
  },
  {
    id: 'cursed',
    name: 'Cursed Kingdom',
    bg: 'bg-cursed',
    accent: 0xb0bec5,
    accentCss: '#b0bec5',
    particle: 0xcfd8dc,
    hp: 0x90a4ae,
    vignette: 0x0c0e12,
    vignetteAlpha: 0.34,
    glow: 0x90a4ae,
    monsterTint: null,
  },
  {
    id: 'toxic',
    name: 'Toxic Marsh',
    bg: 'bg-toxic',
    accent: 0x76ff03,
    accentCss: '#76ff03',
    particle: 0xb2ff59,
    hp: 0x64dd17,
    vignette: 0x071208,
    vignetteAlpha: 0.30,
    glow: 0x76ff03,
    monsterTint: null,
  },
  {
    id: 'shadow',
    name: 'Shadow Realm',
    bg: 'bg-ruins',
    accent: 0x7c4dff,
    accentCss: '#7c4dff',
    particle: 0xb388ff,
    hp: 0x651fff,
    vignette: 0x0a0614,
    vignetteAlpha: 0.36,
    glow: 0x7c4dff,
    monsterTint: null,
  },
  {
    id: 'celestial',
    name: 'Fallen Heavens',
    bg: 'bg-celestial',
    accent: 0xffd54f,
    accentCss: '#ffd54f',
    particle: 0xffe082,
    hp: 0xffca28,
    vignette: 0x141008,
    vignetteAlpha: 0.28,
    glow: 0xffd54f,
    monsterTint: null,
  },
  {
    id: 'throne',
    name: 'Shattered Throne',
    bg: 'bg-throne',
    accent: 0xff1744,
    accentCss: '#ff1744',
    particle: 0xff5252,
    hp: 0xd50000,
    vignette: 0x120308,
    vignetteAlpha: 0.34,
    glow: 0xff1744,
    monsterTint: null,
  },
];

export const THEME_SPAN = 100;

export function themeForStage(stage) {
  const s = Math.max(1, stage | 0);
  const band = Math.floor((s - 1) / THEME_SPAN) % THEMES.length;
  const theme = THEMES[band];
  const bandStart = Math.floor((s - 1) / THEME_SPAN) * THEME_SPAN + 1;
  return {
    ...theme,
    bandStart,
    bandEnd: bandStart + THEME_SPAN - 1,
    bandIndex: band,
  };
}

export function themeBackgroundKey(stage) {
  return themeForStage(stage).bg;
}
