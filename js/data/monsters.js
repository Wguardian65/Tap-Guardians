import { BALANCE } from '../config.js';

/** Phase 1 Forgotten Forest roster (Shadowborn / Overgrowth flavors). */
export const MONSTERS = [
  {
    id: 'void_crawler',
    name: 'Void Crawler',
    faction: 'Shadowborn',
    tint: 0x6b4ea8,
    body: 'crawler',
  },
  {
    id: 'shadow_wolf',
    name: 'Shadow Wolf',
    faction: 'Shadowborn',
    tint: 0x4a3d6e,
    body: 'wolf',
  },
  {
    id: 'toxic_slime',
    name: 'Toxic Slime',
    faction: 'Overgrowth',
    tint: 0x3f8f5a,
    body: 'slime',
  },
  {
    id: 'venom_spider',
    name: 'Venom Spider',
    faction: 'Overgrowth',
    tint: 0x6a8f3f,
    body: 'spider',
  },
  {
    id: 'nightmare_stalker',
    name: 'Nightmare Stalker',
    faction: 'Shadowborn',
    tint: 0x8a3d6e,
    body: 'stalker',
  },
];

export function monsterStatsForStage(stage) {
  const idx = (stage - 1) % MONSTERS.length;
  const base = MONSTERS[idx];
  const scale = Math.pow(BALANCE.monsterHpScale, stage - 1);
  const goldScale = Math.pow(BALANCE.monsterGoldScale, stage - 1);
  return {
    ...base,
    health: Math.max(1, Math.floor(BALANCE.firstMonsterHealth * scale)),
    gold: Math.max(1, Math.floor(BALANCE.firstMonsterReward * goldScale)),
    stage,
  };
}
