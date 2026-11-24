export const ACHIEVEMENTS = [
  { id: 'taps_100', name: 'First Blood Rhythm', desc: '100 taps', check: (d) => d.totalTaps >= 100, reward: { aether: 5 } },
  { id: 'taps_1000', name: 'Storm of Blows', desc: '1,000 taps', check: (d) => d.totalTaps >= 1000, reward: { aether: 15 } },
  { id: 'kills_50', name: 'Monster Hunter', desc: 'Defeat 50 monsters', check: (d) => d.totalMonstersDefeated >= 50, reward: { aether: 10 } },
  { id: 'kills_500', name: 'Realm Cleanser', desc: 'Defeat 500 monsters', check: (d) => d.totalMonstersDefeated >= 500, reward: { aether: 40 } },
  { id: 'boss_1', name: 'Boss Breaker', desc: 'Defeat a boss', check: (d) => d.totalBossesDefeated >= 1, reward: { aether: 10 } },
  { id: 'boss_25', name: 'Titan Slayer', desc: 'Defeat 25 bosses', check: (d) => d.totalBossesDefeated >= 25, reward: { aether: 50 } },
  { id: 'stage_10', name: 'Pathfinder', desc: 'Reach stage 10', check: (d) => d.highestStage >= 10, reward: { aether: 10 } },
  { id: 'stage_50', name: 'Forest Conqueror', desc: 'Reach stage 50', check: (d) => d.highestStage >= 50, reward: { aether: 30 } },
  { id: 'stage_100', name: 'Ready to Rebirth', desc: 'Reach stage 100', check: (d) => d.highestStage >= 100, reward: { aether: 50 } },
  { id: 'gold_10k', name: 'Gilded Pockets', desc: 'Earn 10K gold total', check: (d) => d.totalGoldEarned >= 10_000, reward: { aether: 20 } },
  { id: 'heroes_3', name: 'War Band', desc: 'Recruit 3 Realmwalkers', check: (d) => Object.values(d.heroes || {}).filter((h) => h.unlocked).length >= 3, reward: { aether: 25 } },
  { id: 'rebirth_1', name: 'Shardborn', desc: 'Complete a Rebirth', check: (d) => (d.rebirthCount || 0) >= 1, reward: { aether: 100 } },
  { id: 'relics_5', name: 'Relic Collector', desc: 'Own 5 relics', check: (d) => (d.inventory || []).length >= 5, reward: { aether: 20 } },
  { id: 'fam_1', name: 'First Bond', desc: 'Unlock a Familiar', check: (d) => Object.values(d.familiars || {}).some((f) => f.unlocked), reward: { aether: 30 } },
];

export const DAILY_OFFERINGS = [
  { day: 1, gold: 500, aether: 0 },
  { day: 2, gold: 1200, aether: 5 },
  { day: 3, gold: 2500, aether: 0 },
  { day: 4, gold: 4000, aether: 10 },
  { day: 5, gold: 7000, aether: 0 },
  { day: 6, gold: 10_000, aether: 15 },
  { day: 7, gold: 20_000, aether: 40 },
];
