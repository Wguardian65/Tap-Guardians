export const REGIONS = [
  { id: 'forgotten_forest', name: 'The Forgotten Forest', stageStart: 1, stageEnd: 50, bossName: 'The Hollow King', accent: 0x3d8b6e, particle: 0x7ec8a3 },
  { id: 'frozen_wastelands', name: 'Frozen Wastelands', stageStart: 51, stageEnd: 100, bossName: 'Frostmaw', accent: 0x5b9dff, particle: 0xa8d4ff },
  { id: 'burning_abyss', name: 'The Burning Abyss', stageStart: 101, stageEnd: 150, bossName: 'Infernos', accent: 0xff6a3d, particle: 0xffa070 },
  { id: 'cursed_kingdom', name: 'The Cursed Kingdom', stageStart: 151, stageEnd: 200, bossName: 'The Undying Emperor', accent: 0x8a9bb8, particle: 0xc0c8d4 },
  { id: 'toxic_marsh', name: 'The Toxic Marsh', stageStart: 201, stageEnd: 250, bossName: 'Venom Queen', accent: 0x3f8f5a, particle: 0x9cffb0 },
  { id: 'shadow_realm', name: 'The Shadow Realm', stageStart: 251, stageEnd: 300, bossName: 'The Nightmare', accent: 0x6b4ea8, particle: 0xb388ff },
  { id: 'astral_divide', name: 'The Astral Divide', stageStart: 301, stageEnd: 350, bossName: 'Star Devourer', accent: 0x8247d9, particle: 0xd4afff },
  { id: 'fallen_heavens', name: 'The Fallen Heavens', stageStart: 351, stageEnd: 400, bossName: 'The Fallen God', accent: 0xd4af37, particle: 0xffe9a0 },
  { id: 'endless_void', name: 'The Endless Void', stageStart: 401, stageEnd: 450, bossName: 'Oblivion', accent: 0x382452, particle: 0x8247d9 },
  { id: 'shattered_throne', name: 'The Shattered Throne', stageStart: 451, stageEnd: 500, bossName: 'The Realm Breaker', accent: 0xba304d, particle: 0xff8aa8 },
];

export const RIFTS = [
  { id: 'shadow', name: 'Shadow Rift', mod: { heroDamage: 0.2 }, rewardMult: 1.5 },
  { id: 'frost', name: 'Frost Rift', mod: { critChance: 0.1 }, rewardMult: 1.5 },
  { id: 'infernal', name: 'Infernal Rift', mod: { tapDamage: 0.2 }, rewardMult: 1.6 },
  { id: 'golden', name: 'Golden Rift', mod: { goldFind: 0.5 }, rewardMult: 2.0 },
  { id: 'celestial', name: 'Celestial Rift', mod: { skillDamage: 0.25 }, rewardMult: 1.8 },
  { id: 'corrupted', name: 'Corrupted Rift', mod: { bossDamage: 0.3 }, rewardMult: 2.2 },
];

export function regionForStage(stage) {
  if (stage > 500) {
    const loop = REGIONS[(Math.floor((stage - 1) / 50)) % REGIONS.length];
    return { ...loop, name: `${loop.name} (Endless)` };
  }
  return REGIONS.find((r) => stage >= r.stageStart && stage <= r.stageEnd) || REGIONS[0];
}
