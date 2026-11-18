/** Global tuning — keep balancing here. */
export const GAME = {
  name: 'Shatterborn',
  tagline: 'The realm may be broken. Your power is not.',
  version: '1.0.0',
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

export const RARITY = {
  common: { id: 'common', name: 'Common', color: '#9aa0a6', mult: 1 },
  uncommon: { id: 'uncommon', name: 'Uncommon', color: '#3dd68c', mult: 1.15 },
  rare: { id: 'rare', name: 'Rare', color: '#5b9dff', mult: 1.35 },
  epic: { id: 'epic', name: 'Epic', color: '#b388ff', mult: 1.6 },
  legendary: { id: 'legendary', name: 'Legendary', color: '#ff9800', mult: 2.0 },
  mythic: { id: 'mythic', name: 'Mythic', color: '#ff5252', mult: 2.5 },
  celestial: { id: 'celestial', name: 'Celestial', color: '#d4af37', mult: 3.0 },
  corrupted: { id: 'corrupted', name: 'Corrupted', color: '#c77dff', mult: 3.0 },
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
  bossTimerSec: 30,
  bossHpMultiplier: 10,
  bossGoldMultiplier: 6,
  criticalChance: 0.05,
  criticalDamage: 2.0,
  monsterHpScale: 1.35,
  monsterGoldScale: 1.22,
  firstUpgradeCost: 10,
  upgradeCostGrowth: 1.18,
  upgradeDamageBase: 1,
  upgradeDamageGrowth: 1.05,
  firstHeroCost: 100,
  heroUpgradeGrowth: 1.2,
  rebirthStage: 100,
  offlineCapHours: 8,
  relicDropBoss: 0.35,
  relicDropNormal: 0.02,
  playerName: 'Shatterborn',
};

export const LAYOUT = {
  topBarH: 64,
  stageBarH: 42,
  combatTop: 112,
  upgradePanelH: 92,
  bottomNavH: 78,
  abilityBarH: 52,
};
