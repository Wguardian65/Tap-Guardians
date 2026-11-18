/** Global tuning values for Shatterborn Phase 1. Keep balancing here. */
export const GAME = {
  name: 'Shatterborn',
  tagline: 'The realm may be broken. Your power is not.',
  version: '0.1.0',
  saveKey: 'shatterborn_save_v1',
  backupKey: 'shatterborn_save_v1_backup',
  width: 390,
  height: 844,
  autoSaveMs: 10_000,
};

export const COLORS = {
  obsidian: 0x16121f,
  voidPurple: 0x382452,
  aether: 0x8247d9,
  gold: 0xd4af37,
  corruption: 0xba304d,
  panel: 0x1e1730,
  panelBorder: 0x5a3d8a,
  text: '#f4eefc',
  muted: '#b9a8d4',
  hp: 0xba304d,
  hpBg: 0x2a1a28,
  crit: '#ffd76a',
};

export const BALANCE = {
  playerLevel: 1,
  tapDamage: 1,
  startingGold: 0,
  startingAether: 0,
  startingSoulShards: 0,
  firstMonsterHealth: 10,
  firstMonsterReward: 5,
  monstersPerStage: 5,
  firstBossStage: 5,
  criticalChance: 0.05,
  criticalDamage: 2.0,
  monsterHpScale: 1.35,
  monsterGoldScale: 1.22,
  playerName: 'Shatterborn',
};

export const LAYOUT = {
  topBarH: 64,
  stageBarH: 42,
  combatTop: 112,
  combatBottomPad: 118,
  bottomNavH: 78,
};
