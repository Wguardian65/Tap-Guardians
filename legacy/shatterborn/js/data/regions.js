import { THEMES, THEME_SPAN, themeForStage } from './themes.js';

/** Story regions — one landmark boss every 100 stages, matching theme packs. */
export const REGIONS = THEMES.map((t, i) => {
  const start = i * THEME_SPAN + 1;
  const end = start + THEME_SPAN - 1;
  const bosses = {
    void: 'The Hollow King',
    frost: 'Frostmaw',
    infernal: 'Infernos',
    cursed: 'The Undying Emperor',
    toxic: 'Venom Queen',
    shadow: 'The Nightmare',
    celestial: 'The Fallen God',
    throne: 'The Realm Breaker',
  };
  return {
    id: t.id,
    name: t.name,
    stageStart: start,
    stageEnd: end,
    bossName: bosses[t.id] || 'Realm Boss',
    accent: t.accent,
    particle: t.particle,
  };
});

export const RIFTS = [
  { id: 'shadow', name: 'Shadow Rift', mod: { heroDamage: 0.2 }, rewardMult: 1.5 },
  { id: 'frost', name: 'Frost Rift', mod: { critChance: 0.1 }, rewardMult: 1.5 },
  { id: 'infernal', name: 'Infernal Rift', mod: { tapDamage: 0.2 }, rewardMult: 1.6 },
  { id: 'golden', name: 'Golden Rift', mod: { goldFind: 0.5 }, rewardMult: 2.0 },
  { id: 'celestial', name: 'Celestial Rift', mod: { skillDamage: 0.25 }, rewardMult: 1.8 },
  { id: 'corrupted', name: 'Corrupted Rift', mod: { bossDamage: 0.3 }, rewardMult: 2.2 },
];

export function regionForStage(stage) {
  const theme = themeForStage(stage);
  const base = REGIONS.find((r) => r.id === theme.id) || REGIONS[0];
  const loop = Math.floor((Math.max(1, stage) - 1) / (THEME_SPAN * THEMES.length));
  if (loop > 0) {
    return {
      ...base,
      name: `${theme.name} (Cycle ${loop + 1})`,
      stageStart: theme.bandStart,
      stageEnd: theme.bandEnd,
    };
  }
  return {
    ...base,
    name: theme.name,
    stageStart: theme.bandStart,
    stageEnd: theme.bandEnd,
  };
}
