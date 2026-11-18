import { BALANCE } from '../config.js';
import { isBossStage } from '../systems/StageSystem.js';
import { regionForStage } from './regions.js';

/** Forgotten Forest roster (Shadowborn / Overgrowth flavors). */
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

const STAGE_BOSS_NAMES = [
  'Hollow Warden',
  'Shard Brute',
  'Thorn Tyrant',
  'Mist Colossus',
  'The Hollow King',
];

export function monsterStatsForStage(stage, { forceBoss = false } = {}) {
  const boss = forceBoss || isBossStage(stage);
  const idx = (stage - 1) % MONSTERS.length;
  const base = MONSTERS[idx];
  const scale = Math.pow(BALANCE.monsterHpScale, stage - 1);
  const goldScale = Math.pow(BALANCE.monsterGoldScale, stage - 1);

  let health = Math.max(1, Math.floor(BALANCE.firstMonsterHealth * scale));
  let gold = Math.max(1, Math.floor(BALANCE.firstMonsterReward * goldScale));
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
      tint = PhaserTintShift(base.tint);
    }
  }

  return {
    ...base,
    name,
    tint,
    body,
    health,
    gold,
    stage,
    isBoss: boss,
  };
}

function PhaserTintShift(tint) {
  // Darken / corrupt the base tint for mid-stage bosses without Phaser at import time.
  const r = Math.min(255, ((tint >> 16) & 0xff) + 40);
  const g = Math.max(0, ((tint >> 8) & 0xff) - 20);
  const b = Math.min(255, (tint & 0xff) + 30);
  return (r << 16) + (g << 8) + b;
}
