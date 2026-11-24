import { BALANCE } from '../config.js';
import { isBossStage } from '../systems/StageSystem.js';
import { regionForStage } from './regions.js';

export const MONSTERS = [
  { id: 'void_crawler', name: 'Void Crawler', faction: 'Shadowborn', tint: 0x6b4ea8, body: 'crawler' },
  { id: 'shadow_wolf', name: 'Shadow Wolf', faction: 'Shadowborn', tint: 0x4a3d6e, body: 'wolf' },
  { id: 'toxic_slime', name: 'Toxic Slime', faction: 'Overgrowth', tint: 0x3f8f5a, body: 'slime' },
  { id: 'venom_spider', name: 'Venom Spider', faction: 'Overgrowth', tint: 0x6a8f3f, body: 'spider' },
  { id: 'nightmare_stalker', name: 'Nightmare Stalker', faction: 'Shadowborn', tint: 0x8a3d6e, body: 'stalker' },
  { id: 'frost_wolf', name: 'Frost Wolf', faction: 'Frostbound', tint: 0x8ec8ff, body: 'wolf' },
  { id: 'ash_imp', name: 'Ash Imp', faction: 'Infernal', tint: 0xff6a3d, body: 'crawler' },
  { id: 'skeleton_warrior', name: 'Skeleton Warrior', faction: 'Forsaken', tint: 0xc0c8d4, body: 'stalker' },
];

const STAGE_BOSS_NAMES = [
  'Hollow Warden', 'Shard Brute', 'Thorn Tyrant', 'Mist Colossus', 'The Hollow King',
  'Frostmaw', 'Infernos', 'The Undying Emperor', 'Venom Queen', 'The Nightmare',
];

export function monsterStatsForStage(stage, { forceBoss = false, corruption = 0 } = {}) {
  const boss = forceBoss || isBossStage(stage);
  const idx = (stage - 1) % MONSTERS.length;
  const base = MONSTERS[idx];
  const scale = Math.pow(BALANCE.monsterHpScale, stage - 1);
  const goldScale = Math.pow(BALANCE.monsterGoldScale, stage - 1);
  const corrMult = 1 + corruption * 0.25;

  let health = Math.max(1, Math.floor(BALANCE.firstMonsterHealth * scale * corrMult));
  let gold = Math.max(1, Math.floor(BALANCE.firstMonsterReward * goldScale * (1 + corruption * 0.08)));
  let name = base.name;
  let tint = base.tint;
  let body = base.body;

  if (boss) {
    health = Math.max(1, Math.floor(health * BALANCE.bossHpMultiplier));
    gold = Math.max(1, Math.floor(gold * BALANCE.bossGoldMultiplier));
    const region = regionForStage(stage);
    if (stage % 50 === 0) {
      name = region.bossName;
      tint = 0x9b2d4a;
      body = 'stalker';
    } else {
      name = STAGE_BOSS_NAMES[Math.floor((stage / BALANCE.firstBossStage - 1) % STAGE_BOSS_NAMES.length)];
      const r = Math.min(255, ((tint >> 16) & 0xff) + 40);
      const g = Math.max(0, ((tint >> 8) & 0xff) - 20);
      const b = Math.min(255, (tint & 0xff) + 30);
      tint = (r << 16) + (g << 8) + b;
    }
  }

  return { ...base, name, tint, body, health, gold, stage, isBoss: boss };
}
